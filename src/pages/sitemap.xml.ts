// /sitemap.xml: the three homepages, /blog/ and each RELEASED article, and
// /privacy/ once it is approved (PRIVACY_FINAL=1, see src/lib/privacy.ts).
// Drafts are never listed, even in a PREVIEW_DRAFTS=1 build, and /blog/ is
// listed only when at least one article has been released.
//
// Translations: /es/blog/ and /vi/blog/ once that language has a released
// translation, and each released translation. Every article (and list) that
// exists in more than one language lists all its released language versions
// as alternates, plus x-default (English). With no released translation the
// sitemap is exactly what it was before translations existed.
import type { APIRoute } from 'astro';
import { getPosts, getTranslations, isoDate, SITE, type Post } from '../lib/blog';
import { articlePath, blogListPath, TR_LANGS, type Lang } from '../lib/i18n';
import { PRIVACY_MODE } from '../lib/privacy';

const HOMES = ['/', '/es/', '/vi/'];

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export const GET: APIRoute = async () => {
  const released = (await getPosts()).filter((p) => !p.isDraft);

  const homeAlternates = [
    ['en', '/'],
    ['es', '/es/'],
    ['vi', '/vi/'],
    ['x-default', '/'],
  ]
    .map(([lang, p]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${SITE}${p}"/>`)
    .join('\n');

  const urls: string[] = HOMES.map(
    (p) => `  <url>\n    <loc>${SITE}${p}</loc>\n${homeAlternates}\n  </url>`,
  );

  // Released translations, by language and slug (drafts never listed).
  const trReleased = new Map<Lang, Post[]>();
  for (const l of TR_LANGS) trReleased.set(l, (await getTranslations(l)).filter((p) => !p.isDraft));
  const langsOf = (slug: string): Lang[] => [
    'en',
    ...TR_LANGS.filter((l) => trReleased.get(l)!.some((p) => p.slug === slug)),
  ];
  const alternatesXml = (pairs: [string, string][]) =>
    pairs.length < 2
      ? ''
      : [...pairs, ['x-default', pairs[0][1]]]
          .map(([l, p]) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(`${SITE}${p}`)}"/>`)
          .join('');
  const lastmodOf = (posts: Post[]) =>
    posts
      .map((p) => p.dateModified ?? p.datePublished)
      .filter((d): d is Date => Boolean(d))
      .sort((a, b) => b.getTime() - a.getTime())[0];

  if (released.length) {
    const listLangs: Lang[] = ['en', ...TR_LANGS.filter((l) => trReleased.get(l)!.length)];
    const listAlts = alternatesXml(listLangs.map((l) => [l, blogListPath(l)]));
    const newest = lastmodOf(released);
    urls.push(
      `  <url>\n    <loc>${SITE}/blog/</loc>${newest ? `\n    <lastmod>${isoDate(newest)}</lastmod>` : ''}${listAlts}\n  </url>`,
    );
    for (const p of released) {
      const last = p.dateModified ?? p.datePublished;
      const alts = alternatesXml(langsOf(p.slug).map((l) => [l, articlePath(l, p.slug)]));
      urls.push(
        `  <url>\n    <loc>${esc(`${SITE}/blog/${p.slug}/`)}</loc>${last ? `\n    <lastmod>${isoDate(last)}</lastmod>` : ''}${alts}\n  </url>`,
      );
    }
    for (const l of TR_LANGS) {
      const tr = trReleased.get(l)!;
      if (!tr.length) continue;
      const newestTr = lastmodOf(tr);
      urls.push(
        `  <url>\n    <loc>${SITE}${blogListPath(l)}</loc>${newestTr ? `\n    <lastmod>${isoDate(newestTr)}</lastmod>` : ''}${listAlts}\n  </url>`,
      );
      for (const p of tr) {
        const last = p.dateModified ?? p.datePublished;
        const alts = alternatesXml(langsOf(p.slug).map((x) => [x, articlePath(x, p.slug)]));
        urls.push(
          `  <url>\n    <loc>${esc(`${SITE}${articlePath(l, p.slug)}`)}</loc>${last ? `\n    <lastmod>${isoDate(last)}</lastmod>` : ''}${alts}\n  </url>`,
        );
      }
    }
  }

  if (PRIVACY_MODE === 'final') {
    urls.push(`  <url>\n    <loc>${SITE}/privacy/</loc>\n  </url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
