/**
 * Workflow hygiene observations for a public repository's .github/workflows
 * files. Read-only: one directory listing GET plus at most MAX_WORKFLOW_FILES
 * file GETs on api.github.com. The YAML is untrusted input and is never
 * executed or fully parsed: a bounded, line-based scan reports plain facts.
 *
 * This is NOT a security audit. Each observation is a fact to check by a
 * human; "pull_request_target" is flagged for human review only.
 */
import { githubGet } from './github-public-client.ts';
import { parsePublicRepository } from './github-public-actions.ts';

export const MAX_WORKFLOW_FILES = 8;
export const MAX_WORKFLOW_BYTES = 64 * 1024;
export const MAX_WORKFLOW_LINES = 3000;
/** 1 listing + MAX_WORKFLOW_FILES file reads. */
export const WORKFLOW_REQUEST_BUDGET = 1 + MAX_WORKFLOW_FILES;

export const OBSERVATION_LABELS = {
  no_top_level_permissions: 'No top-level permissions block',
  unpinned_third_party_action: 'Third-party action not pinned to a full commit SHA',
  job_without_timeout: 'Job without timeout-minutes',
  pr_workflow_without_concurrency: 'Pull request workflow without concurrency',
  pull_request_target: 'Uses pull_request_target (for human review)',
  no_dependency_cache: 'Package manager used without dependency caching',
  unreadable: 'File could not be read as a workflow',
};

const NOTE = 'Facts from a bounded line scan of the workflow files on the default branch. ' +
  'Not a security audit; each item needs a human check at the linked file.';

const FIRST_PARTY_OWNERS = new Set(['actions', 'github']);
const PACKAGE_MANAGER = /\b(npm (?:ci|install)|yarn(?: install)?|pnpm (?:i|install)|pip3? install|poetry install|bundle install|composer install|go mod download|cargo (?:build|fetch)|gradle|mvn)\b/;
const CACHE_HINT = /(^\s*cache:\s*\S)|uses:\s*actions\/cache@|\bcache-dependency-path\b|setup-gradle|setup-go@v[4-9]/m;

const unsafe = c => c < 9 || (c > 10 && c < 32) || (c >= 127 && c <= 159) ||
  (c >= 0x200b && c <= 0x200f) || (c >= 0x202a && c <= 0x202e) || (c >= 0x2060 && c <= 0x2069) || c === 0xfeff;
const clean = (value, limit = 120) =>
  Array.from(String(value), ch => unsafe(ch.charCodeAt(0)) ? ' ' : ch).join('').replace(/\s+/g, ' ').trim().slice(0, limit);

