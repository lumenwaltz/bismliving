// Every word of the blog's page furniture (header, footer, Request services
// dialog, list page, article page, search box) in English, Spanish and
// Vietnamese, in ONE table. The articles themselves are Markdown files; this
// is only what the site wraps around them.
//
// Where each string comes from:
//   - header menu, language pill, "Request services" button, footer and the
//     dialog's wording and field labels: copied word for word from that
//     language's homepage (src/pages/index.astro, es/index.astro,
//     vi/index.astro). Keep in step if a homepage changes.
//   - the blog's own words in Spanish and Vietnamese: from the translators'
//     glossaries (bism-blog-drafts/i18n/GLOSSARY_ES.md and GLOSSARY_VI.md,
//     sections "Site words" and "Fixed sentences", read 2026-12-10). Strings
//     neither the homepage nor the glossary had were written following
//     docs/STYLE_GUIDE_ES.md / STYLE_GUIDE_VI.md and are listed in
//     docs/I18N_STRINGS_TO_CONFIRM.md until someone confirms them.
//   - English: exactly what the English blog pages say today. The English
//     pages must build byte for byte as before, so change an English string
//     only on purpose.

export type Lang = 'en' | 'es' | 'vi';
/** The languages articles are translated into. */
export type TrLang = Exclude<Lang, 'en'>;
export const LANGS: readonly Lang[] = ['en', 'es', 'vi'];
export const TR_LANGS: readonly TrLang[] = ['es', 'vi'];

export function isTrLang(s: unknown): s is TrLang {
  return s === 'es' || s === 'vi';
}

/** Homepage of each language. */
export const HOME: Record<Lang, string> = { en: '/', es: '/es/', vi: '/vi/' };

/** The blog list of a language: /blog/, /es/blog/, /vi/blog/. */
export function blogListPath(lang: Lang): string {
  return lang === 'en' ? '/blog/' : `/${lang}/blog/`;
}

/** One article in one language: /blog/<slug>/, /es/blog/<slug>/, /vi/blog/<slug>/. */
export function articlePath(lang: Lang, slug: string): string {
  return `${blogListPath(lang)}${slug}/`;
}

/** Language name in the language pill (always in its own language). */
export const LANG_NAME: Record<Lang, string> = { en: 'English', es: 'Español', vi: 'Tiếng Việt' };

export interface Words {
  htmlLang: string;
  ogLocale: string;
  /** schema.org inLanguage */
  inLanguage: string;
  /** Intl.DateTimeFormat locale */
  dateLocale: string;
  /** Optional order of Intl's day/month/year parts, when the glossary asks for
   *  a different shape than Intl's own (Vietnamese "10 tháng 12 năm 2026"). */
  dateTemplate?: string;

  // ---- header (from the homepage) ----
  navAria: string;
  navServices: string;
  navApproach: string;
  navAreas: string;
  navCareers: string;
  navFaq: string;
  navBlog: string;
  langAria: string;
  requestServices: string;

  // ---- footer (from the homepage) ----
  footerVendor: string;
  footerPhone: string;
  footerPrivacy: string;

  // ---- Request services dialog (wording and labels from the homepage) ----
  dialogClose: string;
  dialogEyebrow: string;
  dialogTitle: string;
  dialogSub: string;
  dialogName: string;
  dialogEmail: string;
  dialogPhone: string;
  dialogPlaceholder: string;
  dialogMessageAria: string;
  dialogSend: string;
  // shown by the dialog's script (the es/vi homepages still show these in English)
  dialogSending: string;
  dialogThanksTitle: string;
  dialogThanksText: string;
  dialogError: string;
  /** The contact function's English error messages, shown translated. */
  dialogServerErrors: Record<string, string>;

  // ---- blog list ----
  listTitle: string;
  listDescription: string;
  listEyebrow: string;
  listH1: string;
  listLead: string;
  blogName: string;
  listDraftStrip: string;
  draftTag: string;
  notPublished: string;
  /** "About a {n}-minute read" */
  readTime: string;

