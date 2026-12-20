#!/usr/bin/env python3
"""Give the text pages (privacy, licence, download) the main site's white look:
swap their old styles, header, footer and tab bar for css/w-doc.css and the
shared bar/footer, and add the 3D logo cursor. Page content and scripts stay.

    python3 tools/restyle-docs.py
"""
import hashlib, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['privacy', 'license', 'download']

def ver(p):
    return hashlib.sha1(open(os.path.join(ROOT, p), 'rb').read()).hexdigest()[:8]

def chrome(cur):
    small = ''.join('<a href="%s"%s>%s</a>' % (h, ' aria-current="page"' if h == '/' + cur else '', t)
                    for h, t in [('/epk/', 'Press kits'), ('/license', 'Licence'), ('/privacy', 'Privacy')])
    head = ('<header class="bar"><nav aria-label="Main"><a href="/shop">SHOP</a><a href="/watch">WATCH</a></nav>'
            '<a class="home" href="/" aria-label="Home"></a>'
            '<nav aria-label="Main"><a href="/press">PRESS</a><a href="/whofasound">PLAYLISTS</a></nav></header>\n'
            '<div id="logo" aria-hidden="true"><img class="fb" src="/images/logo-3d.svg" alt=""></div>\n')
    foot = ('<div class="foot"><div class="legal co"><span>&copy; 2026 WHOSRILA LLC</span><span>WHO FA SOUND PUBLISHING</span></div>'
            '<div class="legal links"><nav aria-label="Social"><a href="https://www.instagram.com/whosrila/" target="_blank" rel="noopener">Instagram</a>'
            '<a href="https://www.tiktok.com/@whosrila" target="_blank" rel="noopener">TikTok</a>'
            '<a href="https://www.youtube.com/@WHOSRILA" target="_blank" rel="noopener">YouTube</a>'
            '<a href="https://open.spotify.com/artist/67waF6OrNBSZ1dFnJDAxOm" target="_blank" rel="noopener">Spotify</a></nav>'
            '<nav class="small" aria-label="Legal">' + small + '</nav></div>'
            '<nav class="tabs" aria-label="App"><a href="/shop">Shop</a><a href="/watch">Watch</a>'
            '<a href="/" aria-label="Home"><img src="/images/logo-3d.svg" alt=""></a>'
            '<a href="/press">Press</a><a href="/whofasound">Playlists</a></nav></div>\n')
    return head, foot

for name in PAGES:
    p = os.path.join(ROOT, name, 'index.html')
    t = open(p, encoding='utf-8').read()
    t = re.sub(r'<style>.*?</style>\s*', '', t, flags=re.S)
    t = re.sub(r'<link rel="stylesheet" href="/css/(skin|w-doc)\.css[^"]*">\s*', '', t)
    t = re.sub(r'<script defer src="/js/reveal\.js[^"]*"></script>\s*', '', t)
    t = re.sub(r'<!-- w-cursor -->.*?<!-- /w-cursor -->\s*', '', t, flags=re.S)
    t = t.replace('</head>', '<link rel="stylesheet" href="/css/w-doc.css?v=%s">\n</head>' % ver('css/w-doc.css'), 1)
    head, foot = chrome(name)
    # old or new header
    t = re.sub(r'<header class="(top|bar)">.*?</header>\s*(<div id="logo".*?</div>\s*)?', head, t, count=1, flags=re.S)
    t, n = re.subn(r'<footer class="foot">.*?</footer>\s*<nav class="tabs".*?</nav>\s*', foot, t, count=1, flags=re.S)
    if not n:  # already restyled: replace the whole new footer, which ends with the tab bar
        t = re.sub(r'<div class="foot">.*?<nav class="tabs".*?</nav></div>\s*', foot, t, count=1, flags=re.S)
    # old mobile-menu script hooks are harmless; add the cursor before </body>
    cur = ('<!-- w-cursor -->\n<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>\n'
           '<script src="/js/w-cursor.js?v=%s"></script>\n<script src="/js/w-click.js?v=' + ver('js/w-click.js') + '"></script>\n<script src="/js/w-hover.js?v=' + ver('js/w-hover.js') + '"></script>\n'
           '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>\n'
           '<script type="module" src="/js/w-logo.js?v=%s"></script>\n<!-- /w-cursor -->\n') % (ver('js/w-cursor.js'), ver('js/w-logo.js'))
    t = t.replace('</body>', cur + '</body>', 1)
    open(p, 'w', encoding='utf-8').write(t)
    print('restyled', name)
