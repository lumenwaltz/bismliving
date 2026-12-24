// Blog content.
//
// Two collections:
//   blog   = released articles, kept in src/content/blog/ (empty until the
//            first release). Only these ever reach the live site.
//   drafts = the unchecked drafts in ~/Documents/bism-blog-drafts/, loaded
//            ONLY when the build is run with PREVIEW_DRAFTS=1, so Johnny and
//            Bism can read them in the real site look on their own computer.
//            Without the switch this collection is always empty and the
//            drafts folder is never read.
//
// Translations (Spanish and Vietnamese), the same two kinds per language:
//   blogEs / blogVi     = released translations in src/content/blog-es/ and
//                         src/content/blog-vi/, file name NN-<slug>.md as the
//                         English article. Same frontmatter as the English
//                         article plus `lang: es|vi`; title, description and
//                         keyword translated; slug and number the English ones.
//                         Built only when the English article with that slug is
//                         released (src/lib/blog.ts stops the build otherwise).
//   draftsEs / draftsVi = draft translations in <drafts>/i18n/es/ and
//                         <drafts>/i18n/vi/, read ONLY with PREVIEW_DRAFTS=1 and
//                         only when that folder exists.
//
// Optional fields added 2026-12-24 (tools/README.md, "What an article may
// carry"): h1, sources, reviewedBy, image, and the working notes linkFrom and
// diagram, which no page shows. An article without them builds as before.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export const PREVIEW_DRAFTS = process.env.PREVIEW_DRAFTS === '1';
export const DRAFTS_DIR = resolve(
  process.env.BLOG_DRAFTS_DIR || `${homedir()}/Documents/bism-blog-drafts`,
);

// Two-digit numbers and, from article 100 on, three-digit ones.
const ARTICLE_FILES = ['[0-9][0-9]-*.md', '[1-9][0-9][0-9]-*.md'];

const httpsAddress = z.string().refine(
  (s) => {
    try {
      return s === s.trim() && new URL(s).protocol === 'https:';
    } catch {
      return false;
    }
  },
  { message: 'must be a full address starting with https://' },
);

const articleFields = {
  number: z.number().int(),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  description: z.string().min(1),
  keyword: z.string(),
  internalLinks: z
    .array(z.object({ href: z.string(), text: z.string() }))
    .default([]),
  // Brackets that are deliberately part of the text (for example a
  // fill-in-the-blank such as "[name]"). Any other "[...]" that is not a link
  // stops a release build.
  allowedBrackets: z.array(z.string()).default([]),
  /** The headline on the page, when it differs from the search title. */
  h1: z.string().min(1).optional(),
  /** Pages the facts come from, shown at the end of the article. A translation
   *  shows its English article's list. `lang` only when a source is not in English. */
  sources: z
    .array(
      z.object({
        title: z.string().min(1),
        publisher: z.string().min(1),
        url: httpsAddress,
        read: z.coerce.date(),
        lang: z.enum(['en', 'es', 'vi']).default('en'),
      }),
    )
    .min(1)
    .optional(),
  /** A real person who read the article and agreed to be named. Never filled in by a tool. */
  reviewedBy: z.object({ name: z.string().min(1), role: z.string().min(1) }).optional(),
  /** A picture that explains something, kept in public/blog-images/. */
  image: z
    .object({
      file: z.string().regex(/^[a-z0-9-]+\.(png|jpg|webp|svg)$/),
      alt: z.string().min(1),
      caption: z.string().min(1).optional(),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .optional(),
  // Notes for whoever edits: articles that should link here, a drawing to make.
  linkFrom: z.unknown().optional(),
  diagram: z.unknown().optional(),
};

// A released article must be checked and confirmed, and must carry its
// publication date. The build fails otherwise.
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: ARTICLE_FILES }),
  schema: z.object({
    ...articleFields,
    checked: z.literal(true),
    bismConfirmed: z.literal(true),
    datePublished: z.coerce.date(),
    dateModified: z.coerce.date().optional(),
  }),
});

const drafts = defineCollection({
  loader: PREVIEW_DRAFTS
    ? glob({ base: DRAFTS_DIR, pattern: ARTICLE_FILES })
    : async () => [],
  schema: z.object({
    ...articleFields,
    checked: z.boolean(),
    bismConfirmed: z.boolean(),
    datePublished: z.coerce.date().optional(),
    dateModified: z.coerce.date().optional(),
  }),
});

// ---- translations ----
function releasedTranslations(lang: 'es' | 'vi') {
  return defineCollection({
    loader: glob({ base: `./src/content/blog-${lang}`, pattern: ARTICLE_FILES }),
    schema: z.object({
      ...articleFields,
      lang: z.literal(lang),
      checked: z.literal(true),
      bismConfirmed: z.literal(true),
      datePublished: z.coerce.date(),
      dateModified: z.coerce.date().optional(),
    }),
  });
}

function draftTranslations(lang: 'es' | 'vi') {
  const dir = join(DRAFTS_DIR, 'i18n', lang);
  return defineCollection({
    loader: PREVIEW_DRAFTS && existsSync(dir) ? glob({ base: dir, pattern: ARTICLE_FILES }) : async () => [],
    schema: z.object({
      ...articleFields,
      lang: z.literal(lang),
      checked: z.boolean(),
      bismConfirmed: z.boolean(),
      datePublished: z.coerce.date().optional(),
      dateModified: z.coerce.date().optional(),
    }),
  });
}

export const collections = {
  blog,
  drafts,
  blogEs: releasedTranslations('es'),
  blogVi: releasedTranslations('vi'),
  draftsEs: draftTranslations('es'),
  draftsVi: draftTranslations('vi'),
};
