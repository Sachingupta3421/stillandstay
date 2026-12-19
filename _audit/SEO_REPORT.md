# SEO and accessibility report

| Item | Finding | Status |
|---|---|---|
| robots.txt | Allows all, points to sitemap | OK, verified in source |
| sitemap.xml | 7 URLs (home, 5 case pages, privacy), all map to real files, no Bamboo URL. `landing.html` is deliberately not listed | Verified |
| Canonical URLs | Present and correct on home, landing, privacy and all 5 case pages (absolute, trailing-slash style matches the sitemap). 404 page is noindex | OK |
| Titles / meta descriptions | Present on all indexable pages | OK |
| Open Graph / Twitter | Present on home, case pages and landing | OK |
| Structured data | `ProfessionalService` JSON-LD on home; `BreadcrumbList` + `CreativeWork` on each case page. All 6 blocks parse as valid JSON with the right `@type` | Syntax verified. Google's Rich Results Test on the live URL **needs live check** |
| Heading hierarchy | One `<h1>` on every indexable page | OK |
| Images | All static images have alt text | OK |
| Broken links | Every local link, image and sitemap URL checked by script (CI repeats it) and 200 in the browser | Verified |
| Case pages vs generator | Generator and pages disagree on CSS (A6). Both carry the same SEO/privacy/accessibility fixes | Owner decision |
| Contrast | Fixed on the hour-by-hour story (A8). axe: 0 contrast violations at 6 times of day | Verified |
| Accessibility scan | axe-core WCAG 2.0/2.1/2.2 A+AA and best practice: 0 violations on all 9 pages, desktop and mobile. Lighthouse accessibility 100 everywhere | Verified (automated only) |
| "more" link text | Visible text kept; screen-reader name is "More about <project>". Lighthouse `link-text` may still mention it | Accepted, copy unchanged |
| `landing.html` | Indexable, self-canonical, not in sitemap, not linked from home | Your decision (A12) |
| Removed page | `/bamboo-saa/` should return 404 after deployment | **Check after deploy** |
| Live status codes, www/non-www, http/https redirects | Cannot be tested from my workspace | **Needs live check** |
| Google indexing, Search Console | Needs your account. After verifying, submit `https://stillandstay.in/sitemap.xml` and request removal of the old Bamboo URL if it was ever indexed (it was noindex) | **Needs account access** |
