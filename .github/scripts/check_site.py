"""Simple, dependency-free checks for the static site. Fails the build on real problems."""
import glob, os, re, sys
errors = []
pages = ['index.html', 'landing.html', 'privacy.html', '404.html'] + sorted(glob.glob('work/*/index.html'))
for f in pages:
    s = open(f, encoding='utf-8').read()
    if not re.search(r'<title>[^<]+</title>', s): errors.append(f'{f}: missing <title>')
    if f != '404.html' and 'name="description"' not in s: errors.append(f'{f}: missing meta description')
    if f != '404.html' and len(re.findall(r'<h1\b', s)) != 1: errors.append(f'{f}: expected exactly one <h1>')
    for m in re.finditer(r'<img\b[^>]*>', s):
        if ' alt=' not in m.group(0): errors.append(f'{f}: <img> without alt')
    for m in re.finditer(r'<a\b[^>]*target="_blank"[^>]*>', s):
        if 'noopener' not in m.group(0): errors.append(f'{f}: target=_blank without rel=noopener')
    for r in re.findall(r'(?:href|src|poster)="([^"#?:\']+)(?:[?#][^"]*)?"', s):
        if r.startswith(('http', 'mailto', 'tel', 'data', '//')) or '+' in r: continue
        p = os.path.normpath(r.lstrip('/')) if r.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(f), r))
        if os.path.isdir(p): p = os.path.join(p, 'index.html')
        if not os.path.exists(p): errors.append(f'{f}: broken local reference {r}')
sm = open('sitemap.xml', encoding='utf-8').read()
for u in re.findall(r'<loc>([^<]+)</loc>', sm):
    p = u.replace('https://stillandstay.in/', '')
    p = (p + 'index.html') if (p == '' or p.endswith('/')) else p
    if not os.path.exists(p): errors.append(f'sitemap.xml: {u} has no file')
print(f'Checked {len(pages)} pages.')
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('All checks passed.')
