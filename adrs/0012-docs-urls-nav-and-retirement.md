# Docs URLs, an explicit nav, redirects, and page retirement

- Status: accepted
- Date: 2026-12-05
- Deciders: Manny Silva (docs rebase plan), Promptless docs team

## Context and Problem Statement

The docs rebase moves most docs pages into a new set of categories, one
category per pull request. Each move has to keep old links working. Each pull
request also has to change the nav for its category alone, so that a reviewer
can check it. The nav today comes from the folder tree: Starlight's
`autogenerate` lists a folder's pages, ordered by `sidebar.order` in each page.
A move therefore changes the nav in ways the config doesn't show. Three
retired pages are still in the build and in `llms-full.txt`. Pages hidden
from the nav still reach the llms files and the docs MCP server.

## Decision Drivers

- A reader or agent who follows any old docs URL reaches the current page in
  one hop, or learns that the page is gone.
- Each category's nav change is a short diff in one place.
- The URL shows the product and the category a page belongs to.
- Strong search destinations and URLs that the product links to keep working.
- A page that people can't find in the nav isn't served to agents either.

## Considered Options

- Keep the folder-driven nav and move files between folders.
- List docs pages explicitly in a sidebar module, by product, category and
  section.
- Generate the nav from a data file, such as the rebase IA tree.

## Decision Outcome

Chosen option: **list docs pages explicitly in a sidebar module**, because each
category becomes one block that a stage replaces with a short, readable diff,
and a unit test can check the list against the pages on disk.

### URLs

- Docs URLs follow `/docs/<product>/<category>/<page>`, where `<product>` is
  `for-docs` or `governance`.
- These pages keep their current URL, even when their category changes:
  - Strong search destinations: the welcome page, Keep screenshots current, and
    How Promptless learns your docs. Their nav entries sit in their new
    categories.
  - Other pages the docs rebase plan keeps at their current URL.
  - Site utility pages outside both docs topics, such as `/docs/media-kit`.
- Protected URLs, the ones the product or its agents link to, keep their URL
  unless the rebase plan moves them. A protected URL that moves gets a one-hop
  redirect, and the product link goes to the product team to update.
- A built page's file path under `src/content/docs/` matches its URL, with one
  exception. The MCP tools reference serves at
  `/docs/for-docs/automate/mcp-tools` through its frontmatter `slug`, but its
  file stays at `src/content/docs/docs/for-docs/reference/mcp-tools.mdx`.
  Promptless's refresh job writes the page's generated regions and commits
  that exact path, so moving the file would break the job. The nav, the
  redirect rules, the route manifest, the `.md` twin and the social card all
  key on the slug, so they follow the URL. `tests/unit/docs-sidebar.spec.ts`
  lists the exceptions and fails when another page's path and slug differ. To end the exception, move
  the file in the same change as the refresh job's path.

### Redirects

- Every moved docs page gets a permanent (301) server-side redirect in
  `src/lib/generated/redirects.json`, added in the same pull request as the move.
- Each moved page gets three entries: its HTML URL, its `.md` twin, and its
  `/og/<path>.png` social card, as the entries for the product split do.
- Every redirect is one hop: no destination is also a source. When a page
  merges or moves again, every redirect that ended at it points to the new
  destination.
- No docs redirect points to the home page (`/`).
- Every `/docs` destination is a live page.

### Retirement

- A retired page with a page that answers the same need redirects there.
- A retired page with no successor redirects (301) to the docs home page,
  `/docs/for-docs/start-here/welcome`, so readers land somewhere useful
  (Manny, 2026-12-07, replacing the earlier `410 Gone`). Search engines may
  treat these as soft 404s, which is accepted. `src/lib/retired-routes.ts`
  lists these pages, and `middleware.ts` answers their HTML and `.md` URLs on
  Vercel.
- The retired source moves to `archive/docs/<old path>.mdx`, outside the build,
  with a header that gives the date, the reason, and the redirect target.
