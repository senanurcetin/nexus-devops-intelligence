/**
 * Customer review report (`nexusena.review-report/v1`): one bounded, read-only,
 * source-linked evidence report for a public repository, filling sections 1-7
 * of docs/CUSTOMER_REVIEW_DELIVERABLE_TEMPLATE_DRAFT.md.
 *
 * Split into collect (network, injected fetcher), build (pure), render (pure)
 * so everything except the CLI is tested offline with synthetic fixtures.
 * No token is ever sent, no write request is made, and every third-party
 * string is sanitised and treated as data.
 */
import { loadPublicActions, loadPublicPulls } from './github-public-client.ts';
import { parsePublicRepository, isHeadSha } from './github-public-actions.ts';
import { buildJarvisDigest, sanitizeDigestText } from './nexusena-jarvis-digest.ts';
import { collectCommitChecks } from './nexusena-commit-checks.mjs';
import { collectWorkflowObservations, WORKFLOW_REQUEST_BUDGET } from './nexusena-workflow-hygiene.mjs';

export const REVIEW_REPORT_SCHEMA = 'nexusena.review-report/v1';
export const MAX_FINDINGS = 5;
/**
 * Upper bound of anonymous GitHub GETs per report: 1 runs + 1 PR list + 5 PR
 * details + 2 commit checks + workflow files (1 listing + up to 8 files) = 18.
 */
export const REVIEW_REQUEST_BUDGET = 9 + WORKFLOW_REQUEST_BUDGET;

const SERVICES = {
  snapshot: 'Snapshot review',
  'review-pack': 'Review Pack',
};

