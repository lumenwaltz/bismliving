# Blog page words to confirm (Spanish, Vietnamese)

All blog page furniture lives in one table: `src/lib/i18n.ts`. Most of it is
settled:

- header menu, language pill, Request services button, footer, and the
  dialog's wording and field labels: copied word for word from that
  language's homepage;
- the blog's own words: taken from the translators' glossaries
  (`bism-blog-drafts/i18n/GLOSSARY_ES.md` and `GLOSSARY_VI.md`, sections
  "Site words" and "Fixed sentences", as they stood on 2026-12-10).

The strings below were in neither place. They were written following
`docs/STYLE_GUIDE_ES.md` and `docs/STYLE_GUIDE_VI.md`. Please confirm or
replace each one (then change it in `src/lib/i18n.ts` and delete the line
here).

## Spanish (es)

| Where | English | Spanish now |
| --- | --- | --- |
| Header menu, screen-reader name | Main | Principal |
| Dialog button while sending | Sending… | Enviando… |
| Dialog, after sending (title) | Thanks — we received your note. | Gracias, recibimos su mensaje. |
| Dialog, after sending (text) | We will reply within one business day. | Le responderemos en un día hábil. (first sentence of the homepage dialog) |
| Dialog, sending failed | Something went wrong sending your message. Please call (207) 518-1374 or email info@bismliving.com directly. | No pudimos enviar su mensaje. Por favor, llame al (207) 518-1374 o escriba a info@bismliving.com. |
| Dialog, server says "Please include your name." | | Por favor, escriba su nombre. |
| Dialog, server says "Please include a valid email address." | | Por favor, escriba un correo electrónico válido. |
| Dialog, server says "Phone number is too long." | | El número de teléfono es demasiado largo. |
| Dialog, server says "Message is too long." | | El mensaje es demasiado largo. |
| Blog list, description for search engines | Plain-language guides for families about supported living, independent living and working with California Regional Centers, from Bism Supported Living in Glendale. | Guías en lenguaje sencillo para familias sobre los Servicios de Vida con Apoyo (SLS), los Servicios de Vida Independiente (ILS) y los Centros Regionales de California, de Bism Supported Living en Glendale. |
| Blog name in structured data | Bism Supported Living Blog | Blog de Bism Supported Living |
| Wide table, screen-reader name | Table (scrolls sideways) | Tabla (se desplaza hacia el lado) |
| Breadcrumb, screen-reader name | Breadcrumb | Ruta de navegación |
| Breadcrumb, first link | Home | Inicio |
| Article, reviewer (shown only when an article names one) | Reviewed by | Revisado por |
| Article, sources heading | Sources | Fuentes |
| Article, line under it | (translations only) The sources are in English, except those marked with another language. | Las fuentes están en inglés, salvo las que indican otro idioma. |
| Article, date a source was read | read on December 24, 2026 | consultada el 24 de diciembre de 2026 |
| Article, mark on a source | in Spanish / in Vietnamese | en español / en vietnamita |
| Share picture, description | Bism Supported Living: guides for families | Bism Supported Living: guías para las familias |

## Vietnamese (vi)

| Where | English | Vietnamese now |
| --- | --- | --- |
| Header menu, screen-reader name | Main | Menu chính |
| Dialog button while sending | Sending… | Đang gửi… |
| Dialog, after sending (title) | Thanks — we received your note. | Cảm ơn quý vị, chúng tôi đã nhận được lời nhắn. |
| Dialog, after sending (text) | We will reply within one business day. | Chúng tôi sẽ trả lời trong vòng một ngày làm việc. (first sentence of the homepage dialog) |
| Dialog, sending failed | Something went wrong sending your message. Please call (207) 518-1374 or email info@bismliving.com directly. | Chưa gửi được lời nhắn của quý vị. Xin gọi (207) 518-1374 hoặc email info@bismliving.com. |
| Dialog, server says "Please include your name." | | Xin ghi họ và tên của quý vị. |
| Dialog, server says "Please include a valid email address." | | Xin ghi một địa chỉ email hợp lệ. |
| Dialog, server says "Phone number is too long." | | Số điện thoại quá dài. |
| Dialog, server says "Message is too long." | | Lời nhắn quá dài. |
| Blog list, description for search engines | (as above) | Những bài hướng dẫn dễ hiểu cho gia đình về Dịch Vụ Sống Có Hỗ Trợ, Dịch Vụ Sinh Hoạt Độc Lập và các Trung tâm khu vực ở California, từ Bism Supported Living tại Glendale. |
| Blog name in structured data | Bism Supported Living Blog | Blog của Bism Supported Living |
| Blog list, preview strip (preview builds only) | Preview build: articles marked Draft are not checked and not published | Bản xem trước: các bài ghi Bản nháp chưa được kiểm tra và chưa đăng |
| Search status when nothing matches | No articles match | Không có bài viết nào phù hợp (the glossary's no-results sentence without "với «…»") |
| Article footer note (shown when an article does not end with its own disclaimer) | General information for families, not legal advice. Regional Center policies differ; check with your service coordinator. | Thông tin tổng quát dành cho gia đình, không phải lời khuyên pháp lý. Mỗi Trung tâm khu vực có quy định khác nhau; xin hỏi lại điều phối viên dịch vụ của quý vị. (words from the glossary's closing disclaimer, 3.1) |
| Wide table, screen-reader name | Table (scrolls sideways) | Bảng (kéo sang ngang) |
| Breadcrumb, screen-reader name | Breadcrumb | Đường dẫn trang |
| Breadcrumb, first link | Home | Trang chủ |
| Article, reviewer (shown only when an article names one) | Reviewed by | Người xem lại bài: |
| Article, sources heading | Sources | Nguồn tham khảo |
| Article, line under it | (translations only) The sources are in English, except those marked with another language. | Các nguồn này bằng tiếng Anh, trừ những nguồn có ghi ngôn ngữ khác. |
| Article, date a source was read | read on December 24, 2026 | đọc ngày 24 tháng 12 năm 2026 |
| Article, mark on a source | in Spanish / in Vietnamese | tiếng Tây Ban Nha / tiếng Việt |
| Share picture, description | Bism Supported Living: guides for families | Bism Supported Living: hướng dẫn dành cho gia đình |

## Notes for whoever reconciles this

- **Vietnamese dates** follow the glossary's example, "Đăng ngày 10 tháng 12
  năm 2026" (day, month and year from Intl, put in that order). Intl's own
  Vietnamese format would be "10 tháng 12, 2026".
- **Reading time in Vietnamese** counts syllables at 280 a minute so the
  estimate stays close to the English one; Spanish counts words at 200, as
  English does.
- **Homepage wording kept as is, even where the glossary differs:** the
  Vietnamese footer line says "Trung tâm Khu vực" (capital K); the glossary
  and style guide write "Trung tâm khu vực".
- **Glossary words not used**, because the design does not call for them: the
  404 page strings (the 404 page stays English) and "This article is also
  available in …" (the language pill does that job).
- **Found while doing this, not changed:** the Spanish and Vietnamese
  HOMEPAGES show "Sending…", "Thanks — we received your note." and the error
  message in English (their dialog script was copied from the English page).
  The blog pages now show them translated; the homepages could take the same
  strings.
