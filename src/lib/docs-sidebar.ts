/**
 * The docs nav, listed explicitly (ADR adrs/0012).
 *
 * Each product topic is a list of categories, and each category is one block
 * below. To change a category's nav, replace its block. To add a category, add
 * a block and put it in its topic's list. tests/unit/docs-sidebar.spec.ts
 * checks that every visible docs page appears exactly once.
 *
 * Labels: an entry with only a `slug` takes its nav text from the page's
 * `sidebar.label`, or its `title` when that's unset. Set `label` here only to
 * show different text in the nav. A group's first page is often labeled
 * "Overview" rather than repeating the group label. The page keeps its own
 * title.
 *
 * Page frontmatter `sidebar.order` no longer orders the nav. `sidebar.hidden`
 * still keeps a page out of it, and out of every retrieval index.
 */
import type { StarlightUserConfig } from '@astrojs/starlight/types';
import { DOCS_PRODUCTS } from './docs-products';

type SidebarItem = NonNullable<StarlightUserConfig['sidebar']>[number];
type SidebarGroup = Extract<SidebarItem, { items: unknown }>;

/** A collapsed nav group. */
function group(label: string, items: SidebarItem[], extra: Partial<SidebarGroup> = {}): SidebarItem {
  return { label, collapsed: true, items, ...extra } as SidebarItem;
}

// ---------------------------------------------------------------------------
// Promptless for Docs
// ---------------------------------------------------------------------------

// The product home. The Promptless for Docs topic link opens it, so it sits
// above the categories rather than inside one (IA decision 4 keeps its URL).
const forDocsHome: SidebarItem = { label: 'Welcome', slug: 'docs/for-docs/start-here/welcome' };

const forDocsGetStarted = group('Get started with Promptless', [
  { label: 'Overview', slug: 'docs/for-docs/start-here' },
  group('Learn how Promptless works', [
    { slug: 'docs/for-docs/start-here/how-promptless-works' },
    { slug: 'docs/for-docs/start-here/concepts' },
    { slug: 'docs/for-docs/start-here/glossary' },
  ]),
  group('Check fit and make the case', [
    { slug: 'docs/for-docs/start-here/supported-platforms' },
    { slug: 'docs/for-docs/start-here/why-promptless' },
    { slug: 'docs/for-docs/start-here/examples' },
    { slug: 'docs/for-docs/start-here/page-counts-and-pricing-tiers' },
  ]),
  group('Try it in a pilot', [
    { slug: 'docs/for-docs/start-here/run-a-pilot' },
    { slug: 'docs/for-docs/start-here/quickstart' },
    { slug: 'docs/for-docs/start-here/open-source-quickstart' },
    { slug: 'docs/for-docs/start-here/get-support' },
  ]),
  group('Review security and compliance', [
    { label: 'Overview', slug: 'docs/for-docs/start-here/security' },
    { slug: 'docs/for-docs/start-here/security/data-handling' },
    { slug: 'docs/for-docs/start-here/security/how-promptless-uses-ai' },
    { slug: 'docs/for-docs/start-here/security/secrets-and-sensitive-data' },
    { slug: 'docs/for-docs/start-here/security/access-and-permissions' },
    { slug: 'docs/for-docs/start-here/security/source-control-access' },
    { slug: 'docs/for-docs/start-here/security/network-architecture' },
    { slug: 'docs/for-docs/start-here/security/single-sign-on' },
    { slug: 'docs/for-docs/start-here/security/compliance' },
    { slug: 'docs/for-docs/start-here/security/subprocessors' },
    { slug: 'docs/for-docs/start-here/security/privacy' },
    // Signed-in (ADR adrs/0011): the maintainers' test page keeps its URL. The
    // signed-in plugin shows it only on its own page.
    { slug: 'docs/for-docs/security/signed-in-access-test' },
  ]),
]);

