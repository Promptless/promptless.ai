// What the drawings share: shapes and words as SVG, and waiting to move until they are on screen.

export const n = (v: number) => +v.toFixed(2);
/** The same number every time for the same seed, so a drawing never flickers. */
export const rand = (seed: number) => {
  const v = Math.sin(seed * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};
export const slide = (x: number, y: number, body: string) => `<g transform="translate(${n(x)} ${n(y)})">${body}</g>`;
export const rect = (x: number, y: number, w: number, h: number, fill = 'none', r = 0) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" fill="${fill}"${r ? ` rx="${r}"` : ''}/>`;
export const line = (d: string, stroke: string, width: number, more = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;

interface Words {
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}
export const type = (words: string | number, x: number, y: number, size: number, fill: string, { anchor = 'middle', weight = 800 }: Words = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${words}</text>`;
export const left = (words: string, x: number, y: number, size: number, fill: string, weight = 700) => type(words, x, y, size, fill, { anchor: 'start', weight });

/** Scenes that move with CSS wait until they are near the middle of the screen, so nobody misses the start. */
export function playInView(): void {
  const scenes = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.toggleAttribute('data-off-screen', !isIntersecting)), { rootMargin: '-30% 0px' });
  document.querySelectorAll('[data-play-in-view]').forEach((scene) => scenes.observe(scene));
}
