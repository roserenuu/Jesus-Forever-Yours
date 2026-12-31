#!/usr/bin/env python3
"""Builds /walk/ (index.html and places.js) from places.txt, pins.txt and nlt.json.
Run: python3 tools/walk/build.py          the page
     python3 tools/walk/build.py thumbs   also redraws the small pictures (needs Pillow and numpy)"""
import html, json, math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'Forever Yours Website'); OUT = os.path.join(SITE, 'walk')
e = lambda s: html.escape(s, quote=True)
rows = lambda f: [l.rstrip('\n').split(' | ') for l in open(os.path.join(HERE, f), encoding='utf-8') if l.strip() and l[0] != '#']
pins = {r[0]: ([float(x) for x in (r[1] + ',0').split(',')[:2]], [[*map(float, x.split(' ~ ')[0].split(',')), *x.split(' ~ ')[1:]] for x in r[2:]]) for r in rows('pins.txt')}
nlt = json.load(open(os.path.join(HERE, 'nlt.json'), encoding='utf-8'))
places = []
for i, title, where, at, sure, ref, bcv, sound, motes, era, text in rows('places.txt'):
    b, c, v = bcv.split('.'); v, _, z = v.partition('-')
    p = dict(id=i, title=title, where=where, ref=ref, b=int(b), c=int(c), v=int(v), z=int(z or v), sound=sound, motes=motes, era=era, text=text, verse=nlt[i], u=pins[i][0][0], tilt=pins[i][0][1], pins=pins[i][1])
    if at != '-': p['at'] = [float(x) for x in at.split(',')]
    places.append(p)
assert len(places) == 80 and len({p['id'] for p in places}) == 80
for p in places:  # copy has no dashes; Scripture stays as printed
    for s in [p['title'], p['where'], p['ref'], p['text'], p['era']] + [x for q in p['pins'] for x in q[2:]]: assert not re.search('[-–—]', s), (p['id'], s)
    for d, x in (('s', 'webp'), ('p', 'webp')): assert os.path.exists(f"{OUT}/{d}/{p['id']}.{x}"), p['id']
open(f'{OUT}/places.js', 'w', encoding='utf-8').write('// Made by tools/walk/build.py. Edit the text files there.\nexport default ' + json.dumps(places, ensure_ascii=False, separators=(',', ':')) + ';\n')

I = lambda d, c='': f'<svg{f" class={c}" if c else ""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'
IC = dict(map=I('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>'), read=I('<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/>'), plan=I('<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8.500 3v4M15.500 3v4M9 15l2 2 4-4"/>'), find=I('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'), game=I('<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>'),
  x=I('<path d="M6 6l12 12M18 6L6 18"/>'), l=I('<path d="M15 5l-7 7 7 7"/>'), r=I('<path d="M9 5l7 7-7 7"/>'), up=I('<path d="M5 15l7-7 7 7"/>'), share=I('<path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v7.500h14V12"/>'), motion=I('<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.500 8.500c-1 2.300-1 4.700 0 7M19.500 8.500c1 2.300 1 4.700 0 7"/>'), walk=I('<path d="M8 5.500v13l10-6.500z"/>'),
  son=I('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9c1.300 1.800 1.300 4.200 0 6M18.500 6.500c2.600 3.300 2.600 7.700 0 11"/>', 'on'), soff=I('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', 'off'))
