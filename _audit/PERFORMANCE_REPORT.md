# Performance report

## Method
Lighthouse 12 on a local copy, Chrome headless, software WebGL. **Read the caveat**: no server compression or caching, Google Fonts blocked, and a CPU-rendered 3D scene. Case-study and simple pages are reliable; **the home page numbers are not** (they show a Total Blocking Time of 168 seconds, which comes from rendering the 3D city on a CPU and is not what a visitor with a normal device gets). Please run PageSpeed Insights on the live URL for the real home-page figures.

An early test without WebGL reported a layout shift (CLS) of 1.0 on the home page. I traced it: it was caused by the missing graphics support in the test browser. With graphics enabled, CLS is 0.002. **No code change was made for it.**

## Measurements (before then after my changes)
| Page | Device | Performance | Accessibility | Best practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|---|
| Landing | mobile | 92 then 92 | 100 | 100 | 100 | 3.3 s | 0 |
| Landing | desktop | 100 then 100 | 100 | 100 | 100 | 0.7 s | 0 |
| Case study (Voltey) | mobile | 98 then 98 | 100 | 100 | 100 | 2.3 s | 0 |
| Case study (Voltey) | desktop | 100 then 100 | 100 | 100 | 100 | 0.5 s | 0 |
| Privacy (new) | mobile / desktop | 100 / 100 | 100 | 100 | 100 | 1.4 s / 0.4 s | 0 |
| Home (unreliable, see above) | mobile | 26 then 26 | 96 then 96 | 100 | 92 | not reliable | 0.002 |

My changes were not performance changes, so the scores did not move, as expected.

## What is already good
Modern AVIF images with JPEG fallback, width/height set on images, lazy loading, videos set to `preload="none"`, `font-display: swap`.

## Opportunities (not done: each risks the 3D scenes or design, so I want your go-ahead)
1. Home page loads about 2 MB of JavaScript, mostly Three.js (two files, 1.3 MB) plus the scene files. Load the 3D only when the section nears the screen, and serve gzip/Brotli (free via Cloudflare).
2. Lighthouse flags unminified and unused JavaScript in the scene files.
3. Browser caching: GitHub Pages sets a short cache time. Cloudflare would extend it.
4. Self-host the two Google fonts to save a connection.
5. Re-test on the live site, with real devices, before and after any of the above.
