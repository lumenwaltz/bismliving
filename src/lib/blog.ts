// Everything the blog pages, the homepages' "Blog" link and the sitemap need
// to know about the articles in this build.
import { getCollection } from 'astro:content';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DRAFTS_DIR, PREVIEW_DRAFTS } from '../content.config';
import { articlePath, blogListPath, HOME, LANGS, TR_LANGS, WORDS, type Lang, type TrLang } from './i18n';
import { relatedMap } from './related';

export const SITE = 'https://bismliving.com';

export interface Faq {
  question: string;
  answer: string;
}

export interface Source {
  title: string;
  publisher: string;
  url: string;
  read: Date;
  lang: Lang;
}

export interface ArticleImage {
  file: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
}

export interface Post {
  slug: string;
  number: number;
  /** The search title: <title>, lists and links. */
  title: string;
  /** The headline on the page: the article's h1 when it has one, else the title. */
  headline: string;
  description: string;
  keyword: string;
  isDraft: boolean;
  datePublished?: Date;
  dateModified?: Date;
  internalLinks: { href: string; text: string }[];
  /** Article HTML, with links to articles not in this build turned into plain text. */
  html: string;
  minutes: number;
  faqs: Faq[];
  /** The article already ends with its own "not legal advice" line. */
  endsWithNotice: boolean;
  /** In a translation: the English article's. */
  sources: Source[];
  reviewedBy?: { name: string; role: string };
  image?: ArticleImage;
}

