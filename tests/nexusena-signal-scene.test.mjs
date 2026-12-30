import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placeSignalBars } from '../src/components/nexusena-signal-scene.tsx';

const scene = readFileSync(new URL('../src/components/nexusena-signal-scene.tsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/app/page.tsx', import.meta.url), 'utf8');

test('bar heights scale with counts and stay visible at zero', () => {
  const bars = placeSignalBars(
    [{ key: 'a', label: 'A', count: 0, tone: 'good' }, { key: 'b', label: 'B', count: 4, tone: 'bad' }],
    [{ key: 'c', label: 'C', count: 2, tone: 'wait' }],
  );
  assert.equal(bars.length, 3);
  assert.ok(bars[0].height > 0 && bars[0].height < bars[2].height);
  assert.ok(bars[1].height > bars[2].height);
  assert.ok(bars[0].x < 0 && bars[2].x > 0, 'workflow left, PRs right');
});

test('scene is decorative, motion-safe and has a text twin', () => {
  assert.match(scene, /aria-hidden="true"/);
  assert.match(scene, /prefers-reduced-motion: reduce/);
  assert.match(scene, /frameloop=\{reducedMotion \? 'demand' : 'always'\}/);
  assert.match(scene, /fallback=/, 'WebGL-less browsers get a static fallback');
  assert.match(scene, /className="sr-only">\{summary\}/);
  assert.doesNotMatch(scene, /fetch\(|XMLHttpRequest/, 'the scene makes no requests');
});

test('page loads the scene client-only from already loaded samples', () => {
  assert.match(page, /dynamic\(\(\) => import\('@\/components\/nexusena-signal-scene'\), \{\s*ssr: false/);
  assert.match(page, /workflowOutcomeCount\(actionsSample, outcome\.key\)/);
  assert.match(page, /pullBucketCount\(pullsSample, bucket\.key\)/);
});

test('three.js bundle waits for idle time and skips Save-Data', () => {
  assert.match(page, /requestIdleCallback\(\(\) => setSceneReady\(true\)/);
  assert.match(page, /connection\?\.saveData\) return;/);
  assert.match(page, /\{sceneReady\s*\? <NexusenaSignalScene/);
});
