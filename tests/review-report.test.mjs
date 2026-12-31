import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import {
  buildReviewReport, collectReviewEvidence, compareReports, containsTokenLikeText, markdownToPrintHtml, renderReportHtml,
  renderReportMarkdown, REVIEW_REQUEST_BUDGET, REVIEW_REPORT_SCHEMA,
} from '../src/lib/nexusena-review-report.mjs';

// Synthetic fixtures only: a made-up public repository, no real data.
const repo = 'example-org/example-repo';
const sha = 'a'.repeat(40);
const token = 'ghp_' + 'Z9'.repeat(18);
const T0 = Date.parse('2026-12-18T10:00:00.000Z');
const golden = name => new URL('./fixtures/review-report/' + name, import.meta.url);
const update = process.env.UPDATE_GOLDEN === '1';
const tool = { version: '0.0.0-test', sha: 'f'.repeat(40) };

const run = (id, conclusion, name = 'Build') => ({
  id, name, event: 'push', status: 'completed', conclusion, created_at: '2026-12-18T09:00:00Z',
  head_sha: sha, head_branch: 'main', html_url: `https://github.com/${repo}/actions/runs/${id}`,
});
const runs = {
  total_count: 3,
  workflow_runs: [
    run(103, 'failure', 'Deploy | <b>prod</b> ' + token),
    run(102, 'failure', 'Deploy | <b>prod</b> ' + token),
    run(101, 'success'),
  ],
};
const pr = (number, draft = false) => ({
  number, title: 'Change ' + number, draft, updated_at: '2026-12-18T08:00:00Z',
  html_url: `https://github.com/${repo}/pull/${number}`, user: { login: 'contributor' },
});
const prDetail = (number, mergeable, state) => ({
  number, mergeable, mergeable_state: state, html_url: `https://github.com/${repo}/pull/${number}`,
});
const checks = {
  total_count: 2, check_runs: [
    { id: 1, head_sha: sha, name: 'Tests', status: 'completed', conclusion: 'failure', app: { slug: 'github-actions' } },
    { id: 2, head_sha: sha, name: 'Lint', status: 'completed', conclusion: 'success', app: { slug: 'github-actions' } },
  ],
};
const statuses = { sha, total_count: 0, statuses: [] };

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function fixtureFetcher({ rateLimitPulls = false } = {}) {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, init });
    assert.ok(!init?.method || init.method === 'GET', 'GET only');
    const auth = init?.headers?.Authorization ?? init?.headers?.authorization;
    assert.equal(auth, undefined, 'no token is ever sent');
    const u = new URL(url);
    assert.equal(u.host, 'api.github.com');
    const p = u.pathname;
    if (p.endsWith('/actions/runs')) return json(200, runs);
    if (p.endsWith('/pulls')) return rateLimitPulls
      ? new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '0', 'content-type': 'application/json' } })
      : json(200, [pr(7), pr(8)]);
    if (p.endsWith('/pulls/7')) return json(200, prDetail(7, false, 'dirty'));
    if (p.endsWith('/pulls/8')) return json(200, prDetail(8, true, 'clean'));
    if (p.endsWith('/check-runs')) return json(200, checks);
    if (p.endsWith('/status')) return json(200, statuses);
    if (p.endsWith('/contents/.github/workflows')) return json(200, [{ name: 'ci.yml', type: 'file', size: 200 }]);
    if (p.endsWith('/contents/.github/workflows/ci.yml')) return json(200, {
      encoding: 'base64', html_url: `https://github.com/${repo}/blob/main/.github/workflows/ci.yml`,
      content: Buffer.from('on: [pull_request]\njobs:\n  test:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: vendor/setup@v3\n      - run: npm ci\n').toString('base64'),
    });
    return json(404, {});
  };
  return { calls, fetcher };
}

const clock = () => { let t = T0; return () => new Date((t += 1000)); };

async function makeReport(opts = {}, previous = null) {
  const { calls, fetcher } = fixtureFetcher(opts);
  const evidence = await collectReviewEvidence({ repository: repo, fetcher, clock: clock() });
  const report = buildReviewReport({ evidence, now: new Date(T0 + 30_000), tool, previous });
  return { report, calls };
}

test('collects within the request budget, GET only, no token', async () => {
  const { report, calls } = await makeReport();
  assert.ok(calls.length <= REVIEW_REQUEST_BUDGET);
  assert.equal(report.engagement.request_count, calls.length);
  assert.equal(calls.length, 8); // runs, PR list, 2 PR details, check-runs, status, workflow listing, 1 file
  assert.equal(REVIEW_REQUEST_BUDGET, 18);
});

