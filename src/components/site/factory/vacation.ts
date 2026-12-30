// The drawings behind "Take a real vacation": the same beach twice, and the same person's first day back twice.
import { left, line, rect, slide } from './drawing';
import { COLOR } from './surfaces';

const SKIN = '#8A5638';
const HAIR = '#1E1730';
const JEANS = COLOR.deepBlue;
const SKY = '#CFE0FF';

const circle = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;

/** Wider than the drawing, so it reaches both edges of any postcard. */
const floor = (y: number) => rect(-200, y, 940, 60, COLOR.lavender);

const CHAIR = line('M-52 2L-8-44M58 2L46-44', COLOR.navy, 7) + line('M-98-112L-22-42H78', COLOR.navy, 9) + line('M-92-108L-22-46H72', COLOR.white, 6);

/** Leaning back with a hat and a drink. */
const resting =
  line('M-12-62L40-86L82-54', JEANS, 24) + line('M82-54L94-60', SKIN, 13) + line('M-66-100L-16-64', COLOR.coral, 36) + line('M-84-124L-74-112', SKIN, 15) +
  circle(-91, -138, 20, SKIN) + line('M-104-124Q-112-136-108-148', HAIR, 8) +
  `<ellipse cx="-93" cy="-152" rx="36" ry="7" fill="${COLOR.yellow}" transform="rotate(-14 -93 -152)"/>` + shape('M-114-152Q-112-176-94-176Q-76-174-75-160Z', COLOR.yellow) + line('M-112-153L-77-160', COLOR.coral, 6) +
  shape('M-90-146L-71-150L-72-138Q-80-132-88-138Z', COLOR.navy) + line('M-84-129Q-78-126-74-131', COLOR.white, 3) +
  line('M-62-96L-28-84L-2-100', COLOR.coral, 13) + circle(0, -102, 8, SKIN) +
  line('M8-128L16-150', COLOR.coral, 4) + shape('M-8-130H18L13-98H-3Z', COLOR.white) + shape('M-6.500-120H16.500L13-98H-3Z', COLOR.yellow);

/** Hunched over a phone that keeps buzzing. */
const working =
  line('M-4-60H44L50-8', JEANS, 24) + line('M50-4H64', SKIN, 13) + line('M-4-66Q-14-100 6-116', COLOR.coral, 36) + line('M14-128L18-124', SKIN, 15) +
  circle(26, -142, 20, SKIN) + shape('M8-132Q-2-166 28-166Q44-164 46-152Q30-150 24-140Q16-128 8-132Z', HAIR) +
  line('M32-129Q37-133 42-130', COLOR.white, 3) + line('M8-108L30-84L56-98', COLOR.coral, 13) + circle(58, -99, 8, SKIN) +
  `<g class="is-buzzing"><rect x="58" y="-126" width="13" height="30" rx="3.5" fill="${COLOR.navy}" transform="rotate(16 64 -111)"/></g>`;

const BOATS = ['Split a payment', 'The new checkout', 'Pay with a gift card', 'Refund part of an order', 'Send a receipt'];
/** How far apart the boats are, and how far they sail before the line of them looks the same again. */
const APART = 210;
export const SAILS = BOATS.length * APART;

/** Pages that shipped, folded into paper boats. */
const fleet = [...BOATS, ...BOATS]
  .map((page, i) =>
    slide(i * APART + 60, 446,
      `<g class="is-bobbing" style="animation-delay:${-(i % BOATS.length) * 0.9}s">${shape('M0-50L26-10H-26Z', COLOR.white)}${shape('M0-50L26-10H0Z', COLOR.lavender)}${shape('M-46-14L0-4L46-14L28 12H-28Z', COLOR.white)}${shape('M0-4L46-14L28 12H0Z', COLOR.pale)}</g>` +
      `<text y="36" text-anchor="middle" fill="${COLOR.white}" font-size="16" font-weight="600">${page}</text>`)
  )
  .join('');

/** The beach, 540 by 600. Only someone who can look up sees the boats. */
export const beach = (rests: boolean): string =>
  rect(0, 0, 540, 600, SKY) + `<circle class="is-rising" cx="452" cy="92" r="52" fill="${COLOR.yellow}"/>` + rect(0, 408, 540, 120, COLOR.blue) +
  (rests ? `<g class="is-sailing">${fleet}</g>` : '') +
  shape('M0 506Q130 484 270 500T540 494V600H0Z', '#FFE4A1') +
  slide(238, 578, CHAIR + (rests ? resting : working));