DOCK = [('map', 'Map'), ('read', 'Bible'), ('plan', 'Plan'), ('find', 'Search'), ('game', 'Game')]
TOOLS = [('map', 'See the real map', 'A satellite map of the Bible lands. Tap a place and you are standing there.'), ('read', 'Read the whole Bible', 'Every chapter of the King James Version, free, with no sign up.'), ('plan', 'Read it in one year', 'A little every day. Begin any day you like and pick up where you left off.'), ('game', 'Where am I?', 'We put you somewhere in the Bible. Look around and guess the place.')]
eras = list(dict.fromkeys(p['era'] for p in places))
card = lambda p: f'''<li><a href="#{p['id']}"><img src="/walk/t/{p['id']}.webp" alt="{e(p['title'])}" width="640" height="400" loading="lazy"><h3>{e(p['title'])}</h3><small>{e(p['where'])} · {e(p['ref'])}</small></a><p>{e(p['text'])}</p><blockquote>{e(p['verse'])}</blockquote></li>'''
grid = '\n'.join(f'<section class="wk-era" id="{re.sub("[^a-z]+", "-", x.lower())}"><h2>{e(x)}</h2><ul class="wk-grid">\n' + '\n'.join(card(p) for p in places if p['era'] == x) + '\n</ul></section>' for x in eras)
home = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read()
foot = re.search(r'<footer class="jf">.*?</footer>', home, re.S)[0].replace(' aria-current="page"', '')
nav = re.search(r'<header class="hd">.*?</header>', home, re.S)[0].replace(' aria-current="page"', '').replace('<a href="/walk/">', '<a href="/walk/" aria-current="page">')
URL, TITLE, DESC = 'https://jesusforeveryours.com/walk/', 'Walk With Me | Stand Inside 80 Places in the Bible in 360°', 'Stand inside 80 places in the Bible and look all around you in 360°. A real satellite map, the whole King James Bible, a one year reading plan and a guessing game. Free.'
ld = {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': 'Walk With Me', 'url': URL, 'description': DESC, 'isAccessibleForFree': True, 'publisher': {'@type': 'Organization', 'name': 'Jesus Forever Yours', 'url': 'https://jesusforeveryours.com/'}, 'mainEntity': {'@type': 'ItemList', 'numberOfItems': 80, 'itemListElement': [{'@type': 'ListItem', 'position': n + 1, 'name': p['title'], 'url': URL + '#' + p['id']} for n, p in enumerate(places)]}}
btn = lambda i, icon, label, cls='w-r', extra='': f'<button type="button" class="{cls}" id="{i}" aria-label="{label}" title="{label}"{extra}>{icon}</button>'
page = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <!-- Made by tools/walk/build.py. Edit the files there, not this one. -->
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-DMTL2JVXYQ"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){{dataLayer.push(arguments);}}
    gtag('js', new Date());
    gtag('config', 'G-DMTL2JVXYQ');
  </script>
  <title>{e(TITLE)}</title>
  <meta name="description" content="{e(DESC)}">
  <link rel="canonical" href="{URL}">
  <link rel="stylesheet" href="/shared.css">
  <link rel="stylesheet" href="/site.css">
  <link rel="stylesheet" href="/home.css">
  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{URL}">
  <meta property="og:title" content="Walk With Me: stand inside the Bible">
  <meta property="og:description" content="{e(DESC)}">
  <meta property="og:image" content="{URL}share.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:site_name" content="Jesus Forever Yours">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="{URL}share.jpg">
  <meta name="apple-itunes-app" content="app-id=6758735416">
  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
  <link rel="stylesheet" href="/brand.css">
  <link rel="stylesheet" href="/walk/walk.css">
</head>
<body>
{nav}
<main>
  <div class="wk-top">
    <img src="/walk/top.webp" alt="The Red Sea standing up in two walls while families walk through" width="2000" height="1100" fetchpriority="high">
    <div><h1>Stand inside the Bible</h1><p>Look all around you in 80 places from Scripture. Walk through the Red Sea, sit by the fire with Jesus and read the story right there.</p>
    <div class="wk-go"><a class="h-btn" href="#red-sea">Step inside</a><a class="h-btn line" href="#places">See all 80 places</a></div></div>
  </div>
  <div class="wk">
    <ul class="wk-tools">{''.join(f'<li><button type="button" data-tool="{t}">{IC[t]}<b>{h}</b><span>{s}</span></button></li>' for t, h, s in TOOLS)}</ul>
    <div id="places">
{grid}
    </div>
    <div class="wk-app"><h2>Take Him with you</h2><p>The Jesus Forever Yours app gives you a letter from God, a verse and a prayer every morning. It is free.</p><div class="wk-go"><a class="h-btn" href="https://apps.apple.com/us/app/jesus-forever-yours/id6758735416">Get it for iPhone</a><a class="h-btn" href="https://play.google.com/store/apps/details?id=com.jesusforeveryours.foreveryours">Get it for Android</a></div></div>
    <div class="wk-by"><p>The pictures were made with AI to help you imagine each story. They are not photographs, and nobody knows exactly how these moments looked. Some places on the map are the traditional site or a best guess.</p>
    <p>The verse shown at each place is from the New Living Translation. The Bible reader is the King James Version. Satellite map: <a href="https://cloudless.eox.at" rel="noopener">EOxCloudless</a> by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>, cropped, resized and softened in color. Locations checked with <a href="https://www.openbible.info/geo/" rel="noopener">OpenBible.info</a>, CC BY 4.0.</p></div>
  </div>
</main>
{foot}
<div id="walk" role="dialog" aria-modal="true" aria-label="Walk With Me" tabindex="-1" hidden>
  <canvas id="w-view" aria-label="A picture all around you. Drag to look, or use the arrow keys." role="img"></canvas><div class="w-flat"><img id="w-flat" alt=""></div><div class="w-load"></div>
  <div class="w-bar">{btn('w-close', IC['x'], 'Close')}<strong>Walk With Me</strong><button type="button" class="w-r" id="w-tour" aria-pressed="false">{IC['walk']}<span>Walk for me</span></button>{btn('w-motion', IC['motion'], 'Move your phone to look', extra=' aria-pressed="false" hidden')}{btn('w-sound', IC['son'] + IC['soff'], 'Sound', extra=' aria-pressed="false"')}{btn('w-share', IC['share'], 'Share this place')}</div>
  <section id="w-card" aria-live="polite">{btn('w-fold', IC['up'], 'Show the verse', 'c-a', ' aria-expanded="false"')}<p class="c-era"></p><h2 class="c-title"></h2><p class="c-where"></p><div class="c-more"><p class="c-text"></p><blockquote class="c-verse"></blockquote><p class="c-ref"></p></div><div class="c-foot"><button type="button" class="c-read"></button><span class="c-n"></span>{btn('w-prev', IC['l'], 'Place before', 'c-a')}{btn('w-next', IC['r'], 'Next place', 'c-a')}</div></section>
  <div id="w-pins"></div>
  <nav class="w-dock" aria-label="Walk With Me">{''.join(f'<button type="button" data-tool="{t}" aria-pressed="false">{IC[t]}{h}</button>' for t, h in DOCK)}</nav>
  <section id="w-game" aria-label="Where am I?" aria-live="polite" hidden></section>
  <section id="w-panel" aria-label="Panel" tabindex="-1" hidden><div class="p-h"><h2 class="p-t"></h2><button type="button" class="c-a p-x" aria-label="Close">{IC['x']}</button></div><div class="p-b"></div></section>
  <section id="w-map" aria-label="Map" tabindex="-1" hidden><div class="p-h"><h2 class="p-t">Pick a place on the map</h2><button type="button" class="c-a p-x" aria-label="Close the map">{IC['x']}</button></div><div class="w-mw"><div id="w-mapview"></div><div class="mp-z"><button type="button" data-zoom="1.6" aria-label="Zoom in">+</button><button type="button" data-zoom="0.625" aria-label="Zoom out">&minus;</button></div></div><div class="mp-f"><div id="w-beyond"><b>Not on any map</b></div><p>Satellite map: EOxCloudless by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), CC BY 4.0. Some sites are traditional or a best guess.</p></div></section>
  <div id="w-say" role="status"></div>