  // ---- search box ----
  searchLabel: string;
  searchPlaceholder: string;
  searchClear: string;
  /** "{shown} of {total} articles match" */
  searchCount: string;
  searchNone: string;
  /** No-results box: before the quoted search, between, link text, after. */
  searchNoneBefore: string;
  searchNoneAfter: string;
  /** Quotation marks around the search shown in the no-results box. */
  searchQuoteOpen: string;
  searchQuoteClose: string;
  searchNoneTry: string;
  searchNoneLink: string;
  searchNoneAsk: string;

  // ---- article ----
  articleDraftStrip: string;
  byline: string;
  published: string;
  updated: string;
  notice: string;
  ctaTitle: string;
  ctaText: string;
  ctaCall: string;
  related: string;
  // breadcrumb, sources, reviewer (2026-12-24)
  crumbAria: string;
  crumbHome: string;
  reviewedBy: string;
  sourcesTitle: string;
  /** Said under the heading in a translation, whose sources are the English article's. */
  sourcesNote: string;
  /** "read on {date}" */
  sourceRead: string;
  /** Mark on a source in another language than English. */
  sourceLang: Record<TrLang, string>;
  /** The picture shown when a page is shared, public/share/ (tools/share-images/). */
  shareAlt: string;
  tableHint: string;
  tableAria: string;
  /** The heading of an article's FAQ section (for the FAQPage structured data). */
  faqHeading: RegExp;
  /** An article's own closing "not legal advice" line (then the page adds none). */
  noticeRe: RegExp;
  /** Words (Vietnamese: syllables) read per minute, for "About a N-minute read". */
  wordsPerMinute: number;
}

