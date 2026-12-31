// Lets a color scheme from src/styles/looks.css move every blue on the site at once: each navy, blue and lilac in the styles
// becomes a color that starts from the original and shifts by the scheme's --look-… values. The rest stay as they are.
const COLOR = /#[0-9a-f]{6}\b|rgba?\(\s*\d+[\s,]+\d+[\s,]+\d+[^)]*\)/gi;
/** looks.css holds finished colors, and these event pages keep a look of their own. */
const OWN_COLORS = /looks\.css|lavacon|bingo/i;

const channels = (text) =>
  text[0] === '#' ? [1, 3, 5].map((i) => parseInt(text.slice(i, i + 2), 16)) : text.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);

const shift = (text) => {
  const [r, g, b] = channels(text), max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 10 || max !== b) return text;
  const hue = 240 + (60 * (r - g)) / (max - min);
  if (hue < 212 || hue > 262) return text;
  // Dark navies carry the backgrounds. Light and strong blues are the accents on them.
  const turn = max > 150 ? '--look-accent-turn' : '--look-turn';
  return `oklch(from ${text} calc(l + var(--look-lift) * (1 - l) * (1 - l)) calc(c * var(--look-pale)) calc(h + var(${turn})))`;
};

export default {
  plugins: [
    {
      postcssPlugin: 'looks',
      Once(root) {
        if (OWN_COLORS.test(root.source?.input.file ?? '')) return;
        root.walkDecls((decl) => {
          if (!/oklch\(from|url\(/.test(decl.value)) decl.value = decl.value.replace(COLOR, shift);
        });
      },
    },
  ],
};
