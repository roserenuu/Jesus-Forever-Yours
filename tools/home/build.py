#!/usr/bin/env python3
"""Build every homepage (English + each language) from one template.

    python3 tools/home/build.py

Text lives in tools/home/strings/<code>.json (en.json is the source).
Output: "Forever Yours Website/index.html" and "Forever Yours Website/<code>/index.html".
Edit the template below to change the design for all languages at once.
"""
import html
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SITE = ROOT / "Forever Yours Website"
STRINGS = pathlib.Path(__file__).resolve().parent / "strings"
BASE = "https://jesusforeveryours.com"

# code, hreflang, html lang, og locale, native name, rtl
LANGS = [
    ("en", "en", "en", "en_US", "English", False),
    ("fr", "fr", "fr", "fr_FR", "Français", False),
    ("de", "de", "de", "de_DE", "Deutsch", False),
    ("it", "it", "it", "it_IT", "Italiano", False),
    ("es", "es", "es", "es_ES", "Español", False),
    ("pt-br", "pt-BR", "pt-BR", "pt_BR", "Português (Brasil)", False),
    ("pt-pt", "pt-PT", "pt-PT", "pt_PT", "Português (Portugal)", False),
    ("nl", "nl", "nl", "nl_NL", "Nederlands", False),
    ("sv", "sv", "sv", "sv_SE", "Svenska", False),
    ("da", "da", "da", "da_DK", "Dansk", False),
    ("nb", "nb", "nb", "nb_NO", "Norsk bokmål", False),
    ("fi", "fi", "fi", "fi_FI", "Suomi", False),
    ("pl", "pl", "pl", "pl_PL", "Polski", False),
    ("ne", "ne", "ne", "ne_NP", "नेपाली", False),
    ("hi", "hi", "hi", "hi_IN", "हिन्दी", False),
    ("id", "id", "id", "id_ID", "Bahasa Indonesia", False),
    ("ko", "ko", "ko", "ko_KR", "한국어", False),
    ("fil", "fil", "fil", "fil_PH", "Filipino", False),
    ("sw", "sw", "sw", "sw_KE", "Kiswahili", False),
    ("ru", "ru", "ru", "ru_RU", "Русский", False),
    ("zh-hans", "zh-Hans", "zh-Hans", "zh_CN", "简体中文", False),
    ("ja", "ja", "ja", "ja_JP", "日本語", False),
    ("ar", "ar", "ar", "ar_AR", "العربية", True),
]

# Scripts Playfair Display / Inter don't cover: load a matching Noto pair.
SCRIPT_FONTS = {
    "hi": ("Noto Serif Devanagari", "Noto Sans Devanagari"),
    "ne": ("Noto Serif Devanagari", "Noto Sans Devanagari"),
    "ja": ("Noto Serif JP", "Noto Sans JP"),
    "ko": ("Noto Serif KR", "Noto Sans KR"),
    "zh-hans": ("Noto Serif SC", "Noto Sans SC"),
    "ar": ("Noto Naskh Arabic", "Noto Sans Arabic"),
}

# Real App Store rating (US), checked 2026-11-05 via itunes lookup: 4.97 from 37 ratings. Update when it changes.
RATING = "5.0"
RATING_COUNT = "37"

APPSTORE = "https://apps.apple.com/us/app/jesus-forever-yours/id6758735416"
PLAY = "https://play.google.com/store/apps/details?id=com.jesusforeveryours.foreveryours"
APPLE_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>'
PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#34A853" d="M3.6 1.8c-.3.3-.5.8-.5 1.4v17.6c0 .6.2 1.1.5 1.4l.1.1 9.9-9.9v-.2L3.7 1.7l-.1.1z"/><path fill="#FBBC04" d="M16.9 15.7l-3.3-3.3v-.2l3.3-3.3.1.1 3.9 2.2c1.1.6 1.1 1.7 0 2.3l-3.9 2.2h-.1z"/><path fill="#EA4335" d="M17 15.6l-3.4-3.4-10 10c.4.4 1 .4 1.7.1L17 15.6"/><path fill="#4285F4" d="M17 8.8L5.3 2.1c-.7-.4-1.3-.3-1.7.1l10 10L17 8.8z"/></svg>'

