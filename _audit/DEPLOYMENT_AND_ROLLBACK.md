# Deployment and rollback

**Nothing has been merged to `main` or deployed. DNS and hosting are untouched.** Everything below happens only after you approve.

## How the site is published
GitHub Pages serves the `main` branch of `Sachingupta3421/stillandstay` at `stillandstay.in` (inferred from the `CNAME` file; the Pages settings were not readable from my access, so confirm in repo Settings, Pages). Anything merged to `main` becomes live within minutes.

## Backups
- The original site is commit `2385ee6` on `main`. Git keeps it permanently.
- A local tag exists only in my workspace (GitHub refused the tag push), so the commit id above is the backup.
- All work is on branch `audit/production-readiness`.

## Before deploying: decide
1. Case-page generator (A6): leave as is (recommended) or re-generate.
2. `landing.html`: index it or not (A12).
3. Optional: GA4/Clarity IDs now or in a second deploy. With empty IDs the site sets no cookies and loads no analytics, so deploying first is the safest order.

## To deploy (only when you approve)
1. Open a pull request from `audit/production-readiness` into `main` (compare link in the final message). Review the diff.
2. Wait for the \"Site checks\" run to be green (first real run: not yet seen).
3. Merge. GitHub Pages publishes in a few minutes. (Cached copies of the old scripts are avoided because the new files have new names/version numbers.)
4. Post-deploy checks (I can run them if you ask and my network allows; otherwise you can):
   - `curl -s -o /dev/null -w "%{http_code}\n" https://stillandstay.in/bamboo-saa/` should print **404**.
   - `curl -sI https://stillandstay.in/` should show `HTTP/2 200`; `curl -sI http://stillandstay.in/` should redirect to https.
   - Open the home page: 3D city loads, a hotel interior opens, fonts look as before, a project opens and closes, the \"Privacy\" page opens, and a made-up URL shows the new 404 page.
   - Run PageSpeed Insights on the home page and one case page and compare with PERFORMANCE_REPORT.md.
   - In Google Search Console (after verification), submit the sitemap and, if the Bamboo URL was ever indexed, request its removal.

## To roll back
- Easiest: on GitHub open the merged pull request, press **Revert**, merge the revert. Site returns to the previous state within minutes.
- Or from the command line: `git revert -m 1 <merge-commit>` and push; or restore the files from commit `2385ee6`.
- Analytics can be switched off at any time by emptying the two IDs in `analytics.js`.
- Note: rolling back brings the Bamboo page back (it is in the old commit). Re-delete it if that happens.

## Monitoring (free, needs your accounts)
- Uptime: UptimeRobot or Better Stack free plan, monitor `https://stillandstay.in/` every 5 minutes.
- Browser errors: visible in Clarity once enabled.
- Secret scanning: enabled by GitHub; CI also runs gitleaks. Dependabot checks the pinned GitHub Actions weekly.
- Automated checks run on every push and pull request.
