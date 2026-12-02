/**
 * Post-deploy probe. Requests every URL form of every signed-in page from a
 * live deployment without a session and fails when any is served. The leak
 * check exercises `middleware.ts` in-process; this proves the host runs it.
 *
 * Usage: tsx packages/starlight-signed-in/src/probe.ts <deployment-url>
 *   [--manifest <file>]  default: signed-in-paths.ts
 *   [--base <path>]      Astro base; default: /
 *
 * Set VERCEL_AUTOMATION_BYPASS_SECRET to reach a deployment behind Vercel
 * Deployment Protection:
 * https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation
 */
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { gatedRequestPaths } from './leak-check.js';

/** A response's status and, for a redirect, where it points. */
export interface ProbeResponse {
  status: number;
  location: string | undefined;
}

/** Sends a signed-out GET for a raw request path (not normalized, so `..` and `//` reach the host as written). */
export type ProbeFetch = (path: string) => Promise<ProbeResponse>;

export interface ProbeOptions {
  /** The gated route paths from the committed manifest. */
  gatedPaths: readonly string[];
  /** Astro `base`. */
  base: string;
  fetch: ProbeFetch;
}

/** Request headers of a signed-out browser navigation, the case most likely to be served a page. */
const NAVIGATION_HEADERS = { accept: 'text/html', 'sec-fetch-dest': 'document', 'user-agent': 'starlight-signed-in-probe' };

/**
 * Create a `ProbeFetch` for the deployment at `origin`.
 *
 * @param bypassSecret Vercel Protection Bypass for Automation secret, sent as `x-vercel-protection-bypass`.
 */
export function deploymentFetch(origin: string, bypassSecret: string | undefined): ProbeFetch {
  const url = new URL(origin);
  const request = url.protocol === 'http:' ? httpRequest : httpsRequest;
  const headers = { ...NAVIGATION_HEADERS, ...(bypassSecret ? { 'x-vercel-protection-bypass': bypassSecret } : {}) };
  return (path) =>
    new Promise((resolvePromise, reject) => {
      const outgoing = request({ hostname: url.hostname, port: url.port, path, method: 'GET', headers }, (response) => {
        response.resume();
        resolvePromise({ status: response.statusCode ?? 0, location: response.headers.location });
      });
      outgoing.on('error', reject);
      outgoing.end();
    });
}

/**
 * Probe a deployment for signed-in pages served without a session.
 *
 * First requests the site root, which must answer 2xx: anything else means the
 * probe can't see the site (for example Deployment Protection), and a probe
 * that only sees a login wall would pass every gated path.
 *
 * @returns One message per problem; empty when every gated request was refused.
 */
export async function probeDeployment({ gatedPaths, base, fetch }: ProbeOptions): Promise<string[]> {
  if (gatedPaths.length === 0) return [];
  const basePrefix = base.replace(/\/+$/, '');
  const root = `${basePrefix}/`;
  const control = await fetch(root);
  if (control.status < 200 || control.status >= 300) {
    return [
      `${root} answered ${control.status}${control.location ? ` (to ${control.location})` : ''}, so the probe can't see ` +
        'the site. Behind Vercel Deployment Protection, set VERCEL_AUTOMATION_BYPASS_SECRET.',
    ];
  }
  const problems: string[] = [];
  for (const gatedPath of gatedPaths) {
    for (const path of gatedRequestPaths(gatedPath, basePrefix)) {
      const { status } = await fetch(path);
      if (status >= 200 && status < 300) problems.push(`${path} answered ${status} without a session`);
    }
  }
  return problems;
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      manifest: { type: 'string', default: 'signed-in-paths.ts' },
      base: { type: 'string', default: '/' },
    },
  });
  const [origin] = positionals;
  if (origin === undefined) throw new Error('Usage: probe.ts <deployment-url> [--manifest <file>] [--base <path>]');
  const { signedInPaths } = (await import(pathToFileURL(resolve(values.manifest)).href)) as { signedInPaths: readonly string[] };

  const problems = await probeDeployment({
    gatedPaths: signedInPaths,
    base: values.base,
    fetch: deploymentFetch(origin, process.env.VERCEL_AUTOMATION_BYPASS_SECRET),
  });
  if (problems.length > 0) {
    console.error(`starlight-signed-in probe failed for ${origin}:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`starlight-signed-in probe passed for ${origin} (${signedInPaths.length} gated route(s)).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
