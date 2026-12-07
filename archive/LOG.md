# Archive log

Retired docs pages, one row per page ([ADR 0012](../adrs/0012-docs-urls-nav-and-retirement.md)).
A retired page's source moves to `archive/docs/<old path>.mdx`, outside the
build, with an `archived` block in its frontmatter. A page that another page
replaces redirects there in one hop (`src/lib/generated/redirects.json`). A
page with no successor redirects to the docs home page (`src/lib/retired-routes.ts`).

Nothing under `archive/` is built, linted, or indexed.

| Date archived | Page | Source file | Reason | Redirect target | Inbound links fixed |
| --- | --- | --- | --- | --- | --- |
| 2026-12-05 | `/docs/internal/component-fixtures` | `src/content/docs/internal/component-fixtures.mdx` (kept, `draft: true`) | A component test page, published under `/docs` and served to agents. | 301 to the docs home page in production. As a draft, it still renders in `npm run dev`. | None: no page linked to it. |
| 2026-12-05 | `/docs/marketing-images` | `archive/docs/marketing-images.mdx` | Internal instructions for the Promptless marketing team, published under `/docs` and served to agents. The content moved to `scripts/marketing-image/README.md`. | 301 to the docs home page | The media kit's link and related page. |
| 2026-12-05 | `/docs/for-docs/reference/faq` | `archive/docs/for-docs/reference/faq.mdx` | Each answer now lives on the page that owns its topic: platforms on Supported platforms, codebase reading on How Promptless works, Slack on the Slack integration page, and data handling and training on the security pages. | `/docs/for-docs/start-here`, whose "Looking for the FAQ?" section routes each question. `/faq` and the legacy FAQ URLs re-point there in one hop. | The glossary's See also link. |

Restored: `/docs/for-docs/referral-program` was archived on 2026-12-05 as an expired October offer and restored on 2026-12-07, because the program is still live (Manny).
