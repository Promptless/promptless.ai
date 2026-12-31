import type { APIRoute } from 'astro';
import { docsPage, link, llmsIndexResponse, marketingPage, type LlmsSection } from '@lib/llms-index';

// The site's llms.txt entrypoint, modeled on mintlify.com/llms.txt: a blurb,
// then every important page's markdown twin grouped by site section, with
// nested indexes for the docs, blog, and changelog. This project route replaces
// the fixed-format index the starlight-llms-txt plugin would inject at the same
// path (see src/lib/starlight-llms-corpora.ts). The signup URL, plan prices, and
// the agent setup steps are hand-written facts; keep them in step with the
// quickstart, src/content/website/pricing.mdx, and the MCP setup page
// (src/content/docs/docs/for-docs/automate/mcp.mdx).

export const prerender = true;

const BLURB =
  'Promptless is an AI agent that keeps customer-facing documentation and agent instructions in sync with what your team ships: documentation pull requests drafted from code changes, Slack threads, and tickets, with citations, for docs teams and solo technical writers on any Git-backed docs platform.';

const NOTE =
  'This file indexes the markdown version of every page on promptless.ai. Append `.md` to any page URL (or send `Accept: text/markdown`) to get its markdown twin.';

const MCP_URL = 'https://api.gopromptless.ai/mcp';

// Setup steps a coding agent can follow from this file alone.
const AGENT_SETUP = [
  `Coding agents such as Claude Code, Codex, Cursor, and VS Code connect to Promptless through its MCP server at \`${MCP_URL}\`.`,
  '',
  'Install the MCP server for a person who signs in with OAuth in the browser:',
  '',
  `- Claude Code: run \`claude mcp add --transport http promptless ${MCP_URL}\`, then run \`/mcp\`, pick promptless, and approve the connection in the browser.`,
  `- Codex CLI: run \`codex mcp add promptless --url ${MCP_URL}\`, then run \`codex mcp login promptless\`.`,
  `- VS Code: run \`code --add-mcp '{"name":"promptless","type":"http","url":"${MCP_URL}"}'\`, then start promptless from MCP: List Servers.`,
  `- Cursor: add \`{"mcpServers": {"promptless": {"url": "${MCP_URL}"}}}\` to \`mcp.json\`, then select Needs login.`,
  '',
  'A person who has no Promptless organization yet can create one on the consent page when they approve the connection.',
  '',
  'Create a Promptless account as an agent, for a person to claim later:',
  '',
  `1. Send \`curl -X POST https://api.gopromptless.ai/agent-signups -H "Content-Type: application/json" -d '{"organization_name": "Acme Docs"}'\`. The request needs no authentication, and the name is 1 to 100 characters. The \`201\` response returns \`access_token\`, \`claim_url\`, and \`expires_at\` only once, so keep them.`,
  `2. Connect with the access token: \`claude mcp add --transport http promptless ${MCP_URL} --header "Authorization: Bearer <access_token>"\`. In Codex, run \`codex mcp add promptless --url ${MCP_URL} --bearer-token-env-var PROMPTLESS_ACCESS_TOKEN\` and set \`PROMPTLESS_ACCESS_TOKEN\` to the access token.`,
  '3. Give the `claim_url` to the person who should own the account. They sign in or create a Promptless account, then claim it and become its admin. An account nobody claims within 72 hours is deleted.',
  '4. Until the claim, only the `get_account_status` and `connect_integration` tools work. Call `connect_integration` to get a 24-hour link that a person opens to connect GitHub, Slack, or another integration.',
  '5. After the claim, the access token stops working. Remove the token-based promptless server and connect again with OAuth as above.',
].join('\n');

