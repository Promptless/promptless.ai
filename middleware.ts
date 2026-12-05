/**
 * Vercel Routing Middleware (file convention). It runs before Vercel's cache
 * and static files and does three things, in this order:
 *
 * 1. Gates `access: signed-in` docs pages (packages/starlight-signed-in): the
 *    gate decides every request first. It serves any URL form of a gated page
 *    only to a signed-in Promptless user and otherwise redirects to sign-in or
 *    answers with the site's 404.
 * 2. Answers every URL form of a retired page (src/lib/retired-routes.ts)
 *    with 410 Gone (ADR adrs/0012).
 * 3. Markdown content negotiation for the other requests the gate passes: a
 *    request that accepts `text/markdown` is rewritten to the page's `.md` twin.
 *
 * Relative imports use `.js` specifiers because Vercel compiles this file
 * without rewriting `.ts` specifiers.
 */
import { next, rewrite } from '@vercel/functions/middleware';
import { createVercelMiddleware } from './packages/starlight-signed-in/src/vercel.js';
import { signedInPaths } from './signed-in-paths.js';
import { goneResponse, isRetiredPath } from './src/lib/retired-routes.js';

/** Pages with a `.md` twin, beyond the sections below. Paths have no trailing slash. */
export const MARKDOWN_PAGES = new Set(['/', '/demo', '/pricing', '/free-tools', '/agent-score', '/docs', '/blog', '/changelog', '/customers']);

/** Sections whose pages each have a `.md` twin. */
export const MARKDOWN_SECTIONS = ['/free-tools/', '/agent-score/', '/docs/', '/blog/', '/changelog/', '/customers/'];

/**
 * The `.md` twin to serve for a request that accepts Markdown, or `undefined`
 * to serve the request as is.
 */
function markdownTwin(request: Request): URL | undefined {
  const accept = request.headers.get('accept') ?? '';
  if (!accept.includes('text/markdown')) return undefined;

  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/$/, '') || '/';
  if (!MARKDOWN_PAGES.has(pathname) && !MARKDOWN_SECTIONS.some((section) => pathname.startsWith(section))) {
    return undefined;
  }

  // Already has a file extension: pass through. Agent Score report paths end
  // in a hostname (/agent-score/docs.stripe.com), so there only `.md` and
  // `/og.png` count as extensions.
  const isAgentScoreReport = pathname.startsWith('/agent-score/');
  if (isAgentScoreReport ? /(\.md|\/og\.png)$/i.test(pathname) : /\.[a-z0-9]+$/i.test(pathname)) return undefined;

  // The pre-built (or, for Agent Score reports, on-demand) .md variant.
  url.pathname = pathname === '/' ? '/index.md' : `${pathname}.md`;
  return url;
}

/**
 * Markdown content negotiation for a request the gate passed. The twin of a
 * public path is public too: the gate compares paths with `.md` and
 * `/index.md` endings stripped, so a twin is the same page as its request.
 */
function negotiateMarkdown(request: Request): Response {
  const twin = markdownTwin(request);
  return twin === undefined ? next() : rewrite(twin);
}

/** A request the gate passed: 410 for a retired page, otherwise Markdown negotiation. */
function handlePublic(request: Request): Response {
  if (isRetiredPath(new URL(request.url).pathname)) return goneResponse(request.method);
  return negotiateMarkdown(request);
}

export default createVercelMiddleware({ gatedPaths: signedInPaths, env: process.env, handlePublic });

// Vercel reads this literal statically, so it lists every job's paths. The
// leak check (`npm run check:signed-in`) fails the build if it skips any URL
// form of a signed-in page or the image endpoint, matched case-sensitively or
// not; see packages/starlight-signed-in/README.md → Matcher.
export const config = {
  matcher: [
    // Markdown content negotiation: MARKDOWN_PAGES and MARKDOWN_SECTIONS. These
    // also cover every signed-in page, which all live under /docs/.
    '/',
    '/demo',
    '/pricing',
    '/free-tools',
    '/free-tools/:path*',
    '/agent-score',
    '/agent-score/:path*',
    '/docs/:path*',
    '/blog/:path*',
    '/changelog/:path*',
    '/customers/:path*',
    // Retired short links outside the sections above (src/lib/retired-routes.ts).
    // `(.*)` covers the trailing slash, `index.html`, `.html`, and `.md` forms.
    // Retired pages under /docs/ are covered by '/docs/:path*'.
    '/referrals(.*)',
    '/referral-program(.*)',
    // The gate: any path other than plain lowercase segments or a plain file
    // path under an asset directory that holds no pages. Percent-encoding,
    // capitals, `//`, `\`, `;`, and dot segments run the gate, because
    // decoding or normalization could turn them into a signed-in page's path.
    '/((?!(?:(?:_astro|assets|fonts|mermaid|og|site|videos|~partytown)(?:/[\\w-][\\w.-]*)+|(?:[a-z0-9_~-][a-z0-9._~-]*(?:/[a-z0-9_~-][a-z0-9._~-]*)*)?/?)$).*)',
    // Astro's image endpoint, which fetches its `href` with the caller's cookies.
    '/_image',
  ],
  runtime: 'nodejs',
};