test('report fills sections 1-7 and matches the golden files', async () => {
  const { report } = await makeReport();
  assert.equal(report.schema, REVIEW_REPORT_SCHEMA);
  assert.ok(report.findings.length > 0 && report.findings.length <= 5);
  for (const f of report.findings) {
    assert.match(f.source_url, /^https:\/\/github\.com\/example-org\/example-repo\//);
    assert.equal(f.reviewer_verification, '');
  }
  assert.equal(report.sign_off.signed, false);
  const md = renderReportMarkdown(report) + '\n';
  const js = JSON.stringify(report, null, 2) + '\n';
  if (update) { writeFileSync(golden('snapshot.md'), md); writeFileSync(golden('snapshot.json'), js); }
  assert.equal(md, readFileSync(golden('snapshot.md'), 'utf8'));
  assert.equal(js, readFileSync(golden('snapshot.json'), 'utf8'));
  for (const n of ['1. Engagement record', '3. Sample limits', '4. What this report does not prove',
    '5. Data handling', '6. Findings and reviewer notes', '7. Human sign-off', 'NOT SIGNED',
    'Workflow hygiene observations (not a security audit)', 'vendor/setup@v3']) {
    assert.ok(md.includes(n), n);
  }
});

test('a rate-limited source yields an explicit rate_limited section and nothing is guessed', async () => {
  const { report } = await makeReport({ rateLimitPulls: true });
  assert.deepEqual(report.rate_limited, ['pull_requests']);
  assert.equal(report.sources.find(s => s.source === 'pull_requests').state, 'rate_limited');
  assert.equal(report.summary.pull_requests.inspected, 0);
  const md = renderReportMarkdown(report);
  assert.match(md, /### Rate-limited sources[\s\S]*- pull_requests/);
});

test('no report output contains a token-like string, even when GitHub text does', async () => {
  const { report } = await makeReport();
  for (const text of [JSON.stringify(report), renderReportMarkdown(report), renderReportHtml(report)]) {
    assert.equal(containsTokenLikeText(text), false);
    assert.ok(!text.includes(token));
  }
});

test('HTML is print-ready, script-free and escapes repository text', async () => {
  const { report } = await makeReport();
  const html = renderReportHtml(report);
  assert.match(html, /@media print/);
  assert.match(html, /Content-Security-Policy" content="default-src 'none'/);
  assert.doesNotMatch(html, /<script|<b>prod<\/b>|javascript:/i);
  assert.match(html, /<a href="https:\/\/github\.com\/example-org\/example-repo\//);
});

test('--rerun-of adds a changed-since-first-run section', async () => {
  const first = (await makeReport({ rateLimitPulls: true })).report;
  const { report } = await makeReport({}, JSON.parse(JSON.stringify(first)));
  const d = report.changed_since_first_run;
  assert.equal(d.first_run_generated_at_utc, first.generated_at_utc);
  assert.deepEqual(d.source_changes.find(s => s.source === 'pull_requests'), { source: 'pull_requests', before: 'rate_limited', after: 'verified' });
  assert.match(renderReportMarkdown(report), /## Changed since first run/);
  assert.throws(() => compareReports({ schema: 'other' }, report), /--rerun-of/);
});

test('--sample marks the report as a sample and keeps it unsigned', async () => {
  const { fetcher } = fixtureFetcher();
  const evidence = await collectReviewEvidence({ repository: repo, fetcher, clock: clock() });
  const report = buildReviewReport({ evidence, now: new Date(T0 + 30_000), tool, sample: true });
  assert.equal(report.sample, true);
  assert.equal(report.sign_off.signed, false);
  const md = renderReportMarkdown(report);
  assert.match(md, /^> SAMPLE REPORT\./m);
  assert.match(renderReportHtml(report), /<p class="banner">SAMPLE REPORT\./);
  assert.match(md, /This sample is published in the maintainer's own repository\./);
  assert.doesNotMatch(md, /^- The report is kept outside any repository/m);
  const customer = renderReportMarkdown(buildReviewReport({ evidence, now: new Date(T0 + 30_000), tool }));
  assert.match(customer, /^- The report is kept outside any repository and is not committed\.$/m);
});

test('links in tables wrap between words, and extra layout rules end up in the style block', async () => {
  const { report } = await makeReport();
  assert.doesNotMatch(renderReportHtml(report), /word-break: break-all/);
  const rule = '  body { max-width: 66rem; }\n';
  const html = markdownToPrintHtml('Findings', '# Title', rule);
  assert.ok(html.indexOf(rule) > html.indexOf('<style>') && html.indexOf(rule) < html.indexOf('</style>'));
  assert.ok(!markdownToPrintHtml('Findings', '# Title').includes(rule));
});
