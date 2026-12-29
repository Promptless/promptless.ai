import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const fixture = JSON.parse(
  readFileSync(path.join(repoRoot, 'tests/fixtures/pre-product-split-routes.json'), 'utf8')
) as {
  sourceCommit: string;
  forDocsHtml: string[];
  markdownAndOpenGraphExcluded: string[];
  utilityHtml: string[];
};
const redirectManifest = JSON.parse(
  readFileSync(path.join(repoRoot, 'src/lib/generated/redirects.json'), 'utf8')
) as { redirects: Array<{ source: string; destination: string; permanent: boolean }> };
const vercelConfig = JSON.parse(readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8')) as {
  redirects: Array<{ source: string; has?: unknown[] }>;
};

const redirectsBySource = new Map(
  redirectManifest.redirects.map((redirect) => [redirect.source, redirect])
);

test('frozen HTML, Markdown, and Open Graph routes have direct permanent redirects', () => {
  const excluded = new Set(fixture.markdownAndOpenGraphExcluded);

  // A page that moved again after the product split (ADR adrs/0012) is still
  // one hop away: the frozen route goes where the moved page's own redirect
  // points, not to the page's old /docs/for-docs URL.
  const current = (route: string) => redirectsBySource.get(route)?.destination ?? route;

  for (const source of fixture.forDocsHtml) {
    const productPath = `/docs/for-docs${source.slice('/docs'.length)}`;
    const destination = current(productPath);
    assert.deepEqual(redirectsBySource.get(source), { source, destination, permanent: true });

    if (excluded.has(source)) continue;
    const markdownSource = `${source}.md`;
    assert.deepEqual(redirectsBySource.get(markdownSource), {
      source: markdownSource,
      destination: current(`${productPath}.md`),
      permanent: true,
    });

    const openGraphSource = `/og${source}.png`;
    assert.deepEqual(redirectsBySource.get(openGraphSource), {
      source: openGraphSource,
      destination: current(`/og${productPath}.png`),
      permanent: true,
    });
  }
});

test('historical redirects terminate directly in the canonical product namespace', () => {
  const sources = new Set(redirectManifest.redirects.map(({ source }) => source));
  const chains = redirectManifest.redirects.filter(({ destination }) => sources.has(destination));
  assert.deepEqual(chains, []);

  for (const { destination } of redirectManifest.redirects) {
    if (destination.startsWith('/docs/') && !fixture.utilityHtml.includes(destination)) {
      // A product home, such as /docs/governance, is the root of its namespace.
      assert.match(destination, /^\/docs\/(for-docs|governance)(\/|\.md$|$)/);
    }
  }
});

test('Vercel retains only host-specific redirects', () => {
  assert.ok(vercelConfig.redirects.length > 0);
  for (const redirect of vercelConfig.redirects) {
    assert.ok(redirect.has?.length, `${redirect.source} should live in Astro, not vercel.json.`);
  }
});
