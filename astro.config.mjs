import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightOpenAPI, { openAPISidebarGroups } from 'starlight-openapi';
import starlightSidebarTopics from 'starlight-sidebar-topics';
import starlightLlmsCorpora from './src/lib/starlight-llms-corpora.ts';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import partytown from '@astrojs/partytown';
import vercel from '@astrojs/vercel';
import starlightMcp from './packages/starlight-mcp/src/index.ts';
import { inlineMdxPartials } from './src/lib/mdx-partials.ts';
import starlightSearch, { searchIncludeFiles } from './packages/starlight-search/src/index.ts';
import starlightSignedIn, { createPathClassifier } from './packages/starlight-signed-in/src/index.ts';
import { signedInPaths } from './signed-in-paths.ts';
import rehypeAppLinksNewTab from './src/lib/rehype-app-links-new-tab.ts';
import { DOCS_PRODUCTS } from './src/lib/docs-products.ts';

import redirectsManifest from './src/lib/generated/redirects.json' with { type: 'json' };
import routeManifest from './src/lib/generated/route-manifest.json' with { type: 'json' };
import {
  createSitemapPathFilter,
  getHiddenDocsPaths,
  getHiddenRouteManifestPaths,
  getHiddenWebsitePaths,
} from './src/lib/sitemap-filter.mjs';

const redirectEntries = (redirectsManifest.redirects || []).map((rule) => [rule.source, rule.destination]);
const hiddenSitemapPaths = new Set([
  ...getHiddenRouteManifestPaths(routeManifest),
  ...getHiddenDocsPaths(new URL('./src/content/docs/', import.meta.url)),
  ...getHiddenWebsitePaths(new URL('./src/content/website/', import.meta.url)),
]);
const isSitemapPath = createSitemapPathFilter(hiddenSitemapPaths);

// ---------------------------------------------------------------------------
// Signed-in pages (packages/starlight-signed-in, ADR 0011). `access: signed-in`
// in frontmatter restricts a docs page to visitors signed in to Promptless:
// middleware.ts gates it at the edge, the build leaves it out of navigation,
// search, the sitemap, llms*.txt, Markdown twins, and OG cards, and the MCP
// index hides it from anonymous callers. signed-in-paths.ts is the generated
// list all of them use.
// ---------------------------------------------------------------------------
const classifySignedInPath = createPathClassifier(signedInPaths);

// ---------------------------------------------------------------------------
// MCP server (packages/starlight-mcp, ported from the Starport template). The
// /mcp route is rendered on demand, so enabling it requires the @astrojs/vercel
// SSR adapter — the rest of the site stays static (output: 'static' +
// prerender: false on the on-demand routes only). MCP_ENABLED=false drops the
// /mcp route. It no longer produces an adapter-less build: the Agent Score
// report pages (src/pages/agent-score/[...site]*) also render on demand, so the
// adapter is always on.
// ---------------------------------------------------------------------------
const MCP_ENABLED = process.env.MCP_ENABLED !== 'false';
const ASSISTANT_ENABLED = Boolean(process.env.ANTHROPIC_API_KEY);

// The Agent Score pages (src/pages/agent-score/[...site]*) render on demand
// too. Their OG image route reads the Inter fonts
// and logo from disk at request time (src/lib/agent-score/og.ts), so ship
// them inside the serverless function.
const agentScoreIncludeFiles = [
  'scripts/marketing-image/fonts/Inter-Regular.ttf',
  'scripts/marketing-image/fonts/Inter-SemiBold.ttf',
  'scripts/marketing-image/fonts/Inter-Bold.ttf',
  'public/assets/logo_darkbg.svg',
];

// Each redirect source here and in redirects.json also matches with one
// trailing slash, because scripts/normalize-vercel-redirects.ts relaxes the
// Vercel adapter's exact-match regexes after build. List only the no-slash form.
const redirects = {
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
  '/referrals': '/docs/for-docs/referral-program',
  '/referral-program': '/docs/for-docs/referral-program',
  '/docs/referral-program': '/docs/for-docs/referral-program',
  '/blog/all': '/blog',
  '/changelog/all': '/changelog',
  ...Object.fromEntries(redirectEntries),
};