const forDocsConnect = group('Connect your docs and tools', [
  { label: 'Overview', slug: 'docs/for-docs/connect' },
  group('Connect where your docs live', [
    { slug: 'docs/for-docs/connect/github-repositories' },
    { slug: 'docs/for-docs/connect/gitlab-projects' },
    { slug: 'docs/for-docs/connect/heretto' },
    { slug: 'docs/for-docs/connect/contentful' },
  ]),
  // Nav labels name what starts the work, without repeating "trigger"; the
  // page titles keep it.
  group('Choose what starts work', [
    { label: 'Triggers overview', slug: 'docs/for-docs/connect/triggers' },
    { label: 'GitHub pull requests', slug: 'docs/for-docs/connect/triggers/github-pull-requests' },
    { label: 'GitHub commits', slug: 'docs/for-docs/connect/triggers/github-commits' },
    { label: 'GitHub issues', slug: 'docs/for-docs/connect/triggers/github-issues' },
    { label: 'GitLab merge requests', slug: 'docs/for-docs/connect/triggers/gitlab-merge-requests' },
    { label: 'Jira issues', slug: 'docs/for-docs/connect/triggers/jira' },
    { label: 'Jira Automations', slug: 'docs/for-docs/connect/triggers/jira-automation' },
    { label: 'ClickUp tasks', slug: 'docs/for-docs/connect/triggers/clickup' },
    { label: 'LaunchDarkly flags', slug: 'docs/for-docs/connect/triggers/launchdarkly' },
    { label: 'Slack messages', slug: 'docs/for-docs/connect/triggers/slack-messages' },
    { label: 'Scheduled actions', slug: 'docs/for-docs/connect/triggers/schedule' },
    { slug: 'docs/for-docs/connect/triggers/backfill' },
    { slug: 'docs/for-docs/connect/triggers/passive-listening' },
  ]),
  group('Add context sources', [
    { label: 'Context sources overview', slug: 'docs/for-docs/connect/context-sources' },
    { slug: 'docs/for-docs/connect/context-sources/confluence' },
    { slug: 'docs/for-docs/connect/context-sources/google-drive' },
    { slug: 'docs/for-docs/connect/context-sources/jira' },
    { slug: 'docs/for-docs/connect/context-sources/linear' },
    { slug: 'docs/for-docs/connect/context-sources/notion' },
    { slug: 'docs/for-docs/connect/context-sources/slite' },
  ]),
  group('Approve access and permissions', [
    { slug: 'docs/for-docs/connect/integrations/github' },
    { slug: 'docs/for-docs/connect/integrations/github-enterprise' },
    { slug: 'docs/for-docs/connect/integrations/github-read-only' },
    { slug: 'docs/for-docs/connect/integrations/gitlab' },
    { slug: 'docs/for-docs/connect/integrations/atlassian' },
    { slug: 'docs/for-docs/connect/integrations/linear' },
    { slug: 'docs/for-docs/connect/integrations/clickup' },
    { slug: 'docs/for-docs/connect/integrations/launchdarkly' },
    { slug: 'docs/for-docs/connect/integrations/statsig' },
    { slug: 'docs/for-docs/connect/integrations/slack' },
    { slug: 'docs/for-docs/connect/integrations/microsoft-teams' },
    { slug: 'docs/for-docs/connect/integrations/vercel' },
  ]),
  group('Manage your account and connections', [
    { slug: 'docs/for-docs/connect/account-management' },
    { slug: 'docs/for-docs/connect/people' },
    { slug: 'docs/for-docs/connect/connection-health' },
    { slug: 'docs/for-docs/connect/environment-variables' },
  ]),
]);

const forDocsReview = group('Review and tune suggestions', [
  { label: 'Overview', slug: 'docs/for-docs/review' },
  group('Review suggestions', [
    { slug: 'docs/for-docs/review/docs-prs' },
    { slug: 'docs/for-docs/review/slack-and-teams' },
    { slug: 'docs/for-docs/review/feedback' },
    { slug: 'docs/for-docs/review/public-repositories' },
    { slug: 'docs/for-docs/review/promptless-on-your-pr' },
    { slug: 'docs/for-docs/review/suggestion-lifecycle' },
    { slug: 'docs/for-docs/review/branches-and-base-sync' },
  ]),
  group('Ask for a change', [{ slug: 'docs/for-docs/review/new-task' }]),
  group('Route reviews and messages', [
    { slug: 'docs/for-docs/review/assignment-and-routing' },
    { slug: 'docs/for-docs/review/notifications' },
    { slug: 'docs/for-docs/review/communication' },
  ]),
  group('Cut noise and time suggestions', [
    { slug: 'docs/for-docs/review/noise' },
    { slug: 'docs/for-docs/review/release-timing' },
    { slug: 'docs/for-docs/review/multi-repo-routing' },
    { slug: 'docs/for-docs/review/versioned-docs' },
  ]),
]);

