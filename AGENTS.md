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
+-- partials/           # MDX partials embedded in docs pages (@partials/*); integrations/ holds connection procedures (ADR adrs/0007); glossary/ is generated from terms/ (ADR 0013)
|   +-- generated/mcp/  # Generated MCP tools reference partials; don't edit (scripts/mcp-reference/, ADR adrs/0010)
+-- data/mcp/           # catalog.json: exported MCP tool, skill, and resource definitions
+-- data/cli/           # reference.json: each Promptless CLI command's exported help; rendered into automate/cli.mdx (scripts/cli-reference/, ADR adrs/0015)
+-- lib/                # Shared utilities (route manifest, content ordering)
|   +-- docs-sidebar.ts # The docs nav, listed explicitly by product and category (ADR adrs/0012)
|   +-- docs-sidebar-icons.ts # Icon for each top-level docs nav entry, keyed by nav label
|   +-- static-redirects.mjs # Short-link and dynamic redirects; redirects.json holds the rest
|   +-- retired-routes.ts # Retired docs URLs that redirect to the docs home page (middleware.ts)
|   +-- agent-score/    # Agent Score API contract types, metadata, slug rules, report/OG builders, fixtures
+-- styles/             # Global CSS (custom.css, site.css); agent-score.css is imported by its components only
packages/
+-- starlight-mcp/      # Read-only MCP server plugin (/mcp route; ADR 0007), vendored from Starport
+-- starlight-signed-in/ # Signed-in pages: Clerk gate, build exclusions, leak check (ADR adrs/0011), vendored from Starport; don't edit
scripts/                # Build/migration scripts; agent-score-mock-api.ts is the local Agent Score API mock; mcp-reference/ generates the MCP tools reference; cli-reference/ generates the CLI reference
tests/smoke/            # Smoke tests
tests/unit/             # Unit tests (node --import tsx --test tests/unit/*.spec.ts)
adrs/                   # Architecture Decision Records (MADR format); see adrs/README.md
archive/                # Retired docs page sources (archive/docs/) and archive/LOG.md; not built
astro.config.mjs        # Astro config, Starlight setup; imports the sidebar and redirect modules
middleware.ts           # Vercel Routing Middleware: signed-in page gate, retired pages to the docs home page, then Markdown content negotiation
signed-in-paths.ts      # Generated list of signed-in routes; commit it when it changes
schemas/                # Local manni frontmatter schemas (access.schema.json; meta/ holds promptless-changelog and -case-study)
templates/lint/         # manni structure templates by page type (ADR 0013)
terms/                  # Term base: one page per term; for-docs/ renders the glossary (ADR 0013)
.doc-detective/tests/   # Doc Detective specs: dashboard specs here, no-login specs in docs/ (see "Doc Detective")
.doc-detective.local.json # Doc Detective config that runs the no-login specs locally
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
  sends every URL form of it, including `.md`, to the docs home page with a
  301 on Vercel. A
  path outside `/docs/` also needs a `config.matcher` entry in `middleware.ts`.
  Fix every link to the page at its source first. Then `git mv` its source to
  `archive/docs/<old path>.mdx`, add an `archived` block (date, reason,
  redirect target) at the top of its frontmatter, remove its
  `docs.metadata.yaml` entry and its nav entry, and add a row to
  `archive/LOG.md`. Nothing under `archive/` is built or indexed.
  `tests/unit/retired-routes.spec.ts` checks the redirects and the log.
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
  nav on purpose are listed in `OFF_NAV_PAGES` with a reason. The list is
  empty since the rebase's Connect stage added the integration pages
  ([ADR 0007](adrs/0007-embed-integration-procedures-as-partials.md)) to the nav. Signed-in pages are listed like
  public ones; the signed-in plugin removes them for signed-out readers.
  `tests/unit/docs-sidebar.spec.ts` fails when a visible docs page is missing
  or listed twice, or a nav entry isn't a page. Each product nav ends with a
  `link` to its changelog listing (`/changelog/for-docs`, `/changelog/pig`),
  the only `link` entries the test allows. The generated API reference is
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
npm run lint:frontmatter # manni: frontmatter validation and the meta.checks corpus checks (needs Node >= 24)
npm run lint:structure   # manni: page structure by `type:`
npx manni term check     # term base and every page's concepts: against it
npx manni term write terms/for-docs -f markdown -o src/partials/glossary/for-docs.md   # regenerate the glossary partial
npx manni term write terms/governance -f markdown -o src/partials/glossary/governance.md   # regenerate the PIG terms partial
npx manni term write terms/for-docs terms/governance -f vale -o vale/Promptless/styles/  # regenerate the Terms Vale style
vale src/content/docs src/content/changelog   # prose lint, as CI runs it (CI fails on errors only)
npm run lint:a11y        # manni: axe-core accessibility crawl (needs `npm run build && npm run preview` running)
npx manni meta derive    # stamp created / owner after adding or moving a docs page
npx manni check          # run every manni check set up here (or pass pages); never restamps
npx manni cite check     # citations in docs.citations.yaml against their source lines
```

## Docs linting gates

These linters gate `src/content/docs` prose, structure, metadata and terms,
each in its own CI workflow; keep their scopes aligned (all target
`src/content/docs`). Each runs on every page and fails CI on any error.
There's no list of known failures: fix the page, or change the rule
([ADR 0014](adrs/0014-plain-docs-checks.md)).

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
  one home for house rules; add new ones there, not in a second style.
  `ExperimentalInlinePizza` holds candidate rules that no repo here enables;
  its README has the evidence for promoting each one, and
  `vale/ExperimentalInlinePizza-evidence.csv` lists the hits behind it. Two
  more styles ship in the package but are enabled only by this site's
  `.vale.ini`: `PromptlessDocs` (error-level rules for these docs: product
  names, spelling out Promptless Instruction Governance before PIG, retired
  names, no "mode" for product behavior, no positional references, link text,
  second person, steps in a `<Steps>` component that start with an
  imperative verb, H2 sections that don't open with a pronoun, and
  "Promptless for Docs" instead of "Promptless cloud", with
  "cloud-hosted Promptless for Docs" kept for pages mainly about self-hosting) and `Terms` (generated from `terms/` by `manni term
  write -f vale`; never edit it by hand). The root `.vale.ini` turns off
  three rules for this site: `Voices.BinaryContrast`
  (`Promptless.NegationContrast` replaces it), `Promptless.PassiveVoice` (too
  noisy on the docs), and `Promptless.BlogReadingGrade` (blog-only; Vale
  doesn't lint the blog). It raises `Promptless.Semicolons` and
  `Promptless.Bound` to error, turns `PromptlessDocs.SecondPerson` off for the
  agent setup guide (it addresses an AI agent), and skips frontmatter keys
  that hold identifiers, such as `id`, `slug` and `concepts`. Changelog
  months get only three PromptlessDocs rules: `SentenceLength` (30 words),
  `StepImperative` and `SectionOpener`.
  `Promptless.CurrentState` and `Promptless.OrderedListPeriod` run at
  warning. CI runs `vale --minAlertLevel=error src/content/docs
  src/content/changelog`, and any error fails it.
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
  ai-context), The Good Docs Project page types (`tgdp:templates:1.1`), the
  Seven-Action values (`passo-uno:seven-action:1.0`), plus three corpus
  checks in `meta.checks` (SQL over every page's metadata, see
  [ADR 0014](adrs/0014-plain-docs-checks.md)): `page-types` closes each
  collection's types, `variant-types` holds a path variant's pages to its
  base type, and `description` checks the description rules below. Corpus
  checks run only on a whole-site run (`npm run lint:frontmatter` or
  `npx manni meta validate` with no paths); a run on named files skips them.
  **Every docs page requires `title`, `description`, `type`, and `action`.**
  No check requires `action` now, so add it yourself. `type` is one of `how-to`,
  `concept`, `reference`, `landing`, or `troubleshooting`. Quickstarts,
  installation guides and integration pages are `how-to`; security pages,
  glossaries and contact pages are `reference`; evaluation pages are
  `concept`. `action` is what the reader is doing: `appraise`, `develop`,
  `explore`, `practice`, `remember`, `troubleshoot`, or `understand`.
  `description` is one sentence of 160 characters or fewer that doesn't
  repeat the title. Term pages in `terms/` are checked against manni's
  terminology vocabulary instead.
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
  failed. Every manni check runs on the whole site in CI and fails on any
  error.
  Runs on Node 24. See [ADR 0005, Adopt manni and its strict metadata vocabularies](adrs/0005-adopt-manni-vocabularies.md).
- **manni lint** (`lint:` in `manni.config.yaml`, `structure` job in
  `manni.yml`) — page *structure* against the template for the page's
  `type:`, from `templates/lint/promptless.yaml`: stricter editions of the
  Good Docs Project how-to, concept and reference templates, plus landing,
  changelog, case-study and term. `troubleshooting` uses manni's built-in
  template. Four page sets route by path (`lint.overrides`) to variants with
  extra required sections: the quickstarts, the integration and
  context-source pages (a Permissions and data access table), the security
  pages (a Security documents paragraph that names the trust center), and the
  evaluation pages (comparison, limits, next steps). The Promptless for Docs
  changelog months up to October 2026 route to `changelog-legacy`, which
  drops the entry pattern because those months keep their published wording.
  When a page in one of those sets moves, update its glob, and its path in
  the `variant-types` check in `meta.checks`. Nothing fails on a glob that
  matches no page: a page that leaves its set is linted by its own type and
  quietly loses the variant's sections. `src/content/docs/internal/` (draft
  test fixtures) routes to `unlinted`, which asks for nothing. For example, a how-to opens with its intro under the title, with no `Overview` H2, its
  first task holds a `<Steps>` procedure, and a `See also` H2 comes last. Run
  `npx manni lint templates show ./templates/lint/promptless.yaml#how-to` (or
  another template) to see each section a template asks for and what it's
  for. Each finding names the template section it breaks and repeats that
  purpose. Blocks on any page that fails. Run `npm run lint:structure -- <page>`
  locally, and add `--explain` to see which template a page routed to. See
  [ADR 0006](adrs/0006-adopt-manni-lint-structure.md) and
  [ADR 0013](adrs/0013-page-types-gates-and-term-base.md).