- `archive/LOG.md` gets one row per retired page.
- Before a page retires, every link to it is fixed where it is written, not
  left to the redirect.

### Nav

- `src/lib/docs-sidebar.ts` lists the docs nav explicitly, by product, then by
  category and section. Each category is one exported block.
- Every visible docs page in the two product topics appears in the nav exactly
  once. A page that's hidden, a draft, or retired doesn't appear in it.
- The generated API reference stays one group, filled in by
  `starlight-openapi`.
- Pages that are visible but outside the nav are listed by name in the sidebar
  module, with the reason. The integration pages (ADR 0007) were the only
  ones until the rebase's Connect stage added them to the nav on 2026-12-05,
  so the list is empty.
- Each product nav ends with a link to its changelog listing:
  `/changelog/for-docs` and `/changelog/pig`. These two are the only `link`
  entries, because the listings aren't docs pages. The target IA's changelog
  overview pages under `/docs/for-docs/changelog` and `/docs/governance/changelog`
  weren't added, because each would only link one listing.
- `tests/unit/docs-sidebar.spec.ts` checks the nav against the pages on disk.
  It rejects any `link` entry except the two changelog links.
  `tests/unit/redirects.spec.ts` checks the redirect rules.

### Retrieval indexes

- A hidden page (`sidebar.hidden: true`) is still served at its URL, but stays
  out of every retrieval index: `llms.txt`, `docs/llms.txt`, `llms-full.txt`,
  `llms-small.txt`, `.md` twins, the docs MCP server, site search and the
  assistant, and the sitemap.
- The exclusion reuses the signed-in mechanism from ADR 0011. The hidden pages
  feed the same exclusion points as signed-in pages, and both come from page
  frontmatter, not from a hand-kept list.
- A retired page isn't built, so no index has it.
- The docs MCP server marks a hidden page `signed-in`, so anonymous callers
  never get it. Today every MCP caller is anonymous. If the server starts
  accepting signed-in callers, hidden pages need their own exclusion there.

### What this supersedes

- [Starport ADR 0003](../docs/starport-migration/adrs/0003-folder-autogenerated-nav.md):
  the folder-autogenerated docs nav and frontmatter `sidebar.order` as the
  source of nav order. `starlight-sidebar-topics` stays, and page `sidebar.label`
  still sets a page's nav text when the sidebar module gives none.
  `sidebar.hidden` still keeps a page out of the nav and, under this ADR,
  out of every retrieval index.
- [ADR 0002](0002-split-documentation-by-product.md): only its statement that
  the docs nav is directory-driven. The two product topics and the
  `/docs/for-docs` and `/docs/governance` namespaces stay.
- [ADR 0007](0007-embed-integration-procedures-as-partials.md): only the
  decision to leave the integration pages out of the nav. They join the nav
  when the rebase's Connect stage moves them. The partials decision stays.

### Consequences

- Good: a category's nav change is one block, so a reviewer sees exactly which
  pages, labels and order change.
- Good: every old URL keeps working in one hop, and CI fails on a chain, a
  redirect to `/`, or a redirect to a missing page.
- Good: agents no longer read hidden or retired pages.
- Bad / tradeoff: adding a page takes two edits, the page and the sidebar
  module. The unit test fails until both are made.
- Bad / tradeoff: `sidebar.order` in frontmatter no longer orders the nav.
- Follow-up: each rebase stage replaces its category's block, adds its
  redirects, and archives its retired pages.

## Pros and Cons of the Options

### Keep the folder-driven nav

- Good: no config change, and a new page appears without a nav edit.
- Bad: a category built from pages in several folders needs a folder move for
  every page, and order lives in many frontmatter fields.

### List pages explicitly in a sidebar module

- Good: one place to read and review the nav, testable against the pages.
- Bad: a page added without a nav entry fails the check until someone adds it.

### Generate the nav from a data file

- Good: the IA record and the nav can't drift.
- Bad: adds a generator and a second format for the same list.
