/**
 * Docs URLs retired with no successor page (ADR adrs/0012). On Vercel,
 * middleware.ts answers every URL form of each one (trailing slash,
 * `index.html`, `.html`, and the `.md` twin) with 410 Gone. archive/LOG.md
 * records why each page retired. A retired page that another page replaces
 * gets a 301 in src/lib/generated/redirects.json instead.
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
  // The October 2026 referral offer, and the short links that pointed to it.
  '/docs/for-docs/referral-program',
  '/docs/referral-program',
  '/referral-program',
  '/referrals',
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

const GONE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page removed | Promptless</title>
</head>
<body>
<main>
<h1>This page was removed</h1>
<p>The page at this address was retired and has no replacement.</p>
<p><a href="/docs/for-docs/start-here/welcome">Go to the Promptless documentation</a></p>
</main>
</body>
</html>
`;

/** The 410 Gone response for a retired page. */
export function goneResponse(method = 'GET'): Response {
  return new Response(method === 'HEAD' ? null : GONE_HTML, {
    status: 410,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'X-Robots-Tag': 'noindex',
    },
  });
}
