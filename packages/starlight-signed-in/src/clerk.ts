/**
 * Clerk implementation of `Authenticator`. To use another identity provider,
 * replace this file with one that implements `Authenticator` from `gate.ts`.
 *
 * Uses `authenticateRequest()` from `@clerk/backend`:
 * https://clerk.com/docs/reference/backend/authenticate-request
 * Satellite domains:
 * https://clerk.com/docs/guides/dashboard/dns-domains/satellite-domains
 */
import type { Authenticator, AuthOutcome } from './gate.js';

/** Environment variables this adapter reads. Values are trimmed; empty counts as unset. */
export type ClerkEnv = Readonly<Record<string, string | undefined>>;

export interface ClerkSettings {
  publishableKey: string;
  /** `authenticateRequest()` refuses to run without it (`@clerk/backend` 3.x), and handshakes need it to fetch the session. */
  secretKey: string;
  /** PEM public key; makes session verification networkless. Without it Clerk fetches and caches the JWKS. */
  jwtKey: string | undefined;
  /** This site is a satellite of a Clerk application whose primary domain hosts sign-in. */
  isSatellite: boolean;
  /** The satellite's own domain, such as `docs.example.com`. Required for a satellite. */
  domain: string | undefined;
  /** Absolute sign-in URL. Required for a satellite (on the primary domain); otherwise defaults to the Account Portal. */
  signInUrl: string | undefined;
  /** Origins allowed as a session token's `azp`. `undefined` means the request's own origin. */
  authorizedParties: string[] | undefined;
}

/** The result of reading Clerk settings from the environment. */
export type ClerkConfig =
  | { status: 'configured'; settings: ClerkSettings }
  | { status: 'unconfigured' }
  | { status: 'invalid'; problem: string };

function read(env: ClerkEnv, name: string): string | undefined {
  const value = env[name]?.trim();
  return value === '' ? undefined : value;
}

/**
 * Read Clerk settings from `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`,
 * `CLERK_JWT_KEY`, `CLERK_IS_SATELLITE`, `CLERK_DOMAIN`, `CLERK_SIGN_IN_URL`,
 * and `CLERK_AUTHORIZED_PARTIES` (comma-separated origins).
 *
 * @returns `unconfigured` when neither key is set, `invalid` with the problem
 *   when the settings are incomplete or inconsistent, otherwise `configured`.
 */
export function readClerkConfig(env: ClerkEnv): ClerkConfig {
  const publishableKey = read(env, 'CLERK_PUBLISHABLE_KEY');
  const secretKey = read(env, 'CLERK_SECRET_KEY');
  if (publishableKey === undefined && secretKey === undefined) return { status: 'unconfigured' };
  if (publishableKey === undefined || secretKey === undefined) {
    return { status: 'invalid', problem: 'Set both CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY.' };
  }

  const isSatelliteValue = read(env, 'CLERK_IS_SATELLITE') ?? 'false';
  if (isSatelliteValue !== 'true' && isSatelliteValue !== 'false') {
    return { status: 'invalid', problem: 'CLERK_IS_SATELLITE must be true or false.' };
  }
  const isSatellite = isSatelliteValue === 'true';
  const domain = read(env, 'CLERK_DOMAIN');
  const signInUrl = read(env, 'CLERK_SIGN_IN_URL');
  if (isSatellite && (domain === undefined || signInUrl === undefined)) {
    return { status: 'invalid', problem: 'A satellite needs CLERK_DOMAIN and CLERK_SIGN_IN_URL.' };
  }
  if (signInUrl !== undefined && !URL.canParse(signInUrl)) {
    return { status: 'invalid', problem: 'CLERK_SIGN_IN_URL must be an absolute URL.' };
  }

  const parties = read(env, 'CLERK_AUTHORIZED_PARTIES');
  const authorizedParties = parties?.split(',').map((party) => party.trim()).filter((party) => party !== '');
  // Clerk skips the `azp` check for an empty list.
  if (authorizedParties?.length === 0) {
    return { status: 'invalid', problem: 'CLERK_AUTHORIZED_PARTIES must list at least one origin.' };
  }

  return {
    status: 'configured',
    settings: { publishableKey, secretKey, jwtKey: read(env, 'CLERK_JWT_KEY'), isSatellite, domain, signInUrl, authorizedParties },
  };
}

/** The page URL to return to after sign-in, without Clerk's own handshake and sync parameters. */
function returnUrl(request: Request): string {
  const url = new URL(request.url);
  for (const name of [...url.searchParams.keys()]) {
    if (name.startsWith('__clerk')) url.searchParams.delete(name);
  }
  return url.href;
}

/**
 * Load `@clerk/backend` and construct its client. `createRedirect` comes from
 * `@clerk/backend/internal`, the subpath Clerk's framework SDKs build their
 * sign-in redirects with; the public entry point has no equivalent.
 */
async function loadClerk({ publishableKey, secretKey, jwtKey }: ClerkSettings) {
  const [{ createClerkClient }, { createRedirect }] = await Promise.all([
    import('@clerk/backend'),
    import('@clerk/backend/internal'),
  ]);
  return { client: createClerkClient({ publishableKey, secretKey, jwtKey }), createRedirect };
}

/**
 * Create an `Authenticator` backed by Clerk. Clerk is loaded and its client
 * constructed on the first request for a gated page, so public requests never
 * load it, and a construction error fails that request closed instead of the
 * whole middleware. Only gated paths call it, so `satelliteAutoSync` (a
 * handshake with the primary domain on first visit) costs nothing on public pages.
 */
export function createClerkAuthenticator(settings: ClerkSettings): Authenticator {
  const { publishableKey, isSatellite, domain, signInUrl } = settings;
  let clerk: ReturnType<typeof loadClerk> | undefined;

  return {
    async authenticate(request: Request): Promise<AuthOutcome> {
      clerk ??= loadClerk(settings);
      const { client, createRedirect } = await clerk;
      const state = await client.authenticateRequest(request, {
        isSatellite,
        domain,
        signInUrl,
        satelliteAutoSync: true,
        authorizedParties: settings.authorizedParties ?? [new URL(request.url).origin],
      });

      // A Location means Clerk wants a round trip first, including a
      // development instance stripping handshake parameters after signing in.
      if (state.status === 'handshake' || state.headers.has('location')) {
        return { status: 'handshake', headers: state.headers };
      }
      if (state.status === 'signed-in') return { status: 'signed-in', headers: state.headers };

      const { redirectToSignIn } = createRedirect({
        publishableKey,
        baseUrl: request.url,
        signInUrl,
        isSatellite,
        redirectAdapter: (url: string) => url,
      });
      return { status: 'signed-out', headers: state.headers, signInUrl: redirectToSignIn({ returnBackUrl: returnUrl(request) }) };
    },
  };
}