// How Promptless learns your docs keeps its URL under connect/ (IA decision 4)
// and is listed here, where readers look for it.
const forDocsTeach = group('Teach Promptless your docs', [
  { label: 'Overview', slug: 'docs/for-docs/teach' },
  group('Teach your style and conventions', [
    { slug: 'docs/for-docs/connect/doc-locations/how-promptless-learns-your-docs' },
    { slug: 'docs/for-docs/teach/style-and-conventions' },
    { slug: 'docs/for-docs/teach/vale' },
    { slug: 'docs/for-docs/teach/vale-rules' },
    { slug: 'docs/for-docs/teach/content-strategy' },
  ]),
  group('Set up the Agent Knowledge Base and configuration', [
    { slug: 'docs/for-docs/teach/agent-knowledge-base' },
    { slug: 'docs/for-docs/teach/configuration-reference' },
    { slug: 'docs/for-docs/teach/ask-promptless-to-update-config' },
  ]),
  group('Teach a custom task', [
    { slug: 'docs/for-docs/teach/custom-tasks' },
    { slug: 'docs/for-docs/teach/custom-tasks/analytics-docs-gaps' },
    { slug: 'docs/for-docs/teach/custom-tasks/review-inbound-doc-prs' },
    { slug: 'docs/for-docs/teach/custom-tasks/request-source-author-review' },
    { slug: 'docs/for-docs/teach/custom-tasks/assistant-conversation-analysis' },
  ]),
]);

// The MCP tools reference keeps its file at reference/mcp-tools.mdx, because
// the product's refresh job writes to that path, and its slug serves it at
// automate/mcp-tools (ADR adrs/0012). The Teammate guide is signed-in (ADR
// adrs/0011), so only signed-in readers see it. `apiReference` is
// starlight-openapi's placeholder group, filled at render time with the
// generated API pages under automate/api. The CLI reference sits beside the
// MCP and API groups, since the CLI is neither.
function forDocsAutomate(apiReference: SidebarItem[]): SidebarItem {
  return group('Automate with agents and the API', [
    { label: 'Overview', slug: 'docs/for-docs/automate' },
    group('Connect coding agents and chat tools', [
      { label: 'MCP setup', slug: 'docs/for-docs/automate/mcp' },
      { slug: 'docs/for-docs/automate/teammate-mcp' },
      { label: 'Screenshots with your agent', slug: 'docs/for-docs/automate/screenshots-with-your-agent' },
      { label: 'MCP server reference', slug: 'docs/for-docs/automate/mcp-server' },
      { label: 'MCP tools reference', slug: 'docs/for-docs/automate/mcp-tools' },
    ]),
    group('Call the API', [
      { slug: 'docs/for-docs/automate/api-triggers' },
      { label: 'Zapier automations', slug: 'docs/for-docs/automate/zapier' },
      ...apiReference,
    ]),
    { label: 'CLI reference', slug: 'docs/for-docs/automate/cli' },
    // Review Items are available on request, so their pages sit last, in a
    // collapsed group that no onboarding path links to. They stay visible so
    // llms.txt, the .md twins and the docs MCP server serve them to agents.
    group('Write Review Items', [
      { slug: 'docs/for-docs/automate/review-items' },
      { slug: 'docs/for-docs/automate/review-item-mdx' },
    ]),
  ]);
}

// Keep screenshots current keeps its URL under get-the-most-out/ (IA decision
// 4) and is listed here, where readers look for it.
const forDocsImprove = group('Improve your docs set', [
  { label: 'Overview', slug: 'docs/for-docs/improve' },
  group('Keep more kinds of content current', [
    { slug: 'docs/for-docs/get-the-most-out/screenshots' },
    { slug: 'docs/for-docs/improve/code-examples' },
    { slug: 'docs/for-docs/improve/localization' },
    { slug: 'docs/for-docs/improve/release-notes' },
  ]),
  group('Find and fix docs problems', [
    { slug: 'docs/for-docs/improve/docs-debt' },
    { slug: 'docs/for-docs/improve/docs-platform-analytics' },
    { slug: 'docs/for-docs/improve/pylon' },
    { slug: 'docs/for-docs/improve/doc-detective' },
    { slug: 'docs/for-docs/improve/broken-links' },
    { slug: 'docs/for-docs/improve/restructure-or-merge-sites' },
  ]),
  group('Move to a new docs platform', [
    { slug: 'docs/for-docs/improve/why-docs-as-code' },
    { slug: 'docs/for-docs/improve/choose-a-platform' },
    { slug: 'docs/for-docs/improve/migrate' },
    { slug: 'docs/for-docs/improve/preserve-urls-and-redirects' },
  ]),
  group('Measure results', [{ slug: 'docs/for-docs/improve/reporting-and-roi' }]),
]);

