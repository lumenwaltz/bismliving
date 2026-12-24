// /blog/search-index.json: what the search box on /blog/ looks through.
// Built from the same articles as the /blog/ list: released ones only, plus the
// drafts in a PREVIEW_DRAFTS=1 build. Not built at all when there is no article
// (the "[file]" parameter lets the build skip it, like /blog/ itself).
//
// One entry per article: its address (s) and one line of searchable words (x):
// the title, the description and each distinct word of the article text,
// normalised the same way the browser normalises what the visitor types
// (src/lib/searchText.ts). The browser fetches this file only when the visitor
// first uses the search box.
import type { APIRoute } from 'astro';
import { getPosts, plainText } from '../../lib/blog';
import { bodyWords, normalizeText } from '../../lib/searchText';

export async function getStaticPaths() {
  const posts = await getPosts();
  return posts.length ? [{ params: { file: 'search-index' } }] : [];
}

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const items = posts.map((p) => ({
    s: p.slug,
    x: `${normalizeText(p.headline === p.title ? p.title : `${p.title} ${p.headline}`)} | ${normalizeText(p.description)} | ${normalizeText(p.keyword)} | ${bodyWords(plainText(p.html))}`,
  }));
  return new Response(JSON.stringify({ v: 1, items }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
