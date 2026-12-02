#!/usr/bin/env bash
# Draws the sharing image of each language (spec landing §6): the logo, the name and the tagline,
# 1200 x 630, into public/og/<locale>.png. Run on demand when the tagline or the logo changes:
#   pnpm --filter @battlecrm/site og-images
# Needs ImageMagick 7 (`magick`, with its librsvg delegate) and jq. The images are versioned.
set -euo pipefail

site="$(cd "$(dirname "$0")/.." && pwd)"
messages="$site/../../packages/i18n/messages"
mkdir -p "$site/public/og"

for locale in fr en; do
  tagline="$(jq -r .site_tagline "$messages/$locale.json")"
  magick -size 1200x630 xc:'#ffffff' \
    \( -background none -density 1200 "$site/public/logo.svg" -resize 160x160 +density \) \
    -geometry +100+110 -composite \
    \( -background none -fill '#18181b' -font Adwaita-Sans-Bold -pointsize 88 label:BattleCRM \) \
    -geometry +300+140 -composite \
    \( -size 1000x -background none -fill '#0f766e' -font Adwaita-Sans-SemiBold -pointsize 54 \
    -interline-spacing 8 caption:"$tagline" \) \
    -geometry +100+330 -composite \
    -depth 8 -strip "$site/public/og/$locale.png"
done