export const WORDS: Record<Lang, Words> = {
  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    inLanguage: 'en-US',
    dateLocale: 'en-US',
    navAria: 'Main',
    navServices: 'Services',
    navApproach: 'Our Approach',
    navAreas: 'Areas',
    navCareers: 'Careers',
    navFaq: 'FAQ',
    navBlog: 'Blog',
    langAria: 'Language',
    requestServices: 'Request services →',
    footerVendor: 'Vendored partner of the Frank D. Lanterman Regional Center · #PD4210',
    footerPhone: '(207) 518-1374',
    footerPrivacy: 'Privacy',
    dialogClose: 'Close',
    dialogEyebrow: 'Request services',
    dialogTitle: "Tell us a little about who you're caring for.",
    dialogSub:
      "We'll reply within one business day. Please don't share any client identifying information — we'll collect those by phone after the first conversation.",
    dialogName: 'Name',
    dialogEmail: 'Email',
    dialogPhone: 'Phone number',
    dialogPlaceholder: "What's on your mind?",
    dialogMessageAria: 'Message',
    dialogSend: 'Send',
    dialogSending: 'Sending…',
    dialogThanksTitle: 'Thanks — we received your note.',
    dialogThanksText: 'We will reply within one business day.',
    dialogError:
      'Something went wrong sending your message. Please call (207) 518-1374 or email info@bismliving.com directly.',
    dialogServerErrors: {},
    listTitle: 'Blog · Guides for families · Bism Supported Living',
    listDescription:
      'Plain-language guides for families about supported living, independent living and working with California Regional Centers, from Bism Supported Living in Glendale.',
    listEyebrow: 'Blog',
    listH1: 'Guides for families',
    listLead:
      'Plain-language guides to supported living, independent living and the Regional Center system in California.',
    blogName: 'Bism Supported Living Blog',
    listDraftStrip: 'Preview build: articles marked Draft are not checked and not published',
    draftTag: 'Draft',
    notPublished: 'Not published',
    readTime: 'About a {n}-minute read',
    searchLabel: 'Search the guides',
    searchPlaceholder: 'For example: housing or IHSS',
    searchClear: 'Clear the search',
    searchCount: '{shown} of {total} articles match',
    searchNone: 'No articles match',
    searchNoneBefore: 'No articles match ',
    searchNoneAfter: '.',
    searchQuoteOpen: '“',
    searchQuoteClose: '”',
    searchNoneTry: 'Try fewer or different words, or ',
    searchNoneLink: 'see every article',
    searchNoneAsk: '. You can also ask us: (207) 518-1374.',
    articleDraftStrip: 'Draft: not checked, not published',
    byline: 'Bism Supported Living',
    published: 'Published',
    updated: 'Updated',
    notice:
      'General information for families, not legal advice. Regional Center policies differ; check with your service coordinator.',
    ctaTitle: 'Talk with Bism',
    ctaText: "Tell us a little about who you're caring for, or give us a call.",
    ctaCall: 'Call (207) 518-1374',
    related: 'Related articles',
    crumbAria: 'Breadcrumb',
    crumbHome: 'Home',
    reviewedBy: 'Reviewed by',
    sourcesTitle: 'Sources',
    sourcesNote: '',
    sourceRead: 'read on {date}',
    sourceLang: { es: 'in Spanish', vi: 'in Vietnamese' },
    shareAlt: 'Bism Supported Living: guides for families',
    tableHint: 'Scroll sideways for more →',
    tableAria: 'Table (scrolls sideways)',
    faqHeading: /<h2[^>]*>\s*Frequently asked questions\s*<\/h2>/i,
    noticeRe: /not legal advice/i,
    wordsPerMinute: 200,
  },

  es: {
    htmlLang: 'es',
    ogLocale: 'es_US',
    inLanguage: 'es',
    dateLocale: 'es',
    navAria: 'Principal',
    navServices: 'Servicios',
    navApproach: 'Enfoque',
    navAreas: 'Áreas',
    navCareers: 'Empleo',
    navFaq: 'Preguntas',
    navBlog: 'Blog',
    langAria: 'Idioma',
    requestServices: 'Solicitar servicios →',
    footerVendor: 'Proveedor vendorizado del Centro Regional Frank D. Lanterman · #PD4210',
    footerPhone: '(207) 518-1374',
    footerPrivacy: 'Privacidad',
    dialogClose: 'Cerrar',
    dialogEyebrow: 'Solicitar servicios',
    dialogTitle: 'Cuéntenos un poco sobre la persona que cuida.',
    dialogSub:
      'Le responderemos en un día hábil. Por favor, no comparta información que identifique al cliente — la recogeremos por teléfono después de la primera conversación.',
    dialogName: 'Nombre',
    dialogEmail: 'Correo electrónico',
    dialogPhone: 'Número de teléfono',
    dialogPlaceholder: '¿Qué tiene en mente?',
    dialogMessageAria: 'Mensaje',
    dialogSend: 'Enviar',
    dialogSending: 'Enviando…',
    dialogThanksTitle: 'Gracias, recibimos su mensaje.',
    dialogThanksText: 'Le responderemos en un día hábil.',
    dialogError:
      'No pudimos enviar su mensaje. Por favor, llame al (207) 518-1374 o escriba a info@bismliving.com.',
    dialogServerErrors: {
      'Please include your name.': 'Por favor, escriba su nombre.',
      'Please include a valid email address.': 'Por favor, escriba un correo electrónico válido.',
      'Phone number is too long.': 'El número de teléfono es demasiado largo.',
      'Message is too long.': 'El mensaje es demasiado largo.',
    },
    listTitle: 'Blog · Guías para las familias · Bism Supported Living',
    listDescription:
      'Guías en lenguaje sencillo para familias sobre los Servicios de Vida con Apoyo (SLS), los Servicios de Vida Independiente (ILS) y los Centros Regionales de California, de Bism Supported Living en Glendale.',
    listEyebrow: 'Blog',
    listH1: 'Guías para las familias',
    listLead:
      'Guías en lenguaje sencillo sobre la vida con apoyo, la vida independiente y el sistema de Centros Regionales en California.',
    blogName: 'Blog de Bism Supported Living',
    listDraftStrip: 'Versión de prueba: los artículos marcados como Borrador no están revisados ni publicados',
    draftTag: 'Borrador',
    notPublished: 'Sin publicar',
    readTime: 'Unos {n} minutos de lectura',
    searchLabel: 'Buscar en las guías',
    searchPlaceholder: 'Por ejemplo: vivienda o IHSS',
    searchClear: 'Borrar la búsqueda',
    searchCount: '{shown} de {total} artículos coinciden',
    searchNone: 'Ningún artículo coincide',
    searchNoneBefore: 'Ningún artículo coincide con ',
    searchNoneAfter: '.',
    searchQuoteOpen: '«',
    searchQuoteClose: '»',
    searchNoneTry: 'Pruebe con menos palabras o con otras, o ',
    searchNoneLink: 'vea todos los artículos',
    searchNoneAsk: '. También puede preguntarnos: (207) 518-1374.',
    articleDraftStrip: 'Borrador: sin revisar, sin publicar',
    byline: 'Bism Supported Living',
    published: 'Publicado el',
    updated: 'Actualizado el',
    notice:
      'Información general para las familias, no asesoramiento legal. Las políticas de cada Centro Regional son distintas; consulte con su coordinador de servicios.',
    ctaTitle: 'Hable con Bism',
    ctaText: 'Cuéntenos un poco sobre la persona que cuida, o llámenos.',
    ctaCall: 'Llamar al (207) 518-1374',
    related: 'Artículos relacionados',
    crumbAria: 'Ruta de navegación',
    crumbHome: 'Inicio',
    reviewedBy: 'Revisado por',
    sourcesTitle: 'Fuentes',
    sourcesNote: 'Las fuentes están en inglés, salvo las que indican otro idioma.',
    sourceRead: 'consultada el {date}',
    sourceLang: { es: 'en español', vi: 'en vietnamita' },
    shareAlt: 'Bism Supported Living: guías para las familias',
    tableHint: 'Deslice hacia el lado para ver más →',
    tableAria: 'Tabla (se desplaza hacia el lado)',
    faqHeading: /<h2[^>]*>\s*Preguntas frecuentes\s*<\/h2>/i,
    noticeRe: /no (?:es |son |constituye )?(?:asesor[íi]a|asesoramiento|consejo) legal/i,
    wordsPerMinute: 200,
  },

  vi: {
    htmlLang: 'vi',
    ogLocale: 'vi_VN',
    inLanguage: 'vi',
    dateLocale: 'vi',
    dateTemplate: '{day} tháng {month} năm {year}',
    navAria: 'Menu chính',
    navServices: 'Dịch vụ',
    navApproach: 'Cách làm việc',
    navAreas: 'Khu vực',
    navCareers: 'Việc làm',
    navFaq: 'Hỏi đáp',
    navBlog: 'Blog',
    langAria: 'Ngôn ngữ',
    requestServices: 'Yêu cầu dịch vụ →',
    footerVendor: 'Nhà cung cấp dịch vụ của Trung tâm Khu vực Frank D. Lanterman · #PD4210',
    footerPhone: '(207) 518-1374',
    footerPrivacy: 'Quyền riêng tư',
    dialogClose: 'Đóng',
    dialogEyebrow: 'Yêu cầu dịch vụ',
    dialogTitle: 'Hãy kể cho chúng tôi đôi chút về người quý vị đang chăm sóc.',
    dialogSub:
      'Chúng tôi sẽ trả lời trong vòng một ngày làm việc. Xin đừng gửi thông tin nhận dạng của khách hàng — chúng tôi sẽ hỏi qua điện thoại sau lần trao đổi đầu tiên.',
    dialogName: 'Họ và tên',
    dialogEmail: 'Email',
    dialogPhone: 'Số điện thoại',
    dialogPlaceholder: 'Quý vị đang nghĩ gì?',
    dialogMessageAria: 'Lời nhắn',
    dialogSend: 'Gửi',
    dialogSending: 'Đang gửi…',
    dialogThanksTitle: 'Cảm ơn quý vị, chúng tôi đã nhận được lời nhắn.',
    dialogThanksText: 'Chúng tôi sẽ trả lời trong vòng một ngày làm việc.',
    dialogError:
      'Chưa gửi được lời nhắn của quý vị. Xin gọi (207) 518-1374 hoặc email info@bismliving.com.',
    dialogServerErrors: {
      'Please include your name.': 'Xin ghi họ và tên của quý vị.',
      'Please include a valid email address.': 'Xin ghi một địa chỉ email hợp lệ.',
      'Phone number is too long.': 'Số điện thoại quá dài.',
      'Message is too long.': 'Lời nhắn quá dài.',
    },
    listTitle: 'Blog · Hướng dẫn dành cho gia đình · Bism Supported Living',
    listDescription:
      'Những bài hướng dẫn dễ hiểu cho gia đình về Dịch Vụ Sống Có Hỗ Trợ, Dịch Vụ Sinh Hoạt Độc Lập và các Trung tâm khu vực ở California, từ Bism Supported Living tại Glendale.',
    listEyebrow: 'Blog',
    listH1: 'Hướng dẫn dành cho gia đình',
    listLead:
      'Hướng dẫn dễ hiểu về sống có hỗ trợ, sinh hoạt độc lập và hệ thống Trung tâm khu vực ở California.',
    blogName: 'Blog của Bism Supported Living',
    listDraftStrip: 'Bản xem trước: các bài ghi Bản nháp chưa được kiểm tra và chưa đăng',
    draftTag: 'Bản nháp',
    notPublished: 'Chưa đăng',
    readTime: 'Đọc khoảng {n} phút',
    searchLabel: 'Tìm trong các bài hướng dẫn',
    searchPlaceholder: 'Ví dụ: nhà ở hoặc IHSS',
    searchClear: 'Xóa nội dung tìm kiếm',
    searchCount: '{shown} trên {total} bài viết phù hợp',
    searchNone: 'Không có bài viết nào phù hợp',
    searchNoneBefore: 'Không có bài viết nào phù hợp với ',
    searchNoneAfter: '.',
    searchQuoteOpen: '«',
    searchQuoteClose: '»',
    searchNoneTry: 'Hãy thử ít từ hơn hoặc từ khác, hoặc ',
    searchNoneLink: 'xem tất cả bài viết',
    searchNoneAsk: '. Quý vị cũng có thể hỏi chúng tôi: (207) 518-1374.',
    articleDraftStrip: 'Bản nháp: chưa được kiểm tra, chưa đăng',
    byline: 'Bism Supported Living',
    published: 'Đăng ngày',
    updated: 'Cập nhật ngày',
    notice:
      'Thông tin tổng quát dành cho gia đình, không phải lời khuyên pháp lý. Mỗi Trung tâm khu vực có quy định khác nhau; xin hỏi lại điều phối viên dịch vụ của quý vị.',
    ctaTitle: 'Trò chuyện với Bism',
    ctaText: 'Hãy kể cho chúng tôi đôi chút về người quý vị đang chăm sóc, hoặc gọi cho chúng tôi.',
    ctaCall: 'Gọi (207) 518-1374',
    related: 'Bài viết liên quan',
    crumbAria: 'Đường dẫn trang',
    crumbHome: 'Trang chủ',
    reviewedBy: 'Người xem lại bài:',
    sourcesTitle: 'Nguồn tham khảo',
    sourcesNote: 'Các nguồn này bằng tiếng Anh, trừ những nguồn có ghi ngôn ngữ khác.',
    sourceRead: 'đọc ngày {date}',
    sourceLang: { es: 'tiếng Tây Ban Nha', vi: 'tiếng Việt' },
    shareAlt: 'Bism Supported Living: hướng dẫn dành cho gia đình',
    tableHint: 'Kéo sang ngang để xem thêm →',
    tableAria: 'Bảng (kéo sang ngang)',
    faqHeading: /<h2[^>]*>\s*(?:Câu hỏi thường gặp|Những câu hỏi thường gặp|Hỏi đáp)\s*<\/h2>/i,
    noticeRe: /không phải (?:là )?(?:lời khuyên|lời tư vấn|tư vấn) pháp lý/i,
    // Vietnamese words are written as separate syllables; 280 syllables a
    // minute keeps the estimate close to that of the English original.
    wordsPerMinute: 280,
  },
};

/** "{n}"-style placeholders filled in. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, k: string) => (k in values ? String(values[k]) : all));
}

/** A date in the language's own format (Intl), e.g. "10 de diciembre de 2026". */
export function formatDateIn(lang: Lang, d: Date): string {
  const w = WORDS[lang];
  const f = new Intl.DateTimeFormat(w.dateLocale, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  if (!w.dateTemplate) return f.format(d);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat(w.dateLocale, { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return fill(w.dateTemplate, { day: parts.day, month: parts.month, year: parts.year });
}
