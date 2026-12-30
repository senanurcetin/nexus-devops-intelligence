import test from 'node:test';
import assert from 'node:assert/strict';
import {
  safeNexusenaPreviewOrigin,
  probeProtectedRedisPreview,
} from '../scripts/verify-protected-redis-preview.mjs';

const preview = 'https://nexus-devops-intelligence-pr-42-senanurs-projects-102fb36c.vercel.app/';
const headers = {
  'x-nexusena-rate-limit-mode': 'shared-redis',
  'x-vercel-cache': 'MISS',
};
const ok = () => new Response('{}', { status: 200, headers });
const denied = (source = 'shared-redis') => new Response('{}', {
  status: 429,
  headers: {
    'x-nexusena-rate-limit-source': source,
    'retry-after': '31',
    'cache-control': 'no-store',
    'x-vercel-cache': 'MISS',
  },
});

test('probe only targets the actual NEXUSENA team preview namespace, never production', () => {
  assert.equal(safeNexusenaPreviewOrigin(preview), preview.slice(0, -1));
  for (const untrusted of [
    'https://nexus-devops-intelligence.vercel.app/',
    'https://nexusena-devops-intelligence.vercel.app/',
    'https://nexus-devops-intelligence-senanurs-projects-102fb36c.vercel.app/',
    'https://nexus-devops-intelligence-git-main-senanurs-projects-102fb36c.vercel.app/',
    'https://nexus-devops-intelligence-git-main-extra-senanurs-projects-102fb36c.vercel.app/',
    'https://nexus-devops-intelligence-pr-42.vercel.app/',
    'https://nexus-devops-intelligence-pr-42-senanurs-projects-102fb36c.vercel.app.evil.test/',
    'https://nexus-devops-intelligence-pr-42-attacker.vercel.app/',
    'http://nexus-devops-intelligence-pr-42-senanurs-projects-102fb36c.vercel.app/',
    'https://user:password@nexus-devops-intelligence-pr-42-senanurs-projects-102fb36c.vercel.app/',
    'https://nexus-devops-intelligence-pr-42-senanurs-projects-102fb36c.vercel.app:8443/',
    'https://nexus-devops-intelligence-pr-42-senanurs-projects-102fb36c.vercel.app/other',
    'https://nexus-devops-intelligence-pr-42-senanurs-projects-102fb36c.vercel.app/?next=prod',
    'https://nexus-devops-intelligence-pr-42-senanurs-projects-102fb36c.vercel.app/#foo',
    'https://github.com/senanurcetin/nexusena-devops-intelligence',
  ]) {
    assert.equal(safeNexusenaPreviewOrigin(untrusted), null, untrusted);
  }
});

test('without explicit bounded authorization the probe sends exactly one no-store GET', async () => {
  const seen = [];
  const result = await probeProtectedRedisPreview({
    url: preview, authorizedRequests: 1, bypassToken: 'test-preview-bypass-only',
    now: () => 0,
    fetcher: async (url, options) => {
      seen.push({url, options});
      return ok();
    },
  });
  assert.equal(result.state, 'ready');
  assert.equal(result.requests, 1);
  assert.equal(result.crossInstanceVerified, false);
  assert.equal(seen.length, 1);
  assert.equal(new URL(seen[0].url).pathname, '/api/public-actions');
  assert.equal(new URL(seen[0].url).searchParams.get('repository'),
    'senanurcetin/nexusena-devops-intelligence');
  assert.deepEqual([...new URL(seen[0].url).searchParams.keys()], ['repository'],
    'Preview probe must only use the single API-permitted query parameter');
  assert.equal(seen[0].options.headers['Cache-Control'], 'no-cache, no-store, max-age=0');
  assert.equal(seen[0].options.headers.Pragma, 'no-cache');
  assert.equal(seen[0].options.headers['x-vercel-protection-bypass'], 'test-preview-bypass-only');
  assert.equal(seen[0].options.cache, 'no-store');
  assert.equal(seen[0].options.redirect, 'manual');
  assert.equal(seen[0].options.method, 'GET');
  assert.doesNotMatch(JSON.stringify(result), /test-preview-bypass-only/);
});

