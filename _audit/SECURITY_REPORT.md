# Security report

## Scope and method
Static review of all source files and git history; non-destructive browser tests on a local copy. Standards used as a checklist: OWASP Top 10 and ASVS (only the parts that apply to a static site).

## Attack surface
The site has **no backend, database, login, API or user-input storage**. The enquiry form never leaves the visitor's browser: it builds a WhatsApp or email link. So these checks are **not applicable**: SQL injection, CSRF, broken authentication/authorisation, insecure API endpoints, database permissions, CORS, server-side form abuse. There is also nothing for a spam bot to submit to.

## Results
| Check | Result | Status |
|---|---|---|
| Exposed keys/credentials in files | None found (pattern scan of working tree) | Verified |
| Secrets in git history | None found in all 35 commits (pattern scan) | Verified, pattern-based |
| GitHub secret scanning + push protection | Enabled on the repo (via GitHub API) | Verified |
| Cross-site scripting | Pages build HTML from internal constants (project list), not from visitor input. Form text is only URL-encoded into `wa.me` / `mailto:` links. No `eval`, no URL-parameter rendering found | Verified by code reading |
| Vulnerable dependencies | No `package.json`. Vendored libraries: Three.js r187, Motion 10.18.0 (via jsDelivr), `hairline.js` | Version noted. Check Three.js/Motion against their latest releases when convenient |
| Third-party scripts | Only Google Fonts today. GA4/Clarity were added as **opt-in after consent** | Verified |
| `target=_blank` safety | `rel="noopener"` now on all new-tab links | Fixed and verified |
| Security headers (CSP, X-Frame-Options, HSTS, Permissions-Policy) | GitHub Pages does not let a site set response headers. Only the referrer policy could be set (via meta tag) | **Needs live check** for what GitHub sends |
| HTTPS, SSL, DNS | Cannot be tested from my workspace | **Needs live check.** In GitHub: Settings, Pages, confirm "Enforce HTTPS" is ticked |
| Sensitive data in browser bundles | Only public contact details (WhatsApp number, email) which are meant to be public | Verified |

## Recommendations (none need paid services)
1. Put the domain behind **free Cloudflare** to add security headers and caching. This needs a DNS change by you.
2. Turn on GitHub **Dependabot alerts** and **private vulnerability reporting** (repo Settings, Code security). I couldn't change these settings from my access.
3. Switch on GitHub's "Keep my email addresses private" and "Block command line pushes that expose my email".
4. Optional: self-host Google Fonts to remove a third-party request.
5. No credentials were found, so no rotation is needed.
