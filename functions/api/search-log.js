// Cloudflare Pages Function: /api/search-log
//
// Counts what families type into the search box on /blog/, so Bism can see
// which topics people look for and write what is missing. Nothing about WHO
// searched is kept: no IP address, no browser details, no cookie, no
// identifier of any kind. One entry per day, page language and search:
//
//   key   s:<UTC day>:<lang>:<search>   e.g. s:2026-12-10:es:vivienda
//   value {"count": 3, "n": 2}          searches that day; articles shown the last time
//
// <lang> is the language of the blog page the search was made on: en, es or
// vi. The English box (/blog/) sends no language and is filed under "en";
// the Spanish and Vietnamese boxes send theirs. An older key without a
// language (s:<day>:<search>) is read as English.
//
// Entries delete themselves after 400 days (KV expirationTtl).
//
// POST /api/search-log   body {"q": "...", "n": 2, "lang": "es"}, sent by the
//   search boxes (src/lib/blogSearchClient.ts, src/lib/blogSearchI18n.ts);
//   "lang" optional (default "en"), else one of en, es, vi (anything else: 400).
//   Same-origin only, body under 1 KB, bots
//   skipped. Always 204 with no body when accepted (also when it decides not
//   to store, for example a bot), so the page never waits for it.
// GET /api/search-log?days=30   with "Authorization: Bearer <SEARCH_READ_KEY>":
//   the searches of the last N days as JSON (tools/blog-searches.sh reads it).
//   Without the right key: 404, as if the address did not exist.
//
// Settings in Cloudflare Pages (tools/SEARCH_SETUP.md explains the clicks):
//   SEARCH_LOG       Workers KV namespace binding. Until it is added, POST
//                    answers 204 and stores nothing, so the search box works
//                    either way.
//   SEARCH_READ_KEY  secret; the reading key. Without it, GET is always 404.
//
// KV has no atomic "add one": two searches for the same words in the same
// second can count as one (read, add one, write; the last write wins, and KV
// allows one write per second to the same key). At this site's volume that
// rare under-count is acceptable. KV's free plan allows 1,000 writes a day:
// beyond that a write fails, the search simply is not counted, and the visitor
// still gets 204.

export const PLACEHOLDER = '(removed: looked personal)';
const MAX_BODY_BYTES = 1024;
const MAX_QUERY = 60;
const MIN_QUERY = 2;
const TTL_SECONDS = 400 * 24 * 60 * 60;
const MAX_LIST_PAGES = 20; // 1,000 keys per page; stays far inside the subrequest limit
export const LANGS = ['en', 'es', 'vi'];

const BOT_RE =
  /bot\b|bot\/|crawl|spider|slurp|archiver|facebookexternalhit|embedly|preview|headless|phantom|lighthouse|pagespeed|python|curl\/|wget|httpclient|okhttp|axios|node-fetch|undici|go-http|java\/|libwww|scrapy|monitor|uptime/i;

