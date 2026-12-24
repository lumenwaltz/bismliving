#!/usr/bin/env bash
# The weekly blog release for bismliving.com (meant for a systemd user timer, Thursdays 09:30; see tools/README.md).
# No AI, no person: it puts the articles that are READY live, or changes nothing.
#
#   tools/blog-release.sh [--dry-run]
#     --dry-run   every step and every check, then stop: no commit, no push. Says what a real run would do.
#
# Ready = a file NN-<slug>.md (NNN- from article 100 on) in <drafts>/ready/ whose frontmatter has `checked: true` and `bismConfirmed: true`.
# People put a file there only after it is fact-checked and Bism has read it. Order: <drafts>/QUEUE.txt (files not
# listed there go after the listed ones). At most <per-week> per run (default 20). The job never edits article text;
# it only adds `datePublished: <today>` to the copy it puts in the site.
#
# Translations (Spanish, Vietnamese): a file NN-<slug>.md in <drafts>/ready/es/ or <drafts>/ready/vi/, same name as
# its English article, `checked: true`, `bismConfirmed: true` and `lang:` = its folder. It goes out only when its
# English article is already live on the branch or goes out in the same run (otherwise it waits, said in the log);
# translations do not count toward <per-week>. Copied into src/content/blog-es|vi/ with today's date the same way,
# built and checked after the English articles (their own checks), moved to released/<date>/es|vi/ once live.
# An English-only run (nothing in ready/es/ or ready/vi/) runs exactly as before. If the translation pages are not
# on the remote branch yet, translations simply wait and the English articles still go out.
#
# Pictures: an article (or translation) that names an `image` needs that file in <drafts>/ready/images/, or on the site
# already. The job copies it to public/blog-images/ in the same release and tidies it away with the article.
#
# Sources, pictures, structured data and "no article without a link from another one" are checked by
# tools/check-blog.mjs of the site's own repository, so it must be on the remote branch too.
#
# Steps: lock -> paused? -> fetch -> the blog code must already be on the remote main, the work clone clean and equal
# to it -> pick -> copy into src/content/blog/ with today's date -> npm ci -> build before and after -> checks -> (dry
# run stops) -> commit, push -> wait up to 15 minutes until the live site shows every new article, /blog/ and the
# sitemap list them, and a made-up address answers 404 -> success: move the files from ready/ to released/<date>/;
# failure: git revert, push, wait until the articles are gone, pause the job, say "rolled back".
# Any failure before the push: nothing is committed or pushed, desktop notice, non-zero exit.
#
# Settings (environment, with the real defaults):
#   BISM_RELEASE_REPO_URL  https://github.com/lumenwaltz/bismliving.git   the site's repository (its main goes live)
#   BISM_RELEASE_BRANCH    main
#   BISM_RELEASE_SITE      https://bismliving.com                         where the live check looks
#   BISM_RELEASE_DRAFTS    ~/Documents/bism-blog-drafts                   holds ready/, released/, QUEUE.txt
#   BISM_RELEASE_STATE     ~/.local/state/bism-blog-release               logs, history.log, lock, work/ (the clone)
#   BISM_RELEASE_WORK      <state>/work                                   the job's own clean clone of the repository
#   BISM_RELEASE_CONF      ~/.config/bism-blog-release                    per-week (a number) and PAUSED (pauses it)
#   BISM_RELEASE_WAIT      900 (seconds the live check may take)          BISM_RELEASE_POLL  30 (seconds between looks)
#   BISM_RELEASE_NOTIFY    1 (0 = never show desktop notices; they are still written in the log)
set -Eeuo pipefail
umask 022

DRY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY=1 ;;
    -h|--help) sed -n '2,/^set /{/^#/p}' "$0"; exit 0 ;;
    *) echo "unknown option: $1 (try --help)" >&2; exit 2 ;;
  esac
  shift
done

REPO_URL="${BISM_RELEASE_REPO_URL:-https://github.com/lumenwaltz/bismliving.git}"
BRANCH="${BISM_RELEASE_BRANCH:-main}"
SITE="${BISM_RELEASE_SITE:-https://bismliving.com}"; SITE="${SITE%/}"
DRAFTS="${BISM_RELEASE_DRAFTS:-$HOME/Documents/bism-blog-drafts}"
STATE="${BISM_RELEASE_STATE:-$HOME/.local/state/bism-blog-release}"
WORK="${BISM_RELEASE_WORK:-$STATE/work}"
CONF="${BISM_RELEASE_CONF:-$HOME/.config/bism-blog-release}"
WAIT="${BISM_RELEASE_WAIT:-900}"
POLL="${BISM_RELEASE_POLL:-30}"
NOTIFY="${BISM_RELEASE_NOTIFY:-1}"
READY="$DRAFTS/ready"
TR_LANGS="es vi"
TODAY="$(date +%F)"

# A timer does not read the terminal's set-up: node and npm come from nvm, so put the newest nvm node first.
NODE_DIR="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | sort -V | tail -1 || true)"
export PATH="${NODE_DIR:+$NODE_DIR:}$PATH:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin"
# Never let a preview switch from the environment reach a release build.
unset PREVIEW_DRAFTS BLOG_DRAFTS_DIR

mkdir -p "$STATE/runs"
RUN="$(date +%F-%H%M%S)-$$"
if [ "$DRY" = 1 ]; then LOG="$STATE/runs/$RUN-dry-run.log"; else LOG="$STATE/runs/$RUN.log"; fi
exec > >(tee -a "$LOG") 2>&1
echo "== Bism blog release $RUN (dry run: $DRY)"
echo "repository $REPO_URL ($BRANCH) · live site $SITE · drafts $DRAFTS · work clone $WORK"

exec 9>"$STATE/lock"
if ! flock -n 9; then echo "Another release is running (lock $STATE/lock is held). Nothing done."; exit 75; fi

notify() {   # never fails the job, with or without notify-send
  echo "NOTICE: $1: $2"
  if [ "$NOTIFY" = 1 ] && command -v notify-send >/dev/null 2>&1; then
    notify-send -a "Bism blog" "$1" "$2" >/dev/null 2>&1 || echo "(notify-send failed; the notice is only in this log)"
  fi
}
history() {
  local tag=""
  if [ "$DRY" = 1 ]; then tag="DRY-RUN "; fi
  echo "$RUN ${tag}$*" >> "$STATE/history.log"
}

TMP=""; COPIED=0; COMMITTED=0; PUSHED=0; BASE_SHA=""; RELEASE_SHA=""
cleanup() {
  # Put the job's own clone back as it was unless the release reached the remote.
  if [ -d "$WORK/.git" ] && [ "$PUSHED" = 0 ]; then
    if [ "$COMMITTED" = 1 ] && [ -n "$BASE_SHA" ]; then git -C "$WORK" reset -q --hard "$BASE_SHA" || true; fi
    if [ "$COPIED" = 1 ]; then
      git -C "$WORK" checkout -q -- src/content/blog 2>/dev/null || true
      git -C "$WORK" clean -fdq -- src/content/blog || true
      git -C "$WORK" clean -fdq -- public/blog-images || true
      for l in $TR_LANGS; do
        git -C "$WORK" checkout -q -- "src/content/blog-$l" 2>/dev/null || true
        git -C "$WORK" clean -fdq -- "src/content/blog-$l" || true
      done
    fi
  fi
  if [ -n "$TMP" ] && [ -d "$TMP" ]; then rm -rf "$TMP"; fi
}
trap cleanup EXIT
fail() {
  trap - ERR
  echo "STOPPED: $*"
  history "STOPPED $*"
  notify "Bism blog release stopped" "$* Nothing was published. Log: $LOG"
  exit 1
}
trap 'fail "unexpected error on line $LINENO (command: $BASH_COMMAND)."' ERR

if [ -e "$CONF/PAUSED" ]; then
  echo "Paused ($CONF/PAUSED exists). Nothing done."
  history "PAUSED"
  exit 0
fi

for c in git node npm npx flock; do
  if ! command -v "$c" >/dev/null 2>&1; then fail "The command '$c' was not found (PATH=$PATH)."; fi
done
echo "node $(node --version) · npm $(npm --version) · $(git --version)"

PER_WEEK=20
if [ -f "$CONF/per-week" ]; then
  PER_WEEK="$(tr -d '[:space:]' < "$CONF/per-week")"
  if ! [[ "$PER_WEEK" =~ ^[1-9][0-9]*$ ]]; then fail "$CONF/per-week must hold one whole number (it holds '$PER_WEEK')."; fi
fi
echo "at most $PER_WEEK per run"

