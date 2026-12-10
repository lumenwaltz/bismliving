// One way of turning text into searchable words, used both when the search
// index is built (src/pages/blog/[file].json.ts) and in the visitor's browser
// (the search box on /blog/), so the two always agree.
//
// Lower case, accents removed (é -> e, ñ -> n, Vietnamese marks too), apostrophes
// dropped ("center's" -> "centers"), everything that is not a letter or a digit
// becomes a space, spaces collapsed.
export function normalizeText(s: string): string {
  return String(s)
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/['’‘`´]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

// Words too common to help a search: left out of the index to keep it small.
// The visitor's query is NOT filtered by this list; a query made only of such
// words still matches through the title and description, which are kept whole.
const STOP = new Set(
  'a an and are as at be been but by can could did do does for from had has have he her his how i if in into is it its me my no not of on or our she so than that the their them then there these they this those to us was we were what when where which who why will with would you your'.split(
    ' ',
  ),
);

/** The distinct words of an article's body, in first-seen order, without the
 *  commonest little words. Enough to find an article by any word it uses,
 *  far smaller than the full text. */
export function bodyWords(text: string): string {
  const seen = new Set<string>();
  for (const w of normalizeText(text).split(' ')) {
    if ((w.length < 2 && !/\d/.test(w)) || STOP.has(w)) continue;
    seen.add(w);
  }
  return [...seen].join(' ');
}

/** True when every word of the (normalised) query starts a word of the
 *  (normalised) haystack: "voucher" finds "vouchers", "8" finds "8" and "800"
 *  but not "18". */
export function matchesAll(haystack: string, queryWords: string[]): boolean {
  const h = ` ${haystack}`;
  for (const w of queryWords) if (!h.includes(` ${w}`)) return false;
  return true;
}