const SHIFT = [0, 7, -5, 4, -8, 2, 6, -3];
/** A pile of docs updates that lands on the desk. */
const pile = (x: number, bottom: number, sheets: number, order: number) =>
  `<g class="is-loop is-landing-${order}">${Array.from({ length: sheets }, (_, i) => {
    const at = x + SHIFT[i % SHIFT.length];
    const y = bottom - 17 * (i + 1);
    return rect(at, y, 112, 15, i % 2 ? COLOR.pale : COLOR.white, 3) + line(`M${at + 10} ${y + 7.5}h${[58, 74, 44, 66][i % 4]}`, COLOR.lavender, 3);
  }).join('')}</g>`;

/** The first day back without a factory, 540 by 412. */
export const buried = (): string =>
  floor(372) +
  line('M214 292Q214 246 270 246Q326 246 326 292', COLOR.coral, 40) + rect(226, 250, 88, 48, COLOR.coral) + line('M270 236V252', SKIN, 26) +
  circle(270, 194, 36, SKIN) + shape('M234 196Q226 142 274 146Q310 146 308 188Q290 166 262 172Q244 176 234 196Z', HAIR) +
  circle(258, 196, 4, COLOR.navy) + circle(284, 196, 4, COLOR.navy) + line('M260 216Q271 208 282 216', COLOR.white, 4.5) +
  pile(78, 296, 6, 0) + pile(356, 296, 5, 1) + pile(84, 194, 6, 2) + pile(350, 211, 6, 3) +
  rect(40, 296, 460, 18, COLOR.navy, 6) + line('M80 314V384M460 314V384', COLOR.navy, 12);

/** What was saved for the writer: the factory's own ideas, and the big updates. */
export const BOARD = [
  { title: 'Make the factory better', color: COLOR.blue, items: ['Test our guides every night', 'Catch old product names'] },
  { title: 'Plan the March launch', color: COLOR.yellow, items: ['Write the new setup guide', 'Launch our docs in Brazil'] },
];

const board =
  `<rect x="190" y="16" width="338" height="270" rx="14" fill="${COLOR.white}" stroke="${COLOR.navy}" stroke-width="7"/>` +
  BOARD.map(({ title, color, items }, group) => {
    const top = 60 + group * 126;
    return `<g class="is-display">${left(title, 216, top, 26.5, COLOR.navy, 800)}</g>` +
      items.map((item, i) => `<g class="is-loop is-line-${group * 2 + i}">${circle(225, top + 27 + i * 34, 8, color)}${left(item, 243, top + 34 + i * 34, 20, COLOR.navy, 600)}</g>`).join('');
  }).join('');

const writer =
  line('M88 252V376M128 252V376', JEANS, 32) + line('M86 386H100M126 386H140', SKIN, 14) +
  line('M108 156V240', COLOR.coral, 66) + line('M112 116V136', SKIN, 22) + line('M82 160L50 206L78 240', COLOR.coral, 20) + circle(80, 242, 11, SKIN) +
  `<g class="is-writing">${line('M134 156L166 144L190 114', COLOR.coral, 20)}${circle(194, 108, 11, SKIN)}${line('M196 104L208 84', COLOR.navy, 8)}</g>` +
  circle(112, 82, 36, SKIN) + shape('M80 98Q62 40 112 38Q146 38 148 68Q124 62 104 70Q92 82 80 98Z', HAIR) +
  circle(120, 86, 4, COLOR.navy) + circle(140, 86, 4, COLOR.navy) + line('M116 101Q128 111 139 101', COLOR.white, 4.5);

const listeners =
  shape('M268 412V372Q268 336 320 336Q372 336 372 372V412Z', COLOR.yellow) + line('M320 322V340', '#E9B08C', 22) + circle(320, 300, 31, '#E9B08C') + shape('M288 304Q284 264 320 264Q356 264 352 304Q340 322 320 322Q300 322 288 304Z', '#A5532E') +
  shape('M396 412V374Q396 338 448 338Q500 338 500 374V412Z', COLOR.periwinkle) + shape('M414 372V300Q414 264 448 264Q482 264 482 300V372Q448 384 414 372Z', '#2B2140');

/** The first day back with a factory, 540 by 440. */
export const leading = (): string => floor(400) + board + slide(-12, 28, writer) + slide(-14, 38, listeners);
