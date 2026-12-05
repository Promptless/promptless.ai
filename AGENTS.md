# Promptless Website (promptless.ai)

Astro + Starlight site. Deployed to Vercel. Migrated onto the Promptless
[Starport template](https://github.com/Promptless/starport-template); the
`.starport-template.json` marker at the repo root records which template version
this site is on. Never delete it — Promptless reads it to run managed migrations.
See [`CUSTOMIZE.md`](CUSTOMIZE.md) for where to change what, and [`adrs/`](adrs/)
for architecture decisions (MADR format).

## Documentation Map

Maintain a map of every file in `docs/` here. When you add, remove, or rename
a file in `docs/`, update this map.

```
docs/
+-- README.md           # Meta-docs: how to maintain the docs/ folder
+-- analytics.md        # PostHog setup, event catalog, tracking gaps and recommendations
+-- events.md           # Marketing event glossary: canonical reference for every PostHog event
+-- content_strategy/   # Audience/persona/CUJ/IA strategy (see "Docs & Audience Strategy" below)
+-- starport-migration/ # Plan + ADRs for the completed migration onto the Starport Starlight template
```

## Project Structure

```
src/
+-- pages/              # Astro page routes (index, demo, pricing, jobs, blog/, changelog/, free-tools/, agent-score/)
|   +-- agent-score/    # Agent Score landing (static) + on-demand [...site] report, .md twin, og.png
+-- components/
|   +-- site/           # Marketing page components (Hero, DemoBooking, PricingCards, VideoEmbed, etc.)
|   +-- agent-score/    # Agent Score landing sections, report sections, scan form, client scripts
|   +-- starlight/      # Starlight component overrides (Header, Footer, Sidebar, etc.)
|   +-- shared/         # Cross-cutting components (AnalyticsClickTracker, AnnouncementBanner, TopHeader)
|   +-- posthog.astro   # PostHog analytics init snippet
+-- content/
|   +-- docs/           # Starlight documentation content (MDX)
|   +-- blog/           # Blog posts (MDX)
|   +-- changelog/      # Changelog entries (MDX)
|   +-- website/        # Marketing page content (MDX)
|   +-- legal/          # Privacy policy, terms
+-- partials/           # MDX partials embedded in docs pages (@partials/*); integrations/ holds connection procedures (ADR adrs/0007)
|   +-- generated/mcp/  # Generated MCP tools reference partials; don't edit (scripts/mcp-reference/, ADR adrs/0010)
+-- data/mcp/           # catalog.json: exported MCP tool, skill, and resource definitions
+-- lib/                # Shared utilities (route manifest, content ordering)
|   +-- docs-sidebar.ts # The docs nav, listed explicitly by product and category (ADR adrs/0012)
|   +-- static-redirects.mjs # Short-link and dynamic redirects; redirects.json holds the rest
|   +-- retired-routes.ts # Retired docs URLs that answer 410 Gone (middleware.ts)
|   +-- agent-score/    # Agent Score API contract types, metadata, slug rules, report/OG builders, fixtures
+-- styles/             # Global CSS (custom.css, site.css); agent-score.css is imported by its components only
packages/
+-- starlight-mcp/      # Read-only MCP server plugin (/mcp route; ADR 0007), vendored from Starport
+-- starlight-signed-in/ # Signed-in pages: Clerk gate, build exclusions, leak check (ADR adrs/0011), vendored from Starport; don't edit
scripts/                # Build/migration scripts; agent-score-mock-api.ts is the local Agent Score API mock; mcp-reference/ generates the MCP tools reference
tests/smoke/            # Smoke tests
tests/unit/             # Unit tests (node --import tsx --test tests/unit/*.spec.ts)
adrs/                   # Architecture Decision Records (MADR format); see adrs/README.md
archive/                # Retired docs page sources (archive/docs/) and archive/LOG.md; not built
astro.config.mjs        # Astro config, Starlight setup; imports the sidebar and redirect modules
middleware.ts           # Vercel Routing Middleware: signed-in page gate, 410 for retired pages, then Markdown content negotiation
signed-in-paths.ts      # Generated list of signed-in routes; commit it when it changes
schemas/                # Local manni frontmatter schemas (access.schema.json)
vercel.json             # Vercel deploy config, generated redirects
CUSTOMIZE.md            # Starport "where to change what" map (branding, content, capabilities)
.starport-template.json # Starport template version marker (managed migrations) — do not delete
```

## Key Conventions

- **Analytics**: Use `data-track-action`, `data-track-funnel`, `data-track-location`,
  `data-track-campaign` attributes on clickable elements. See `docs/analytics.md`
  for the event catalog and naming conventions.
- **Content**: Marketing pages use content collections in `src/content/website/`.
  Promptless for Docs lives in `src/content/docs/docs/for-docs/`; Promptless for
  Agent Instructions starts at `src/content/docs/docs/governance.mdx`. Blog
  lives in `src/content/blog/`.
- **Signed-in pages**: `access: signed-in` in a docs page's frontmatter serves
  it only to visitors signed in to Promptless (Clerk; [ADR 0011](adrs/0011-signed-in-pages.md)).
  `middleware.ts` gates it on Vercel; the build leaves it out of the sidebar,
  prev/next, search, the sitemap, every `llms*.txt`, `.md` twins, OG cards,
  `route-manifest.json`, and the MCP index. After adding or removing the field, run `npm run dev`
  or `npm run build`: it regenerates `signed-in-paths.ts` and stops before
  writing any other generated file. Commit the list and run the command again.
  `middleware.ts`'s `config.matcher` covers gated pages under `/docs/`; a gated
  page anywhere else needs its own matcher entry, and the leak check fails the
  build until it has one. The repository is public, so a gated page's source is readable on GitHub. Never link to a gated page from
  a public one, or repeat eight consecutive words of it there; the leak check
  fails the build. A generator that publishes docs content must leave gated
  pages out: read the route manifest, filter collection entries with
  `isPublicEntry`, or classify paths with `createPathClassifier(signedInPaths)`
  (see `packages/starlight-signed-in/README.md`). `npm run dev` and
  `npm run preview` don't run the middleware, so gated pages are public there.
- **Docs URLs**: `/docs/<product>/<category>/<page>`, where `<product>` is
  `for-docs` or `governance` ([ADR 0012](adrs/0012-docs-urls-nav-and-retirement.md)).
  Strong search destinations (welcome, Keep screenshots current, How Promptless
  learns your docs) and the other pages the docs rebase keeps in place stay at
  their current URLs. A protected URL, one the product or its agents link to, keeps
  its URL or moves with a one-hop redirect, and the product link goes to the
  product team.
- **Redirects**: `src/lib/generated/redirects.json` (hand-maintained; the
  manifest script never writes it) merged with the short links and dynamic
  patterns in `src/lib/static-redirects.mjs`. A moved docs page gets three
  permanent redirects in `redirects.json`, in the same PR as the move: its
  HTML URL, its `.md` twin (`<old>.md` → `<new>.md`), and its social card
  (`/og<old>.png` → `/og<new>.png`). Every redirect is one hop: when a page
  merges or moves again, re-point every redirect that ended at it. No docs
  redirect points to `/`, and every `/docs` destination is a live page.
  `tests/unit/redirects.spec.ts` checks all of this in `npm run check`.
  Every source also matches with a trailing slash
  (`scripts/normalize-vercel-redirects.ts`), so add only the no-slash form.
- **Retiring a page**: if another page answers the same need, redirect there.
  If none does, add the path to `src/lib/retired-routes.ts`; `middleware.ts`
  answers every URL form of it, including `.md`, with 410 Gone on Vercel. A
  path outside `/docs/` also needs a `config.matcher` entry in `middleware.ts`.
  Fix every link to the page at its source first. Then `git mv` its source to
  `archive/docs/<old path>.mdx`, add an `archived` block (date, reason,
  redirect target) at the top of its frontmatter, remove its
  `docs.metadata.yaml` entry and its nav entry, and add a row to
  `archive/LOG.md`. Nothing under `archive/` is built or indexed.
  `tests/unit/retired-routes.spec.ts` checks the 410s and the log.
- **Sidebar**: The docs nav is listed explicitly in `src/lib/docs-sidebar.ts`
  ([ADR 0012](adrs/0012-docs-urls-nav-and-retirement.md), which supersedes the
  folder-autogenerated nav of Starport ADR 0003). `astro.config.mjs` passes it
  to `starlight-sidebar-topics`. Each product topic lists its categories, and
  each category is one block of `{ slug }` entries in nav order. To add a page
  to the nav, add its slug to its category's block; to change a category,
  replace its block; to add a category, add a block and put it in its topic's
  list. An entry with only a `slug` takes its nav text from the page's
  `sidebar.label`, or its `title` when that's unset; set `label` in the module
  only to show different nav text. Frontmatter `sidebar.order` no longer orders
  the nav. `sidebar.hidden: true` keeps a page out of the nav and out of every
  retrieval index (see Hidden pages); a hidden page under `/docs/for-docs/`
  must also be listed in `docsSidebarTopicsOptions.topics.for_docs`, or the
  build fails with "Failed to find the topic". Visible pages left out of the
  nav on purpose are listed in `OFF_NAV_PAGES` with a reason: today, the
  integration pages ([ADR 0007](adrs/0007-embed-integration-procedures-as-partials.md)),
  until the rebase's Connect stage adds them. Signed-in pages are listed like
  public ones; the signed-in plugin removes them for signed-out readers.
  `tests/unit/docs-sidebar.spec.ts` fails when a visible docs page is missing
  or listed twice, or a nav entry isn't a page. The generated API reference is
  one group, `openAPISidebarGroups`, which `starlight-openapi` fills at render
  time: register `starlightOpenAPI` before `starlightSignedIn` in
  `astro.config.mjs`, or the signed-in sidebar filter drops the empty group.
  [ADR 0002](adrs/0002-split-documentation-by-product.md) keeps the two product
  topics separate: Promptless for Docs owns `/docs/for-docs/*` (including its
  OpenAPI pages), and Promptless for Agent Instructions owns `/docs/governance`.
  Shared product metadata lives in `src/lib/docs-products.ts`; the custom
  Sidebar switcher uses the plugin's current-topic route data.
  `scripts/generate-manifest.ts` runs via `generate:manifest` / `prebuild` and
  produces only `route-manifest.json` (used by the `.md` endpoints).
- **Hidden pages**: `sidebar.hidden: true` serves a page at its URL but keeps
  it out of the nav and every retrieval index: search, the sitemap, `.md`
  twins, `llms.txt`, `docs/llms.txt`, `llms-full.txt`, `llms-small.txt`, and
  the docs MCP server. It reuses the signed-in exclusion points (ADR 0012):
  `astro.config.mjs` passes hidden paths to the MCP server's `isSignedInPath`
  and the sitemap filter, and `src/lib/starlight-llms-corpora.ts` chains
  `src/lib/indexed-content.ts` behind the signed-in plugin's public-only
  `astro:content`. Both lists come from frontmatter, so there's no list to
  maintain. Use `access: signed-in` instead when signed-in readers need the
  page and signed-out readers mustn't see it.

## Commands

```bash
npm install              # install dependencies
npm run dev              # dev server at localhost:4321
npm run dev:agent-score-mock # local Agent Score API mock on 127.0.0.1:5000 (see README)
npm run build            # production build (Vercel adapter; also renders /agent-score/<site> on demand), then the signed-in leak check
npm run check            # typecheck + unit and contract tests + build
npm run check:signed-in  # signed-in leak check over the last build (runs after every build)
npm run test:signed-in   # starlight-signed-in package tests
npm run test:mcp         # MCP server contract + index tests (packages/starlight-mcp)
npm run test:smoke       # smoke tests (serves .vercel/output/static or dist from the last build)
npm run build:diagrams   # compile src/diagrams/*.mmd → public/mermaid/*.svg
npm run lint:md          # remark-lint: Markdown/MDX structure (src/content/docs)
npm run lint:md:fix      # remark-lint auto-repair (full reflow via --output)
npm run lint:frontmatter # manni: frontmatter validation (needs Node >= 24)
npm run lint:structure   # manni: page structure by `type:` (advisory in CI)
npm run lint:a11y        # manni: axe-core accessibility crawl (needs `npm run build && npm run preview` running)
npx manni meta derive    # stamp created / owner after adding or moving a docs page
npx manni check          # run every manni check set up here (or pass pages); never restamps
```

## Docs linting gates (Starport v1.1.0)

Three linters gate `src/content/docs` prose/structure/metadata, each in its own
CI workflow; keep their scopes aligned (all target `src/content/docs`):

- **Vale** (`.vale.ini`, `vale/Promptless/`, `vale.yml`) — prose style. The
  rules live in `vale/Promptless/`, a Vale package this repo publishes: the
  `vale-package.yml` workflow zips it onto the `vale` GitHub release on every
  push to `main` that touches it, and other Promptless repos sync it from
  there. The site consumes the same package (`Packages = ./vale/Promptless`),
  so run `vale sync` once locally, then `vale <file>`; `.vale/styles/` is the
  synced output and is gitignored. Styles: `Promptless` (the organization's
  house rules: terminology, sentence-case headings, present tense, set
  counts, semicolons) plus `Voices`, `Direct`, and `Moose` vendored from
  hawkeyexl/moose-vale (see `vale/Promptless/NOTICE`). `Promptless` is the
  one home for house rules; add new ones there, not in a second style. The
  root `.vale.ini` turns off three rules for this site:
  `Voices.BinaryContrast` (`Promptless.NegationContrast` replaces it),
  `Promptless.PassiveVoice` (too noisy on the docs), and
  `Promptless.BlogReadingGrade` (blog-only; Vale doesn't lint the blog).
  `Promptless.Semicolons`, `Promptless.CurrentState`, and
  `Promptless.OrderedListPeriod` run at warning. Any error fails CI.
- **remark-lint** (`.remarkrc.mjs`, `remark-lint.yml`) — Markdown/MDX
  *structure* (heading increments, list/blank-line consistency, undefined
  references, trailing whitespace). CI runs the repair (`--output` full
  reflow) but doesn't push it: the job fails, and on same-repo PRs a
  `github-actions[bot]` comment shows the diff (edited on each run, deleted
  once clean). Apply that diff, or run `npm run lint:md:fix` locally, and
  commit the result.
  Files using MDX syntax (`import`/`export`/JSX) must be `.mdx`, never `.md` —
  a CI guard enforces this. See Starport ADR 0005.
- **manni** (`manni.config.yaml`, `docs.metadata.yaml`, `manni.yml`) —
  frontmatter *content* against manni's built-in Starlight schema
  (`astro:starlight:0.41`), the open and strict versions of six manni
  vocabularies (core, stewardship, audience, lifecycle, structure,
  ai-context), and The Good Docs Project page types (`tgdp:templates:1.1`).
  **Every docs page requires `title`, `description`, and `type`.** Use a
  [Good Docs Project template slug](https://www.thegooddocsproject.dev/template)
  for `type`, such as `concept`, `how-to`, `reference`, `quickstart`, or
  `troubleshooting`; CI doesn't reject other values, so check the spelling.
  Every page also needs an `id`: the slug without `docs/`, with `/` replaced
  by `-`; keep it when a page moves. No schema requires `id`, but CI fails
  without it: `owner` and `created` are stamped into `docs.metadata.yaml`
  under the page's `id`, so a page with no `id` fails `derived:stale`, and an
  entry whose page lost its `id` fails as an orphan. Reader-facing fields (`keywords`, `audiences`, `intent`,
  `lifecycle`, `applies-to`, `concepts`, `prerequisites`, `next-steps`,
  `related-pages`, `risks`, `sample-questions`) live in
  frontmatter. Maintainer fields (`owner`, `created`, `personas`, `journeys`,
  `visibility`, `source-of-truth`, `meta-provenance`) live in
  `docs.metadata.yaml`, keyed by `id`; never put them in a page.
  `created` and `owner` are stamped from git and CODEOWNERS: after you commit
  a new or moved page, run `npx manni meta derive` and commit the result, or
  CI fails with `derived:stale`. Pages have no `last-updated` field; git
  records when a page changed (see
  [ADR 0009](adrs/0009-drop-last-updated-frontmatter.md)). Then run
  `npx manni check` to verify (pass page paths to check only those): it runs
  every manni check this repo has set up, including the `meta validate` CI
  runs, and reports a stale stamp, but it doesn't restamp, so `derive` is
  always the fix.
  `manni check` also runs the structure lint below, so read which check
  failed: only `meta validate` blocks CI.
  Runs on Node 24. See [ADR 0005, Adopt manni and its strict metadata vocabularies](adrs/0005-adopt-manni-vocabularies.md).
- **manni lint** (`lint:` in `manni.config.yaml`, `structure` job in
  `manni.yml`) — page *structure* against the template for the page's
  `type:`: the built-in Good Docs Project templates (`npx manni lint
  templates`), with `installation-guide` and `quickstart` routed to how-to
  and `glossary` and `contact-support` to reference. For example, a how-to
  needs an `Overview` H2 first and a `See also` H2 last, and every reference
  H2 after the first needs a table. Run `npx manni lint templates show
  tgdp:how-to:1.6` (or another template) to see each section a template asks
  for and what it's for. Each finding names the template section it breaks
  and repeats that purpose. Advisory: on a PR, CI annotates the pages
  you changed but doesn't fail. Fix the findings on pages you edit; run
  `npm run lint:structure -- <page>` locally, and add `--explain` to see
  which template a page routed to. See [ADR 0006](adrs/0006-adopt-manni-lint-structure.md).
- **manni a11y** (`a11y:` in `manni.config.yaml`,
  `.github/workflows/a11y-scheduled.yml`) — accessibility of the *rendered*
  site, not only `src/content/docs`. It doesn't run on pull requests. Every
  Monday, and on demand from the Actions tab, the workflow builds and serves
  `main`, crawls every page from `http://127.0.0.1:4321/`, and runs axe-core
  on each. When it finds a serious or critical violation, it sends the
  findings to the Promptless API (`POST /v1/triggers`) so Promptless opens a
  fix, and the run fails. A component, stylesheet, or page change can cause
  a finding. Common causes are text below 4.5:1 contrast and an `aria-label`
  that leaves out the control's visible text. Others are a skipped heading
  level and an ARIA role without its required children. To check a change
  before merge, run `npm run build`, then `npm run preview` in one terminal
  and `npm run lint:a11y` in another. Each finding names the page, the axe
  rule, and the element. `/meet` and
  `/docs/for-docs/start-here/how-promptless-works` are excluded because their
  findings are inside third-party embeds. See
  [ADR 0008](adrs/0008-adopt-manni-a11y.md).

## Diagrams

Mermaid diagram sources live in `src/diagrams/*.mmd`. The compiled SVGs in
`public/mermaid/` are committed to the repo and must be rebuilt locally when
a diagram changes — run `npm run build:diagrams` and commit the updated SVG.
This step is intentionally excluded from the production build because it
requires a local Chromium install via `@mermaid-js/mermaid-cli`.

Each `.mmd` file supports optional rendering directives in comments at the top:

```
%% mmdc-width: 750
%% mmdc-height: 600
```

## Docs & Audience Strategy

Audience, persona, journey (CUJ), and proposed Docs-tab IA definitions live in
`docs/content_strategy/` (internal; not built into the site). Read the relevant file on demand —
do not inline. Derived from customer/prospect call evidence.

- `docs/content_strategy/README.md` — index + how the IDs link (start here)
- `docs/content_strategy/audiences/` — 6 target segments (`aud-*`), incl. a cross-cutting brownfield segment
- `docs/content_strategy/personas/` — 1 minimal persona per audience (`persona-*`)
- `docs/content_strategy/journeys/` — 16 critical user journeys (`cuj-*`), steps → `/docs/for-docs/...`
- `docs/content_strategy/information_architecture/` — CUJ-driven Docs-tab IA + gap analysis

When planning docs IA, page types, or content priorities, consult `proposed-ia.md` and
`ia-gap-analysis.md`, and make Promptless for Docs content changes under
`src/content/docs/docs/for-docs/`.