const TOKEN_PATTERNS = [
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{20,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  /\bBearer\s+[A-Za-z0-9._~+/-]{16,}=*/gi,
];

/** True when text contains something shaped like a credential. */
export const containsTokenLikeText = text => TOKEN_PATTERNS.some(re => new RegExp(re.source, re.flags).test(text));

/** Sanitise third-party text: control/bidi characters, length cap, token-like strings redacted. */
export function cleanText(value, limit = 300) {
  let text = sanitizeDigestText(value, limit);
  for (const re of TOKEN_PATTERNS) text = text.replace(new RegExp(re.source, re.flags), '[redacted]');
  return text;
}

const GITHUB_URL = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.\-/#?=&%]*)?$/;
/** Only canonical https://github.com links are kept; anything else becomes null. */
export const safeGithubUrl = value =>
  typeof value === 'string' && value.length <= 400 && GITHUB_URL.test(value) && !containsTokenLikeText(value)
    ? value : null;

/**
 * Network step. Uses only the existing bounded loaders; counts every request.
 * `clock` returns the current Date (injected for deterministic tests).
 */
export async function collectReviewEvidence({ repository, fetcher = fetch, clock = () => new Date() }) {
  parsePublicRepository(repository);
  const requests = [];
  const counted = (url, init) => {
    requests.push(String(url));
    if (requests.length > REVIEW_REQUEST_BUDGET) throw new Error('request budget exceeded');
    return fetcher(url, init);
  };
  const actions = await loadPublicActions(repository, counted);
  const actionsReceipt = { status: actions.status, body: actions.body, receivedAtUtc: clock().toISOString() };
  const pulls = await loadPublicPulls(repository, counted);
  const pullsReceipt = { status: pulls.status, body: pulls.body, receivedAtUtc: clock().toISOString() };

  let commitChecks = null;
  const newest = actions.status === 200 ? actions.body?.runs?.[0] : undefined;
  if (newest && isHeadSha(newest.head_sha)) {
    // Never use a token here, whatever the environment says.
    commitChecks = await collectCommitChecks({
      repository, sha: newest.head_sha, fetcher: counted, now: clock, token: null, allowToken: false,
    });
  }
  const workflowObservations = await collectWorkflowObservations({ repository, fetcher: counted });
  return { repository, actionsReceipt, pullsReceipt, commitChecks, workflowObservations, requestCount: requests.length };
}

function sourceSection(digest, commitChecks) {
  const sources = [
    { source: 'workflow_runs', ...digest.sources.actions },
    { source: 'pull_requests', ...digest.sources.pull_requests },
  ];
  if (commitChecks) {
    const names = { checks: 'commit_check_runs', commit_statuses: 'commit_statuses' };
    for (const [key, state] of Object.entries(commitChecks.sources)) {
      sources.push({ source: names[key] ?? 'commit_' + key, state, http_status: null, received_at_utc: state === 'verified' ? commitChecks.generated_at_utc : null });
    }
  } else {
    sources.push({ source: 'commit_checks', state: 'not_requested', http_status: null, received_at_utc: null });
  }
  return sources;
}

function cleanObservations(obs) {
  if (!obs) return null;
  return {
    ...obs,
    files_skipped: obs.files_skipped.map(x => ({ file: cleanText(x.file, 100), reason: cleanText(x.reason, 60) })),
    items: obs.items.map(it => ({
      file: cleanText(it.file, 100), file_url: safeGithubUrl(it.file_url), kind: it.kind,
      label: cleanText(it.label, 80), detail: cleanText(it.detail, 160),
    })),
  };
}

function findingKey(f) {
  return (f.source_url ?? '') + '|' + f.reported_signal;
}

/** Pure: compare a re-run with the first run (Review Pack). */
export function compareReports(previous, current) {
  if (!previous || previous.schema !== REVIEW_REPORT_SCHEMA) throw new Error('--rerun-of must be a ' + REVIEW_REPORT_SCHEMA + ' report');
  if (previous.engagement.repository !== current.engagement.repository) throw new Error('--rerun-of is for a different repository');
  const before = new Set(previous.findings.map(findingKey));
  const after = new Set(current.findings.map(findingKey));
  const stateOf = (r, source) => r.sources.find(s => s.source === source)?.state ?? 'absent';
  const sourceChanges = [...new Set([...previous.sources, ...current.sources].map(s => s.source))]
    .filter(source => stateOf(previous, source) !== stateOf(current, source))
    .map(source => ({ source, before: stateOf(previous, source), after: stateOf(current, source) }));
  const counts = ['inspected', 'failed'].map(k => ({
    measure: 'workflow_' + k, before: previous.summary.workflow[k], after: current.summary.workflow[k],
  })).concat(['inspected', 'conflicts', 'unknown'].map(k => ({
    measure: 'pull_requests_' + k, before: previous.summary.pull_requests[k], after: current.summary.pull_requests[k],
  }))).filter(c => c.before !== c.after);
  return {
    first_run_generated_at_utc: previous.generated_at_utc,
    new_findings: current.findings.filter(f => !before.has(findingKey(f))).map(f => f.n),
    resolved_findings: previous.findings.filter(f => !after.has(findingKey(f)))
      .map(f => ({ reported_signal: f.reported_signal, source_url: f.source_url })),
    source_changes: sourceChanges,
    count_changes: counts,
    note: 'GitHub changes over time; differences are expected and are not defects.',
  };
}

/**
 * Pure: build the report object from collected evidence.
 * @param {{ evidence: any, service?: string, now: Date, tool: { version: string, sha: string }, previous?: any,
 *   workflowObservations?: any }} input
 */
export function buildReviewReport({ evidence, service = 'snapshot', now, tool, previous = null, sample = false }) {
  if (!SERVICES[service]) throw new Error('service must be snapshot or review-pack');
  const repository = evidence.repository;
  parsePublicRepository(repository);
  const digest = buildJarvisDigest({
    repository, actions: evidence.actionsReceipt, pullRequests: evidence.pullsReceipt, now,
  });
  const findings = digest.investigations.slice(0, MAX_FINDINGS).map((item, i) => ({
    n: i + 1,
    severity: item.severity,
    source_type: item.source_type,
    title: cleanText(item.title, 160),
    reported_signal: cleanText(item.reported_signal, 160),
    suggested_next_step: cleanText(item.next_step, 300),
    source_url: safeGithubUrl(item.source_url),
    reviewer_verification: '',
    next_human_action: '',
  }));
  const sources = sourceSection(digest, evidence.commitChecks);
  if (evidence.workflowObservations) {
    sources.push({ source: 'workflow_files', state: evidence.workflowObservations.state, http_status: null,
      received_at_utc: evidence.workflowObservations.state === 'verified' ? now.toISOString() : null });
  }
  const cc = evidence.commitChecks;
  const report = {
    schema: REVIEW_REPORT_SCHEMA,
    generated_at_utc: now.toISOString(),
    sample: Boolean(sample),
    engagement: {
      repository,
      repository_url: 'https://github.com/' + repository,
      service: SERVICES[service],
      requested_by: sample ? 'Sample (no customer)' : '',
      reviewed_by: '',
      tool: 'NEXUSENA DevOps Intelligence ' + cleanText(tool.version, 40) + ' (' + cleanText(tool.sha, 40) + ')',
      produced_by: 'npm run review:report -- ' + repository,
      request_count: evidence.requestCount,
      request_budget: REVIEW_REQUEST_BUDGET,
    },
    access: { mode: 'read_only', token_used: false, write_actions: [], merge_approval: false, release_authorized: false },
    sources,
    rate_limited: sources.filter(s => s.state === 'rate_limited').map(s => s.source),
    summary: {
      posture: cleanText(digest.posture.headline, 200),
      workflow: {
        inspected: digest.posture.workflow.inspected,
        failed: digest.posture.workflow.failed,
        truncated: digest.posture.workflow.truncated,
      },
      pull_requests: {
        inspected: digest.posture.pullRequests.inspected,
        conflicts: digest.posture.pullRequests.conflicts,
        unknown: digest.posture.pullRequests.unknown,
        more_open_may_exist: digest.posture.pullRequests.moreOpenMayExist,
      },
      newest_commit_checks: cc ? {
        commit_sha: cc.commit_sha,
        commit_url: safeGithubUrl('https://github.com/' + repository + '/commit/' + cc.commit_sha),
        observed_state: cc.observed_state,
        counts: cc.counts,
      } : null,
    },
    sample_limits: [
      'At most the 10 most recent workflow runs and 5 open pull requests were inspected; older activity was not.',
      'Public repository only, anonymous GitHub REST GET requests; GitHub rate limits and eventual consistency apply.',
      'Mergeability and review state may be unknown for some pull requests; unknown is reported as unknown.',
      'Point-in-time view at the receipt times shown; it can be stale minutes later.',
    ],
    does_not_prove: [
      'It is not a security audit, a vulnerability assessment, a dependency review or a production reliability rating.',
      'It does not give a flake rate, a root cause, a risk score or an AI diagnosis; it only counts and links what GitHub reported.',
      'It is not approval to merge, release, deploy, retry or roll back. Those decisions stay with a named human.',
      'An unobserved issue is never evidence that CI or a pull request is safe.',
      'All repository-derived text (workflow names, titles, branch names) is untrusted third-party data.',
    ],
    data_handling: [
      'Produced on the reviewer\'s own machine from anonymous reads of public GitHub endpoints.',
      'No credentials, tokens or private repositories were used; no write request was made.',
      sample
        ? 'This sample is published in the maintainer\'s own repository. A customer report is kept outside any repository and is not committed.'
        : 'The report is kept outside any repository and is not committed.',
    ],
    findings,
    workflow_observations: cleanObservations(evidence.workflowObservations ?? null),
    sign_off: { signed: false, reviewed_by: '', date: '', statement: 'The reviewer confirms the links in the findings table were opened and the statements match their sources, and that no merge or release decision was taken from this document alone.' },
  };
  if (previous) report.changed_since_first_run = compareReports(previous, report);
  return report;
}

const mdEscape = text => String(text).replace(/[\\`*_[\]<>|#]/g, ch => '\\' + ch);
const mdLink = (label, url) => url ? `[${mdEscape(label)}](${url})` : mdEscape(label) + ' (no verified link)';

/** Pure: Markdown rendering of a report. */
export function renderReportMarkdown(r) {
  const out = [];
  const e = r.engagement;
  out.push(`# Repository CI/PR evidence report: ${mdEscape(e.repository)}`, '');
  if (r.sample) {
    out.push('> SAMPLE REPORT. Produced on the maintainer\'s own public repository to show the format.', '> Not a customer deliverable; section 7 is intentionally left unsigned.', '');
  }
  out.push(`Schema \`${r.schema}\`. Generated ${r.generated_at_utc}. Not a security audit. Unsigned until section 7 is signed.`, '');
  out.push('## 1. Engagement record', '', '| Field | Value |', '| --- | --- |');
  out.push(`| Repository reviewed | ${mdLink(e.repository, safeGithubUrl(e.repository_url))} |`);
  out.push(`| Service | ${mdEscape(e.service)} |`);
  out.push(`| Requested by / reviewed by | ${mdEscape(e.requested_by || '...')} / ${mdEscape(e.reviewed_by || '...')} |`);
  out.push(`| Review date (UTC) | ${r.generated_at_utc} |`);
  out.push(`| Tool version | ${mdEscape(e.tool)} |`);
  out.push(`| How it was produced | \`${e.produced_by}\` |`);
  out.push(`| GitHub requests | ${e.request_count} of a ${e.request_budget}-request budget, anonymous GET only |`, '');
  out.push('### Sources', '', '| Source | State | HTTP | Received (UTC) |', '| --- | --- | --- | --- |');
  for (const s of r.sources) out.push(`| ${s.source} | ${s.state} | ${s.http_status ?? '-'} | ${s.received_at_utc ?? '-'} |`);
  out.push('');
  if (r.rate_limited.length) {
    out.push('### Rate-limited sources', '', 'GitHub rate-limited these sources. Their data is missing from this report and was not guessed:', '');
    for (const s of r.rate_limited) out.push(`- ${s}`);
    out.push('');
  }
  out.push('## 2. Summary', '', `- Posture: ${mdEscape(r.summary.posture)}`);
  const w = r.summary.workflow, p = r.summary.pull_requests;
  out.push(`- Workflow runs inspected: ${w.inspected}, confirmed failures: ${w.failed}${w.truncated ? ' (more runs exist)' : ''}`);
  out.push(`- Open pull requests inspected: ${p.inspected}, reported conflicts: ${p.conflicts}, merge state unknown: ${p.unknown}${p.more_open_may_exist ? ' (more open PRs may exist)' : ''}`);
  const c = r.summary.newest_commit_checks;
  out.push(c
    ? `- Newest sampled commit ${mdLink(c.commit_sha.slice(0, 12), c.commit_url)}: ${c.observed_state}, ${c.counts.success} success, ${c.counts.failure} failure, ${c.counts.pending} pending`
    : '- Newest sampled commit: checks not requested (no verified workflow run with a commit SHA)');
  out.push('');
  out.push('## 3. Sample limits', '', ...r.sample_limits.map(t => `- ${t}`), '');
  out.push('## 4. What this report does not prove', '', ...r.does_not_prove.map(t => `- ${t}`), '');
  out.push('## 5. Data handling', '', ...r.data_handling.map(t => `- ${t}`), '');
  out.push('## 6. Findings and reviewer notes', '');
  if (r.findings.length === 0) {
    out.push('No signal was observed in the verified sample. This is not evidence that CI or pull requests are safe.', '');
  } else {
    out.push('| # | Evidence link | Reported signal | Suggested next step | Reviewer verification | Next human action |', '| --- | --- | --- | --- | --- | --- |');
    for (const f of r.findings) {
      out.push(`| ${f.n} | ${mdLink(f.title, f.source_url)} | ${mdEscape(f.reported_signal)} | ${mdEscape(f.suggested_next_step)} | ${mdEscape(f.reviewer_verification)} | ${mdEscape(f.next_human_action)} |`);
    }
    out.push('');
  }
  if (r.workflow_observations) out.push(...renderObservationsMarkdown(r.workflow_observations));
  if (r.changed_since_first_run) {
    const d = r.changed_since_first_run;
    out.push('## Changed since first run', '', `First run: ${d.first_run_generated_at_utc}. ${d.note}`, '');
    out.push(`- New findings in this run: ${d.new_findings.length ? d.new_findings.map(n => '#' + n).join(', ') : 'none'}`);
    out.push(`- Findings from the first run no longer reported: ${d.resolved_findings.length ? d.resolved_findings.map(f => mdLink(f.reported_signal, f.source_url)).join('; ') : 'none'}`);
    for (const s of d.source_changes) out.push(`- Source ${s.source}: ${s.before} -> ${s.after}`);
    for (const m of d.count_changes) out.push(`- ${m.measure}: ${m.before} -> ${m.after}`);
    out.push('');
  }
  out.push('## 7. Human sign-off', '', r.sign_off.signed
    ? `Reviewed by ${mdEscape(r.sign_off.reviewed_by)} on ${mdEscape(r.sign_off.date)}.`
    : 'NOT SIGNED. Reviewed by: ............................ Date: ............', '', r.sign_off.statement, '');
  return out.join('\n');
}

/** Section for workflow-file observations (filled by M4); safe if absent. */
export function renderObservationsMarkdown(obs) {
  const out = ['## Workflow hygiene observations (not a security audit)', ''];
  if (obs.state !== 'verified') {
    out.push(`Workflow files: ${obs.state}. Observations were not produced and were not guessed.`, '');
    return out;
  }
  if (!obs.items.length) {
    out.push(`${obs.files_read} workflow file(s) read; none of the checked patterns was observed.`, '');
    return out;
  }
  out.push('| File | Observation | Detail |', '| --- | --- | --- |');
  for (const o of obs.items) out.push(`| ${mdLink(o.file, o.file_url)} | ${mdEscape(o.label)} | ${mdEscape(o.detail)} |`);
  out.push('');
  if (obs.files_skipped.length) out.push(...obs.files_skipped.map(x => `- Not analysed: ${mdEscape(x.file)} (${mdEscape(x.reason)})`), '');
  out.push(`${obs.files_read} workflow file(s) read. ${mdEscape(obs.note)}`, '');
  return out;
}

const htmlEscape = text => String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** Print-ready HTML for a report. */
export function renderReportHtml(r) {
  return markdownToPrintHtml('CI/PR evidence report: ' + r.engagement.repository, renderReportMarkdown(r));
}

/**
 * Minimal Markdown-to-HTML for the report's own, already escaped Markdown.
 * Local, print-ready, no scripts; links are kept only for https://github.com.
 * extraCss is for our own constant layout rules only, never for report text.
 */
export function markdownToPrintHtml(title, markdown, extraCss = '') {
  const md = markdown.split('\n');
  const body = [];
  let table = null;
  let list = false;
  const inline = text => htmlEscape(text.replace(/\\([\\`*_[\]<>|#])/g, (_, ch) => '\u0000' + ch.charCodeAt(0) + '\u0001'))
    .replace(/\[([^\]]*)\]\((https:\/\/github\.com\/[^)\s]*)\)/g, (_, label, url) => `<a href="${url}">${label}</a>`)
    .replace(/`([^`]*)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\u0000(\d+)\u0001/g, (_, code) => htmlEscape(String.fromCharCode(Number(code))));
  const flushTable = () => {
    if (!table) return;
    const [head, , ...rows] = table;
    const cells = row => row.slice(1, -1).split(/(?<!\\)\|/).map(c => c.trim());
    body.push('<table><thead><tr>' + cells(head).map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
      rows.map(row => '<tr>' + cells(row).map(c => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table>');
    table = null;
  };
  for (const line of md) {
    if (line.startsWith('|')) { if (list) { body.push('</ul>'); list = false; } (table ??= []).push(line); continue; }
    flushTable();
    if (line.startsWith('- ')) { if (!list) { body.push('<ul>'); list = true; } body.push(`<li>${inline(line.slice(2))}</li>`); continue; }
    if (list) { body.push('</ul>'); list = false; }
    const h = /^(#{1,3}) (.*)$/.exec(line);
    if (h) body.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    else if (line.startsWith('> ')) body.push(`<p class="banner">${inline(line.slice(2))}</p>`);
    else if (line.trim()) body.push(`<p>${inline(line)}</p>`);
  }
  flushTable();
  if (list) body.push('</ul>');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>${htmlEscape(title)}</title>
<style>
  body { font: 11pt/1.5 system-ui, sans-serif; color: #111; max-width: 52rem; margin: 2rem auto; padding: 0 1rem; }
  h1 { font-size: 1.5rem; border-bottom: 2px solid #1f6feb; padding-bottom: .3rem; }
  h2 { font-size: 1.15rem; margin-top: 1.6rem; color: #0b3d91; }
  h3 { font-size: 1rem; }
  table { border-collapse: collapse; width: 100%; margin: .5rem 0 1rem; font-size: 9.5pt; }
  th, td { border: 1px solid #c8d1dc; padding: .3rem .45rem; text-align: left; vertical-align: top; }
  th { background: #eef3fa; }
  code { font-size: 9pt; }
  .banner { margin: .2rem 0; padding: .35rem .6rem; background: #fff4e5; border-left: 4px solid #d97706; font-weight: 600; }
  a { color: #0b57d0; overflow-wrap: anywhere; }
  td:has(a) { min-width: 11rem; }
  @page { size: A4; margin: 16mm; }
  @media print { body { margin: 0; max-width: none; } h2 { break-after: avoid; } tr { break-inside: avoid; } }
${extraCss}</style>
</head>
<body>
${body.join('\n')}
</body>
</html>
`;
}
