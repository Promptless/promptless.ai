import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { checkBuildOutput, type MiddlewareUnderTest } from '../src/leak-check.js';
import { next } from '@vercel/functions/middleware';
import { createVercelMiddleware } from '../src/vercel.js';

const GATED_BODY = 'Partner pricing tiers unlock volume discounts after the first hundred seats per region.';
const gatedHtml = `<html><head><meta name="starlight-access" content="signed-in"/></head><body><main><div class="sl-markdown-content"><p>${GATED_BODY}</p></div></main></body></html>`;
const publicHtml = (body: string) => `<html><head></head><body><main><div class="sl-markdown-content">${body}</div></main></body></html>`;

const gatedPaths = ['/guides/secret/'];
const middleware: MiddlewareUnderTest = { handler: createVercelMiddleware({ gatedPaths, env: {} }), matcher: '/(.*)' };

/** Check a build output holding `files` (path → content) next to a clean gated page. */
async function check(files: Record<string, string | Buffer>, overrides: Partial<Parameters<typeof checkBuildOutput>[0]> = {}): Promise<string[]> {
  const outDir = mkdtempSync(join(tmpdir(), 'signed-in-out-'));
  try {
    for (const [path, content] of Object.entries({ 'guides/secret/index.html': gatedHtml, 'index.html': publicHtml('<p>Home</p>'), ...files })) {
      mkdirSync(dirname(join(outDir, path)), { recursive: true });
      writeFileSync(join(outDir, path), content);
    }
    return await checkBuildOutput({ outDir, publicDirs: [], gatedPaths, base: '/', middleware, ...overrides });
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

test('a clean build passes', async () => {
  assert.deepEqual(await check({}), []);
});

test('a public link to a gated page fails, absolute or relative', async () => {
  assert.equal((await check({ 'guides/other/index.html': publicHtml('<a href="/guides/secret/">x</a>') })).length > 0, true);
  assert.equal((await check({ 'guides/other/index.html': publicHtml('<a href="../secret/">x</a>') })).length > 0, true);
});

test('a gated path named in a public text file fails', async () => {
  const problems = await check({ 'llms.txt': '- [Secret](https://docs.example.com/guides/secret/)' });
  assert.ok(problems.some((problem) => problem.includes('names a signed-in page path')));
});

test('gated body text in a public file fails', async () => {
  const problems = await check({ 'llms-full.txt': `# Pricing\n\n${GATED_BODY}` });
  assert.ok(problems.some((problem) => problem.includes('contains text from a signed-in page')));
});

test('gated body text in a compressed or unusually named public file fails; binary files are skipped', async () => {
  const problems = await check({
    'search/index.json.gz': gzipSync(`{"body":"${GATED_BODY}"}`),
    'feeds/partners.yaml': `body: ${GATED_BODY}`,
    'logo.png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]),
  });
  assert.ok(problems.some((problem) => problem.endsWith('index.json.gz contains text from a signed-in page')));
  assert.ok(problems.some((problem) => problem.endsWith('partners.yaml contains text from a signed-in page')));
  assert.equal(problems.length, 2);
});

test('a Markdown twin of a gated page fails', async () => {
  const problems = await check({ 'guides/secret.md': '# Secret' });
  assert.ok(problems.some((problem) => problem.includes('twin')));
});

test('a signed-in page missing from the gated list fails', async () => {
  const problems = await check({ 'guides/unlisted/index.html': gatedHtml.replace(GATED_BODY, 'Other private words entirely, nothing shared with any page here.') });
  assert.ok(problems.some((problem) => problem.includes('missing from the gated list')));
});

test('a gated route whose HTML lacks the access marker fails', async () => {
  const problems = await check({ 'guides/secret/index.html': publicHtml(`<p>${GATED_BODY}</p>`) });
  assert.ok(problems.some((problem) => problem.includes('lacks the access marker')));
});

test('a middleware that does not gate the page fails', async () => {
  const open: MiddlewareUnderTest = { handler: createVercelMiddleware({ gatedPaths: [], env: {} }), matcher: '/(.*)' };
  const problems = await check({}, { middleware: open });
  assert.ok(problems.some((problem) => problem.includes('without sign-in')));
});

test('a middleware that passes the image endpoint without the gate fails', async () => {
  const gate = createVercelMiddleware({ gatedPaths, env: {} });
  const bypass: MiddlewareUnderTest = {
    handler: (request) => (new URL(request.url).pathname === '/_image' ? Promise.resolve(next()) : gate(request)),
    matcher: '/(.*)',
  };
  const problems = await check({}, { middleware: bypass });
  assert.ok(problems.some((problem) => problem.startsWith('middleware serves /_image?href=')));
});

test('a matcher that skips the image endpoint fails', async () => {
  const skipsImages: MiddlewareUnderTest = { handler: middleware.handler, matcher: '/((?!_image).*)' };
  const problems = await check({}, { middleware: skipsImages });
  assert.ok(problems.includes('middleware matcher does not run on /_image'));
});

test('a matcher that skips a URL form fails', async () => {
  const narrow: MiddlewareUnderTest = { handler: middleware.handler, matcher: '/guides/secret/' };
  const problems = await check({}, { middleware: narrow });
  assert.ok(problems.some((problem) => problem.includes('matcher does not run')));
});

test('a matcher that skips plain asset file names passes; one that skips the whole asset prefix fails', async () => {
  const assetFiles: MiddlewareUnderTest = { handler: middleware.handler, matcher: '/((?!_astro/[\\w-][\\w.-]*$).*)' };
  assert.deepEqual(await check({}, { middleware: assetFiles }), []);
  const assetPrefix: MiddlewareUnderTest = { handler: middleware.handler, matcher: '/((?!_astro/).*)' };
  const problems = await check({}, { middleware: assetPrefix });
  assert.ok(problems.some((problem) => problem.includes('matcher does not run on /_astro/../guides/secret')));
});

/** The matcher packages/starlight-signed-in/README.md recommends, for the gated page `/guides/secret/`. */
const recommendedMatcher = [
  '/((?!(?:_astro/[\\w-][\\w.-]*|(?:[a-z0-9_~-][a-z0-9._~-]*(?:/[a-z0-9_~-][a-z0-9._~-]*)*)?/?)$).*)',
  '/_image',
  '/guides/secret(.*)',
];

test('the recommended narrow matcher passes', async () => {
  assert.deepEqual(await check({}, { middleware: { handler: middleware.handler, matcher: recommendedMatcher } }), []);
});

test('a matcher that covers a URL form only when matched case-insensitively fails', async () => {
  const lowercaseOnly: MiddlewareUnderTest = { handler: middleware.handler, matcher: ['/((?!(?:[\\w~-][\\w.~-]*/?)*$).*)', '/_image', '/guides/secret(.*)'] };
  const problems = await check({}, { middleware: lowercaseOnly });
  assert.ok(problems.includes('middleware matcher does not run on /GUIDES/SECRET'));
});

test('every gated path must be covered, including a source-file path with no HTML', async () => {
  const pageOnly: MiddlewareUnderTest = { handler: middleware.handler, matcher: recommendedMatcher };
  const problems = await check({}, { gatedPaths: ['/guides/secret/', '/guides/source-name/'], middleware: pageOnly });
  assert.ok(problems.includes('middleware matcher does not run on /guides/source-name/'));
});

test('signed-in pages without middleware fail; a site without them needs none', async () => {
  assert.ok((await check({}, { middleware: undefined })).includes('no middleware.ts gates the signed-in pages'));
  assert.deepEqual(await check({ 'guides/secret/index.html': publicHtml('<p>Public now.</p>') }, { gatedPaths: [], middleware: undefined }), []);
});

/** A public page whose `<head>` holds `head` and whose body holds `body`. */
const publicHtmlWithHead = (head: string, body: string) => publicHtml(body).replace('<head>', `<head>${head}`);

/** The problems that come from the link scan alone. */
const linkProblems = (problems: string[]) => problems.filter((problem) => problem.endsWith('links to a signed-in page'));

test('prose in a meta description is not a link, even where it is not valid percent-encoding', async () => {
  const head = '<meta name="description" content="Over 50% of teams ship late."/><meta property="og:description" content="Up 50% of"/>';
  assert.deepEqual(await check({ 'blog/survey/index.html': publicHtmlWithHead(head, '<p>Over 50% of teams ship late.</p>') }), []);
});

test('a link whose path cannot be decoded fails', async () => {
  const problems = await check({ 'guides/other/index.html': publicHtml('<a href="/reports/50%-off/">x</a>') });
  assert.equal(linkProblems(problems).length, 1);
});

test('a URL-valued meta content or srcset naming a gated page fails', async () => {
  for (const head of [
    '<meta property="og:url" content="../secret/"/>',
    '<meta property="og:image" content="../secret/index.html"/>',
    '<meta name="twitter:image" content="../SECRET/"/>',
    '<meta http-equiv="refresh" content="0; url=../secret/"/>',
    '<link rel="preload" as="image" imagesrcset="/a.png 1x, ../secret/ 2x"/>',
  ]) {
    const problems = await check({ 'guides/other/index.html': publicHtmlWithHead(head, '<p>Other</p>') });
    assert.equal(linkProblems(problems).length, 1, head);
  }
});

test('a gated path mentioned as plain text fails wherever it appears', async () => {
  const inMeta = await check({ 'guides/other/index.html': publicHtmlWithHead('<meta name="description" content="See /guides/secret for tiers."/>', '<p>Other</p>') });
  assert.ok(inMeta.some((problem) => problem.includes('names a signed-in page path')));
  const inProse = await check({ 'guides/other/index.html': publicHtml('<p>Read /Guides/Secret/ next.</p>') });
  assert.ok(inProse.some((problem) => problem.includes('names a signed-in page path')));
});
