import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeWorkflowText, collectWorkflowObservations, MAX_WORKFLOW_BYTES, MAX_WORKFLOW_FILES, WORKFLOW_REQUEST_BUDGET,
} from '../src/lib/nexusena-workflow-hygiene.mjs';

const kinds = text => analyzeWorkflowText(text).items.map(i => i.kind).sort();

const clean = `name: CI
on:
  push:
    branches: [main]
  pull_request:
permissions:
  contents: read
concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: true
jobs:
  test:
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          cache: npm
      - uses: third/party-action@${'a'.repeat(40)} # v1.2.3
      - run: npm ci
`;

test('a hardened workflow yields no observation', () => {
  assert.deepEqual(analyzeWorkflowText(clean), { ok: true, items: [] });
});

test('each observation is reported from a synthetic workflow', () => {
  const risky = `on: [push, pull_request_target]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: someone/deploy-action@v2
      - uses: "other/tool@main"
      - uses: ./local-action
      - uses: docker://alpine:3
      - run: pip install -r requirements.txt
  reuse:
    uses: org/repo/.github/workflows/x.yml@${'b'.repeat(40)}
`;
  assert.deepEqual(kinds(risky), [
    'job_without_timeout', 'no_dependency_cache', 'no_top_level_permissions',
    'pr_workflow_without_concurrency', 'pull_request_target',
    'unpinned_third_party_action', 'unpinned_third_party_action',
  ]);
  const details = analyzeWorkflowText(risky).items.map(i => i.detail);
  assert.ok(details.includes('someone/deploy-action@v2'));
  assert.ok(details.includes('other/tool@main'));
  assert.ok(details.some(d => d.includes('"build"')));
  assert.ok(!details.some(d => d.includes('"reuse"')), 'reusable workflow calls have no timeout-minutes');
});

test('a step-level timeout does not count as a job timeout; commented lines are ignored', () => {
  const text = `on: push
permissions: {}
jobs:
  a:
    runs-on: ubuntu-latest
    # timeout-minutes: 5
    steps:
      - run: make
        timeout-minutes: 5
`;
  assert.deepEqual(kinds(text), ['job_without_timeout']);
});

test('quoted "on" and push-only workflows need no concurrency', () => {
  const text = `"on":\n  push:\npermissions: read-all\njobs:\n  a:\n    runs-on: x\n    timeout-minutes: 3\n    steps:\n      - run: echo ok\n`;
  assert.deepEqual(kinds(text), []);
});

test('malformed and oversized YAML fail closed with a reason', () => {
  assert.deepEqual(analyzeWorkflowText('on: push\njobs:\n\tbuild:\n'), { ok: false, reason: 'tab indentation (not valid YAML)' });
  assert.deepEqual(analyzeWorkflowText('just: text\n'), { ok: false, reason: 'no jobs block' });
  assert.deepEqual(analyzeWorkflowText('on: push\njobs:\n'), { ok: false, reason: 'empty jobs block' });
  assert.deepEqual(analyzeWorkflowText('on: push\njobs: {}\n'), { ok: false, reason: 'empty jobs block' });
  assert.deepEqual(analyzeWorkflowText('a'.repeat(MAX_WORKFLOW_BYTES + 1)), { ok: false, reason: 'oversized' });
  assert.deepEqual(analyzeWorkflowText(null), { ok: false, reason: 'not text' });
});

test('hostile text in workflow files is neutralised', () => {
  const text = `on: push\njobs:\n  build:\n    runs-on: x\n    steps:\n      - uses: a/b\u202e\u0007@v1\u200b\n`;
  const { items } = analyzeWorkflowText(text);
  assert.ok(items.some(i => i.kind === 'unpinned_third_party_action'));
  for (const item of items) assert.doesNotMatch(item.detail, /[\u0000-\u0008\u202e\u200b]/);
  // A job id GitHub would reject is not guessed at: the file is reported as unreadable.
  assert.equal(analyzeWorkflowText(`on: push\njobs:\n  "evil\u202ejob":\n    runs-on: x\n`).ok, false);
});

// Network collector with a synthetic fetcher.
const repo = 'example-org/example-repo';
const b64 = s => Buffer.from(s, 'utf8').toString('base64');
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const entry = n => ({ name: n, type: 'file', size: 100, path: '.github/workflows/' + n });

function fetcherFor(names, { rateLimitAfter = Infinity, contents = () => clean } = {}) {
  const calls = [];
  const fetcher = async url => {
    calls.push(url);
    const u = new URL(url);
    assert.equal(u.host, 'api.github.com');
    if (calls.length > rateLimitAfter) return new Response('{}', { status: 429, headers: { 'retry-after': '60' } });
    if (u.pathname.endsWith('/contents/.github/workflows')) return json(200, names.map(entry));
    const file = decodeURIComponent(u.pathname.split('/').pop());
    return json(200, { encoding: 'base64', content: b64(contents(file)), html_url: `https://github.com/${repo}/blob/main/.github/workflows/${file}` });
  };
  return { calls, fetcher };
}

test('collector stays within budget and reports skipped files', async () => {
  const names = Array.from({ length: 11 }, (_, i) => `w${String(i).padStart(2, '0')}.yml`).concat(['README.md', '../evil.yml']);
  const { calls, fetcher } = fetcherFor(names);
  const obs = await collectWorkflowObservations({ repository: repo, fetcher });
  assert.equal(calls.length, WORKFLOW_REQUEST_BUDGET);
  assert.equal(obs.files_read, MAX_WORKFLOW_FILES);
  assert.equal(obs.files_found, 11, 'non-YAML and path-like names are ignored');
  assert.deepEqual(obs.files_skipped.map(s => s.reason), Array(3).fill('not read: file limit'));
  assert.equal(obs.state, 'verified');
});

test('collector reports observations with file links, and rate limits as such', async () => {
  const { fetcher } = fetcherFor(['ci.yml', 'deploy.yml'], { contents: f => f === 'ci.yml' ? clean : 'on: push\njobs:\n  d:\n    runs-on: x\n' });
  const obs = await collectWorkflowObservations({ repository: repo, fetcher });
  assert.deepEqual(obs.items.map(i => [i.file, i.kind]), [['deploy.yml', 'no_top_level_permissions'], ['deploy.yml', 'job_without_timeout']]);
  assert.equal(obs.items[0].file_url, `https://github.com/${repo}/blob/main/.github/workflows/deploy.yml`);

  const limited = await collectWorkflowObservations({ repository: repo, fetcher: fetcherFor(['a.yml', 'b.yml'], { rateLimitAfter: 1 }).fetcher });
  assert.equal(limited.state, 'rate_limited');
  assert.deepEqual(limited.files_skipped.map(s => s.reason), ['not read: rate limited', 'not read: rate limited']);

  const none = await collectWorkflowObservations({ repository: repo, fetcher: async () => json(404, {}) });
  assert.equal(none.state, 'no_workflows_directory');
});

test('oversized and malformed file responses are skipped, not analysed', async () => {
  const calls = [];
  const fetcher = async url => {
    calls.push(url);
    if (url.endsWith('/workflows')) return json(200, [{ ...entry('big.yml'), size: MAX_WORKFLOW_BYTES + 1 }, entry('odd.yml')]);
    return json(200, { encoding: 'utf8', content: 'on: push' });
  };
  const obs = await collectWorkflowObservations({ repository: repo, fetcher });
  assert.equal(calls.length, 2, 'the oversized file is never requested');
  assert.deepEqual(obs.files_skipped, [{ file: 'big.yml', reason: 'oversized' }, { file: 'odd.yml', reason: 'unreadable response' }]);
});
