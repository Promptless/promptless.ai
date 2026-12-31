#!/usr/bin/env bash
# Makes the small font files that pages load first: the characters and weights the site uses, with the same letterforms.
# Browsers keep these files for a year (vercel.json), so a changed file needs a new name.
set -euo pipefail
cd "$(dirname "$0")/.."

tools=(uv run --quiet --with 'fonttools[woff]==4.60.1')
latin='U+0020-007E,U+00A0-017F,U+02C6,U+02DA,U+02DC,U+2010-2015,U+2018-2022,U+2026,U+2030,U+2032,U+2033,U+2039,U+203A,U+2044,U+20AC,U+2122,U+2212'
symbols='U+2190-2199,U+21A9,U+21AA,U+21B5,U+21BB,U+2248,U+2260,U+2264,U+2265,U+22EF,U+2318,U+2713,U+2717'

"${tools[@]}" pyftsubset public/fonts/InterVariable.woff2 --unicodes="$latin,$symbols" \
  --layout-features+=tnum,cv11 --flavor=woff2 --output-file=public/fonts/inter-latin.woff2

limited=$(mktemp)
"${tools[@]}" fonttools varLib.instancer node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2 \
  wght=400:800 --quiet --output "$limited"
"${tools[@]}" pyftsubset "$limited" --unicodes="$latin" --flavor=woff2 --output-file=public/fonts/newsreader-latin.woff2
rm "$limited"
