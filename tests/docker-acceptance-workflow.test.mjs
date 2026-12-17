import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync('.github/workflows/docker-acceptance.yml', 'utf8');
const script = readFileSync('scripts/docker-ubuntu-acceptance.sh', 'utf8');

test('docker acceptance runs on a native Ubuntu runner with read-only default permissions', () => {
  assert.match(workflow, /runs-on: ubuntu-24\.04/);
  assert.match(workflow, /^permissions:\n {2}contents: read$/m);
  assert.doesNotMatch(workflow, /pull_request_target/);
});

test('trivy scanner is pinned by digest, never a mutable tag', () => {
  assert.match(workflow, /TRIVY_IMAGE: aquasec\/trivy@sha256:[a-f0-9]{64}\n/);
  assert.doesNotMatch(workflow, /aquasec\/trivy:(latest|canary|\d)/);
  assert.doesNotMatch(workflow, /trivy-action/);
});

test('scan report is checked by the reviewed verifier and fixable HIGH and CRITICAL findings fail the job', () => {
  assert.match(workflow, /verify-community-vulnerability-report\.mjs/);
  assert.match(workflow, /--severity HIGH,CRITICAL --ignore-unfixed --exit-code 1/);
});

test('acceptance script refuses WSL and non-Ubuntu hosts and reuses the runtime verifier', () => {
  assert.match(script, /^set -euo pipefail$/m);
  assert.match(script, /ID:-}" = ubuntu/);
  assert.match(script, /microsoft \/proc\/version/);
  assert.match(script, /node scripts\/verify-community-runtime\.mjs/);
});

test('failure modes cover busy port, no network and a stopped daemon', () => {
  assert.match(script, /address already in use/);
  assert.match(script, /--network none/);
  assert.match(script, /systemctl stop docker\.socket docker\.service/);
  assert.match(script, /Cannot connect to the Docker daemon/i);
});
