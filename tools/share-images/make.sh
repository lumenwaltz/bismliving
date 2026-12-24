#!/usr/bin/env bash
# Draws public/share/bism-{en,es,vi}.png (1200 x 630) from share.html with Google Chrome.
# Only needed when the logo, the colours or the words change. Needs the internet (font).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../../public/share"
mkdir -p "$out"
for l in en es vi; do
  google-chrome --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
    --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=8000 \
    --screenshot="$out/bism-$l.png" "file://$here/share.html?$l" 2>/dev/null
done
file "$out"/*.png
