#!/usr/bin/env python3
"""Build the main site pages from one shell.

Every main page (home, music, the 12 song pages, press kits, watch, shop,
press, playlists) is the same app shell: tools/shell-body.html plus the shared
css/w.css and js/w*.js. Only the <head> differs, so each URL keeps its own
title, description, share image and structured data for search engines.

The head facts are read from the page that is already there, so running this
again keeps them. Change a page's title or description in its index.html and
re-run; change the layout in tools/shell-body.html and re-run.

    python3 tools/build-site.py
"""
import hashlib, html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SONGS = ['madeyou', 'angelsonsofa', 'energy', 'wineandbubble', 'topform', 'outtaline',
         'fullymeech', 'gratitude', 'protection', 'kingston', 'bluenotes', 'forme']
ROUTES = ['', 'music', 'watch', 'shop', 'press', 'whofasound', 'epk'] + SONGS + ['epk/' + s for s in SONGS]


def ver(path):
    with open(os.path.join(ROOT, path), 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]


def meta(t, attr, name):
    m = re.search(r'<meta %s="%s" content="([^"]*)"' % (attr, re.escape(name)), t)
    return html.unescape(m.group(1)) if m else ''


def head_facts(path):
    with open(path, encoding='utf-8') as f:
        t = f.read()
    title = html.unescape(re.search(r'<title>(.*?)</title>', t, re.S).group(1)).strip()
    return {
        'title': title,
        'desc': meta(t, 'name', 'description'),
        'image': meta(t, 'property', 'og:image') or 'https://whosrila.com/images/art-madeyou.jpg',
        'robots': meta(t, 'name', 'robots'),
        'ld': re.findall(r'<script type="application/ld\+json">.*?</script>', t, re.S),
    }


def page(route, facts, body):
    e = lambda s: html.escape(s, quote=True)
    url = 'https://whosrila.com/' + (route + '/' if route.startswith('epk') else route)
    v = {p: ver(p) for p in ['css/w.css', 'js/w.js', 'js/w-data.js', 'js/w-logo.js', 'js/ytplay.js']}
    robots = '<meta name="robots" content="%s">\n' % e(facts['robots']) if facts['robots'] else ''
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>{e(facts['title'])}</title>
<meta name="description" content="{e(facts['desc'])}">
{robots}<link rel="canonical" href="{url}">
<meta name="theme-color" content="#ffffff">
<link rel="icon" type="image/x-icon" href="/favicon.ico?v=r9">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=r9">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=r9">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=r9">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="WHOSRILA">
<meta property="og:title" content="{e(facts['title'])}">
<meta property="og:description" content="{e(facts['desc'])}">
<meta property="og:image" content="{e(facts['image'])}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(facts['title'])}">
<meta name="twitter:description" content="{e(facts['desc'])}">
<meta name="twitter:image" content="{e(facts['image'])}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/w.css?v={v['css/w.css']}">
{chr(10).join(facts['ld'])}
</head>
<body>
<!-- built by tools/build-site.py from tools/shell-body.html: edit those, not this file -->
{body}
<script src="/js/w-data.js?v={v['js/w-data.js']}"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script src="/js/ytplay.js?v={v['js/ytplay.js']}"></script>
<script src="/js/w-cart.js?v={ver('js/w-cart.js')}"></script>
<script src="/js/w.js?v={v['js/w.js']}"></script>
<script src="/js/w-click.js?v={ver('js/w-click.js')}"></script>
<script src="/js/w-sfx.js?v={ver('js/w-sfx.js')}"></script>
<script src="/js/w-hover.js?v={ver('js/w-hover.js')}"></script>
<script src="/js/w-tour.js?v={ver('js/w-tour.js')}"></script>
<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}}}</script>
<script type="module" src="/js/w-logo.js?v={v['js/w-logo.js']}"></script>
<script defer src="/js/track.js?v={ver('js/track.js')}"></script>
<script defer src="/js/consent.js?v={ver('js/consent.js')}"></script>
<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{{"token": "3fc16cf549f44cb4bbde3934b15904d3"}}'></script>
</body>
</html>
'''


def main():
    with open(os.path.join(ROOT, 'tools/shell-body.html'), encoding='utf-8') as f:
        body = f.read().strip()
    for r in ROUTES:
        path = os.path.join(ROOT, r, 'index.html')
        out = page(r, head_facts(path), body)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(out)
        print('built', '/' + r)


if __name__ == '__main__':
    main()
