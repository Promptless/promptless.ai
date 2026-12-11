import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createSitemapPathFilter,
  getHiddenDocsPaths,
  getHiddenRouteManifestPaths,
  getHiddenWebsitePaths,
  normalizePathname,
} from '../../src/lib/sitemap-filter.mjs';

test('normalizes sitemap paths consistently', () => {
  assert.equal(normalizePathname('/docs/for-docs/start-here/how-promptless-works/'), '/docs/for-docs/start-here/how-promptless-works');
  assert.equal(normalizePathname('/'), '/');
  assert.equal(normalizePathname(''), '/');
});

test('collects hidden route-manifest pages', () => {
  const hiddenPaths = getHiddenRouteManifestPaths([
    { routePath: '/docs/for-docs/start-here/how-promptless-works', hidden: true },
    { routePath: '/docs/for-docs/security/self-hosting', hidden: true },
    { routePath: '/docs/for-docs/audit/model-provider-keys', hidden: true },
    { routePath: '/docs/for-docs/start-here/welcome', hidden: false },
  ]);

  assert(hiddenPaths.has('/docs/for-docs/start-here/how-promptless-works'));
  assert(hiddenPaths.has('/docs/for-docs/security/self-hosting'));
  assert(hiddenPaths.has('/docs/for-docs/audit/model-provider-keys'));
  assert(!hiddenPaths.has('/docs/for-docs/start-here/welcome'));
});

test('collects hidden website pages', () => {
  const hiddenPaths = getHiddenWebsitePaths(new URL('../../src/content/website/', import.meta.url));

  assert(hiddenPaths.has('/jobs'));
  assert(!hiddenPaths.has('/demo'));
});

test('collects hidden docs pages from source content', () => {
  const hiddenPaths = getHiddenDocsPaths(new URL('../../src/content/docs/', import.meta.url));

  assert(hiddenPaths.has('/docs/for-docs/audit/model-provider-keys'));
  // Public press page, in the sitemap and search (Manny, 2026-12-07).
  assert(!hiddenPaths.has('/docs/media-kit'));
  // A draft that is also hidden, built by `npm run dev` only.
  assert(hiddenPaths.has('/docs/internal/component-fixtures'));
  // Live but out of the nav (restored 2026-12-07).
  assert(hiddenPaths.has('/docs/for-docs/referral-program'));
  // Retired and archived (archive/LOG.md): no longer a docs page.
  assert(!hiddenPaths.has('/docs/marketing-images'));
  assert(!hiddenPaths.has('/docs/for-docs/start-here/welcome'));
});

test('filters hidden sitemap pages while preserving public ones', () => {
  const hiddenPaths = new Set([
    '/docs/for-docs/start-here/how-promptless-works',
    '/docs/for-docs/audit/model-provider-keys',
  ]);
  const filter = createSitemapPathFilter(hiddenPaths);

  assert.equal(filter('https://promptless.ai/docs/for-docs/start-here/how-promptless-works/'), false);
  assert.equal(filter('https://promptless.ai/docs/for-docs/audit/model-provider-keys/'), false);
  assert.equal(filter('https://promptless.ai/demo/'), true);
});
