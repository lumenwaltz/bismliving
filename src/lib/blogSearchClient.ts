// The search box on /blog/ (runs in the visitor's browser).
//
// - Filters the list that is already on the page; it never adds anything to it.
//   Without JavaScript the box stays hidden and the whole list shows.
// - Looks through each article's title, description and words of its text, from
//   /blog/search-index.json, fetched only when the visitor first uses the box
//   (until then, and if that file cannot load, it looks through the title and
//   description shown on the page). Case and accents do not matter; with several
//   words, an article must contain all of them.
// - /blog/?q=words opens with that search filled in, and the address follows
//   what is typed, so a search can be linked.
// - Counting (so Bism can see what families look for and write what is
//   missing): when the visitor presses Enter, or stops typing for 1.5 seconds,
//   the words and the number of articles shown are sent once to
//   /api/search-log (functions/api/search-log.js). Nothing about the visitor is
//   sent, no cookie or storage is used, and nothing is sent at all when the
//   browser asks sites not to track (Global Privacy Control or Do Not Track).
//   A search that looks like an email address or a phone or ID number is sent
//   as "(removed: looked personal)" instead of the words. Failures are ignored.
import { matchesAll, normalizeText } from './searchText';

const RECORD_AFTER_MS = 1500;
const MIN_LEN = 2;
const MAX_LEN = 60;
export const PERSONAL_PLACEHOLDER = '(removed: looked personal)';

/** Same rule as the server: an "@", or 7 or more digits in a row (spaces,
 *  dashes, dots and brackets between them allowed, as in phone numbers). */
export function looksPersonal(q: string): boolean {
  return /@/.test(q) || /(?:\d[\s().\-]*){7,}/.test(q);
}

/** True when the browser asks sites not to track: then nothing is sent. */
export function trackingRefused(nav: Partial<Navigator> & { globalPrivacyControl?: boolean } = navigator): boolean {
  const w = typeof window !== 'undefined' ? (window as unknown as { doNotTrack?: string }) : {};
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1' || w.doNotTrack === '1';
}

export function initBlogSearch(): void {
  const form = document.querySelector<HTMLFormElement>('.blog-search');
  const input = form?.querySelector<HTMLInputElement>('.blog-search__input');
  const clear = form?.querySelector<HTMLButtonElement>('.blog-search__clear');
  const status = form?.querySelector<HTMLElement>('.blog-search__status');
  const none = document.querySelector<HTMLElement>('.blog-search__none');
  const noneQ = none?.querySelector<HTMLElement>('.blog-search__none-q');
  const cards = Array.from(document.querySelectorAll<HTMLLIElement>('.post-list .post-card[data-slug]'));
  if (!form || !input || !clear || !status || !none || !noneQ || !cards.length) return;

  // Until the index arrives: title + description from the page itself.
  const hay = new Map<string, string>();
  for (const li of cards) {
    const t = li.querySelector('h2')?.textContent ?? '';
    const d = li.querySelector('p')?.textContent ?? '';
    hay.set(li.dataset.slug!, `${normalizeText(t)} | ${normalizeText(d)}`);
  }

  let loading: Promise<void> | null = null;
  const loadIndex = (): Promise<void> => {
    loading ??= fetch('/blog/search-index.json', { credentials: 'omit' })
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
    noneQ.textContent = `“${raw.trim()}”`;
    // The count is announced politely, once the typing pauses.
    clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      status.textContent = !searching
        ? ''
        : shown
          ? `${shown} of ${cards.length} articles match`
          : 'No articles match';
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
    const body = JSON.stringify({ q: looksPersonal(key) ? PERSONAL_PLACEHOLDER : key, n });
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
    // Count against the full index when it is there (it normally is by now).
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
  // Leaving the page (for example by opening an article) before the 1.5
  // seconds are up still counts the search once.
  const flush = () => {
    if (pendingRecord !== null) recordNow();
  };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });

  form.hidden = false;

  // /blog/?q=words: fill the box and filter. Not counted: the visitor did not
  // type it (a shared link, or coming back from an article).
  const pre = new URLSearchParams(location.search).get('q');
  if (pre && pre.trim()) {
    input.value = pre.slice(0, 100);
    apply();
    void loadIndex().then(apply);
  }
}
