// /es/blog/search-index.json and /vi/blog/search-index.json: what the search
// box on /es/blog/ and /vi/blog/ looks through. Built the same way as
// /blog/search-index.json (src/pages/blog/[file].json.ts), from that
// language's articles in this build; not built for a language with none.
//
// Differences: the English list of "too common" words is not used (a Spanish
// or Vietnamese text has its own; for Vietnamese, whose words are single
// syllables that lose their tone marks when normalised, every syllable is
// kept, so "an toàn" is found by "an toan"). Spanish leaves out only its
// commonest little words.
import type { APIRoute } from 'astro';
import { getTranslations, plainText } from '../../../lib/blog';
import { normalizeText as clientNormalize, matchesAll as clientMatches } from '../../../lib/blogSearchI18n';
import { isTrLang, TR_LANGS, type TrLang } from '../../../lib/i18n';
import { matchesAll, normalizeText } from '../../../lib/searchText';

const STOP: Record<TrLang, Set<string>> = {
  es: new Set(
    'a al con de del el en es la las lo los o para por que se su sus u un una uno unos unas y'.split(' '),
  ),
  vi: new Set(),
};

function bodyWordsIn(lang: TrLang, text: string): string {
  const seen = new Set<string>();
  for (const w of normalizeText(text).split(' ')) {
    if (!w || STOP[lang].has(w)) continue;
    if (lang !== 'vi' && w.length < 2 && !/\d/.test(w)) continue;
    seen.add(w);
  }
  return [...seen].join(' ');
}

// The browser script for these pages carries its own copy of the two search
// functions (src/lib/blogSearchI18n.ts explains why). Stop the build if the
// copies ever differ from the originals.
const SAMPLES = [
  'Vivienda con apoyo: ¿Quién paga? Niño, Señora, ACCIÓN',
  'Dịch Vụ Sống Có Hỗ Trợ, nhân viên, nhà ở, Đạo Luật Lanterman, điều phối viên',
  "Regional Center's IPP — 24/7 “quotes” ‘single’ `tick´ 8 800 18",
  'ĐƯỜNG Ứng dụng ữ ỹ ợ ậ',
];
for (const s of SAMPLES) {
  if (clientNormalize(s) !== normalizeText(s)) {
    throw new Error(`src/lib/blogSearchI18n.ts normalizeText differs from src/lib/searchText.ts for "${s}"`);
  }
  const words = normalizeText(s).split(' ').slice(0, 3);
  for (const hay of [normalizeText(s), 'x y z']) {
    if (clientMatches(hay, words) !== matchesAll(hay, words)) {
      throw new Error('src/lib/blogSearchI18n.ts matchesAll differs from src/lib/searchText.ts');
    }
  }
}

export async function getStaticPaths() {
  const paths = [];
  for (const lang of TR_LANGS) {
    if ((await getTranslations(lang)).length) paths.push({ params: { lang, file: 'search-index' } });
  }
  return paths;
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang;
  if (!isTrLang(lang)) throw new Error(`unknown language ${lang}`);
  const posts = await getTranslations(lang);
  const items = posts.map((p) => ({
    s: p.slug,
    x: `${normalizeText(p.headline === p.title ? p.title : `${p.title} ${p.headline}`)} | ${normalizeText(p.description)} | ${normalizeText(p.keyword)} | ${bodyWordsIn(lang, plainText(p.html))}`,
  }));
  return new Response(JSON.stringify({ v: 1, lang, items }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
