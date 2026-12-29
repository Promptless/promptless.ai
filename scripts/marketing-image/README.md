# Marketing image generator

Generates Linear-style marketing composites: a headline + Promptless logo on a
dark gradient, with a product screenshot floated on the right. Output is sized
to an exact pixel target and compressed under a size cap — handy for app
listings (Microsoft Teams, Slack, etc.) that demand precise dimensions.

## How it works

No browser. The layout is real flexbox:

1. **[Satori](https://github.com/vercel/satori)** lays out a flexbox tree and
   emits an SVG (text rendered as vector paths). The headline lives in a
   fixed-width column and **wraps automatically** — no manual text measurement.
2. **[`@resvg/resvg-js`](https://github.com/yisibl/resvg-js)** rasterizes the SVG.
3. **`sharp`** downscales the 2× render to the exact size and compresses:
   max-effort PNG → palette-quantized PNG → high-quality JPEG, stopping at the
   first result under `--max-kb`.

### Why static TTFs?

Satori renders text from real font files and reads **ttf / otf / woff** — not
the `woff2` we ship in `public/fonts/`. So we vendor static **Inter Regular /
SemiBold / Bold** (latin subset, ~66 KB each,
[Google Fonts](https://fonts.google.com/specimen/Inter), OFL — see `fonts/OFL.txt`).

## Usage

```bash
npm run marketing:image -- \
  --headline "Turn conversations|into docs updates" \
  --screenshot public/assets/integrations-page.png \
  --out public/assets/marketing/teams-listing.png \
  --eyebrow "Promptless for Microsoft Teams"
```

`|` (or `\n`) forces a hard line break; otherwise the headline wraps to fit its
column. Defaults are 1366×768 with a 1024 KB cap, so a minimal run only needs
`--headline`, `--screenshot`, `--out`.

### Options

| Flag           | Default                          | Notes                                      |
| -------------- | -------------------------------- | ------------------------------------------ |
| `--headline`   | _(required)_                     | `\|` or `\n` for hard breaks; wraps to fit |
| `--screenshot` | _(required)_                     | Product screenshot to embed                |
| `--out`        | _(required)_                     | Output path (`.jpg` if it must fall back)  |
| `--eyebrow`    | _(none)_                         | Small accent label above the headline      |
| `--logo`       | `public/assets/logo_darkbg.svg`  | Any svg/png                                |
| `--width`      | `1366`                           | Exact output width                         |
| `--height`     | `768`                            | Exact output height                        |
| `--max-kb`     | `1024`                           | Size cap; triggers compression fallbacks   |
| `--scale`      | `2`                              | Supersample factor for crispness           |
| `--bg-top`     | `#15171d`                        | Gradient color at the top (almost black)   |
| `--bg-bottom`  | `#000000`                        | Gradient color at the bottom (pure black)  |
| `--fg`         | `#ffffff`                        | Headline color                             |
| `--accent`     | `#8ea2ff`                        | Eyebrow color                              |

Paths are resolved relative to the repo root. Committed output lives in
`public/assets/marketing/`.

### Check the result

The script prints the output path, the pixel dimensions, the file size, and the
compression format. If no PNG fits under the cap, it writes a `.jpg` instead. If
the JPEG is still over the cap, it prints a warning and exits with code 2.

When you add a composite, add it and the command that produced it to
[Regenerate the current set](#regenerate-the-current-set).

## Regenerate the current set

The composites embed screenshots from `public/assets/`. When one of those
screenshots changes, the composites that embed it don't change until you rerun
their commands. The command after each image regenerates it.

### App listings

![Keep your docs in sync, automatically](../../public/assets/marketing/docs-in-sync.png)

```bash
npm run marketing:image -- \
  --headline "Keep your docs|in sync, automatically" \
  --screenshot public/assets/promptless_1_listen.png \
  --out public/assets/marketing/docs-in-sync.png
```

![Every update, reviewed before it ships](../../public/assets/marketing/reviewed-before-ship.png)

```bash
npm run marketing:image -- \
  --headline "Every update,|reviewed before it ships" \
  --screenshot public/assets/promptless_1_review.png \
  --out public/assets/marketing/reviewed-before-ship.png
```

![Turn conversations into docs updates](../../public/assets/marketing/teams-listing.png)

```bash
npm run marketing:image -- \
  --eyebrow "Promptless for Microsoft Teams" \
  --headline "Turn conversations|into docs updates" \
  --screenshot public/assets/integrations-page.png \
  --out public/assets/marketing/teams-listing.png
```

### Vercel Marketplace gallery

The Vercel Integration Console takes one to eight gallery images at 16:9,
1920×1080. These two composites pass `--width` and `--height` to override the
1366×768 default. Upload them in this order: what starts a docs update, then
what you review.

A third image, showing the connected integrations, is still missing. It needs a
capture from a clean workspace, for the reasons given in
[#902](https://github.com/Promptless/promptless.ai/pull/902).

![Your docs update when your code ships](../../public/assets/marketing/vercel-code-ships.png)

```bash
npm run marketing:image -- \
  --eyebrow "Promptless Starport" \
  --headline "Your docs update|when your code ships" \
  --screenshot public/assets/promptless_1_listen.png \
  --out public/assets/marketing/vercel-code-ships.png \
  --width 1920 \
  --height 1080
```

![Docs that keep themselves current](../../public/assets/marketing/vercel-docs-current.png)

```bash
npm run marketing:image -- \
  --eyebrow "Promptless Starport" \
  --headline "Docs that keep|themselves current" \
  --screenshot public/assets/promptless_1_review.png \
  --out public/assets/marketing/vercel-docs-current.png \
  --width 1920 \
  --height 1080
```

For logos and brand colors, see the [media kit](https://promptless.ai/docs/media-kit).
This README replaces the `/docs/marketing-images` page, retired on 2026-12-05
(`archive/LOG.md`).
