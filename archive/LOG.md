# Archive log

Retired docs pages, one row per page ([ADR 0012](../adrs/0012-docs-urls-nav-and-retirement.md)).
A retired page's source moves to `archive/docs/<old path>.mdx`, outside the
build, with an `archived` block in its frontmatter. A page that another page
replaces redirects there in one hop (`src/lib/generated/redirects.json`). A
page with no successor returns 410 Gone (`src/lib/retired-routes.ts`).

Nothing under `archive/` is built, linted, or indexed.

| Date archived | Page | Source file | Reason | Redirect target | Inbound links fixed |
| --- | --- | --- | --- | --- | --- |
| 2026-12-05 | `/docs/for-docs/referral-program` | `archive/docs/for-docs/referral-program.mdx` | The October 2026 referral offer ended on October 31, 2026, but agents still quoted it from `llms-full.txt` and the docs MCP server. | 410 Gone. The `/referrals`, `/referral-program`, and `/docs/referral-program` short links also return 410. | None: no page linked to it. |
| 2026-12-05 | `/docs/internal/component-fixtures` | `src/content/docs/internal/component-fixtures.mdx` (kept, `draft: true`) | A component test page, published under `/docs` and served to agents. | 410 Gone in production. As a draft, it still renders in `npm run dev`. | None: no page linked to it. |
| 2026-12-05 | `/docs/marketing-images` | `archive/docs/marketing-images.mdx` | Internal instructions for the Promptless marketing team, published under `/docs` and served to agents. The content moved to `scripts/marketing-image/README.md`. | 410 Gone | The media kit's link and related page. |
| 2026-12-05 | `/docs/for-docs/reference/faq` | `archive/docs/for-docs/reference/faq.mdx` | Each answer now lives on the page that owns its topic: platforms on Supported platforms, codebase reading on How Promptless works, Slack on the Slack integration page, and data handling and training on the security pages. | `/docs/for-docs/start-here`, whose "Looking for the FAQ?" section routes each question. `/faq` and the legacy FAQ URLs re-point there in one hop. | The glossary's See also link. |
