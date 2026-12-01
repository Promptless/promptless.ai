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

test('Clerk is unconfigured without keys and invalid with half of them', () => {
  assert.deepEqual(readClerkConfig({}), { status: 'unconfigured' });
  assert.equal(readClerkConfig({ CLERK_PUBLISHABLE_KEY: 'pk_test_x' }).status, 'invalid');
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
