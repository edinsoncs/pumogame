"""Ports the PumoPolis one-shot (prototypes/pumocman/pumopolis/) into the Next.js app.

Reads the prototype, never edits it, and writes:
  src/games/pumopolis/config.ts   tuning values (was config.js)
  src/games/pumopolis/pumopolis.css  styles scoped under .pp-root
  src/games/pumopolis/engine.ts   mount(root, nav) => cleanup
Run from the repo root: python3 tools/port/port_pumopolis.py
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from scope_css import scope  # noqa: E402

SRC = 'prototypes/pumocman/pumopolis'
OUT = 'src/games/pumopolis'
ASSETS = '/games/pumopolis/'
HEADER = '// Ported from prototypes/pumocman/pumopolis by tools/port/port_pumopolis.py; edit here, not there.\n'


def must(s, old, new, count=1):
    if old not in s:
        raise SystemExit('port_pumopolis: not found: ' + old[:80])
    return s.replace(old, new) if count == 0 else s.replace(old, new, count)


html = open(f'{SRC}/index.html', encoding='utf-8').read()
cfg = open(f'{SRC}/config.js', encoding='utf-8').read()
css = re.search(r'<style>(.*?)</style>', html, re.S).group(1)
body = re.search(r'<body>(.*?)<script src="config.js">', html, re.S).group(1)
js = re.search(r'<script>\n(.*?)</script>', html, re.S).group(1)

# ---- config ----
cfg = must(cfg, 'window.CONFIG = {', 'export const CONFIG: Record<string, any> = {')
cfg = HEADER + re.sub(r'^// PROTOTYPE - NOT FOR PRODUCTION\n', '', cfg)
open(f'{OUT}/config.ts', 'w', encoding='utf-8').write(cfg)

# ---- css ----
css = css.replace('url(assets/', 'url(' + ASSETS)
open(f'{OUT}/pumopolis.css', 'w', encoding='utf-8').write(
    '/* ' + HEADER[3:].strip() + ' */\n' + scope(css, '.pp-root'))

# ---- markup ----
body = body.replace('src="assets/', 'src="' + ASSETS)
body = body.replace('href="../index.html?scene=catalog"', 'href="/juegos" data-nav="/juegos"')

# ---- script ----
js = must(js, '// PROTOTYPE - NOT FOR PRODUCTION\n', '')
js = must(js, "'use strict';\nconst CONFIG = window.CONFIG;\n", '')
js = js.replace("'assets/", "'" + ASSETS).replace('`assets/', '`' + ASSETS).replace('"assets/', '"' + ASSETS)
js = must(js, 'const $ = s => document.querySelector(s);', 'const $ = s => root.querySelector(s);')
js = js.replace('document.querySelectorAll(', 'root.querySelectorAll(')
js = must(js, "document.addEventListener('click', e => {", "on(root, 'click', e => {\n  const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }")
js = must(js, "addEventListener('resize', () =>", "on(window, 'resize', () =>")
js = must(js, "addEventListener('keydown', e =>", "on(window, 'keydown', e =>")
js = must(js, "document.addEventListener('visibilitychange', () =>", "on(document, 'visibilitychange', () =>")
js = must(js, 'document.body.appendChild(c);', 'root.appendChild(c);')
js = must(js, "location.href = '../index.html?scene=catalog';", "nav.go('/juegos');")
js = js.replace("document.querySelector('", "root.querySelector('")

engine = HEADER + """// @ts-nocheck -- the engine came from a plain-JS prototype; it is not typed yet.
import { CONFIG } from './config';

const MARKUP = """ + '`' + body.replace('`', '\\`').replace('${', '\\${') + '`' + """;

/**
 * Mounts PumoPolis into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the turn loop, sound and every listener.
 */
export function mount(root, nav) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); offs.push(() => el.removeEventListener(type, fn, opts)); };

""" + '\n'.join(('  ' + l) if l.strip() else '' for l in js.rstrip().split('\n')) + """

  return () => {
    RUN++; if (pending) { try { pending.rej(STOP); } catch (e) { /* already settled */ } pending = null; }
    persist(); // SAVE.game already holds the last turn-boundary snapshot
    offs.forEach(f => f());
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    root.innerHTML = '';
  };
}
"""
open(f'{OUT}/engine.ts', 'w', encoding='utf-8').write(engine)
print('port_pumopolis: wrote', OUT)
