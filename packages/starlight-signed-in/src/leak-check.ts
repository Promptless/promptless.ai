/**
 * Post-build leak check. Fails when the build output exposes a signed-in page
 * outside its own HTML, or when the gate would not cover a file that holds one.
 *
 * Usage: tsx packages/starlight-signed-in/src/leak-check.ts
 *   [--out <dir>]          static output; default: the newer of .vercel/output/static and dist
 *   [--public <dir>]...    more public files; default: .starport/search (the site assistant's corpus)
 *   [--manifest <file>]    default: signed-in-paths.ts
 *   [--middleware <file>]  default: middleware.ts; may be absent only while no page is signed in
 *   [--base <path>]        Astro base; default: /
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { load } from 'cheerio';
import { pathToRegexp } from 'path-to-regexp';
import { filesUnder, isSignedInHtml, urlPathOf } from './integration.js';
import { createPathClassifier, pageKey, type PathClassifier } from './paths.js';

/** Consecutive words that make a passage distinctive enough to count as leaked. */
const SHINGLE_WORDS = 8;

/** Bytes inspected for a NUL to tell binary content from text. */
const BINARY_SNIFF_BYTES = 8000;

/** The edge middleware as the leak check exercises it. */
export interface MiddlewareUnderTest {
  handler: (request: Request) => Promise<Response>;
  matcher: string | string[];
}

