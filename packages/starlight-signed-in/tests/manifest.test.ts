import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { writeManifest } from '../src/manifest.js';

test('the manifest module exports every path verbatim, whatever its characters', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'signed-in-manifest-'));
  try {
    const file = join(dir, 'signed-in-paths.ts');
    const paths = ["/guides/what's-new/", '/guides/"quoted"/', '/guides/back\\slash/'];
    assert.equal(writeManifest(file, paths), true);
    assert.equal(writeManifest(file, paths), false);
    const { signedInPaths } = (await import(pathToFileURL(file).href)) as { signedInPaths: readonly string[] };
    assert.deepEqual(signedInPaths, paths);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
