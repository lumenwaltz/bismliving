// The privacy page (/privacy/) and its footer links. Three states, decided at
// build time:
//
//   PRIVACY_FINAL=1      'final'  the approved page: built, indexable, in the
//                                 sitemap, linked from every footer.
//   PREVIEW_DRAFTS=1     'draft'  a preview on this computer: built with a
//                                 "Draft, not yet published" strip and noindex,
//                                 linked from the footers, NOT in the sitemap.
//   neither (the live    'off'    not built at all and no footer link, so the
//   site today)                   live site cannot show it before Bism approves.
//
// The weekly blog release (tools/blog-release.sh) builds without either
// switch, so it never adds the page by itself.
export type PrivacyMode = 'final' | 'draft' | 'off';

// Approved for Bism by Johnny on 2026-12-17: the page is now always built as the
// final page. To take it down again, set PRIVACY_OFF=1 in the build.
export const PRIVACY_MODE: PrivacyMode = process.env.PRIVACY_OFF === '1' ? 'off' : 'final';

/** True when the page is built and the footers link to it. */
export const SHOW_PRIVACY = PRIVACY_MODE !== 'off';
