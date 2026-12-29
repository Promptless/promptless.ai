/**
 * The Clerk adapter against the real `@clerk/backend`, on requests without
 * session cookies: Clerk answers those without a network call.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClerkAuthenticator, type ClerkSettings } from '../src/clerk.js';

// A production publishable key encodes its Frontend API host: base64('clerk.example.com$').
const publishableKey = `pk_live_${Buffer.from('clerk.example.com$').toString('base64')}`;
const settings: ClerkSettings = {
  publishableKey,
  secretKey: 'sk_live_test',
  jwtKey: undefined,
  isSatellite: false,
  domain: undefined,
  signInUrl: undefined,
  authorizedParties: undefined,
};
const navigation = (url: string) => new Request(url, { headers: { accept: 'text/html', 'sec-fetch-dest': 'document' } });

test('signed out: the sign-in URL returns to the page without Clerk parameters', async () => {
  const outcome = await createClerkAuthenticator(settings).authenticate(
    navigation('https://docs.example.com/guides/secret/?tab=a&__clerk_synced=true'),
  );
  assert.ok(outcome.status === 'signed-out');
  const signIn = new URL(outcome.signInUrl);
  assert.equal(signIn.origin, 'https://accounts.example.com');
  assert.equal(signIn.searchParams.get('redirect_url'), 'https://docs.example.com/guides/secret/?tab=a');
});

test('satellite without a session: a handshake with the satellite Frontend API', async () => {
  const satellite = { ...settings, isSatellite: true, domain: 'docs.example.com', signInUrl: 'https://app.example.com/sign-in' };
  const outcome = await createClerkAuthenticator(satellite).authenticate(navigation('https://docs.example.com/guides/secret/'));
  assert.ok(outcome.status === 'handshake');
  const location = new URL(outcome.headers.get('location') ?? '');
  assert.equal(location.pathname, '/v1/client/handshake');
  assert.equal(location.searchParams.get('redirect_url'), 'https://docs.example.com/guides/secret/');
});
