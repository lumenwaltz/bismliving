# The Thursday blog release (`tools/blog-release.sh`)

A small job that puts finished blog articles on bismliving.com once a week,
on Thursdays, the same way the Lanterlink site does it. No AI and no person is
involved when it runs. It is **not switched on**: the timer files in
`tools/systemd/` are examples only, and nothing is installed.

## What an article may carry

File name `NN-<slug>.md`, from article 100 on `NNN-<slug>.md`; `number` is the
same number. Besides the fields every article has (`slug`, `title`,
`description`, `keyword`, `checked`, `bismConfirmed`, `internalLinks`), these
are optional; an article without them looks as it always did:

```yaml
h1: "The headline on the page"       # when it differs from the search title
sources:                             # shown at the end, before the closing notice
  - title: "Title of the page"
    publisher: "Who publishes it"
    url: "https://..."               # https only
    read: 2026-12-24                 # the day it was read
    lang: es                         # only when the source is not in English (es, vi)
image:                               # a picture that explains something
  file: name-of-the-file.png         # png, jpg, webp or svg; small letters, digits, hyphens
  alt: "What the picture shows"
  caption: "A line under it"         # optional
  width: 1200                        # its real size in pixels; the job checks it
  height: 480
reviewedBy:                          # only a real person who agreed to be named
  name: "..."
  role: "..."
dateModified: 2027-01-15             # after a real change to a live article: shows "Updated", moves the sitemap date
linkFrom: ...                        # notes for whoever edits; no page shows them
diagram: "..."
```

- **Translations** show their English article's `sources` (any list of their
  own is ignored) with one line saying the sources are in English. `h1`,
  `image` (with its own `alt` and `caption`) and `reviewedBy` come from the
  translation's own file; without them it has none.
- **Pictures** go in `ready/images/`; the job puts them in
  `public/blog-images/` in the same release. They appear after the opening,
  before the first section heading. On a phone a picture is about 325 pixels
  wide, so few words in large letters. In a preview build, a draft's picture is
  read from `<drafts>/images/`.
- **Drawings** (steps, sums, bars) are made by `tools/diagrams/make.mjs` from the
  words in `tools/diagrams/content.mjs`, in the three languages; `--write` also
  puts them into the released articles. When an article's facts change, change
  its drawing too.
- **Related articles** are chosen by how close the English texts are
  (`src/lib/related.ts`), and every article is linked from at least one other.
- **Share picture:** `public/share/bism-<lang>.png`, drawn by
  `tools/share-images/make.sh`. An article's own picture is shared instead only
  when it is at least 1200 wide and about 1.9 to 1.
- **By hand:** `npm run check:blog` builds the site and runs the article checks
  of `tools/check-blog.mjs` on everything released.

## How an article goes out

1. The 20 drafts live in `~/Documents/bism-blog-drafts/` (outside the website,
   never pushed anywhere).
2. When an article has been fact-checked **and** Bism has read it, someone
   copies its file into `~/Documents/bism-blog-drafts/ready/` and sets, in that
   copy, `checked: true` and `bismConfirmed: true`. Only those two people should
   ever put a file in `ready/`.
3. On Thursday at 09:30 the job takes every article in `ready/` that is marked
   that way, in the order of `~/Documents/bism-blog-drafts/QUEUE.txt`, up to 20
   per week (change the number by writing it in
   `~/.config/bism-blog-release/per-week`). Articles in `ready/` that are not
   listed in `QUEUE.txt` go after the listed ones.
4. It copies them into the website (`src/content/blog/`), adding only
   `datePublished: <today>` to each copy. It never changes the article text.
5. It builds the whole site and checks it (list below). If any check fails it
   stops: nothing is published, the desktop shows why, and the reason is in
   the log.
6. Otherwise it commits and pushes to `main` of the GitHub repository. That
   push is what publishes: Cloudflare Pages rebuilds the live site from `main`.
7. It then watches bismliving.com for up to 15 minutes until every new article
   answers with its own title, `/blog/` and `/sitemap.xml` list them, and a
   made-up address answers "not found" (404). The last one is a control: this
   site used to answer every address with the homepage, which would make the
   other checks meaningless.
8. When all of that is true, it moves the released files from `ready/` to
   `~/Documents/bism-blog-drafts/released/<date>/` and shows "N articles live".
9. If it is not true after 15 minutes, it takes the release back out (a
   `git revert` commit, pushed), waits until the articles are gone from the
   live site, **pauses itself**, and shows "release rolled back". The files
   stay in `ready/`. Nothing more goes out until a person has looked and
   removed the pause file.

When nothing is ready it says so on the desktop and does nothing else.

### Translations (Spanish and Vietnamese)

