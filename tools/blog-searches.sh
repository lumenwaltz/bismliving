#!/usr/bin/env bash
# What families typed into the search boxes on bismliving.com/blog/, /es/blog/
# and /vi/blog/ (the "lang" column: en, es or vi = the page's language).
#
#   tools/blog-searches.sh [days]      (default: the last 30 days, at most 400)
#
# Reads only; changes nothing. Asks the site's /api/search-log with the reading
# key, then prints two plain lists: searches that found NO article (write these
# next), and all searches, newest first. Nothing in it says who searched: the
# site never keeps that (see functions/api/search-log.js).
#
# The reading key lives in ~/.config/bism-blog-release/search-read-key (one line,
# nothing else). It is the same long random value saved in Cloudflare as the
# secret SEARCH_READ_KEY (tools/SEARCH_SETUP.md, step 3). To create the file:
#
#   mkdir -p ~/.config/bism-blog-release
#   nano ~/.config/bism-blog-release/search-read-key     (paste the value, save)
#   chmod 600 ~/.config/bism-blog-release/search-read-key
#
# Settings (for testing): BISM_SEARCH_SITE (default https://bismliving.com),
# BISM_SEARCH_KEY_FILE (default the file above).
set -euo pipefail

DAYS="${1:-30}"
if ! [[ "$DAYS" =~ ^[1-9][0-9]*$ ]] || [ "$DAYS" -gt 400 ]; then
  echo "Give the number of days as a whole number from 1 to 400 (for example: tools/blog-searches.sh 90)." >&2
  exit 2
fi
SITE="${BISM_SEARCH_SITE:-https://bismliving.com}"; SITE="${SITE%/}"
KEY_FILE="${BISM_SEARCH_KEY_FILE:-$HOME/.config/bism-blog-release/search-read-key}"

if [ ! -f "$KEY_FILE" ]; then
  cat >&2 <<EOF
The reading key file is missing: $KEY_FILE

Create it once, with the same value you saved in Cloudflare as SEARCH_READ_KEY
(tools/SEARCH_SETUP.md, step 3):

  mkdir -p ~/.config/bism-blog-release
  nano ~/.config/bism-blog-release/search-read-key     (paste the value, save)
  chmod 600 ~/.config/bism-blog-release/search-read-key
EOF
  exit 1
fi
if [ -n "$(find "$KEY_FILE" -perm /077 2>/dev/null)" ]; then
  echo "note: other users of this computer can read $KEY_FILE; run: chmod 600 $KEY_FILE" >&2
fi
KEY="$(tr -d '[:space:]' < "$KEY_FILE")"
if [ -z "$KEY" ]; then echo "$KEY_FILE is empty." >&2; exit 1; fi

# A shell started by a timer or a desktop launcher may not have nvm's node on its PATH.
NODE_DIR="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | sort -V | tail -1 || true)"
export PATH="${NODE_DIR:+$NODE_DIR:}$PATH"
for c in curl node; do
  command -v "$c" >/dev/null 2>&1 || { echo "The command '$c' was not found." >&2; exit 1; }
done

OUT="$(mktemp)"; trap 'rm -f "$OUT"' EXIT
# The key goes to curl on its standard input, never on the command line (where
# other programs on the computer could see it).
CODE="$(printf 'header = "Authorization: Bearer %s"\n' "$KEY" |
  curl -sS --config - --max-time 30 -o "$OUT" -w '%{http_code}' "$SITE/api/search-log?days=$DAYS" || echo 000)"

case "$CODE" in
  200) ;;
  404) echo "The site answered 404: either the key in $KEY_FILE does not match SEARCH_READ_KEY in Cloudflare, or the search counting is not published yet." >&2; exit 1 ;;
  000) echo "Could not reach $SITE (no internet?)." >&2; exit 1 ;;
  *)   echo "The site answered $CODE; try again later." >&2; exit 1 ;;
esac

node - "$OUT" <<'JS'
const j = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const line = (r) =>
  `  ${String(r.count).padStart(5)}   ${String(r.lastResults).padStart(7)}   ${r.lastDay}   ${(r.lang || 'en').padEnd(4)}   ${r.q}`;
const head = '  times   found     last day     lang   search';
console.log(`Blog searches, ${j.from} to ${j.to} (${j.days} days): ${j.totalSearches} searches, ${j.queries.length} different.`);
if (j.storage === 'off') {
  console.log('\nThe counting storage is not switched on in Cloudflare yet (tools/SEARCH_SETUP.md, steps 1 and 2), so nothing has been kept.');
  process.exit(0);
}
if (j.truncated) console.log('(Very many entries: only part of them was read. Ask for fewer days.)');
console.log('\nFound NO article (topics to write next):');
console.log(j.zeroResultQueries.length ? head + '\n' + j.zeroResultQueries.map(line).join('\n') : '  (none)');
console.log('\nAll searches, newest first ("found" = articles shown the last time):');
console.log(j.queries.length ? head + '\n' + j.queries.map(line).join('\n') : '  (none yet)');
JS