async function buildSections(): Promise<LlmsSection[]> {
  return [
    {
      heading: 'Set up Promptless from a coding agent',
      intro: AGENT_SETUP,
      links: [
        docsPage('/docs/for-docs/automate/mcp', {
          label: 'MCP setup',
          description: 'Full connection steps for each coding agent, editor, and chat app, approving the connection, and connecting integrations.',
        }),
      ],
    },
    {
      heading: 'Docs',
      links: [
        link('Documentation index', '/docs/llms.txt', 'llms.txt index of the full product documentation, every page with its .md link'),
        docsPage('/docs/for-docs/start-here/welcome', { label: 'Documentation home' }),
        docsPage('/docs/for-docs/start-here/quickstart', {
          label: 'Quickstart',
          description:
            'Sign up free at https://accounts.gopromptless.ai, install the GitHub App on your docs repo, connect Slack, and configure triggers in promptless.yaml. Every plan includes a 14-day free trial.',
        }),
        docsPage('/docs/for-docs/connect/triggers', { label: 'Triggers' }),
        docsPage('/docs/for-docs/automate', { label: 'Automate with agents and the API' }),
        docsPage('/docs/for-docs/improve/choose-a-platform', {
          description:
            'Any Git-backed platform works: Mintlify, Fern, ReadMe, GitBook, Docusaurus, MkDocs, Hugo, Ghost, Nextra, Starlight, Vocs, or a custom site built from a repository.',
        }),
        docsPage('/docs/for-docs/automate/mcp', {
          label: 'MCP setup',
          description: 'Connect Claude Code, Codex, Cursor, VS Code, Claude, or ChatGPT over MCP with OAuth sign-in.',
        }),
        docsPage('/docs/for-docs/automate/mcp-tools', {
          label: 'MCP tools reference',
          description: 'Arguments, results, annotations, and errors of each Promptless MCP tool.',
        }),
        docsPage('/docs/governance', { label: 'Promptless Instruction Governance documentation' }),
        docsPage('/docs/governance/hub/agent-setup-guide', {
          label: 'Set up PIG with a coding agent',
          description:
            'Instructions a coding agent follows to set up an Instruction Hub, publish and install plugins, and optionally deploy the trace analyzer, enroll hosts, and verify a session.',
        }),
        link('Full corpus', '/llms-full.txt', 'every documentation page in one file'),
        link('Abridged corpus', '/llms-small.txt', 'the documentation with asides and details removed'),
      ],
    },
    {
      heading: 'Pages',
      links: [
        await marketingPage('/', {
          description:
            'What a Docs Factory is and the three kinds of content it maintains, with testimonials from Runpod, Latitude.sh, Bazel, and Prove, and public Promptless pull requests in Vitess and Helm.',
        }),
        await marketingPage('/solutions/agent-instructions', {
          description:
            'How Promptless improves Skills, Subagents, Hooks, and AGENTS.md from agent session traces, with typical improvements after 30 days and common questions.',
        }),
        await marketingPage('/pricing', {
          label: 'Pricing',
          description:
            'Startup is $500/month for up to 200 pages with a 14-day free trial. Growth runs $500 to $4,000/month by page count and adds Jira, Linear, Confluence, Notion, translations, and screenshot updates. Enterprise is custom. Agent-instructions plans are quoted.',
        }),
        await marketingPage('/demo', {
          label: 'Book a demo',
          description: 'A 15-minute call with a Promptless engineer. A 14-day free trial is included.',
        }),
        docsPage('/docs/for-docs/start-here/open-source-quickstart', {
          label: 'Open-source program',
          description: 'Promptless is free for CNCF, Linux Foundation, and other eligible non-commercial open-source projects.',
        }),
        docsPage('/docs/for-docs/starport', { label: 'Starport' }),
        docsPage('/docs/for-docs/get-the-most-out/screenshots', { label: 'Promptless Capture' }),
        await marketingPage('/free-tools', {
          description: 'Agent Score, which grades how well AI agents can read a docs site, and Broken Link Report, which emails a broken-link report for a docs site.',
        }),
        await marketingPage('/agent-score', {
          label: 'Agent Score',
          description:
            'Free tool that scores a docs site from 0 to 100 for AI-agent readiness with the open-source afdocs CLI (27 scored checks, 7 categories). Public reports at /agent-score/<host>[/<path>] with a .md twin, a JSON API, and score history. The same checks run locally with npx afdocs --skip-checks llms-txt-coverage.',
        }),
      ],
    },
    {
      heading: 'Blog',
      intro: 'Product updates and technical writing. Case studies are under Customers.',
      links: [
        link('Blog posts index (nested)', '/blog/llms.txt', 'every post with its .md link'),
        link('Blog listing', '/blog', 'the blog page (HTML)'),
      ],
    },
    {
      heading: 'Changelog',
      intro: 'Monthly summaries of user-visible changes.',
      links: [
        link('Changelog index (nested)', '/changelog/llms.txt', 'every month of both products with its .md link'),
        link('Promptless for Docs changelog index (nested)', '/changelog/for-docs/llms.txt', 'every Promptless for Docs month with its .md link'),
        link('PIG changelog index (nested)', '/changelog/pig/llms.txt', 'every Promptless Instruction Governance (PIG) month with its .md link'),
        link('Changelog listing', '/changelog', 'the changelog index page (HTML), with one link per product'),
      ],
    },
    {
      heading: 'Customers',
      intro: 'Case studies and public work from teams that use Promptless.',
      links: [
        link('Case studies', '/customers.md', 'every case study with its .md link'),
        docsPage('/customers/vellum', {
          label: 'Vellum case study',
          description:
            'Over 50% of new doc updates, and 54% of docs PRs in one month, came from Promptless.',
        }),
        await marketingPage('/', {
          label: 'Testimonials',
          description:
            'Runpod, Latitude.sh, Bazel, and Prove, on the homepage, next to its customer logos: Together AI, Canvas Medical, Megaport, Vitess, Helm, Runpod, Mezmo, Skyflow, Rain, Mautic, Coactive, and Miter.',
        }),
        link(
          'Promptless pull requests in Vitess',
          'https://github.com/vitessio/website/pulls?q=is%3Apr+author%3Aapp%2Fpromptless',
          'public PRs on a CNCF project, each reviewed by the Vitess docs maintainers',
        ),
        link(
          'Promptless pull requests in Helm',
          'https://github.com/helm/helm-www/pulls?q=is%3Apr+author%3Apromptless-for-oss',
          'public PRs on a CNCF project (Docusaurus)',
        ),
        link(
          'Promptless pull requests in Runpod docs',
          'https://github.com/runpod/docs/pulls?q=is%3Apr+author%3Aapp%2Fpromptless',
          'public PRs on a customer docs repo (Mintlify)',
        ),
        link(
          'Promptless pull requests in Mautic docs',
          'https://github.com/mautic/user-documentation/pulls?q=is%3Apr+author%3Apromptless-for-oss',
          'public PRs on an open-source project (Sphinx)',
        ),
        link(
          'Promptless pull requests in Bazel docs',
          'https://github.com/bazel-contrib/bazel-docs/pulls?q=is%3Apr+author%3Aapp%2Fpromptless',
          'public PRs on an open-source project (Mintlify)',
        ),
      ],
    },
    {
      heading: 'Security',
      intro: 'Security and data-handling policies.',
      links: [
        docsPage('/docs/for-docs/start-here/security'),
        docsPage('/docs/for-docs/start-here/security/data-handling'),
        docsPage('/docs/for-docs/start-here/security/how-promptless-uses-ai'),
        docsPage('/docs/for-docs/start-here/security/secrets-and-sensitive-data'),
        docsPage('/docs/for-docs/start-here/security/access-and-permissions'),
        docsPage('/docs/for-docs/start-here/security/source-control-access'),
        docsPage('/docs/for-docs/start-here/security/network-architecture'),
        docsPage('/docs/for-docs/start-here/security/single-sign-on'),
        docsPage('/docs/for-docs/start-here/security/compliance'),
        docsPage('/docs/for-docs/start-here/security/subprocessors'),
        docsPage('/docs/for-docs/start-here/security/privacy'),
      ],
    },
    {
      heading: 'Optional',
      links: [link('Sitemap', '/sitemap-index.xml', 'XML sitemap of the HTML pages')],
    },
  ];
}

export const GET: APIRoute = async ({ site }) =>
  llmsIndexResponse({ title: 'Promptless', blurb: BLURB, note: NOTE, sections: await buildSections() }, site);
