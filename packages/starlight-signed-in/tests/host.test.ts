import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unmetHostRequirement, VERCEL_ADAPTER } from '../src/host.js';

/** Run `body` with a temporary project root holding `files`. */
function withRoot(files: string[], body: (rootDir: string) => void): void {
  const rootDir = mkdtempSync(join(tmpdir(), 'signed-in-root-'));
  try {
    for (const file of files) writeFileSync(join(rootDir, file), '');
    body(rootDir);
  } finally {
    rmSync(rootDir, { recursive: true, force: true });
  }
}

test('a site without signed-in pages has no host requirement', () => {
  withRoot([], (rootDir) => {
    assert.equal(unmetHostRequirement({ gatedCount: 0, adapterName: '@astrojs/cloudflare', rootDir }), undefined);
  });
});

test('signed-in pages need the Vercel adapter, whatever else is present', () => {
  withRoot(['middleware.ts'], (rootDir) => {
    for (const adapterName of ['@astrojs/cloudflare', '@astrojs/netlify', undefined]) {
      assert.match(unmetHostRequirement({ gatedCount: 1, adapterName, rootDir }) ?? '', /Vercel Routing Middleware/);
    }
  });
});

test('signed-in pages need a root middleware.ts, the file the leak check exercises', () => {
  for (const files of [[], ['middleware.js']]) {
    withRoot(files, (rootDir) => {
      assert.match(unmetHostRequirement({ gatedCount: 2, adapterName: VERCEL_ADAPTER, rootDir }) ?? '', /no middleware\.ts/);
    });
  }
  withRoot(['middleware.ts'], (rootDir) => {
    assert.equal(unmetHostRequirement({ gatedCount: 2, adapterName: VERCEL_ADAPTER, rootDir }), undefined);
  });
});
