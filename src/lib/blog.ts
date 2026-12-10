// Everything the blog pages, the homepages' "Blog" link and the sitemap need
// to know about the articles in this build.
import { getCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DRAFTS_DIR, PREVIEW_DRAFTS } from '../content.config';

export const SITE = 'https://bismliving.com';

export interface Faq {
  question: string;
  answer: string;
}

export interface Post {
  slug: string;
  number: number;
  title: string;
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

const NOTICE_RE = /not legal advice/i;

/** True when the article's last paragraph is already its own "general
 *  information, not legal advice" line, so the page need not add one. */
function endsWithNotice(html: string): boolean {
  const m = html.trim().match(/<p>((?:(?!<p>)[\s\S])*)<\/p>$/);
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
      description: e.data.description,
      keyword: e.data.keyword,
      isDraft,
      datePublished: e.data.datePublished,
      dateModified: e.data.dateModified,
      internalLinks: e.data.internalLinks,
      html: finishHtml(raw, inBuild),
      minutes: readingMinutes(raw),
      faqs: extractFaqs(raw),
      endsWithNotice: endsWithNotice(raw),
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

/** Up to `max` other articles in this build: first the ones the article links
 *  to, then the rest in list order. */
export function relatedPosts(post: Post, all: Post[], max = 3): Post[] {
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const picked: Post[] = [];
  for (const l of post.internalLinks) {
    const m = l.href.match(/^\/blog\/([a-z0-9-]+)\/?$/);
    const p = m ? bySlug.get(m[1]) : undefined;
    if (p && p.slug !== post.slug && !picked.includes(p)) picked.push(p);
  }
  for (const p of all) {
    if (picked.length >= max) break;
    if (p.slug !== post.slug && !picked.includes(p)) picked.push(p);
  }
  return picked.slice(0, max);
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
