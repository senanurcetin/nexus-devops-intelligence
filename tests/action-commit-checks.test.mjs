import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cell, formatSummary, runAction } from '../src/lib/nexusena-action-commit-checks.mjs';

const SHA = 'a'.repeat(40);

function report(counts, attention = [], coverage = 'both_sources') {
  return { coverage, counts: { failure: 0, pending: 0, success: 0, other: 0, ...counts }, attention };
}

function env(extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'nexusena-action-'));
  return {
    INPUT_REPOSITORY: 'octo/repo',
    INPUT_SHA: SHA,
    GITHUB_OUTPUT: join(dir, 'out'),
    GITHUB_STEP_SUMMARY: join(dir, 'summary'),
    ...extra,
  };
}

test('action.yml points at an existing entry script and declares documented inputs', () => {
  const yml = readFileSync(new URL('../action.yml', import.meta.url), 'utf8');
  assert.match(yml, /using: composite/);
  assert.ok(existsSync(new URL('../scripts/action-commit-checks.mjs', import.meta.url)));
  for (const name of ['repository:', 'sha:', 'token:', 'fail-on-failure:', 'fail-on-pending:', 'INPUT_FAIL_ON_PENDING', 'failure-count:']) {
    assert.ok(yml.includes(name), 'missing ' + name);
  }
});

test('writes outputs and step summary, and fails on observed failures by default', async () => {
  const e = env();
  const failing = { provider: 'github-actions', outcome: 'failure', name: 'test | unit',
    source_url: 'https://github.com/octo/repo/runs/1', inspection_hint: 'Open the failing test.' };
  const code = await runAction(e, async () => report({ failure: 1, success: 2 }, [failing]));
  assert.equal(code, 1);
  const out = readFileSync(e.GITHUB_OUTPUT, 'utf8');
  assert.match(out, /^coverage=both_sources$/m);
  assert.match(out, /^failure-count=1$/m);
  assert.match(out, /^success-count=2$/m);
  const summary = readFileSync(e.GITHUB_STEP_SUMMARY, 'utf8');
  assert.match(summary, /test \\\| unit/, 'pipes in check names are escaped for the markdown table');
});

test('fail-on-failure=false keeps the step green', async () => {
  const code = await runAction(env({ INPUT_FAIL_ON_FAILURE: 'false' }), async () => report({ failure: 3 }));
  assert.equal(code, 0);
});

test('fail-on-pending=true fails when a record is still pending', async () => {
  const code = await runAction(env({ INPUT_FAIL_ON_PENDING: 'true' }), async () => report({ pending: 1, success: 2 }));
  assert.equal(code, 1);
});

test('fail-on-pending defaults to false and false keeps pending records green', async () => {
  assert.equal(await runAction(env(), async () => report({ pending: 2 })), 0);
  assert.equal(await runAction(env({ INPUT_FAIL_ON_PENDING: 'false' }), async () => report({ pending: 2 })), 0);
  assert.equal(await runAction(env({ INPUT_FAIL_ON_PENDING: ' TRUE ' }), async () => report({ success: 4 })), 0);
});

test('fail-on-pending does not hide failures when fail-on-failure is off', async () => {
  const code = await runAction(env({ INPUT_FAIL_ON_FAILURE: 'false', INPUT_FAIL_ON_PENDING: 'true' }),
    async () => report({ failure: 1 }));
  assert.equal(code, 0);
});

test('rejects invalid targets before any request', async () => {
  let called = false;
  await assert.rejects(runAction(env({ INPUT_SHA: 'main' }), async () => { called = true; }));
  assert.equal(called, false);
});

test('cell escapes backslashes before other Markdown metacharacters', () => {
  assert.equal(cell('a\\|b'), 'a\\\\\\|b');
  assert.equal(cell('[x](y)\nz'), '\\[x\\](y) z');
});

test('summary explains when no source could be verified', () => {
  assert.match(formatSummary('octo/repo', SHA, report({}, [], 'none')), /no CI outcome can be inferred/);
});

test('summary warns once when either GitHub source was truncated', () => {
  const warning = /The GitHub sample was truncated\. Counts may be incomplete\./g;
  for (const truncated of [
    { checks: true, commit_statuses: false },
    { checks: false, commit_statuses: true },
    { checks: true, commit_statuses: true },
  ]) {
    const summary = formatSummary('octo/repo', SHA, { ...report({}), truncated });
    assert.equal(Array.from(summary.matchAll(warning)).length, 1, JSON.stringify(truncated));
  }
});

test('summary omits the truncation warning when neither source was truncated', () => {
  const result = { ...report({}), truncated: { checks: false, commit_statuses: false } };
  assert.doesNotMatch(formatSummary('octo/repo', SHA, result), /Counts may be incomplete/);
});

test('deploy gate example is least-privilege, waits for pending checks and holds no credentials', () => {
  const yml = readFileSync(new URL('../examples/deploy-gate.yml', import.meta.url), 'utf8');
  assert.match(yml, /^permissions:\n {2}contents: read\n {2}checks: read\n {2}statuses: read\n/m);
  assert.match(yml, /sha: \$\{\{ github\.event\.workflow_run\.head_sha \}\}/);
  assert.match(yml, /fail-on-pending: "true"/);
  assert.match(yml, /needs\.gate\.outputs\.failures == '0'/);
  assert.doesNotMatch(yml, /secrets\.|write-all|: write/);
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  assert.ok(readme.includes('](examples/deploy-gate.yml)'), 'README links the example');
  assert.match(readme, /fail-on-pending/);
});
