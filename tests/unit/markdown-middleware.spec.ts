import assert from 'node:assert/strict';
import test from 'node:test';
import { pathToRegexp } from 'path-to-regexp';
import { NOT_FOUND_PATH } from '../../packages/starlight-signed-in/src/vercel';

// The gate reads Clerk settings when the module loads. Without them every
// signed-in page is not found, which is what these tests assert.
for (const name of Object.keys(process.env)) {
  if (name.startsWith('CLERK_')) delete process.env[name];
}
const { default: middleware, config } = await import('../../middleware');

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
  ];
  for (const pathname of forms) {
    for (const accept of ['text/html', 'text/markdown']) {
      assert.equal(await rewriteTarget(pathname, accept), NOT_FOUND, `${pathname} (${accept})`);
    }
  }
});

test('the matcher runs on every page path and skips plain static assets', () => {
  const matcher = pathToRegexp(config.matcher);
  const pages = ['/', '/pricing', '/jobs', '/agent-score/docs.stripe.com', `${GATED}.md`, `${GATED}/index.html`, '/%64ocs/x.png'];
  for (const pathname of pages) assert.ok(matcher.test(pathname), `matcher skips ${pathname}`);
  const assets = ['/_astro/page.abc123.js', '/og/docs/for-docs/start-here/welcome.png', '/fonts/InterVariable.woff2', '/llms.txt'];
  for (const pathname of assets) assert.ok(!matcher.test(pathname), `matcher runs on ${pathname}`);
});
