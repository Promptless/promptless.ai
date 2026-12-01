/**
 * Post-build leak check. Fails when the build output exposes a signed-in page
 * outside its own HTML, or when the gate would not cover a file that holds one.
 *
 * Usage: tsx packages/starlight-signed-in/src/leak-check.ts
 *   [--out <dir>]          static output; default: the newer of .vercel/output/static and dist
 *   [--public <dir>]...    more public files; default: .starport/search (the site assistant's corpus)
 *   [--manifest <file>]    default: signed-in-paths.ts
 *   [--middleware <file>]  default: middleware.ts
 *   [--base <path>]        Astro base; default: /
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { load } from 'cheerio';
import { pathToRegexp } from 'path-to-regexp';
import { filesUnder, isSignedInHtml, urlPathOf } from './integration.js';
import { createPathClassifier, pageKey, type PathClassifier } from './paths.js';

/** Consecutive words that make a passage distinctive enough to count as leaked. */
const SHINGLE_WORDS = 8;

const TEXT_FILE = /\.(?:html?|txt|md|mdx|xml|json|js|mjs|css|svg|webmanifest|map)$/i;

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
  /** The deployed middleware; checked to gate every URL form of every gated file. */
  middleware: MiddlewareUnderTest;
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

/** The body text of a rendered Starlight page. */
function bodyText(html: string): string {
  const $ = load(html);
  const content = $('main .sl-markdown-content');
  return (content.length > 0 ? content : $('main')).text();
}

/** Link targets in a public file, resolved to URL paths. */
function linkedPaths(text: string, urlPath: string): string[] {
  const targets = [
    ...text.matchAll(/\s(?:href|src|action|content|srcset)\s*=\s*["']([^"']+)["']/gi),
    ...text.matchAll(/\]\(\s*<?([^)\s>]+)/g),
  ].map((match) => match[1] ?? '');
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

/** The URL forms a request for `urlPath` can take, including bypass attempts the gate must catch. */
function urlForms(urlPath: string): string[] {
  const page = urlPath.replace(/index\.html$/, '');
  const stem = page === '/' ? '/index' : page.replace(/\/$/, '');
  return [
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
  ];
}

/** A pattern matching any gated page path in text, case-insensitively and not as a prefix of a longer slug. */
function gatedPathPattern(gatedPaths: readonly string[]): RegExp {
  const keys = gatedPaths.map(pageKey).filter((key): key is string => key !== undefined && key !== '/');
  const alternatives = keys.map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`(?:${alternatives.join('|') || '(?!)'})(?![\\p{L}\\p{N}_-])`, 'iu');
}

async function checkMiddleware(middleware: MiddlewareUnderTest, urlPath: string): Promise<string[]> {
  const problems: string[] = [];
  const matchers = (Array.isArray(middleware.matcher) ? middleware.matcher : [middleware.matcher]).map((matcher) =>
    pathToRegexp(matcher),
  );
  for (const form of urlForms(urlPath)) {
    if (!matchers.some((matcher) => matcher.test(form))) problems.push(`middleware matcher does not run on ${form}`);
    // Concatenate, as a server builds the URL from the request line: `//a` is a path here, not a host.
    const response = await middleware.handler(new Request(`https://leak-check.invalid${form}`));
    if (response.headers.get('x-middleware-next') !== null) problems.push(`middleware serves ${form} without sign-in`);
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

  const staticFiles = filesUnder(outDir);
  for (const file of staticFiles.filter((file) => file.endsWith('.html'))) {
    const html = readFileSync(file, 'utf8');
    if (!isSignedInHtml(html)) continue;
    gatedFiles.add(file);
    const urlPath = urlPathOf(file, outDir, base);
    if (classify(urlPath) === 'public') problems.push(`${urlPath} is a signed-in page missing from the gated list`);
    problems.push(...(await checkMiddleware(middleware, urlPath)));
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
    if (!TEXT_FILE.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    if (namesGatedPath.test(text)) problems.push(`${file} names a signed-in page path`);
    if (linkedPaths(text, urlPath).some((path) => classify(path) !== 'public')) {
      problems.push(`${file} links to a signed-in page`);
    }
    const plain = file.endsWith('.html') ? text.replace(/<[^>]*>/g, ' ') : text;
    if (shingles(words(plain)).some((shingle) => gatedShingles.has(shingle))) {
      problems.push(`${file} contains text from a signed-in page`);
    }
  }

  for (const path of gatedPaths) {
    const file = resolve(outDir, `.${path.slice(base.replace(/\/+$/, '').length)}index.html`);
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
  const middlewareModule = (await import(pathToFileURL(resolve(values.middleware)).href)) as {
    default: MiddlewareUnderTest['handler'];
    config: { matcher: MiddlewareUnderTest['matcher'] };
  };

  const problems = await checkBuildOutput({
    outDir,
    publicDirs,
    gatedPaths: signedInPaths,
    base: values.base,
    middleware: { handler: middlewareModule.default, matcher: middlewareModule.config.matcher },
  });
  if (problems.length > 0) {
    console.error(`starlight-signed-in leak check failed for ${outDir}:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`starlight-signed-in leak check passed for ${outDir} (${signedInPaths.length} gated route(s)).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
