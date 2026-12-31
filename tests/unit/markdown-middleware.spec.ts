import assert from 'node:assert/strict';
import test from 'node:test';
import { pathToRegexp } from 'path-to-regexp';
import { NOT_FOUND_PATH } from '../../packages/starlight-signed-in/src/vercel';

// The gate reads Clerk settings when the module loads. Without them every
// signed-in page is not found, which is what these tests assert.
for (const name of Object.keys(process.env)) {
  if (name.startsWith('CLERK_')) delete process.env[name];
}
const { default: middleware, config, MARKDOWN_PAGES, MARKDOWN_SECTIONS } = await import('../../middleware');

const SITE = 'https://promptless.ai';
const NOT_FOUND = `${SITE}${NOT_FOUND_PATH}`;
// src/content/docs/docs/for-docs/security/signed-in-access-test.mdx
const GATED = '/docs/for-docs/security/signed-in-access-test';

async function rewriteTarget(pathname: string, accept = 'text/html'): Promise<string | null> {
  const response = await middleware(new Request(`${SITE}${pathname}`, { headers: { accept } }));
  return response.headers.get('x-middleware-rewrite');
}

test('markdown middleware rewrites website routes to their markdown variants', async () => {
  const cases = [
    ['/', `${SITE}/index.md`],
    ['/demo', `${SITE}/demo.md`],
    ['/pricing', `${SITE}/pricing.md`],
    ['/solutions/agent-instructions', `${SITE}/solutions/agent-instructions.md`],
    ['/free-tools', `${SITE}/free-tools.md`],
    ['/free-tools/broken-link-report', `${SITE}/free-tools/broken-link-report.md`],
    ['/agent-score', `${SITE}/agent-score.md`],
    ['/agent-score/docs.stripe.com', `${SITE}/agent-score/docs.stripe.com.md`],
    ['/agent-score/stripe.com/docs', `${SITE}/agent-score/stripe.com/docs.md`],
    ['/docs/for-docs/start-here/welcome', `${SITE}/docs/for-docs/start-here/welcome.md`],
    ['/docs/for-docs/start-here/welcome/', `${SITE}/docs/for-docs/start-here/welcome.md`],
    ['/docs/governance', `${SITE}/docs/governance.md`],
  ] as const;

  for (const [pathname, target] of cases) {
    assert.equal(await rewriteTarget(pathname, 'text/markdown, text/html'), target, pathname);
  }
});

test('markdown middleware passes Agent Score markdown and OG image paths through', async () => {
  for (const pathname of ['/agent-score/docs.stripe.com.md', '/agent-score/docs.stripe.com/og.png']) {
    assert.equal(await rewriteTarget(pathname, 'text/markdown'), null, pathname);
  }
});

test('markdown middleware leaves pages without a markdown twin and html requests untouched', async () => {
  assert.equal(await rewriteTarget('/jobs', 'text/markdown'), null);
  assert.equal(await rewriteTarget('/pricing', 'text/html'), null);
  assert.equal(await rewriteTarget('/docs/for-docs/start-here/welcome'), null);
});

test('every URL form of a signed-in page is not found without Clerk', async () => {
  const forms = [
    GATED,
    `${GATED}/`,
    `${GATED}.md`,
    `${GATED}.html`,
    `${GATED}/index.html`,
    `${GATED}/index.md`,
    GATED.toUpperCase(),
    `/${GATED}`,
    GATED.replace(/\//g, '//'),
    GATED.replace('docs', '%64ocs'),
    GATED.replace('/security/', '/security%2F'),
    '/docs/for-docs/security/../security/signed-in-access-test',
    `/_astro/..${GATED}`,
    `/og/%2e%2e${GATED}`,
  ];
  for (const pathname of forms) {
    for (const accept of ['text/html', 'text/markdown']) {
      assert.equal(await rewriteTarget(pathname, accept), NOT_FOUND, `${pathname} (${accept})`);
    }
  }
});

test('the image endpoint is not found for a signed-in page and passes public images', async () => {
  for (const href of [`${GATED}/`, `${GATED}.md`, GATED.toUpperCase()]) {
    const query = new URLSearchParams({ href, f: 'svg' });
    assert.equal(await rewriteTarget(`/_image?${query}`), NOT_FOUND, href);
  }
  const response = await middleware(new Request(`${SITE}/_image?href=%2F_astro%2Flogo.abc123.png&w=200`));
  assert.equal(response.headers.get('x-middleware-next'), '1');
});

test('an undecodable path is not found', async () => {
  assert.equal(await rewriteTarget('/docs/for-docs/%E0%A4%A'), NOT_FOUND);
});

test('the matcher runs on negotiated pages, signed-in pages, and odd paths, and skips the rest', () => {
  const matchers = (Array.isArray(config.matcher) ? config.matcher : [config.matcher]).map((pattern) => pathToRegexp(pattern));
  const matches = (pathname: string) => matchers.some((matcher) => matcher.test(pathname));
  const runs = [
    '/',
    '/pricing',
    '/docs',
    '/blog/technical/post',
    '/_image',
    '/agent-score/docs.stripe.com/og.png',
    GATED,
    `${GATED}.md`,
    `${GATED}/index.html`,
    `${GATED}/index.html/x.png`,
    `${GATED}/index.html;.png`,
    '/%64ocs/x.png',
    GATED.toUpperCase(),
    `/og/..${GATED}`,
    `/og/./..${GATED}`,
    `/og/%2e%2e${GATED}`,
    `/og/x\\..${GATED}`,
    `/og//..${GATED}`,
    `/og/.hidden/x.png`,
  ];
  for (const pathname of runs) assert.ok(matches(pathname), `matcher skips ${pathname}`);
  const skipped = [
    '/jobs',
    '/llms.txt',
    '/sitemap-index.xml',
    '/favicon.svg',
    '/_astro/page.abc123.js',
    '/_astro/Page.B1c2D3.css',
    '/og/docs/for-docs/start-here/welcome.png',
    '/fonts/InterVariable.woff2',
    '/assets/logo_darkbg.svg',
    '/~partytown/partytown-sw.js',
  ];
  for (const pathname of skipped) assert.ok(!matches(pathname), `matcher runs on ${pathname}`);
});

test('the matcher runs on every page and section that Markdown negotiation serves', () => {
  const matchers = (Array.isArray(config.matcher) ? config.matcher : [config.matcher]).map((pattern) => pathToRegexp(pattern));
  const negotiated = [...MARKDOWN_PAGES, ...MARKDOWN_SECTIONS.flatMap((section) => [section, `${section}any-page`, `${section}a/b`])];
  for (const pathname of negotiated) assert.ok(matchers.some((matcher) => matcher.test(pathname)), `matcher skips ${pathname}`);
});
