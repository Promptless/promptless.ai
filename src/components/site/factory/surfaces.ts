/** The kinds of content a Docs Factory maintains. The homepage shows the factory making one of them at a time. */
export type SurfaceId = 'docs' | 'internal' | 'agents';

/** A pipe into the factory: something it watches, and the pipe's color. */
export interface Signal {
  label: string;
  fill: string;
}

export interface Surface {
  id: SurfaceId;
  name: string;
  description: string;
  owner: string;
  /** Where the card goes. A surface with no page yet has no link. */
  link?: { href: string; label: string };
  watches: Signal[];
  publishesTo: string;
  /** The billboard on the factory roof: a figure and the short lines beside it. */
  billboard: { figure: string; lines: string[] };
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
  coral: '#FF7D5C',
  yellow: '#FFD057',
  white: '#FFFFFF',
} as const;

const DOCS_BILLBOARD: Surface['billboard'] = {
  figure: '80–95%',
  lines: ['of docs updates merge', 'with no human review', 'once every layer', 'is in place'],
};

const PULL_REQUESTS: Signal = { label: 'Pull requests', fill: COLOR.white };
const SLACK_THREADS: Signal = { label: 'Slack threads', fill: COLOR.yellow };
const TICKETS: Signal = { label: 'Tickets', fill: COLOR.coral };

export const SURFACES: Surface[] = [
  {
    id: 'docs',
    name: 'Customer-facing docs',
    description: 'Promptless suggests doc updates when your product changes.',
    owner: 'For the docs lead',
    link: { href: '#docs', label: 'See it at work' },
    watches: [PULL_REQUESTS, SLACK_THREADS, TICKETS],
    publishesTo: 'Your docs platform, by pull request or direct deploy.',
    billboard: DOCS_BILLBOARD,
    page: { paper: COLOR.white, ink: COLOR.lavender },
  },
  {
    id: 'internal',
    name: 'Internal docs',
    description: 'Your team wiki, kept current from product changes and from the decisions made in meetings.',
    owner: 'For whoever runs the wiki',
    watches: [PULL_REQUESTS, SLACK_THREADS, TICKETS, { label: 'Meetings and decisions', fill: COLOR.lavender }],
    publishesTo: 'Your team wiki.',
    billboard: DOCS_BILLBOARD,
    page: { paper: COLOR.yellow, ink: COLOR.white },
  },
  {
    id: 'agents',
    name: 'Agent instructions',
    description: 'Skills, Subagents, Hooks, and AGENTS.md, improved with every session trace across your agent fleet.',
    owner: 'For the engineering or AI platform lead',
    link: { href: '/solutions/agent-instructions', label: 'See the solution' },
    watches: [{ label: 'Session traces', fill: COLOR.white }],
    publishesTo: 'Instruction Hub, with plugins for Claude Code and Codex.',
    billboard: { figure: '42%', lines: ['fewer human interruptions,', 'a typical improvement', 'after 30 days'] },
    page: { paper: COLOR.coral, ink: '#FFE3DA' },
  },
];
