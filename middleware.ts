/**
 * Vercel Routing Middleware (file convention). It runs before Vercel's cache
 * and static files and does two things, in this order:
 *
 * 1. Gates `access: signed-in` docs pages (packages/starlight-signed-in): any
 *    URL form of a gated page goes to the gate alone, which serves it only to a
 *    signed-in Promptless user and otherwise redirects to sign-in or answers
 *    with the site's 404.
 * 2. Markdown content negotiation for public pages: a request that accepts
 *    `text/markdown` is rewritten to the page's `.md` twin.
 *
 * Relative imports use `.js` specifiers because Vercel compiles this file
 * without rewriting `.ts` specifiers.
 */
import { next, rewrite } from '@vercel/functions/middleware';
import { createPathClassifier } from './packages/starlight-signed-in/src/paths.js';
import { createVercelMiddleware } from './packages/starlight-signed-in/src/vercel.js';
import { signedInPaths } from './signed-in-paths.js';

const classifySignedInPath = createPathClassifier(signedInPaths);
const gate = createVercelMiddleware({ gatedPaths: signedInPaths, env: process.env });

/** Pages with a `.md` twin, beyond the sections below. Paths have no trailing slash. */
const MARKDOWN_PAGES = new Set(['/', '/demo', '/pricing', '/free-tools', '/agent-score', '/docs', '/blog', '/changelog']);

/** Sections whose pages each have a `.md` twin. */
const MARKDOWN_SECTIONS = ['/free-tools/', '/agent-score/', '/docs/', '/blog/', '/changelog/'];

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
 * Gate signed-in pages, then negotiate Markdown for public ones. A rewrite
 * target is classified too, so a public request is never rewritten to a
 * signed-in page.
 */
export default async function middleware(request: Request): Promise<Response> {
  if (classifySignedInPath(new URL(request.url).pathname) !== 'public') return gate(request);

  const twin = markdownTwin(request);
  if (twin === undefined || classifySignedInPath(twin.pathname) !== 'public') return next();
  return rewrite(twin);
}

// Vercel reads this literal statically. The middleware runs on every path
// except one without a `%` that ends in a static-asset extension. The gate
// classifies each skipped path as public: it strips only `.html`, `.md`, and
// `index` endings, and without a `%` no decoding can change the ending. The
// leak check (`npm run check:signed-in`) fails the build if the matcher skips
// any URL form of a gated page.
export const config = {
  matcher:
    '/((?![^%]*\\.(?:avif|css|gif|ico|ics|jpe?g|js|json|map|mjs|mp4|pdf|png|svg|ttf|txt|webm|webp|woff2?|xml|ya?ml)$).*)',
  runtime: 'nodejs',
};
