// The places in the picture at the top of the homepage, as percentages of it: x is the middle, y the top. `wide` is the
// picture for most windows and `tall` the one for phones and other tall ones. They come from the 3D scene, so a new picture needs new numbers.

export type SpotId = 'team' | 'funnel' | 'strategy' | 'checks' | 'tests' | 'lens' | 'out' | 'held';

interface Place {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A tool in a note. `size` is how wide its logo is inside a white circle, since the files leave different amounts of room. */
interface Logo {
  name: string;
  src: string;
  size: string;
}

/** A place a visitor can point at to find out what happens there, the team first, and then in the order an update gets to them. */
interface Spot {
  id: SpotId;
  title: string;
  words: string;
  logos?: Logo[];
  wide: Place;
  tall: Place;
}

/** Some of what a factory can listen to: first what connects in the product, then what comes in through the API. */
const SIGNALS: Logo[] = [
  { name: 'GitHub', src: '/site/logos/toolchain/github.svg', size: '66%' },
  { name: 'Slack', src: '/site/logos/toolchain/slack.svg', size: '58%' },
  { name: 'Jira', src: '/site/logos/toolchain/jira.svg', size: '58%' },
  { name: 'Notion', src: '/site/logos/toolchain/notion.svg', size: '58%' },
  { name: 'Linear', src: '/site/logos/toolchain/linear.svg', size: '58%' },
  { name: 'Claude', src: '/agent-score/agents/claude.png', size: '64%' },
  { name: 'Zoom', src: '/site/logos/signals/zoom.svg', size: '100%' },
  { name: 'Intercom', src: '/site/logos/signals/intercom.svg', size: '58%' },
  { name: 'PostHog', src: '/site/logos/signals/posthog.svg', size: '64%' },
  { name: 'Datadog', src: '/site/logos/signals/datadog.svg', size: '68%' },
];

export const SPOTS: Spot[] = [
  { id: 'team', title: 'Your team', words: 'Govern the factory and set controls relevant to your team.', wide: { x: 63.73, y: 60.86, w: 22.7, h: 12.2 }, tall: { x: 51.5, y: 52.6, w: 51, h: 14 } },
  { id: 'funnel', title: 'Signals', words: 'PRs, Slack threads, meeting\u00a0transcripts, session traces, and more.', logos: SIGNALS, wide: { x: 40.3, y: 69.4, w: 5.6, h: 8 }, tall: { x: 6.25, y: 64, w: 12.5, h: 15.2 } },
  { id: 'strategy', title: 'Content strategy alignment', words: 'Every draft starts with an understanding of your audiences, personas, and user journeys.', wide: { x: 47.36, y: 76.4, w: 5.8, h: 10.2 }, tall: { x: 19.27, y: 68.6, w: 11, h: 10.6 } },
  { id: 'checks', title: 'Static checks', words: 'Your term base, links, and style get checked on every update.', wide: { x: 53.89, y: 76.4, w: 5.8, h: 10.2 }, tall: { x: 32.29, y: 68.6, w: 11.3, h: 10.6 } },
  { id: 'tests', title: 'Doc tests', words: 'Procedures get deterministically tested, and the factory writes the tests.', wide: { x: 60.56, y: 76.4, w: 5.9, h: 10.2 }, tall: { x: 45.52, y: 68.6, w: 11.5, h: 10.6 } },
  { id: 'lens', title: 'Agent Lens', words: 'Your factory builds evals to test if agents can actually follow your documentation to complete critical journeys.', wide: { x: 67.36, y: 76.4, w: 6, h: 10.2 }, tall: { x: 58.96, y: 68.6, w: 11.7, h: 10.6 } },
  { id: 'out', title: 'Any docs surface', words: 'Customer-facing docs, internal\u00a0docs, or agent instructions.', wide: { x: 80.1, y: 76.4, w: 11.5, h: 10.2 }, tall: { x: 84.6, y: 68.6, w: 23.8, h: 10.6 } },
  { id: 'held', title: 'Review controls', words: 'You set the rules for what Promptless holds for your team’s review.', wide: { x: 35.56, y: 85.6, w: 7, h: 13.2 }, tall: { x: 37, y: 78.7, w: 15, h: 13 } },
];
