/**
 * The explicit docs nav (ADR adrs/0012) against the pages on disk: every
 * visible page in the two product topics appears exactly once, and every nav
 * entry is a page that exists. Hidden, draft, off-nav, and generated OpenAPI
 * pages each have their own rule.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import matter from 'gray-matter';
import { docsSidebarTopics, docsSidebarTopicsOptions, OFF_NAV_PAGES } from '../../src/lib/docs-sidebar';
import { DOCS_SIDEBAR_ICONS, docsSidebarIconCss } from '../../src/lib/docs-sidebar-icons';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const docsRoot = path.join(repoRoot, 'src/content/docs');

interface DocsPage {
  file: string;
  slug: string;
  hidden: boolean;
  draft: boolean;
  signedIn: boolean;
}

function markdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(full);
    return /\.mdx?$/.test(entry.name) ? [full] : [];
  });
}

const pages: DocsPage[] = markdownFiles(docsRoot).map((file) => {
  const { data } = matter(readFileSync(file, 'utf8'));
  assert.equal(typeof data.slug, 'string', `${path.relative(repoRoot, file)} has no slug`);
  return {
    file: path.relative(repoRoot, file),
    slug: String(data.slug).replace(/^\/+|\/+$/g, ''),
    hidden: data.sidebar?.hidden === true,
    draft: data.draft === true,
    signedIn: data.access === 'signed-in',
  };
});
const pageBySlug = new Map(pages.map((page) => [page.slug, page]));

/** Glob to RegExp: `**` spans segments, `*` stays within one. */
function globRegExp(glob: string): RegExp {
  const source = glob
    .split(/(\*\*\/?|\*)/)
    .map((part) => (part.startsWith('**') ? '(?:.*/)?' + (part.endsWith('/') ? '' : '.*') : part === '*' ? '[^/]*' : part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')))
    .join('');
  return new RegExp(`^${source}$`);
}
const matchesAny = (value: string, globs: readonly string[]) => globs.some((glob) => globRegExp(glob).test(value));

const PRODUCT_PREFIXES = { for_docs: 'docs/for-docs', agent_instructions: 'docs/governance' } as const;
const topicOf = (slug: string) =>
  (Object.entries(PRODUCT_PREFIXES).find(([, prefix]) => slug === prefix || slug.startsWith(`${prefix}/`)) ?? [])[0];

// A stand-in for starlight-openapi's placeholder group, so the test can find it.
const API_PLACEHOLDER = { label: 'API_REFERENCE_PLACEHOLDER', items: [] };
const topics = docsSidebarTopics([API_PLACEHOLDER]);

interface NavEntry {
  topic: string;
  slug?: string;
  link?: string;
  placeholder?: boolean;
}

// The only `link` entries the nav may hold: each product's changelog listing,
// which isn't a docs page. Every docs page is listed by `slug`.
const ALLOWED_LINKS: Record<string, string> = {
  '/changelog/for-docs': 'for_docs',
  '/changelog/pig': 'agent_instructions',
};

function collect(items: unknown[], topic: string): NavEntry[] {
  return items.flatMap((item): NavEntry[] => {
    if (item === API_PLACEHOLDER) return [{ topic, placeholder: true }];
    const entry = item as Record<string, unknown>;
    assert.ok(!('autogenerate' in entry), `${topic}: the nav lists pages explicitly, so no autogenerate entries (ADR adrs/0012)`);
    if ('link' in entry) {
      const link = String(entry.link);
      assert.equal(ALLOWED_LINKS[link], topic, `${topic}: link "${link}" — use { slug } for docs pages`);
      return [{ topic, link }];
    }
    if (Array.isArray(entry.items)) return collect(entry.items, topic);
    assert.equal(typeof entry.slug, 'string', `${topic}: nav entry without a slug: ${JSON.stringify(entry)}`);
    return [{ topic, slug: entry.slug as string }];
  });
}
const nav = topics.flatMap((topic) => collect(topic.items, topic.id));
const navSlugs = nav.flatMap((entry) => (entry.slug ? [entry.slug] : []));

const offNav = (slug: string) => OFF_NAV_PAGES.some(({ slug: glob }) => globRegExp(glob).test(slug));

test('every nav entry is an existing, visible page in its own product', () => {
  for (const { topic, slug } of nav) {
    if (!slug) continue;
    const page = pageBySlug.get(slug);
    assert.ok(page, `nav entry ${slug} is not a docs page`);
    assert.ok(!page.hidden, `${slug} is sidebar.hidden but listed in the nav`);
    assert.ok(!page.draft, `${slug} is a draft but listed in the nav`);
    assert.ok(!offNav(slug), `${slug} is in OFF_NAV_PAGES but listed in the nav`);
    assert.equal(topicOf(slug), topic, `${slug} is listed under the ${topic} topic`);
  }
});

test('each product nav ends with one link to its own changelog', () => {
  for (const topic of topics) {
    const links = nav.filter((entry) => entry.topic === topic.id && entry.link).map((entry) => entry.link);
    const expected = Object.keys(ALLOWED_LINKS).filter((link) => ALLOWED_LINKS[link] === topic.id);
    assert.deepEqual(links, expected, `${topic.id}: changelog links`);
    assert.equal((topic.items.at(-1) as { link?: string }).link, expected[0], `${topic.id}: the changelog link comes last`);
  }
});

test('no page appears in the nav twice', () => {
  const seen = new Set<string>();
  const duplicates = navSlugs.filter((slug) => (seen.has(slug) ? true : (seen.add(slug), false)));
  assert.deepEqual(duplicates, []);
});

test('every visible page in the two product topics appears in the nav', () => {
  const missing = pages
    .filter((page) => topicOf(page.slug) && !page.hidden && !page.draft && !offNav(page.slug))
    .map((page) => page.slug)
    .filter((slug) => !navSlugs.includes(slug));
  assert.deepEqual(missing, [], 'add these pages to src/lib/docs-sidebar.ts, or hide them');
});

test('signed-in pages are listed like public ones, and the signed-in plugin hides them from signed-out readers', () => {
  const signedIn = pages.filter((page) => page.signedIn && !page.hidden && topicOf(page.slug));
  assert.ok(signedIn.length > 0, 'expected at least one signed-in page');
  for (const page of signedIn) assert.equal(navSlugs.filter((slug) => slug === page.slug).length, 1, page.slug);
});

test('the generated API reference is one group in the Promptless for Docs nav', () => {
  const placeholders = nav.filter((entry) => entry.placeholder);
  assert.deepEqual(placeholders, [{ topic: 'for_docs', placeholder: true }]);
  // Its pages aren't content files, so the topic claims their routes.
  assert.ok(matchesAny('/docs/for-docs/automate/api', docsSidebarTopicsOptions.topics.for_docs));
  assert.ok(matchesAny('/docs/for-docs/automate/api/operations/getaccount', docsSidebarTopicsOptions.topics.for_docs));
});

test('every top-level nav entry has an icon, and every icon has an entry', () => {
  const topLevelLabels = topics.flatMap((topic) =>
    topic.items.map((item) => ('label' in item && typeof item.label === 'string' ? item.label : JSON.stringify(item))),
  );
  for (const label of topLevelLabels) {
    assert.ok(label in DOCS_SIDEBAR_ICONS, `top-level nav entry ${label} has no icon in src/lib/docs-sidebar-icons.ts`);
  }
  for (const label of Object.keys(DOCS_SIDEBAR_ICONS)) {
    assert.ok(topLevelLabels.includes(label), `src/lib/docs-sidebar-icons.ts has an icon for ${label}, which isn't a top-level nav entry`);
  }
  const css = docsSidebarIconCss(['Welcome', 'Not a nav entry']);
  assert.match(css, /li:nth-child\(1\) > a\[href\]::before/);
  assert.doesNotMatch(css, /nth-child\(2\)/, 'an entry without an icon gets no icon rule');
});

test('pages outside the nav still belong to a topic or are excluded from topics', () => {
  const { topics: topicRoutes, exclude } = docsSidebarTopicsOptions;
  for (const page of pages) {
    // Drafts too: `npm run dev` renders them, and starlight-sidebar-topics
    // fails on a page with no topic.
    if (navSlugs.includes(page.slug)) continue;
    const route = `/${page.slug}`;
    const topic = topicOf(page.slug);
    if (topic === 'for_docs') {
      assert.ok(matchesAny(route, topicRoutes.for_docs), `${route} is outside the nav, so list it in topics.for_docs`);
    } else if (topic === undefined) {
      assert.ok(matchesAny(route, exclude), `${route} is outside both product topics, so list it in exclude`);
    } else {
      assert.fail(`${route} is outside the nav, and the ${topic} topic has no off-nav routes`);
    }
  }
});

test('every OFF_NAV_PAGES entry still matches a visible page', () => {
  for (const { slug, reason } of OFF_NAV_PAGES) {
    assert.ok(reason.length > 0, `${slug} needs a reason`);
    const matched = pages.filter((page) => globRegExp(slug).test(page.slug));
    assert.ok(matched.length > 0, `OFF_NAV_PAGES entry ${slug} matches no page; remove it`);
    for (const page of matched) assert.ok(!page.hidden, `${page.slug} is hidden, so it doesn't need an OFF_NAV_PAGES entry`);
  }
});

test('starlight-openapi runs before the signed-in sidebar filter, so the API Reference group survives (F-0313)', () => {
  // Both plugins add `post` route middleware, which runs in plugin order. The
  // signed-in filter drops groups that are empty when it runs, and the API
  // Reference placeholder stays empty until starlight-openapi's middleware fills it.
  const config = readFileSync(path.join(repoRoot, 'astro.config.mjs'), 'utf8');
  const openAPI = config.search(/^\s*starlightOpenAPI\(\[/m);
  const signedIn = config.search(/^\s*starlightSignedIn\(\),/m);
  assert.ok(openAPI > 0 && signedIn > 0, 'expected both plugins in astro.config.mjs');
  assert.ok(openAPI < signedIn, 'register starlightOpenAPI() before starlightSignedIn() in astro.config.mjs');
});

/**
 * Pages whose file path under src/content/docs/ differs from their slug (ADR
 * adrs/0012). The nav, redirects, route manifest, `.md` twins and social cards
 * all key on the slug, so these pages still work. Don't add to this list: move
 * the file instead.
 */
const PATH_SLUG_EXCEPTIONS: Record<string, string> = {
  'src/content/docs/docs/for-docs/reference/mcp-tools.mdx':
    "Serves at docs/for-docs/automate/mcp-tools. The product's refresh job writes to this file path.",
  'src/content/docs/internal/component-fixtures.mdx': 'A draft test page, retired with a 410 (archive/LOG.md).',
};

test("every docs page's file path matches its slug, except the listed exceptions", () => {
  const pathSlug = (file: string) =>
    path
      .relative(docsRoot, path.join(repoRoot, file))
      .replace(/\.mdx?$/, '')
      .replace(/(^|\/)index$/, '')
      .split(path.sep)
      .join('/');
  const differing = pages.filter((page) => pathSlug(page.file) !== page.slug).map((page) => page.file);
  for (const file of differing) {
    assert.ok(file in PATH_SLUG_EXCEPTIONS, `${file} serves at a slug that differs from its path; move the file to match the slug`);
  }
  for (const file of Object.keys(PATH_SLUG_EXCEPTIONS)) {
    assert.ok(differing.includes(file), `${file} matches its slug now, so remove it from PATH_SLUG_EXCEPTIONS`);
  }
  // A page served at a different slug is listed in the nav by that slug.
  assert.ok(navSlugs.includes('docs/for-docs/automate/mcp-tools'), 'the MCP tools reference is listed by its slug');
});
