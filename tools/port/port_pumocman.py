"""Ports the PumocMan one-shot (prototypes/pumocman/) into the Next.js app.

Reads the prototype, never edits it, and writes:
  src/games/pumocman/config.ts     tuning values (was config.js)
  src/games/pumocman/pumocman.css  canvas + in-game ranking styles, scoped under .pm-root
  src/games/pumocman/engine.ts     mount(root, nav) => cleanup
The home and the catalog are React pages now (/ and /juegos), so the engine starts on its own
title screen and leaves for /juegos where it used to show the catalog.
Run from the repo root: python3 tools/port/port_pumocman.py
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from scope_css import scope  # noqa: E402

SRC = 'prototypes/pumocman'
OUT = 'src/games/pumocman'
ASSETS = '/games/pumocman/'
HEADER = '// Ported from prototypes/pumocman by tools/port/port_pumocman.py; edit here, not there.\n'


def must(s, old, new, count=1):
    if old not in s:
        raise SystemExit('port_pumocman: not found: ' + old[:90])
    return s.replace(old, new) if count == 0 else s.replace(old, new, count)


html = open(f'{SRC}/index.html', encoding='utf-8').read()
cfg = open(f'{SRC}/config.js', encoding='utf-8').read()
style = re.search(r'<style>(.*?)</style>', html, re.S).group(1)
js = re.search(r"<script>\n'use strict';\n(.*?)</script>", html, re.S).group(1)

# ---- config ----
cfg = must(cfg, 'window.CONFIG = {', 'export const CONFIG: Record<string, any> = {')
cfg = HEADER + re.sub(r'^// PROTOTYPE - NOT FOR PRODUCTION\n', '', cfg)
os.makedirs(OUT, exist_ok=True)
open(f'{OUT}/config.ts', 'w', encoding='utf-8').write(cfg)

# ---- css: the page base and the ranking overlay; the catalog's rules moved to /juegos ----
base, rest = style.split('/* ---- PUMO GAMES catalog', 1)
ranking = '/* ---- Ranking with photos' + rest.split('/* ---- Ranking with photos', 1)[1]
base = base.replace('height: 100%; background: #f1f0f4; overflow: hidden; touch-action: none;', 'background: #f1f0f4; overflow: hidden; touch-action: none;')
open(f'{OUT}/pumocman.css', 'w', encoding='utf-8').write(
    '/* ' + HEADER[3:].strip() + ' */\n' + scope(base + ranking, '.pm-root'))

# ---- script ----
start = js.index("// The catalog pack's order and genres")  # keep ICON/svg: the canvas draws them too
end = js.index('// ---- Ranking with photos')
js = js[:start] + js[end:]                       # the catalog is the /juegos page now
js = must(js, "const canvas = document.getElementById('game');", "const canvas = root.querySelector('#game');")
js = must(js, "const rk = document.getElementById('rk'), rkFile = document.getElementById('rk-file');",
          "const rk = root.querySelector('#rk'), rkFile = root.querySelector('#rk-file');")
js = re.sub(r"(^|[;{}] |\n)addEventListener\(", r"\1on(window, ", js)
js = js.replace('canvas.addEventListener(', 'on(canvas, ')
js = js.replace('document.addEventListener(', 'on(document, ')
js = js.replace('(assets/home/)', '(public' + ASSETS + 'home/)').replace("`assets/", '`' + ASSETS).replace("'assets/", "'" + ASSETS)
js = js.replace("scene = 'catalog'", "leaveTo('/juegos')")
js = js.replace('catPlay()', 'void 0')
js = must(js, "  catSync(); rkSync();", "  rkSync();")
js = must(js, "document.body.style.background = pageBg;", "root.style.background = pageBg;")
js = must(js, "document.body.appendChild(a); a.click(); a.remove();", "root.appendChild(a); a.click(); a.remove();")
js = must(js, "function frame() { tick(); requestAnimationFrame(frame); }",
          "function frame() { if (dead) return; tick(); rafId = requestAnimationFrame(frame); }")
js = must(js, "scene = params.get('scene') || 'intro';", "scene = opts.start || 'title'; // 'intro' is the home at /, the catalog is the /juegos route")
js = must(js, "else { requestAnimationFrame(frame); setInterval(timer, 50); }",
          "else { rafId = requestAnimationFrame(frame); timerId = setInterval(timer, 50); }")
js = must(js, "scene = opts.start || 'title';", "if (opts.start === 'ranking') openRanking('route'); else scene = opts.start || 'title';")
js = must(js, "else if (act === 'again') { rkStopCamera(); lockLandscape();",
          "else if (act === 'again') { rkStopCamera(); if (rkBack === 'route') { leaveTo('/juegos/pumocman'); return; } lockLandscape();")
js = must(js, "else if (act === 'back') { rkStopCamera(); scene =",
          "else if (act === 'back') { rkStopCamera(); if (rkBack === 'route') { leaveTo('/juegos'); return; } scene =")
left = [m for m in re.findall(r"assets/|getElementById|document\.body|catSync|catCovers|\bcat\.", js)]
if left:
    raise SystemExit('port_pumocman: leftovers: ' + ', '.join(sorted(set(left))))

markup = ('<canvas id="game"></canvas>\n<div id="rk" aria-label="Ranking PumocMan"></div>\n'
          '<input id="rk-file" type="file" accept="image/*" capture="user" hidden>')

engine = HEADER + """// @ts-nocheck -- the engine came from a plain-JS prototype; it is not typed yet.
import { CONFIG } from './config';

/**
 * Mounts PumocMan into root: its title screen, the game, and the ranking-with-photo overlay.
 * nav.go(path) leaves for another route (the catalog is /juegos). opts.start 'intro' shows only the
 * PUMO GAMES home animation (the / route), whose button leads to /juegos; 'ranking' shows only the
 * ranking (the /ranking route). Returns a cleanup that stops
 * the loop, the timer, sound, the camera and every listener.
 */
export function mount(root, nav, opts = {}) {
  root.innerHTML = `""" + markup + """`;
  const offs = [];
  let dead = false, rafId = 0, timerId = 0, leaving = false;
  /** Leaves for another route once, however many frames ask. */
  const leaveTo = path => { if (leaving) return; leaving = true; nav.go(path); };
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); offs.push(() => el.removeEventListener(type, fn, opts)); };

""" + '\n'.join(('  ' + l) if l.strip() else '' for l in js.rstrip().split('\n')) + """

  return () => {
    dead = true; cancelAnimationFrame(rafId); clearInterval(timerId);
    try { rkStopCamera(); } catch (e) { /* no camera */ }
    try { persist(); } catch (e) { /* storage blocked */ }
    offs.forEach(f => f());
    if (audio) { try { audio.ac.close(); } catch (e) { /* closed */ } }
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    if (window.game) delete window.game;
    root.innerHTML = ''; root.style.background = '';
  };
}
"""
open(f'{OUT}/engine.ts', 'w', encoding='utf-8').write(engine)
print('port_pumocman: wrote', OUT)