test('21st request shared across both routes proves Redis-origin 429 but not instance count', async () => {
  const routes = [];
  let calls = 0;
  const result = await probeProtectedRedisPreview({
    url: preview, confirm21: true, authorizedRequests: 21, now: () => 0,
    fetcher: async (url) => {
      calls++;
      routes.push(new URL(url).pathname);
      return calls === 21 ? denied() : ok();
    },
  });
  assert.equal(result.state, 'partial');
  assert.equal(result.requests, 21);
  assert.equal(result.admitted, 20);
  assert.deepEqual(result.pathsChecked, ['actions', 'prs']);
  assert.equal(result.crossInstanceVerified, false);
  assert.equal(result.releaseAuthorized, false);
  assert.equal(result.reason, 'redis-attributed-429-same-client-only');
  assert.equal(calls, 21);
  assert.equal(routes.filter(path => path === '/api/public-actions').length, 11);
  assert.equal(routes.filter(path => path === '/api/public-prs').length, 10);
  // A request that carries an unrecognized _nexusena_rate_check query is
  // rejected with HTTP 400 by the modern public API before Redis, making
  // the former test appear broken regardless of actual shared quota.
  assert.equal(calls, 21);
});

test('upstream or local 429 is not accepted as Redis proof', async () => {
  for (const source of ['local-fallback', 'github-upstream', undefined]) {
    let calls = 0;
    const result = await probeProtectedRedisPreview({
      url: preview, confirm21: true, authorizedRequests: 21, now: () => 0,
      fetcher: async () => ++calls === 21 ? denied(source ?? '') : ok(),
    });
    assert.equal(calls, 21);
    assert.deepEqual([result.state, result.reason],
      ['inconclusive', '429-not-attributed-to-redis']);
  }
});

test('early Redis 429 remains inconclusive because quota may have prior traffic', async () => {
  let calls = 0;
  const result = await probeProtectedRedisPreview({
    url: preview, confirm21: true, authorizedRequests: 21, now: () => 0,
    fetcher: async () => ++calls === 2 ? denied() : ok(),
  });
  assert.equal(calls, 2);
  assert.equal(result.state, 'inconclusive');
  assert.equal(result.reason, 'shared-quota-already-in-use-or-window-moved');
});

test('preview authentication and stale code stop after one harmless request', async () => {
  for (const response of [
    new Response('', { status: 302, headers: { location: 'https://vercel.com/login' } }),
    new Response('', { status: 401 }),
    new Response('', { status: 403 }),
  ]) {
    let calls = 0;
    const result = await probeProtectedRedisPreview({
      url: preview, confirm21: true, authorizedRequests: 21,
      fetcher: async () => { calls++; return response; },
    });
    assert.equal(result.state, 'blocked');
    assert.equal(result.reason, 'preview-authentication-required');
    assert.equal(calls, 1);
  }
  const invalid = await probeProtectedRedisPreview({
    url: preview, confirm21: true, authorizedRequests: 21,
    fetcher: async () => Response.json({}, {headers:{'x-vercel-cache':'MISS'}}),
  });
  assert.equal(invalid.state, 'blocked');
  assert.equal(invalid.reason, 'redis-not-active-or-old-deployment');
});

test('CDN cache hits and overlong probes cannot prove an origin decision', async () => {
  const cached = await probeProtectedRedisPreview({
    url: preview, confirm21: true, authorizedRequests: 21, fetcher: async () => new Response('{}', {
      status: 200, headers: { ...headers, 'x-vercel-cache': 'HIT' },
    }),
  });
  assert.equal(cached.state, 'inconclusive');
  assert.equal(cached.reason, 'edge-cache-hit-not-an-origin-proof');

  let clock = 0;
  let calls = 0;
  const stale = await probeProtectedRedisPreview({
    url: preview, confirm21: true, authorizedRequests: 21, now: () => clock,
    fetcher: async () => { calls++; clock += 56_000; return ok(); },
  });
  assert.equal(calls, 1);
  assert.equal(stale.state, 'inconclusive');
  assert.equal(stale.reason, 'test-window-expired');
});


