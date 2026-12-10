// The top menu pill is hidden once its links no longer fit beside the logo,
// the language pill and the "Request services" button. Each homepage sets its
// own width for that (en 1255px, es 1265px, vi 1278px, inside its <style>).
// The "Blog" link makes the pill wider, so when the blog link is shown the
// pill has to hide at a wider screen width. These are those widths
// (measured 2026-12-10 in Chromium with the fonts loaded: the pill with the
// Blog link fits down to en 1321 / es 1331 / vi 1346 px; plus 10 px margin,
// the same margin the homepages use).
export const NAV_HIDE_WITH_BLOG = { en: 1331, es: 1341, vi: 1356 } as const;
export type NavLang = keyof typeof NAV_HIDE_WITH_BLOG;

/** Extra CSS a homepage adds only when the "Blog" link is shown. */
export function blogNavCss(lang: NavLang): string {
  const bp = NAV_HIDE_WITH_BLOG[lang];
  return [
    `@media (max-width: ${bp}px) { header.nav .nav__links { display: none; } }`,
    // When the pill is hidden, a small "Blog" pill sits beside the language
    // pill so phone and tablet visitors can still reach the blog.
    `header.nav .nav__blog { display: none; }`,
    `@media (max-width: ${bp}px) {`,
    `  header.nav .nav__blog { display: inline-block; padding: 8px 14px; border: 1px solid var(--border); border-radius: 999px; background: var(--paper); font-size: 12px; letter-spacing: 0.03em; color: var(--ink); text-decoration: none; white-space: nowrap; }`,
    `  header.nav .nav__blog:hover { background: var(--surface); }`,
    `}`,
    // Phones: the header stacks (logo row, then language pill and button), so
    // the Blog pill sits on the logo row, at the right, instead of adding a row.
    `@media (max-width: 620px) {`,
    `  header.nav { position: relative; }`,
    `  header.nav .nav__blog { position: absolute; top: 42px; right: 32px; }`,
    `}`,
  ].join('\n');
}
