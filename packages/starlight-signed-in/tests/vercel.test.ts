import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readClerkConfig } from '../src/clerk.js';
import { createVercelMiddleware, NOT_FOUND_PATH } from '../src/vercel.js';

const middleware = createVercelMiddleware({ gatedPaths: ['/guides/secret/'], env: {} });

test('without Clerk, a gated page is rewritten to a missing path (the site 404)', async () => {
  const response = await middleware(new Request('https://docs.example.com/guides/secret/', { headers: { accept: 'text/html' } }));
  assert.equal(response.headers.get('x-middleware-rewrite'), `https://docs.example.com${NOT_FOUND_PATH}`);
  assert.equal(response.headers.get('x-middleware-next'), null);
});

test('a public page continues to the static file', async () => {
  const response = await middleware(new Request('https://docs.example.com/guides/other/'));
  assert.equal(response.headers.get('x-middleware-next'), '1');
});

test('handlePublic answers public requests, never gated ones', async () => {
  const handled: string[] = [];
  const custom = createVercelMiddleware({
    gatedPaths: ['/guides/secret/'],
    env: {},
    handlePublic: (request) => {
      handled.push(new URL(request.url).pathname);
      return new Response('public');
    },
  });
  assert.equal(await (await custom(new Request('https://docs.example.com/guides/other/'))).text(), 'public');
  const gated = await custom(new Request('https://docs.example.com/guides/secret.md'));
  assert.equal(gated.headers.get('x-middleware-rewrite'), `https://docs.example.com${NOT_FOUND_PATH}`);
  assert.deepEqual(handled, ['/guides/other/']);
});

test('Clerk is unconfigured without keys and invalid with half of them', () => {
  assert.deepEqual(readClerkConfig({}), { status: 'unconfigured' });
  assert.equal(readClerkConfig({ CLERK_PUBLISHABLE_KEY: 'pk_test_x' }).status, 'invalid');
});

test('authorized parties that list no origin are invalid, not an empty allowlist', () => {
  const keys = { CLERK_PUBLISHABLE_KEY: 'pk_live_x', CLERK_SECRET_KEY: 'sk_live_x' };
  assert.equal(readClerkConfig({ ...keys, CLERK_AUTHORIZED_PARTIES: ' , ' }).status, 'invalid');
  assert.equal(readClerkConfig({ ...keys, CLERK_AUTHORIZED_PARTIES: '' }).status, 'configured');
});

test('a satellite needs its domain and an absolute sign-in URL', () => {
  const keys = { CLERK_PUBLISHABLE_KEY: 'pk_live_x', CLERK_SECRET_KEY: 'sk_live_x', CLERK_IS_SATELLITE: 'true' };
  assert.equal(readClerkConfig(keys).status, 'invalid');
  assert.equal(readClerkConfig({ ...keys, CLERK_DOMAIN: 'docs.example.com', CLERK_SIGN_IN_URL: '/sign-in' }).status, 'invalid');
  assert.deepEqual(
    readClerkConfig({
      ...keys,
      CLERK_DOMAIN: 'docs.example.com',
      CLERK_SIGN_IN_URL: 'https://app.example.com/sign-in',
      CLERK_AUTHORIZED_PARTIES: 'https://docs.example.com, https://app.example.com',
    }),
    {
      status: 'configured',
      settings: {
        publishableKey: 'pk_live_x',
        secretKey: 'sk_live_x',
        jwtKey: undefined,
        isSatellite: true,
        domain: 'docs.example.com',
        signInUrl: 'https://app.example.com/sign-in',
        authorizedParties: ['https://docs.example.com', 'https://app.example.com'],
      },
    },
  );
});

test('a misconfigured Clerk leaves gated pages not found', async () => {
  const misconfigured = createVercelMiddleware({ gatedPaths: ['/guides/secret/'], env: { CLERK_SECRET_KEY: 'sk_test_x' } });
  const response = await misconfigured(new Request('https://docs.example.com/guides/secret/'));
  assert.equal(response.headers.get('x-middleware-rewrite'), `https://docs.example.com${NOT_FOUND_PATH}`);
});

test('a Clerk error on a gated page is not found, and public pages are unaffected', async () => {
  const broken = createVercelMiddleware({
    gatedPaths: ['/guides/secret/'],
    env: { CLERK_PUBLISHABLE_KEY: 'pk_live_not-a-key', CLERK_SECRET_KEY: 'sk_live_x' },
  });
  const gated = await broken(new Request('https://docs.example.com/guides/secret/', { headers: { accept: 'text/html' } }));
  assert.equal(gated.headers.get('x-middleware-rewrite'), `https://docs.example.com${NOT_FOUND_PATH}`);
  const open = await broken(new Request('https://docs.example.com/guides/other/'));
  assert.equal(open.headers.get('x-middleware-next'), '1');
});
