import { symlink as fsSymlink } from 'node:fs/promises';

/**
 * Create a file symlink for a test, or skip that test when the host does not
 * allow symlinks (Windows without Developer Mode or admin rights reports
 * EPERM). Any other error still fails the test. Returns true when the link
 * exists and the symlink assertions should run.
 */
export async function symlinkOrSkip(t, target, path, { symlink = fsSymlink } = {}) {
  try {
    await symlink(target, path);
    return true;
  } catch (error) {
    if (error?.code !== 'EPERM') throw error;
    t.skip('symlinks not permitted on this host');
    return false;
  }
}