function noContent() {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
function notFound() {
  return new Response('Not found', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
function refuse(status) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

/** Trim, lower-case, collapse spaces, cut to 60 characters. */
export function normalizeQuery(q) {
  return Array.from(String(q).trim().toLowerCase().replace(/\s+/g, ' ')).slice(0, MAX_QUERY).join('').trim();
}

/** An "@" (so any email address), or 7 or more digits in a row, allowing the
 *  spaces, dashes, dots and brackets of phone numbers between them. */
export function looksPersonal(q) {
  return /@/.test(q) || /(?:\d[\s().\-]*){7,}/.test(q);
}

/** Same site only: the browser says where the request comes from. */
function sameOrigin(request) {
  const own = new URL(request.url).origin;
  const origin = request.headers.get('Origin');
  const site = request.headers.get('Sec-Fetch-Site');
  if (!origin && !site) return false; // browsers send at least one on a POST
  if (origin && origin !== own) return false;
  if (site && site !== 'same-origin') return false;
  return true;
}

function utcDay(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

async function record(kv, lang, q, n) {
  const key = `s:${utcDay()}:${lang}:${q}`;
  try {
    const old = await kv.get(key, 'json');
    const value = { count: (old && Number.isFinite(old.count) ? old.count : 0) + 1, n };
    await kv.put(key, JSON.stringify(value), { expirationTtl: TTL_SECONDS, metadata: value });
  } catch (err) {
    // Not counted (for example the free plan's daily write limit). The visitor is not affected.
    console.error('search-log: could not store a search:', err && err.message);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!sameOrigin(request)) return refuse(403);
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > MAX_BODY_BYTES) return refuse(413);

  const kv = env && env.SEARCH_LOG;
  if (!kv) return noContent(); // storage not switched on yet: do nothing

  const ua = request.headers.get('User-Agent') || '';
  if (!ua || BOT_RE.test(ua)) return noContent();

  let text;
  try {
    const buf = await request.arrayBuffer();
    if (buf.byteLength > MAX_BODY_BYTES) return refuse(413);
    text = new TextDecoder().decode(buf);
  } catch (_) {
    return refuse(400);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (_) {
    return refuse(400);
  }
  if (!data || typeof data.q !== 'string') return refuse(400);
  const n = Number(data.n);
  if (!Number.isInteger(n) || n < 0 || n > 100000) return refuse(400);
  const lang = data.lang === undefined ? 'en' : data.lang;
  if (!LANGS.includes(lang)) return refuse(400);

  // The personal-data test looks at the whole text sent, before it is cut.
  const q = looksPersonal(data.q) ? PLACEHOLDER : normalizeQuery(data.q);
  if (q.length < MIN_QUERY) return noContent();

  const work = record(kv, lang, q, n);
  if (typeof context.waitUntil === 'function') context.waitUntil(work);
  else await work;
  return noContent();
}

async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return new Uint8Array(d);
}
/** Compares the key without leaking, through timing, how much of it was right. */
async function keyMatches(given, secret) {
  const a = await sha256(given);
  const b = await sha256(secret);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** s:<day>:<lang>:<search>, or the older s:<day>:<search> (English). */
export function parseKey(name) {
  const m = /^s:(\d{4}-\d{2}-\d{2}):(.*)$/s.exec(name);
  if (!m) return null;
  const l = /^(en|es|vi):(.*)$/s.exec(m[2]);
  return l ? { day: m[1], lang: l[1], q: l[2] } : { day: m[1], lang: 'en', q: m[2] };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const secret = env && env.SEARCH_READ_KEY;
  const auth = request.headers.get('Authorization') || '';
  const m = /^Bearer (.+)$/.exec(auth);
  if (!secret || !m || !(await keyMatches(m[1].trim(), String(secret)))) return notFound();

  const url = new URL(request.url);
  const days = Math.min(400, Math.max(1, parseInt(url.searchParams.get('days') || '30', 10) || 30));
  const to = utcDay();
  const from = utcDay(new Date(Date.now() - (days - 1) * 86400000));
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
  };

  const kv = env.SEARCH_LOG;
  if (!kv) {
    return new Response(
      JSON.stringify({ storage: 'off', days, from, to, totalSearches: 0, queries: [], zeroResultQueries: [], truncated: false }),
      { headers },
    );
  }

  const byQuery = new Map();
  let cursor;
  let truncated = false;
  for (let page = 0; ; page++) {
    if (page >= MAX_LIST_PAGES) {
      truncated = true;
      break;
    }
    const res = await kv.list({ prefix: 's:', cursor });
    for (const k of res.keys) {
      const parsed = parseKey(k.name);
      if (!parsed || parsed.day < from || parsed.day > to) continue;
      const { day, lang, q } = parsed;
      let v = k.metadata;
      if (!v || !Number.isFinite(v.count)) v = (await kv.get(k.name, 'json')) || { count: 0, n: 0 };
      const id = `${lang}\u0000${q}`;
      const row = byQuery.get(id) || { q, lang, count: 0, lastResults: 0, lastDay: '' };
      row.count += v.count;
      if (day >= row.lastDay) {
        row.lastDay = day;
        row.lastResults = v.n;
      }
      byQuery.set(id, row);
    }
    if (res.list_complete || !res.cursor) break;
    cursor = res.cursor;
  }

  const queries = [...byQuery.values()].sort(
    (a, b) =>
      a.lastDay < b.lastDay
        ? 1
        : a.lastDay > b.lastDay
          ? -1
          : b.count - a.count || a.lang.localeCompare(b.lang) || a.q.localeCompare(b.q),
  );
  // Searches that found nothing: the topics to write next (the placeholder is not a topic).
  const zeroResultQueries = queries.filter((r) => r.lastResults === 0 && r.q !== PLACEHOLDER);
  const totalSearches = queries.reduce((s, r) => s + r.count, 0);
  return new Response(
    JSON.stringify({ storage: 'on', days, from, to, totalSearches, queries, zeroResultQueries, truncated }, null, 2),
    { headers },
  );
}

export async function onRequest(context) {
  const method = context.request.method;
  if (method === 'POST') return onRequestPost(context);
  if (method === 'GET') return onRequestGet(context);
  return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
}
