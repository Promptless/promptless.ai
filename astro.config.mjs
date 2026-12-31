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
import rehypeFocusableTables from './src/lib/rehype-focusable-tables.ts';
import { docsSidebarTopics, docsSidebarTopicsOptions } from './src/lib/docs-sidebar.ts';
import { remarkDefinitionList, defListHastHandlers } from 'remark-definition-list';

import { STATIC_REDIRECTS } from './src/lib/static-redirects.mjs';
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

// Hidden docs pages (`sidebar.hidden: true`) are served at their URL but stay
// out of every retrieval index, through the same exclusion points as
// signed-in pages (ADR adrs/0012). Search, the sitemap, `.md` twins, and both
// llms.txt indexes already skip them. This adds the docs MCP index, and
// src/lib/starlight-llms-corpora.ts adds llms-full.txt and llms-small.txt.
// Both lists come from page frontmatter.
const classifyHiddenDocsPath = createPathClassifier([
  ...getHiddenDocsPaths(new URL('./src/content/docs/', import.meta.url)),
]);
/** Whether a path is a signed-in or hidden docs page, which no retrieval index lists. */
const isUnindexedPath = (path) => classifySignedInPath(path) !== 'public' || classifyHiddenDocsPath(path) !== 'public';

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

// Static redirects (src/lib/static-redirects.mjs) merged with the
// hand-maintained redirects.json. Each source also matches with one trailing
// slash (scripts/normalize-vercel-redirects.ts), so list only the no-slash form.
const redirects = {
  ...STATIC_REDIRECTS,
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
  // Tables get tabindex="0" so keyboard users can scroll wide ones. See
  // src/lib/rehype-focusable-tables.ts.
  // Definition lists (`Term` then `:   Definition`) render as <dl>. The
  // glossary partial that `manni term write` generates from terms/ is one
  // (ADR 0013).
  markdown: {
    remarkPlugins: [remarkDefinitionList],
    remarkRehype: { handlers: defListHastHandlers },
    rehypePlugins: [rehypeAppLinksNewTab, rehypeFocusableTables],
  },
  integrations: [
    react(),
    partytown({
      config: {
        forward: ['dataLayer.push', 'gtag'],
      },
    }),
    sitemap({
      filter: (page) => isSitemapPath(page) && !isUnindexedPath(new URL(page).pathname),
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
      customCss: ['./src/styles/custom.css', './src/styles/looks.css', './src/styles/site.css'],
      plugins: [
        // The generated API reference. Register it before starlightSignedIn():
        // both add `post` route middleware, which runs in plugin order.
        // starlight-openapi fills its API Reference placeholder group there,
        // and the signed-in filter drops sidebar groups that are empty when it
        // runs, so the other order loses the whole group.
        starlightOpenAPI([
          {
            base: 'docs/for-docs/automate/api',
            schema: './public/openapi/api-triggers.yaml',
            sidebar: { label: 'API Reference', collapsed: true },
          },
        ]),
        // Signed-in pages: keep signed-in-paths.ts in sync with frontmatter and
        // leave gated pages out of navigation, search, llms*.txt, and twins.
        starlightSignedIn(),
        starlightSearch({
          assistant: ASSISTANT_ENABLED,
          assistantTelemetry: './src/lib/assistant-telemetry.ts',
          starterLinks: {
            en: [
              { title: 'Quickstart', url: '/docs/for-docs/start-here/quickstart/', description: 'Connect your first integrations and start updating docs.' },
              { title: 'Set up Slack', url: '/docs/for-docs/connect/integrations/slack/', description: 'Connect Slack so conversations can become documentation updates.' },
              { title: 'Configuration reference', url: '/docs/for-docs/teach/configuration-reference/', description: 'Understand the settings in promptless.yaml.' },
              { title: 'Promptless Instruction Governance', url: '/docs/governance/', description: 'Keep the instructions your coding agents use up to date.' },
            ],
          },
          ranking: {
            fields: { title: 4, description: 3, heading: 2, body: 1 },
            contentTypes: { docs: 1.15, api: 1.15, blog: 1, marketing: 1 },
          },
          apiPaths: ['/docs/for-docs/automate/api'],
          docsPaths: ['/docs'],
          exclude: [...hiddenSitemapPaths, ...signedInPaths, '/docs/internal/*'],
        }),
        // /llms-full.txt and /llms-small.txt are generated from the Starlight docs
        // tree at build time by `starlight-llms-txt` (Starport Phase 6, ADR 0004
        // §4), so the site stays fully static. The /llms.txt entrypoint is the
        // curated project route in src/pages/llms.txt.ts; the wrapper drops the
        // plugin's own fixed-format /llms.txt route so the two don't collide. The
        // per-page `.md` endpoints ([...slug].md.ts, index.md.ts, pricing.md.ts,
        // free-tools.md.ts) are unrelated to the /llms*.txt routes.
        starlightLlmsCorpora({
          projectName: 'Promptless',
          // Drop each heading's anchor link from llms-full.txt and
          // llms-small.txt. Its screen-reader text ("Section titled …")
          // repeated on every heading is noise to an agent (ADR 0013).
          customSelectors: { all: ['.sl-anchor-link'] },
        }),
        // The docs nav: two product topics, each listing its pages explicitly
        // by category (ADR adrs/0012). Edit src/lib/docs-sidebar.ts to change
        // it. The Sidebar override renders a compact product switcher from the
        // plugin's route data above each topic's own sidebar.
        starlightSidebarTopics(docsSidebarTopics(openAPISidebarGroups), docsSidebarTopicsOptions),
        // Read-only MCP server at /mcp (see packages/starlight-mcp): `search` +
        // `get_page` tools and an llms.txt resource over Streamable HTTP. Omitted
        // when MCP_ENABLED=false so the build needs no SSR adapter.
        ...(MCP_ENABLED ? [starlightMcp({
          serverName: 'Promptless Documentation',
          // Anonymous callers never get a signed-in or hidden page.
          isSignedInPath: isUnindexedPath,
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
        processedDirs: ['./src/content/blog', './src/content/changelog', './src/content/customers', './src/content/website'],
      },
      editLink: {
        baseUrl: 'https://github.com/Promptless/promptless.ai/tree/main',
      },
      head: [
        {
          tag: 'link',
          attrs: {
            rel: 'preload',
            href: '/fonts/inter-latin.woff2',
            as: 'font',
            type: 'font/woff2',
            crossorigin: '',
          },
        },
        // og:image / twitter:image are injected per page by the Head override
        // (src/components/starlight/Head.astro) so each page gets its own
        // pre-generated social card, with public/assets/docs-factory-dusk.jpg as the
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
