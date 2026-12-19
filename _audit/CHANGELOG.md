# Changelog (branch `audit/production-readiness`)

Added
- `analytics.js`: consent-gated GA4 + Clarity loader and privacy-safe event tracking. Inactive until IDs are set.
- `privacy.html`: privacy page, with a "change my cookie choice" control. Needs legal review.
- `404.html`: friendly not-found page (noindex).
- `.github/workflows/checks.yml`: on every push/PR, a secret scan (gitleaks) and a site check.
- `.github/scripts/check_site.py`: checks titles, descriptions, one `<h1>`, image alt text, `rel="noopener"`, local links and sitemap targets.
- `.github/dependabot.yml`: weekly update checks for the GitHub Actions used.
- `_audit/`: these reports (underscore folders are not published by GitHub Pages).

Changed
- All pages: `referrer` policy meta tag, `analytics.js` script tag, "Privacy" link in the footer (not on the private `bamboo-saa` page).
- `index.html`: accessible name of the logo link now matches the visible text; project "more" links now say which project in their screen-reader label.
- `landing.html`: Open Graph and Twitter share tags.
- `bamboo-saa/index.html`: `rel="noopener"` on new-tab links.
- `sitemap.xml`: added `/privacy.html`.
- `_build/case-pages.mjs`: same changes as the case pages, plus the privacy URL, so a future rebuild keeps them. (Do not rebuild yet: see A6.)

Not changed (on purpose)
- Design, copy, typography, animations, 3D scenes, images, videos, the enquiry form behaviour.