// Run your docs on Starport: deciding on Starport, then moving to it and running
// it. The `New` badge on the category label matches the one on the Agent
// Instructions topic (docs-products.ts).
const forDocsStarport = group(
  'Run your docs on Starport',
  [
    { label: 'Overview', slug: 'docs/for-docs/starport' },
    group('Decide on Starport', [
      { slug: 'docs/for-docs/starport/whats-included' },
      { slug: 'docs/for-docs/starport/how-it-works' },
      { slug: 'docs/for-docs/starport/agent-ready' },
      { slug: 'docs/for-docs/starport/access-control' },
    ]),
    group('Move to and run Starport', [
      { slug: 'docs/for-docs/starport/migration' },
      { slug: 'docs/for-docs/starport/configure' },
      { slug: 'docs/for-docs/starport/connections' },
      { slug: 'docs/for-docs/starport/analytics' },
      { slug: 'docs/for-docs/starport/keep-docs-current' },
    ]),
  ],
  { badge: { text: 'New', variant: 'note' } },
);

// Self-hosted Promptless for Docs runs in the customer's AWS account. The
// operate pages get their own group after the install path.
const forDocsSelfHost = group('Self-host Promptless for Docs', [
  { label: 'Overview', slug: 'docs/for-docs/self-hosting' },
  group('Plan and install', [
    { label: 'How it works', slug: 'docs/for-docs/self-hosting/overview' },
    { label: 'Requirements and sizing', slug: 'docs/for-docs/self-hosting/requirements-and-sizing' },
    { slug: 'docs/for-docs/self-hosting/prepare-aws' },
    { slug: 'docs/for-docs/self-hosting/deploy' },
    { slug: 'docs/for-docs/self-hosting/verify' },
    { slug: 'docs/for-docs/self-hosting/connect-slack' },
    { slug: 'docs/for-docs/self-hosting/connect-microsoft-teams' },
    { slug: 'docs/for-docs/self-hosting/connect-context-sources' },
  ]),
  group('Operate', [
    { slug: 'docs/for-docs/self-hosting/upgrades' },
    { slug: 'docs/for-docs/self-hosting/monitor' },
    { slug: 'docs/for-docs/self-hosting/troubleshoot' },
    { slug: 'docs/for-docs/self-hosting/configuration-reference' },
  ]),
]);

// Each product nav ends with a link to its changelog listing, which lives
// outside the docs (`/changelog/**` has no docs topic). These are the only
// `link` entries the nav allows; tests/unit/docs-sidebar.spec.ts lists them.
const forDocsChangelog: SidebarItem = {
  label: 'See what changed in Promptless for Docs',
  link: '/changelog/for-docs',
};

/**
 * The Promptless for Docs nav. `apiReference` is starlight-openapi's
 * `openAPISidebarGroups`: a placeholder group that its route middleware fills
 * with the generated API pages.
 */
function forDocsItems(apiReference: SidebarItem[]): SidebarItem[] {
  return [
    forDocsHome,
    forDocsGetStarted,
    forDocsConnect,
    forDocsReview,
    forDocsTeach,
    forDocsAutomate(apiReference),
    forDocsImprove,
    forDocsStarport,
    forDocsSelfHost,
    forDocsChangelog,
  ];
}

// ---------------------------------------------------------------------------
// Promptless Instruction Governance
// ---------------------------------------------------------------------------

// The product home. The PIG topic link opens it, so it sits above the
// categories rather than inside one (it keeps its URL).
const agentInstructionsHome: SidebarItem = { label: 'Promptless Instruction Governance', slug: 'docs/governance' };

const agentInstructionsGetStarted = group('Get started with PIG', [
  { label: 'Overview', slug: 'docs/governance/start-here' },
  group('Learn how PIG works', [
    { slug: 'docs/governance/start-here/how-it-works' },
    { slug: 'docs/governance/start-here/key-concepts' },
    { slug: 'docs/governance/start-here/trust-and-data-model' },
    { slug: 'docs/governance/start-here/supported-agents' },
  ]),
]);

const agentInstructionsSetUp = group('Set up an Instruction Hub', [
  { label: 'Overview', slug: 'docs/governance/hub' },
  group('Publish instructions', [
    { slug: 'docs/governance/hub/set-up' },
    { slug: 'docs/governance/hub/migrate-instructions' },
    { slug: 'docs/governance/hub/plugins' },
    { slug: 'docs/governance/hub/agent-setup-guide' },
    { slug: 'docs/governance/hub/pig-cli' },
  ]),
  group('Capture traces', [
    { slug: 'docs/governance/hub/enroll-hosts' },
    { slug: 'docs/governance/hub/cloud-agent-traces' },
    { slug: 'docs/governance/hub/trace-object' },
  ]),
]);