test('origin evidence never passes when CDN state is stale, revalidated, absent or unknown', async () => {
  for (const cacheState of ['STALE','REVALIDATED','PRERENDER','HIT',undefined]) {
    let calls = 0;
    const result = await probeProtectedRedisPreview({
      url: preview, confirm21: true, authorizedRequests: 21, now: () => 0,
      fetcher: async () => {
        calls++;
        return new Response('{}', {
          status: calls === 21 ? 429 : 200,
          headers: {
            'x-nexusena-rate-limit-mode': 'shared-redis',
            ...(cacheState ? {'x-vercel-cache':cacheState} : {}),
          },
        });
      },
    });
    assert.equal(result.state, 'inconclusive',cacheState);
    assert.equal(result.reason, cacheState === 'HIT' ?
      'edge-cache-hit-not-an-origin-proof' : 'edge-cache-state-not-confirmed');
    assert.equal(calls,1,'never spend further requests if first origin is unverified');
  }
});

test('CDN BYPASS is an eligible status but is never cross-instance proof', async () => {
  let calls=0;
  const result = await probeProtectedRedisPreview({
    url: preview, confirm21: true, authorizedRequests: 21, now: () => 0,
    fetcher: async () => {
      calls++;
      return calls === 21
        ? new Response('{}',{status:429,headers:{
            'x-nexusena-rate-limit-source':'shared-redis',
            'x-vercel-cache':'BYPASS',
            'cache-control':'no-store','retry-after':'10',
          }})
        : new Response('{}',{status:200,headers:{
            'x-nexusena-rate-limit-mode':'shared-redis','x-vercel-cache':'BYPASS',
          }});
    },
  });
  assert.equal(result.state,'partial');
  assert.equal(result.requests,21);
  assert.equal(result.crossInstanceVerified,false);
});

test('invalid URL never sends bypass token to any host', async () => {
  let calls = 0;
  const result = await probeProtectedRedisPreview({
    url: 'https://nexus-devops-intelligence-redteam.vercel.app/',
    bypassToken: 'must-not-leak',
    confirm21: true,
    fetcher: async () => { calls++; return ok(); },
  });
  assert.equal(result.state, 'blocked');
  assert.equal(calls, 0);
  assert.doesNotMatch(JSON.stringify(result), /must-not-leak/);
});

test('unavailable and malformed 429 fail instead of claiming pass', async () => {
  const unauthorized = await probeProtectedRedisPreview({
    url: preview, authorizedRequests: 1, fetcher: async () => { throw new Error('private token details'); },
  });
  assert.equal(unauthorized.state, 'blocked');
  assert.equal(unauthorized.reason, 'network-or-auth-failure');
  assert.doesNotMatch(JSON.stringify(unauthorized), /private token/);
  for (const [name, response] of [
    ['invalid-retry',new Response('', {status: 429, headers:{
      'x-nexusena-rate-limit-source':'shared-redis', 'retry-after':'999',
      'cache-control':'no-store','x-vercel-cache':'MISS'}})],
    ['missing-no-store',new Response('', {status: 429, headers:{
      'x-nexusena-rate-limit-source':'shared-redis', 'retry-after':'30',
      'x-vercel-cache':'MISS'}})],
  ]) {
    const result = await probeProtectedRedisPreview({
      url: preview, confirm21: true, authorizedRequests: 21,
      fetcher: async () => response,
    });
    assert.equal(result.state, 'inconclusive', name);
    assert.equal(result.reason, '429-not-attributed-to-redis');
  }
});

