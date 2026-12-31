#!/usr/bin/env node
// Draws the article pictures in public/blog-images/ from content.mjs, and with
// --write puts them (file, alt, caption, size) into the released articles.
//   PLAYWRIGHT=/path/to/node_modules/playwright-core node tools/diagrams/make.mjs [--write] [number...]
// Needs Google Chrome and the internet (fonts). 1200 wide with letters of 40 or
// more: on a phone the picture is about 325 wide, so they come out at 11 to 14.
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIAGRAMS, LANGS } from './content.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core');
const args = process.argv.slice(2);
const write = args.includes('--write');
const only = args.filter((a) => /^\d+$/.test(a)).map(Number);
const out = join(root, 'public/blog-images');
mkdirSync(out, { recursive: true });

const CSS = `
*{box-sizing:border-box;margin:0}
body{width:1200px;background:#fdf9ee;color:#2d2820;font:500 44px/1.3 Inter,system-ui,sans-serif;padding:56px 60px 44px}
h1{font:600 74px/1.08 'Cormorant Garamond',Georgia,serif;margin-bottom:40px;text-wrap:balance}
h1.n{margin-bottom:10px}.note{font-size:40px;color:#5a5040;margin-bottom:36px}
.foot{margin-top:38px;font-size:32px;color:#5a5040;text-align:right}
.box{background:#f1e6cc;border:3px solid #d8c8a8;border-radius:16px;padding:26px 32px}
.strong{background:#5d6a44;border-color:#5d6a44;color:#fff;font-weight:600}
.a{background:#5d6a44;color:#fff}.b{background:#d4a190;color:#2d2820}.c{background:#9d5a32;color:#fff}
.sum{display:grid;grid-template-columns:90px 1fr;gap:20px 12px;align-items:center}
.sum b{font-size:78px;line-height:1;text-align:center;font-weight:600}
.sum .res{font-size:54px}
.steps{position:relative;display:grid;gap:22px}
.steps .row{display:grid;grid-template-columns:44px 1fr;gap:30px;align-items:stretch}
.steps .rail{position:relative}.steps .rail::before{content:"";position:absolute;left:18px;top:0;bottom:-22px;width:8px;background:#d8c8a8}
.steps .row:first-child .rail::before{top:50%}.steps .row:last-child .rail::before{bottom:50%}
.steps .rail::after{content:"";position:absolute;left:0;top:calc(50% - 22px);width:44px;height:44px;border-radius:50%;background:#5d6a44}
.steps .box b{display:block;color:#5d6a44;font-size:42px}.steps .strong b{color:#fff}
.num .row{grid-template-columns:90px 1fr}.num .rail::before{left:41px}
.num .rail::after{width:90px;height:90px;top:calc(50% - 45px);content:attr(data-n);color:#fff;font:600 50px/90px Inter;text-align:center}
.lanes{display:grid;grid-template-columns:1fr 1fr;gap:0 44px}
.lane{display:grid;grid-template-rows:subgrid;grid-row:1/span 9;text-align:center;justify-items:center}
.lane .box,.pairs .box,.pairs .to,.scene h2{text-wrap:balance}
.lane h2{font-size:48px;font-weight:700;padding-bottom:20px}.lane .box{width:100%;display:grid;place-items:center;padding:24px 20px;font-size:42px}
.down{width:0;height:0;border:22px solid transparent;border-top:26px solid #9d5a32;border-bottom:0;margin:12px auto}
.res2{text-align:center;font-size:52px}
.pairs{display:grid;grid-template-columns:1fr 70px 1fr;gap:24px 14px;align-items:stretch}
.pairs .to{display:grid;align-items:center;border-radius:16px;padding:26px 30px;font-weight:600}.pairs .box{display:grid;align-items:center}
.right{align-self:center;justify-self:center;width:0;height:0;border:22px solid transparent;border-left:28px solid #9d5a32;border-right:0}
.cost{margin-bottom:44px}.cost .hd{display:flex;justify-content:space-between;font-weight:700;font-size:50px;margin-bottom:14px}
.cost .bar{display:flex;height:120px;gap:6px}.cost .bar div{display:grid;align-items:center;padding-left:28px;font-weight:600;border-radius:10px;white-space:nowrap}
.key{display:flex;align-items:center;gap:18px;margin-top:14px;font-size:42px}.key i{width:40px;height:40px;border-radius:8px;flex:none}
.cost p{margin-top:12px;font-size:42px;color:#5a5040}
.scene{display:grid;grid-template-columns:400px 1fr;gap:44px;align-items:center;padding:30px 0;border-top:3px solid #d8c8a8}
.scene:first-of-type{border-top:0;padding-top:0}.scene h2{font-size:52px;line-height:1.15;font-weight:700;margin-bottom:10px}
.week{position:relative;margin-left:130px;height:940px}
.week .d{position:absolute;top:0;font-weight:700;font-size:42px;text-align:center}
.week .col{position:absolute;top:70px;bottom:0;background:#f1e6cc;border-radius:8px}
.week .h{position:absolute;left:-130px;width:114px;text-align:right;font-size:38px;line-height:1;color:#5a5040;transform:translateY(-50%)}
.week .ln{position:absolute;left:0;right:0;height:2px;background:#d8c8a8}
.week .bl{position:absolute;border-radius:8px}
.legend{margin-top:26px;display:grid;gap:4px}
.lv{display:grid;grid-template-columns:var(--w) 1fr;gap:18px 24px;align-items:center}
.lv .l{font-weight:600}.lv .t{display:flex;align-items:center;gap:20px}.lv .t div{height:84px;border-radius:0 10px 10px 0}.lv .t b{font-size:50px}
.lv .e{border:4px dashed #9a8b6c;border-radius:10px;height:84px;display:grid;align-items:center;padding:0 26px;color:#5a5040}
.pot .src{text-wrap:balance}
.pots{display:grid;grid-template-columns:1fr 1fr;gap:0 56px;text-align:center}
.pot{display:grid;grid-template-rows:subgrid;grid-row:span 3}.pot .src{min-height:158px;display:grid;place-items:center;font-weight:600}
.pot .in{flex:1;border-radius:16px 16px 60px 60px;padding:34px 24px 50px;display:flex;flex-direction:column;gap:18px}
.pot .in h2{font-size:52px;font-weight:700}.pot .in span{background:#fdf9ee;color:#2d2820;border-radius:12px;padding:14px 10px}
`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const person = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="0" cy="-74" r="20"/><path d="M-26 0v-26a26 26 0 0 1 52 0v26z"/></g>`;
const arrow = (x1, x2, y) => `<path d="M${x1} ${y}H${x2 - 20}" stroke="#9d5a32" stroke-width="10"/><path d="M${x2 - 26} ${y - 22}L${x2} ${y}l-26 22z" fill="#9d5a32"/>`;
const G = '#5d6a44', W = '#9d5a32', S = '#ead9b6', L = '#b9a678';
const SCENES = {
  // helper outside, arrow into the house where the person already is
  living: `<path d="M190 110L290 30l100 80v130H190z" fill="${S}" stroke="${L}" stroke-width="6"/>${person(300, 238, G, 1.25)}${person(40, 238, W, 1.25)}${arrow(84, 180, 190)}`,
  // a block of apartments, the person's one marked, tied to a helper
  housing: `<rect x="170" y="20" width="220" height="220" fill="${S}" stroke="${L}" stroke-width="6"/>${[[190, 40], [290, 40], [290, 140]].map(([x, y]) => `<rect x="${x}" y="${y}" width="80" height="80" fill="#fdf9ee" stroke="${L}" stroke-width="4"/>`).join('')}<rect x="184" y="134" width="92" height="106" fill="#fdf9ee" stroke="${G}" stroke-width="8"/>${person(230, 236, G, 0.95)}${person(40, 238, W, 1.25)}<path d="M84 190H180" stroke="${W}" stroke-width="10" stroke-dasharray="16 12"/>`,
  // the person walks into a home where the helper is
  assisted: `<path d="M180 100L290 20l110 80v140H180z" fill="${S}" stroke="${L}" stroke-width="6"/>${person(250, 238, W, 1.15)}${person(340, 238, W, 1.15)}${person(36, 238, G, 1.25)}${arrow(80, 172, 190)}`,
};

function body(d, i) {
  const t = (x) => esc(x[i]);
  const head = `<h1${d.note ? ' class="n"' : ''}>${t(d.title)}</h1>${d.note ? `<div class="note">${t(d.note)}</div>` : ''}`;
  let m = '';
  if (d.kind === 'sum') {
    m = `<div class="sum">${d.rows.map(([s, x]) => `<b>${s}</b><div class="box">${t(x)}</div>`).join('')}<b>=</b><div class="box strong res">${t(d.result)}</div></div>`;
  } else if (d.kind === 'steps') {
    m = `<div class="steps${d.numbered ? ' num' : ''}">${d.rows.map(([k, x], n) => `<div class="row"><div class="rail" data-n="${n + 1}"></div><div class="box${d.lastStrong && n === d.rows.length - 1 ? ' strong' : ''}">${k ? `<b>${t(k)}</b>` : ''}${t(x)}</div></div>`).join('')}</div>`;
  } else if (d.kind === 'lanes') {
    m = `<div class="lanes">${d.lanes.map((l, c) => `<div class="lane" style="grid-column:${c + 1}"><h2>${t(l.head)}</h2>${l.steps.map((s) => `<div class="box">${t(s)}</div><i class="down"></i>`).join('')}</div>`).join('')}</div><div class="box strong res2">${t(d.result)}</div>`;
  } else if (d.kind === 'pairs') {
    m = `<div class="pairs">${d.rows.map(([a, b, c]) => `<div class="box">${t(a)}</div><i class="right"></i><div class="to ${c}">${t(b)}</div>`).join('')}</div>`;
  } else if (d.kind === 'cost') {
    m = d.bars.map((b) => `<div class="cost"><div class="hd"><span>${t(b.head)}</span><span>${b.total}</span></div><div class="bar">${b.parts.map(([v, x, c]) => `<div class="${c}" style="width:${(v / d.max) * 1080}px">${x ? t(x) : ''}</div>`).join('')}</div>${b.extra ? `<div class="key"><i class="b"></i>${t(b.extra)}</div>` : ''}<p>${t(b.who)}</p></div>`).join('');
  } else if (d.kind === 'scenes') {
    m = d.rows.map(([s, a, b]) => `<div class="scene"><svg viewBox="0 0 410 250" width="400">${SCENES[s]}</svg><div><h2>${t(a)}</h2>${t(b)}</div></div>`).join('');
  } else if (d.kind === 'week') {
    const w = 950 / 7, y = (h) => 70 + ((h - 7) / 13.5) * 870;
    m = `<div class="week">${d.days[i].map((x, c) => `<div class="d" style="left:${c * w}px;width:${w - 8}px">${esc(x)}</div><div class="col" style="left:${c * w}px;width:${w - 8}px"></div>`).join('')}${d.hours.map(([h, x]) => `<div class="h" style="top:${y(h)}px">${x}</div><div class="ln" style="top:${y(h)}px"></div>`).join('')}${d.blocks.map(([c, f, e, k]) => `<div class="bl ${k}" style="left:${c * w}px;width:${w - 8}px;top:${y(f)}px;height:${y(e) - y(f) - 4}px"></div>`).join('')}</div><div class="legend">${d.legend.map(([k, x]) => `<div class="key"><i class="${k}"></i>${t(x)}</div>`).join('')}</div>`;
  } else if (d.kind === 'bars') {
    const w = [190, 190, 220][i], full = 1080 - w - 24 - 120;
    m = `<div class="lv" style="--w:${w}px">${d.rows.map(([l, v]) => `<div class="l">${t(d.level)} ${l}</div>${v ? `<div class="t"><div class="a" style="width:${(v / d.max) * full}px"></div><b>${v}</b></div>` : `<div class="e">${t(d.empty)}</div>`}`).join('')}</div>`;
  } else if (d.kind === 'pots') {
    m = `<div class="pots">${d.pots.map((p) => `<div class="pot"><div class="box src">${t(p.from)}</div><i class="down"></i><div class="in ${p.tone}"><h2>${t(p.head)}</h2>${p.to.map((x) => `<span>${t(x)}</span>`).join('')}</div></div>`).join('')}</div>`;
  }
  return `${head}${m}<div class="foot">bismliving.com</div>`;
}

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
let bad = 0;
for (const d of DIAGRAMS) {
  if (only.length && !only.includes(d.number)) continue;
  for (const [i, lang] of LANGS.entries()) {
    await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Inter:wght@500;600;700&display=block&subset=latin,latin-ext,vietnamese"><style>${CSS}</style><body>${body(d, i)}`, { waitUntil: 'networkidle' });
    const { height, over, fonts } = await page.evaluate(async () => {
      await document.fonts.ready;
      const over = [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg') && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && e.clientWidth > 0 || e.getBoundingClientRect().right > 1180)).map((e) => e.className + ':' + e.textContent.slice(0, 40));
      return { height: Math.ceil(document.body.getBoundingClientRect().height), over, fonts: document.fonts.check("600 74px 'Cormorant Garamond'") && document.fonts.check('500 44px Inter') };
    });
    if (over.length || !fonts) { bad++; console.log(`NOT OK ${d.number} ${lang}: ${fonts ? '' : 'fonts missing '}${over.join(' | ')}`); }
    const file = `${d.name}-${lang}.png`;
    await page.setViewportSize({ width: 1200, height });
    await page.screenshot({ path: join(out, file) });
    console.log(`${d.number} ${lang} ${file} 1200x${height}`);
    if (write) {
      const dir = join(root, 'src/content', lang === 'en' ? 'blog' : `blog-${lang}`);
      const name = readdirSync(dir).find((f) => f.startsWith(`${d.number}-`));
      const text = readFileSync(join(dir, name), 'utf8');
      const block = `image:\n  file: ${file}\n  alt: ${JSON.stringify(d.alt[i])}\n${d.caption ? `  caption: ${JSON.stringify(d.caption[i])}\n` : ''}  width: 1200\n  height: ${height}\n`;
      const clean = text.replace(/^image:\n(?: {2}.*\n)+/m, '');
      const next = clean.replace(/^datePublished:/m, `${block}datePublished:`);
      if (next === clean) throw new Error(`${name}: no datePublished line`);
      writeFileSync(join(dir, name), next);
    }
  }
}
await browser.close();
process.exit(bad ? 1 : 0);
