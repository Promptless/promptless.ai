/**
 * Vercel Routing Middleware binding for the gate. Vercel runs Routing
 * Middleware before its cache and static files, so a gated page is never
 * served without this decision:
 * https://vercel.com/docs/routing-middleware
 * https://vercel.com/docs/routing-middleware/js-reference
 */
import { next, rewrite } from '@vercel/functions/middleware';
import { createClerkAuthenticator, readClerkConfig, type ClerkEnv } from './clerk.js';
import { decide, type Authenticator } from './gate.js';
import { createPathClassifier } from './paths.js';

/**
 * A path no route serves. Rewriting a gated request here makes Vercel answer
 * with the site's own 404 page and status, exactly as for any missing page.
 */
export const NOT_FOUND_PATH = '/_starlight-signed-in/not-found';

export interface VercelMiddlewareOptions {
  /** Route paths of signed-in pages: the generated manifest. */
  gatedPaths: readonly string[];
  /** Environment to read the identity provider settings from, usually `process.env`. */
  env: ClerkEnv;
  /**
   * Answers a request the gate passes, which is never a URL form of a gated page.
   * Default: continue to the static file or route unchanged (`next()`).
   */
  handlePublic?: (request: Request) => Response | Promise<Response>;
}

function authenticatorFromEnv(env: ClerkEnv): Authenticator | undefined {
  const config = readClerkConfig(env);
  if (config.status === 'configured') return createClerkAuthenticator(config.settings);
  if (config.status === 'invalid') {
    console.error(`starlight-signed-in: Clerk is misconfigured, so signed-in pages are not found. ${config.problem}`);
  }
  return undefined;
}

/**
 * Create the Routing Middleware handler. The gate decides every request first:
 * gated paths are served only to signed-in users and are otherwise a redirect
 * to sign in or the site's 404; public paths go to `handlePublic`.
 */
export function createVercelMiddleware({
  gatedPaths,
  env,
  handlePublic = () => next(),
}: VercelMiddlewareOptions): (request: Request) => Promise<Response> {
  const classify = createPathClassifier(gatedPaths);
  const authenticator = authenticatorFromEnv(env);

  return async (request) => {
    const decision = await decide(request, { classify, authenticator });
    switch (decision.action) {
      case 'pass':
        return handlePublic(request);
      case 'serve':
        return next({ headers: decision.headers });
      case 'respond':
        return decision.response;
      case 'not-found':
        return rewrite(new URL(NOT_FOUND_PATH, request.url));
    }
  };
}
