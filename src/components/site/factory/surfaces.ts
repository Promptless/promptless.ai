/** The kinds of content a Docs Factory maintains. The homepage shows the factory making one of them at a time. */
export type SurfaceId = 'docs' | 'internal' | 'agents';

/** Something the factory watches, the color it runs through a pipe in, and its icon (a path in a 20 by 20 box). */
export interface Signal {
  label: string;
  fill: string;
  ink: string;
  icon: string;
}

/** A tool the content lives in, or an agent that reads it, and how wide its logo is inside a white circle. */
export interface Tool {
  name: string;
  src: string;
  width: string;
}

export interface Surface {
  id: SurfaceId;
  name: string;
  description: string;
  tools: Tool[];
  /** Where the card goes. A surface with no page yet has no link. */
  link?: { href: string; label: string };
  /** Page and ink colors of the content on the belt. */
  page: { paper: string; ink: string };
}

/** Flat poster colors, shared by the drawings and the sections around them. */
export const COLOR = {
  blue: '#506AEA',
  deepBlue: '#3E55D0',
  navy: '#141C54',
  /** The ground under the factory, and the shadowed legs of its pipes. */
  night: '#0C1136',
  shade: '#2A3789',
  pale: '#E7EFFF',
  lavender: '#AFC0FF',
  periwinkle: '#8094F6',
  coral: '#FF7D5C',
  yellow: '#FFD057',
  white: '#FFFFFF',
} as const;

/** The same colors as CSS variables, for the sections around the drawings. */
export const COLOR_VARS = {
  '--fac-blue': COLOR.blue,
  '--fac-navy': COLOR.navy,
  '--fac-night': COLOR.night,
  '--fac-pale': COLOR.pale,
  '--fac-lavender': COLOR.lavender,
  '--fac-coral': COLOR.coral,
  '--fac-yellow': COLOR.yellow,
  '--fac-white': COLOR.white,
};

/** What the factory watches, whatever it is making. The pipes take turns carrying these. */
export const SIGNALS: Signal[] = [
  { label: 'Pull requests', fill: COLOR.white, ink: COLOR.navy, icon: 'M5 7v6M5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM15 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM15 13V8q0-3-3-3H9.5M11.5 2.5 9 5l2.5 2.5' },
  { label: 'Slack threads', fill: COLOR.yellow, ink: COLOR.navy, icon: 'M3 4h14v10H9l-4 3.5V14H3ZM6.5 9h7' },
  { label: 'Tickets', fill: COLOR.coral, ink: COLOR.navy, icon: 'M2.5 5h15v3.2a1.8 1.8 0 0 0 0 3.6V15h-15v-3.2a1.8 1.8 0 0 0 0-3.6ZM12 5.5v9' },
  { label: 'Meetings', fill: COLOR.lavender, ink: COLOR.navy, icon: 'M10 2.5a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-5 0V5A2.5 2.5 0 0 1 10 2.5ZM4.5 9a5.5 5.5 0 0 0 11 0M10 14.5v3' },
  { label: 'Session traces', fill: COLOR.blue, ink: COLOR.white, icon: 'M2.5 3.5h15v13h-15ZM6 8l2.5 2.2L6 12.5M10.5 12.5H14' },
];

export const SURFACES: Surface[] = [
  {
    id: 'docs',
    name: 'Customer-facing docs',
    description: 'What your customers read.',
    tools: [
      { name: 'Mintlify', src: '/site/logos/toolchain/mintlify.svg', width: '66%' },
      { name: 'GitBook', src: '/site/logos/toolchain/gitbook.svg', width: '62%' },
      { name: 'ReadMe', src: '/site/logos/toolchain/readme.svg', width: '58%' },
      { name: 'Docusaurus', src: '/site/logos/toolchain/docusaurus.svg', width: '66%' },
      { name: 'Fern', src: '/site/logos/toolchain/fern.svg', width: '56%' },
    ],
    link: { href: '#docs', label: 'See a real update' },
    page: { paper: COLOR.white, ink: COLOR.lavender },
  },
  {
    id: 'internal',
    name: 'Internal wikis',
    description: 'What your team reads.',
    tools: [
      { name: 'Notion', src: '/site/logos/toolchain/notion.svg', width: '58%' },
      { name: 'Confluence', src: '/site/logos/toolchain/confluence.svg', width: '56%' },
      { name: 'Google Drive', src: '/assets/google-drive-logo.svg', width: '60%' },
      { name: 'GitHub', src: '/site/logos/toolchain/github.svg', width: '66%' },
    ],
    page: { paper: COLOR.yellow, ink: COLOR.white },
  },
  {
    id: 'agents',
    name: 'Agent instructions',
    description: 'What your agents read.',
    tools: [
      { name: 'Claude', src: '/agent-score/agents/claude.png', width: '62%' },
      { name: 'Codex', src: '/agent-score/agents/codex.png', width: '92%' },
      { name: 'Cursor', src: '/site/logos/agents/agent-cursor.png', width: '60%' },
      { name: 'Gemini', src: '/agent-score/agents/gemini.png', width: '66%' },
      { name: 'Devin', src: '/site/logos/agents/agent-devin.png', width: '62%' },
    ],
    link: { href: '/solutions/agent-instructions', label: 'See the solution' },
    page: { paper: COLOR.coral, ink: '#FFE3DA' },
  },
];

export type CheckId = 'style' | 'terms' | 'tests' | 'evals';

interface Check {
  id: CheckId;
  label: string;
  /** For phones, where there is less room. */
  short?: string;
  /** When the factory is making agent instructions. */
  forAgents?: string;
  fill: string;
}

/** The checks on the belt in the drawing, in the order an update passes them. Each one adds a level of confidence. */
export const CHECKS: Check[] = [
  { id: 'style', label: 'Links and style', short: 'Links', fill: COLOR.coral },
  { id: 'terms', label: 'Term base', fill: COLOR.yellow },
  { id: 'tests', label: 'Doc tests', short: 'Tests', forAgents: 'Tests', fill: COLOR.deepBlue },
  { id: 'evals', label: 'Evals', fill: COLOR.periwinkle },
];

/** The size of the machines for those checks. Each stands on one slab for every check before it. */
export const MACHINE = { width: 80, head: 70, slab: 20 } as const;
