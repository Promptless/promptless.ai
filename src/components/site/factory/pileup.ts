// Every docs update waits for a person, so they back up in a funnel behind human review. Then the layers of a Docs Factory
// slide in from the top down, and each one clears the updates at its level. After that the factory keeps running: most
// updates come out merged, and about one in eight stops at human review first.
import { COLOR } from './surfaces';
import { around, clamp, clip, line, merged, mix, n, part, rand, ring, slide, smooth, type } from './drawing';

/** The same drawing is wide and flat on a desktop, and tall with bigger words on a phone. */
export interface Layout {
  width: number;
  height: number;
  top: number;
  rows: number[];
  names: number[];
  notes: boolean;
}
export const WIDE: Layout = { width: 1200, height: 540, top: 62, rows: [80, 78, 108, 82, 112], names: [45, 42, 42, 38, 25], notes: true };
export const TALL: Layout = { width: 900, height: 728, top: 72, rows: [104, 100, 106, 100, 226], names: [66, 64, 62, 56, 46], notes: false };

const LAYERS = [
  { name: 'Existing docs', notes: ['content strategy, personas, user journeys'], fill: COLOR.blue, ink: COLOR.white },
  { name: 'Static checks', notes: ['terminology, templates, style guide, link validation'], fill: COLOR.periwinkle, ink: COLOR.navy },
  { name: 'Doc tests', notes: ['procedure testing, code sample testing,', 'claims pinned to source'], fill: COLOR.yellow, ink: COLOR.navy },
  { name: 'Agent Lens', notes: ['evals on real user tasks'], fill: COLOR.lavender, ink: COLOR.navy },
];

// When things happen, in seconds.
const POUR = 0.2;
const FILL = 3;
const STACK = 6.4;
const EVERY = 0.66;
const SHOVE = 0.32;
const FULL = STACK + LAYERS.length * EVERY;
const RUN = FULL + 2.2;
/** The moments the words around the drawing wait for. */
export const WHEN = { waits: 1.7, sweep: 5.4, swept: 5.95, trusted: FULL + 0.1, few: FULL + 0.9, ours: FULL + 1.7 };
export const REST = RUN + 7.05;

export interface View {
  /** How far the section reaches from the middle of the drawing, so that things come in from its real edges. */
  reach: number;
  /** Where the edge of the navy ground is. It comes down over the pale one. */
  edge: number;
}

