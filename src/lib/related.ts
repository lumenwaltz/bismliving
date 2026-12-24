// "Related articles" at the foot of each article: which ones, and the promise
// that every article in the build is linked from at least one other article.
//
// Closeness is measured on the ENGLISH texts (every translation has a released
// English article), so the three languages get the same answer for the same
// set of articles. No randomness and no dates: the same articles always give
// the same lists. When new articles are released, older articles pick them up
// by themselves if they are close.
import { normalizeText } from './searchText';

export interface Topic {
  slug: string;
  number: number;
  /** Title, headline, search phrase, description: counted three times. */
  head: string;
  /** The article's words as plain text. */
  text: string;
}

export interface Linker {
  slug: string;
  /** Slugs this article already links to in its own text (same language). */
  linksTo: string[];
}

/** Word weights per article (tf-idf): a word every article uses counts for nothing. */
function vectors(topics: Topic[]): Map<string, Map<string, number>> {
  const counts = new Map<string, Map<string, number>>();
  const usedBy = new Map<string, number>();
  for (const t of topics) {
    const c = new Map<string, number>();
    const add = (s: string, n: number) => {
      for (const w of normalizeText(s).split(' ')) if (w.length > 2) c.set(w, (c.get(w) ?? 0) + n);
    };
    add(t.text, 1);
    add(t.head, 3);
    counts.set(t.slug, c);
    for (const w of c.keys()) usedBy.set(w, (usedBy.get(w) ?? 0) + 1);
  }
  const out = new Map<string, Map<string, number>>();
  for (const [slug, c] of counts) {
    const v = new Map<string, number>();
    let sum = 0;
    for (const [w, n] of c) {
      const x = (1 + Math.log(n)) * Math.log(topics.length / usedBy.get(w)!);
      if (x > 0) v.set(w, x);
      sum += x * x;
    }
    const len = Math.sqrt(sum) || 1;
    for (const [w, x] of v) v.set(w, x / len);
    out.set(slug, v);
  }
  return out;
}

/**
 * For each article: up to `max` related slugs, closest first, those the text
 * does not already link to before those it does. Then every article that no
 * other article links to (in its text or its related list) is added to the
 * list of the closest article that has not yet taken such an extra one. Each
 * list takes at most one extra, so it never grows past max + 1, and with two
 * or more articles there is always a place left.
 */
export function relatedMap(articles: Linker[], topics: Topic[], max = 3): Map<string, string[]> {
  const number = new Map(topics.map((t) => [t.slug, t.number]));
  const vecs = vectors(topics);
  const closeness = (a: string, b: string) => {
    const [x, y] = [vecs.get(a), vecs.get(b)];
    let s = 0;
    if (x && y) for (const [w, n] of x) s += n * (y.get(w) ?? 0);
    return s;
  };
  const nearest = new Map(
    articles.map((a) => [
      a.slug,
      articles
        .filter((b) => b.slug !== a.slug)
        .map((b) => ({ slug: b.slug, c: closeness(a.slug, b.slug) }))
        .sort((p, q) => q.c - p.c || (number.get(p.slug) ?? 0) - (number.get(q.slug) ?? 0))
        .map((p) => p.slug),
    ]),
  );

  const lists = new Map<string, string[]>();
  const linked = new Set<string>();
  for (const a of articles) {
    const near = nearest.get(a.slug)!;
    const own = new Set(a.linksTo);
    const list = [...near.filter((s) => !own.has(s)), ...near.filter((s) => own.has(s))].slice(0, max);
    lists.set(a.slug, list);
    for (const s of [...list, ...a.linksTo]) if (s !== a.slug) linked.add(s);
  }

  const tookExtra = new Set<string>();
  const orphans = articles
    .map((a) => a.slug)
    .filter((s) => !linked.has(s))
    .sort((a, b) => (number.get(a) ?? 0) - (number.get(b) ?? 0));
  for (const orphan of orphans) {
    const host = nearest.get(orphan)!.find((s) => !tookExtra.has(s));
    if (!host) continue; // only when it is the single article of the build
    lists.get(host)!.push(orphan);
    tookExtra.add(host);
  }
  return lists;
}
