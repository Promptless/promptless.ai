/**
 * Redirect rules (ADR adrs/0012) over src/lib/generated/redirects.json and the
 * static redirects in src/lib/static-redirects.mjs: one hop, never to the home
 * page, every /docs destination a live page, and `.md` and `/og/…png` twins for
 * every moved docs page.
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import matter from 'gray-matter';
import { STATIC_REDIRECTS } from '../../src/lib/static-redirects.mjs';
import { RETIRED_ROUTES } from '../../src/lib/retired-routes';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const manifest = JSON.parse(readFileSync(path.join(repoRoot, 'src/lib/generated/redirects.json'), 'utf8')) as {
  redirects: Array<{ source: string; destination: string; permanent: boolean }>;
};
const jsonRedirects = manifest.redirects;
const staticRedirects = Object.entries(STATIC_REDIRECTS as Record<string, string>).map(([source, destination]) => ({ source, destination }));
const allRedirects = [...staticRedirects, ...jsonRedirects];

/**
 * Docs redirect sources under the current product namespaces that predate the
 * twin rule, or that never were a page here, so they have no `.md` or OG twin
 * to redirect. Don't add to this list: a moved page gets all three entries.
 */
const TWIN_EXCEPTIONS: Record<string, string> = {
  '/docs/for-docs/connect/triggers/intercom-tickets': 'Removed before the twin rule; has a .md twin only.',
  '/docs/for-docs/connect/triggers/microsoft-teams-messages': 'Removed before the twin rule.',
  '/docs/for-docs/reference/integrations/intercom': 'Removed before the twin rule; has a .md twin only.',
  '/docs/for-docs/security/self-hosting/kubernetes-helm': 'Removed before the twin rule.',
  '/docs/for-docs/reference/integrations/bitbucket': 'Removed before the twin rule; has a .md twin only.',
  '/docs/for-docs/get-the-most-out/teach-promptless-a-custom-task/deprecate-and-remove-docs':
    'Removed before the twin rule; has a .md twin only.',
  '/docs/for-docs/work-the-queue/web-interface': 'Removed before the twin rule; has a .md twin only.',
  '/docs/for-docs/get-the-most-out/fluid-topics-analytics': 'Removed before the twin rule; has a .md twin only.',
  '/docs/for-docs/audit/docs-evals': 'Removed before the twin rule; has a .md twin only.',
  '/docs/for-docs/security/sso': 'Never a page on this site: a guessed short URL with search traffic.',
  '/docs/for-docs/security/trust-and-data-model': 'Never a page on this site: a guessed URL with search traffic.',
  '/docs/for-docs/connect/triggers/teammate-mcp': 'A signed-in page (ADR 0011): the build makes no .md twin or social card for it.',
};

function markdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(full);
    return /\.mdx?$/.test(entry.name) ? [full] : [];
  });
}

interface LivePage {
  hidden: boolean;
  signedIn: boolean;
}
/** Docs pages a production build serves, by route path without a trailing slash. */
const livePages = new Map<string, LivePage>();
for (const file of markdownFiles(path.join(repoRoot, 'src/content/docs'))) {
  const { data } = matter(readFileSync(file, 'utf8'));
  if (data.draft === true) continue;
  livePages.set(`/${String(data.slug).replace(/^\/+|\/+$/g, '')}`, {
    hidden: data.sidebar?.hidden === true,
    signedIn: data.access === 'signed-in',
  });
}

