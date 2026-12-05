/**
 * Redirects kept in code rather than in src/lib/generated/redirects.json:
 * short links, campaign links, and dynamic patterns. astro.config.mjs merges
 * them with redirects.json. tests/unit/redirects.spec.ts checks both
 * (ADR adrs/0012): one hop, and every /docs destination a live page.
 *
 * Each source also matches with one trailing slash, because
 * scripts/normalize-vercel-redirects.ts relaxes the Vercel adapter's
 * exact-match regexes after build. List only the no-slash form.
 *
 * The referral short links (/referrals, /referral-program, and
 * /docs/referral-program) retired with the referral page on 2026-12-05 and
 * return 410 Gone (src/lib/retired-routes.ts).
 */
export const STATIC_REDIRECTS = {
  '/home': '/',
  '/docs': '/docs/for-docs/start-here/welcome',
  '/page': '/',
  '/lavacon/book': '/lavacon#book',
  '/campaign/lavacon-2026': '/lavacon',
  // The DoGBench field guide's QR codes encode these short links, so the codes stay small enough to scan in print.
  // The book prints each full destination beside its code.
  '/dogbench/code': 'https://github.com/Promptless/dogbench',
  '/dogbench/data': 'https://huggingface.co/datasets/promptless-research/dogbench-dev',
  '/dogbench/submit': 'https://github.com/Promptless/dogbench/blob/main/docs/leaderboard-submission.md',
  '/wtd': '/',
  '/wtd-portland-2026': '/',
  '/wtd-portland-2026.ics': '/',
  '/hn': '/',
  '/site': '/#demo',
  '/site/demo': '/#demo',
  '/video-demo': '/#demo',
  '/blog/customer-stories-vellum': '/blog/customer-stories/vellum',
  '/use-cases': '/',
  '/faq': '/docs/for-docs/reference/faq',
  // The dynamic source/destination pair is supported by Astro. The Vercel
  // adapter's generated regex is made trailing-slash-tolerant after build so
  // the previously published /api/.../ URLs remain one-hop redirects too.
  // See scripts/normalize-vercel-redirects.ts.
  '/api': '/docs/for-docs/api/',
  '/api/[...slug]': '/docs/for-docs/api/[...slug]',
  '/api-reference': '/docs/for-docs/api/',
  '/oss': '/docs/for-docs/start-here/open-source-quickstart',
  '/media-kit': '/docs/media-kit',
  '/brand': '/docs/media-kit',
  '/blog/all': '/blog',
  '/changelog/all': '/changelog',
};
