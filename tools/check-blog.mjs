#!/usr/bin/env node
// Checks on articles that tools/blog-release.sh runs, and anyone can run by hand:
//
//   node tools/check-blog.mjs files  <article.md>...   the top sections: file name and number, sources, image
//   node tools/check-blog.mjs images <article.md>...   prints the picture file each article needs (no checks)
//   node tools/check-blog.mjs site   <built folder>    the built site against src/content/: sources shown and
//                                                      linked, outside links, share picture, structured data,
//                                                      and no article without a link from another article
//   npm run check:blog                                 files + build + site, for everything released
//
// Prints "ok" and "FAIL" lines; exit code 1 when anything fails.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imageMetadata } from 'astro/assets/utils';
import yaml from 'js-yaml';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const IMAGES = join(ROOT, 'public/blog-images');
const NAME_RE = /^(\d{2}|[1-9]\d{2})-([a-z0-9-]+)\.md$/;
const [cmd, ...args] = process.argv.slice(2);

let failed = 0;
const ok = (m) => console.log(`ok   ${m}`);
const no = (m) => { failed++; console.log(`FAIL ${m}`); };

function frontmatter(file) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(readFileSync(file, 'utf8'));
  if (!m) throw new Error(`${file}: no frontmatter (--- at the top)`);
  return yaml.load(m[1]) ?? {};
}
function isHttps(u) {
  try { return typeof u === 'string' && u === u.trim() && new URL(u).protocol === 'https:'; } catch { return false; }
}
const decode = (s) => s.replace(/&#39;|&#x27;/g, "'").replace(/&quot;|&#34;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#38;|&amp;/g, '&');

if (cmd === 'files') {
  for (const f of args) {
    const before = failed;
    const name = basename(f);
    const where = f.replace(/^.*\/src\/content\//, '');
    let d;
    try { d = frontmatter(f); } catch (e) { no(`${where}: ${String(e.message).split('\n')[0]}`); continue; }
    const m = NAME_RE.exec(name);
    if (!m) no(`${where}: the name must look like NN-some-slug.md or NNN-some-slug.md`);
    else if (Number(m[1]) !== d.number) no(`${where}: its number is ${d.number}, its file name says ${m[1]}`);
    if ('sources' in d) {
      if (!Array.isArray(d.sources) || !d.sources.length) no(`${where}: "sources" is there but empty; list them or remove the line`);
      else d.sources.forEach((s, i) => {
        const n = `source ${i + 1}`;
        if (!s || typeof s !== 'object') { no(`${where}: ${n} is not a title / publisher / url / read entry`); return; }
        if (!s.url) no(`${where}: ${n} ("${s.title}") has no address`);
        else if (!isHttps(s.url)) no(`${where}: ${n} address is not a full https:// address: ${s.url}`);
        for (const k of ['title', 'publisher']) if (typeof s[k] !== 'string' || !s[k].trim()) no(`${where}: ${n} has no ${k}`);
        const read = new Date(s.read ?? NaN);
        if (Number.isNaN(read.getTime())) no(`${where}: ${n} has no valid "read" date`);
        else if (read.getTime() > Date.now() + 86400000) no(`${where}: ${n} was "read" in the future (${s.read})`);
      });
    }
    if (d.image) {
      const file = join(IMAGES, String(d.image.file));
      if (!existsSync(file)) no(`${where}: its picture public/blog-images/${d.image.file} is missing`);
      else {
        const real = await imageMetadata(readFileSync(file), file).catch(() => null);
        if (!real) no(`${where}: ${d.image.file} cannot be read as a picture`);
        else if (Math.round(real.width) !== d.image.width || Math.round(real.height) !== d.image.height) {
          no(`${where}: ${d.image.file} is ${real.width} x ${real.height}, the article says ${d.image.width} x ${d.image.height}`);
        }
      }
    }
    if (failed === before) ok(`${where}: name and number agree, ${d.sources ? `${d.sources.length} sources` : 'no sources'}, ${d.image ? 'picture found' : 'no picture'}`);
  }
} else if (cmd === 'images') {
  for (const f of args) { const i = frontmatter(f).image; if (i?.file) console.log(i.file); }
} else if (cmd === 'site') {
  const dist = args[0] || 'dist';
  const page = (path) => { const f = join(dist, path, 'index.html'); return existsSync(f) ? readFileSync(f, 'utf8') : null; };
  const released = (l) => {
    const dir = join(ROOT, 'src/content', l === 'en' ? 'blog' : `blog-${l}`);
    return (existsSync(dir) ? readdirSync(dir) : []).filter((f) => NAME_RE.test(f)).map((f) => frontmatter(join(dir, f)));
  };
  const english = new Map(released('en').map((d) => [d.slug, d]));
  if (!english.size) no('no released article found in src/content/blog');
  for (const l of ['en', 'es', 'vi']) {
    const base = l === 'en' ? '/blog/' : `/${l}/blog/`;
    const arts = released(l);
    const before = failed;
    const linked = new Set();
    let outside = 0;
    let cited = 0;
    for (const d of arts) {
      const p = `${base}${d.slug}/`;
      const html = page(p);
      if (!html) { no(`${p} was not built`); continue; }
      const body = /<article class="article"[^>]*>([\s\S]*?)<\/article>/.exec(html)?.[1];
      if (!body) { no(`${p}: the article was not found in the page`); continue; }
      const links = [...body.matchAll(/<a\s[^>]*>/g)].map((m) => ({
        href: decode(/href="([^"]*)"/.exec(m[0])?.[1] ?? ''),
        rel: /\srel="([^"]*)"/.exec(m[0])?.[1] ?? '',
      }));
      for (const { href, rel } of links) {
        if (href.startsWith(base) && href !== p) linked.add(href.slice(base.length).split('/')[0]);
        if (/^(\/|#|tel:|mailto:)/.test(href)) continue;
        outside++;
        if (!isHttps(href)) no(`${p} has a link that is not https: "${href}"`);
        if (/nofollow/.test(rel)) no(`${p}: the link to ${href} is marked nofollow`);
      }
      const sources = english.get(d.slug)?.sources ?? [];
      const list = /<section class="sources"[^>]*>([\s\S]*?)<\/section>/.exec(body)?.[1];
      if (sources.length && !list) no(`${p} does not show its ${sources.length} sources`);
      if (!sources.length && list) no(`${p} shows sources its English article does not list`);
      if (list) {
        cited++;
        const shown = [...list.matchAll(/<a href="([^"]*)"/g)].map((m) => decode(m[1]));
        if (JSON.stringify(shown) !== JSON.stringify(sources.map((s) => s.url))) no(`${p} does not show exactly the listed source addresses`);
      }
      let data = [];
      try { data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])); } catch { no(`${p}: structured data cannot be read`); }
      const post = data.find((x) => x['@type'] === 'BlogPosting');
      if (!post?.author?.name || !post?.publisher?.name || !post?.image?.length) no(`${p}: structured data lacks its author, publisher or image`);
      if ((post?.citation?.length ?? 0) !== sources.length) no(`${p}: structured data cites ${post?.citation?.length ?? 0} of ${sources.length} sources`);
      if (!data.some((x) => x['@type'] === 'BreadcrumbList')) no(`${p}: structured data has no breadcrumb`);
      for (const u of [/<meta property="og:image" content="([^"]+)"/.exec(html)?.[1], ...(post?.image ?? []).map((i) => i.url)]) {
        if (!u || !existsSync(join(dist, new URL(u, 'https://bismliving.com').pathname))) no(`${p}: its share picture ${u} is not in the build`);
      }
    }
    // One article alone has nothing to be linked from.
    const orphans = arts.length > 1 ? arts.map((d) => d.slug).filter((s) => !linked.has(s)) : [];
    if (orphans.length) no(`${base}: no other article links to: ${orphans.join(' ')}`);
    if (failed === before && arts.length) ok(`${base}: ${arts.length} articles, each linked from another; ${cited} with sources; ${outside} outside links; share pictures and structured data in place`);
  }
} else {
  console.error('use: files <article.md>... | images <article.md>... | site <built folder>');
  process.exit(2);
}
process.exit(failed ? 1 : 0);
