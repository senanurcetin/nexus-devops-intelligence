import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findPriceViolations } from '../src/lib/nexusena-pricing-guard.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const pricing = JSON.parse(readFileSync(join(root, 'docs/pricing.json'), 'utf8'));
// docs/agent holds the owner's work prompt, which quotes the rejected prices on purpose.
const SKIP_DIRS = new Set(['node_modules', '.next', '.git', 'engagements']);
const SKIP_PATHS = ['docs/agent/'];

function markdownFiles(dir) {
  return readdirSync(dir).flatMap(name => {
    const full = join(dir, name);
    if (SKIP_DIRS.has(name)) return [];
    if (statSync(full).isDirectory()) return markdownFiles(full);
    return name.endsWith('.md') ? [full] : [];
  });
}

test('pricing.json holds exactly the three owner-approved prices', () => {
  assert.equal(pricing.currency, 'USD');
  assert.equal(pricing.status, 'owner-approved 2026-12-18');
  assert.deepEqual(pricing.services.map(s => [s.id, s.name, s.price]), [
    ['snapshot', 'Snapshot review', 150],
    ['review-pack', 'Review Pack', 450],
    ['assisted-install', 'Assisted self-hosted install', 300],
  ]);
});

test('the guard catches unapproved prices and tiers', () => {
  const bad = [
    '| Starter review | USD 120 fixed | One public repository |',
    'Tiers: Standard USD 300 for three repositories.',
    'The Review Pack costs USD 300.',
    'Snapshot review: $99.',
    '| Price | USD 120 | USD 300 | USD 450 |',
    'Decided: Upwork catalog, USD 120 / 300 / 450',
  ];
  for (const line of bad) {
    assert.ok(findPriceViolations(line, pricing).length > 0, line);
  }
  const good = [
    'Snapshot review USD 150, Review Pack USD 450, Assisted self-hosted install USD 300.',
    '| Snapshot review | USD 150 fixed | One public repository |',
    'A CI/CD pipeline audit on Contra starts at USD 400.',
    'small businesses with less than USD 10 million annual revenue',
    'reviews are commonly listed from USD 500-1,000 <!-- pricing-guard: quote -->',
  ];
  for (const line of good) {
    assert.deepEqual(findPriceViolations(line, pricing), [], line);
  }
});

test('no Markdown file in the repository states another service price', () => {
  const problems = markdownFiles(root)
    .map(file => relative(root, file).replace(/\\/g, '/'))
    .filter(rel => !SKIP_PATHS.some(p => rel.startsWith(p)))
    .flatMap(rel => findPriceViolations(readFileSync(join(root, rel), 'utf8'), pricing)
      .map(v => `${rel}:${v.line} ${v.reason}`));
  assert.deepEqual(problems, []);
});
