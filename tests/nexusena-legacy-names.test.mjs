import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readSetting } from '../src/lib/nexusena-env.mjs';
import { collectCommitChecks, buildCommitCheckReport } from '../src/lib/nexusena-commit-checks.mjs';
import { isPublicCommitChecks } from '../src/lib/nexusena-commit-checks-guard.ts';
import { safePublicPanelReceipt } from '../src/lib/nexusena-panel-request.ts';

const sha = 'a'.repeat(40);

test('a setting is read under its old name only when the new name is not set', () => {
  assert.equal(readSetting('NEXUSENA_DEVOPS_PORT', { NEXUS_DEVOPS_PORT: '3001' }), '3001');
  assert.equal(readSetting('NEXUSENA_DEVOPS_PORT', { NEXUSENA_DEVOPS_PORT: '3002', NEXUS_DEVOPS_PORT: '3001' }), '3002');
  assert.equal(readSetting('NEXUSENA_DEVOPS_PORT', { NEXUSENA_DEVOPS_PORT: '', NEXUS_DEVOPS_PORT: '3001' }), '');
  assert.equal(readSetting('NEXUSENA_DEVOPS_PORT', {}), undefined);
});

test('an old token is still sent only with an explicit opt-in', async () => {
  const names = ['NEXUSENA_GITHUB_TOKEN', 'NEXUSENA_DEVOPS_ALLOW_GITHUB_TOKEN',
    'NEXUS_GITHUB_TOKEN', 'NEXUS_DEVOPS_ALLOW_GITHUB_TOKEN'];
  const before = Object.fromEntries(names.map(n => [n, process.env[n]]));
  const authorization = async env => {
    for (const n of names) delete process.env[n];
    Object.assign(process.env, env);
    const seen = [];
    await collectCommitChecks({ repository: 'owner/repo', sha, fetcher: async (_url, init) => {
      seen.push(new Headers(init.headers).get('authorization'));
      return new Response('{}', { status: 503 });
    } });
    return seen;
  };
  try {
    assert.ok((await authorization({ NEXUS_GITHUB_TOKEN: 'synthetic' })).every(v => v === null));
    assert.ok((await authorization({ NEXUS_GITHUB_TOKEN: 'synthetic', NEXUS_DEVOPS_ALLOW_GITHUB_TOKEN: '1' }))
      .every(v => v?.endsWith('synthetic')));
    assert.ok((await authorization({ NEXUS_GITHUB_TOKEN: 'synthetic', NEXUS_DEVOPS_ALLOW_GITHUB_TOKEN: '1',
      NEXUSENA_DEVOPS_ALLOW_GITHUB_TOKEN: '0' })).every(v => v === null));
  } finally {
    for (const n of names) { if (before[n] === undefined) delete process.env[n]; else process.env[n] = before[n]; }
  }
});

test('cached responses with the old schema id and headers are still accepted, unknown ids are not', () => {
  const unavailable = { state: 'unavailable' };
  const report = buildCommitCheckReport({ repository: 'owner/repo', sha, checks: unavailable, statuses: unavailable, now: new Date() });
  assert.equal(report.schema, 'nexusena.devops.commit-checks/v1');
  for (const [schema, ok] of [[report.schema, true], ['nexus.devops.commit-checks/v1', true], ['other.devops.commit-checks/v1', false]]) {
    assert.equal(isPublicCommitChecks({ ...report, schema }, 'owner/repo', sha), ok, schema);
  }
  const receipt = safePublicPanelReceipt(new Response('{}', { headers: { 'X-Nexus-Rate-Limit-Mode': 'shared-redis' } }));
  assert.equal(receipt.admission, 'shared-redis');
});

test('the old Linux start script and settings still start the service', { skip: process.platform === 'win32' }, () => {
  const run = (script, env) => spawnSync('bash', [script], { encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env } });
  for (const script of ['ops/linux/start-nexus-devops.sh', 'ops/linux/start-nexusena-devops.sh']) {
    const r = run(script, { NEXUS_DEVOPS_PORT: '80' });
    assert.equal(r.status, 64, r.stderr);
    assert.match(r.stderr, /NEXUSENA_DEVOPS_PORT must be 1024-65535/);
  }
});

test('the Linux installer replaces the old unit and the uninstaller removes both', { skip: process.platform === 'win32' }, () => {
  const home = mkdtempSync(join(tmpdir(), 'nexusena-units-'));
  try {
    const bin = join(home, 'bin'), units = join(home, 'config/systemd/user');
    mkdirSync(bin); mkdirSync(units, { recursive: true });
    writeFileSync(join(bin, 'systemctl'), `#!/bin/sh\necho "$@" >> "${home}/calls"\n`);
    chmodSync(join(bin, 'systemctl'), 0o755);
    const env = { PATH: `${bin}:${process.env.PATH}`, HOME: home, USER: 'tester', XDG_CONFIG_HOME: join(home, 'config') };
    writeFileSync(join(units, 'nexus-devops.service'), 'old');
    const run = script => { const r = spawnSync('bash', [script], { encoding: 'utf8', env }); assert.equal(r.status, 0, r.stderr); };
    run('ops/linux/install-user-service.sh');
    assert.equal(existsSync(join(units, 'nexus-devops.service')), false);
    assert.match(readFileSync(join(units, 'nexusena-devops.service'), 'utf8'), /NEXUSENA_DEVOPS_PORT=3000/);
    const calls = readFileSync(join(home, 'calls'), 'utf8');
    assert.ok(calls.indexOf('disable --now nexus-devops.service') < calls.indexOf('enable --now nexusena-devops.service'));
    writeFileSync(join(units, 'nexus-devops.service'), 'old');
    run('ops/linux/uninstall-user-service.sh');
    assert.equal(existsSync(join(units, 'nexus-devops.service')) || existsSync(join(units, 'nexusena-devops.service')), false);
  } finally { rmSync(home, { recursive: true, force: true }); }
});