test('both public routes in the bounded diagnostic use only one accepted repository field', async () => {
  const urls = [];
  const result = await probeProtectedRedisPreview({
    url: preview, confirm21: true, authorizedRequests: 21, now: () => 0,
    fetcher: async (url, init) => {
      const target = new URL(url);
      urls.push(target);
      assert.equal(target.origin, new URL(preview).origin);
      assert.deepEqual([...target.searchParams.keys()], ['repository']);
      assert.equal(target.searchParams.get('repository'), 'senanurcetin/nexusena-devops-intelligence');
      assert.equal(target.searchParams.has('_nexusena_rate_check'), false);
      assert.equal(init.headers['Cache-Control'], 'no-cache, no-store, max-age=0');
      assert.equal(init.headers.Pragma, 'no-cache');
      return urls.length === 21 ? denied() : ok();
    },
  });
  assert.equal(result.state, 'partial');
  assert.equal(urls.length, 21);
  assert.deepEqual(new Set(urls.map(u => u.pathname)),
    new Set(['/api/public-actions', '/api/public-prs']));
});

test('default probe and mismatched authorization perform zero GETs, including Redis preflight', async () => {
  for(const options of [
    {url:preview},
    {url:preview,confirm21:true},
    {url:preview,authorizedRequests:21},
    {url:preview,confirm21:true,authorizedRequests:1},
    {url:preview,authorizedRequests:0},
    {url:preview,confirm21:true,authorizedRequests:-1},
    {url:preview,confirm21:true,authorizedRequests:1000},
  ]){
    let calls=0;
    const result=await probeProtectedRedisPreview({
      ...options,fetcher:async()=>{calls++;throw Error('must not connect');},
    });
    assert.equal(calls,0,JSON.stringify(options));
    assert.equal(result.requests,0);
    assert.equal(result.state,'blocked');
    assert.equal(result.reason,'explicit-origin-request-authorization-required');
    assert.equal(result.crossInstanceVerified,false);
    assert.equal(result.releaseAuthorized,false);
  }
});

test('21st HTTP 429 cannot be labeled G06 PASS, including perfectly attributed response', async () => {
  let count=0;
  const result=await probeProtectedRedisPreview({
    url:preview,authorizedRequests:21,confirm21:true,now:()=>0,
    fetcher:async()=>++count===21?denied():ok(),
  });
  assert.equal(result.state,'partial');
  assert.equal(result.reason,'redis-attributed-429-same-client-only');
  assert.equal(result.requests,21);
  assert.equal(result.admitted,20);
  assert.equal(result.crossInstanceVerified,false);
  assert.equal(result.releaseAuthorized,false);
});

test('CLI defaults and incomplete or unsupported 21-request flags never initiate fetch', async () => {
  const {spawnSync}=await import('node:child_process');
  const {fileURLToPath}=await import('node:url');
  const file=fileURLToPath(new URL('../scripts/verify-protected-redis-preview.mjs',import.meta.url));
  const redacted='test-owner-preview-bypass-do-not-print';
  const origin=preview;
  for (const args of [
    ['--preview-url',origin],
    ['--preview-url',origin,'--confirm-21-request-test'],
    ['--preview-url',origin,'--confirm-1-request','--confirm-21-request-test'],
    ['--preview-url',origin,'--confirm-1-request','--approve-free-tier-21-origin-reads'],
    ['--preview-url',origin,'--confirm-21-request-test','--unrecognized-unsafe-option'],
  ]) {
    const p=spawnSync(process.execPath,[file,...args],{
      env:{...process.env,NEXUSENA_PREVIEW_PROTECTION_BYPASS:redacted},
      timeout:9000,encoding:'utf8',
    });
    assert.equal(p.status,2,JSON.stringify(args));
    const output=JSON.parse(p.stdout);
    assert.equal(output.requests,0,JSON.stringify(args));
    assert.equal(output.state,'blocked');
    assert.doesNotMatch(p.stdout+p.stderr,/test-owner-preview-bypass-do-not-print/);
  }
});
