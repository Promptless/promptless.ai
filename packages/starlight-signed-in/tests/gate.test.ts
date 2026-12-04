import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decide, type Authenticator, type AuthOutcome, type GateDecision } from '../src/gate.js';
import { createPathClassifier } from '../src/paths.js';

const classify = createPathClassifier(['/guides/secret/']);
const GATED = 'https://docs.example.com/guides/secret/';

/** An authenticator that answers with `outcome` and records whether it was called. */
function fakeAuthenticator(outcome: AuthOutcome | Error): Authenticator & { calls: number } {
  return {
    calls: 0,
    async authenticate() {
      this.calls++;
      if (outcome instanceof Error) throw outcome;
      return outcome;
    },
  };
}

const navigation = { headers: { 'sec-fetch-dest': 'document', accept: 'text/html' } };

async function decideFor(url: string, authenticator: Authenticator | undefined, init: RequestInit = navigation): Promise<GateDecision> {
  return decide(new Request(url, init), { classify, authenticator });
}

test('a public path passes without calling the authenticator', async () => {
  const authenticator = fakeAuthenticator(new Error('must not be called'));
  assert.deepEqual(await decideFor('https://docs.example.com/guides/other/', authenticator), { action: 'pass' });
  assert.equal(authenticator.calls, 0);
});

test('signed in: served privately, with the authenticator headers', async () => {
  const decision = await decideFor(GATED, fakeAuthenticator({ status: 'signed-in', headers: new Headers({ 'set-cookie': '__session=x' }) }));
  assert.ok(decision.action === 'serve');
  assert.equal(decision.headers.get('cache-control'), 'private, no-store');
  assert.equal(decision.headers.get('x-robots-tag'), 'noindex');
  assert.equal(decision.headers.get('set-cookie'), '__session=x');
});

test('signed out navigation: redirected to sign in, uncached', async () => {
  const signInUrl = 'https://accounts.example.com/sign-in?redirect_url=x';
  const decision = await decideFor(GATED, fakeAuthenticator({ status: 'signed-out', headers: new Headers(), signInUrl }));
  assert.ok(decision.action === 'respond');
  assert.equal(decision.response.status, 307);
  assert.equal(decision.response.headers.get('location'), signInUrl);
  assert.equal(decision.response.headers.get('cache-control'), 'no-store');
});

test('signed out, not a navigation: not found', async () => {
  const outcome: AuthOutcome = { status: 'signed-out', headers: new Headers(), signInUrl: 'https://x/sign-in' };
  assert.deepEqual(await decideFor(GATED, fakeAuthenticator(outcome), {}), { action: 'not-found' });
  assert.deepEqual(await decideFor(GATED, fakeAuthenticator(outcome), { headers: { 'sec-fetch-dest': 'empty', accept: 'text/html' } }), { action: 'not-found' });
  assert.deepEqual(await decideFor(GATED, fakeAuthenticator(outcome), { method: 'HEAD', headers: navigation.headers }), { action: 'not-found' });
});

test('handshake: responds with the identity provider headers', async () => {
  const headers = new Headers({ location: 'https://clerk.example.com/v1/client/handshake', 'cache-control': 'no-store' });
  const decision = await decideFor(GATED, fakeAuthenticator({ status: 'handshake', headers }));
  assert.ok(decision.action === 'respond');
  assert.equal(decision.response.status, 307);
  assert.equal(decision.response.headers.get('location'), headers.get('location'));
});

test('handshake without a Location: not found', async () => {
  assert.deepEqual(await decideFor(GATED, fakeAuthenticator({ status: 'handshake', headers: new Headers() })), { action: 'not-found' });
});

test('no identity provider configured: not found', async () => {
  assert.deepEqual(await decideFor(GATED, undefined), { action: 'not-found' });
});

test('methods other than GET and HEAD: not found, even when signed in', async () => {
  const authenticator = fakeAuthenticator({ status: 'signed-in', headers: new Headers() });
  assert.deepEqual(await decideFor(GATED, authenticator, { method: 'POST' }), { action: 'not-found' });
  assert.equal(authenticator.calls, 0);
});

test('signed-in HEAD request: served', async () => {
  const decision = await decideFor(GATED, fakeAuthenticator({ status: 'signed-in', headers: new Headers() }), { method: 'HEAD' });
  assert.equal(decision.action, 'serve');
});

test('an authenticator error: not found', async () => {
  const decision = await decideFor(GATED, fakeAuthenticator(new Error('Clerk is down')));
  assert.deepEqual(decision, { action: 'not-found' });
});

test('an unexpected authenticator answer: not found', async () => {
  const unexpected = { status: 'maybe', headers: new Headers() } as unknown as AuthOutcome;
  assert.deepEqual(await decideFor(GATED, fakeAuthenticator(unexpected)), { action: 'not-found' });
});

test('an unclassifiable path: not found without calling the authenticator', async () => {
  const authenticator = fakeAuthenticator({ status: 'signed-in', headers: new Headers() });
  assert.deepEqual(await decideFor('https://docs.example.com/guides/%E0%A4%A/', authenticator), { action: 'not-found' });
  assert.equal(authenticator.calls, 0);
});

test('bypass forms of the gated path reach the authenticator', async () => {
  for (const path of ['/GUIDES/secret', '/guides/%73ecret/index.html', '//guides//secret.md']) {
    const decision = await decideFor(`https://docs.example.com${path}`, undefined);
    assert.deepEqual(decision, { action: 'not-found' }, path);
  }
});

test('the image endpoint is not found for a gated or unparseable href, under any base', async () => {
  const authenticator = fakeAuthenticator({ status: 'signed-in', headers: new Headers() });
  for (const href of ['/guides/secret/', '/GUIDES/%73ecret/index.html', 'guides/secret', '//docs.example.com/guides/secret', 'https://docs.example.com/guides/secret/', 'http://[']) {
    for (const endpoint of ['/_image', '/docs/_image/']) {
      const url = `https://docs.example.com${endpoint}?${new URLSearchParams({ href, f: 'svg' })}`;
      assert.deepEqual(await decideFor(url, authenticator), { action: 'not-found' }, url);
    }
  }
  const twoSources = `https://docs.example.com/_image?href=${encodeURIComponent('/guides/other.png')}&href=${encodeURIComponent('/guides/secret/')}`;
  assert.deepEqual(await decideFor(twoSources, authenticator), { action: 'not-found' });
  assert.equal(authenticator.calls, 0);
});

test('the image endpoint passes public and remote sources', async () => {
  for (const href of ['/_astro/logo.abc123.png', 'https://images.example.org/guides/secret/']) {
    const url = `https://docs.example.com/_image?${new URLSearchParams({ href, w: '200' })}`;
    assert.deepEqual(await decideFor(url, undefined), { action: 'pass' }, href);
  }
});
