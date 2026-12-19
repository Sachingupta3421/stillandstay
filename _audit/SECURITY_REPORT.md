# Security report

## Scope and method
Static review of all source files and git history, non-destructive browser tests on a local copy, GitHub repository settings read through the GitHub API where my access allowed. Checklist: OWASP Top 10 and ASVS (only the parts that apply to a static site). **Defensive review only; nothing was tested against the live site.**

## Attack surface
No backend, database, login, API or stored user input. The enquiry form never leaves the visitor's browser: it builds a WhatsApp or email link. So **not applicable**: SQL injection, CSRF, broken authentication/authorisation, insecure API endpoints, database permissions, CORS, server-side form abuse.

## Results
| Check | Result | Status |
|---|---|---|
| Exposed keys/credentials in files | None (pattern scan of working tree) | Verified |
| Secrets in git history | None in all commits (pattern scan). CI now runs gitleaks on every push/PR | Verified, pattern-based, not a forensic review |
| GitHub secret scanning + push protection | Enabled | Verified via API |
| Cross-site scripting | Pages build HTML from internal constants, not from visitor input. Form text is only URL-encoded into `wa.me` / `mailto:`. No `eval`, no URL-parameter rendering. Analytics only reads `utm_*` values, truncates them, and never writes them into the page | Verified by code reading |
| Third-party code at load time | **None by default.** Fonts are now first-party (no Google request). Motion is a vendored file (`motion.min.js`). Google Analytics and Clarity load only after you set IDs **and** the visitor accepts | Verified in browser (network log) |
| Third-party libraries | Three.js r187 (latest on npm today: 0.187.0). Motion One 10.18.0 (`@motionone/dom` latest in that line; the project has moved to the `motion` package, v15, so no more fixes will come to this line. No known vulnerability found, low priority; upgrading needs animation re-testing) | Version-checked |
| External links | Only `wa.me` (WhatsApp), Instagram, and (after consent) Google/Clarity. All `target=_blank` links have `rel="noopener"` | Verified by script (CI) |
| Privacy settings | Referrer policy set on every page; analytics off until consent; withdrawal works instantly; no PII sent; Google signals/ad personalisation off; Clarity form fields masked | Verified (fake IDs) |
| GitHub Actions | Workflow has `permissions: contents: read` only; no secrets used beyond the automatic token for gitleaks; third-party actions pinned to full commit SHAs; `persist-credentials: false`; runs on pull_request and push to main only (no `pull_request_target`) | Verified in file. First real run happens when the branch is pushed/PR opened |
| Build integrity | CI rebuilds the 3D bundle with a pinned esbuild version and fails if published files differ. Local rebuild is byte-identical | Verified locally |
| Removed content | `bamboo-saa/` deleted. It remains in git history (anyone with repo access can see it). If the proposal was sensitive, a history rewrite would be needed: say so and I will explain the trade-offs | Verified |
| Security headers (CSP, X-Frame-Options, HSTS, Permissions-Policy) | GitHub Pages does not let a site set response headers. Only the referrer policy could be set (meta tag) | **Needs live check** for what GitHub sends |
| HTTPS, SSL, DNS | Cannot be tested from my workspace | **Needs live check.** Repo Settings, Pages: confirm \"Enforce HTTPS\" is ticked |
| Dependabot security updates | Disabled; with no dependency manifest it would have little to watch | Optional |

## Hosting limitation and recommended solution (no changes made)
GitHub Pages cannot send custom security headers, cannot control caching, and gives no access logs. **Recommended: free Cloudflare in front of the domain.** It adds a Content-Security-Policy, X-Frame-Options (clickjacking protection), HSTS, Permissions-Policy, Brotli compression and long caching via Transform Rules, plus basic DDoS protection, all on the free plan. It requires moving the domain's nameservers (a DNS change). **I have not changed and will not change DNS or hosting without your approval.** A CSP written for this site would need to allow its own scripts, `wa.me`, and (after consent) Google Tag Manager/Analytics and Clarity; I can draft it for testing in report-only mode first.

## Other recommendations (free)
1. Turn on \"Keep my email addresses private\" in GitHub (a personal Gmail appears in the commit history as author).
2. Enable private vulnerability reporting and Dependabot alerts in repo Settings, Code security.
3. Enable branch protection on `main` (require the \"Site checks\" run to pass).
4. No credentials were found, so no rotation is needed.
