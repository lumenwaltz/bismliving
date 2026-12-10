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
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

export const PREVIEW_DRAFTS = process.env.PREVIEW_DRAFTS === '1';
export const DRAFTS_DIR = resolve(
  process.env.BLOG_DRAFTS_DIR || `${homedir()}/Documents/bism-blog-drafts`,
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
};

// A released article must be checked and confirmed, and must carry its
// publication date. The build fails otherwise.
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '[0-9][0-9]-*.md' }),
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
    ? glob({ base: DRAFTS_DIR, pattern: '[0-9][0-9]-*.md' })
    : async () => [],
  schema: z.object({
    ...articleFields,
    checked: z.boolean(),
    bismConfirmed: z.boolean(),
    datePublished: z.coerce.date().optional(),
    dateModified: z.coerce.date().optional(),
  }),
});

export const collections = { blog, drafts };
