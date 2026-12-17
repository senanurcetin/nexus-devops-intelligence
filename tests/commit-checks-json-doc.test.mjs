import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCommitCheckReport } from '../src/lib/nexus-commit-checks.mjs';

const SHA = 'b'.repeat(40);
const doc = readFileSync(new URL('../docs/COMMIT_CHECKS_JSON.md', import.meta.url), 'utf8');

test('JSON schema doc lists every top-level and record field the report emits', () => {
  const report = buildCommitCheckReport({
    repository: 'octo/repo', sha: SHA,
    checks: { state: 'verified', data: { total_count: 1, check_runs: [
      { id: 1, head_sha: SHA, name: 'test', status: 'completed', conclusion: 'failure', app: { slug: 'github-actions' } },
    ] } },
    statuses: { state: 'verified', data: { sha: SHA, total_count: 1, statuses: [{ context: 'Vercel', state: 'success' }] } },
  });
  assert.match(doc, new RegExp('`' + report.schema.replace(/[./]/g, '\\$&') + '`'));
  const fields = new Set([...Object.keys(report), ...report.items.flatMap(Object.keys)]);
  for (const field of fields) assert.ok(doc.includes('| `' + field + '` |'), 'undocumented field: ' + field);
});

test('README CLI section links the JSON schema doc', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  assert.ok(readme.includes('](docs/COMMIT_CHECKS_JSON.md)'));
});
