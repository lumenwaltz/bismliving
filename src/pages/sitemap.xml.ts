// /sitemap.xml: the three homepages, /blog/ and each RELEASED article, and
// /privacy/ once it is approved (PRIVACY_FINAL=1, see src/lib/privacy.ts).
// Drafts are never listed, even in a PREVIEW_DRAFTS=1 build, and /blog/ is
// listed only when at least one article has been released.
import type { APIRoute } from 'astro';
import { getPosts, isoDate, SITE } from '../lib/blog';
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

  if (released.length) {
    const newest = released
      .map((p) => p.dateModified ?? p.datePublished)
      .filter((d): d is Date => Boolean(d))
      .sort((a, b) => b.getTime() - a.getTime())[0];
    urls.push(
      `  <url>\n    <loc>${SITE}/blog/</loc>${newest ? `\n    <lastmod>${isoDate(newest)}</lastmod>` : ''}\n  </url>`,
    );
    for (const p of released) {
      const last = p.dateModified ?? p.datePublished;
      urls.push(
        `  <url>\n    <loc>${esc(`${SITE}/blog/${p.slug}/`)}</loc>${last ? `\n    <lastmod>${isoDate(last)}</lastmod>` : ''}\n  </url>`,
      );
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