const indentOf = line => line.length - line.trimStart().length;
const stripComment = line => line.replace(/\s+#.*$/, '').replace(/^\s*#.*$/, '');

/**
 * Pure analyzer. Returns { ok: true, items } or { ok: false, reason }.
 * Items: { kind, detail }.
 */
export function analyzeWorkflowText(text) {
  if (typeof text !== 'string') return { ok: false, reason: 'not text' };
  if (Buffer.byteLength(text, 'utf8') > MAX_WORKFLOW_BYTES) return { ok: false, reason: 'oversized' };
  if (text.includes('\t')) return { ok: false, reason: 'tab indentation (not valid YAML)' };
  const lines = text.split(/\r?\n/);
  if (lines.length > MAX_WORKFLOW_LINES) return { ok: false, reason: 'oversized' };
  const code = lines.map(stripComment);
  const topKeys = new Map();
  code.forEach((line, i) => {
    const m = /^("?)([A-Za-z_][\w-]*)\1:\s*(.*)$/.exec(line);
    if (m) topKeys.set(m[2], i);
  });
  if (!topKeys.has('jobs')) return { ok: false, reason: 'no jobs block' };
  const onKey = topKeys.has('on') ? 'on' : topKeys.has('true') ? 'true' : null; // YAML 1.1 reads `on` as true
  if (!onKey) return { ok: false, reason: 'no on block' };

  const blockOf = key => {
    const start = topKeys.get(key);
    const after = [...topKeys.values()].filter(i => i > start).sort((a, b) => a - b)[0] ?? code.length;
    return { start, end: after, lines: code.slice(start, after) };
  };
  const items = [];
  const add = (kind, detail) => items.push({ kind, detail: clean(detail) });

  const on = blockOf(onKey).lines.join('\n');
  const isPr = /\bpull_request(_target)?\b/.test(on);
  if (/\bpull_request_target\b/.test(on)) add('pull_request_target', 'Trigger runs with the base repository\'s permissions for pull requests');
  if (!topKeys.has('permissions')) add('no_top_level_permissions', 'Token permissions fall back to the repository default');
  if (isPr && !code.some(l => /^\s*concurrency:/.test(l))) add('pr_workflow_without_concurrency', 'Superseded pull request runs are not cancelled');

  // Jobs: direct children of `jobs:` at the first indentation found under it.
  const jobs = blockOf('jobs');
  const body = jobs.lines.slice(1);
  const jobIndent = body.map(l => l.trim() ? indentOf(l) : null).find(n => n !== null);
  if (jobIndent === undefined || jobIndent === 0) return { ok: false, reason: 'empty jobs block' };
  const jobStarts = [];
  body.forEach((l, i) => {
    const m = /^\s*("?)([\w-]+)\1:\s*$/.exec(l);
    if (m && indentOf(l) === jobIndent) jobStarts.push({ name: m[2], i });
  });
  if (!jobStarts.length) return { ok: false, reason: 'no job found' };
  jobStarts.forEach((job, k) => {
    const jobLines = body.slice(job.i + 1, jobStarts[k + 1]?.i ?? body.length);
    const propIndent = jobLines.map(l => l.trim() ? indentOf(l) : null).find(n => n !== null);
    const reusable = jobLines.some(l => indentOf(l) === propIndent && /^\s*uses:/.test(l));
    const hasTimeout = jobLines.some(l => indentOf(l) === propIndent && /^\s*timeout-minutes:/.test(l));
    if (!hasTimeout && !reusable) add('job_without_timeout', `Job "${job.name}" uses the 360-minute default`);
  });

  for (const l of code) {
    const m = /^\s*-?\s*uses:\s*["']?([^"'\s]+)["']?\s*$/.exec(l);
    if (!m) continue;
    const ref = m[1];
    if (ref.startsWith('./') || ref.startsWith('docker://')) continue;
    const at = ref.lastIndexOf('@');
    const owner = ref.split('/')[0].toLowerCase();
    if (FIRST_PARTY_OWNERS.has(owner)) continue;
    if (at < 0 || !/^[0-9a-f]{40}$/.test(ref.slice(at + 1))) add('unpinned_third_party_action', ref);
  }

  const all = code.join('\n');
  const pm = PACKAGE_MANAGER.exec(all);
  if (pm && !CACHE_HINT.test(all)) add('no_dependency_cache', `"${pm[1]}" without a cache setting`);

  // De-duplicate identical facts (e.g. the same action used in several steps).
  const seen = new Set();
  return { ok: true, items: items.filter(it => { const k = it.kind + '|' + it.detail; if (seen.has(k)) return false; seen.add(k); return true; }) };
}

const FILE_NAME = /^[A-Za-z0-9_.-]{1,100}\.ya?ml$/;
const BLOB_URL = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/blob\/[A-Za-z0-9_./-]+$/;

/** Network step: bounded, GET only, anonymous; every failure is reported, never guessed. */
export async function collectWorkflowObservations({ repository, fetcher }) {
  const [owner, name] = parsePublicRepository(repository);
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/contents/.github/workflows`;
  const listing = await githubGet(base, fetcher);
  if (listing.kind === 'not_found') return { state: 'no_workflows_directory', files_read: 0, files_skipped: [], items: [], note: NOTE };
  if (listing.kind !== 'ok') return { state: listing.kind === 'rate_limited' ? 'rate_limited' : 'unavailable', files_read: 0, files_skipped: [], items: [], note: NOTE };
  if (!Array.isArray(listing.data)) return { state: 'invalid', files_read: 0, files_skipped: [], items: [], note: NOTE };

  const files = listing.data
    .filter(e => e && e.type === 'file' && typeof e.name === 'string' && FILE_NAME.test(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const skipped = files.slice(MAX_WORKFLOW_FILES).map(f => ({ file: f.name, reason: 'not read: file limit' }));
  const items = [];
  let read = 0;
  let rateLimited = false;
  for (const f of files.slice(0, MAX_WORKFLOW_FILES)) {
    if (rateLimited) { skipped.push({ file: f.name, reason: 'not read: rate limited' }); continue; }
    if (Number.isSafeInteger(f.size) && f.size > MAX_WORKFLOW_BYTES) { skipped.push({ file: f.name, reason: 'oversized' }); continue; }
    const res = await githubGet(`${base}/${encodeURIComponent(f.name)}`, fetcher);
    if (res.kind === 'rate_limited') { rateLimited = true; skipped.push({ file: f.name, reason: 'not read: rate limited' }); continue; }
    if (res.kind !== 'ok' || !res.data || res.data.encoding !== 'base64' || typeof res.data.content !== 'string' ||
        res.data.content.length > MAX_WORKFLOW_BYTES * 2) {
      skipped.push({ file: f.name, reason: 'unreadable response' });
      continue;
    }
    const fileUrl = typeof res.data.html_url === 'string' && BLOB_URL.test(res.data.html_url) &&
      res.data.html_url.startsWith(`https://github.com/${owner}/${name}/`) ? res.data.html_url : null;
    const text = Buffer.from(res.data.content.replace(/\s/g, ''), 'base64').toString('utf8');
    read++;
    const result = analyzeWorkflowText(text);
    if (!result.ok) {
      items.push({ file: f.name, file_url: fileUrl, kind: 'unreadable', label: OBSERVATION_LABELS.unreadable, detail: result.reason });
      continue;
    }
    for (const it of result.items) items.push({ file: f.name, file_url: fileUrl, kind: it.kind, label: OBSERVATION_LABELS[it.kind], detail: it.detail });
  }
  return {
    state: rateLimited && read === 0 ? 'rate_limited' : 'verified',
    files_found: files.length, files_read: read, files_skipped: skipped, items, note: NOTE,
  };
}
