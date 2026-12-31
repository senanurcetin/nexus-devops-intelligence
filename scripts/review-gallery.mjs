// Print-ready PDF and marketplace gallery images for one review report, made locally
// with a headless Chrome or Edge already on the machine (no download, no service).
// Usage: node --import tsx scripts/review-gallery.mjs <report.json> <out-dir> [--browser <path>] [--gate-sha <sha>]
// --gate-sha adds the deploy-gate job summary for that commit (2 anonymous GETs, same text the Action writes).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { collectCommitChecks } from '../src/lib/nexusena-commit-checks.mjs';
import { formatSummary } from '../src/lib/nexusena-action-commit-checks.mjs';
import { markdownToPrintHtml, renderReportHtml, renderReportMarkdown, REVIEW_REPORT_SCHEMA } from '../src/lib/nexusena-review-report.mjs';

const [reportPath, outDir, ...rest] = process.argv.slice(2);
const opt = name => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
const browserArg = opt('--browser');
const gateSha = opt('--gate-sha');
if (!reportPath || !outDir || rest.some((a, i) => i % 2 === 0 && !['--browser', '--gate-sha'].includes(a))) {
  process.stderr.write('Usage: review-gallery <report.json> <out-dir> [--browser <path>] [--gate-sha <sha>]\n');
  process.exit(2);
}
const report = JSON.parse(readFileSync(resolve(reportPath), 'utf8'));
if (report.schema !== REVIEW_REPORT_SCHEMA) throw new Error('not a ' + REVIEW_REPORT_SCHEMA + ' report');

const candidates = [browserArg,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const browser = candidates.find(p => existsSync(p));
if (!browser) throw new Error('no local Chrome/Edge found; pass --browser <path>');

const out = resolve(outDir);
mkdirSync(out, { recursive: true });
const md = renderReportMarkdown(report);
const sections = md.split(/\n(?=## )/);
const head = sections[0];
const pick = prefix => sections.find(s => s.startsWith('## ' + prefix));
// Title plus the SAMPLE banner (if any) on every gallery image.
const title = head.split('\n').filter(l => l.startsWith('# ') || l.startsWith('> ')).join('\n');
// A gallery image shows one 1200 x 900 screen and cuts off whatever is below it, so the pages use the
// full width, and the longest one (record, sources and summary) is scaled down to fit.
const wide = '  body { max-width: 66rem; }\n';
const wideAndSmaller = '  body { max-width: 74rem; zoom: .9; }\n';
const pages = {
  'report.html': renderReportHtml(report),
  'gallery-1-report.html': markdownToPrintHtml('Report', [head, pick('1.'), pick('2.')].filter(Boolean).join('\n'), wideAndSmaller),
  'gallery-2-findings.html': markdownToPrintHtml('Findings', [title, pick('6.'), pick('7.')].filter(Boolean).join('\n'), wide),
  'gallery-3-workflow-observations.html': markdownToPrintHtml('Workflow observations', [title, pick('Workflow hygiene') ?? '## Workflow hygiene observations\n\nNot produced.'].join('\n'), wide),
};
if (gateSha) {
  const repository = report.engagement.repository;
  const result = await collectCommitChecks({ repository, sha: gateSha.toLowerCase(), token: null, allowToken: false });
  const gate = formatSummary(repository, gateSha.toLowerCase(), result);
  pages['gallery-4-deploy-gate-summary.html'] = markdownToPrintHtml('Deploy gate job summary', [
    '# Deploy gate: GitHub Actions job summary',
    '> Text the NEXUSENA commit checks Action writes to the job summary, reproduced locally for one commit.',
    gate.replace(/^### /m, '## '),
  ].join('\n'), wide);
}
for (const [name, html] of Object.entries(pages)) writeFileSync(join(out, name), html, 'utf8');

const common = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars'];
const run = args => execFileSync(browser, [...common, ...args], { stdio: 'ignore', timeout: 60000 });
run(['--no-pdf-header-footer', `--print-to-pdf=${join(out, 'report.pdf')}`, pathToFileURL(join(out, 'report.html')).href]);
for (const name of Object.keys(pages).filter(n => n.startsWith('gallery-'))) {
  // 1200 x 900 (4:3), at 2x for a sharp marketplace image.
  run(['--window-size=1200,900', '--force-device-scale-factor=2', `--screenshot=${join(out, name.replace('.html', '.png'))}`,
    pathToFileURL(join(out, name)).href]);
}
process.stdout.write(`Wrote report.pdf and ${Object.keys(pages).length - 1} gallery PNGs to ${out}\n`);