export default defineConfig({
  site: process.env.SITE_URL || 'https://promptless.ai',
  adapter: vercel({ includeFiles: [...searchIncludeFiles, ...agentScoreIncludeFiles] }),
  redirects,
  // The site is English-only with no locale prefix. Left to itself, Starlight
  // generates an Astro i18n config whose default locale path is `en`, and
  // Astro's i18n router then answers any on-demand page URL with an `en`
  // segment with an empty 404, e.g. /agent-score/docs.oracle.com/en/cloud.
  // Giving the one locale a path that can never be a literal URL segment (it
  // contains a space, which URLs always percent-encode) turns that check off.
  // Starlight derives its own locale (monolingual, `en`) from this config.
  i18n: {
    defaultLocale: 'en root',
    locales: [{ path: 'en root', codes: ['en'] }],
    routing: { prefixDefaultLocale: false, redirectToDefaultLocale: false },
  },
  // Links to the Promptless app (app.gopromptless.ai) open in a new tab so
  // readers don't lose their place in the docs. See src/lib/rehype-app-links-new-tab.ts.
  markdown: {
    rehypePlugins: [rehypeAppLinksNewTab],
  },
  integrations: [
    react(),
    partytown({
      config: {
        forward: ['dataLayer.push', 'gtag'],
      },
    }),
    sitemap({
      filter: (page) => isSitemapPath(page) && classifySignedInPath(new URL(page).pathname) === 'public',
    }),
    starlight({
      title: 'Promptless Documentation',
      description: 'Learn how Promptless keeps customer-facing documentation and agent instructions current.',
      logo: {
        src: './public/assets/logo.svg',
        dark: './public/assets/logo_darkbg.svg',
        alt: 'Promptless',
        replacesTitle: true,
      },
      favicon: '/favicon.ico',
      customCss: ['./src/styles/custom.css', './src/styles/site.css'],
      plugins: [
        // Signed-in pages: keep signed-in-paths.ts in sync with frontmatter and
        // leave gated pages out of navigation, search, llms*.txt, and twins.
        starlightSignedIn(),
        starlightSearch({
          assistant: ASSISTANT_ENABLED,
          starterLinks: {
            en: [
              { title: 'Quickstart', url: '/docs/for-docs/start-here/quickstart/', description: 'Connect your first integrations and start updating docs.' },
              { title: 'Set up Slack', url: '/docs/for-docs/reference/integrations/slack/', description: 'Connect Slack so conversations can become documentation updates.' },
              { title: 'Configuration reference', url: '/docs/for-docs/reference/configuration-reference/', description: 'Understand the settings in promptless.yaml.' },
              { title: 'Promptless for Agent Instructions', url: '/docs/governance/', description: 'Keep the instructions your coding agents use up to date.' },
            ],
          },
          ranking: {
            fields: { title: 4, description: 3, heading: 2, body: 1 },
            contentTypes: { docs: 1.15, api: 1.15, blog: 1, marketing: 1 },
          },
          apiPaths: ['/docs/for-docs/api'],
          docsPaths: ['/docs'],
          exclude: [...hiddenSitemapPaths, ...signedInPaths, '/docs/internal/*', '/docs/marketing-images/*'],
        }),
        starlightOpenAPI([
          {
            base: 'docs/for-docs/api',
            schema: './public/openapi/api-triggers.yaml',
            sidebar: { label: 'API Reference', collapsed: true },
          },
        ]),
        // /llms-full.txt and /llms-small.txt are generated from the Starlight docs
        // tree at build time by `starlight-llms-txt` (Starport Phase 6, ADR 0004
        // §4), so the site stays fully static. The /llms.txt entrypoint is the
        // curated project route in src/pages/llms.txt.ts; the wrapper drops the
        // plugin's own fixed-format /llms.txt route so the two don't collide. The
        // per-page `.md` endpoints ([...slug].md.ts, index.md.ts, pricing.md.ts,
        // free-tools.md.ts) are unrelated to the /llms*.txt routes.
        starlightLlmsCorpora({
          projectName: 'Promptless',
        }),
        // Product-specific, folder-autogenerated docs nav (ADR 0002). The two
        // product topics wrap Starlight's native `autogenerate`, with each
        // group's `label` set explicitly to reproduce the exact current nav
        // labels/order (autogenerate would otherwise use the raw folder segment,
        // e.g. "context-sources"). Section index pages that sit beside a
        // like-named directory (Triggers, Context sources, Integrations) are
        // listed explicitly so they stay the first item in their group, matching
        // the previous Promptless for Docs output. A group's first page is
        // labeled "Overview" in the nav rather than repeating the group label;
        // the page keeps its own title (for example, Connect > Triggers > Overview
        // opens the page titled "Triggers"). The Sidebar override renders a
        // compact product switcher from the plugin's route data above each topic's
        // own sidebar. Promptless for Agent Instructions starts with one overview.
        starlightSidebarTopics(
          [
            {
              id: DOCS_PRODUCTS[0].id,
              label: DOCS_PRODUCTS[0].label,
              link: DOCS_PRODUCTS[0].href,
              items: [
                { label: 'Start Here', collapsed: true, items: [{ autogenerate: { directory: 'docs/for-docs/start-here', collapsed: true } }] },
                {
                  label: 'Connect',
                  collapsed: true,
                  items: [
                    {
                      label: 'Triggers',
                      collapsed: true,
                      items: [
                        { label: 'Overview', slug: 'docs/for-docs/connect/triggers' },
                        { autogenerate: { directory: 'docs/for-docs/connect/triggers', collapsed: true } },
                      ],
                    },
                    {
                      label: 'Context sources',
                      collapsed: true,
                      items: [
                        { label: 'Overview', slug: 'docs/for-docs/connect/context-sources' },
                        { autogenerate: { directory: 'docs/for-docs/connect/context-sources', collapsed: true } },
                      ],
                    },
                    { label: 'Doc locations', collapsed: true, items: [{ autogenerate: { directory: 'docs/for-docs/connect/doc-locations', collapsed: true } }] },
                    { label: 'Source control', slug: 'docs/for-docs/connect/source-control' },
                    { label: 'Connection health', slug: 'docs/for-docs/connect/connection-health' },
                  ],
                },
                { label: 'Tune', collapsed: true, items: [{ autogenerate: { directory: 'docs/for-docs/tune', collapsed: true } }] },
                { label: 'Work the queue', collapsed: true, items: [{ autogenerate: { directory: 'docs/for-docs/work-the-queue', collapsed: true } }] },
                {
                  label: 'Get the most out of it',
                  collapsed: true,
                  // Enumerated (not a blanket autogenerate) because this group
                  // contains a subdirectory — teach-promptless-a-custom-task/.
                  // Starlight's autogenerate labels a nested directory with its
                  // raw folder segment (no index-page frontmatter override
                  // exists for subgroup labels), so a blanket autogenerate here
                  // rendered the group label as "teach-promptless-a-custom-task".
                  // Same explicit-subgroup pattern as Connect and Reference above.
                  items: [
                    { label: 'Keep screenshots current', slug: 'docs/for-docs/get-the-most-out/screenshots' },
                    { label: 'Screenshots with your agent', slug: 'docs/for-docs/get-the-most-out/screenshots-with-your-agent' },
                    { label: 'Pay down docs debt', slug: 'docs/for-docs/get-the-most-out/pay-down-docs-debt' },
                    { label: 'Doc gaps from docs analytics', slug: 'docs/for-docs/get-the-most-out/docs-platform-analytics' },
                    { label: 'Pylon doc gaps', slug: 'docs/for-docs/get-the-most-out/pylon-support-issues' },
                    { label: 'Localized docs', slug: 'docs/for-docs/get-the-most-out/localization' },
                    { label: 'Changelogs & release notes', slug: 'docs/for-docs/get-the-most-out/release-notes' },
                    { label: 'Passive channel listening', slug: 'docs/for-docs/get-the-most-out/passive-channel-listening' },
                    { label: 'Build an agent knowledge base', slug: 'docs/for-docs/get-the-most-out/agent-knowledge-base' },
                    {
                      label: 'Teach a custom task',
                      collapsed: true,
                      items: [
                        { label: 'Overview', slug: 'docs/for-docs/get-the-most-out/teach-promptless-a-custom-task' },
                        { autogenerate: { directory: 'docs/for-docs/get-the-most-out/teach-promptless-a-custom-task', collapsed: true } },
                      ],
                    },
                    { label: 'Shape how Promptless communicates', slug: 'docs/for-docs/get-the-most-out/communication' },
                    { label: 'Ask to update config', slug: 'docs/for-docs/get-the-most-out/ask-promptless-to-update-config' },
                    { label: 'Zapier recipes', slug: 'docs/for-docs/get-the-most-out/zapier-recipes' },
                  ],
                },
                { label: 'Scale', collapsed: true, items: [{ autogenerate: { directory: 'docs/for-docs/scale', collapsed: true } }] },
                { label: 'Audit', collapsed: true, items: [{ autogenerate: { directory: 'docs/for-docs/audit', collapsed: true } }] },
                { label: 'Migrate', collapsed: true, items: [{ autogenerate: { directory: 'docs/for-docs/migrate', collapsed: true } }] },
                {
                  label: 'Security',
                  collapsed: true,
                  // Listed by hand so the self-hosting overview and its pages
                  // render as one "Self-hosting" subgroup, not a raw folder name.
                  items: [
                    { label: 'Access & permissions', slug: 'docs/for-docs/security/access-and-permissions' },
                    { slug: 'docs/for-docs/security/single-sign-on' },
                    { slug: 'docs/for-docs/security/compliance-and-certifications' },
                    { slug: 'docs/for-docs/security/data-handling-and-classification' },
                    { label: 'How Promptless uses AI', slug: 'docs/for-docs/security/how-promptless-uses-ai' },
                    { label: 'Secrets and sensitive data', slug: 'docs/for-docs/security/secrets-and-sensitive-data' },
                    { slug: 'docs/for-docs/security/network-architecture' },
                    {
                      label: 'Self-hosting',
                      collapsed: true,
                      items: [
                        { label: 'Overview', slug: 'docs/for-docs/security/self-hosting' },
                        { autogenerate: { directory: 'docs/for-docs/security/self-hosting', collapsed: true } },
                      ],
                    },
                    { slug: 'docs/for-docs/security/subprocessors' },
                    { slug: 'docs/for-docs/security/privacy-policy' },
                  ],
                },
                { label: 'Measure impact', collapsed: true, items: [{ autogenerate: { directory: 'docs/for-docs/measure', collapsed: true } }] },
                {
                  label: 'Reference',
                  collapsed: true,
                  items: [
                    // The integration pages (docs/for-docs/reference/integrations/**)
                    // are intentionally left out of the nav. Their connection
                    // procedures live in src/partials/integrations/ and are embedded
                    // in the trigger, context-source, and doc-location pages that
                    // need them. The pages stay published, searchable, and linkable.
                    { label: 'Configuration reference', slug: 'docs/for-docs/reference/configuration-reference' },
                    { label: 'Self-hosting configuration', slug: 'docs/for-docs/reference/self-hosting-configuration' },
                    { label: 'Frequently asked questions', slug: 'docs/for-docs/reference/faq' },
                    { label: 'Account management', slug: 'docs/for-docs/reference/account-management' },
                    { label: 'MCP server', slug: 'docs/for-docs/reference/mcp-server' },
                    { label: 'MCP tools', slug: 'docs/for-docs/reference/mcp-tools' },
                    { label: 'Getting support', slug: 'docs/for-docs/reference/getting-help' },
                  ],
                },
                ...openAPISidebarGroups,
                // Starport: the managed docs-as-code platform. Sits after the
                // API Reference group (which ...openAPISidebarGroups spreads in).
                // Blanket autogenerate over the flat starport/ directory, ordered
                // by each page's sidebar.order (index.mdx first). Label set
                // explicitly so the group renders as "Starport", not the raw
                // folder segment.
                // Group-level `badge` renders next to the "Starport" category
                // label (distinct from per-page sidebar.badge). Matches the
                // `New` badge on the Agent Instructions topic (docs-products.ts).
                { label: 'Starport', collapsed: true, badge: { text: 'New', variant: 'note' }, items: [{ autogenerate: { directory: 'docs/for-docs/starport', collapsed: true } }] },
              ],
            },
            {
              id: DOCS_PRODUCTS[1].id,
              label: DOCS_PRODUCTS[1].label,
              link: DOCS_PRODUCTS[1].href,
              ...(DOCS_PRODUCTS[1].badge
                ? { badge: { text: DOCS_PRODUCTS[1].badge, variant: 'note' } }
                : {}),
              items: [
                {
                  label: 'Understand PIG',
                  collapsed: true,
                  items: [
                    { label: 'Overview', slug: 'docs/governance' },
                    { autogenerate: { directory: 'docs/governance/start-here', collapsed: true } },
                  ],
                },
                {
                  label: 'Set up an instruction hub',
                  collapsed: true,
                  items: [
                    { autogenerate: { directory: 'docs/governance/get-started', collapsed: true } },
                    // Agent-facing companion to the setup guides, listed after them so it stays secondary.
                    { label: 'Set up with a coding agent', slug: 'docs/governance/agent-setup-guide' },
                  ],
                },
                {
                  label: 'Deploy trace analysis',
                  collapsed: true,
                  // Group deployment tasks separately from infrastructure and operations.
                  items: [
                    { label: 'Overview', slug: 'docs/governance/deploy-the-worker/plan-your-deployment' },
                    {
                      label: 'Install',
                      collapsed: true,
                      items: [
                        { label: 'Kubernetes with Helm', slug: 'docs/governance/deploy-the-worker/deploy-the-analyzer-worker' },
                        { label: 'AWS with Terraform', slug: 'docs/governance/deploy-the-worker/deploy-on-aws' },
                        { label: 'Azure with Terraform', slug: 'docs/governance/deploy-the-worker/deploy-on-azure' },
                        { label: 'Google Cloud with Terraform', slug: 'docs/governance/deploy-the-worker/deploy-on-gcp' },
                      ],
                    },
                    {
                      label: 'Infrastructure',
                      collapsed: true,
                      items: [
                        { label: 'Compute and sizing', slug: 'docs/governance/deploy-the-worker/compute-and-sizing' },
                        { label: 'PostgreSQL', slug: 'docs/governance/deploy-the-worker/postgresql' },
                        { label: 'Object storage', slug: 'docs/governance/deploy-the-worker/object-storage' },
                        { label: 'Networking and identity', slug: 'docs/governance/deploy-the-worker/networking-and-identity' },
                        { label: 'Model providers', slug: 'docs/governance/deploy-the-worker/model-providers' },
                      ],
                    },
                    {
                      label: 'Operate',
                      collapsed: true,
                      items: [
                        { label: 'Verify your deployment', slug: 'docs/governance/deploy-the-worker/verify-your-deployment' },
                        { label: 'Updates and recovery', slug: 'docs/governance/deploy-the-worker/manage-updates-and-recovery' },
                        { label: 'Observability', slug: 'docs/governance/deploy-the-worker/observability' },
                        { label: 'GitOps ownership', slug: 'docs/governance/deploy-the-worker/gitops-ownership' },
                      ],
                    },
                    {
                      label: 'Reference',
                      collapsed: true,
                      items: [
                        { label: 'Deployment configuration', slug: 'docs/governance/deploy-the-worker/configuration-reference' },
                        { label: 'Manual Helm installation', slug: 'docs/governance/deploy-the-worker/manual-helm' },
                        { label: 'Manual Helm reference', slug: 'docs/governance/deploy-the-worker/manual-helm-reference' },
                      ],
                    },
                  ],
                },
                { label: 'Operate PIG', collapsed: true, items: [{ autogenerate: { directory: 'docs/governance/findings-and-remediation', collapsed: true } }] },
                { label: 'Reference', collapsed: true, items: [{ autogenerate: { directory: 'docs/governance/reference', collapsed: true } }] },
              ],
            },
          ],
          {
            // Generated OpenAPI pages belong to Promptless for Docs even though
            // autogenerate cannot discover them.
            // The referral program page stays out of the nav (sidebar.hidden)
            // but renders with the Promptless for Docs sidebar.
            topics: {
              for_docs: [
                '/docs/for-docs/referral-program',
                // Signed-in pages stay out of the nav. The Security group lists its pages by hand.
                '/docs/for-docs/security/signed-in-access-test',
                // Model provider keys stay out of the nav while only staff features use them.
                '/docs/for-docs/audit/model-provider-keys',
                '/docs/for-docs/api',
                '/docs/for-docs/api/**/*',
                // Out of the nav (ADR adrs/0007) but still in the Promptless for Docs topic.
                '/docs/for-docs/reference/integrations',
                '/docs/for-docs/reference/integrations/**/*',
              ],
            },
            // The non-docs surface (marketing homepage, pricing, blog, changelog,
            // etc.) has no home in a docs topic and is carried as-is (ADR 0002).
            // Exclude those Starlight-rendered pages so they keep their current,
            // sidebar-less rendering. Redirect stubs are static HTML and never
            // hit this middleware.
            exclude: [
              '/',
              '/pricing',
              '/meet',
              '/jobs',
              '/privacy',
              '/terms',
              '/demo',
              '/free-tools',
              '/free-tools/**/*',
              '/agent-score',
              '/agent-score/**/*',
              '/docs/internal/**/*',
              '/docs/marketing-images',
              '/docs/media-kit',
              '/use-cases',
              '/use-cases/**/*',
              '/blog',
              '/blog/**/*',
              '/changelog',
              '/changelog/**/*',
            ],
          },
        ),
        // Read-only MCP server at /mcp (see packages/starlight-mcp): `search` +
        // `get_page` tools and an llms.txt resource over Streamable HTTP. Omitted
        // when MCP_ENABLED=false so the build needs no SSR adapter.
        ...(MCP_ENABLED ? [starlightMcp({
          serverName: 'Promptless Documentation',
          isSignedInPath: (path) => classifySignedInPath(path) !== 'public',
          // Inline embedded src/partials/ procedures so get_page returns them.
          transformContent: (content, file) =>
            inlineMdxPartials(content, { fromFile: file, root: fileURLToPath(new URL('.', import.meta.url)) }),
        })] : []),
      ],
      components: {
        Sidebar: './src/components/starlight/Sidebar.astro',
        Header: './src/components/starlight/Header.astro',
        // Per-page social cards: injects each page's og:image/twitter:image,
        // pointing at its incrementally pre-generated card (/og/<slug>.png).
        // Replaces the global og:image/twitter:image that lived in head[].
        Head: './src/components/starlight/Head.astro',
        SiteTitle: './src/components/starlight/SiteTitle.astro',
        PageTitle: './src/components/starlight/PageTitle.astro',
        Footer: './src/components/starlight/Footer.astro',
        ThemeProvider: './src/components/starlight/ThemeProviderDarkOnly.astro',
        MobileMenuFooter: './src/components/starlight/MobileMenuFooter.astro',
      },
      // Drops the duplicate "Overview" from "On this page"; see src/starlightRouteData.ts.
      routeMiddleware: './src/starlightRouteData.ts',
      titleDelimiter: '|',
      markdown: {
        processedDirs: ['./src/content/blog', './src/content/changelog', './src/content/website'],
      },
      editLink: {
        baseUrl: 'https://github.com/Promptless/promptless.ai/tree/main',
      },
      head: [
        {
          tag: 'link',
          attrs: {
            rel: 'preload',
            href: '/fonts/InterVariable.woff2',
            as: 'font',
            type: 'font/woff2',
            crossorigin: '',
          },
        },
        // og:image / twitter:image are injected per page by the Head override
        // (src/components/starlight/Head.astro) so each page gets its own
        // pre-generated social card, with public/assets/social-card.png as the
        // fallback. They are intentionally no longer set globally here.
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://www.youtube-nocookie.com' },
        },
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://i.ytimg.com' },
        },
        {
          tag: 'script',
          attrs: { type: 'text/partytown', src: 'https://www.googletagmanager.com/gtag/js?id=G-NHEW11ZR9F' },
        },
        {
          tag: 'script',
          attrs: { type: 'text/partytown' },
          content: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-NHEW11ZR9F');`,
        },
        {
          tag: 'script',
          attrs: { type: 'text/partytown' },
          content: `!function(key){if(window.reb2b)return;window.reb2b={loaded:true};var s=document.createElement("script");s.async=true;s.src="https://b2bjsstore.s3.us-west-2.amazonaws.com/b/"+key+"/"+key+".js.gz";document.getElementsByTagName("script")[0].parentNode.insertBefore(s,document.getElementsByTagName("script")[0]);}("4N210HEGE36Z");`,
        },
      ],
    }),
  ],
  vite: {
    resolve: {
      alias: {
        '@components': '/src/components',
        '@lib': '/src/lib',
        '@partials': '/src/partials',
      },
    },
  },
});
