// Two pyramids with the same rows. Lauren Tan's shows what stands between a code change and human review. Ours starts as a
// pile of updates waiting for a person, and gets the same rows for docs. Pyramids.astro moves the parts.
import { line, n, rand, type } from './drawing';
import { COLOR } from './surfaces';

const ROWS = [86, 82, 86, 84, 118];
const TOP = 5;
const HALF = 278;
const MID = 284;
const TIP = TOP + ROWS.reduce((a, b) => a + b);
export const SIZE = { width: MID * 2, height: TIP + 7 };

const top = (row: number) => TOP + ROWS.slice(0, row).reduce((a, b) => a + b, 0);
const half = (y: number) => (HALF * (TIP - y)) / (TIP - TOP);

/** Her words, in her order. */
const HERS = [
  { name: 'codebase', size: 34, note: '(good api design, architecture, refactoring)' },
  { name: 'static analysis', size: 32, note: '(lints, types, compilers, tests, ci)' },
  { name: 'verification', size: 30, note: '(formal, runtime)' },
  { name: 'prose', size: 29, note: '(rules, skills, AGENTS.md)' },
];
const OURS = [
  { name: 'Existing docs', size: 35, note: 'Your content strategy and readers', fill: COLOR.blue, ink: COLOR.white },
  { name: 'Static checks', size: 33, note: 'Your terms, style and links', fill: COLOR.periwinkle, ink: COLOR.navy },
  { name: 'Doc tests', size: 32, note: 'Every step, tried out', fill: COLOR.yellow, ink: COLOR.navy },
  { name: 'Agent Lens', size: 27, note: 'Real user tasks', fill: COLOR.lavender, ink: COLOR.navy },
];

const row = (i: number, name: string, size: number, note: string, noteSize: number, ink: string) => {
  // The narrow last row has more room near its top.
  const y = top(i) + ROWS[i] / 2 - (i < 3 ? 0 : 6);
  return `<g class="pl-pyr-name is-${i}">${type(name, MID, y + 3, size, ink, { weight: 600 })}</g><g class="pl-pyr-note">${type(note, MID, y + (i < 3 ? 27 : 24), noteSize, ink, { weight: 600 })}</g>`;
};
/** The words in the tip. They are too small to read there on a phone, so they stand beside it instead. */
const review = (first: string, second: string, ink: string, outside: string) =>
  `<g class="pl-pyr-inside">${type(first, MID, top(4) + 33, 21, ink, { weight: 600 })}${type(second, MID, top(4) + 53, 21, ink, { weight: 600 })}</g><g class="pl-pyr-outside">${type(`${first} ${second}`, MID + 66, top(4) + 62, 32, outside, { anchor: 'start', weight: 600 })}</g>`;

export const software = () =>
  line(`M${MID - HALF} ${TOP}H${MID + HALF}L${MID} ${TIP}Z${[1, 2, 3, 4].map((i) => `M${n(MID - half(top(i)))} ${top(i)}H${n(MID + half(top(i)))}`).join('')}`, COLOR.pale, 3.5)
  + HERS.map(({ name, size, note }, i) => row(i, name, size, note, i < 3 ? 15 : 11.5, COLOR.pale)).join('')
  + review('human', 'review', COLOR.pale, COLOR.pale);

const slab = (a: number, b: number, fill: string) =>
  `<path d="M${n(MID - half(a) + 7)} ${a}H${n(MID + half(a) - 7)}L${n(MID + half(b) - 7)} ${b}H${n(MID - half(b) + 7)}Z" fill="${fill}" stroke="${fill}" stroke-width="9" stroke-linejoin="round"/>`;
const PAGE = `<symbol id="pl-pyr-page" viewBox="-20 -24 40 48"><path d="M-17-21H7L17-11V21H-17Z" fill="${COLOR.white}" stroke="${COLOR.navy}" stroke-width="2.5" stroke-linejoin="round"/>${line('M-10-5H9M-10 3H9M-10 11H1', COLOR.periwinkle, 3)}</symbol>`;

/** The updates that wait at the height of a row until it lands on them. */
const pile = (i: number) =>
  [14, 41, 68]
    .map((down, line) => {
      const y = top(i) + down;
      const room = half(y + 12) - 19;
      const count = Math.max(2, Math.floor((2 * room) / 31) + 1);
      return Array.from({ length: count }, (_, k) => {
        const seed = i * 97 + line * 31 + k * 7;
        const x = MID - room + (2 * room * k) / (count - 1) + (rand(seed + 1) - 0.5) * 8;
        return `<use href="#pl-pyr-page" x="-20" y="-24" width="40" height="48" transform="translate(${n(x)} ${n(y + (rand(seed + 2) - 0.5) * 8)}) rotate(${n((rand(seed + 3) - 0.5) * 48)})"/>`;
      }).join('');
    })
    .join('');

const step = (name: string, i: number, body: string) => `<g class="pl-pyr-${name}" style="--i:${i}">${body}</g>`;
/** `gap` is how far to the left her pyramid stands, for the dots that join the rows. */
export const docs = (gap: number) => {
  const a = top(4) + 7;
  const arrow = line('M147 398H215M202 386L215 398L202 410', COLOR.yellow, 5);
  const words = (first: string, second: string, x: number, size: number, anchor: 'start' | 'end') => type(first, x, 393, size, COLOR.white, { anchor, weight: 600 }) + type(second, x, 393 + size * 1.24, size, COLOR.white, { anchor, weight: 600 });
  return (
    PAGE
    + `<g class="pl-pyr-was">${line(`M${MID - HALF} ${TOP}L${MID} ${TIP}L${MID + HALF} ${TOP}`, COLOR.periwinkle, 4)}</g>`
    + OURS.map((_, i) => step('pile', i, pile(i))).join('')
    + `<g class="pl-pyr-beside">${OURS.map((_, i) => step('tie', i, line(`M${n(half(top(i) + ROWS[i] / 2) + MID - gap + 16)} ${top(i) + ROWS[i] / 2}H${n(MID - half(top(i) + ROWS[i] / 2) - 20)}`, COLOR.periwinkle, 4, ' stroke-dasharray="0.1 13"'))).join('')}</g>`
    + OURS.map(({ name, size, note, fill, ink }, i) => step('slab', i, slab(top(i) + 7, top(i + 1) - 7, fill) + row(i, name, size, note, i < 3 ? 18 : 16, ink))).join('')
    + `<path d="M${n(MID - half(a) + 8)} ${a}H${n(MID + half(a) - 8)}L${MID} ${TIP - 14}Z" fill="${COLOR.white}" stroke="${COLOR.white}" stroke-width="9" stroke-linejoin="round"/>`
    + review('Human', 'review', COLOR.navy, COLOR.white)
    + `<g class="pl-pyr-beside">${arrow}<g class="pl-pyr-was">${words('Every update', 'waits here', 131, 26, 'end')}</g><g class="pl-pyr-now">${type('5–20%', -40, 417, 58, COLOR.yellow, { anchor: 'end', weight: 550 })}${words('of doc updates still', 'go to a person', -28, 18, 'start')}</g></g>`
  );
};
