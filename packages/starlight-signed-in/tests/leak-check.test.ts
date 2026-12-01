import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { checkBuildOutput, type MiddlewareUnderTest } from '../src/leak-check.js';
import { createVercelMiddleware } from '../src/vercel.js';

const GATED_BODY = 'Partner pricing tiers unlock volume discounts after the first hundred seats per region.';
const gatedHtml = `<html><head><meta name="starlight-access" content="signed-in"/></head><body><main><div class="sl-markdown-content"><p>${GATED_BODY}</p></div></main></body></html>`;
const publicHtml = (body: string) => `<html><head></head><body><main><div class="sl-markdown-content">${body}</div></main></body></html>`;

const gatedPaths = ['/guides/secret/'];
const middleware: MiddlewareUnderTest = { handler: createVercelMiddleware({ gatedPaths, env: {} }), matcher: '/(.*)' };

/** Check a build output holding `files` (path → content) next to a clean gated page. */
async function check(files: Record<string, string>, overrides: Partial<Parameters<typeof checkBuildOutput>[0]> = {}): Promise<string[]> {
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

test('a matcher that skips a URL form fails', async () => {
  const narrow: MiddlewareUnderTest = { handler: middleware.handler, matcher: '/guides/secret/' };
  const problems = await check({}, { middleware: narrow });
  assert.ok(problems.some((problem) => problem.includes('matcher does not run')));
});
