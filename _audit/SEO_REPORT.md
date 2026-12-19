# SEO report

| Item | Finding | Status |
|---|---|---|
| robots.txt | Allows all, points to sitemap | OK, verified in source |
| sitemap.xml | 6 URLs, all map to real files. Added `/privacy.html` | Verified |
| Canonical URLs | Present on home, landing and all 5 case pages | OK |
| Titles / meta descriptions | Present on all indexable pages | OK |
| Open Graph / Twitter | Present on home and case pages. **Added to `landing.html`**. Missing on the private `bamboo-saa` page (noindex, so fine) | Fixed |
| Structured data | JSON-LD `ProfessionalService` on home, JSON-LD on case pages | Present. Validate with Google's Rich Results Test (**needs live check**) |
| Heading hierarchy | Exactly one `<h1>` on every indexable page. `bamboo-saa` has 12 but is noindex | OK |
| Image alt text | All static images have alt text. 0 of 15 missing | OK |
| Broken links | Script checked every local link, image and sitemap URL: none broken | Verified |
| 404 page | Added | See A4 |
| Indexing | `bamboo-saa` is `noindex,nofollow` (intentional). `landing.html` is indexable and not in the sitemap | Your decision (A12) |
| Live HTTP status codes, redirects (www vs non-www, http vs https) | Cannot be tested from my workspace | **Needs live check** |
| Google indexing status | Needs Search Console | **Needs account access** |
| "more" link text | Generic visible text on project cards (Lighthouse SEO flag) | Screen-reader label added; visible text unchanged |
