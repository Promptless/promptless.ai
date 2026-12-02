import assert from 'node:assert/strict';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { test } from 'node:test';
import { deploymentFetch, probeDeployment } from '../src/probe.js';
import { createPathClassifier } from '../src/paths.js';

const gatedPaths = ['/guides/secret/'];
const isGated = createPathClassifier(gatedPaths);

/** Run `probe` against a local server whose responses come from `respond`, and return the probe's problems. */
async function probeServer(respond: (request: IncomingMessage, response: ServerResponse) => void, bypassSecret?: string): Promise<string[]> {
  const server = createServer(respond);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const address = server.address();
    if (address === null || typeof address === 'string') throw new Error('The test server has no TCP port.');
    return await probeDeployment({ gatedPaths, base: '/', fetch: deploymentFetch(`http://127.0.0.1:${address.port}`, bypassSecret) });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

/** A host that runs the gate: gated paths, and the image endpoint asked for one, are not found. */
function gatedHost(request: IncomingMessage, response: ServerResponse): void {
  // Split the raw request target: `new URL('//a', base)` would read `a` as a host.
  const [pathname = '/', query = ''] = (request.url ?? '/').split('?', 2);
  const href = new URLSearchParams(query).get('href');
  const gated = isGated(pathname) !== 'public' || (pathname === '/_image' && href !== null && isGated(href) !== 'public');
  response.writeHead(gated ? 404 : 200).end();
}

test('a host that refuses every URL form of a gated page passes', async () => {
  assert.deepEqual(await probeServer(gatedHost), []);
});

test('a host that serves a gated page without a session fails', async () => {
  const problems = await probeServer((request, response) => response.writeHead(200).end());
  assert.ok(problems.includes('/guides/secret/ answered 200 without a session'));
  assert.ok(problems.some((problem) => problem.startsWith('/_image?href=')));
});

test('a host that serves one raw URL form fails on that form alone', async () => {
  const problems = await probeServer((request, response) =>
    request.url === '/_astro/../guides/secret' ? response.writeHead(200).end() : gatedHost(request, response),
  );
  assert.deepEqual(problems, ['/_astro/../guides/secret answered 200 without a session']);
});

test('a login wall in front of the whole site fails instead of passing every gated path', async () => {
  const wall = (request: IncomingMessage, response: ServerResponse) => {
    if (request.headers['x-vercel-protection-bypass'] === 'secret') gatedHost(request, response);
    else response.writeHead(302, { location: 'https://vercel.com/sso-api' }).end();
  };
  const problems = await probeServer(wall);
  assert.equal(problems.length, 1);
  assert.match(problems[0] ?? '', /VERCEL_AUTOMATION_BYPASS_SECRET/);
  assert.deepEqual(await probeServer(wall, 'secret'), []);
});

test('a host that never answers fails instead of hanging', async () => {
  const silent = createServer(() => undefined);
  await new Promise<void>((resolve) => silent.listen(0, '127.0.0.1', resolve));
  try {
    const address = silent.address();
    if (address === null || typeof address === 'string') throw new Error('The test server has no TCP port.');
    await assert.rejects(
      probeDeployment({ gatedPaths, base: '/', fetch: deploymentFetch(`http://127.0.0.1:${address.port}`, undefined, 100) }),
      /sent no response/,
    );
  } finally {
    silent.closeAllConnections();
    await new Promise((resolve) => silent.close(resolve));
  }
});

test('a site with no signed-in pages sends no requests', async () => {
  const problems = await probeDeployment({
    gatedPaths: [],
    base: '/',
    fetch: () => Promise.reject(new Error('no request expected')),
  });
  assert.deepEqual(problems, []);
});