ICON = '<span class="h-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{}</svg></span>'
ICONS = {
    "letter": '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
    "prayer": '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>',
    "bible": '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 4v13"/>',
    "buddy": '<path d="M4 5h16v11H8l-4 4z"/>',
    "carousel": '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M3 7v10M21 7v10"/>',
    "devotional": '<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z"/><path d="M12 6v14.5"/>',
}


def e(s):
    return html.escape(s, quote=True)


def badges(t):
    return (
        f'<div class="h-badges"><a href="{APPSTORE}" target="_blank" rel="noopener" class="store-badge" aria-label="{e(t["appstore_aria"])}">'
        f'{APPLE_SVG}<span class="store-badge-text"><small>{e(t["appstore_small"])}</small><strong>{e(t["appstore_big"])}</strong></span></a>'
        f'<a href="{PLAY}" target="_blank" rel="noopener" class="store-badge" aria-label="{e(t["play_aria"])}">'
        f'{PLAY_SVG}<span class="store-badge-text"><small>{e(t["play_small"])}</small><strong>{e(t["play_big"])}</strong></span></a></div>'
    )


def page(code, hreflang, lang, locale, name, rtl, t):
    path = "/" if code == "en" else f"/{code}/"
    url = BASE + path
    alternates = "\n".join(
        f'  <link rel="alternate" hreflang="{h}" href="{BASE}{"/" if c == "en" else "/" + c + "/"}" />'
        for c, h, *_ in LANGS
    ) + f'\n  <link rel="alternate" hreflang="x-default" href="{BASE}/" />'
    current = ' aria-current="page"'
    lang_nav = "".join(
        f'<a href="{"/" if c == "en" else "/" + c + "/"}" hreflang="{h}" lang="{h}"{current if c == code else ""}>{n}</a>'
        for c, h, _l, _o, n, _r in LANGS
    )
    fonts = "family=Playfair+Display:ital,wght@0,400;0,500;1,700;1,900&family=Inter:wght@400;500;600&family=Jost:wght@500;700"
    script_css = ""
    if code in SCRIPT_FONTS:
        serif, sans = SCRIPT_FONTS[code]
        fonts += f"&family={serif.replace(' ', '+')}:wght@400;500;600&family={sans.replace(' ', '+')}:wght@400;500;600"
        script_css = (
            f'\n  <style>:root{{--font-serif:"{serif}","Playfair Display",serif;--serif:"{serif}","Playfair Display",serif;'
            f'--font-sans:"{sans}","Inter",system-ui,sans-serif;--sans:"{sans}","Inter",system-ui,sans-serif}}'
            f'body,p,li,a,button,input{{font-family:var(--font-sans)}}</style>'
        )
    if code == "ko":
        script_css += '\n  <style>.h-hero h1{max-width:none;word-break:keep-all;text-wrap:balance}h2,h3,p{word-break:keep-all}</style>'
    if code in ("ja", "zh-hans"):
        script_css += '\n  <style>.h-hero h1{max-width:8.5em;line-break:strict;overflow-wrap:anywhere}h2,h3,p{line-break:strict}.h-copy{min-width:0}</style>'
    if rtl:
        script_css += '\n  <style>.h-cards,.h-qa,.h-book{text-align:right}</style>'
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "name": "Rose Renuu LLC",
                "legalName": "Rose Renuu LLC",
                "brand": {"@type": "Brand", "name": "Jesus Forever Yours"},
                "url": BASE + "/",
                "logo": f"{BASE}/app-icon.png",
                "email": "support@jesusforeveryours.com",
                "sameAs": [
                    "https://instagram.com/jesusforeveryours",
                    "https://instagram.com/roserenuu",
                ],
            },
            {
                "@type": "MobileApplication",
                "name": "Jesus Forever Yours",
                "operatingSystem": "iOS, Android",
                "applicationCategory": "LifestyleApplication",
                "inLanguage": hreflang,
                "description": t["ld_description"],
                "url": url,
                "image": f"{BASE}/app-icon.png",
                "author": {"@type": "Person", "name": "Rose Renuu"},
                "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                "sameAs": [APPSTORE, PLAY],
            },
        ],
    }
    cards = "".join(
        f'<article class="h-card"><img class="h-ic-img" src="/images/icons/{k}.webp" alt="" width="56" height="56" loading="lazy" decoding="async"><h3>{e(t["card_" + k + "_h"])}</h3><p>{e(t["card_" + k + "_p"])}</p></article>'
        for k in ["letter", "prayer", "bible", "buddy", "carousel", "devotional"]
    )
    qa = "".join(
        f'<div class="h-qa-row"><h3>{e(t["q" + str(i)])}</h3><p>{e(t["a" + str(i)])}</p></div>'
        for i in range(1, 5)
    )
    verse_teaser = ""
    if code == "de":
        verse_teaser = """
  <section class="h-sec" id="verse">
    <h2>Bibelverse zum Mitnehmen</h2>
    <div class="h-qa"><div class="h-qa-row"><h3>Bibelverse über Stärke</h3><p>Wenn du Kraft für einen schweren Tag suchst, liegt unsere Sammlung <a href="/de/verses/strength/">Bibelverse über Stärke</a> in der Lutherbibel 1912 bereit. In der App wartet jeden Morgen außerdem ein Liebesbrief von Gott.</p></div><div class="h-qa-row"><h3>Bibelvers für den Morgen</h3><p>Ein <a href="/de/verses/morning/">Bibelvers für den Morgen</a> und der Tagesvers, mit einem kurzen Morgengebet: in der Lutherbibel 1912, und jeden Tag neu in der App.</p></div><div class="h-qa-row"><h3>Bibelverse zum Geburtstag</h3><p>Für Karten und Segenswünsche: <a href="/de/verses/birthday/">Bibelverse zum Geburtstag</a> aus der Lutherbibel 1912, bereit zum Abschreiben.</p></div><div class="h-qa-row"><h3>Bibelverse für Pflegekräfte</h3><p>Für den Dienst, lange Schichten und müde Herzen: <a href="/de/verses/nurses/">Bibelverse für Pflegekräfte</a> aus der Lutherbibel 1912.</p></div><div class="h-qa-row"><h3>Bibelverse für Kinder</h3><p>Kurze Stellen zum Lernen: <a href="/de/verses/kids/">Bibelverse für Kinder</a> aus der Lutherbibel 1912.</p></div><div class="h-qa-row"><h3>Weihnachtsbibelverse</h3><p>Zur Geburt Jesu, für Karten und die Lesung am Heiligabend: <a href="/de/verses/christmas/">Weihnachtsbibelverse</a> aus der Lutherbibel 1912.</p></div><div class="h-qa-row"><h3>Bibelverse für Prüfungen</h3><p>Fürs Lernen, den Prüfungstag und das Warten auf das Ergebnis: <a href="/de/verses/exams/">Bibelverse für Prüfungen</a> aus der Lutherbibel 1912.</p></div><div class="h-qa-row"><h3>Bibelverse für Heilung</h3><p>Für Leib, Herz und Geist: <a href="/de/verses/healing/">Bibelverse für Heilung</a> aus der Lutherbibel 1912, mit einem kurzen Gebet.</p></div><div class="h-qa-row"><h3>Bibelverse zum neuen Jahr</h3><p>Für den Jahresbeginn 2027, für Karten und ein kurzes Gebet: <a href="/de/verses/new-year/">Bibelverse zum neuen Jahr</a> aus der Lutherbibel 1912.</p></div></div>
  </section>
"""
    elif code == "hi":
        verse_teaser = """
  <section class="h-sec" id="verse">
    <h2>साथ रखने योग्य बाइबल पद</h2>
    <div class="h-qa"><div class="h-qa-row"><h3>परीक्षा के लिए बाइबल पद</h3><p>पढ़ाई और परीक्षा से पहले शान्ति चाहिए? हमारी सूची <a href="/hi/verses/exams/">परीक्षा के लिए बाइबल पद और पढ़ाई से पहले</a> हिंदी इंडियन रिवाइज्ड वर्जन में तैयार है। ऐप में हर सुबह परमेश्वर का एक पत्र भी मिलता है।</p></div><div class="h-qa-row"><h3>नर्सों के लिए बाइबल पद</h3><p>लंबी शिफ्ट और थके हृदय के लिए: <a href="/hi/verses/nurses/">नर्सों के लिए बाइबल पद</a> हिंदी इंडियन रिवाइज्ड वर्जन में।</p></div></div>
  </section>
"""
    elif code == "fil":
        verse_teaser = """
  <section class="h-sec" id="verse">
    <h2>Mga talata sa Bibliya na madadala mo</h2>
    <div class="h-qa"><div class="h-qa-row"><h3>Mga talata para sa pagsusulit</h3><p>Kung kailangan mo ng kapayapaan bago mag-aral o bago ang pagsusulit, handa na ang aming talaan ng <a href="/fil/verses/exams/">mga talata sa Bibliya para sa pagsusulit at bago mag-aral</a> mula sa Ang Dating Biblia 1905. Sa app, may liham ng pag-ibig mula sa Diyos tuwing umaga.</p></div><div class="h-qa-row"><h3>Mga talata para sa mga nars</h3><p>Kung kailangan mo ng ginhawa bago o pagkatapos ng shift, handa na ang aming talaan ng <a href="/fil/verses/nurses/">mga talata sa Bibliya para sa mga nars at manggagawa sa kalusugan</a> mula sa Ang Dating Biblia 1905.</p></div><div class="h-qa-row"><h3>Mga talata para sa kaarawan</h3><p>Para sa kard at pagpapala: <a href="/fil/verses/birthday/">mga talata sa Bibliya para sa kaarawan</a> mula sa Ang Dating Biblia 1905, handa nang kopyahin.</p></div></div>
  </section>
"""
    elif code == "es":
        verse_teaser = """
  <section class="h-sec" id="verse">
    <h2>Versículos para llevar</h2>
    <div class="h-qa"><div class="h-qa-row"><h3>Versículos para cumpleaños</h3><p>Para tarjetas y bendiciones: <a href="/es/verses/birthday/">versículos bíblicos para cumpleaños</a> de la Reina Valera 1909, listos para copiar.</p></div></div>
  </section>
"""
    return f'''<!DOCTYPE html>
<html lang="{lang}"{' dir="rtl"' if rtl else ''}>
<head>
  <!-- Generated by tools/home/build.py from tools/home/strings/{code}.json. Edit those, not this file. -->
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-DMTL2JVXYQ"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){{dataLayer.push(arguments);}}
    gtag('js', new Date());
    gtag('config', 'G-DMTL2JVXYQ');
  </script>
  <title>{e(t["title"])}</title>
  <meta name="description" content="{e(t["meta_description"])}" />
  <link rel="canonical" href="{url}" />
{alternates}
  <link rel="stylesheet" href="/shared.css" />
  <link rel="stylesheet" href="/site.css">
  <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?{fonts}&display=swap">
  <link rel="stylesheet" href="/home.css">
  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{url}">
  <meta property="og:locale" content="{locale}">
  <meta property="og:title" content="{e(t["title"])}">
  <meta property="og:description" content="{e(t["meta_description"])}">
  <meta property="og:image" content="{BASE}/app-icon.png">
  <meta property="og:site_name" content="Jesus Forever Yours">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{e(t["title"])}">
  <meta name="twitter:description" content="{e(t["meta_description"])}">
  <meta name="twitter:image" content="{BASE}/app-icon.png">
  <meta name="apple-itunes-app" content="app-id=6758735416">
  <script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=2)}
  </script>
  <meta name="p:domain_verify" content="1184f538de9a34e84c5d82cf3ccbd1bf"/>
  <link rel="stylesheet" href="/brand.css">{script_css}
</head>
<body>
<header class="hd"><div class="hd-in"><a href="{path}" class="hd-logo"><img src="/logo-text.png" alt="Jesus Forever Yours" width="177" height="24"></a><nav aria-label="{e(t["nav_label"])}"><a href="{path}" aria-current="page">{e(t["nav_home"])}</a><a href="/digital">{e(t["nav_book"])}</a><a href="/verses/">{e(t["nav_verses"])}</a><a href="/contact">{e(t["nav_contact"])}</a></nav></div></header>
<main>
  <section class="h-hero" id="app">
    <div class="h-copy">
      <h1>{e(t["h1"])}</h1>
      <p class="h-lead">{e(t["lead"])}</p>
      {badges(t)}
      <p class="h-rating"><span class="h-stars" aria-hidden="true">★★★★★</span> <strong>{RATING}</strong> <span>· {RATING_COUNT} {e(t["rating_label"])}</span></p>
    </div>
    <div class="iph" role="img" aria-label="{e(t["phone_aria"])}">
      <span class="iph-btn iph-action"></span><span class="iph-btn iph-volup"></span><span class="iph-btn iph-voldn"></span><span class="iph-btn iph-side"></span><span class="iph-btn iph-cam"></span>
      <div class="iph-screen" aria-hidden="true">
        <div class="st-bg"></div>
        <div class="st-bars"><i><b class="b1"></b></i><i><b class="b2"></b></i><i><b class="b3"></b></i></div>
        <div class="st-slide st-letter">
          <p class="st-greet">My child,</p>
          <p class="st-body">I am the One who meets your every need. Even when the road ahead seems unclear, I am always making a way. I care for the birds. How much more will I care for you? Trust in My care, My timing, and My love.</p>
          <p class="st-close">Forever Yours,<br>Heavenly Father</p>
        </div>
        <div class="st-slide st-verse">
          <p class="st-label">Verse of the Day</p>
          <p class="st-vtext">&ldquo;The Lord is my shepherd; I have all that I need.&rdquo;</p>
          <p class="st-ref">Psalm 23:1</p>
        </div>
        <div class="st-slide st-prayer">
          <img class="st-hands" src="/images/icons/prayer-white.webp" alt="" width="160" height="160">
          <p class="st-ptext">Heavenly Father, thank You for meeting me right where I am today. Help me rest in Your care and receive Your peace one step at a time.</p>
          <p class="st-amenline">In Jesus Name<br>Amen.</p>
          <span class="st-amen"><svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 0c.6 3-3.9 4.9-3.9 9.2A3.9 3.9 0 0 0 6 13.1a3.9 3.9 0 0 0 3.9-3.9C9.9 6.6 8 5.2 7.6 3.4 7 4.9 6.6 5.6 5.8 6.1 6.6 4.2 6.8 2 6 0z" fill="#F08A24"/></svg>Amen</span>
        </div>
        <span class="iph-island"></span>
        <span class="iph-home"></span>
      </div>
    </div>
  </section>

  <section class="h-sec">
    <h2>{e(t["inside_h2"])}</h2>
    <div class="h-cards">{cards}</div>
  </section>

  <section class="h-sec" id="book">
    <div class="h-book">
      <img src="/book-cover-cut.webp" alt="{e(t["book_alt"])}" width="420" height="560" loading="lazy">
      <div><h2>{e(t["book_h2"])}</h2><p>{e(t["book_p"])}</p><a class="h-btn" href="/digital">{e(t["book_btn"])}</a></div>
    </div>
  </section>

  <section class="h-sec" id="questions">
    <h2>{e(t["qa_h2"])}</h2>
    <div class="h-qa">{qa}</div>
  </section>
{verse_teaser}
  <section class="h-end">
    <img src="/app-icon.png" alt="" width="64" height="64" class="h-end-ic">
    <h2>{e(t["end_h2"])}</h2>
    {badges(t)}
    <div class="h-letter">
      <form action="/.netlify/functions/subscribe" class="email-form" id="newsletterForm" method="POST">
        <input type="hidden" name="language" value="{code}" />
        <input type="hidden" name="referring_site" value="{url}" />
        <p class="hp-field" hidden aria-hidden="true"><label>Leave empty <input name="bot-field" tabindex="-1" autocomplete="off" /></label></p>
        <input type="email" id="emailInput" name="email" required autocomplete="email" placeholder="{e(t["email_placeholder"])}" aria-label="{e(t["email_placeholder"])}">
        <button type="submit" id="emailSubmit">{e(t["email_button"])}</button>
      </form>
      <p class="email-success" id="emailSuccess" hidden>{e(t["email_success"])}</p>
    </div>
  </section>
</main>
<footer class="jf"><div class="jf-in"><span>&copy; 2026 Rose Renuu LLC</span><nav aria-label="{e(t["footer_label"])}"><a href="/privacy">{e(t["footer_privacy"])}</a><a href="/terms">{e(t["footer_terms"])}</a><a href="https://instagram.com/jesusforeveryours" rel="noopener">Instagram</a><a href="mailto:support@jesusforeveryours.com">support@jesusforeveryours.com</a></nav></div>
<nav class="jf-lang" aria-label="{e(t["lang_label"])}">{lang_nav}</nav>
<p class="nlt-credit">Scripture quotations are taken from the Holy Bible, New Living Translation, copyright © 1996, 2004, 2015 by Tyndale House Foundation. Used by permission of Tyndale House Publishers, Carol Stream, Illinois 60188. All rights reserved.</p>
</footer>
<script>
  // Email signup -> Beehiiv via /.netlify/functions/subscribe
  (function () {{
    var form = document.getElementById('newsletterForm');
    var success = document.getElementById('emailSuccess');
    if (!form) return;
    if (/[?&]subscribed=1(?:&|$)/.test(location.search)) {{
      form.style.display = 'none';
      if (success) success.hidden = false;
    }}
    form.addEventListener('submit', function (e) {{
      var input = document.getElementById('emailInput');
      if (!input.checkValidity()) {{ e.preventDefault(); input.reportValidity(); return; }}
      if (!window.fetch) return;
      e.preventDefault();
      var btn = document.getElementById('emailSubmit');
      btn.disabled = true;
      fetch(form.action, {{
        method: 'POST',
        headers: {{ 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' }},
        body: new URLSearchParams(new FormData(form)).toString()
      }})
        .then(function (r) {{ return r.json().then(function (d) {{ return {{ ok: r.ok, d: d }}; }}, function () {{ throw new Error('HTTP ' + r.status); }}); }})
        .then(function (x) {{
          if (x.d && x.d.redirect) {{ window.location = x.d.redirect; return; }}
          if (x.ok && x.d && x.d.ok) {{ form.style.display = 'none'; if (success) success.hidden = false; return; }}
          throw new Error('subscribe failed');
        }})
        .catch(function () {{ btn.disabled = false; form.submit(); }});
    }});
  }})();
  // Pause the phone animation while it is off screen.
  (function () {{ var p = document.querySelector('.iph'); if (!p || !('IntersectionObserver' in window)) return; new IntersectionObserver(function (es) {{ p.classList.toggle('is-paused', !es[0].isIntersecting); }}).observe(p); }})();
</script>
</body>
</html>
'''


def main():
    en = json.loads((STRINGS / "en.json").read_text())
    only = set(sys.argv[1:])
    built, missing = [], []
    for code, hreflang, lang, locale, name, rtl in LANGS:
        if only and code not in only:
            continue
        f = STRINGS / f"{code}.json"
        if not f.exists():
            missing.append(code)
            continue
        t = json.loads(f.read_text())
        gaps = [k for k in en if k not in t]
        if gaps:
            sys.exit(f"{code}.json is missing keys: {gaps}")
        out = SITE / ("index.html" if code == "en" else f"{code}/index.html")
        out.write_text(page(code, hreflang, lang, locale, name, rtl, t))
        built.append(code)
    print("built:", " ".join(built))
    if missing:
        print("no strings yet:", " ".join(missing))


if __name__ == "__main__":
    main()