/** Path part of a destination: no fragment, query, or trailing slash. */
const pathOf = (destination: string) => destination.replace(/[#?].*$/, '').replace(/(.)\/$/, '$1');
const isExternal = (destination: string) => /^[a-z][a-z\d+.-]*:/i.test(destination);
// starlight-openapi generates these pages from public/openapi/api-triggers.yaml.
const isGeneratedApiPath = (route: string) => route === '/docs/for-docs/automate/api' || route.startsWith('/docs/for-docs/automate/api/');

test('every redirect is one hop: no destination is also a source', () => {
  const sources = new Set(allRedirects.map(({ source }) => pathOf(source)));
  const chains = allRedirects.filter(({ destination }) => !isExternal(destination) && sources.has(pathOf(destination)));
  assert.deepEqual(chains, []);
});

test('no redirect source is listed twice', () => {
  const seen = new Set<string>();
  const duplicates = allRedirects.filter(({ source }) => (seen.has(source) ? true : (seen.add(source), false)));
  assert.deepEqual(duplicates, []);
});

test('no docs redirect sends readers to the home page', () => {
  // The static marketing short links (such as /home and /hn) predate this rule
  // and aren't docs URLs, so the rule covers redirects.json and every /docs source.
  const toHome = allRedirects.filter(
    ({ source, destination }) =>
      pathOf(destination) === '/' && (jsonRedirects.some((rule) => rule.source === source) || source.startsWith('/docs')),
  );
  assert.deepEqual(toHome, []);
});

test('every /docs destination is a live page, and twins point at files the build serves', () => {
  for (const { source, destination } of allRedirects) {
    if (isExternal(destination)) continue;
    const route = pathOf(destination);
    if (route.startsWith('/docs')) {
      if (route.endsWith('.md')) {
        const page = livePages.get(route.slice(0, -'.md'.length));
        assert.ok(page && !page.hidden && !page.signedIn, `${source} → ${destination}: no .md twin is built for that page`);
      } else if (isGeneratedApiPath(route)) {
        continue;
      } else {
        assert.ok(livePages.has(route), `${source} → ${destination} is not a live docs page`);
      }
    } else if (route.startsWith('/og/docs/')) {
      assert.ok(existsSync(path.join(repoRoot, 'public', route)), `${source} → ${destination}: no such social card`);
      assert.ok(livePages.has(route.slice('/og'.length, -'.png'.length)), `${source} → ${destination} is not a live page's card`);
    }
  }
});

test('every moved docs page has .md and /og/…png twins with matching destinations', () => {
  const bySource = new Map(jsonRedirects.map((rule) => [rule.source, rule.destination]));
  const htmlDocs = jsonRedirects.filter(
    ({ source }) => source.startsWith('/docs/') && !source.endsWith('.md'),
  );
  for (const { source, destination } of htmlDocs) {
    const target = pathOf(destination);
    const markdown = bySource.get(`${source}.md`);
    const card = bySource.get(`/og${source}.png`);
    // Where a twin exists, it points at the destination's twin.
    if (markdown !== undefined) assert.equal(markdown, `${target}.md`, `${source}.md`);
    if (card !== undefined) assert.equal(card, `/og${target}.png`, `/og${source}.png`);

    const inProductNamespace = /^\/docs\/(for-docs|governance)(\/|$)/.test(source);
    if (!inProductNamespace || source in TWIN_EXCEPTIONS) continue;
    assert.ok(markdown !== undefined, `${source} moved, so add ${source}.md → ${target}.md`);
    assert.ok(card !== undefined, `${source} moved, so add /og${source}.png → /og${target}.png`);
  }
});

test('every twin has its HTML redirect', () => {
  const sources = new Set(jsonRedirects.map(({ source }) => source));
  for (const { source } of jsonRedirects) {
    if (source.endsWith('.md')) assert.ok(sources.has(source.slice(0, -'.md'.length)), `${source} has no HTML redirect`);
    if (source.startsWith('/og/')) assert.ok(sources.has(source.slice('/og'.length, -'.png'.length)), `${source} has no HTML redirect`);
  }
});

test('TWIN_EXCEPTIONS lists only redirects that exist', () => {
  const sources = new Set(jsonRedirects.map(({ source }) => source));
  for (const source of Object.keys(TWIN_EXCEPTIONS)) assert.ok(sources.has(source), `${source} isn't a redirect; remove it`);
});

test('retired routes are neither redirected nor served', () => {
  for (const route of RETIRED_ROUTES) {
    assert.ok(!allRedirects.some(({ source }) => pathOf(source) === route), `${route} is retired (410), so remove its redirect`);
    assert.ok(!allRedirects.some(({ destination }) => pathOf(destination) === route), `a redirect points at retired ${route}`);
    assert.ok(!livePages.has(route), `${route} is retired but its page is still built`);
  }
});
