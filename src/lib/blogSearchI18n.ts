// The search box on the Spanish and Vietnamese blog lists (/es/blog/,
// /vi/blog/), in the visitor's browser. It behaves exactly like the English
// one (src/lib/blogSearchClient.ts: read its notes), with three differences:
//   - it looks through that language's index (/es/blog/search-index.json);
//   - its messages come from data-* attributes on the form, in the page's
//     language (src/lib/i18n.ts);
//   - the counting also sends the page's language ({"q", "n", "lang"}), which
//     functions/api/search-log.js stores in the key s:<day>:<lang>:<search>.
//     (The English box sends no language; the function files it under "en".)
//
// WHY A COPY: this file deliberately imports nothing. Astro inlines the
// English page's search script into /blog/index.html; if this script shared a
// module with it (searchText.ts or blogSearchClient.ts), the bundler would
// split that module into a shared file and the live English /blog/ page would
// change. So normalizeText and matchesAll below are COPIES of
// src/lib/searchText.ts. The search index route (src/pages/[lang]/blog/
// [file].json.ts) checks at build time that the copies give the same results
// as the originals, and stops the build if they ever differ.

export const PERSONAL_PLACEHOLDER = '(removed: looked personal)';
const RECORD_AFTER_MS = 1500;
const MIN_LEN = 2;
const MAX_LEN = 60;

/** COPY of normalizeText in src/lib/searchText.ts (checked at build time). */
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

/** COPY of matchesAll in src/lib/searchText.ts (checked at build time). */
export function matchesAll(haystack: string, queryWords: string[]): boolean {
  const h = ` ${haystack}`;
  for (const w of queryWords) if (!h.includes(` ${w}`)) return false;
  return true;
}

/** Same rule as the server: an "@", or 7 or more digits in a row. */
export function looksPersonal(q: string): boolean {
  return /@/.test(q) || /(?:\d[\s().\-]*){7,}/.test(q);
}

function trackingRefused(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  const w = window as unknown as { doNotTrack?: string };
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1' || w.doNotTrack === '1';
}

export function initBlogSearchI18n(): void {
  const form = document.querySelector<HTMLFormElement>('.blog-search');
  const input = form?.querySelector<HTMLInputElement>('.blog-search__input');
  const clear = form?.querySelector<HTMLButtonElement>('.blog-search__clear');
  const status = form?.querySelector<HTMLElement>('.blog-search__status');
  const none = document.querySelector<HTMLElement>('.blog-search__none');
  const noneQ = none?.querySelector<HTMLElement>('.blog-search__none-q');
  const cards = Array.from(document.querySelectorAll<HTMLLIElement>('.post-list .post-card[data-slug]'));
  if (!form || !input || !clear || !status || !none || !noneQ || !cards.length) return;

  const lang = form.dataset.lang || '';
  const indexUrl = form.dataset.index || '';
  const countText = form.dataset.count || '{shown} / {total}';
  const noneText = form.dataset.none || '';
  const qOpen = form.dataset.quoteOpen ?? '“';
  const qClose = form.dataset.quoteClose ?? '”';
  if (!lang || !indexUrl) return;

  const hay = new Map<string, string>();
  for (const li of cards) {
    const t = li.querySelector('h2')?.textContent ?? '';
    const d = li.querySelector('p')?.textContent ?? '';
    hay.set(li.dataset.slug!, `${normalizeText(t)} | ${normalizeText(d)}`);
  }

  let loading: Promise<void> | null = null;
  const loadIndex = (): Promise<void> => {
    loading ??= fetch(indexUrl, { credentials: 'omit' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { items?: { s: string; x: string }[] }) => {
        for (const it of data.items ?? []) if (hay.has(it.s)) hay.set(it.s, it.x);
      })
      .catch(() => {
        /* keep searching titles and descriptions only */
      });
    return loading;
  };

  let shown = cards.length;
  let statusTimer = 0;
  let recordTimer = 0;
  let pendingRecord: string | null = null;
  const sent = new Set<string>();

  const apply = (): void => {
    const raw = input.value;
    const words = normalizeText(raw).split(' ').filter(Boolean);
    let last: HTMLLIElement | null = null;
    shown = 0;
    for (const li of cards) {
      const ok = !words.length || matchesAll(hay.get(li.dataset.slug!) ?? '', words);
      li.hidden = !ok;
      li.classList.remove('post-card--last');
      if (ok) {
        shown++;
        last = li;
      }
    }
    last?.classList.add('post-card--last');
    clear.hidden = raw === '';
    const searching = words.length > 0;
    none.hidden = !searching || shown > 0;
    noneQ.textContent = `${qOpen}${raw.trim()}${qClose}`;
    clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      status.textContent = !searching
        ? ''
        : shown
          ? countText.replace('{shown}', String(shown)).replace('{total}', String(cards.length))
          : noneText;
      const url = new URL(location.href);
      if (raw.trim()) url.searchParams.set('q', raw.trim());
      else url.searchParams.delete('q');
      try {
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      } catch {
        /* the address just does not follow */
      }
    }, 450);
  };

  // ---- counting ----
  const send = (q: string, n: number): void => {
    if (trackingRefused()) return;
    const key = q.trim().replace(/\s+/g, ' ').toLowerCase();
    if (key.length < MIN_LEN || key.length > MAX_LEN || sent.has(key)) return;
    sent.add(key);
    const body = JSON.stringify({ q: looksPersonal(key) ? PERSONAL_PLACEHOLDER : key, n, lang });
    try {
      const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
      if (navigator.sendBeacon && navigator.sendBeacon('/api/search-log', blob)) return;
    } catch {
      /* fall through to fetch */
    }
    try {
      fetch('/api/search-log', {
        method: 'POST',
        body,
        keepalive: true,
        credentials: 'omit',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      }).catch(() => {});
    } catch {
      /* counting is optional */
    }
  };
  const recordNow = (): void => {
    clearTimeout(recordTimer);
    const q = pendingRecord;
    pendingRecord = null;
    if (q === null || q.trim() !== input.value.trim()) return;
    const go = () => {
      apply();
      send(q, shown);
    };
    if (loading) loading.then(go);
    else go();
  };
  const scheduleRecord = (): void => {
    clearTimeout(recordTimer);
    pendingRecord = input.value;
    recordTimer = window.setTimeout(recordNow, RECORD_AFTER_MS);
  };

  // ---- events ----
  const warm = () => void loadIndex().then(apply);
  input.addEventListener('focus', warm, { once: true });
  input.addEventListener('pointerdown', warm, { once: true });
  input.addEventListener('input', () => {
    apply();
    if (input.value.trim()) scheduleRecord();
    else {
      clearTimeout(recordTimer);
      pendingRecord = null;
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    apply();
    if (input.value.trim()) {
      pendingRecord = input.value;
      recordNow();
    }
  });
  clear.addEventListener('click', () => {
    input.value = '';
    clearTimeout(recordTimer);
    pendingRecord = null;
    apply();
    input.focus();
  });
  none.querySelector('.blog-search__reset')?.addEventListener('click', (e) => {
    e.preventDefault();
    clear.click();
  });
  const flush = () => {
    if (pendingRecord !== null) recordNow();
  };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });

  form.hidden = false;

  const pre = new URLSearchParams(location.search).get('q');
  if (pre && pre.trim()) {
    input.value = pre.slice(0, 100);
    apply();
    void loadIndex().then(apply);
  }
}
