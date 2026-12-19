// Builds a crawlable page for every project at /work/<id>/index.html and refreshes sitemap.xml.
// Source of truth is the project list (const P) inside index.html, so edit projects there, then run:
//   node _build/case-pages.mjs
// Folders starting with "_" are not published by GitHub Pages, so this script stays private.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://stillandstay.in';
const today = new Date().toISOString().slice(0, 10);
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

// project data
const pSrc = html.slice(html.indexOf('const P=['), html.indexOf('\n  ];', html.indexOf('const P=[')) + 5);
const P = new Function("const W='w-';" + pSrc + ';return P;')();

// the site's main stylesheet, reused so pages look identical to the overlay
const css = html.match(/<style>\n\/\* Layout[\s\S]*?<\/style>/)[0];

// width/height from the AVIF "ispe" box, so the browser reserves space before images load
function avifSize(file) {
  const b = readFileSync(join(ROOT, file));
  // a file can hold several (thumbnail, alpha, grid tiles): the largest is the full image
  let best = null;
  for (let i = b.indexOf('ispe'); i >= 0 && i + 16 <= b.length; i = b.indexOf('ispe', i + 4)) {
    const d = [b.readUInt32BE(i + 8), b.readUInt32BE(i + 12)];
    if (!best || d[0] * d[1] > best[0] * best[1]) best = d;
  }
  return best;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const img = (src, alt, extra = '') => {
  const d = avifSize(src);
  const jpg = src.replace(/\.avif$/, '.jpg');
  const hasJpg = existsSync(join(ROOT, jpg));
  const tag = `<img src="/${hasJpg ? jpg : src}"${d ? ` width="${d[0]}" height="${d[1]}"` : ''} alt="${esc(alt)}"${extra}>`;
  return hasJpg ? `<picture><source type="image/avif" srcset="/${src}">${tag}</picture>` : tag;
};

const KIND = {
  hotel: 'Hotel photography',
  restaurant: 'Restaurant photography and film',
  travel: 'Food and travel photography',
  brand: 'Product campaign photography',
};
const metaDesc = d => {
  const first = d.split(/(?<=\.)\s/)[0];
  return first.length <= 160 ? first : first.slice(0, 157).replace(/\s+\S*$/, '') + '…';
};
const plain = s => s.replace(/&amp;/g, '&');

const pageCss = `<style>
.case-page{position:static;overflow:visible;z-index:auto}
.case-bar a{text-decoration:none;font-size:1.06rem;letter-spacing:.02em;padding:6px 0}
.crumbs{font-size:.82rem;letter-spacing:.06em;color:var(--grey);padding-top:clamp(28px,4vw,44px)}
.crumbs ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.crumbs li+li::before{content:"›";margin-right:8px}
.crumbs a{text-decoration:none;border-bottom:1px solid var(--hair)}
.case-intro{padding-top:clamp(20px,3vw,36px)}
.case-intro h1{font-size:clamp(2.4rem,6vw,5rem)}
.case-gallery figure{margin:0;background:var(--linen);overflow:hidden}
.case-gallery figure img{width:100%;height:100%;object-fit:cover;display:block}
.case-page picture{display:contents}
.case-next a{text-decoration:none;display:block}
.case-cta{border-top:1px solid var(--hair);padding-block:clamp(48px,7vw,90px)}
.case-cta h2{font-size:clamp(2rem,4.4vw,3.4rem)}
.case-cta p{color:var(--grey);margin-top:16px;max-width:52ch}
.case-cta .acts{display:flex;gap:24px;align-items:center;flex-wrap:wrap;margin-top:28px}
</style>`;

const urls = [`${SITE}/`];
P.forEach((p, i) => {
  const nx = P[(i + 1) % P.length];
  const url = `${SITE}/work/${p.id}/`;
  urls.push(url);
  const name = plain(p.name);
  const kind = KIND[p.f] || 'Photography';
  const title = `${name} · ${kind} · Still & Stay`;
  const desc = metaDesc(p.desc);
  const heroSrc = p.hero || p.cover;
  const heroJpg = existsSync(join(ROOT, heroSrc.replace(/\.avif$/, '.jpg'))) ? heroSrc.replace(/\.avif$/, '.jpg') : heroSrc;

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Still & Stay', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Work', item: `${SITE}/#work` },
        { '@type': 'ListItem', position: 3, name, item: url },
      ],
    },
    {
      '@context': 'https://schema.org', '@type': 'CreativeWork', name, url, description: plain(p.desc),
      genre: kind, image: p.g.map(([, s]) => `${SITE}/${s.replace(/\.avif$/, '.jpg')}`),
      creator: { '@id': `${SITE}/#business` },
    },
  ];

  const film = f => f ? `<video src="/${f.src}" poster="/${f.poster}" controls playsinline preload="none"></video>` : '';
  const out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Still &amp; Stay">
