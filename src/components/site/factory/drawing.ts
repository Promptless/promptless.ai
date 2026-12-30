// What the moving drawings share: easing, words in a drawing, and a clock that runs while a drawing is on screen.
// A drawing is a function from a time in seconds to SVG, so the server can draw its resting picture too.
import { COLOR } from './surfaces';

export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** How far a part that starts at `from` and takes `length` seconds has come, from 0 to 1. */
export const part = (t: number, from: number, length: number) => clamp((t - from) / length);
export const smooth = (k: number) => k * k * (3 - 2 * k);
/** Arrives a little too far, then settles. */
export const back = (k: number, over = 1.7) => 1 + (over + 1) * (k - 1) ** 3 + over * (k - 1) ** 2;
/** A shake that dies down. */
export const ring = (t: number, from: number, length: number, turns = 2) =>
  t < from || t > from + length ? 0 : Math.sin(part(t, from, length) * Math.PI * 2 * turns) * (1 - part(t, from, length)) ** 2;
export const n = (v: number) => +v.toFixed(2);
/** The same number every time for the same seed, so a drawing never flickers. */
export const rand = (seed: number) => {
  const v = Math.sin(seed * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

interface Pose {
  turn?: number;
  sx?: number;
  /** The same as `sx` unless it is given. */
  sy?: number;
  dx?: number;
  dy?: number;
}
/** Turns and scales `body` around a point in it. */
export const around = (x: number, y: number, body: string, { turn = 0, sx = 1, sy = sx, dx = 0, dy = 0 }: Pose = {}) =>
  `<g transform="translate(${n(x + dx)} ${n(y + dy)}) rotate(${n(turn)}) scale(${n(sx)} ${n(sy)}) translate(${n(-x)} ${n(-y)})">${body}</g>`;
export const slide = (x: number, y: number, body: string) => `<g transform="translate(${n(x)} ${n(y)})">${body}</g>`;
export const rect = (x: number, y: number, w: number, h: number, fill = 'none', r = 0) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" fill="${fill}"${r ? ` rx="${r}"` : ''}/>`;
export const box = (x: number, y: number, w: number, h: number, fill: string, edge = 'none', r = 9, stroke = 2) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}" stroke="${edge}" stroke-width="${stroke}"/>`;
export const line = (d: string, stroke: string, width: number, more = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;

interface Words {
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}
export const type = (words: string | number, x: number, y: number, size: number, fill: string, { anchor = 'middle', weight = 800 }: Words = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${words}</text>`;
export const left = (words: string, x: number, y: number, size: number, fill: string, weight = 700) => type(words, x, y, size, fill, { anchor: 'start', weight });

let ruler: CanvasRenderingContext2D | null | undefined;
/** How wide words are in Gabarito. The server has nothing to measure with, so it gets a close guess. */
export function wide(words: string, size: number, weight = 700): number {
  if (typeof document === 'undefined') return words.length * size * 0.54;
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return words.length * size * 0.54;
  ruler.font = `${weight} ${size}px "Gabarito Variable"`;
  return ruler.measureText(words).width;
}

/** Shows `body` only inside `shape`. Each clip in a drawing needs its own id. */
export const clip = (id: string, shape: string, body: string) => `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${body}</g>`;

/** The mark on a page that has been merged. */
export const merged = (x: number, y: number, r: number) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(r / 16)})"><circle r="16" fill="${COLOR.blue}" stroke="${COLOR.white}" stroke-width="3"/><path d="M-5-6V6M-5-4Q-4 3 5 3" fill="none" stroke="#fff" stroke-width="2.8"/><g fill="#fff"><circle cx="-5" cy="-7" r="3.2"/><circle cx="-5" cy="7" r="3.2"/><circle cx="6" cy="3" r="3.2"/></g></g>`;

/**
 * Draws `scene` again and again while it is near the middle of the screen, starting at `start` the first time it gets there.
 * Someone who asked for less motion gets the `rest` picture instead.
 */
export function runWhileSeen(scene: Element, frame: (t: number) => void, { start = 0, rest }: { start?: number; rest: number }): void {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let t = start;
  let last = 0;
  let seen = false;
  let request = 0;

  const tick = (now: number) => {
    request = requestAnimationFrame(tick);
    // Thirty pictures a second is plenty for flat shapes.
    if (now - last < 31) return;
    t += Math.min(0.1, (now - last) / 1000);
    last = now;
    frame(t);
  };
  const update = () => {
    cancelAnimationFrame(request);
    if (still.matches) return frame(rest);
    frame(t);
    if (!seen) return;
    last = performance.now();
    request = requestAnimationFrame(tick);
  };

  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    update();
  }, { rootMargin: '-25% 0px' }).observe(scene);
  still.addEventListener('change', update);
  document.fonts.load('800 40px "Gabarito Variable"').then(update);
}

/** Scenes that move with CSS wait until they are near the middle of the screen, so nobody misses the start. */
export function playInView(): void {
  const scenes = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.toggleAttribute('data-off-screen', !isIntersecting)), { rootMargin: '-30% 0px' });
  document.querySelectorAll('[data-play-in-view]').forEach((scene) => scenes.observe(scene));
}