const NOTE_RE = /\[[^\]\n]*\](?!\()/g;

/** "[...]" notes left in the Markdown (links excluded). */
export function bracketNotes(markdown: string, allowed: string[] = []): string[] {
  return (markdown.match(NOTE_RE) ?? []).filter((n) => !allowed.includes(n));
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The article's words as plain text, for the search index (the small
 *  "Scroll sideways for more" line above wide tables left out). */
export function plainText(html: string): string {
  return stripTags(html.replace(/<p class="table-hint"[^>]*>[\s\S]*?<\/p>/g, ' '));
}

function readingMinutes(html: string): number {
  const words = stripTags(html).split(' ').filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

/** Questions and answers from a visible "Frequently asked questions" section:
 *  each paragraph that starts with a bold question ending in "?". */
function extractFaqs(html: string): Faq[] {
  const start = html.search(/<h2[^>]*>\s*Frequently asked questions\s*<\/h2>/i);
  if (start < 0) return [];
  const rest = html.slice(start);
  const afterHeading = rest.indexOf('</h2>') + 5;
  const nextHeading = rest.slice(afterHeading).search(/<h2[\s>]/);
  const section = nextHeading < 0 ? rest.slice(afterHeading) : rest.slice(afterHeading, afterHeading + nextHeading);
  const faqs: Faq[] = [];
  for (const m of section.matchAll(/<p><strong>([\s\S]*?)<\/strong>([\s\S]*?)<\/p>/g)) {
    const question = stripTags(m[1]);
    const answer = stripTags(m[2]);
    if (question.endsWith('?') && answer) faqs.push({ question, answer });
  }
  return faqs;
}

/** Point /blog/<slug> links at the built page (with its trailing slash), turn
 *  links to articles that are not in this build into plain text, and let wide
 *  tables scroll sideways on small screens. */
function finishHtml(html: string, inBuild: Set<string>): string {
  return html
    .replace(/<a href="\/blog\/([a-z0-9-]+)\/?">([\s\S]*?)<\/a>/g, (_all, slug: string, text: string) =>
      inBuild.has(slug) ? `<a href="/blog/${slug}/">${text}</a>` : text,
    )
    .replace(/<table>/g, TABLE_OPEN)
    .replace(/<\/table>/g, TABLE_CLOSE);
}

// Each table sits in a box that scrolls sideways when the table is wider than
// the screen. The box is a labelled, focusable region so keyboard and
// screen-reader users can reach it and scroll it with the arrow keys. The
// small "Scroll sideways for more" line above it is only a visual cue (the
// region's label already says it): without JavaScript it shows on narrow
// screens; with JavaScript (the article page's small script) it shows only when
// the table really is wider than its box, and a soft fade marks the side that
// has more.
const TABLE_OPEN =
  '<div class="table-block">' +
  '<p class="table-hint" aria-hidden="true">Scroll sideways for more →</p>' +
  '<div class="table-frame">' +
  '<div class="table-scroll" role="region" aria-label="Table (scrolls sideways)" tabindex="0"><table>';
const TABLE_CLOSE = '</table></div></div></div>';

const LAST_P_RE = /<p>((?:(?!<p>)[\s\S])*)<\/p>$/;

/** The article's HTML with its own closing notice (when it has one) apart, so
 *  the sources can stand before it. */
export function splitClosing(post: Post): { main: string; closing: string } {
  const html = post.html.trim();
  const m = post.endsWithNotice ? html.match(LAST_P_RE) : null;
  return m ? { main: html.slice(0, m.index), closing: m[0] } : { main: html, closing: '' };
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Puts the article's picture after its opening, before the first section
 *  heading. Released pictures are files in public/blog-images/. In a
 *  PREVIEW_DRAFTS=1 build a draft's picture may still be in <drafts>/images/;
 *  it is then written into the page itself. */
function withImage(html: string, image: ArticleImage | undefined, slug: string, isDraft: boolean): string {
  if (!image) return html;
  let src = `/blog-images/${image.file}`;
  if (!existsSync(join(process.cwd(), 'public/blog-images', image.file))) {
    const inDrafts = join(DRAFTS_DIR, 'images', image.file);
    if (!isDraft || !existsSync(inDrafts)) {
      throw new Error(`Article "${slug}": its image public/blog-images/${image.file} is missing`);
    }
    const kind = image.file.endsWith('.svg') ? 'svg+xml' : image.file.endsWith('.jpg') ? 'jpeg' : image.file.split('.').pop();
    src = `data:image/${kind};base64,${readFileSync(inDrafts).toString('base64')}`;
  }
  // A picture nearly as tall as it is wide would fill a computer screen.
  const tall = image.height > image.width * 0.7 ? ' class="tall"' : '';
  const figure =
    `<figure${tall}><img src="${src}" alt="${attr(image.alt)}" width="${image.width}" height="${image.height}" loading="lazy" decoding="async">` +
    `${image.caption ? `<figcaption>${attr(image.caption)}</figcaption>` : ''}</figure>`;
  const at = html.search(/<h2[\s>]/);
  return at < 0 ? html + figure : html.slice(0, at) + figure + html.slice(at);
}

const NOTICE_RE = /not legal advice/i;

/** True when the article's last paragraph is already its own "general
 *  information, not legal advice" line, so the page need not add one. */
function endsWithNotice(html: string): boolean {
  const m = html.trim().match(LAST_P_RE);
  return Boolean(m && NOTICE_RE.test(stripTags(m[1])));
}

function draftQueue(): string[] {
  try {
    return readFileSync(join(DRAFTS_DIR, 'QUEUE.txt'), 'utf8')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

let cache: Promise<Post[]> | undefined;

/**
 * Every article in this build, newest first. Released articles always; the
 * drafts too only when the build runs with PREVIEW_DRAFTS=1 (drafts come after
 * the released ones, in release-queue order).
 */
export function getPosts(): Promise<Post[]> {
  cache ??= load();
  return cache;
}

async function load(): Promise<Post[]> {
  const released = await getCollection('blog');
  const drafts = PREVIEW_DRAFTS ? await getCollection('drafts') : [];

  for (const e of released) {
    const notes = bracketNotes(e.body ?? '', e.data.allowedBrackets);
    if (notes.length) {
      throw new Error(`Released article "${e.data.slug}" still has bracketed notes: ${notes.join(' ')}`);
    }
  }

  const releasedSlugs = new Set(released.map((e) => e.data.slug));
  const usableDrafts = drafts.filter((d) => !releasedSlugs.has(d.data.slug));
  const inBuild = new Set([...releasedSlugs, ...usableDrafts.map((d) => d.data.slug)]);

  type Entry = (typeof released)[number] | (typeof drafts)[number];
  const toPost = (e: Entry, isDraft: boolean): Post => {
    const raw = e.rendered?.html ?? '';
    return {
      slug: e.data.slug,
      number: e.data.number,
      title: e.data.title,
      headline: e.data.h1 ?? e.data.title,
      description: e.data.description,
      keyword: e.data.keyword,
      isDraft,
      datePublished: e.data.datePublished,
      dateModified: e.data.dateModified,
      internalLinks: e.data.internalLinks,
      html: withImage(finishHtml(raw, inBuild), e.data.image, e.data.slug, isDraft),
      minutes: readingMinutes(raw),
      faqs: extractFaqs(raw),
      endsWithNotice: endsWithNotice(raw),
      sources: e.data.sources ?? [],
      reviewedBy: e.data.reviewedBy,
      image: e.data.image,
    };
  };

  const releasedPosts = released
    .map((e) => toPost(e, false))
    .sort(
      (a, b) =>
        (b.datePublished?.getTime() ?? 0) - (a.datePublished?.getTime() ?? 0) || a.number - b.number,
    );

  const queue = draftQueue();
  const rank = (slug: string) => {
    const i = queue.indexOf(slug);
    return i < 0 ? 1000 : i;
  };
  const draftPosts = usableDrafts
    .map((e) => toPost(e, true))
    .sort((a, b) => rank(a.slug) - rank(b.slug) || a.number - b.number);

  return [...releasedPosts, ...draftPosts];
}

/** True when the build has at least one article, so the "Blog" links may show. */
export async function blogHasPosts(): Promise<boolean> {
  return (await getPosts()).length > 0;
}

const relatedCache = new Map<Lang, Promise<Map<string, string[]>>>();

/** The related articles of one article, in its language (src/lib/related.ts). */
export async function relatedPosts<P extends Post>(post: P, all: P[], lang: Lang = 'en'): Promise<P[]> {
  let map = relatedCache.get(lang);
  if (!map) {
    map = getPosts().then((english) => {
      const link = new RegExp(`<a href="${blogListPath(lang)}([a-z0-9-]+)/"`, 'g');
      return relatedMap(
        all.map((p) => ({ slug: p.slug, linksTo: [...p.html.matchAll(link)].map((m) => m[1]) })),
        english.map((p) => ({
          slug: p.slug,
          number: p.number,
          head: `${p.title} ${p.headline} ${p.keyword} ${p.description}`,
          text: plainText(p.html),
        })),
      );
    });
    relatedCache.set(lang, map);
  }
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  return ((await map).get(post.slug) ?? []).map((s) => bySlug.get(s)!);
}

/** When the page last changed: its "updated" date, or its publication date
 *  when that is later (an article changed before it was released). */
export function lastChanged(post: Post): Date | undefined {
  const { datePublished: p, dateModified: m } = post;
  return m && (!p || m > p) ? m : p;
}

/** "a 7-minute read", "an 8-minute read". */
export function readTimeEn(minutes: number): string {
  return `About ${/^(8\d*|11|18)$/.test(String(minutes)) ? 'an' : 'a'} ${minutes}-minute read`;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// ======================================================================
// Translations (Spanish, Vietnamese). The English functions above are left
// exactly as they were, so the English pages build as before.
// ======================================================================

export interface TrPost extends Post {
  lang: TrLang;
}

const TR_COLLECTIONS = {
  es: { released: 'blogEs', drafts: 'draftsEs' },
  vi: { released: 'blogVi', drafts: 'draftsVi' },
} as const;

/** Like finishHtml, for a translated article: /es/blog/<slug> links go to that
 *  translation when it is in this build, else to the English article when that
 *  is in the build, else become plain text; /blog/<slug> links are treated as
 *  in English articles; tables get the scroll box with the cue in the
 *  article's language. */
function finishHtmlTr(html: string, lang: TrLang, trInBuild: Set<string>, enInBuild: Set<string>): string {
  const w = WORDS[lang];
  const open =
    '<div class="table-block">' +
    `<p class="table-hint" aria-hidden="true">${w.tableHint}</p>` +
    '<div class="table-frame">' +
    `<div class="table-scroll" role="region" aria-label="${w.tableAria}" tabindex="0"><table>`;
  const ownRe = new RegExp(`<a href="/${lang}/blog/([a-z0-9-]+)/?">([\\s\\S]*?)</a>`, 'g');
  return html
    .replace(ownRe, (_all, slug: string, text: string) =>
      trInBuild.has(slug)
        ? `<a href="${articlePath(lang, slug)}">${text}</a>`
        : enInBuild.has(slug)
          ? `<a href="${articlePath('en', slug)}" hreflang="en">${text}</a>`
          : text,
    )
    .replace(/<a href="\/blog\/([a-z0-9-]+)\/?">([\s\S]*?)<\/a>/g, (_all, slug: string, text: string) =>
      enInBuild.has(slug) ? `<a href="/blog/${slug}/">${text}</a>` : text,
    )
    .replace(/<table>/g, open)
    .replace(/<\/table>/g, TABLE_CLOSE);
}

function extractFaqsIn(html: string, heading: RegExp): Faq[] {
  const start = html.search(heading);
  if (start < 0) return [];
  const rest = html.slice(start);
  const afterHeading = rest.indexOf('</h2>') + 5;
  const nextHeading = rest.slice(afterHeading).search(/<h2[\s>]/);
  const section = nextHeading < 0 ? rest.slice(afterHeading) : rest.slice(afterHeading, afterHeading + nextHeading);
  const faqs: Faq[] = [];
  for (const m of section.matchAll(/<p><strong>([\s\S]*?)<\/strong>([\s\S]*?)<\/p>/g)) {
    const question = stripTags(m[1]);
    const answer = stripTags(m[2]);
    if (question.endsWith('?') && answer) faqs.push({ question, answer });
  }
  return faqs;
}

const trCache = new Map<TrLang, Promise<TrPost[]>>();

/**
 * The translated articles of one language in this build, newest first.
 * Released translations always (the build STOPS if one has no released English
 * article, or has bracketed notes, or a `lang` that does not match its
 * folder); draft translations only in a PREVIEW_DRAFTS=1 build, and only when
 * their English article is in that preview (released or draft).
 */
export function getTranslations(lang: TrLang): Promise<TrPost[]> {
  let p = trCache.get(lang);
  if (!p) {
    p = loadTranslations(lang);
    trCache.set(lang, p);
  }
  return p;
}

async function loadTranslations(lang: TrLang): Promise<TrPost[]> {
  const english = await getPosts();
  const releasedEn = new Set(english.filter((p) => !p.isDraft).map((p) => p.slug));
  const enInBuild = new Set(english.map((p) => p.slug));
  const enSources = new Map(english.map((p) => [p.slug, p.sources]));

  const released = await getCollection(TR_COLLECTIONS[lang].released);
  const drafts = PREVIEW_DRAFTS ? await getCollection(TR_COLLECTIONS[lang].drafts) : [];

  for (const e of released) {
    if (e.data.lang !== lang) {
      throw new Error(`Released translation src/content/blog-${lang}/${e.id} says lang "${e.data.lang}"`);
    }
    if (!releasedEn.has(e.data.slug)) {
      throw new Error(
        `Released translation "${lang}/${e.data.slug}" has no released English article with that slug (src/content/blog/).`,
      );
    }
    const notes = bracketNotes(e.body ?? '', e.data.allowedBrackets);
    if (notes.length) {
      throw new Error(`Released translation "${lang}/${e.data.slug}" still has bracketed notes: ${notes.join(' ')}`);
    }
  }

  const releasedSlugs = new Set(released.map((e) => e.data.slug));
  const usableDrafts = drafts.filter((d) => !releasedSlugs.has(d.data.slug) && enInBuild.has(d.data.slug));
  const trInBuild = new Set([...releasedSlugs, ...usableDrafts.map((d) => d.data.slug)]);
  const w = WORDS[lang];

  type Entry = (typeof released)[number] | (typeof drafts)[number];
  const toPost = (e: Entry, isDraft: boolean): TrPost => {
    const raw = e.rendered?.html ?? '';
    const words = stripTags(raw).split(' ').filter(Boolean).length;
    const lastP = raw.trim().match(/<p>((?:(?!<p>)[\s\S])*)<\/p>$/);
    return {
      lang,
      slug: e.data.slug,
      number: e.data.number,
      title: e.data.title,
      headline: e.data.h1 ?? e.data.title,
      description: e.data.description,
      keyword: e.data.keyword,
      isDraft,
      datePublished: e.data.datePublished,
      dateModified: e.data.dateModified,
      internalLinks: e.data.internalLinks,
      html: withImage(finishHtmlTr(raw, lang, trInBuild, enInBuild), e.data.image, `${lang}/${e.data.slug}`, isDraft),
      minutes: Math.max(1, Math.ceil(words / w.wordsPerMinute)),
      faqs: extractFaqsIn(raw, w.faqHeading),
      endsWithNotice: Boolean(lastP && w.noticeRe.test(stripTags(lastP[1]))),
      sources: enSources.get(e.data.slug) ?? [],
      reviewedBy: e.data.reviewedBy,
      image: e.data.image,
    };
  };

  const releasedPosts = released
    .map((e) => toPost(e, false))
    .sort(
      (a, b) =>
        (b.datePublished?.getTime() ?? 0) - (a.datePublished?.getTime() ?? 0) || a.number - b.number,
    );
  // Drafts in the order of the English list (released first, then the queue).
  const enOrder = new Map(english.map((p, i) => [p.slug, i]));
  const draftPosts = usableDrafts
    .map((e) => toPost(e, true))
    .sort((a, b) => (enOrder.get(a.slug) ?? 1e6) - (enOrder.get(b.slug) ?? 1e6) || a.number - b.number);
  return [...releasedPosts, ...draftPosts];
}

/** True when this build has at least one article in that language. */
export async function hasArticlesIn(lang: Lang): Promise<boolean> {
  return lang === 'en' ? blogHasPosts() : (await getTranslations(lang)).length > 0;
}

/** The languages in which the article with this slug is in this build
 *  (English first). Empty when the English article itself is not. */
export async function languagesOf(slug: string): Promise<Lang[]> {
  const out: Lang[] = [];
  if ((await getPosts()).some((p) => p.slug === slug)) out.push('en');
  for (const l of TR_LANGS) if ((await getTranslations(l)).some((p) => p.slug === slug)) out.push(l);
  return out;
}

export interface Alternate {
  lang: Lang | 'x-default';
  href: string;
}

/** hreflang alternates for one article: every language version in this build
 *  plus x-default (the English one). Empty when there is only one version, so
 *  an English article without translations stays exactly as before. */
export async function articleAlternates(slug: string): Promise<Alternate[]> {
  const langs = await languagesOf(slug);
  if (langs.length < 2) return [];
  return [
    ...langs.map((l) => ({ lang: l, href: `${SITE}${articlePath(l, slug)}` })),
    { lang: 'x-default' as const, href: `${SITE}${articlePath('en', slug)}` },
  ];
}

/** hreflang alternates for the blog list pages: every language whose list is
 *  built, plus x-default (/blog/). Empty with the English list alone. */
export async function listAlternates(): Promise<Alternate[]> {
  const langs: Lang[] = [];
  for (const l of LANGS) if (await hasArticlesIn(l)) langs.push(l);
  if (langs.length < 2 || !langs.includes('en')) return [];
  return [
    ...langs.map((l) => ({ lang: l, href: `${SITE}${blogListPath(l)}` })),
    { lang: 'x-default' as const, href: `${SITE}${blogListPath('en')}` },
  ];
}

/** Where each button of the language pill leads, on a blog page in `current`.
 *  On an article: that article in that language when it is in this build,
 *  else that language's blog list when it has one, else its homepage.
 *  On a list page (slug undefined): that language's list, else its homepage.
 *  The button of the page's own language (the marked one) leads to that
 *  language's homepage, as the English blog pages' English button always has. */
export async function pillLinks(current: Lang, slug?: string): Promise<Record<Lang, string>> {
  const out = { ...HOME };
  const here = slug ? await languagesOf(slug) : [];
  for (const l of LANGS) {
    if (l === current) continue;
    if (slug && here.includes(l)) out[l] = articlePath(l, slug);
    else if (await hasArticlesIn(l)) out[l] = blogListPath(l);
  }
  return out;
}
