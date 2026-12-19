# Test results

## Passed (run in this workspace)
| Test | Result |
|---|---|
| Site check script (`check_site.py`): 9 pages, titles, descriptions, one h1, alt text, noopener, local links, sitemap targets | All checks passed |
| Sitemap is valid XML | Pass |
| Generator syntax (`node --check`) | Pass |
| Analytics, no IDs set | No banner, no network calls to Google/Clarity |
| Analytics, ID set, "No thanks" | Choice stored; nothing loaded |
| Analytics, ID set, "Accept" | Tag loads; `whatsapp_click`, `email_click` fire |
| Home page, accepted: form submit, service scroll, project open | `enquiry_started`, `service_view`, `case_study_open` fired; fake name/property/message text not present in any event |
| Lighthouse (landing, case page, privacy, 404) | 92–100 performance, 100 accessibility, 100 best practices, 100 SEO (404 shows 54 SEO only because my local test server returns "200", GitHub returns 404) |

## Not done / could not be done
- Live-site tests: headers, SSL, DNS, redirects, real 404 status, real caching.
- GA4 DebugView, Search Console, Clarity: no account access.
- Real-device and cross-browser tests (Safari/Firefox), tablet layouts, full WCAG 2.2 AA manual review (keyboard-only and screen-reader walkthroughs). Automated checks only cover part of WCAG.
- `film_play` event in a browser; phone-click event (no phone links exist).
- Build, lint, type checks and unit tests: the project has none (no build step).
- The 3D scenes on a real graphics card.