Each English article can also go out in Spanish (`/es/blog/<slug>/`) and
Vietnamese (`/vi/blog/<slug>/`). A translation is a file with the **same
name** as its English article, put in `ready/es/` or `ready/vi/`, with
`checked: true`, `bismConfirmed: true` and `lang: es` (or `vi`) in its top
section; `slug` and `number` are the English ones, `title`, `description` and
`keyword` are translated.

- A translation goes out only when its English article is already live, or
  goes out in the same run. Otherwise it waits in `ready/es/` or `ready/vi/`,
  and the log says so ("waits: its English article … is not released").
- Translations do not count toward the weekly number (`per-week`). A week
  with only translations ready (their English articles already live) is a
  normal run.
- They are copied into `src/content/blog-es/` and `src/content/blog-vi/` with
  `datePublished: <today>` added, like English articles.
- They are built and checked **after** the English articles of the same run
  have been built and checked (so every English check runs exactly as
  before), then the site is built again with them and checked again (list
  below).
- The live check also waits for every new translated address, its language's
  blog list and the sitemap. A roll-back takes the translations out with the
  English articles (it is one commit). Once live, the files move to
  `released/<date>/es/` and `released/<date>/vi/`.
- A translation file that is unusable (wrong name, a `lang` that does not
  match its folder, a different `number` from its English article, a second
  file with the same address) or that still has a bracketed note stops the
  whole run, as an English one does.
- If the translation pages themselves are not on `main` yet, translations
  wait and the English articles still go out.
- A run with nothing in `ready/es/` or `ready/vi/` behaves exactly as before.

The checks on the build with the translations:

- each new translated page exists with its own title, `lang="es"` or
  `lang="vi"`, no "Draft" strip, not hidden from search engines, a canonical
  link to itself, and no bracketed note text;
- a page exists for every released translation and for nothing else, and no
  released translation lacks its released English article;
- `/es/blog/` and `/vi/blog/` list every released translation of their
  language, show no draft mark, and their search index has them all;
- hreflang: every article and list page names exactly the language versions
  in the build (itself included) plus `x-default` (English), so the links are
  reciprocal between every pair;
- the language pill on every blog page leads to the article in that language
  if it exists, else that language's blog list, else its homepage;
- the sitemap lists every released translation and its language's list, and
  nothing unreleased; the English article's entry names its new version;
- every link on the new translated pages to another page of the site leads to
  a page that exists (and to the right part of it, like `/es/#services`);
- the English homepage is unchanged; the Spanish or Vietnamese homepage is
  unchanged except, on that language's first translation, its three Blog
  links moving from `/blog/` to `/es/blog/` (or `/vi/blog/`);
- the English blog pages differ from the build without the translations only
  by hreflang links and language-pill addresses; `404.html` and
  `/blog/search-index.json` are unchanged.

### The checks before anything is pushed

- the job's own copy of the website is clean and exactly what is on GitHub;
- the blog code itself is already on `main` (see "First time" below);
- no file in `ready/` is unusable (bad name, unreadable top section, a second
  file with the same address);
- no bracketed note (`[Bism: …]` or any other `[…]` that is not a link) is
  left in an article, unless the article lists it under `allowedBrackets`;
- each article's number is the one in its file name; every source has a
  title, a publisher, a date and an https address; its picture exists and has
  the size stated (`tools/check-blog.mjs files`);
- the site builds;
- on the built site (`tools/check-blog.mjs site`): the sources are shown as
  listed, every outside link is https and not nofollow, the structured data and
  the share picture are in place, and every released article, in each language,
  is linked from another article;
- each new page exists with its own title, no "Draft" strip, and is not
  hidden from search engines;
- `/blog/` lists every released article; the sitemap lists `/blog/` and every
  released article, and nothing that is not released; no page is built for
  an article that is not released;
- no `[Bism` text anywhere on the new pages, `/blog/`, the homepages or the
  not-found page;
- every link on the new pages to another page of the site leads to a page
  that exists (and to the right part of it, for links like `/#services`);
- the three homepages are byte for byte the same as before, except on the
  very first release, where the only allowed difference is the Blog links
  and their small style block;
- the not-found page (`404.html`) exists.

## Everyday use

- **Try it without publishing:** `tools/blog-release.sh --dry-run`. It does every
  step and check, also checks that this computer may push to GitHub (without
  sending anything), and then says what a real run would do.
- **Pause it:** `touch ~/.config/bism-blog-release/PAUSED`. Remove the file to
  resume. The job also creates this file itself after a roll-back.
- **Logs:** `~/.local/state/bism-blog-release/history.log` has one line per run
  (RELEASED, NOTHING-READY, STOPPED, PAUSED, ROLLED-BACK, …); `runs/` has the
  full log of each run.