</div>
<div id="w-print"></div>
<script type="module" src="/walk/app.js"></script>
</body>
</html>
'''
page = re.sub(r'(\d\.\d)00\b', r'\1', page)
open(f'{OUT}/index.html', 'w', encoding='utf-8').write(page); print('page', len(page) // 1024, 'KB,', len(places), 'places')

if 'thumbs' in sys.argv:
    sys.path.append(os.path.expanduser('~/Library/Python/3.9/lib/python/site-packages'))
    import numpy as np
    from PIL import Image
    def view(i, u, w, h, fov, pitch=0):  # what you see when you look one way
        a = np.asarray(Image.open(f'{OUT}/s/{i}.webp').convert('RGB')).astype(np.float32); H, W = a.shape[:2]; f = math.tan(math.radians(fov) / 2); w2, h2 = w * 2, h * 2
        x, y = np.meshgrid((np.arange(w2) + .5) / w2 * 2 - 1, 1 - (np.arange(h2) + .5) / h2 * 2); x = x * f; y = y * f * h / w; c, s = math.cos(math.radians(pitch)), math.sin(math.radians(pitch)); y, zz = y * c + s, c - y * s
        px = ((u + np.arctan2(x, zz) / (2 * math.pi)) % 1 * W).astype(int) % W; py = ((.5 - np.arctan2(y, np.hypot(x, zz)) / math.pi) * H).clip(0, H - 1).astype(int)
        return Image.fromarray(a[py, px].astype(np.uint8)).resize((w, h), Image.LANCZOS)
    os.makedirs(f'{OUT}/t', exist_ok=True)
    for p in places: view(p['id'], p['u'], 640, 400, 104, p['tilt'] * .9 + 2).save(f"{OUT}/t/{p['id']}.webp", quality=66, method=5)
    view('red-sea', .5, 2000, 1100, 88, 9).save(f'{OUT}/top.webp', quality=72, method=6); view('red-sea', .5, 1200, 630, 92, 7).save(f'{OUT}/share.jpg', quality=84); view('red-sea', .5, 960, 1120, 84, 5).save(f'{OUT}/home.webp', quality=74, method=6); print('thumbs done')
