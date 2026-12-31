"""Build the Spencer app from src/.

  python src/build.py                       public build  -> index.html (no personal content; pack comes from the relay)
  python src/build.py --private PACK OUT    private build -> OUT with the pack (letters, names, dates) inlined
                                            (used for the private Claude artifact; never commit OUT to the public repo)
"""
import json, pathlib, sys
d = pathlib.Path(__file__).parent
ORDER = ["net.js", "arcade.js", "sfx.js", "icons.js", "meal.js", "kit3d.js", "hog3d.js", "solid.js", "sculpt.js", "critters.js", "friends.js", "things.js", "trees.js", "village.js", "landmarks.js", "train.js", "horsebody.js", "horse3d.js", "horsebook.js", "golf.js", "rideworld.js", "ride.js", "yard.js", "shows.js", "stablepics.js", "island.js", "islandworld.js", "freeride.js", "stable.js", "tilt.js", "stall.js", "salon.js", "theatre.js", "airmail.js", "bowlsim.js", "bowl.js", "fishbook.js", "fishing.js", "hogio.js", "school_nl.js", "school_bg.js", "school_de.js", "school_es.js", "school_fr.js", "schoolart.js", "school.js", "classics.js", "garden.js", "bath.js", "valley.js", "empire.js", "planetbook.js", "memory.js", "planet.js", "planetgame.js", "hills.js", "together.js", "live.js", "duel.js", "wordlist.js", "words.js", "mystcases.js", "mystart.js", "wordpics.js", "mystsolve.js", "myst.js", "homeslogic.js", "homeslevels.js", "homes.js", "mail.js", "openwhen.js", "world.js", "nature.js", "nightlight.js", "health.js", "visit.js", "opening.js", "weather.js", "sky.js", "newyear.js", "voicebox.js", "voiceboop.js", "backup.js", "diary.js", "questions.js", "question.js", "neighbour.js", "meadow.js", "find.js", "pwa.js", "cover.js", "shelf.js", "hold.js", "feel.js"]
CSP = '<meta http-equiv="Content-Security-Policy" content="script-src \'self\' \'unsafe-inline\'; worker-src \'self\' blob:; object-src \'none\'; base-uri \'self\'">'   # v0.8.6: code only from our own site (the app holds a password)
HEAD = ('<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" media="(prefers-color-scheme: light)" content="#e9efd9"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#10170f">'
        '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'
        '<link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">'
        '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">')
core = (d / "core.html").read_text(encoding="utf-8")
art = (d / "art.js").read_text(encoding="utf-8")      # v0.9.0: the drawings, before the core script that uses them
assert core.count("<script>\n{\n") == 1; core = core.replace("<script>\n{\n", f"<script>\n{art}</script>\n<script>\n{{\n")
js = "".join(f"<script>\n{(d / n).read_text(encoding='utf-8')}</script>\n" for n in ORDER if (d / n).exists())
assert core.count("</body>") == 1 and core.count("</head>") == 1 and core.count("/*@PACK*/null/*@END*/") == 1
# v0.5: the release (sw.js VERSION) goes into the page, so the app can say "updated" and show its version in Settings
import re as _re
VER = _re.search(r'const VERSION = "([^"]+)"', (d.parent / "sw.js").read_text(encoding="utf-8")).group(1)
private = len(sys.argv) >= 4 and sys.argv[1] == "--private"
html = (core if private else core.replace("<title>", CSP + "<title>", 1)).replace("</head>", HEAD + f'<script>window.APP_VERSION = "{VER}";</script>' + "</head>").replace("</body>", js + "</body>")
if private:
    html = html.replace("lib/three-r128.min.js", "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js")   # a single file has no lib folder next to it
    pack = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8"))
    html = html.replace("/*@PACK*/null/*@END*/", json.dumps(pack, ensure_ascii=False).replace("</", "<\\/"))
    out = pathlib.Path(sys.argv[3])
else:
    import re; ids = re.findall(r'<symbol id="([^"]+)"', html); dup = sorted({i for i in ids if ids.count(i) > 1}); assert not dup, f"two icons with one name: {dup}"      # v0.9.1: the food bowl showed a bowling ball
    for bad in ("Kalina", "Smolyan", "09/08/2026", "2026-08-09"):      # the public build must stay personal-free
        assert bad not in html, f"personal content in the public build: {bad}"
    for bad in ("unpkg.com", "cdnjs.", "jsdelivr", "googleapis.com", "gstatic.com"):    # nothing loaded from another site
        assert bad not in html, f"outside file in the public build: {bad}"
    for f in _re.findall(r'(?:lib|fonts)/[\w.-]+\.(?:js|woff2)', html):
        assert (d.parent / f).exists() and f in (d.parent / "sw.js").read_text(encoding="utf-8"), f"missing file or not in sw.js: {f}"
    out = d.parent / "index.html"
out.write_text(html, encoding="utf-8")
print("built", out, len(html), "bytes")
