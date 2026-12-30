import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Presentation regression only — no live API, CI quota or deployment calls.
test('NEXUSENA dashboard keeps app functionality while using sapphire brand identity', () => {
  const page = readFileSync('src/app/page.tsx', 'utf8');
  const css = readFileSync('src/app/globals.css', 'utf8');
  for (const expected of ['nexusena-devops', 'nexusena-devops-hero', 'nexusena-devops-card',
      'Public API · Read-only preview', '/api/public-actions', '/api/public-prs']) {
    assert.ok(page.includes(expected), expected);
  }
  assert.ok(css.includes('#071829'));
  assert.ok(css.includes('#4ea8ff'));
  assert.ok(css.includes('prefers-reduced-motion'));
  assert.ok(page.includes('nexusena-devops-section'));
  assert.ok(page.includes('nexusena-devops-evidence'));
  assert.ok(page.includes('nexusena-devops-investigations'));
  assert.ok(page.includes('nexusena-devops-eyebrow'));
  assert.ok(page.includes('nexusena-devops-lockup'));
  assert.ok(page.includes('NEXUSENA Developer Intelligence home'));
  assert.ok(page.includes('nexusena-devops-evidence-note'));
  assert.ok(page.includes('nexusena-devops-data-state'));
  assert.ok(page.includes('actionsReceivedAt'));
  assert.ok(page.includes('pullsReceivedAt'));
  assert.equal((page.match(/if \(result\.data\) setActionsReceivedAt\(/g) ?? []).length, 1);
  assert.equal((page.match(/if \(result\.data\) setPullsReceivedAt\(/g) ?? []).length, 1);
  assert.ok(page.includes('Last successful source responses'));
  assert.ok(page.includes('no verified response for this selection'));
  assert.ok(css.includes('.nexusena-devops-received-at'));
  assert.ok(page.includes('PARTIAL DATA · REVIEW PANEL ERRORS'));
  assert.ok(page.includes('BOTH SOURCE PANELS UNAVAILABLE'));
  assert.ok(page.includes('Retry both GitHub source panels'));
  assert.ok(page.includes("if (actions.error) refreshPanel('actions', selectedRepo);"));
  assert.ok(page.includes("if (pulls.error) refreshPanel('prs', selectedRepo);"));
  assert.ok(page.includes('Retry GitHub Actions source panel'));
  assert.ok(page.includes('Retry GitHub PR source panel'));
  assert.ok(css.includes('.nexusena-devops-retry'));
  assert.ok(page.includes("actions.error && pulls.error ? 'failed'"));
  assert.ok(css.includes('data-state="failed"'));
  assert.ok(page.includes('BOTH SOURCE PANELS LOADED'));
  assert.ok(css.includes('data-state="warning"'));
  assert.ok(css.includes('.nexusena-devops-company'));
  assert.ok(css.includes('.nexusena-devops-event'));
  assert.ok(page.includes('nexusena-devops-warning'));
  assert.ok(page.includes('bg-[#4ea8ff]'));
  assert.ok(css.includes('.nexusena-devops-warning'));
});
