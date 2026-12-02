/**
 * The deployment requirements of a site with signed-in pages. Only Vercel
 * Routing Middleware enforces the gate: on any other host, or without the
 * root `middleware.ts`, a gated page's prerendered HTML is served to anyone.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** The adapter whose build Vercel deploys next to the root Routing Middleware. */
export const VERCEL_ADAPTER = '@astrojs/vercel';

/** File names Vercel's Routing Middleware file convention accepts at the project root. */
export const MIDDLEWARE_FILES = ['middleware.ts', 'middleware.js'];

export interface HostRequirementsInput {
  /** Number of signed-in routes. */
  gatedCount: number;
  /** `name` of the configured Astro adapter, or `undefined` for none. */
  adapterName: string | undefined;
  /** Project root, where Vercel looks for the middleware file. */
  rootDir: string;
}

/**
 * Why this site can't enforce its signed-in pages, or `undefined` when it can
 * (or has none).
 */
export function unmetHostRequirement({ gatedCount, adapterName, rootDir }: HostRequirementsInput): string | undefined {
  if (gatedCount === 0) return undefined;
  if (adapterName !== VERCEL_ADAPTER) {
    return (
      `${gatedCount} signed-in route(s), but the Astro adapter is ${adapterName ?? 'not set'}. ` +
      `Only Vercel Routing Middleware enforces signed-in pages, so deploy with the ${VERCEL_ADAPTER} adapter ` +
      'or remove `access: signed-in` from every page. On any other host the pages would be public.'
    );
  }
  if (!MIDDLEWARE_FILES.some((name) => existsSync(join(rootDir, name)))) {
    return (
      `${gatedCount} signed-in route(s), but the project root has no middleware.ts, so nothing gates them. ` +
      'Add it as packages/starlight-signed-in/README.md describes.'
    );
  }
  return undefined;
}