- **After changing `tools/blog-release.sh`:** the timer runs a copy. First
  push the change to `main`, then
  `cp tools/blog-release.sh ~/.local/bin/bism-blog-release`, then run
  `~/.local/bin/bism-blog-release --dry-run`. (Since 2026-12-24 the job stops
  if `tools/check-blog.mjs` is not on `main`.)
- **Two runs never overlap:** a second one started while the first is still
  working stops at once ("Another release is running") with exit code 75.
- The job keeps its own copy of the website in
  `~/.local/state/bism-blog-release/work`. Nobody should edit it; if it ever
  has changes or commits that GitHub does not have, the job stops and says
  so. Deleting that folder is safe: the next run makes a fresh copy.

## First time (one-time step, done by a person)

The job only adds articles. The blog pages themselves (the code on the branch
`draft/blog`) must already be on `main` before the first Thursday run; until
then every run stops with "The blog code is not on the remote main yet". With
no article released, that code changes nothing visible on the live site (the
homepages build byte for byte as before), apart from adding the not-found
page, `robots.txt` and `sitemap.xml`.

## Switching it on (not done; for later)

1. `cp tools/blog-release.sh ~/.local/bin/bism-blog-release && chmod +x ~/.local/bin/bism-blog-release`
   (the job is one self-contained file; copy it again after any change).
2. `cp tools/systemd/bism-blog-release.{service,timer} ~/.config/systemd/user/`
3. Run `~/.local/bin/bism-blog-release --dry-run` once by hand and read its end.
4. `systemctl --user daemon-reload && systemctl --user enable --now bism-blog-release.timer`;
   `systemctl --user list-timers` shows the next run. Off again:
   `systemctl --user disable --now bism-blog-release.timer`.

## Settings

All have real defaults; they exist so the job can be tested against scratch
copies instead of the real thing.

| Setting (environment) | Default |
| --- | --- |
| `BISM_RELEASE_REPO_URL` | `https://github.com/lumenwaltz/bismliving.git` |
| `BISM_RELEASE_BRANCH` | `main` |
| `BISM_RELEASE_SITE` | `https://bismliving.com` |
| `BISM_RELEASE_DRAFTS` | `~/Documents/bism-blog-drafts` |
| `BISM_RELEASE_STATE` | `~/.local/state/bism-blog-release` (logs, lock, `work/`) |
| `BISM_RELEASE_WORK` | `<state>/work` |
| `BISM_RELEASE_CONF` | `~/.config/bism-blog-release` (`per-week`, `PAUSED`) |
| `BISM_RELEASE_WAIT` / `BISM_RELEASE_POLL` | `900` / `30` seconds |
| `BISM_RELEASE_NOTIFY` | `1` (`0` = no desktop notices; they are still in the log) |

The drafts folder's `ready/es/` and `ready/vi/` hold the translations; they
need no setting of their own, nor does `ready/images/`.

## How it was tested (2026-12-10)

Against scratch copies only: a scratch Git repository standing in for GitHub
(its `main` = the `draft/blog` branch), a scratch drafts folder with copies of
drafts 01, 02, 04, 05 and 06 marked as ready, and a small local web server
standing in for bismliving.com that rebuilt itself a few seconds after each
push, like Cloudflare Pages. Exercised: nothing ready (empty folder, and an
unmarked article), paused, dry run, two real releases in a row, a ready
article with a leftover `[Bism: …]` note (stopped), an article linking to a
page that does not exist (stopped), a release whose live check never came true
because the stand-in site answered every address with the homepage (rolled
back, paused), and a second run while the first held the lock (refused).
Every check on the built site was also shown to fail on a deliberately
broken build.

### Translations, tested 2026-12-10

Again against scratch copies only (a scratch repository whose `main` was the
`feature/blog-i18n` branch, scratch drafts, state and settings folders, and a
local stand-in for bismliving.com that rebuilt after each push and answered
unknown addresses with `404.html`), with made-up translations (two English
articles copied into `ready/es/` and `ready/vi/`, `lang` set, titles prefixed
"(ES)" / "(VI)"). Exercised: an English-only run (its log is the same, line
for line, as the previous version of this job on the same input, in a real
run and in a dry run); an English article with its two translations in one
run; translations only, for an article already live; a translation whose
English article is not released (skipped, "waits", while another went out;
alone, "nothing is ready"); a translation with a `[Bism: …]` note (stopped,
nothing pushed); a release whose Spanish pages never appeared on the stand-in
site (rolled back, translations and English article together, job paused);
the paused job; and, against today's live `main` without the translation
pages, an English article plus a Spanish translation (the translation waited,
the English article went). Each translation check was also shown to fail on a
deliberately broken build.
