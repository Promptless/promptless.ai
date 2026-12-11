/**
 * Docs URLs retired with no successor page (ADR adrs/0012). On Vercel,
 * middleware.ts sends every URL form of each one (trailing slash,
 * `index.html`, `.html`, and the `.md` twin) to the docs home page with a 301
 * (Manny, 2026-12-07: retired pages send readers home rather than answering
 * 410). archive/LOG.md records why each page retired. A retired page that
 * another page replaces redirects to that page in
 * src/lib/generated/redirects.json instead.
 *
 * Relative imports use `.js` specifiers because Vercel compiles the middleware
 * file by file.
 */
import { pageKey } from '../../packages/starlight-signed-in/src/paths.js';

/**
 * Retired paths, without a trailing slash. A path outside `/docs/` also needs
 * a `config.matcher` entry in middleware.ts.
 */
export const RETIRED_ROUTES: readonly string[] = [
  // A component test page. Its source stays as a draft, so it renders in
  // `npm run dev` only.
  '/docs/internal/component-fixtures',
  // Internal instructions for the marketing team, now in scripts/marketing-image/README.md.
  '/docs/marketing-images',
];

const retiredKeys = new Set(RETIRED_ROUTES.map((route) => pageKey(route)));

/** Whether a request path is any URL form of a retired page. */
export function isRetiredPath(pathname: string): boolean {
  const key = pageKey(pathname);
  return key !== undefined && retiredKeys.has(key);
}

/** Where a retired page sends readers: the Promptless for Docs home page. */
export const RETIRED_DESTINATION = '/docs/for-docs/start-here/welcome';

/** The 301 to the docs home page for a retired page. */
export function retiredResponse(request: Request): Response {
  return new Response(null, {
    status: 301,
    headers: {
      Location: new URL(RETIRED_DESTINATION, request.url).toString(),
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}
