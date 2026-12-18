import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const wf = readFileSync('.github/workflows/release-image.yml', 'utf8');

test('release image workflow keeps write scopes on the publish job only', () => {
  assert.match(wf, /^permissions:\n {2}contents: read$/m);
  assert.doesNotMatch(wf, /pull_request/);
  const publish = wf.slice(wf.indexOf('  publish:'), wf.indexOf('  verify:'));
  const verify = wf.slice(wf.indexOf('  verify:'));
  for (const scope of ['packages: write', 'id-token: write', 'attestations: write']) {
    assert.ok(publish.includes(scope), scope);
    assert.ok(!verify.includes(scope), 'verify must not get ' + scope);
  }
});

test('third-party actions are pinned to full commit SHAs', () => {
  for (const [, ref] of wf.matchAll(/uses: (docker\/[^\s]+|actions\/attest-build-provenance[^\s]*)/g)) {
    assert.match(ref, /@[a-f0-9]{40}$/, ref);
  }
});

test('image is scanned before push, has SBOM and provenance, and is verified after an anonymous pull', () => {
  assert.ok(wf.indexOf('--ignore-unfixed --exit-code 1') < wf.indexOf('push: true'));
  assert.match(wf, /sbom: true/);
  assert.match(wf, /provenance: mode=max/);
  assert.match(wf, /docker logout ghcr\.io/);
  assert.match(wf, /gh attestation verify/);
  assert.match(wf, /node scripts\/verify-community-runtime\.mjs/);
  assert.match(wf, /does not match \$TAG/);
});

test('no moving latest tag is published', () => {
  assert.match(wf, /flavor: latest=false/);
});