export function pileUp({ width, top, rows, names, notes }: Layout) {
  const mid = width / 2;
  const HALF = 416;
  const tip = top + rows.reduce((a, b) => a + b);
  const rowTop = (i: number) => top + rows.slice(0, i).reduce((a, b) => a + b, 0);
  const half = (y: number) => (HALF * (tip - y)) / (tip - top);
  const neck = rowTop(4);

  /** An update to the docs, with the mark of a merge once a layer has cleared it. */
  const page = (x: number, y: number, turn = 0, done = false, size = 1) =>
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${size})"><path d="M-22-28H9L22-15V28H-22Z" fill="${COLOR.white}" stroke="${COLOR.navy}" stroke-width="3" stroke-linejoin="round"/><path d="M9-28V-15H22M-13-7H12M-13 4H12M-13 15H2" fill="none" stroke="${COLOR.periwinkle}" stroke-width="4" stroke-linecap="round"/>${done ? merged(18, 24, 16) : ''}</g>`;

  /** One of our layers: a flat slab with rounded corners, and a little light when work passes through it. */
  const slab = (i: number, glow = 0) => {
    const { name, notes: small, fill, ink } = LAYERS[i];
    const a = rowTop(i) + 7.5;
    const b = rowTop(i) + rows[i] - 7.5;
    const y = rowTop(i) + rows[i] / 2;
    const shape = `M${n(mid - half(a) + 6)} ${a}H${n(mid + half(a) - 6)}L${n(mid + half(b) - 6)} ${b}H${n(mid - half(b) + 6)}Z`;
    let s = `<path d="${shape}" fill="${fill}" stroke="${fill}" stroke-width="9" stroke-linejoin="round"/>`;
    if (glow) s += `<path d="${shape}" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round" opacity="${n(glow * 0.3)}"/>`;
    if (!notes) return s + type(name, mid, y + names[i] * 0.34, names[i], ink);
    const up = (small.length - 1) * 12;
    return s + type(name, mid, y + 2 - up, names[i], ink) + small.map((words, k) => type(words, mid, y + 26 - up + k * 24, 21, ink, { weight: 600 })).join('');
  };
  /** Human review is there from the start. It lights up in yellow when an update stops at it. */
  const review = (light: number) => {
    const a = neck + 7.5;
    const shape = `M${n(mid - half(a) + 7)} ${a}H${n(mid + half(a) - 7)}L${mid} ${n(tip - 12)}Z`;
    const size = names[4];
    const y = neck + rows[4] * (notes ? 0.3 : 0.27);
    return `<path d="${shape}" fill="${COLOR.white}" stroke="${COLOR.white}" stroke-width="9" stroke-linejoin="round"/>`
      + (light ? `<path d="${shape}" fill="${COLOR.yellow}" stroke="${COLOR.yellow}" stroke-width="9" stroke-linejoin="round" opacity="${n(light)}"/>` : '')
      + type('Human', mid, y, size, COLOR.navy) + type('review', mid, y + size * 0.96, size, COLOR.navy);
  };
  const funnel = (ink: string, first: number) => {
    const y = rowTop(first);
    return line(`M${n(mid - half(y))} ${y}L${mid} ${tip}L${n(mid + half(y))} ${y}`, ink, 6);
  };

  // Where every update comes to rest in the funnel, lowest first, and when it gets there. They come faster and faster.
  const pile: { x: number; y: number; turn: number; order: number; a: number; b: number; c: number; lands: number; side: number; cleared: number }[] = [];
  for (let y = neck - 31, row = 0; y > top - 14; y -= 37, row++) {
    const room = y > top + 20 ? half(y + 24) - 24 : HALF * (y > top - 8 ? 0.86 : 0.62);
    const count = Math.floor((2 * room) / 43) + 1;
    for (let i = 0; i < count; i++) {
      const a = rand(row * 31 + i * 7 + 1);
      const b = rand(row * 17 + i * 13 + 5);
      const c = rand(row * 11 + i * 29 + 9);
      pile.push({ x: mid - room + (2 * room * i) / Math.max(1, count - 1) + (a - 0.5) * 12, y: y + (b - 0.5) * 12, turn: (c - 0.5) * 60, order: row + a * 0.9, a, b, c, lands: 0, side: 1, cleared: 0 });
    }
  }
  pile.sort((p, q) => p.order - q.order).forEach((p, i) => {
    p.lands = POUR + 0.4 + FILL * (i / pile.length) ** 0.62;
    const level = [3, 2, 1, 0].find((l) => p.y + 8 >= rowTop(l)) ?? 0;
    p.side = level % 2 ? -1 : 1;
    // The layer reaches it partway through sliding in.
    const behind = half(rowTop(level)) - p.side * (p.x - mid);
    p.cleared = STACK + level * EVERY + SHOVE * Math.sqrt(clamp(1 - behind / 1250));
  });

  /** The updates in the funnel, and the ones in the air. */
  const updates = (t: number, reach: number) => {
    let resting = '';
    let flying = '';
    if (t > FULL + 3) return { resting, flying };
    pile.forEach((p, i) => {
      const k = part(t, p.lands - 0.5, 0.5);
      if (!k) return;
      if (t < p.cleared) {
        const q = 1 - k;
        const from = mid + (i % 2 ? -1 : 1) * (reach + 60);
        const settle = Math.sin(part(t, p.lands, 0.16) * Math.PI) * 4;
        const art = page(q * q * from + 2 * q * k * mix(from, p.x, 0.75) + k * k * p.x, q * q * (30 + p.b * 130) + 2 * q * k * 10 + k * k * p.y + settle, p.turn + q * (i % 2 ? -160 : 160));
        if (k < 1) flying += art;
        else resting += art;
        return;
      }
      const f = t - p.cleared;
      const x = p.x + p.side * (900 + p.a * 800) * f;
      const y = p.y - (120 + p.c * 380) * f + 760 * f * f;
      if (Math.abs(x - mid) < reach + 60 && y < tip + 160) flying += page(x, y, p.turn + p.side * 260 * f, true);
    });
    return { resting, flying };
  };

  /** The finished factory at work: the pages, which go behind the layers, and each layer's light. */
  const running = (t: number, reach: number) => {
    const GAP = 0.95;
    const DROP = 0.75;
    const PASS = 0.24;
    const STAY = 1.1;
    const lights = [0, 0, 0, 0, 0];
    let pages = '';
    const newest = Math.floor((t - RUN) / GAP);
    for (let i = Math.max(0, newest - 6); i <= newest; i++) {
      const f = t - RUN - i * GAP;
      const side = i % 2 ? 1 : -1;
      const held = i % 8 === 3;
      const a = rand((i % 40) * 7 + 3);
      const out = DROP + 4 * PASS + (held ? STAY : 0);
      if (f < DROP) {
        const k = f / DROP;
        const q = 1 - k;
        const x = mid + side * (300 + a * 60);
        pages += page(q * q * (mid + side * (reach + 60)) + 2 * q * k * (x + side * 120) + k * k * x, q * q * (top + 60) + 2 * q * k * (top - 40) + k * k * (top + 46), side * q * 60, false, 1.05);
      } else if (f > out) {
        const g = f - out;
        const y = held ? neck + 44 : rowTop(3) + 40;
        const x = mid + half(y) - 30 + 470 * g;
        if (x < mid + reach + 60) pages += page(x, y - (190 + a * 50) * g + 150 * g * g, 110 * g, true, 1.15);
      }
      for (let l = 0; l < 4; l++) {
        const k = (f - DROP - l * PASS + 0.05) / 0.44;
        if (k > 0 && k < 1) lights[l] = Math.max(lights[l], Math.sin(k * Math.PI));
      }
      if (held) lights[4] = Math.max(lights[4], smooth(part(f, DROP + 4 * PASS - 0.05, 0.2)) * (1 - smooth(part(f, out, 0.35))));
    }
    return { pages, lights };
  };

  return (t: number, { reach, edge }: View): string => {
    const { pages, lights } = running(t, reach);
    const { resting, flying } = updates(t, reach);
    const landed = LAYERS.filter((_, i) => t >= STACK + i * EVERY + SHOVE).length;
    // It creaks just before the navy comes down.
    const strain = part(t, WHEN.sweep - 0.7, 0.7) ** 2 * (1 - part(t, WHEN.sweep, 0.4)) * 4.5;
    let s = around(mid, tip, resting, { turn: Math.sin(t * 58) * strain * 0.25, dx: Math.sin(t * 73) * strain });
    if (landed < 4) {
      const outline = (ink: string) => funnel(ink, landed);
      if (edge <= -20) s += outline(COLOR.navy);
      else if (edge >= tip + 40) s += outline(COLOR.periwinkle);
      else s += clip('pl-pile-over', `<rect x="-200" y="-200" width="${width + 400}" height="${n(edge + 200)}"/>`, outline(COLOR.periwinkle)) + clip('pl-pile-under', `<rect x="-200" y="${n(edge)}" width="${width + 400}" height="1400"/>`, outline(COLOR.navy));
    }
    LAYERS.forEach((_, i) => {
      const k = part(t, STACK + i * EVERY, SHOVE);
      if (!k) return;
      const hit = STACK + i * EVERY + SHOVE;
      const glow = Math.max(lights[i], t > hit ? 1 - part(t, hit, 0.3) : 0);
      s += slide((i % 2 ? -1 : 1) * (-(reach + HALF + 40) * (1 - k * k) + ring(t, hit, 0.35, 1) * 22), 0, slab(i, glow));
    });
    const jolt = ring(t, FULL - EVERY + SHOVE, 0.5, 1.5) * 9;
    const pop = 1 + ring(t, WHEN.trusted, 0.5, 1) * 0.1;
    // On the pale ground, human review needs an outline.
    const tipEdge = edge < neck ? line(`M${n(mid - half(neck))} ${neck}H${n(mid + half(neck))}`, COLOR.navy, 6) : '';
    s += around(mid, neck + 40, review(lights[4]), { sx: pop }) + tipEdge;
    return pages + slide(0, jolt, s) + flying;
  };
}