- **manni term** (`terms/`, the `terms` collection and `term:` in
  `manni.config.yaml`, `terms` job in `manni.yml`) — the term base, one page
  per term with its label, definition, alternative and rejected labels,
  related terms and scope note. `terms/for-docs/` renders into the glossary
  at `/docs/for-docs/start-here/glossary`; `terms/governance/` renders into
  the Terms section of PIG key concepts at
  `/docs/governance/start-here/key-concepts`; `terms/topics/` holds page
  subjects and vendor terms (Slack, Jira, Kubernetes, ...), checked but never
  rendered. A definition is the exact text readers see: keep author
  guidance in `scope-note`. `npx manni term check` checks the base and every
  page's `concepts:` against it, and any error fails it. A page that tags an
  alternative label instead of the preferred one is an error
  (`term.severity` in `manni.config.yaml`). After
  you change a term, regenerate the glossary partials and the Terms Vale
  style (commands below) and commit them; CI fails when any is stale.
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
- **manni cite** (pilot; `docs.citations.yaml`, joined to pages by `id` in
  `manni.config.yaml`) pins a page's claims to the source lines that back
  them. When the cited code changes, the check flags the page. The pilot
  covers `starport/access-control.mdx`, with citations into
  `packages/starlight-signed-in`. No CI job runs it yet, but
  `npx manni check` does. After editing a cited page or a cited source, run
  `npx manni cite check` on the page. When only a claim's line moved, run
  `npx manni cite update <page>`. When a claim or its source changed, check
  the sentence against the source, then run
  `npx manni cite update --accept --only <id> <page>`. Mint a citation with
  `npx manni cite add <page>:<line> <source>:<lines> --id <id>`. Don't edit
  `docs.citations.yaml` by hand: each entry holds hashes of the lines it pins.

