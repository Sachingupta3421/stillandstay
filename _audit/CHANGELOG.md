# Changelog (branch `audit/production-readiness`)

## Removed
- `bamboo-saa/` (the Bamboo Saa proposal), merged from branch `remove-bamboo-saa`. A CI guard blocks its return.

## Added
- `analytics.js`: consent-gated GA4 + Clarity loader with privacy-safe events. Inactive until IDs are set. v2: consent withdrawal stops tracking immediately (also on the current page), clears analytics cookies, no duplicate events, only UTM parameters are passed to Google, referrer is origin-only, whitelisted event parameters.
- `privacy.html` (needs legal review), `404.html` (noindex).
- `fonts/`: self-hosted Bodoni Moda (normal + italic, optical size) and Jost, with licences.
- `_src/` (readable Three.js and scene sources) and `_build/build-js.sh` (esbuild 0.25.0) producing `city3d.js`, `studio3d.js` and `chunks/`.
- `.github/workflows/checks.yml`: secret scan, site check (including the Bamboo guard), and a check that the 3D bundle matches its sources. Actions pinned to commits, `permissions: contents: read`.
- `.github/scripts/check_site.py`, `.github/dependabot.yml`.
- `_audit/`: these reports (underscore folders are not published).

## Changed
- All pages: `referrer` meta tag, `analytics.js` tag, footer "Privacy" link, Google Fonts links replaced by self-hosted fonts (two preloaded).
- `index.html`: logo aria-label, "more" links labelled per project, enquiry form marked for Clarity masking, 3D preloads replaced by one shared chunk, new bundle file names and version numbers (`city3d.js?v=13`, `studio3d.js?v=7`).
- "Hour by hour" story (home and 5 case pages): only the heading fades when inactive; text stays readable (contrast fix).
- Case pages: navigation landmarks on top bar and next-project block.
- `landing.html`: Open Graph and Twitter tags.
- `sitemap.xml`: added `/privacy.html`.
- `_build/case-pages.mjs`: same changes as the case pages. Not run (see A6).

## Not changed (on purpose)
Design, copy, typography, animations, 3D scenes, photography, videos, the enquiry form behaviour, DNS, hosting, `main`.