export interface LeakCheckOptions {
  /** Static output directory. */
  outDir: string;
  /** More directories whose files are published (served or read by a public endpoint). */
  publicDirs: string[];
  /** The gated route paths the middleware uses. */
  gatedPaths: readonly string[];
  /** Astro `base`. */
  base: string;
  /**
   * The deployed middleware, checked to gate every URL form of every gated path;
   * `undefined` when the site has none, which fails the check if any path is gated.
   */
  middleware: MiddlewareUnderTest | undefined;
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function shingles(tokens: string[]): string[] {
  const result: string[] = [];
  for (let index = 0; index + SHINGLE_WORDS <= tokens.length; index++) {
    result.push(tokens.slice(index, index + SHINGLE_WORDS).join(' '));
  }
  return result;
}

/** A published file's text, decompressing `.gz` and `.br` first; `undefined` for binary content. */
function publishedText(file: string): string | undefined {
  const raw = readFileSync(file);
  const bytes = file.endsWith('.gz') ? gunzipSync(raw) : file.endsWith('.br') ? brotliDecompressSync(raw) : raw;
  return bytes.subarray(0, BINARY_SNIFF_BYTES).includes(0) ? undefined : bytes.toString('utf8');
}

/** The body text of a rendered Starlight page. */
function bodyText(html: string): string {
  const $ = load(html);
  const content = $('main .sl-markdown-content');
  return (content.length > 0 ? content : $('main')).text();
}

/** An HTML start tag: its name, then its attribute text, which may hold `>` inside quotes. */
const HTML_TAG = /<([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi;

/** One attribute of a start tag: its name, then its double-quoted, single-quoted, or unquoted value. */
const HTML_ATTRIBUTE = /([^\s"'=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;

/**
 * Attributes whose whole value is one URL: the HTML URL attributes, Astro island
 * script URLs, and `data-*` attributes named for a URL or path (`data-url`, `data-path`).
 */
const URL_ATTRIBUTE =
  /^(?:href|xlink:href|src|action|formaction|poster|cite|component-url|renderer-url|data-(?:[\w-]+-)?(?:href|src|url|path|redirect))$/;

/** Attributes holding a comma-separated list of `URL descriptor` candidates. */
const SRCSET_ATTRIBUTE = /^(?:srcset|imagesrcset)$/;

/** `<meta>` `property` or `name` values whose `content` is a URL (Open Graph and Twitter cards). */
const URL_META_NAMES = new Set([
  'og:url',
  'og:image',
  'og:image:url',
  'og:image:secure_url',
  'og:video',
  'og:video:url',
  'og:video:secure_url',
  'og:audio',
  'og:audio:url',
  'og:audio:secure_url',
  'twitter:url',
  'twitter:image',
  'twitter:image:src',
  'twitter:player',
]);

/** The target in a `<meta http-equiv="refresh">` `content` value, such as `0; url=/next/`. */
const REFRESH_TARGET = /;\s*url\s*=\s*["']?([^"']+)/i;

/** The URLs one start tag names: its URL attributes, and `content` on a `<meta>` whose value is a URL. */
function tagUrls(tagName: string, attributeText: string): string[] {
  const attributes = new Map<string, string>();
  for (const [, name = '', doubleQuoted, singleQuoted, unquoted] of attributeText.matchAll(HTML_ATTRIBUTE)) {
    attributes.set(name.toLowerCase(), doubleQuoted ?? singleQuoted ?? unquoted ?? '');
  }
  const urls: string[] = [];
  for (const [name, value] of attributes) {
    if (URL_ATTRIBUTE.test(name)) urls.push(value);
    else if (SRCSET_ATTRIBUTE.test(name)) urls.push(...value.split(',').map((candidate) => candidate.trim().split(/\s+/)[0] ?? ''));
  }
  const content = attributes.get('content');
  if (tagName.toLowerCase() === 'meta' && content !== undefined) {
    if (URL_META_NAMES.has((attributes.get('property') ?? attributes.get('name') ?? '').toLowerCase())) urls.push(content);
    if (attributes.get('http-equiv')?.toLowerCase() === 'refresh') urls.push(content.match(REFRESH_TARGET)?.[1] ?? '');
  }
  return urls.map((url) => url.trim()).filter((url) => url !== '');
}

/**
 * Link targets in a public file, resolved to same-origin URL paths: the URL-valued
 * attributes of HTML tags and the targets of Markdown links. Prose, such as a meta
 * description, is not a link; the gated-path text check covers it.
 */
function linkedPaths(text: string, urlPath: string): string[] {
  const targets = [
    ...[...text.matchAll(HTML_TAG)].flatMap(([, tagName = '', attributeText = '']) => tagUrls(tagName, attributeText)),
    ...[...text.matchAll(/\]\(\s*<?([^)\s>]+)/g)].map((match) => match[1] ?? ''),
  ];
  const base = new URL(urlPath, 'https://leak-check.invalid');
  return targets.flatMap((target) => {
    try {
      const url = new URL(target, base);
      return url.origin === base.origin ? [url.pathname] : [];
    } catch {
      return [];
    }
  });
}

/**
 * The URL forms a request for `urlPath` can take, including bypass attempts the gate must catch.
 * `basePrefix` is Astro `base` without a trailing slash; Astro's hashed assets live under `${basePrefix}/_astro/`.
 */
function urlForms(urlPath: string, basePrefix: string): string[] {
  const page = urlPath.replace(/index\.html$/, '');
  const stem = page === '/' ? '/index' : page.replace(/\/$/, '');
  const assets = `${basePrefix}/_astro`;
  const forms = [
    urlPath,
    page,
    stem,
    `${stem}/index.html`,
    `${stem}.html`,
    `${stem}.md`,
    stem.toUpperCase(),
    `/${stem}`,
    stem.replace(/\//g, '//'),
    stem.replace(/[a-z]/, (letter) => `%${letter.charCodeAt(0).toString(16)}`),
    // Dot segments under the asset prefix, which a matcher may exclude.
    `${assets}/..${stem}`,
    `${assets}/%2e%2e${stem}`,
    `${assets}/..%2f${stem.slice(1)}`,
  ];
  return [...new Set(forms)];
}

/** The image endpoint under `basePrefix`, which fetches its `href` with the caller's cookies and returns the bytes. */
export function imageEndpoint(basePrefix: string): string {
  return `${basePrefix}/_image`;
}

/**
 * Every request path that must not serve the gated page at `urlPath` without a session:
 * its URL forms, and the image endpoint asked for each form. An `href` starting with `//`
 * names another host, so only the other forms reach the page through the image endpoint.
 */
export function gatedRequestPaths(urlPath: string, basePrefix: string): string[] {
  const forms = urlForms(urlPath, basePrefix);
  const imageRequests = forms
    .filter((form) => !form.startsWith('//'))
    .map((form) => `${imageEndpoint(basePrefix)}?href=${encodeURIComponent(form)}&f=svg`);
  return [...forms, ...imageRequests];
}

/** A pattern matching any gated page path in text, case-insensitively and not as a prefix of a longer slug. */
function gatedPathPattern(gatedPaths: readonly string[]): RegExp {
  const keys = gatedPaths.map(pageKey).filter((key): key is string => key !== undefined && key !== '/');
  const alternatives = keys.map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`(?:${alternatives.join('|') || '(?!)'})(?![\\p{L}\\p{N}_-])`, 'iu');
}

/**
 * The matcher as Vercel may apply it. Vercel compiles it with path-to-regexp; whether its
 * router then compares case-sensitively is undocumented, so a path must match either way.
 */
function compileMatchers(matcher: string | string[]): RegExp[][] {
  const matchers = Array.isArray(matcher) ? matcher : [matcher];
  return [false, true].map((sensitive) => matchers.map((pattern) => pathToRegexp(pattern, [], { sensitive })));
}

async function checkMiddleware(middleware: MiddlewareUnderTest, urlPath: string, basePrefix: string): Promise<string[]> {
  const problems: string[] = [];
  const modes = compileMatchers(middleware.matcher);
  const forms = urlForms(urlPath, basePrefix);
  for (const form of [...forms, imageEndpoint(basePrefix)]) {
    if (!modes.every((matchers) => matchers.some((matcher) => matcher.test(form)))) {
      problems.push(`middleware matcher does not run on ${form}`);
    }
  }
  for (const request of gatedRequestPaths(urlPath, basePrefix)) {
    // Concatenate, as a server builds the URL from the request line: `//a` is a path here, not a host.
    const response = await middleware.handler(new Request(`https://leak-check.invalid${request}`));
    if (response.headers.get('x-middleware-next') !== null) problems.push(`middleware serves ${request} without sign-in`);
  }
  return problems;
}

/**
 * Inspect a build for signed-in page leaks.
 *
 * @returns One message per problem; empty when the build is clean.
 */
export async function checkBuildOutput({ outDir, publicDirs, gatedPaths, base, middleware }: LeakCheckOptions): Promise<string[]> {
  const classify: PathClassifier = createPathClassifier(gatedPaths);
  const problems: string[] = [];
  const gatedFiles = new Set<string>();
  const gatedShingles = new Set<string>();

  const basePrefix = base.replace(/\/+$/, '');
  if (middleware !== undefined) {
    for (const path of gatedPaths) problems.push(...(await checkMiddleware(middleware, path, basePrefix)));
  } else if (gatedPaths.length > 0) {
    problems.push('no middleware.ts gates the signed-in pages');
  }

  const staticFiles = filesUnder(outDir);
  for (const file of staticFiles.filter((file) => file.endsWith('.html'))) {
    const html = readFileSync(file, 'utf8');
    if (!isSignedInHtml(html)) continue;
    gatedFiles.add(file);
    const urlPath = urlPathOf(file, outDir, base);
    if (classify(urlPath) === 'public') problems.push(`${urlPath} is a signed-in page missing from the gated list`);
    for (const shingle of shingles(words(bodyText(html)))) gatedShingles.add(shingle);
  }

  const namesGatedPath = gatedPathPattern(gatedPaths);

  const publicFiles = [
    ...staticFiles.filter((file) => !gatedFiles.has(file)).map((file) => ({ file, urlPath: urlPathOf(file, outDir, base) })),
    ...publicDirs.flatMap((dir) => filesUnder(dir).map((file) => ({ file, urlPath: '/' }))),
  ];
  for (const { file, urlPath } of publicFiles) {
    if (file.startsWith(outDir) && (classify(urlPath) !== 'public' || namesGatedPath.test(urlPath))) {
      problems.push(`${urlPath} is a twin of a signed-in page`);
    }
    const text = publishedText(file);
    if (text === undefined) continue;
    if (namesGatedPath.test(text)) problems.push(`${file} names a signed-in page path`);
    if (linkedPaths(text, urlPath).some((path) => classify(path) !== 'public')) {
      problems.push(`${file} links to a signed-in page`);
    }
    const plain = /\.html?(?:\.gz|\.br)?$/i.test(file) ? text.replace(/<[^>]*>/g, ' ') : text;
    if (shingles(words(plain)).some((shingle) => gatedShingles.has(shingle))) {
      problems.push(`${file} contains text from a signed-in page`);
    }
  }

  for (const path of gatedPaths) {
    const file = resolve(outDir, `.${path.slice(basePrefix.length)}index.html`);
    if (existsSync(file) && !gatedFiles.has(file)) problems.push(`${path} is gated but its HTML lacks the access marker`);
  }
  return problems;
}

/** The newest of the candidate output directories, judged by its `index.html`. */
function defaultOutDir(): string {
  const candidates = ['.vercel/output/static', 'dist'].filter((dir) => existsSync(`${dir}/index.html`));
  if (candidates.length === 0) throw new Error('No build output found; run `astro build` first.');
  const [newest] = candidates.sort((a, b) => statSync(`${b}/index.html`).mtimeMs - statSync(`${a}/index.html`).mtimeMs);
  return newest ?? 'dist';
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      out: { type: 'string' },
      public: { type: 'string', multiple: true },
      manifest: { type: 'string', default: 'signed-in-paths.ts' },
      middleware: { type: 'string', default: 'middleware.ts' },
      base: { type: 'string', default: '/' },
    },
  });
  const outDir = resolve(values.out ?? defaultOutDir());
  const publicDirs = (values.public ?? ['.starport/search']).filter((dir) => existsSync(dir)).map((dir) => resolve(dir));
  const { signedInPaths } = (await import(pathToFileURL(resolve(values.manifest)).href)) as { signedInPaths: readonly string[] };
  const middlewareFile = resolve(values.middleware);
  const middlewareModule = existsSync(middlewareFile)
    ? ((await import(pathToFileURL(middlewareFile).href)) as {
        default: MiddlewareUnderTest['handler'];
        config: { matcher: MiddlewareUnderTest['matcher'] };
      })
    : undefined;

  const problems = await checkBuildOutput({
    outDir,
    publicDirs,
    gatedPaths: signedInPaths,
    base: values.base,
    middleware: middlewareModule && { handler: middlewareModule.default, matcher: middlewareModule.config.matcher },
  });
  if (problems.length > 0) {
    console.error(`starlight-signed-in leak check failed for ${outDir}:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`starlight-signed-in leak check passed for ${outDir} (${signedInPaths.length} gated route(s)).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
