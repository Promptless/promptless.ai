/**
 * Icons for the top-level docs nav entries (src/lib/docs-sidebar.ts), keyed
 * by nav label. Each value is a Lucide icon from `lucide-static`, named as on
 * https://lucide.dev/icons in the comment beside it. To swap one, import a
 * different icon here. Child entries have no icon.
 *
 * Starlight doesn't let a sidebar group carry attributes, so
 * `docsSidebarIconCss` matches each entry by its position in the rendered nav
 * and draws the icon as a CSS mask. The icon's size, placement and color live
 * in src/styles/custom.css. tests/unit/docs-sidebar.spec.ts checks that every
 * top-level entry has an icon and every icon has an entry.
 */
import {
  Clock3,
  CloudUpload,
  FileDiff,
  FolderGit2,
  Globe,
  GraduationCap,
  Home,
  Lightbulb,
  Plug,
  Rocket,
  Server,
  ShieldCheck,
  TrendingUp,
  Workflow,
} from 'lucide-static';

export const DOCS_SIDEBAR_ICONS: Readonly<Record<string, string>> = {
  // Promptless for Docs
  Welcome: Home, // house
  'Get started with Promptless': Rocket, // rocket
  'Connect your docs and tools': Plug, // plug
  'Review and tune suggestions': FileDiff, // file-diff
  'Teach Promptless your docs': GraduationCap, // graduation-cap
  'Automate with agents and the API': Workflow, // workflow
  'Improve your docs set': TrendingUp, // trending-up
  'Run your docs on Starport': Globe, // globe
  'Self-host Promptless for Docs': Server, // server
  'See what changed in Promptless for Docs': Clock3, // clock-3, as on the Changelog tab
  // Promptless Instruction Governance
  'Promptless Instruction Governance': Home, // house, as on Welcome
  'Get started with PIG': Lightbulb, // lightbulb
  'Set up an Instruction Hub': FolderGit2, // folder-git-2
  'Deploy the PIG trace analyzer': CloudUpload, // cloud-upload
  'Act on findings': ShieldCheck, // shield-check
  'See what changed in PIG': Clock3, // clock-3
};

function svgDataUri(svg: string): string {
  const compact = svg.replace(/\s*\n\s*/g, ' ').replace(/ class="[^"]*"/, '').trim();
  return `url("data:image/svg+xml,${encodeURIComponent(compact)}")`;
}

/**
 * CSS that gives each top-level nav entry its icon. `labels` are the labels of
 * the rendered top-level entries, in order. Entries without an icon get none.
 */
export function docsSidebarIconCss(labels: readonly string[]): string {
  return labels
    .map((label, index) => {
      const svg = DOCS_SIDEBAR_ICONS[label];
      if (!svg) return '';
      const li = `.sidebar-content .top-level > li:nth-child(${index + 1})`;
      return `${li} > a[href]::before, ${li} > details > summary .group-label::before { content: ''; mask-image: ${svgDataUri(svg)}; }`;
    })
    .filter(Boolean)
    .join('\n');
}
