// The structured data (schema.org) of one article page, the same for the
// three languages: the article itself, where it sits (breadcrumb), and its
// questions. Google stopped showing FAQ results in 2026; the FAQPage block
// stays because it is built from the visible questions and costs nothing.
import { isoDate, lastChanged, SITE, type Post } from './blog';
import { articlePath, blogListPath, HOME, WORDS, type Lang } from './i18n';
import { AUTHOR, ORGANIZATION } from './org';

/** The share picture of a language (made by tools/share-images/make.sh). */
export function shareImage(lang: Lang) {
  return { url: `${SITE}/share/bism-${lang}.png`, width: 1200, height: 630, alt: WORDS[lang].shareAlt };
}

export function articleJsonLd(post: Post, lang: Lang): object[] {
  const w = WORDS[lang];
  const url = `${SITE}${articlePath(lang, post.slug)}`;
  const published = post.datePublished;
  const modified = lastChanged(post);
  const share = shareImage(lang);

  const pictures: object[] = [{ '@type': 'ImageObject', url: share.url, width: share.width, height: share.height }];
  if (post.image) {
    const { file, width, height, caption } = post.image;
    pictures.unshift({ '@type': 'ImageObject', url: `${SITE}/blog-images/${file}`, width, height, caption });
  }

  const article: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.headline,
    description: post.description,
    inLanguage: w.inLanguage,
    url,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
      reviewedBy: post.reviewedBy && {
        '@type': 'Person',
        name: post.reviewedBy.name,
        jobTitle: post.reviewedBy.role,
      },
    },
    image: pictures,
    author: AUTHOR,
    publisher: ORGANIZATION,
  };
  if (lang !== 'en') {
    article.translationOfWork = { '@type': 'BlogPosting', '@id': `${SITE}${articlePath('en', post.slug)}` };
  }
  if (published) article.datePublished = isoDate(published);
  if (modified) article.dateModified = isoDate(modified);
  if (post.sources.length) {
    article.citation = post.sources.map((s) => ({
      '@type': 'CreativeWork',
      name: s.title,
      url: s.url,
      inLanguage: s.lang,
      publisher: { '@type': 'Organization', name: s.publisher },
    }));
  }

  const crumbs = [
    [w.crumbHome, `${SITE}${HOME[lang]}`],
    [w.listEyebrow, `${SITE}${blogListPath(lang)}`],
    [post.headline, url],
  ];
  const out: object[] = [
    article,
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
    },
  ];
  if (post.faqs.length) {
    out.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      ...(lang === 'en' ? {} : { inLanguage: w.inLanguage }),
      mainEntity: post.faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    });
  }
  return out;
}
