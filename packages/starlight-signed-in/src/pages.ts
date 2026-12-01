/**
 * Derives the gated route paths from docs frontmatter.
 *
 * This is the single source of the gated list. It runs in Node at config time,
 * reading the docs files directly, so the list exists before Astro builds
 * anything: the generated manifest (read by the edge middleware) and every
 * build-time exclusion come from its result.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { slug as githubSlug } from 'github-slugger';
import matter from 'gray-matter';
import { ACCESS_VALUES, SIGNED_IN } from './access.js';

/** Extensions Starlight's `docsLoader()` reads (plus Markdoc's, which it adds when that integration is present). */
const DOC_EXTENSIONS = new Set(['.markdown', '.mdown', '.mkdn', '.mkd', '.mdwn', '.md', '.mdx', '.mdoc']);

export interface CollectSignedInPathsOptions {
  /** Absolute path of the docs collection directory, usually `src/content/docs`. */
  docsDir: string;
  /**
   * URL prefix of every locale: `''` for the root locale, otherwise the locale
   * key (`'es'`). Pass `['']` for a single-language site.
   */
  localePrefixes: readonly string[];
  /** Astro `base`, such as `/` or `/docs`. */
  base: string;
}

function docFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return docFiles(path);
    const isDoc = DOC_EXTENSIONS.has(extname(entry.name).toLowerCase()) && !entry.name.startsWith('_');
    return isDoc ? [path] : [];
  });
}

/**
 * The entry ID Astro's glob loader gives a docs file: the frontmatter `slug`
 * when set, otherwise each path segment slugified with github-slugger and a
 * trailing `index` dropped (see `getContentEntryIdAndSlug` in Astro).
 */
function entryId(file: string, docsDir: string, frontmatterSlug: unknown): string {
  if (typeof frontmatterSlug === 'string' && frontmatterSlug !== '') return frontmatterSlug;
  const withoutExtension = relative(docsDir, file).slice(0, -extname(file).length);
  const segments = withoutExtension.split(sep).map((segment) => githubSlug(segment));
  if (segments.at(-1) === 'index') segments.pop();
  return segments.join('/');
}

/**
 * Read the `access` value of a docs file.
 *
 * @throws Error when `access` is set to anything other than `public` or
 *   `signed-in`, so a typo can never leave a page public.
 */
function readAccess(file: string, data: Record<string, unknown>): string {
  const access = data.access ?? 'public';
  if (typeof access !== 'string' || !ACCESS_VALUES.includes(access)) {
    throw new Error(
      `${file}: frontmatter \`access\` must be one of ${ACCESS_VALUES.join(', ')}; got ${JSON.stringify(access)}.`,
    );
  }
  return access;
}

/**
 * Every route path a signed-in page is served at, sorted.
 *
 * A page is gated in every locale when any of its language versions sets
 * `access: signed-in`: Starlight serves the default-locale entry as the
 * fallback for untranslated locales, and gating the whole set keeps a
 * translation from exposing a gated page. Draft pages are included, because
 * `astro dev` serves them.
 *
 * @throws Error when a docs file has invalid frontmatter or an invalid `access` value.
 */
export function collectSignedInPaths({ docsDir, localePrefixes, base }: CollectSignedInPathsOptions): string[] {
  const prefixes = new Set(localePrefixes.filter((prefix) => prefix !== ''));
  const gatedSlugs = new Set<string>();

  for (const file of docFiles(docsDir)) {
    const { data } = matter(readFileSync(file, 'utf8'));
    if (readAccess(file, data) !== SIGNED_IN) continue;
    const id = entryId(file, docsDir, data.slug).replace(/^\/+|\/+$/g, '');
    const [first = '', ...rest] = id.split('/');
    gatedSlugs.add(prefixes.has(first) ? rest.join('/') : id);
  }

  const basePrefix = base.replace(/\/+$/, '');
  const paths = new Set<string>();
  for (const slug of gatedSlugs) {
    for (const prefix of localePrefixes) {
      const route = [prefix, slug].filter((part) => part !== '').join('/');
      paths.add(`${basePrefix}/${route}${route === '' ? '' : '/'}`);
    }
  }
  return [...paths].sort();
}
