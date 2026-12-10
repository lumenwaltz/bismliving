# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## Blog (added 2026-12-10, draft branch)

- Released articles live in `src/content/blog/NN-<slug>.md`. A released
  article must have `checked: true`, `bismConfirmed: true`, a
  `datePublished`, and no leftover `[...]` note, or the build stops.
- `/blog/`, the article pages and every "Blog" link (top menu, phone pill,
  footer, in all three languages) appear only when at least one article is in
  the build. With no articles the three homepages build exactly as before.
- `PREVIEW_DRAFTS=1 npm run build && npm run preview` also loads the unchecked
  drafts from `~/Documents/bism-blog-drafts/` (or `BLOG_DRAFTS_DIR`), each
  with a visible "Draft: not checked, not published" strip and `noindex`.
  Never deploy a preview build.
- `src/pages/404.astro` gives Cloudflare Pages a real not-found page;
  `public/robots.txt` and `src/pages/sitemap.xml.ts` (homepages, `/blog/` and
  released articles only).
- The blog's header, footer and Request services dialog are copies of the
  homepage's (`src/styles/site-chrome.css`, `src/components/RequestDialog.astro`).
  Change both places together.
- `tools/blog-release.sh` is the Thursday job that publishes articles marked
  ready (not switched on); `tools/README.md` explains it.
