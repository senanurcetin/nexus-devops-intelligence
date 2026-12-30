// Customer review report for one public repository (read-only, anonymous GitHub GETs).
// Usage: npm run review:report -- owner/name [--out <dir>] [--rerun-of <report.json>] [--service snapshot|review-pack]
// Writes report.json, report.md and report.html (print to PDF from the browser).
// Exit codes: 0 report written, 2 bad arguments, 3 no verified source (report still written).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  buildReviewReport, collectReviewEvidence, renderReportHtml, renderReportMarkdown, containsTokenLikeText,
} from '../src/lib/nexusena-review-report.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const usage = 'Usage: npm run review:report -- owner/name [--out <dir>] [--rerun-of <report.json>] [--service snapshot|review-pack] [--sample]\n';

function parseArgs(argv) {
  const opts = { repository: null, out: null, rerunOf: null, service: 'snapshot', sample: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--sample') { opts.sample = true; continue; }
    if (a === '--out' || a === '--rerun-of' || a === '--service') {
      const v = argv[++i];
      if (!v) throw new Error(a + ' needs a value');
      if (a === '--out') opts.out = v; else if (a === '--rerun-of') opts.rerunOf = v; else opts.service = v;
    } else if (!opts.repository && !a.startsWith('-')) opts.repository = a;
    else throw new Error('unexpected argument ' + a);
  }
  if (!opts.repository) throw new Error('repository is required');
  return opts;
}

function toolInfo() {
  const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
  let sha = 'unknown';
  try {
    sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { /* not a git checkout */ }
  return { version, sha };
}

let opts;
try {
  opts = parseArgs(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error.message}\n${usage}`);
  process.exitCode = 2;
}
if (opts) {
  try {
    const previous = opts.rerunOf ? JSON.parse(readFileSync(resolve(opts.rerunOf), 'utf8')) : null;
    const evidence = await collectReviewEvidence({ repository: opts.repository });
    const report = buildReviewReport({ evidence, service: opts.service, now: new Date(), tool: toolInfo(), previous, sample: opts.sample });
    const stamp = report.generated_at_utc.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const dir = resolve(opts.out ?? join(root, 'engagements', opts.repository.replace('/', '__') + '-' + stamp));
    const files = {
      'report.json': JSON.stringify(report, null, 2) + '\n',
      'report.md': renderReportMarkdown(report) + '\n',
      'report.html': renderReportHtml(report),
    };
    for (const [name, text] of Object.entries(files)) {
      if (containsTokenLikeText(text)) throw new Error('refusing to write ' + name + ': token-like text found');
    }
    mkdirSync(dir, { recursive: true });
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text, 'utf8');
    const verified = report.sources.some(s => s.state === 'verified');
    process.stdout.write(`Report written to ${dir}\nGitHub requests: ${report.engagement.request_count} (budget ${report.engagement.request_budget})\n` +
      `Sources: ${report.sources.map(s => s.source + '=' + s.state).join(', ')}\nFindings: ${report.findings.length}\n`);
    process.exitCode = verified ? 0 : 3;
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : 'report failed'}\n`);
    process.exitCode = 2;
  }
}
