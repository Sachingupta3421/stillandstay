# Performance report

## What changed
| Change | Effect (measured) |
|---|---|
| Three.js and the scene files are now bundled and minified (`_build/build-js.sh`, readable sources moved to `_src/`) | JavaScript sent on the home page 323 KB to 218 KB (-105 KB, about -32%). The 3D city, studio and interiors still load and work |
| Unused 215 KB `hairline.js` no longer published (nothing referenced it) | -215 KB in the repo output, no visitor impact |
| Google Fonts replaced by the same fonts hosted on your own site (`fonts/`, Latin only, same weights, `font-display: swap`, two preloaded) | Removes a render-blocking request to Google and two third-party connections. Costs 124 KB of font files you now serve yourself |
| Home-page 3D modulepreloads trimmed to the one shared chunk | Less speculative downloading |
| Videos, images | Not changed: already AVIF/JPEG with sizes, lazy, videos `preload="none"` at 1 to 5 Mbps |

Design, animations, typography, photography and the 3D experience are unchanged (screenshots compared; 3D scene test passed: 14 properties render, a hotel interior opens, no console errors).

## How it was measured, and the limits
- Same machine, same compressing local server (gzip, like GitHub Pages), "before" is `main` (commit 2385ee6), "after" is this branch. Mobile = 390x844 at 2x with 4x CPU slowdown and about 1.6 Mbps / 150 ms. Desktop = 1350x940, 10 Mbps / 40 ms. Medians of 3 runs for the CDP table, single Lighthouse run for the Lighthouse table.
- **The sandbox cannot reach Google Fonts, so the "before" run paid nothing for fonts**, while "after" pays 124 KB for real. The bundle savings are therefore partly hidden on small pages. A live "before" would also include Google's CSS request and two extra connections, which I cannot measure here. Treat small-page "after" numbers as slightly pessimistic.
- The home page renders the 3D scene on the CPU here (no graphics card), so Total Blocking Time (about 170 s) and the Lighthouse performance score (about 40) are **not meaningful**. Layout shift, bytes and request counts are.
- Not tested: live site, real phones, real GPUs. **Run PageSpeed Insights on the live URL after deployment.**

## Home page, mobile profile (median of 3)
| Metric | Before | After (fonts excluded, like-for-like) | After (fonts loaded) |
|---|---|---|---|
| First paint (FCP) | 664 ms | 656 ms | 836 ms |
| Largest paint (LCP) | 2020 ms | 1488 ms | 2188 ms |
| Layout shift (CLS) | 0.002 | 0.002 | 0.004 |
| Total transferred | 683 KB | 578 KB | 703 KB |
| JavaScript | 323 KB | 218 KB | 218 KB |
| Requests | 12 | 12 | 14 |

## Home page, desktop profile (median of 3)
| Metric | Before | After (fonts excluded) | After (fonts loaded) |
|---|---|---|---|
| FCP | 312 ms | 304 ms | 380 ms |
| LCP | 1864 ms | 1940 ms (noise) | 1856 ms |
| Total transferred | 774 KB | 670 KB | 794 KB |

## Lighthouse (single run each, local, software WebGL)
| Page | Device | Perf before to after | A11y | Best practices | SEO | LCP before to after | KB before to after |
|---|---|---|---|---|---|---|---|
| Landing | mobile | 93 to 90 | 100 | 100 | 100 | 3.2 s to 3.7 s | 1597 to 1726 |
| Landing | desktop | 100 to 100 | 100 | 100 | 100 | 0.6 s to 0.7 s | same |
| Case study (Voltey) | mobile | 99 to 96 | 100 | 100 | 100 | 2.1 s to 2.8 s | 262 to 391 |
| Case study (Voltey) | desktop | 100 to 100 | 100 | 100 | 100 | 0.4 s to 0.6 s | same |
| Home (unreliable) | mobile | 41 to 44 | 96 to 100 | 100 | 92 | not reliable | 860 to 880 |
| Home (unreliable) | desktop | 62 to 64 | 96 to 100 | 100 | 92 | not reliable | 1833 to 1853 |

**Honest reading:** on the landing and case pages the "after" is a little slower in this test, and the cause is the 124 KB of fonts now being downloaded from your own site, which the "before" run did not pay because Google was blocked. On the real internet the "before" also paid for Google's font CSS and two third-party connections, so the live difference may be smaller or reversed. I cannot prove which from here. On the home page the JavaScript saving is real and measured.

## Not done (needs your decision or live testing)
1. Cloudflare in front of the site would add Brotli compression, long caching and security headers (see SECURITY_REPORT.md). Needs a DNS change by you.
2. Further image work (e.g. smaller hero sizes for phones) is possible but I did not want to risk photography quality without side-by-side review.
3. If the case-page font cost matters more than self-hosting, the fix is to preload only one font file on case pages. Tell me if you want that.
