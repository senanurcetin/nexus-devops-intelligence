#!/usr/bin/env node
// Inspect merged upstream PRs; never count open or self-owned PRs.
import { pathToFileURL } from 'node:url';

const API = 'https://api.github.com';
const PAGE_SIZE = 100;
const MAX_PAGES = 10;

export function validateLogin(login) {
  if (typeof login !== 'string' || !/^[a-zA-Z\d](?:[a-zA-Z\d-]{0,37}[a-zA-Z\d])?$/.test(login)) {
    throw new Error('GitHub username must have 1–39 characters (letters, digits or interior hyphens)');
  }
  return login;
}

function yearAgo(now) {
  const d = new Date(now);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

function repoFromApiUrl(url) {
  if (typeof url !== 'string') return null;
  const match = /^https:\/\/api\.github\.com\/repos\/([a-zA-Z\d-]{1,39})\/([a-zA-Z\d_.-]+)$/.exec(url);
  return match ? `${match[1]}/${match[2]}` : null;
}

function utcMergeMillis(value) {
  // Search/issues normally contains pull_request.merged_at. Treat malformed,
  // non-UTC and overflowed dates as unverifiable instead of normalizing them.
  if (typeof value !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)) return null;
  const millis = Date.parse(value);
  if (!Number.isFinite(millis) ||
      new Date(millis).toISOString() !== value.replace(/Z$/, value.includes('.') ? 'Z' : '.000Z')) return null;
  return millis;
}

async function searchPages(login, state, cutoff, fetchImpl, exactWindow = null) {
  const qualifier = state === 'merged' ? `is:merged merged:>=${cutoff}` : 'is:open';
  const query = `author:${login} is:pr ${qualifier} -user:${login}`;
  const observed = new Map();
  const checkedIds = new Set();
  let totalCount = null;
  let seenRows = 0;
  let excludedBeforeExactWindow = 0;
  let complete = true;
  let pagesRead = 0;

  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = `${API}/search/issues?q=${encodeURIComponent(query)}&per_page=${PAGE_SIZE}&page=${page}`;
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'nexusena-oss-upstream-audit/1.0', 'X-GitHub-Api-Version': '2022-11-28' },
      signal: AbortSignal.timeout(10000),
    });
    if (!response?.ok) throw new Error(`GitHub search returned HTTP ${response?.status ?? 'unknown'}; ${state} count not verified`);
    const result = await response.json();
    if (!Array.isArray(result?.items) || !Number.isSafeInteger(result?.total_count) || result.total_count < 0) {
      throw new Error('Malformed GitHub search response; count not verified');
    }
    pagesRead++;
    if (totalCount === null) totalCount = result.total_count;
    if (result.total_count !== totalCount || result.incomplete_results !== false ||
        result.items.length > PAGE_SIZE) complete = false;
    seenRows += result.items.length;
    // A nonconforming provider page is not evidence of complete pagination.
    // Inspect at most the requested page size even when upstream returns more.
    for (const item of result.items.slice(0, PAGE_SIZE)) {
      const repo = repoFromApiUrl(item?.repository_url);
      const url = item?.html_url;
      const match = typeof url === 'string' ? /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)$/.exec(url) : null;
      if (!repo || !match || repo.toLowerCase() !== `${match[1]}/${match[2]}`.toLowerCase() ||
          match[1].toLowerCase() === login.toLowerCase() ||
          typeof item?.user?.login !== 'string' || item.user.login.toLowerCase() !== login.toLowerCase() ||
          item?.state !== (state === 'merged' ? 'closed' : 'open') ||
          !item?.pull_request || !Number.isSafeInteger(Number(match[3])) || Number(match[3]) < 1 ||
          !Number.isSafeInteger(item?.number) || item.number !== Number(match[3])) {
        complete = false;
        continue;
      }
      const id = `${repo.toLowerCase()}#${Number(match[3])}`;
      if (checkedIds.has(id)) {
        complete = false;
        continue;
      }
      checkedIds.add(id);
      if (state === 'merged') {
        const merged = utcMergeMillis(item.pull_request.merged_at);
        if (merged === null || merged > exactWindow.end) {
          complete = false;
          continue;
        }
        if (merged < exactWindow.start) {
          // GitHub searches by UTC *calendar day*, not the exact timestamp.
          // A same-day earlier merge is an expected, safely excluded hit.
          // A hit before the queried day indicates inconsistent search data.
          if (merged >= Date.parse(`${cutoff}T00:00:00.000Z`)) {
            excludedBeforeExactWindow++;
          } else {
            complete = false;
          }
          continue;
        }
      }
      observed.set(url, {
        repository: repo,
        number: Number(match[3]),
        url,
        title: typeof item.title === 'string' ? item.title : '',
        ...(state === 'merged' ? { merged_at: item.pull_request.merged_at } : {}),
      });
    }
    if (seenRows >= totalCount) break;
    if (result.items.length !== PAGE_SIZE) { complete = false; break; }
  }
  // Every returned hit must be an eligible PR or an expected same-day exclusion.
  // Duplicate, unverifiable and incomplete rows still invalidate confirmation.
  if (totalCount > MAX_PAGES * PAGE_SIZE || seenRows !== totalCount ||
      observed.size + excludedBeforeExactWindow !== seenRows) complete = false;
  // GitHub Search pagination is not snapshot-isolated. Even unique hits and a
  // stable reported total cannot prove no PR moved between separate page reads.
  if (pagesRead > 1) complete = false;
  return {
    github_reported_matches: totalCount,
    observed_valid_external_prs: observed.size,
    excluded_before_exact_window: excludedBeforeExactWindow,
    confirmed_count: complete ? observed.size : null,
    complete,
    pages_read: pagesRead,
    prs: [...observed.values()].sort((a, b) => a.repository.localeCompare(b.repository) || a.number - b.number),
  };
}

export async function auditUpstreamPRs(login, { fetchImpl = fetch, now = new Date() } = {}) {
  validateLogin(login);
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new Error('Invalid snapshot date');
  const cutoff = yearAgo(now);
  const exactStart = new Date(now);
  exactStart.setUTCFullYear(exactStart.getUTCFullYear() - 1);
  const merged = await searchPages(login, 'merged', cutoff, fetchImpl, {
    start: exactStart.getTime(), end: now.getTime(),
  });
  const open = await searchPages(login, 'open', cutoff, fetchImpl);
  return {
    github_user: login,
    snapshot_utc: now.toISOString(),
    merged_since_utc_date: cutoff,
    merged_since_utc_timestamp: exactStart.toISOString(),
    merged_in_other_owners_repositories: merged,
    open_in_other_owners_repositories: open,
    caution: 'GitHub search is a discovery snapshot, not Anthropic approval. Open PRs never count. Verify merge dates, authorship, repository ownership, substantive contribution and program terms before submission.',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) {
    console.error('Usage: node scripts/oss-upstream-pr-audit.mjs GITHUB_LOGIN');
    process.exitCode = 2;
  } else {
    try {
      console.log(JSON.stringify(await auditUpstreamPRs(process.argv[2]), null, 2));
    } catch (error) {
      console.error(`Upstream PR audit failed: ${error instanceof Error ? error.message : 'unknown error'}`);
      process.exitCode = 1;
    }
  }
}
