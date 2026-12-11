/**
 * The gate: decides what happens to a request before the host serves it.
 *
 * Host- and identity-provider-agnostic. A host binding (see `vercel.ts`) turns
 * the decision into the host's response, and an `Authenticator` (see
 * `clerk.ts`) answers whether the request is signed in.
 */
import { pageKey, type PathClassifier } from './paths.js';

/**
 * Astro's on-demand image endpoint (`/_image`, under any `base`). It fetches the
 * same-origin `href` it is given with the caller's request headers, cookies
 * included, and returns the bytes with a public cache header, so a signed-in
 * user's request for a gated `href` could put the page in a shared cache.
 */
const IMAGE_ENDPOINT_KEY = /(?:^|\/)_image$/;

/** An authenticator's answer for a request to a gated page. */
export type AuthOutcome =
  /** Serve the page. `headers` (for example refreshed session cookies) go on the response. */
  | { status: 'signed-in'; headers: Headers }
  /** Not signed in. A navigation is redirected to `signInUrl`, which returns to the page. */
  | { status: 'signed-out'; headers: Headers; signInUrl: string }
  /** The identity provider needs a round trip first; respond with its `Location` and headers. */
  | { status: 'handshake'; headers: Headers };

/** Answers whether a request is signed in. Replace the Clerk implementation to use another provider. */
export interface Authenticator {
  authenticate(request: Request): Promise<AuthOutcome>;
}

/** What to do with a request. */
export type GateDecision =
  /** Not a signed-in page: serve it unchanged. */
  | { action: 'pass' }
  /** A signed-in page and a signed-in user: serve it with these extra response headers. */
  | { action: 'serve'; headers: Headers }
  /** Respond directly: a redirect to sign in, or the identity provider's handshake. */
  | { action: 'respond'; response: Response }
  /** Respond exactly as for a page that does not exist. */
  | { action: 'not-found' };

export interface GateOptions {
  classify: PathClassifier;
  /** `undefined` when no identity provider is configured: gated pages are then not found. */
  authenticator: Authenticator | undefined;
}

/**
 * Whether the request is a browser navigation to a page, which is worth a
 * sign-in redirect. Uses the heuristic Clerk applies to handshakes.
 */
function isNavigation(request: Request): boolean {
  if (request.method !== 'GET') return false;
  const destination = request.headers.get('sec-fetch-dest');
  if (destination !== null) return destination === 'document';
  return request.headers.get('accept')?.includes('text/html') ?? false;
}

function redirect(headers: Headers): Response {
  return new Response(null, { status: 307, headers });
}

async function decideGated(request: Request, authenticator: Authenticator | undefined): Promise<GateDecision> {
  if (authenticator === undefined) return { action: 'not-found' };
  if (request.method !== 'GET' && request.method !== 'HEAD') return { action: 'not-found' };

  const outcome = await authenticator.authenticate(request);
  switch (outcome.status) {
    case 'signed-in': {
      const headers = new Headers(outcome.headers);
      headers.set('Cache-Control', 'private, no-store');
      headers.set('X-Robots-Tag', 'noindex');
      return { action: 'serve', headers };
    }
    case 'handshake':
      if (!outcome.headers.has('location')) return { action: 'not-found' };
      return { action: 'respond', response: redirect(outcome.headers) };
    case 'signed-out': {
      if (!isNavigation(request)) return { action: 'not-found' };
      const headers = new Headers(outcome.headers);
      headers.set('Location', outcome.signInUrl);
      headers.set('Cache-Control', 'no-store');
      return { action: 'respond', response: redirect(headers) };
    }
    default:
      return { action: 'not-found' };
  }
}

/**
 * Whether every `href` an image endpoint request names is public: on another
 * origin, or a same-origin path the classifier calls public.
 */
function imageSourcesArePublic(url: URL, classify: PathClassifier): boolean {
  return url.searchParams.getAll('href').every((href) => {
    if (!URL.canParse(href, url.origin)) return false;
    const source = new URL(href, url.origin);
    return source.origin !== url.origin || classify(source.pathname) === 'public';
  });
}

/**
 * Decide what happens to a request. Fails closed: a path that cannot be
 * classified, an image endpoint request for a page that isn't public, an
 * unexpected authenticator answer, or any thrown error makes the request not
 * found; nothing but a public path or a signed-in user is served.
 */
export async function decide(request: Request, { classify, authenticator }: GateOptions): Promise<GateDecision> {
  try {
    const url = new URL(request.url);
    const pathClass = classify(url.pathname);
    if (pathClass === 'public') {
      const isImageEndpoint = IMAGE_ENDPOINT_KEY.test(pageKey(url.pathname) ?? '');
      return isImageEndpoint && !imageSourcesArePublic(url, classify) ? { action: 'not-found' } : { action: 'pass' };
    }
    if (pathClass === 'unknown') return { action: 'not-found' };
    return await decideGated(request, authenticator);
  } catch (error) {
    console.error('starlight-signed-in: gate failed; responding not found.', error);
    return { action: 'not-found' };
  }
}