const agentInstructionsDeploy = group('Deploy the PIG trace analyzer', [
  { label: 'Overview', slug: 'docs/governance/deploy' },
  group('Plan the deployment', [
    { slug: 'docs/governance/deploy/compute-and-sizing' },
    { slug: 'docs/governance/deploy/postgresql' },
    { slug: 'docs/governance/deploy/object-storage' },
    { slug: 'docs/governance/deploy/networking-and-identity' },
    { slug: 'docs/governance/deploy/model-providers' },
  ]),
  group('Install', [
    { slug: 'docs/governance/deploy/install-with-helm' },
    { slug: 'docs/governance/deploy/aws' },
    { slug: 'docs/governance/deploy/azure' },
    { slug: 'docs/governance/deploy/google-cloud' },
  ]),
  group('Operate the analyzer', [
    { slug: 'docs/governance/deploy/verify' },
    { slug: 'docs/governance/deploy/updates-and-recovery' },
    { slug: 'docs/governance/deploy/observability' },
    { slug: 'docs/governance/deploy/gitops' },
  ]),
  group('Look up deployment settings', [
    { slug: 'docs/governance/deploy/configuration-reference' },
    { slug: 'docs/governance/deploy/manual-helm' },
    { slug: 'docs/governance/deploy/manual-helm-reference' },
  ]),
]);

// The ia-tree has one section, "Act on findings", inside the category of the
// same name. It's flattened here so the nav doesn't repeat the label.
const agentInstructionsFindings = group('Act on findings', [
  { label: 'Overview', slug: 'docs/governance/findings' },
  { slug: 'docs/governance/findings/understand' },
  { slug: 'docs/governance/findings/remediate' },
]);

const agentInstructionsChangelog: SidebarItem = { label: 'See what changed in PIG', link: '/changelog/pig' };

const agentInstructionsItems: SidebarItem[] = [
  agentInstructionsHome,
  agentInstructionsGetStarted,
  agentInstructionsSetUp,
  agentInstructionsDeploy,
  agentInstructionsFindings,
  agentInstructionsChangelog,
];

// ---------------------------------------------------------------------------
// Topics
// ---------------------------------------------------------------------------

/**
 * Visible docs pages deliberately left out of the nav, as slug globs, each
 * with its reason. They render with the Promptless for Docs sidebar.
 */
export const OFF_NAV_PAGES: ReadonlyArray<{ slug: string; reason: string }> = [];

/** The two product topics for `starlight-sidebar-topics`. */
export function docsSidebarTopics(apiReference: SidebarItem[]) {
  return [
    {
      id: DOCS_PRODUCTS[0].id,
      label: DOCS_PRODUCTS[0].label,
      link: DOCS_PRODUCTS[0].href,
      items: forDocsItems(apiReference),
    },
    {
      id: DOCS_PRODUCTS[1].id,
      label: DOCS_PRODUCTS[1].label,
      link: DOCS_PRODUCTS[1].href,
      ...(DOCS_PRODUCTS[1].badge ? { badge: { text: DOCS_PRODUCTS[1].badge, variant: 'note' as const } } : {}),
      items: agentInstructionsItems,
    },
  ];
}

/** `starlight-sidebar-topics` options: which off-nav pages belong to a topic, and which pages have none. */
export const docsSidebarTopicsOptions = {
  topics: {
    // Pages outside the nav that still render with the Promptless for Docs
    // sidebar: hidden pages, the generated OpenAPI pages (which the topic
    // can't discover from the sidebar config), and any OFF_NAV_PAGES.
    for_docs: [
      // The customer referral program: live, linked directly, out of the nav.
      '/docs/for-docs/referral-program',
      // Hidden while only staff features use it.
      '/docs/for-docs/audit/model-provider-keys',
      '/docs/for-docs/automate/api',
      '/docs/for-docs/automate/api/**/*',
    ],
  },
  // The non-docs surface (marketing homepage, pricing, blog, changelog, etc.)
  // and the utility pages under /docs have no docs topic (ADR 0002). Excluding
  // them keeps their sidebar-less rendering. Redirect stubs are static HTML and
  // never reach this middleware.
  exclude: [
    '/',
    '/pricing',
    '/solutions/**/*',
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
    '/docs/media-kit',
    '/use-cases',
    '/use-cases/**/*',
    '/blog',
    '/blog/**/*',
    '/changelog',
    '/changelog/**/*',
    '/customers',
    '/customers/**/*',
  ],
};
