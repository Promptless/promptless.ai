/** The kinds of content a Docs Factory maintains. */
export type SurfaceId = 'docs' | 'internal' | 'agents';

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
  /** An example further down the page. */
  link?: { href: string; label: string };
}

/** The colors in the drawings. src/styles/looks.css sets them for each color scheme. */
export const COLOR = {
  blue: 'var(--fac-blue)',
  navy: 'var(--fac-navy)',
  cream: 'var(--fac-cream)',
  pale: 'var(--fac-pale)',
  sky: 'var(--fac-sky)',
  water: 'var(--fac-water)',
  coral: 'var(--fac-coral)',
  yellow: 'var(--fac-yellow)',
  white: 'var(--fac-white)',
} as const;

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
  },
];
