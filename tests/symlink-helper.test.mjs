import test from 'node:test';
import assert from 'node:assert/strict';
import { symlinkOrSkip } from './helpers/symlink.mjs';

const fakeContext = () => {
  const skipped = [];
  return { skipped, skip: message => skipped.push(message) };
};

test('symlinkOrSkip creates the link and does not skip when allowed', async () => {
  const t = fakeContext();
  const calls = [];
  const ok = await symlinkOrSkip(t, 'target', 'link', {
    symlink: async (...args) => { calls.push(args); },
  });
  assert.equal(ok, true);
  assert.deepEqual(calls, [['target', 'link']]);
  assert.deepEqual(t.skipped, []);
});

test('symlinkOrSkip skips on EPERM (Windows without Developer Mode)', async () => {
  const t = fakeContext();
  const ok = await symlinkOrSkip(t, 'target', 'link', {
    symlink: async () => { throw Object.assign(new Error('operation not permitted'), { code: 'EPERM' }); },
  });
  assert.equal(ok, false);
  assert.deepEqual(t.skipped, ['symlinks not permitted on this host']);
});

test('symlinkOrSkip still fails on any other error', async () => {
  const t = fakeContext();
  await assert.rejects(symlinkOrSkip(t, 'target', 'link', {
    symlink: async () => { throw Object.assign(new Error('exists'), { code: 'EEXIST' }); },
  }), /exists/);
  assert.deepEqual(t.skipped, []);
});
