# Test results

All tests ran in this workspace against local copies of the site, using Chrome 158.0.8127.107 (desktop 1350 px and an emulated phone, 390 px, touch). **Firefox and Safari could not be installed here (downloads blocked), so they are untested.** No live-site tests were possible.

## Passed
| Test | Result |
|---|---|
| Site check script: 9 pages (titles, descriptions, one h1, alt text, noopener, local links, sitemap targets, Bamboo guard) | All checks passed |
| Bamboo guard: re-creating `bamboo-saa/` makes the check fail, removing it passes | Pass |
| 3D bundle is reproducible: building twice gives identical files (also enforced by CI) | Pass |
| Analytics suite (`analytics-test.mjs`), 22 checks: no IDs = no banner and no calls; banner before consent and nothing loads; decline loads nothing and is remembered; accept loads GA4 and Clarity requests; consent withdrawal on the same page (GA disabled, cookies removed, Clarity told "denied", no new event) and after reload; returning accepted visitor needs no banner; UTM kept and other URL parameters (e.g. `email`, `phone`) stripped; duplicate-click protection (3 rapid clicks = 1 event); no name, phone, email or message text in any event | 22 of 22 pass. **Used stand-in scripts and fake IDs, not real Google or Clarity servers** |
| Accessibility scan (axe-core, WCAG 2.0/2.1/2.2 A and AA plus best practice) on home, landing, privacy and 5 case pages, desktop and mobile | 0 violations after fixes (see below) |
| Contrast in the "hour by hour" story at 6 times of day (including night) | 0 violations |
| Functional test (`func-test.mjs`), desktop and mobile: home loads with no JS errors or failed requests, no sideways scroll, all `#` anchors resolve, all internal links return 200, all new-tab links have `noopener`, enquiry form present with WhatsApp and email buttons, videos set to not preload, nav present, keyboard Tab shows a focus ring, case page loads and has a working "next" link, `/bamboo-saa/` returns 404 on the local server | 26 of 28 pass. The 2 "failures" (one per device) were my test using the wrong selector for project cards; the real behaviour is covered by the next row |
| Project overlay: clicking a project opens it (URL `#mountain-hotel`), Escape closes it | Pass, desktop and mobile |
| Video: first home video plays and advances | Pass, desktop and mobile |
| 3D scenes (`scene-test.mjs`): city canvas, hotel interior opens, studio canvas, expected bundles load, no console errors or warnings | Pass |
| Lighthouse after changes: accessibility 100 on all pages including home (was 96) | Pass |

## Not done / could not be done
- **Firefox, Safari (desktop and iPhone), Samsung Internet, Edge**, real phones and tablets.
- Live-site tests: headers, SSL, DNS, redirects, real 404 status for `/bamboo-saa/` (**check after deployment**, see DEPLOYMENT_AND_ROLLBACK.md), real caching.
- Real GA4, Clarity or Search Console data (no accounts or IDs). **Tracking is NOT confirmed active.**
- Submitting the enquiry form end to end (it opens WhatsApp or email in another app; I checked the buttons exist and the events fire, not the hand-off).
- Keyboard-only and screen-reader walkthroughs by a person; automated checks cover only part of WCAG.
- The 3D scenes on a real graphics card; `phone_click` (no phone links exist).
- Build, lint and unit tests: the project has none beyond the checks above.