TMP="$(mktemp -d "${TMPDIR:-/tmp}/bism-blog-release.XXXXXX")"
HELPER="$TMP/helper.mjs"
cat > "$HELPER" <<'JS'
// Helper for tools/blog-release.sh. Subcommands print plain lines; JSON goes to the file named.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const [cmd, ...args] = process.argv.slice(2);
const NAME_RE = /^(?:\d{2}|[1-9]\d{2})-[a-z0-9-]+\.md$/;   // 01- to 99-, then 100- to 999-
const slugOf = (f) => f.replace(/^\d+-/, '').replace(/\.md$/, '');
const byNumber = (a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b);
const NOTE_RE = /\[[^\]\n]*\](?!\()/g;

function frontmatter(text, file) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${file}: no frontmatter (--- at the top)`);
  const lines = m[1].split(/\r?\n/);
  const data = {};
  for (let i = 0; i < lines.length; i++) {
    const kv = /^([A-Za-z][A-Za-z0-9_]*):\s*(.*)$/.exec(lines[i]);
    if (!kv) continue;
    const [, key, raw] = kv;
    if (raw === '') {            // a block list such as allowedBrackets:\n  - "[name]"
      const list = [];
      while (i + 1 < lines.length && /^\s+-\s/.test(lines[i + 1])) {
        const item = lines[++i].replace(/^\s+-\s*/, '');
        if (/^\s/.test(item) || /:\s/.test(item) && !/^["']/.test(item)) { list.push(null); continue; }
        list.push(scalar(item));
      }
      data[key] = list;
    } else data[key] = scalar(raw);
  }
  return { data, body: m[2], head: m[1] };
}
function scalar(raw) {
  const s = raw.trim();
  if (s.startsWith('"')) return JSON.parse(s);
  if (s.startsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
  if (s.startsWith('[')) {   // a one-line list; a note this small reader cannot read stays plain text
    for (const t of [s, s.replace(/'/g, '"')]) { try { return JSON.parse(t); } catch { /* next */ } }
    return s;
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^-?\d+$/.test(s)) return Number(s);
  return s;
}
const decode = (s) => s.replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const titleOf = (html) => { const m = /<title>([^<]*)<\/title>/.exec(html); return m ? decode(m[1]) : null; };
const allowedOf = (d) => (Array.isArray(d.allowedBrackets) ? d.allowedBrackets.filter((x) => typeof x === 'string') : []);

if (cmd === 'scan') {
  // scan <readyDir> <queueFile> <siteContentDir> <max> <out.json>
  const [ready, queueFile, contentDir, max, out] = args;
  const queue = existsSync(queueFile) ? readFileSync(queueFile, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean) : [];
  const live = new Map();
  for (const f of existsSync(contentDir) ? readdirSync(contentDir) : []) {
    if (!NAME_RE.test(f)) continue;
    try { live.set(frontmatter(readFileSync(join(contentDir, f), 'utf8'), f).data.slug, f); } catch { /* the build checks it */ }
  }
  const files = existsSync(ready) ? readdirSync(ready).filter((f) => statSync(join(ready, f)).isFile()).sort(byNumber) : [];
  const candidates = []; const skipped = []; const bad = [];
  for (const f of files) {
    if (!f.endsWith('.md')) { skipped.push({ file: f, why: 'not a .md file' }); continue; }
    if (!NAME_RE.test(f)) { bad.push({ file: f, why: 'name must look like NN-some-slug.md or NNN-some-slug.md' }); continue; }
    let fm;
    try { fm = frontmatter(readFileSync(join(ready, f), 'utf8'), f); } catch (e) { bad.push({ file: f, why: String(e.message || e) }); continue; }
    const d = fm.data;
    if (typeof d.slug !== 'string' || !/^[a-z0-9-]+$/.test(d.slug)) { bad.push({ file: f, why: 'no valid slug in its frontmatter' }); continue; }
    if (slugOf(f) !== d.slug) { bad.push({ file: f, why: `file name does not match its slug "${d.slug}"` }); continue; }
    if (typeof d.title !== 'string' || !d.title) { bad.push({ file: f, why: 'no title in its frontmatter' }); continue; }
    if (d.checked !== true || d.bismConfirmed !== true) {
      skipped.push({ file: f, why: `not ready (checked: ${d.checked}, bismConfirmed: ${d.bismConfirmed})` }); continue;
    }
    if (live.has(d.slug)) { skipped.push({ file: f, why: `already on the site as src/content/blog/${live.get(d.slug)}` }); continue; }
    if (candidates.some((c) => c.slug === d.slug)) { bad.push({ file: f, why: `a second file with the slug ${d.slug}` }); continue; }
    const q = queue.indexOf(d.slug);
    candidates.push({ file: f, slug: d.slug, title: d.title, rank: q < 0 ? 100000 : q, inQueue: q >= 0 });
  }
  candidates.sort((a, b) => a.rank - b.rank || byNumber(a.file, b.file));
  const pick = candidates.slice(0, Number(max));
  const later = candidates.slice(Number(max)).map((c) => c.slug);
  writeFileSync(out, JSON.stringify({ pick, skipped, bad, later, queueMissing: !existsSync(queueFile) }, null, 1));
  for (const s of skipped) console.log(`skipped ${s.file}: ${s.why}`);
  for (const b of bad) console.log(`PROBLEM ${b.file}: ${b.why}`);
  for (const p of pick) if (!p.inQueue) console.log(`note: ${p.file} is ready but not listed in QUEUE.txt; it goes after the listed ones`);
  if (later.length) console.log(`ready but over this run's limit (next run): ${later.join(' ')}`);
} else if (cmd === 'field') {
  // field <pick.json> <jsExpression on j>
  const j = JSON.parse(readFileSync(args[0], 'utf8'));
  console.log(new Function('j', `return (${args[1]});`)(j));
} else if (cmd === 'notes') {
  // notes <file>...: every "[...]" left in the text (links and the article's allowedBrackets excepted)
  let found = 0;
  for (const f of args) {
    const { data, body } = frontmatter(readFileSync(f, 'utf8'), f);
    const notes = (body.match(NOTE_RE) || []).filter((n) => !allowedOf(data).includes(n));
    if (notes.length) { found++; console.log(`FAIL ${f}: bracketed note(s) left: ${notes.join(' ')}`); }
    else console.log(`ok   ${f}: no bracketed note`);
  }
  process.exit(found ? 1 : 0);
} else if (cmd === 'stamp') {
  // stamp <src> <dest> <YYYY-MM-DD>: copy, adding (or replacing) datePublished in the frontmatter only
  const [src, dest, day] = args;
  const text = readFileSync(src, 'utf8');
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(text);
  if (!m) throw new Error(`${src}: no frontmatter`);
  const head = m[1].split(/\r?\n/).filter((l) => !/^datePublished:/.test(l));
  head.push(`datePublished: ${day}`);
  writeFileSync(dest, `---\n${head.join('\n')}\n---${m[2]}${text.slice(m[0].length)}`);
} else if (cmd === 'check') {
  // check <beforeDir> <afterDir> <contentDir> <newSlugs comma-separated>
  const [before, after, contentDir, newCsv] = args;
  const fresh = newCsv.split(',').filter(Boolean);
  const released = new Map();
  for (const f of readdirSync(contentDir).filter((f) => NAME_RE.test(f))) {
    const fm = frontmatter(readFileSync(join(contentDir, f), 'utf8'), f);
    released.set(fm.data.slug, { title: fm.data.title, allowed: allowedOf(fm.data) });
  }
  let bad = 0;
  const ok = (m) => console.log(`ok   ${m}`);
  const no = (m) => { bad++; console.log(`FAIL ${m}`); };
  const read = (dir, p) => { const f = join(dir, p); return existsSync(f) ? readFileSync(f, 'utf8') : null; };
  const page = (p) => read(after, p);

  for (const s of fresh) {
    const html = page(`blog/${s}/index.html`);
    if (!html) { no(`/blog/${s}/ was not built`); continue; }
    const want = released.get(s)?.title;
    const got = titleOf(html);
    if (got !== want) no(`/blog/${s}/ title is "${got}", expected "${want}"`); else ok(`/blog/${s}/ built, title "${got}"`);
    if (/class="draft-strip"/.test(html)) no(`/blog/${s}/ carries the draft strip`); else ok(`/blog/${s}/ has no draft strip`);
    if (/<meta name="robots" content="[^"]*noindex/.test(html)) no(`/blog/${s}/ is noindex`); else ok(`/blog/${s}/ is indexable`);
    const prose = /<div class="prose">([\s\S]*?)<\/div>\s*(?:<p class="article__notice"|<aside class="article-cta")/.exec(html);
    const text = prose ? decode(prose[1].replace(/<[^>]+>/g, ' ')) : '';
    if (!prose) no(`/blog/${s}/: the article text was not found in the page`);
    const notes = (text.match(/\[[^\]\n]*\]/g) || []).filter((n) => !(released.get(s)?.allowed || []).includes(n));
    if (notes.length) no(`/blog/${s}/ shows bracketed note text: ${notes.join(' ')}`); else ok(`/blog/${s}/ shows no bracketed note`);
  }

  const builtSlugs = existsSync(join(after, 'blog')) ? readdirSync(join(after, 'blog')).filter((d) => existsSync(join(after, 'blog', d, 'index.html'))) : [];
  const extra = builtSlugs.filter((d) => !released.has(d));
  const missing = [...released.keys()].filter((s) => !builtSlugs.includes(s));
  if (extra.length) no(`pages built for articles that are not released (a draft?): ${extra.join(' ')}`); else ok(`the build has a page for released articles only (${builtSlugs.length})`);
  if (missing.length) no(`released articles with no page: ${missing.join(' ')}`);

  const list = page('blog/index.html');
  if (!list) no('/blog/ was not built');
  else {
    const notListed = [...released.keys()].filter((s) => !list.includes(`href="/blog/${s}/"`));
    if (notListed.length) no(`/blog/ does not list: ${notListed.join(' ')}`); else ok(`/blog/ lists all ${released.size} released articles`);
    if (/class="draft-strip"/.test(list) || /class="draft-tag"/.test(list)) no('/blog/ shows a draft mark'); else ok('/blog/ shows no draft mark');
    if (/<meta name="robots" content="[^"]*noindex/.test(list)) no('/blog/ is noindex'); else ok('/blog/ is indexable');
  }

  const sm = page('sitemap.xml');
  if (!sm) no('sitemap.xml was not built');
  else {
    const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    if (!locs.includes('/blog/')) no('the sitemap does not list /blog/'); else ok('the sitemap lists /blog/');
    const absent = [...released.keys()].filter((s) => !locs.includes(`/blog/${s}/`));
    if (absent.length) no(`the sitemap misses: ${absent.join(' ')}`); else ok(`the sitemap lists all ${released.size} released articles`);
    const strangers = locs.filter((p) => /^\/blog\/[^/]+\/$/.test(p) && !released.has(p.split('/')[2]));
    if (strangers.length) no(`the sitemap lists unreleased addresses: ${strangers.join(' ')}`); else ok('the sitemap lists no draft');
  }

  const scanFor = ['index.html', 'es/index.html', 'vi/index.html', 'blog/index.html', '404.html', ...fresh.map((s) => `blog/${s}/index.html`)];
  const withBism = scanFor.filter((p) => (page(p) || '').includes('[Bism'));
  if (withBism.length) no(`"[Bism" appears in: ${withBism.join(' ')}`); else ok('no "[Bism" note anywhere checked');

  // Every internal link on the new pages must lead to a built page (and to the #part named, if any).
  const resolve = (p) => {
    const cands = p.endsWith('/') ? [`${p}index.html`] : [p, `${p}/index.html`, `${p}.html`];
    return cands.map((c) => c.replace(/^\//, '')).find((c) => existsSync(join(after, c)) && statSync(join(after, c)).isFile());
  };
  for (const s of fresh) {
    const html = page(`blog/${s}/index.html`);
    if (!html) continue;
    const hrefs = [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]))];
    let n = 0;
    for (let h of hrefs) {
      h = h.replace(/^https:\/\/bismliving\.com/, '');
      if (!h.startsWith('/') || h.startsWith('//')) continue;
      n++;
      const [pathq, frag] = h.split('#');
      const path = pathq.split('?')[0] || '/';
      const file = resolve(path);
      if (!file) { no(`/blog/${s}/ links to ${h}, which is not in the build`); continue; }
      if (frag && !new RegExp(`id="${frag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(readFileSync(join(after, file), 'utf8'))) {
        no(`/blog/${s}/ links to ${h}, but ${file} has no id="${frag}"`);
      }
    }
    ok(`/blog/${s}/: checked ${n} internal links`);
  }

  // The homepages: identical to the build before, except that the FIRST release adds the Blog links and their style.
  for (const p of ['index.html', 'es/index.html', 'vi/index.html']) {
    const b = read(before, p); const a = read(after, p);
    if (!b || !a) { no(`${p} missing in a build`); continue; }
    if (a === b) { ok(`${p} unchanged`); continue; }
    if (b.includes('href="/blog/')) { no(`${p} changed, and it already had the Blog link (only the first release may change it)`); continue; }
    let rest = a; const steps = [
      ['the Blog style block', /<style>(?:(?!<\/style>)[\s\S])*\.nav__blog(?:(?!<\/style>)[\s\S])*<\/style>/],
      ['the footer Blog link', /<div data-astro-cid-[a-z0-9]+><a href="\/blog\/" data-astro-cid-[a-z0-9]+>Blog<\/a><\/div>/],
      ['the small Blog pill', /<a class="nav__blog" href="\/blog\/" data-astro-cid-[a-z0-9]+>Blog<\/a>/],
      ['the menu Blog link', /<a href="\/blog\/" data-astro-cid-[a-z0-9]+>Blog<\/a>/],
    ];
    let shapeOk = true;
    for (const [what, re] of steps) {
      const count = (rest.match(new RegExp(re.source, 'g')) || []).length;
      if (count !== 1) { no(`${p}: expected exactly one ${what}, found ${count}`); shapeOk = false; break; }
      rest = rest.replace(re, '');
    }
    if (!shapeOk) continue;
    if (rest === b) ok(`${p} differs only by the first release's Blog links and style`);
    else no(`${p} changed in more ways than the first release's Blog links and style`);
  }

  const nf = page('404.html');
  if (!nf) no('404.html missing'); else ok(`404.html present ("${titleOf(nf)}")`);
  process.exit(bad ? 1 : 0);
} else if (cmd === 'live' || cmd === 'gone') {
  // live <site> <slugs csv> <titles json> [translations json]: one look; exit 0 when the release is fully live.
  // gone <site> <slugs csv> <titles json> [translations json]: one look; exit 0 when no new address serves its article any more.
  // translations json: [{lang, slug, title}] (translations in this release; absent in an English-only release).
  const [site, csv, titlesFile, trFile] = args;
  const slugs = csv.split(',').filter(Boolean);
  const titles = JSON.parse(readFileSync(titlesFile, 'utf8'));
  const trs = trFile ? JSON.parse(readFileSync(trFile, 'utf8')) : [];
  const bust = `release-check=${Date.now()}`;
  const get = async (p) => {
    try {
      const r = await fetch(`${site}${p}${p.includes('?') ? '&' : '?'}${bust}`, { headers: { 'cache-control': 'no-cache', pragma: 'no-cache' }, signal: AbortSignal.timeout(30000) });
      return { status: r.status, body: await r.text() };
    } catch (e) { return { status: `error (${e.cause?.code || e.name})`, body: '' }; }
  };
  let good = true;
  const say = (okay, m) => { if (!okay) good = false; console.log(`${okay ? 'ok  ' : 'not '} ${m}`); };
  if (cmd === 'live') {
    for (const s of slugs) {
      const r = await get(`/blog/${s}/`);
      const t = titleOf(r.body);
      say(r.status === 200 && t === titles[s], `/blog/${s}/ answers ${r.status}${t ? `, title "${t}"` : ''}`);
    }
    if (slugs.length || !trs.length) {
      const list = await get('/blog/');
      const unlisted = slugs.filter((s) => !list.body.includes(`href="/blog/${s}/"`));
      say(list.status === 200 && !unlisted.length, `/blog/ answers ${list.status}${unlisted.length ? `, does not list ${unlisted.join(' ')}` : ', lists them'}`);
    }
    for (const t of trs) {
      const r = await get(`/${t.lang}/blog/${t.slug}/`);
      const got = titleOf(r.body);
      say(r.status === 200 && got === t.title, `/${t.lang}/blog/${t.slug}/ answers ${r.status}${got ? `, title "${got}"` : ''}`);
    }
    for (const l of [...new Set(trs.map((t) => t.lang))]) {
      const list = await get(`/${l}/blog/`);
      const unlisted = trs.filter((t) => t.lang === l && !list.body.includes(`href="/${l}/blog/${t.slug}/"`)).map((t) => t.slug);
      say(list.status === 200 && !unlisted.length, `/${l}/blog/ answers ${list.status}${unlisted.length ? `, does not list ${unlisted.join(' ')}` : ', lists them'}`);
    }
    const sm = await get('/sitemap.xml');
    const missing = [
      ...slugs.filter((s) => !sm.body.includes(`/blog/${s}/</loc>`)),
      ...trs.filter((t) => !sm.body.includes(`/${t.lang}/blog/${t.slug}/</loc>`)).map((t) => `${t.lang}/${t.slug}`),
    ];
    say(sm.status === 200 && !missing.length, `/sitemap.xml answers ${sm.status}${missing.length ? `, misses ${missing.join(' ')}` : ', lists them'}`);
    const fake = `/no-such-page-${Date.now().toString(36)}/`;
    const nf = await get(fake);
    say(nf.status === 404, `made-up address ${fake} answers ${nf.status} (must be 404)`);
  } else {
    for (const s of slugs) {
      const r = await get(`/blog/${s}/`);
      const t = titleOf(r.body);
      say(!(r.status === 200 && t === titles[s]), `/blog/${s}/ answers ${r.status}${t ? `, title "${t}"` : ''}`);
    }
    for (const t of trs) {
      const r = await get(`/${t.lang}/blog/${t.slug}/`);
      const got = titleOf(r.body);
      say(!(r.status === 200 && got === t.title), `/${t.lang}/blog/${t.slug}/ answers ${r.status}${got ? `, title "${got}"` : ''}`);
    }
  }
  process.exit(good ? 0 : 1);
} else if (cmd === 'scan-tr') {
  // scan-tr <readyDir>/<lang> <lang> <siteContentDir en> <siteContentDir lang> <pick.json> <out.json>
  // Translations ready to go: NN-<slug>.md with checked + bismConfirmed true and `lang` = the folder,
  // whose English article is live on the branch or goes out in this run. Bad files are PROBLEMs (stop
  // the run, as for English); others are skipped with the reason (they wait).
  const [dir, lang, enDir, trDir, pickFile, out] = args;
  const pickEn = JSON.parse(readFileSync(pickFile, 'utf8')).pick;
  const english = new Map(); // slug -> { file, number, where }
  for (const f of existsSync(enDir) ? readdirSync(enDir) : []) {
    if (!NAME_RE.test(f)) continue;
    try { const d = frontmatter(readFileSync(join(enDir, f), 'utf8'), f).data; english.set(d.slug, { file: f, number: d.number, where: 'live' }); } catch { /* the build checks it */ }
  }
  for (const p of pickEn) {
    let number = null;
    try { number = frontmatter(readFileSync(join(dir, '..', p.file), 'utf8'), p.file).data.number; } catch { /* checked for English already */ }
    if (!english.has(p.slug)) english.set(p.slug, { file: p.file, number, where: 'this run' });
  }
  const live = new Map();
  for (const f of existsSync(trDir) ? readdirSync(trDir) : []) {
    if (!NAME_RE.test(f)) continue;
    try { live.set(frontmatter(readFileSync(join(trDir, f), 'utf8'), f).data.slug, f); } catch { /* the build checks it */ }
  }
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => statSync(join(dir, f)).isFile()).sort(byNumber) : [];
  const pick = []; const skipped = []; const bad = []; const waiting = [];
  for (const f of files) {
    const where = `${lang}/${f}`;
    if (!f.endsWith('.md')) { skipped.push({ file: where, why: 'not a .md file' }); continue; }
    if (!NAME_RE.test(f)) { bad.push({ file: where, why: 'name must look like NN-some-slug.md or NNN-some-slug.md' }); continue; }
    let fm;
    try { fm = frontmatter(readFileSync(join(dir, f), 'utf8'), f); } catch (e) { bad.push({ file: where, why: String(e.message || e) }); continue; }
    const d = fm.data;
    if (typeof d.slug !== 'string' || !/^[a-z0-9-]+$/.test(d.slug)) { bad.push({ file: where, why: 'no valid slug in its frontmatter' }); continue; }
    if (slugOf(f) !== d.slug) { bad.push({ file: where, why: `file name does not match its slug "${d.slug}"` }); continue; }
    if (typeof d.title !== 'string' || !d.title) { bad.push({ file: where, why: 'no title in its frontmatter' }); continue; }
    if (d.lang !== lang) { bad.push({ file: where, why: `its frontmatter says lang: ${d.lang}, but it is in ready/${lang}/` }); continue; }
    if (d.checked !== true || d.bismConfirmed !== true) {
      skipped.push({ file: where, why: `not ready (checked: ${d.checked}, bismConfirmed: ${d.bismConfirmed})` }); continue;
    }
    if (live.has(d.slug)) { skipped.push({ file: where, why: `already on the site as src/content/blog-${lang}/${live.get(d.slug)}` }); continue; }
    if (pick.some((c) => c.slug === d.slug)) { bad.push({ file: where, why: `a second file with the slug ${d.slug}` }); continue; }
    const en = english.get(d.slug);
    if (!en) { waiting.push({ file: where, why: `waits: its English article "${d.slug}" is not released and does not go out in this run` }); continue; }
    if (en.file !== f) { bad.push({ file: where, why: `its English article is ${en.file}; a translation must have the same file name` }); continue; }
    if (en.number !== undefined && en.number !== null && d.number !== en.number) { bad.push({ file: where, why: `number ${d.number}, but its English article has number ${en.number}` }); continue; }
    pick.push({ lang, file: f, slug: d.slug, title: d.title, english: en.where });
  }
  writeFileSync(out, JSON.stringify({ pick, skipped, bad, waiting }, null, 1));
  for (const s of skipped) console.log(`skipped ${s.file}: ${s.why}`);
  for (const w of waiting) console.log(`skipped ${w.file}: ${w.why}`);
  for (const b of bad) console.log(`PROBLEM ${b.file}: ${b.why}`);
  for (const p of pick) console.log(`translation ready: ${p.lang}/${p.file} (English article ${p.english === 'live' ? 'already live' : 'goes out in this run'})`);
} else if (cmd === 'check-tr') {
  // check-tr <beforeDir> <afterDir> <workDir> <new translations "lang/slug" comma-separated>
  // beforeDir = the build WITHOUT the new translations (with this run's English articles, if any).
  const [before, after, work, newCsv] = args;
  const fresh = newCsv.split(',').filter(Boolean).map((x) => { const [lang, slug] = x.split('/'); return { lang, slug }; });
  const LANGS = ['en', 'es', 'vi'];
  const SITE = 'https://bismliving.com';
  const home = { en: '/', es: '/es/', vi: '/vi/' };
  const listOf = (l) => (l === 'en' ? '/blog/' : `/${l}/blog/`);
  const artOf = (l, s) => `${listOf(l)}${s}/`;
  const released = { en: new Map(), es: new Map(), vi: new Map() };
  for (const l of LANGS) {
    const dir = join(work, l === 'en' ? 'src/content/blog' : `src/content/blog-${l}`);
    for (const f of existsSync(dir) ? readdirSync(dir).filter((f) => NAME_RE.test(f)) : []) {
      const fm = frontmatter(readFileSync(join(dir, f), 'utf8'), f);
      released[l].set(fm.data.slug, { title: fm.data.title, allowed: allowedOf(fm.data) });
    }
  }
  let bad = 0;
  const ok = (m) => console.log(`ok   ${m}`);
  const no = (m) => { bad++; console.log(`FAIL ${m}`); };
  const read = (dir, p) => { const f = join(dir, p); return existsSync(f) ? readFileSync(f, 'utf8') : null; };
  const page = (p) => read(after, p);
  const fileOf = (path) => `${path.replace(/^\//, '')}index.html`;
  const builtIn = (dir, l) => {
    const base = join(dir, l === 'en' ? 'blog' : `${l}/blog`);
    return existsSync(base) ? readdirSync(base).filter((d) => existsSync(join(base, d, 'index.html'))) : [];
  };
  const alternatesOf = (html) => {
    const m = {};
    for (const x of html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)) m[x[1]] = x[2];
    return m;
  };
  const pillOf = (html) => {
    const m = {};
    for (const x of html.matchAll(/<a href="([^"]*)" hreflang="(en|es|vi)" lang="\2"( aria-current="true")?>/g)) m[x[2]] = { href: x[1], current: Boolean(x[3]) };
    return m;
  };
  const built = Object.fromEntries(LANGS.map((l) => [l, builtIn(after, l)]));
  const hasList = Object.fromEntries(LANGS.map((l) => [l, Boolean(page(fileOf(listOf(l))))]));

  // 1. each new translated page
  for (const { lang, slug } of fresh) {
    const p = artOf(lang, slug);
    const html = page(fileOf(p));
    if (!html) { no(`${p} was not built`); continue; }
    const want = released[lang].get(slug)?.title;
    const got = titleOf(html);
    if (got !== want) no(`${p} title is "${got}", expected "${want}"`); else ok(`${p} built, title "${got}"`);
    if (!html.includes(`<html lang="${lang}">`)) no(`${p} does not say <html lang="${lang}">`); else ok(`${p} is marked lang="${lang}"`);
    if (/class="draft-strip"/.test(html)) no(`${p} carries the draft strip`); else ok(`${p} has no draft strip`);
    if (/<meta name="robots" content="[^"]*noindex/.test(html)) no(`${p} is noindex`); else ok(`${p} is indexable`);
    if (!html.includes(`<link rel="canonical" href="${SITE}${p}">`)) no(`${p} has no canonical link to itself`); else ok(`${p} canonical is itself`);
    const prose = /<div class="prose">([\s\S]*?)<\/div>\s*(?:<p class="article__notice"|<aside class="article-cta")/.exec(html);
    const text = prose ? decode(prose[1].replace(/<[^>]+>/g, ' ')) : '';
    if (!prose) no(`${p}: the article text was not found in the page`);
    const notes = (text.match(/\[[^\]\n]*\]/g) || []).filter((n) => !(released[lang].get(slug)?.allowed || []).includes(n));
    if (notes.length) no(`${p} shows bracketed note text: ${notes.join(' ')}`); else ok(`${p} shows no bracketed note`);
    if ((html || '').includes('[Bism')) no(`"[Bism" appears in ${p}`);
  }

  // 2. pages only for released translations, every released translation has one
  for (const l of ['es', 'vi']) {
    const extra = built[l].filter((s) => !released[l].has(s));
    const missing = [...released[l].keys()].filter((s) => !built[l].includes(s));
    if (extra.length) no(`/${l}/blog/: pages built for translations that are not released: ${extra.join(' ')}`);
    else ok(`/${l}/blog/: a page for released translations only (${built[l].length})`);
    if (missing.length) no(`/${l}/blog/: released translations with no page: ${missing.join(' ')}`);
    const orphan = [...released[l].keys()].filter((s) => !released.en.has(s));
    if (orphan.length) no(`${l} translations whose English article is not released: ${orphan.join(' ')}`);
  }

  // 3. the list pages and search indexes
  for (const l of ['es', 'vi']) {
    if (!released[l].size) { if (hasList[l]) no(`/${l}/blog/ is built but has no released translation`); continue; }
    const list = page(fileOf(listOf(l)));
    if (!list) { no(`/${l}/blog/ was not built`); continue; }
    const notListed = [...released[l].keys()].filter((s) => !list.includes(`href="${artOf(l, s)}"`));
    if (notListed.length) no(`/${l}/blog/ does not list: ${notListed.join(' ')}`); else ok(`/${l}/blog/ lists all ${released[l].size} released translations`);
    if (/class="draft-strip"/.test(list) || /class="draft-tag"/.test(list)) no(`/${l}/blog/ shows a draft mark`); else ok(`/${l}/blog/ shows no draft mark`);
    if (/<meta name="robots" content="[^"]*noindex/.test(list)) no(`/${l}/blog/ is noindex`); else ok(`/${l}/blog/ is indexable`);
    if (!list.includes(`<html lang="${l}">`)) no(`/${l}/blog/ does not say <html lang="${l}">`);
    if (list.includes('[Bism')) no(`"[Bism" appears in /${l}/blog/`);
    const idx = page(`${l}/blog/search-index.json`);
    let idxSlugs = [];
    try { idxSlugs = JSON.parse(idx).items.map((x) => x.s); } catch { /* reported below */ }
    const notIndexed = [...released[l].keys()].filter((s) => !idxSlugs.includes(s));
    if (!idx || notIndexed.length) no(`/${l}/blog/search-index.json ${idx ? `misses ${notIndexed.join(' ')}` : 'was not built'}`);
    else ok(`/${l}/blog/search-index.json has all ${released[l].size}`);
  }

  // 4. hreflang: every article and list page names exactly the language versions in the build (each
  //    one itself included) plus x-default = English; a page with no other version names none. So the
  //    links are reciprocal between every built pair.
  const slugs = new Set(LANGS.flatMap((l) => built[l]));
  let pairs = 0;
  for (const s of slugs) {
    const versions = LANGS.filter((l) => built[l].includes(s));
    const want = versions.length < 2 ? {} : Object.fromEntries([...versions.map((l) => [l, `${SITE}${artOf(l, s)}`]), ['x-default', `${SITE}${artOf('en', s)}`]]);
    for (const l of versions) {
      const got = alternatesOf(page(fileOf(artOf(l, s))));
      if (JSON.stringify(got) !== JSON.stringify(want)) no(`${artOf(l, s)} hreflang ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
      else pairs += Math.max(0, versions.length - 1);
    }
  }
  {
    const versions = LANGS.filter((l) => hasList[l]);
    const want = versions.length < 2 ? {} : Object.fromEntries([...versions.map((l) => [l, `${SITE}${listOf(l)}`]), ['x-default', `${SITE}${listOf('en')}`]]);
    for (const l of versions) {
      const got = alternatesOf(page(fileOf(listOf(l))));
      if (JSON.stringify(got) !== JSON.stringify(want)) no(`${listOf(l)} hreflang ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
    }
  }
  ok(`hreflang checked on every article and list page (${pairs} links between language versions, all reciprocal unless listed above)`);

  // 5. the language pill on every blog page: the article in that language, else that language's list,
  //    else its homepage; the page's own language marked and leading to its homepage.
  let pills = 0;
  for (const l of LANGS) {
    for (const s of [...built[l], null]) {
      const path = s ? artOf(l, s) : listOf(l);
      const html = page(fileOf(path));
      if (!html) continue;
      const got = pillOf(html);
      for (const x of LANGS) {
        const want = x === l ? home[x] : s && built[x].includes(s) ? artOf(x, s) : hasList[x] ? listOf(x) : home[x];
        if (!got[x] || got[x].href !== want || got[x].current !== (x === l)) no(`${path}: the ${x} button leads to ${got[x]?.href} (current: ${got[x]?.current}), expected ${want}${x === l ? ' (current)' : ''}`);
        else pills++;
      }
    }
  }
  ok(`language pill checked on every blog page (${pills} buttons)`);

  // 6. sitemap
  const sm = page('sitemap.xml');
  if (!sm) no('sitemap.xml was not built');
  else {
    const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    for (const l of ['es', 'vi']) {
      if (!released[l].size) continue;
      if (!locs.includes(listOf(l))) no(`the sitemap does not list ${listOf(l)}`);
      const absent = [...released[l].keys()].filter((s) => !locs.includes(artOf(l, s)));
      if (absent.length) no(`the sitemap misses ${l}: ${absent.join(' ')}`); else ok(`the sitemap lists ${listOf(l)} and all ${released[l].size} released ${l} translations`);
      const strangers = locs.filter((p) => p.startsWith(`/${l}/blog/`) && p !== listOf(l) && !released[l].has(p.split('/')[3]));
      if (strangers.length) no(`the sitemap lists unreleased ${l} addresses: ${strangers.join(' ')}`);
    }
    for (const { lang, slug } of fresh) {
      const entry = sm.split('<url>').find((u) => u.includes(`<loc>${SITE}${artOf('en', slug)}</loc>`)) || '';
      if (!entry.includes(`hreflang="${lang}" href="${SITE}${artOf(lang, slug)}"`)) no(`the sitemap entry of ${artOf('en', slug)} does not name its ${lang} version`);
    }
  }

  // 7. internal links on the new translated pages lead to built pages (and to the #part named)
  const resolve = (p) => {
    const cands = p.endsWith('/') ? [`${p}index.html`] : [p, `${p}/index.html`, `${p}.html`];
    return cands.map((c) => c.replace(/^\//, '')).find((c) => existsSync(join(after, c)) && statSync(join(after, c)).isFile());
  };
  for (const { lang, slug } of fresh) {
    const p = artOf(lang, slug);
    const html = page(fileOf(p));
    if (!html) continue;
    const hrefs = [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]))];
    let n = 0;
    for (let h of hrefs) {
      h = h.replace(/^https:\/\/bismliving\.com/, '');
      if (!h.startsWith('/') || h.startsWith('//')) continue;
      n++;
      const [pathq, frag] = h.split('#');
      const path = pathq.split('?')[0] || '/';
      const file = resolve(path);
      if (!file) { no(`${p} links to ${h}, which is not in the build`); continue; }
      if (frag && !new RegExp(`id="${frag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(readFileSync(join(after, file), 'utf8'))) {
        no(`${p} links to ${h}, but ${file} has no id="${frag}"`);
      }
    }
    ok(`${p}: checked ${n} internal links`);
  }

  // 8. the homepages: as before, except that a language's FIRST translation moves that homepage's
  //    Blog links (menu, small pill, footer) from /blog/ to /es/blog/ or /vi/blog/.
  for (const [p, l] of [['index.html', 'en'], ['es/index.html', 'es'], ['vi/index.html', 'vi']]) {
    const b = read(before, p); const a = read(after, p);
    if (!b || !a) { no(`${p} missing in a build`); continue; }
    if (a === b) { ok(`${p} unchanged`); continue; }
    if (l === 'en') { no(`${p} changed (only the Spanish and Vietnamese homepages may, by their Blog link address)`); continue; }
    const mine = `href="/${l}/blog/"`;
    if (b.includes(mine)) { no(`${p} changed, and its Blog links already led to /${l}/blog/`); continue; }
    const n = a.split(mine).length - 1;
    const back = a.split(mine).join('href="/blog/"');
    if (n === 3 && back === b) ok(`${p} differs only by its 3 Blog links now leading to /${l}/blog/ (first ${l} translation)`);
    else no(`${p} changed in more ways than its Blog links moving to /${l}/blog/ (${n} moved)`);
  }

  // 9. the English blog pages: as before, except for hreflang links and the language pill's addresses
  //    (both checked above).
  const strip = (html) => html
    .replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]+">/g, '')
    .replace(/<a href="[^"]*" hreflang="(es|vi)" lang="\1">/g, '<a hreflang="$1">');
  let same = 0;
  for (const s of [...builtIn(before, 'en'), null]) {
    const p = s ? fileOf(artOf('en', s)) : fileOf('/blog/');
    const b = read(before, p); const a = read(after, p);
    if (!b) continue;
    if (!a) { no(`${p} disappeared`); continue; }
    if (strip(a) !== strip(b)) no(`${p} changed in more ways than hreflang links and the language pill`); else same++;
  }
  const newEn = built.en.filter((s) => !builtIn(before, 'en').includes(s));
  if (newEn.length) no(`English pages appeared in the translation step: ${newEn.join(' ')}`);
  ok(`${same} English blog pages differ from before at most by hreflang links and language-pill addresses`);
  for (const p of ['404.html', 'blog/search-index.json']) {
    const b = read(before, p); const a = read(after, p);
    if (b !== a) no(`${p} changed`); else ok(`${p} unchanged`);
  }
  process.exit(bad ? 1 : 0);
} else {
  console.error(`unknown helper command ${cmd}`);
  process.exit(2);
}
JS

# ---- 1. anything in ready/ at all? (no network needed to say "nothing ready") ----
any_ready() {   # an .md file in ready/ or in ready/es/, ready/vi/
  local d
  for d in "$READY" $(for l in $TR_LANGS; do echo "$READY/$l"; done); do
    if [ -d "$d" ] && [ -n "$(find "$d" -maxdepth 1 -type f -name '*.md' -print -quit)" ]; then return 0; fi
  done
  return 1
}
if ! any_ready; then
  echo "Nothing is ready: no article file in $READY."
  history "NOTHING-READY"
  notify "Bism blog: nothing to release" "No article is in $READY, so nothing went out this week."
  exit 0
fi

# ---- 2. the job's own clone: fetch, must be clean and equal to the remote ----
if [ ! -d "$WORK/.git" ]; then
  echo "-- cloning $REPO_URL into $WORK"
  mkdir -p "$(dirname "$WORK")"
  if ! git clone -q --branch "$BRANCH" "$REPO_URL" "$WORK"; then fail "Could not clone $REPO_URL."; fi
fi
ORIGIN_URL="$(git -C "$WORK" remote get-url origin)"
if [ "$ORIGIN_URL" != "$REPO_URL" ]; then fail "The work clone $WORK points at $ORIGIN_URL, not $REPO_URL."; fi
if ! git -C "$WORK" fetch -q origin "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH"; then fail "Could not fetch $BRANCH from $REPO_URL."; fi
if [ "$(git -C "$WORK" symbolic-ref -q --short HEAD || true)" != "$BRANCH" ]; then fail "The work clone is not on the branch $BRANCH."; fi
if [ -n "$(git -C "$WORK" status --porcelain --untracked-files=all)" ]; then
  fail "The work clone $WORK has changes nobody should have made there: $(git -C "$WORK" status --porcelain | head -5 | tr '\n' ' ')"
fi
if git -C "$WORK" merge-base --is-ancestor HEAD "origin/$BRANCH"; then
  if ! git -C "$WORK" merge -q --ff-only "origin/$BRANCH"; then fail "Could not bring the work clone up to origin/$BRANCH."; fi
else
  fail "The work clone has commits that are not on the remote $BRANCH (an earlier run that could not push?). Look at $WORK."
fi
BASE_SHA="$(git -C "$WORK" rev-parse HEAD)"
if [ "$BASE_SHA" != "$(git -C "$WORK" rev-parse "origin/$BRANCH")" ]; then fail "The work clone is not equal to origin/$BRANCH."; fi
echo "remote $BRANCH is at $BASE_SHA ($(git -C "$WORK" log -1 --format=%s))"

# The blog code itself must already be live: this job only adds articles.
for f in src/content.config.ts src/lib/blog.ts 'src/pages/blog/[slug].astro' 'src/pages/blog/[...index].astro' src/pages/404.astro src/pages/sitemap.xml.ts tools/check-blog.mjs; do
  if ! git -C "$WORK" cat-file -e "HEAD:$f" 2>/dev/null; then
    fail "The blog code is not on the remote $BRANCH yet ($f is missing). Publishing the blog code is a one-time step done by a person first."
  fi
done
if ! git -C "$WORK" show HEAD:src/content.config.ts | grep -q "base: './src/content/blog'"; then
  fail "src/content.config.ts on $BRANCH does not read src/content/blog the way this job expects."
fi
echo "blog code is on $BRANCH: ok"

# Translations need their pages on the branch too; without them, translations wait (English still goes out).
TR_ON=0
TR_FILES_READY=0
for l in $TR_LANGS; do
  if [ -d "$READY/$l" ] && [ -n "$(find "$READY/$l" -maxdepth 1 -type f -name '*.md' -print -quit)" ]; then TR_FILES_READY=1; fi
done
if [ "$TR_FILES_READY" = 1 ]; then
  if git -C "$WORK" cat-file -e 'HEAD:src/pages/[lang]/blog/[slug].astro' 2>/dev/null \
     && git -C "$WORK" cat-file -e 'HEAD:src/lib/i18n.ts' 2>/dev/null \
     && git -C "$WORK" show HEAD:src/content.config.ts | grep -q 'src/content/blog-'; then
    TR_ON=1
    echo "translation pages are on $BRANCH: ok"
  else
    echo "note: translations are in $READY/es or $READY/vi, but the translation pages are not on $BRANCH yet; they wait (English articles are not affected)."
  fi
fi

# ---- 3. pick ----
PICK="$TMP/pick.json"
if ! node "$HELPER" scan "$READY" "$DRAFTS/QUEUE.txt" "$WORK/src/content/blog" "$PER_WEEK" "$PICK"; then fail "Could not read the files in $READY."; fi
BAD="$(node "$HELPER" field "$PICK" 'j.bad.length')"
if [ "$BAD" != 0 ]; then fail "$BAD file(s) in $READY are not usable (see PROBLEM lines in the log); fix or remove them."; fi
if [ "$(node "$HELPER" field "$PICK" 'j.queueMissing')" = true ]; then echo "note: $DRAFTS/QUEUE.txt is missing; going by file name"; fi
SLUGS="$(node "$HELPER" field "$PICK" 'j.pick.map(p => p.slug).join(" ")')"
FILES="$(node "$HELPER" field "$PICK" 'j.pick.map(p => p.file).join(" ")')"
LATER="$(node "$HELPER" field "$PICK" 'j.later.length')"

# Translations: each language's ready folder; a PROBLEM file stops the run as for English.
TR_LIST=""      # "es/01-x.md vi/01-x.md" (paths inside ready/ and inside released/<date>/)
TR_KEYS=""      # "es/x vi/x" (language/slug)
M=0
if [ "$TR_ON" = 1 ]; then
  echo '[]' > "$TMP/tr.json"
  for l in $TR_LANGS; do
    if ! node "$HELPER" scan-tr "$READY/$l" "$l" "$WORK/src/content/blog" "$WORK/src/content/blog-$l" "$PICK" "$TMP/pick-$l.json"; then fail "Could not read the files in $READY/$l."; fi
    TBAD="$(node "$HELPER" field "$TMP/pick-$l.json" 'j.bad.length')"
    if [ "$TBAD" != 0 ]; then fail "$TBAD translation file(s) in $READY/$l are not usable (see PROBLEM lines in the log); fix or remove them."; fi
    TR_LIST="$TR_LIST $(node "$HELPER" field "$TMP/pick-$l.json" 'j.pick.map(p => p.lang + "/" + p.file).join(" ")')"
    TR_KEYS="$TR_KEYS $(node "$HELPER" field "$TMP/pick-$l.json" 'j.pick.map(p => p.lang + "/" + p.slug).join(" ")')"
  done
  node -e 'const fs=require("fs");const out=[];for(const f of process.argv.slice(2)){if(fs.existsSync(f))for(const p of JSON.parse(fs.readFileSync(f,"utf8")).pick)out.push({lang:p.lang,slug:p.slug,title:p.title});}fs.writeFileSync(process.argv[1],JSON.stringify(out));' "$TMP/tr.json" $(for l in $TR_LANGS; do echo "$TMP/pick-$l.json"; done)
  TR_LIST="$(xargs <<< "$TR_LIST")"; TR_KEYS="$(xargs <<< "$TR_KEYS")"
  M="$(wc -w <<< "$TR_KEYS")"
fi
# What this run releases, in words (an English-only run says it as before).
TR_NOTE=""
if [ "$M" != 0 ]; then TR_NOTE=" + $M translation(s) ($TR_KEYS)"; fi

if [ -z "$SLUGS" ] && [ "$M" != 0 ]; then
  echo "no English article to release; translations only"
elif [ -z "$SLUGS" ]; then
  echo "Nothing is ready: no file in $READY has checked: true and bismConfirmed: true (and is not already live)."
  history "NOTHING-READY"
  notify "Bism blog: nothing to release" "No article in $READY is marked checked and confirmed by Bism, so nothing went out this week."
  exit 0
fi
N="$(wc -w <<< "$SLUGS")"
if [ "$N" != 0 ]; then echo "to release ($N): $SLUGS"; fi
if [ "$M" != 0 ]; then echo "translations to release ($M): $TR_KEYS"; fi
node "$HELPER" field "$PICK" 'JSON.stringify(Object.fromEntries(j.pick.map(p => [p.slug, p.title])))' > "$TMP/titles.json"

# ---- 4. build the site as it is now (to compare with afterwards) ----
echo "-- npm ci"
if ! (cd "$WORK" && npm ci --no-audit --no-fund --loglevel=error > "$TMP/npm-ci.log" 2>&1); then tail -20 "$TMP/npm-ci.log"; fail "npm ci failed."; fi
echo "-- build without the new articles (what is live now)"
if ! (cd "$WORK" && npx astro build --outDir "$TMP/before" > "$TMP/build-before.log" 2>&1); then
  tail -20 "$TMP/build-before.log"; fail "The build of the remote $BRANCH as it is failed."
fi
if [ -n "$(git -C "$WORK" status --porcelain --untracked-files=all)" ]; then fail "npm ci or the build changed files in the clone: $(git -C "$WORK" status --porcelain | head -5 | tr '\n' ' ')"; fi

# The site's own article checks (sources, picture, links between articles), from the clone.
site_check() {   # site_check <what, for the message> <log name> <check-blog.mjs arguments>...
  local what="$1" log="$TMP/$2.log"; shift 2
  if ! node "$WORK/tools/check-blog.mjs" "$@" > "$log" 2>&1; then
    cat "$log"
    fail "$what: $(grep '^FAIL' "$log" | sed 's/^FAIL //' | head -3 | tr '\n' ' ')"
  fi
  cat "$log"
}
# Copies the pictures the given articles name from ready/images/ into the site (unless they are there already).
IMAGES_DONE=""   # picture files to tidy away from ready/images/ afterwards
bring_images() {
  local list i src dest
  if ! list="$(node "$WORK/tools/check-blog.mjs" images "$@" | sort -u)"; then fail "Could not read which pictures the articles need."; fi
  for i in $list; do
    if ! [[ "$i" =~ ^[a-z0-9-]+\.(png|jpg|webp|svg)$ ]]; then fail "An article names a picture with an unusable file name: $i"; fi
    src="$READY/images/$i"; dest="$WORK/public/blog-images/$i"
    if [ -e "$dest" ]; then
      if [ -e "$src" ] && ! cmp -s "$src" "$dest"; then fail "$src is not the picture of that name already on the site; give it a new name."; fi
    else
      if [ ! -f "$src" ]; then fail "An article needs the picture $i, which is not in $READY/images and not on the site."; fi
      mkdir -p "$WORK/public/blog-images"
      if ! cp "$src" "$dest"; then fail "Could not copy the picture $i into the site."; fi
      NEW_PATHS+=("public/blog-images/$i")
      echo "picture: $i"
    fi
    if [ -e "$src" ] && [[ " $IMAGES_DONE " != *" $i "* ]]; then IMAGES_DONE="$IMAGES_DONE $i"; fi
  done
}

# ---- 5. copy into the site, adding today's date (the text is not touched) ----
COPIED=1
NEW_PATHS=()
for f in $FILES; do
  if [ -e "$WORK/src/content/blog/$f" ]; then fail "src/content/blog/$f already exists on $BRANCH."; fi
  if ! node "$HELPER" stamp "$READY/$f" "$WORK/src/content/blog/$f" "$TODAY"; then fail "Could not copy $f into the site."; fi
  NEW_PATHS+=("src/content/blog/$f")
done
if [ "$N" != 0 ]; then
CHECK_ARGS=()
for f in $FILES; do CHECK_ARGS+=("$WORK/src/content/blog/$f"); done
bring_images "${CHECK_ARGS[@]}"
CHANGED="$(git -C "$WORK" status --porcelain --untracked-files=all | sed 's/^...//' | sort | tr '\n' ' ')"
EXPECTED="$(printf '%s\n' "${NEW_PATHS[@]}" | sort | tr '\n' ' ')"
if [ "$CHANGED" != "$EXPECTED" ]; then fail "After copying, the clone changed in unexpected ways: $CHANGED"; fi
fi

# ---- 6. checks; any failure stops everything ----
if [ "$N" != 0 ]; then
echo "-- check: numbers, sources and pictures of the articles"
site_check "An article in ready/ is not usable" files files "${CHECK_ARGS[@]}"
echo "-- check: no bracketed note left in the articles"
if ! node "$HELPER" notes "${CHECK_ARGS[@]}" > "$TMP/notes.log" 2>&1; then
  cat "$TMP/notes.log"
  fail "An article in ready/ still has a bracketed note: $(grep '^FAIL' "$TMP/notes.log" | sed 's|^FAIL .*/||' | head -3 | tr '\n' ' ')"
fi
cat "$TMP/notes.log"

echo "-- build with the new articles"
if ! (cd "$WORK" && npx astro build --outDir "$TMP/after" > "$TMP/build-after.log" 2>&1); then
  tail -20 "$TMP/build-after.log"; fail "The build with the new articles failed (log above)."
fi
grep -E "page\(s\) built" "$TMP/build-after.log" || true
echo "-- checks on the built site"
if ! node "$HELPER" check "$TMP/before" "$TMP/after" "$WORK/src/content/blog" "$(tr ' ' ',' <<< "$SLUGS")" > "$TMP/check.log" 2>&1; then
  cat "$TMP/check.log"
  fail "A check on the built site failed: $(grep '^FAIL' "$TMP/check.log" | sed 's/^FAIL //' | head -3 | tr '\n' ' ')"
fi
cat "$TMP/check.log"
site_check "A check on the articles of the built site failed" site site "$TMP/after"
else
  ln -s "$TMP/before" "$TMP/after"   # no English article: the site before the translations is the site as it is
fi

# ---- 6b. translations: copied after the English articles are built and checked, then built and checked again ----
if [ "$M" != 0 ]; then
  echo "-- copy the translations (with today's date)"
  for t in $TR_LIST; do
    l="${t%%/*}"; f="${t#*/}"
    mkdir -p "$WORK/src/content/blog-$l"
    if [ -e "$WORK/src/content/blog-$l/$f" ]; then fail "src/content/blog-$l/$f already exists on $BRANCH."; fi
    if ! node "$HELPER" stamp "$READY/$l/$f" "$WORK/src/content/blog-$l/$f" "$TODAY"; then fail "Could not copy $l/$f into the site."; fi
    NEW_PATHS+=("src/content/blog-$l/$f")
  done
  CHECK_ARGS=()
  for t in $TR_LIST; do CHECK_ARGS+=("$WORK/src/content/blog-${t%%/*}/${t#*/}"); done
  bring_images "${CHECK_ARGS[@]}"
  CHANGED="$(git -C "$WORK" status --porcelain --untracked-files=all | sed 's/^...//' | sort | tr '\n' ' ')"
  EXPECTED="$(printf '%s\n' "${NEW_PATHS[@]}" | sort | tr '\n' ' ')"
  if [ "$CHANGED" != "$EXPECTED" ]; then fail "After copying the translations, the clone changed in unexpected ways: $CHANGED"; fi
  echo "-- check: numbers, sources and pictures of the translations"
  site_check "A translation in ready/es or ready/vi is not usable" files-tr files "${CHECK_ARGS[@]}"
  echo "-- check: no bracketed note left in the translations"
  if ! node "$HELPER" notes "${CHECK_ARGS[@]}" > "$TMP/notes-tr.log" 2>&1; then
    cat "$TMP/notes-tr.log"
    fail "A translation in ready/es or ready/vi still has a bracketed note: $(grep '^FAIL' "$TMP/notes-tr.log" | sed 's|^FAIL .*/src/content/||' | head -3 | tr '\n' ' ')"
  fi
  cat "$TMP/notes-tr.log"
  echo "-- build with the new translations"
  if ! (cd "$WORK" && npx astro build --outDir "$TMP/after-tr" > "$TMP/build-after-tr.log" 2>&1); then
    tail -20 "$TMP/build-after-tr.log"; fail "The build with the new translations failed (log above)."
  fi
  grep -E "page\(s\) built" "$TMP/build-after-tr.log" || true
  echo "-- checks on the built site with the translations"
  if ! node "$HELPER" check-tr "$TMP/after" "$TMP/after-tr" "$WORK" "$(tr ' ' ',' <<< "$TR_KEYS")" > "$TMP/check-tr.log" 2>&1; then
    cat "$TMP/check-tr.log"
    fail "A check on the built site with the translations failed: $(grep '^FAIL' "$TMP/check-tr.log" | sed 's/^FAIL //' | head -3 | tr '\n' ' ')"
  fi
  cat "$TMP/check-tr.log"
  site_check "A check on the articles of the built site failed" site-tr site "$TMP/after-tr"
fi
if [ -n "$(git -C "$WORK" status --porcelain --untracked-files=all | grep -v -E '^\?\? (src/content/blog(-es|-vi)?|public/blog-images)/' || true)" ]; then
  fail "The build changed tracked files: $(git -C "$WORK" status --porcelain | tr '\n' ' ')"
fi

if [ "$DRY" = 1 ]; then
  echo "-- check: may this computer push to $BRANCH? (git push --dry-run, sends nothing)"
  if ! git -C "$WORK" push --dry-run -q origin "$BASE_SHA:refs/heads/$BRANCH" 9>&-; then fail "This computer cannot push to $REPO_URL (sign-in?). A real run would stop at the push."; fi
  echo "push access: ok"
  echo "DRY RUN finished: every check passed. A real run would now commit and push $N article(s)$TR_NOTE to $BRANCH of $REPO_URL ($SLUGS), wait for $SITE to show them, then move them from $READY to $DRAFTS/released/$TODAY/. $LATER more are ready for a later run."
  history "OK $N would go out ($SLUGS)$TR_NOTE"
  exit 0
fi

# ---- 7. commit and push ----
MSG_LIST="$(for s in $SLUGS; do echo "- /blog/$s/"; done; for t in $TR_KEYS; do echo "- /${t%%/*}/blog/${t#*/}/"; done)"
SUBJECT="Blog: release $N article(s) ($TODAY)"
if [ "$M" != 0 ] && [ "$N" != 0 ]; then SUBJECT="Blog: release $N article(s) and $M translation(s) ($TODAY)"; fi
if [ "$M" != 0 ] && [ "$N" = 0 ]; then SUBJECT="Blog: release $M translation(s) ($TODAY)"; fi
if ! git -C "$WORK" add -- "${NEW_PATHS[@]}"; then fail "git add failed."; fi
if ! git -C "$WORK" commit -q -m "$SUBJECT" -m "$MSG_LIST" -m "Released by the weekly job (tools/blog-release.sh): each article was in ready/, marked checked and confirmed by Bism."; then fail "git commit failed."; fi
COMMITTED=1
RELEASE_SHA="$(git -C "$WORK" rev-parse HEAD)"
if ! git -C "$WORK" fetch -q origin "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH"; then fail "Could not fetch again before pushing."; fi
if [ "$(git -C "$WORK" rev-parse "origin/$BRANCH")" != "$BASE_SHA" ]; then fail "Someone pushed to $BRANCH while the job ran; trying again next time."; fi
echo "-- pushing $RELEASE_SHA to $BRANCH"
if ! git -C "$WORK" push -q origin "HEAD:refs/heads/$BRANCH" 9>&-; then fail "git push was refused."; fi
PUSHED=1
history "PUSHED $RELEASE_SHA ($SLUGS)$TR_NOTE"
# From here on the release is on the remote: an unexpected error must not claim "nothing was published".
trap 'trap - ERR; echo "ERROR after the push, line $LINENO ($BASH_COMMAND)"; history "ERROR-AFTER-PUSH line $LINENO"; notify "Bism blog release: CHECK THE SITE" "The release $RELEASE_SHA was pushed, then the job hit an error (line $LINENO). Log: $LOG"; exit 3' ERR

# ---- 8. wait for the live site ----
wait_for() {   # $1 = live|gone; returns 0 when it came true within WAIT seconds
  local deadline=$((SECONDS + WAIT)) round=0
  while :; do
    round=$((round + 1))
    echo "-- look $round at $SITE ($1)"
    if [ "$M" != 0 ]; then
      if node "$HELPER" "$1" "$SITE" "$(tr ' ' ',' <<< "$SLUGS")" "$TMP/titles.json" "$TMP/tr.json"; then return 0; fi
    elif node "$HELPER" "$1" "$SITE" "$(tr ' ' ',' <<< "$SLUGS")" "$TMP/titles.json"; then return 0; fi
    if [ $((SECONDS + POLL)) -gt "$deadline" ]; then return 1; fi
    sleep "$POLL"
  done
}
if wait_for live; then
  DEST="$DRAFTS/released/$TODAY"
  MOVE_NOTE=""
  if ! mkdir -p "$DEST"; then MOVE_NOTE="could not create $DEST"; fi
  if [ -z "$MOVE_NOTE" ]; then
    for f in $FILES; do
      if [ -e "$DEST/$f" ]; then MOVE_NOTE="$DEST/$f already exists, $f left in ready/"; continue; fi
      if ! mv "$READY/$f" "$DEST/$f"; then MOVE_NOTE="could not move $f"; fi
    done
    for t in $TR_LIST; do
      if ! mkdir -p "$DEST/${t%%/*}"; then MOVE_NOTE="could not create $DEST/${t%%/*}"; continue; fi
      if [ -e "$DEST/$t" ]; then MOVE_NOTE="$DEST/$t already exists, $t left in ready/"; continue; fi
      if ! mv "$READY/$t" "$DEST/$t"; then MOVE_NOTE="could not move $t"; fi
    done
    for i in $IMAGES_DONE; do
      if ! mkdir -p "$DEST/images"; then MOVE_NOTE="could not create $DEST/images"; continue; fi
      if [ -e "$DEST/images/$i" ]; then MOVE_NOTE="$DEST/images/$i already exists, $i left in ready/images/"; continue; fi
      if ! mv "$READY/images/$i" "$DEST/images/$i"; then MOVE_NOTE="could not move $i"; fi
    done
  fi
  if [ -n "$MOVE_NOTE" ]; then
    history "RELEASED $N ($SLUGS)$TR_NOTE as $RELEASE_SHA, but $MOVE_NOTE"
    notify "Bism blog: $N article(s)$TR_NOTE live, files not tidied" "$SLUGS $TR_KEYS is live, but $MOVE_NOTE. Log: $LOG"
    exit 1
  fi
  history "RELEASED $N ($SLUGS)$TR_NOTE as $RELEASE_SHA"
  if [ "$M" = 0 ]; then
    notify "Bism blog: $N article(s) live" "Now on $SITE/blog/: $SLUGS. $LATER more ready for the next run."
  elif [ "$N" = 0 ]; then
    notify "Bism blog: $M translation(s) live" "Now on $SITE: $TR_KEYS."
  else
    notify "Bism blog: $N article(s) and $M translation(s) live" "Now on $SITE: $SLUGS $TR_KEYS. $LATER more ready for the next run."
  fi
  echo "== done: released $N$TR_NOTE"
  exit 0
fi

# ---- 9. it did not come true: undo ----
trap - ERR
echo "-- the live site did not show the release within $WAIT seconds: rolling back"
mkdir -p "$CONF"; touch "$CONF/PAUSED"   # stop next week's run until a person has looked
if ! git -C "$WORK" revert --no-edit "$RELEASE_SHA" > /dev/null; then
  history "ROLLBACK-FAILED revert of $RELEASE_SHA"
  notify "Bism blog: ROLL BACK FAILED" "The release $RELEASE_SHA did not show on $SITE and git revert failed. Undo it by hand. The job is paused. Log: $LOG"
  exit 2
fi
git -C "$WORK" commit -q --amend -m "Revert the blog release of $TODAY: the live site did not show it" -m "Reverts $RELEASE_SHA ($SLUGS$( [ "$M" = 0 ] || echo " $TR_KEYS" )). The weekly job (tools/blog-release.sh) did this by itself after waiting $WAIT seconds." || true
if ! git -C "$WORK" push -q origin "HEAD:refs/heads/$BRANCH" 9>&-; then
  history "ROLLBACK-FAILED push of the revert"
  notify "Bism blog: ROLL BACK FAILED" "The release $RELEASE_SHA did not show on $SITE and the revert could not be pushed. The job is paused. Log: $LOG"
  exit 2
fi
echo "revert pushed: $(git -C "$WORK" rev-parse HEAD)"
if wait_for gone; then
  history "ROLLED-BACK $RELEASE_SHA ($SLUGS)$TR_NOTE; job paused"
  notify "Bism blog: release rolled back" "The new articles did not show correctly on $SITE, so the job took them back out. It is now paused ($CONF/PAUSED). Log: $LOG"
else
  history "ROLLED-BACK-ON-MAIN $RELEASE_SHA but the site still shows them; job paused"
  notify "Bism blog: rolled back, site still shows them" "The revert is pushed, but $SITE still shows the new articles after $WAIT seconds. Check the site. The job is paused. Log: $LOG"
fi
exit 1