## Doc Detective

Doc Detective tests perform the docs' procedures for real, step for step,
against the product and the systems a procedure uses. Don't add tests that
check the docs site itself, such as a page's headings, step counts, quoted
text or links: they pass while the procedure is broken. There are two kinds
of spec. Specs in `.doc-detective/tests/docs/` perform the public parts of
procedures, such as release downloads, installs and unauthenticated API
requests, need no login, and run on every pull request
(`doc-detective-docs.yml`). Dashboard specs, at the top level of
`.doc-detective/tests/`, start with `"before": "login.spec.json"`, so they
need the test login in `.doc-detective/.env` (gitignored). To run the
no-login specs locally, run
`npx doc-detective@5 run --config .doc-detective.local.json`.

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

The docs' reader model and IA notes live in the Promptless organization's
Agent Knowledge Base, not in this repository:

- `content-strategy/`: the docs' goals, audiences, personas and critical user
  journeys, one file each in `goals/`, `audiences/`, `personas/` and
  `journeys/`. The `personas` and `journeys` ids in `docs.metadata.yaml` are
  these files' ids.
- `collection_analyses/promptless_promptless_ai_63eb882f/information-architecture.md`:
  how these docs are organized since the December 2026 docs rebase, and where
  new content belongs.

Promptless agents have the Knowledge Base checked out (`$KB_REPO` in a
Promptless session). Without it, a member of Promptless's organization can
read or clone it in the [Promptless dashboard](https://app.gopromptless.ai):
**Settings** > **Knowledge Base**. Read the files a task needs; don't copy them
here. Read the IA notes before planning IA, page types or content priorities.
The IA changes only by team decision, so treat a request to change it as a
proposal to discuss, not a plan.
