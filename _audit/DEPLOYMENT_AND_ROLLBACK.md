# Deployment and rollback

## How the site is published
GitHub Pages serves the `main` branch of `Sachingupta3421/stillandstay` at `stillandstay.in`. (The Pages settings could not be read from my access, so this is inferred from the `CNAME` file and the repo layout: confirm in repo Settings, Pages.) Anything merged to `main` becomes live.

## Backups
- The original site is commit `2385ee6` on `main` ("Whole page follows the time of day (#1)"). Git keeps it permanently, so you can always return to it.
- I made a local tag and a full archive of the original files in my temporary workspace, but GitHub refused my push of the tag, so those do not exist on GitHub.
- All work is on branch `audit/production-readiness`. `main` is untouched.

## To deploy (only when you approve)
1. Review the branch diff on GitHub (open a pull request from `audit/production-readiness`).
2. Wait for the automatic "Site checks" run to go green.
3. Optional preview: nothing happens to analytics until you add IDs, so the deploy is low-risk.
4. Merge the pull request. GitHub Pages publishes within a few minutes.
5. Afterwards: open the live site, check the home, a case page, `/privacy.html` and a made-up URL (should show the new 404 page).

## To roll back
- Easiest: on GitHub, open the merged pull request and press **Revert**, then merge the revert.
- Or reset to the backup tag: `git checkout main && git revert -m 1 <merge-commit>` (or restore from commit `2385ee6`).
- Analytics can be switched off at any time by emptying the two IDs in `analytics.js`.

## Monitoring (free, needs your accounts)
- **Uptime:** UptimeRobot or Better Stack free plan, monitor `https://stillandstay.in/` every 5 minutes.
- **Error monitoring:** a static site has no server errors. Browser errors can be seen in Clarity once it is enabled.
- **Dependency alerts:** enable Dependabot alerts in repo Settings, Code security (not enabled today).
- **Secret scanning:** already enabled by GitHub. The new CI also runs gitleaks.
- **Automated checks:** the new workflow runs on every push and pull request. (It has not yet run on GitHub: I will see its first result after the branch is pushed.)
