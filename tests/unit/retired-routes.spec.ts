/**
 * Retired pages send readers to the docs home page on Vercel (ADR adrs/0012):
 * middleware.ts runs on every URL form of each path in src/lib/retired-routes.ts
 * and returns a 301 there, and the retired sources are archived with a log row.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { pathToRegexp } from 'path-to-regexp';
import { isRetiredPath, RETIRED_DESTINATION, RETIRED_ROUTES } from '../../src/lib/retired-routes';

for (const name of Object.keys(process.env)) {
  if (name.startsWith('CLERK_')) delete process.env[name];
}
const { default: middleware, config } = await import('../../middleware');

const SITE = 'https://promptless.ai';
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const urlForms = (route: string) => [route, `${route}/`, `${route}.md`, `${route}/index.html`, `${route}.html`];

test('every URL form of a retired page redirects to the docs home page', async () => {
  for (const route of RETIRED_ROUTES) {
    for (const form of urlForms(route)) {
      for (const accept of ['text/html', 'text/markdown']) {
        const response = await middleware(new Request(`${SITE}${form}`, { headers: { accept } }));
        assert.equal(response.status, 301, `${form} (${accept})`);
        assert.equal(response.headers.get('location'), `${SITE}${RETIRED_DESTINATION}`, `${form} (${accept})`);
      }
    }
    const head = await middleware(new Request(`${SITE}${route}`, { method: 'HEAD' }));
    assert.equal(head.status, 301, `HEAD ${route}`);
  }
});

test('the docs home page is a live page, not a retired one', () => {
  assert.equal(isRetiredPath(RETIRED_DESTINATION), false);
  assert.ok(existsSync(path.join(repoRoot, 'src/content/docs', `${RETIRED_DESTINATION.slice(1)}.mdx`)));
});

test('the middleware matcher runs on every URL form of a retired page', () => {
  const matchers = config.matcher.map((pattern: string) => pathToRegexp(pattern));
  for (const route of RETIRED_ROUTES) {
    for (const form of urlForms(route)) {
      assert.ok(matchers.some((matcher: RegExp) => matcher.test(form)), `middleware matcher skips ${form}`);
    }
  }
});

test('live pages and their neighbors are not retired', async () => {
  for (const pathname of [
    '/docs/media-kit',
    '/docs/for-docs/start-here/welcome',
    '/docs/for-docs/referral-program',
    '/docs/internal',
    '/referrals',
  ]) {
    assert.equal(isRetiredPath(pathname), false, pathname);
    const response = await middleware(new Request(`${SITE}${pathname}`, { headers: { accept: 'text/html' } }));
    assert.notEqual(response.status, 301, pathname);
  }
});

test('each retired docs page is archived or kept as a draft, with a log row', () => {
  const log = readFileSync(path.join(repoRoot, 'archive/LOG.md'), 'utf8');
  const docsRoutes = RETIRED_ROUTES.filter((route) => route.startsWith('/docs/'));
  for (const route of docsRoutes) {
    assert.ok(log.includes(`| \`${route}\` |`), `archive/LOG.md has no row for ${route}`);
    const archived = path.join(repoRoot, 'archive', `${route.slice(1)}.mdx`);
    if (existsSync(archived)) {
      const source = readFileSync(archived, 'utf8');
      assert.match(source, /^---\n(?:#.*\n)*archived:\n {2}date: \d{4}-\d{2}-\d{2}\n {2}reason: .+\n {2}redirect: .+\n/, `${archived} needs an archived header`);
    } else {
      // Kept for local checks: a draft is built by `npm run dev` only.
      const kept = readFileSync(path.join(repoRoot, 'src/content/docs', `${route.slice('/docs/'.length)}.mdx`), 'utf8');
      assert.match(kept, /^draft: true$/m, `${route} is neither archived nor a draft`);
    }
  }
});
