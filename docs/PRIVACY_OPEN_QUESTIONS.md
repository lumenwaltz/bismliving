# Privacy page: questions only Bism (or its attorney) can answer

The draft page (`/privacy/`, `src/pages/privacy/[...index].astro`) says only what
the website's code does, checked 2026-12-10. The items below were left OUT of the
page on purpose. Each needs an answer from Bism before it can be added. The page
reads complete without them.

1. **How long are Request services emails kept in the Gmail inbox, and is there a
   rule for deleting them?** (The page says what the form collects and where it
   goes, but promises no period.)
2. **Who at Bism handles a request to see or delete information, and is there a
   time by which Bism answers?** (The page gives the email, phone and address,
   but names no person and promises no response time.)
3. **Does Bism share the form emails with anyone outside Bism, or ever sell or
   rent contact details?** The website code does neither, but what happens in
   the inbox is Bism's practice, so the page does not say "we never sell".
4. **Does any privacy law require a specific notice on this page** (for example
   California's consumer privacy rules, or anything tied to Bism's work as a
   Regional Center vendor)? The page names no law and claims compliance with
   none. Question for Bism's attorney.
5. **Children:** the site is written for families and adults. Should the page
   say anything about information about children or minors? Attorney question.
6. **Client records:** the page covers the website only and says nothing about
   records Bism keeps as part of its services. Should it point to a separate
   notice (for example a notice of privacy practices for clients), and does one
   exist?
7. **Google account type:** is info@bismliving.com read in a Google Workspace
   account or a personal Gmail account, and does Bism have any agreement with
   Google about it? The page only says "kept in Gmail, Google's email service".
8. **careers@bismliving.com:** where do job emails go, and how long are they
   kept? The page says only that the email links open the visitor's own email
   program.
9. **Cloudflare security settings:** if Bism ever turns on Cloudflare features
   such as "Bot Fight Mode" or visitor challenges, Cloudflare may set a security
   cookie; the page would then need to change. Today (checked 2026-12-10, live
   site and local preview) no cookie is set. Please do not turn these on without
   telling whoever maintains the page.
10. **Fonts:** the site's typefaces load from Google Fonts, so Google receives
    each visitor's internet address. The page says so. Bism could instead have
    the fonts stored on its own site, and the Google sentence would be removed.
    Want that?
11. **Search counting period:** the counting keeps each daily entry for 400 days
    (built into `functions/api/search-log.js`, and the page says so). Is 400 days
    right? If changed, change the code and the page together.
12. **Who approves the page,** and from which date should "Last updated" read?
    (It now reads December 10, 2026.)
