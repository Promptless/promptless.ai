import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderManifest } from '../../packages/starlight-signed-in/src/manifest';

const SCRIPT = fileURLToPath(new URL('../../scripts/generate-manifest.ts', import.meta.url));
const TSX_CLI = fileURLToPath(import.meta.resolve('tsx/cli'));
const GATED_ROUTE = '/docs/guides/partner-pricing/';

/** A site with one public and one signed-in docs page, and `signedInPaths` committed. */
function createSite(signedInPaths: readonly string[]): string {
  const root = mkdtempSync(path.join(tmpdir(), 'generate-manifest-'));
  const docsDir = path.join(root, 'src', 'content', 'docs', 'docs', 'guides');
  mkdirSync(docsDir, { recursive: true });
  mkdirSync(path.join(root, 'src', 'lib', 'generated'), { recursive: true });
  writeFileSync(path.join(docsDir, 'setup.mdx'), '---\ntitle: Setup\nslug: docs/guides/setup\n---\n\nPublic.\n');
  writeFileSync(
    path.join(docsDir, 'partner-pricing.mdx'),
    '---\ntitle: Partner pricing\nslug: docs/guides/partner-pricing\naccess: signed-in\n---\n\nGated.\n',
  );
  writeFileSync(path.join(root, 'signed-in-paths.ts'), renderManifest(signedInPaths));
  return root;
}

function generate(root: string): number | null {
  return spawnSync(process.execPath, [TSX_CLI, SCRIPT], { cwd: root, encoding: 'utf8' }).status;
}

test('a stale signed-in list is regenerated and stops the script before it writes the route manifest', () => {
  const root = createSite([]);
  try {
    assert.notEqual(generate(root), 0);
    assert.equal(readFileSync(path.join(root, 'signed-in-paths.ts'), 'utf8'), renderManifest([GATED_ROUTE]));
    assert.equal(existsSync(path.join(root, 'src', 'lib', 'generated', 'route-manifest.json')), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('with a current signed-in list the route manifest leaves the signed-in page out', () => {
  const root = createSite([GATED_ROUTE]);
  try {
    assert.equal(generate(root), 0);
    const manifest = JSON.parse(readFileSync(path.join(root, 'src', 'lib', 'generated', 'route-manifest.json'), 'utf8'));
    assert.deepEqual(
      manifest.map((entry: { routePath: string }) => entry.routePath),
      ['/docs/guides/setup'],
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
