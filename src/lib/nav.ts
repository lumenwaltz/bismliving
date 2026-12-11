// The top menu pill is hidden once its links no longer fit beside the logo,
// the language pill and the "Request services" button. Each homepage sets its
// own width for that inside its <style> (en 1255px, es 1265px, vi 1278px).
//
// The "Blog" link makes the pill about 64px wider. So that the full menu still
// shows down to those SAME widths, a homepage that shows the Blog link also
// gets a slightly tighter menu: 14px instead of 24px between the logo, the
// pill and the language pill (14px is already the space between the language
// pill and the button), and less room either side of each link: 11px instead
// of 15px (Vietnamese 10px, its labels are the longest).
// Measured 2026-12-10 in Chromium with the fonts loaded, with no scrollbar,
// the menu with the Blog link then fits down to en 1241 / es 1248 / vi 1260px,
// inside each homepage's own width (before the Blog link: en 1245 / es 1252 /
// vi 1276). Vietnamese gets the extra pixel per side so that it also fits on
// a 1280px screen whose browser shows a classic 15-17px scrollbar (Windows):
// today's live Vietnamese menu is cut off by about 11px there.
// These rules ship only with the Blog link, so with no article the homepages
// build exactly as before.
export const NAV_HIDE_AT = { en: 1255, es: 1265, vi: 1278 } as const;
export type NavLang = keyof typeof NAV_HIDE_AT;
const LINK_SIDE_PADDING: Record<NavLang, number> = { en: 11, es: 11, vi: 10 };

/** Extra CSS a homepage adds only when the "Blog" link is shown. */
export function blogNavCss(lang: NavLang): string {
  const bp = NAV_HIDE_AT[lang];
  const pad = LINK_SIDE_PADDING[lang];
  return [
    // ".wrap >" outranks the homepage's own scoped rules (Astro adds an
    // attribute to each of them), so these win without !important.
    `.wrap > header.nav { gap: 14px; }`,
    `.wrap > header.nav .nav__links a { padding-left: ${pad}px; padding-right: ${pad}px; }`,
    // Below the homepage's own width the pill is hidden (the homepage's rule,
    // unchanged); a small "Blog" pill then sits beside the language pill so
    // tablet and phone visitors can still reach the blog.
    `header.nav .nav__blog { display: none; }`,
    `@media (max-width: ${bp}px) {`,
    `  header.nav .nav__blog { display: inline-block; padding: 8px 14px; border: 1px solid var(--border); border-radius: 999px; background: var(--paper); font-size: 12px; letter-spacing: 0.03em; color: var(--ink); text-decoration: none; white-space: nowrap; }`,
    `  header.nav .nav__blog:hover { background: var(--surface); }`,
    `}`,
    // Just above the phone layout (621-700px) the Blog pill would push the
    // button off the screen, so the right-hand group closes up a little.
    `@media (max-width: 700px) {`,
    `  .wrap > header.nav .nav__right { gap: 10px; }`,
    `  header.nav .nav__blog { padding: 8px 11px; }`,
    `}`,
    // Phones: the header stacks (logo row, then language pill and button), so
    // the Blog pill sits on the logo row, at the right, instead of adding a row.
    `@media (max-width: 620px) {`,
    `  header.nav { position: relative; }`,
    `  header.nav .nav__blog { position: absolute; top: 42px; right: 32px; }`,
    `}`,
  ].join('\n');
}

/** Extra CSS for a Spanish or Vietnamese BLOG page (SiteLayout). The shared
 *  blog stylesheet (site-chrome.css) is tuned for English: links 11px either
 *  side and the menu pill hidden at 1255px and below. A Spanish or Vietnamese
 *  blog page follows its own homepage instead: the pill hides at that
 *  homepage's width (es 1265px, vi 1278px), so this covers the few pixels
 *  between 1256px and there; Vietnamese links get 10px either side, as on the
 *  Vietnamese homepage. Inline, on those pages only, so the shared stylesheet
 *  and the English pages are unchanged. */
export function blogPageNavCss(lang: Exclude<NavLang, 'en'>): string {
  const bp = NAV_HIDE_AT[lang];
  const pad = LINK_SIDE_PADDING[lang];
  const rules: string[] = [];
  if (pad !== LINK_SIDE_PADDING.en) {
    rules.push(`.wrap > header.nav .nav__links a { padding-left: ${pad}px; padding-right: ${pad}px; }`);
  }
  if (bp > NAV_HIDE_AT.en) {
    rules.push(
      `@media (min-width: ${NAV_HIDE_AT.en + 1}px) and (max-width: ${bp}px) {`,
      `  .wrap > header.nav .nav__links { display: none; }`,
      `  .wrap > header.nav .nav__blog { display: inline-block; padding: 8px 14px; border: 1px solid var(--border); border-radius: 999px; background: var(--paper); font-size: 12px; letter-spacing: 0.03em; color: var(--ink); text-decoration: none; white-space: nowrap; }`,
      `  .wrap > header.nav .nav__blog:hover, .wrap > header.nav .nav__blog[aria-current="page"] { background: var(--surface); }`,
      `}`,
    );
  }
  return rules.join('\n');
}
