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
| 2026-12-05 | `/docs/for-docs/work-the-queue/claude` | `archive/docs/for-docs/work-the-queue/claude.mdx` | One page now covers every MCP client. The Claude setup steps moved to the MCP setup page's Connect Claude section, with the current approval and docs setup flow. | `/docs/for-docs/automate/mcp#connect-claude` | The MCP server reference, the MCP tools reference, and the combined Claude and ChatGPT page, which is also archived. |
| 2026-12-05 | `/docs/for-docs/work-the-queue/chatgpt` | `archive/docs/for-docs/work-the-queue/chatgpt.mdx` | One page now covers every MCP client. The ChatGPT setup steps moved to the MCP setup page's Connect ChatGPT section. | `/docs/for-docs/automate/mcp#connect-chatgpt` | The MCP server reference and the combined Claude and ChatGPT page, which is also archived. |
| 2026-12-05 | `/docs/for-docs/work-the-queue/claude-and-chatgpt` | `archive/docs/for-docs/work-the-queue/claude-and-chatgpt.mdx` | One page now covers every MCP client. What you can ask from a conversation moved to the MCP setup page's Ask Promptless section, and the setup guides to its Claude and ChatGPT sections. | `/docs/for-docs/automate/mcp` | The MCP setup page, the MCP server reference, the MCP tools reference, and the Promptless MCP server term. |
| 2026-12-05 | `/docs/governance/reference/faq` | `archive/docs/governance/reference/faq.mdx` | Each answer now lives on the PIG page that owns its topic: setup and migration on the Instruction Hub pages, agents and data on Agents PIG supports and PIG trust and data model, deployment and updates on the analyzer pages, and findings on the findings pages. Its support details moved to Get started with PIG. It also named a release as current stable that was no longer current. | `/docs/governance`, whose "Looking for the FAQ?" section routes each question. | None: no page linked to it. |
| 2026-12-29 | `/docs/for-docs/connect/contentful` | `archive/docs/for-docs/connect/contentful.mdx`, with its connection partial at `archive/partials/integrations/contentful-connect.mdx` | Promptless doesn't read Contentful entries or propose changes to them, so nothing on the page helps a reader. Supported platforms answers whether Promptless works with Contentful. | `/docs/for-docs/start-here/supported-platforms` | The Connect overview, Heretto, GitHub repositories, Suggestion lifecycle, Supported platforms, and Configuration file reference pages, and the November 2026 changelog. |

Restored: `/docs/for-docs/referral-program` was archived on 2026-12-05 as an expired October offer and restored on 2026-12-07, because the program is still live (Manny).