<meta property="og:title" content="${esc(name)} · Still &amp; Stay">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/${heroJpg}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23ffffff'/%3E%3Ctext x='32' y='44' font-family='Georgia,serif' font-size='34' text-anchor='middle' fill='%23141820'%3Es%3Ctspan fill='%23A2865A' font-style='italic'%3E%26amp;%3C/tspan%3E%3C/text%3E%3C/svg%3E">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preload" href="/fonts/jost-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/bodoni-moda-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>@font-face{font-family:"Bodoni Moda";font-style:normal;font-display:swap;font-weight:400 500;src:url(/fonts/bodoni-moda-latin-opsz-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}@font-face{font-family:"Bodoni Moda";font-style:italic;font-display:swap;font-weight:400;src:url(/fonts/bodoni-moda-latin-opsz-italic.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}@font-face{font-family:"Jost";font-style:normal;font-display:swap;font-weight:300 500;src:url(/fonts/jost-latin-wght-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}</style>
<style>html{-webkit-text-size-adjust:100%}body{margin:0}img,video{max-width:100%}[hidden]{display:none!important}</style>
${css}
${pageCss}
</head>
<body>
<!-- Generated by _build/case-pages.mjs from index.html. Edit the project there and rerun; changes here are overwritten. -->
<div class="case case-page">
  <div class="case-bar" role="navigation" aria-label="Project navigation"><div class="wrap"><a href="/#work">← all work</a><a class="mark" href="/" style="font-size:1.2rem">still <i>&amp;</i> stay</a><a href="/work/${nx.id}/">next →</a></div></div>
  <main>
    <div class="case-hero">${img(heroSrc, `${name}, ${p.g[0][2]}`, ' fetchpriority="high"')}</div>
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Still &amp; Stay</a></li><li><a href="/#work">Work</a></li><li aria-current="page">${p.name}</li></ol></nav>
      <div class="case-intro">
        <div><p class="eyebrow">${kind}</p><h1 style="margin-top:10px">${p.name}</h1><p class="tags">${p.tags}</p><p class="desc">${p.desc}</p></div>
        <dl class="spec">${p.spec.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      </div>
${p.film ? `      <section class="case-film" aria-label="Project film"><div class="film-copy"><p class="eyebrow">Film</p><h2 style="font-size:clamp(1.8rem,3.4vw,2.6rem)">${p.film.title}</h2><p>${p.film.note}</p></div><div class="film-frame">${film(p.film)}</div></section>\n` : ''}      <div class="case-gallery">
${p.g.map(([cls, s, c], k) => `        <figure class="${cls}">${img(s, `${c}, ${name}`, k ? ' loading="lazy" decoding="async"' : ' decoding="async"')}</figure>`).join('\n')}
      </div>
${p.bts ? `      <section class="case-bts" aria-label="Behind the scenes film"><div class="bts-head"><p class="eyebrow">Behind the scenes</p><h2 style="font-size:clamp(1.8rem,3.4vw,2.6rem)">${p.bts.title}</h2><p>${p.bts.note}</p></div><div class="bts-frame">${film(p.bts)}</div></section>\n` : ''}    </div>
    <section class="case-cta"><div class="wrap">
      <p class="eyebrow">Let’s talk</p>
      <h2 style="margin-top:12px">Want your property to look like this?</h2>
      <p>Send me your Instagram or booking link and I’ll reply with three honest things I’d change to help you get more guests. Shoots across India; listings, social and reels for properties worldwide.</p>
      <div class="acts"><a class="cta" href="https://wa.me/918779666356?text=${encodeURIComponent(`Hi Sachin, I saw your ${name} work and I'd like to talk about our property. `)}" target="_blank" rel="noopener">Message on WhatsApp <span aria-hidden="true">→</span></a><a class="more" href="mailto:sachin@stillandstay.in?subject=${encodeURIComponent(`Enquiry after seeing ${name}`)}">or email sachin@stillandstay.in</a></div>
    </div></section>
  </main>
  <div class="case-next" role="navigation" aria-label="Next project"><div class="wrap"><a href="/work/${nx.id}/"><span class="eyebrow">Next project</span><h3>${nx.name}</h3></a></div></div>
  <footer><div class="wrap"><span>© ${today.slice(0, 4)} Still &amp; Stay</span><a href="/privacy.html">Privacy</a><a href="/">stillandstay.in</a></div></footer>
</div>
<script>document.addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="IMG"&&/\\.avif($|\\?)/.test(t.currentSrc||t.src)){t.src=(t.currentSrc||t.src).replace(".avif",".jpg");}},true);</script>
<script defer src="/analytics.js"></script>
</body>
</html>
`;
  mkdirSync(join(ROOT, 'work', p.id), { recursive: true });
  writeFileSync(join(ROOT, 'work', p.id, 'index.html'), out);
  console.log('wrote', `work/${p.id}/index.html`, `(${p.g.length} photos)`);
});

urls.push(`${SITE}/privacy.html`);
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log('wrote sitemap.xml with', urls.length, 'URLs');
