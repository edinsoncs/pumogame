// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// PumocMan 3D: the maze game of src/games/pumocman in Three.js. Same rules, scores, modes and save
// (localStorage 'pumocman.save', shared with the 2D engine that still serves / and /ranking), plus
// eight themed mazes, a boss every 4th level, six ingredient powers and two camera views.
// Every model is built in code; every sound is synthesized.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG, MAZES, THEMES } from './config';

const COLS = 19, ROWS = 21;
const DOOR = { x: 9, y: 8 }, EXIT = { x: 9, y: 7 }, HOME = { x: 9, y: 9 }, START = { x: 9, y: 15 };
const HOUSE = { x0: 6, x1: 12, y0: 8, y1: 10 };
const DIRS = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }]; // up, left, down, right
const KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowLeft: 1, KeyA: 1, ArrowDown: 2, KeyS: 2, ArrowRight: 3, KeyD: 3 };
const ING = [['queso', 'Queso'], ['tomate', 'Tomate'], ['pina', 'Piña'], ['pimiento_rojo', 'Pimiento rojo'], ['bacon', 'Bacon'], ['aceituna_negra', 'Aceituna negra'],
  ['champinon', 'Champiñón'], ['jamon', 'Jamón'], ['huevo', 'Huevo'], ['pimiento_verde', 'Pimiento verde'], ['pepperoni', 'Pepperoni'], ['cebolla', 'Cebolla'],
  ['atun', 'Atún'], ['chile', 'Chile'], ['roquefort', 'Roquefort'], ['albahaca', 'Albahaca']].map(([id, name]) => ({ id, name }));
const ING_COL = { queso: '#ffcc22', tomate: '#ff3b3b', pina: '#ffd23a', pimiento_rojo: '#ff2a2a', bacon: '#ff4d6a', aceituna_negra: '#8a8aa0', champinon: '#e8d2b0', jamon: '#ff8fa8',
  huevo: '#fff2c0', pimiento_verde: '#4ad15a', pepperoni: '#e0352a', cebolla: '#d9a8ff', atun: '#f0b8a0', chile: '#ff4a1a', roquefort: '#bfe0ff', albahaca: '#3fd060' };
/** The six ingredient powers: what the chip says and its colour. */
const POWERS = {
  chile: { name: '¡Turbo picante!', tip: 'Corre más rápido', col: '#ff4a1a' },
  queso: { name: '¡Queso pegajoso!', tip: 'Frena a las verduras', col: '#ffcc22' },
  champinon: { name: '¡Pumo gigante!', tip: 'Aplasta a las verduras', col: '#ffb37a' },
  pina: { name: '¡Imán de piña!', tip: 'Atrae los ingredientes', col: '#ffe14a' },
  aceituna_negra: { name: '¡Escudo!', tip: 'Aguanta un golpe', col: '#9ad0ff' },
  albahaca: { name: '¡Vida extra!', tip: 'Una vida más', col: '#3fd060' },
};
const VEGGIES = [
  { name: 'Bruno el Brócoli', kind: 'broccoli', corner: { x: COLS + 2, y: -3 } },
  { name: 'Zana la Zanahoria', kind: 'carrot', corner: { x: -3, y: -3 } },
  { name: 'Bere la Berenjena', kind: 'eggplant', corner: { x: COLS + 2, y: ROWS + 2 } },
  { name: 'Coli la Coliflor', kind: 'cauliflower', corner: { x: -3, y: ROWS + 2 } },
];
const RK_GROUPS = [{ id: 'ninos', name: 'Niños', sub: 'hasta 12' }, { id: 'jovenes', name: 'Jóvenes', sub: '13 a 17' }, { id: 'adultos', name: 'Adultos', sub: '18 o más' }];
const RK_HERO = '/games/pumocman/home/purple_hero.webp';
const HOME_ART = '/games/pumocman/home/', ING_ART = '/games/pumocman/pumocman/ingredients/';
const ICON = {
  pause: 'M6 4h4v16H6zm8 0h4v16h-4z',
  sound: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z',
  mute: 'M3 9v6h4l5 5V4L7 9H3zm18.4-.6L20 7l-2.5 2.5L15 7l-1.4 1.4 2.5 2.6-2.5 2.5L15 15l2.5-2.5L20 15l1.4-1.5-2.5-2.5z',
  cam: 'M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z',
  star: 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z',
  heart: 'M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6.3 5.4 5.4 0 0 1 21.3 12C19 16.4 12 21 12 21z',
  lock: 'M6 10V8a6 6 0 0 1 12 0v2h1v11H5V10h1zm2 0h8V8a4 4 0 0 0-8 0v2z',
  bolt: 'M13 2L4 14h6l-1 8 9-12h-6z',
};
const svg = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const ingImg = id => `<img src="${ING_ART}${id}.webp" alt="">`;

const MARKUP = `
<div class="stage"></div>
<div class="hud">
  <div class="top">
    <button class="ib" data-a="pause" aria-label="Pausa">${svg('pause')}</button>
    <div class="stat"><small>Puntos</small><b class="score">0</b></div>
    <div class="stat mid"><small class="lvname">Nivel 1</small><b class="lives"></b></div>
    <div class="stat rec"><small>Récord</small><b class="bestv">0</b></div>
    <button class="ib" data-a="cam" aria-label="Cambiar vista">${svg('cam')}</button>
    <button class="ib mute" data-a="mute" aria-label="Silenciar"></button>
  </div>
  <div class="order"><span class="signature"><img class="emb" src="${HOME_ART}emblem.webp" alt="">PUMO</span><span class="otitle">Tu pizza</span><div class="oslots"></div><span class="opz"></span></div>
  <div class="chips">
    <div class="chip pizza"><img src="${HOME_ART}pizza_whole_top.webp" alt=""><div><b>¡Poder pizza!</b><i><u></u></i></div></div>
    <div class="chip pw"><img alt=""><div><b></b><small></small><i><u></u></i></div></div>
  </div>
  <div class="banner"><b></b><span></span></div>
  <div class="count"></div>
  <div class="pops"></div>
  <div class="dpad" aria-label="Cruceta">
    <button data-d="0" aria-label="Arriba">▲</button><button data-d="1" aria-label="Izquierda">\uE66A</button>
    <button data-d="3" aria-label="Derecha">\uE675</button><button data-d="2" aria-label="Abajo">▼</button>
  </div>
  <button class="turbo" data-a="turbo" aria-label="Turbo">${svg('bolt')}<span>Turbo</span><i></i></button>
</div>
<div class="scr" data-s="title">
  <div class="tbar"><button class="pill" data-a="juegos" aria-label="Volver a PUMO GAMES">← Juegos</button><button class="ib mute" data-a="mute" aria-label="Silenciar"></button></div>
  <div class="tbox">
    <span class="signature"><img class="brand" src="${HOME_ART}emblem.webp" alt="">PUMO</span>
    <h1 class="logo">Pumoc<b>Man</b> <i>3D</i></h1>
    <p class="pitch">Come los ingredientes, arma tu pizza y escapa de las verduras gruñonas.</p>
    <div class="modes" role="group" aria-label="Modo">
      <button class="mode" data-a="mode-kids"><b>Peques</b><small>5 vidas · más fácil</small></button>
      <button class="mode" data-a="mode-normal"><b>Normal</b><small>3 vidas</small></button>
    </div>
    <button class="big" data-a="play">Jugar</button>
    <div class="row">
      <button class="btn" data-a="levels">Niveles</button>
      <button class="btn" data-a="how">¿Cómo se juega?</button>
      <button class="btn" data-a="ranking">Ranking</button>
    </div>
    <p class="rec2">Récord: <b class="bestv">0</b></p>
  </div>
</div>
<div class="scr" data-s="levels">
  <div class="tbar"><button class="pill" data-a="back">← Volver</button></div>
  <div class="tbox wide"><h2>Elige una pizzería</h2><div class="lvgrid"></div><p class="hint2">Tres estrellas: termina el nivel sin perder vidas.</p></div>
</div>
<div class="scr" data-s="how">
  <div class="tbar"><button class="pill" data-a="back">← Volver</button></div>
  <div class="tbox wide"><h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><span class="pic"><img src="${HOME_ART}purple_hero.webp" alt=""></span><div><b>Mueve a Pumo</b>Desliza el dedo o usa las flechas. Gira antes de la esquina: Pumo lo recuerda.</div></li>
      <li><span class="pic">${ingImg('tomate')}${ingImg('queso')}</span><div><b>Come todo</b>Los que brillan son los de «Tu pizza». ¡Complétala para un gran premio!</div></li>
      <li><span class="pic"><img src="${HOME_ART}broccoli.webp" alt=""><img src="${HOME_ART}carrot.webp" alt=""></span><div><b>Huye de las verduras</b>Si te tocan, pierdes una vida.</div></li>
      <li><span class="pic"><img src="${HOME_ART}pizza_whole_top.webp" alt=""></span><div><b>Pizza grande = poder</b>Las verduras se asustan: ¡empújalas para ganar puntos!</div></li>
      <li><span class="pic six">${['chile', 'queso', 'champinon', 'pina', 'aceituna_negra', 'albahaca'].map(ingImg).join('')}</span><div><b>Ingredientes mágicos</b>Chile: turbo · Queso: frena · Champiñón: gigante · Piña: imán · Aceituna: escudo · Albahaca: vida</div></li>
    </ol>
    <button class="big" data-a="play">Jugar</button>
  </div>
</div>
<div class="modal"><div class="card"></div></div>
<div class="rk" aria-label="Ranking PumocMan"></div>
<input class="rk-file" type="file" accept="image/*" capture="user" hidden>
<div class="flash"></div>`;

/** Checks one maze: size, mirror symmetry, every crumb reachable, no dead ends, tunnels open on both sides. */
export function validateMaze(rows) {
  const errs = [];
  if (!rows || rows.length !== ROWS || rows.some(r => r.length !== COLS)) return { ok: false, errs: ['size'], crumbs: 0, tunnels: [] };
  const open = (x, y) => { if (y < 0 || y >= ROWS) return false; const t = rows[y][((x % COLS) + COLS) % COLS]; return t !== '#' && t !== 'K' && t !== '-'; };
  if (!open(START.x, START.y)) errs.push('start');
  if (rows[DOOR.y][DOOR.x] !== '-' || rows[HOME.y][HOME.x] !== 'K' || !open(EXIT.x, EXIT.y)) errs.push('kitchen');
  const seen = new Uint8Array(COLS * ROWS), q = [START.x, START.y]; seen[START.y * COLS + START.x] = 1;
  for (let i = 0; i < q.length; i += 2) for (const d of DIRS) {
    const nx = ((q[i] + d.x) % COLS + COLS) % COLS, ny = q[i + 1] + d.y;
    if (open(nx, ny) && !seen[ny * COLS + nx]) { seen[ny * COLS + nx] = 1; q.push(nx, ny); }
  }
  let crumbs = 0; const tunnels = [];
  for (let y = 0; y < ROWS; y++) {
    if (open(0, y) !== open(COLS - 1, y)) errs.push('tunnel ' + y); else if (open(0, y)) tunnels.push(y);
    for (let x = 0; x < COLS; x++) {
      const t = rows[y][x];
      if (t !== rows[y][COLS - 1 - x]) errs.push(`mirror ${x},${y}`);
      if ((y === 0 || y === ROWS - 1) && t !== '#') errs.push(`border ${x},${y}`);
      if (!open(x, y)) continue;
      if (t === '.' || t === 'o') crumbs++;
      if (!seen[y * COLS + x]) errs.push(`unreachable ${x},${y}`);
      if (DIRS.filter(d => open(x + d.x, y + d.y)).length < 2) errs.push(`dead end ${x},${y}`);
    }
  }
  if (!crumbs) errs.push('empty');
  return { ok: !errs.length, errs, crumbs, tunnels };
}

/**
 * Mounts PumocMan 3D into root. nav.go(path) leaves for another route (the catalog is /juegos, the
 * ranking list is /ranking). Returns the cleanup.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels. */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  let dead = false, leaving = false;
  /** Leaves for another route once. */
  const leaveTo = path => { if (leaving) return; leaving = true; flush(); nav.go(path); };

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2, STEP = 1 / 60;
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- Randomness: gameplay through rng(); effects through fxr() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = Number(params.get('seed')) || CONFIG.seed;
  let rng = makeRng(SEED);
  const fxr = makeRng(SEED * 7919 + 13);

  // ---- Mazes: checked once, here ----
  const MAZE_REPORT = MAZES.map(validateMaze);
  MAZE_REPORT.forEach((r, i) => { if (!r.ok) console.warn(`PumocMan 3D: el laberinto ${i + 1} no es válido`, r.errs.slice(0, 6)); });
  const GOOD = MAZES.map((m, i) => i).filter(i => MAZE_REPORT[i].ok);
  /** The maze of a level; a maze that failed its check is never played. */
  const mazeOf = level => { const i = (level - 1) % MAZES.length; return MAZE_REPORT[i].ok ? i : (GOOD[0] ?? 0); };

  // ---- Save: the same localStorage entry as the 2D engine; unknown fields are kept as they are ----
  const SAVE_KEY = 'pumocman.save';
  function loadSave() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { s = null; }
    if (!s || s.v !== 1) {
      s = { v: 1, best: 0, coins: 0, difficulty: 'normal', muted: false, profile: { name: '', group: '' }, ranking: [], stats: { games: 0, pizzas: 0, slices: 0 } };
      try { s.best = Number(localStorage.getItem('pumocman.best')) || 0; s.coins = Number(localStorage.getItem('pumocman.coins')) || 0; } catch (e) { /* no storage */ }
    }
    s.ranking = Array.isArray(s.ranking) ? s.ranking : []; s.profile = s.profile || { name: '', group: '' }; s.stats = s.stats || { games: 0, pizzas: 0, slices: 0 };
    const l = s.levels3d && typeof s.levels3d === 'object' ? s.levels3d : {};
    s.levels3d = { ...l, unlocked: Math.max(1, Math.min(MAZES.length, l.unlocked | 0)), stars: Array.isArray(l.stars) ? l.stars : [] };
    return s;
  }
  const SAVE = loadSave();
  let difficulty = SAVE.difficulty === 'kids' ? 'kids' : 'normal', best = SAVE.best || 0, coins = SAVE.coins || 0, muted = !!SAVE.muted;
  let dirty = false, dirtyT = 0;
  /** Writes the save. If the device is full, the lowest scores (and their photos) go first, as in the 2D game. */
  function persist() {
    SAVE.best = best; SAVE.coins = coins; SAVE.difficulty = difficulty; SAVE.muted = muted; dirty = false; dirtyT = 0;
    for (let tries = 0; tries < 200; tries++) {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); return true; } catch (e) {
        if (!SAVE.ranking.length) return false;
        let lo = 0; SAVE.ranking.forEach((r, j) => { if (r.score < SAVE.ranking[lo].score) lo = j; });
        SAVE.ranking.splice(lo, 1);
      }
    }
    return false;
  }
  /** Coins and the record change many times a second: they are written at most every two seconds. */
  const touch = () => { dirty = true; };
  const flush = () => { if (dirty) persist(); };
  const kids = () => difficulty === 'kids';

  // ---- Sound (synthesized) ----
  let AC = null, master = null, musicBus = null, noiseBuf = null;
  function startAudio() {
    if (dead) return;
    if (!AC) {
      try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; return; }
      master = AC.createGain(); master.gain.value = muted ? 0 : tune.volume; master.connect(AC.destination);
      musicBus = AC.createGain(); musicBus.gain.value = tune.music_volume; musicBus.connect(master);
    }
    if (AC.state === 'suspended') AC.resume().catch(() => {});
  }
  function voice({ type = 'square', f0 = 440, f1 = null, dur = 0.15, vol = 0.25, delay = 0, bus = null }) {
    if (!AC || muted) return;
    const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g).connect(bus || master); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise({ dur = 0.1, vol = 0.2, delay = 0, freq = 1200, q = 1, type = 'bandpass' }) {
    if (!AC || muted) return;
    if (!noiseBuf) { const n = AC.sampleRate; noiseBuf = AC.createBuffer(1, n, AC.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = fxr() * 2 - 1; }
    const t0 = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    s.connect(f).connect(g).connect(master); s.start(t0, fxr() * 0.5); s.stop(t0 + dur + 0.02);
  }
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // major pentatonic steps
  const hz = semis => 261.63 * Math.pow(2, semis / 12);
  const sfx = {
    nam(combo) { const b = hz(SCALE[combo % SCALE.length] + 5); voice({ type: 'triangle', f0: b * 1.25, f1: b * 0.8, dur: 0.07, vol: 0.2 }); voice({ type: 'square', f0: b * 0.6, f1: b * 0.45, dur: 0.06, vol: 0.05, delay: 0.05 }); },
    burp() { voice({ type: 'sawtooth', f0: 120, f1: 68, dur: 0.5, vol: 0.26 }); voice({ type: 'square', f0: 90, f1: 55, dur: 0.45, vol: 0.1 }); noise({ dur: 0.25, vol: 0.06, freq: 400, type: 'lowpass' }); },
    boing(chain) { const k = 1 + chain * 0.25; voice({ type: 'sine', f0: 160 * k, f1: 760 * k, dur: 0.32, vol: 0.32 }); voice({ type: 'triangle', f0: 320 * k, f1: 1500 * k, dur: 0.22, vol: 0.12, delay: 0.04 }); },
    oops() { voice({ type: 'sawtooth', f0: 170, f1: 85, dur: 0.7, vol: 0.24 }); voice({ type: 'sine', f0: 1100, f1: 260, dur: 0.9, vol: 0.2, delay: 0.7 }); voice({ type: 'sine', f0: 200, f1: 120, dur: 0.12, vol: 0.28, delay: 1.65 }); },
    giggle(delay = 0) { for (let i = 0; i < 5; i++) voice({ type: 'sine', f0: 1050 - i * 60, f1: 1450 - i * 60, dur: 0.07, vol: 0.16, delay: delay + i * 0.11 }); },
    jingle() { const m = [0, 4, 7, 12, 9, 7, 9, 16], d = [0.14, 0.14, 0.14, 0.28, 0.14, 0.14, 0.14, 0.42]; let t = 0; m.forEach((s, i) => { voice({ type: 'square', f0: hz(s + 12), dur: d[i] * 0.95, vol: 0.1, delay: t }); voice({ type: 'triangle', f0: hz(s - 12 + (i % 2 ? 7 : 0)), dur: d[i] * 0.9, vol: 0.16, delay: t }); t += d[i]; }); },
    fanfare() { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => voice({ type: 'square', f0: hz(s + 12), dur: 0.16, vol: 0.1, delay: i * 0.09 })); sfx.giggle(0.75); },
    extraLife() { [12, 16, 19, 24, 28].forEach((s, i) => voice({ type: 'triangle', f0: hz(s + 12), dur: 0.12, vol: 0.2, delay: i * 0.07 })); },
    grr() { voice({ type: 'sawtooth', f0: 95, f1: 75, dur: 0.22, vol: 0.1 }); },
    homePop() { voice({ type: 'sine', f0: 400, f1: 900, dur: 0.1, vol: 0.12 }); },
    select() { voice({ type: 'triangle', f0: 660, f1: 990, dur: 0.08, vol: 0.16 }); },
    turbo() { noise({ dur: 0.35, vol: 0.14, freq: 1800, q: 0.7 }); voice({ type: 'sawtooth', f0: 220, f1: 900, dur: 0.28, vol: 0.08 }); },
    power() { [0, 7, 12, 19].forEach((s, i) => voice({ type: 'square', f0: hz(s + 12), f1: hz(s + 14), dur: 0.1, vol: 0.12, delay: i * 0.06 })); },
    tick(i) { voice({ type: 'triangle', f0: i ? 520 : 1040, dur: i ? 0.12 : 0.3, vol: 0.2 }); },
    warn() { for (let i = 0; i < 3; i++) voice({ type: 'square', f0: 880, f1: 660, dur: 0.12, vol: 0.12, delay: i * 0.2 }); },
    crash() { noise({ dur: 0.5, vol: 0.4, freq: 300, type: 'lowpass' }); voice({ type: 'sine', f0: 110, f1: 40, dur: 0.4, vol: 0.4 }); },
    shield() { voice({ type: 'sine', f0: 1400, f1: 500, dur: 0.3, vol: 0.2 }); noise({ dur: 0.2, vol: 0.15, freq: 3000, type: 'highpass' }); },
    splat() { noise({ dur: 0.1, vol: 0.1, freq: 500, type: 'lowpass' }); },
    star(i) { voice({ type: 'triangle', f0: 880 * Math.pow(1.26, i), dur: 0.25, vol: 0.2 }); },
  };
  function setMuted(m, save = true) {
    muted = m; if (save) persist();
    if (master) master.gain.value = m ? 0 : tune.volume;
    root.querySelectorAll('.mute').forEach(b => { b.innerHTML = svg(m ? 'mute' : 'sound'); b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }
  const vib = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not here */ } };
  // Music: the game's bouncy loop, scheduled a little ahead on the audio clock; faster under the big pizza.
  const TUNE_A = { mel: [7, null, 9, 7, 4, null, 2, 4, 7, null, 12, 9, 7, null, null, null, 4, null, 7, 4, 2, null, 0, 2, 4, null, 2, null, 0, null, null, null], bass: [0, 7, 0, 7, 5, 12, 5, 12, 9, 16, 9, 16, 7, 14, 7, 14] };
  const TUNE_B = { mel: [12, 16, 19, 16, 12, 16, 19, 24], bass: [0, 0, 7, 7] };
  let beat = 0, nextNote = 0;
  function music() {
    if (!AC || muted || scene !== 'play' || paused || !G || G.phase === 'dying') { nextNote = 0; return; }
    if (!nextNote || nextNote < AC.currentTime - 0.3) nextNote = AC.currentTime + 0.05;
    const powered = G.power > 0, len = powered ? 0.11 : 0.16, tn = powered ? TUNE_B : TUNE_A;
    while (nextNote < AC.currentTime + 0.12) {
      const delay = nextNote - AC.currentTime, m = tn.mel[beat % tn.mel.length];
      if (m !== null) voice({ type: powered ? 'square' : 'triangle', f0: hz(m + 12), dur: len * 0.9, vol: powered ? 0.1 : 0.16, bus: musicBus, delay });
      if (beat % 2 === 0) voice({ type: 'triangle', f0: hz(tn.bass[(beat / 2) % tn.bass.length] - 24), dur: len * 1.6, vol: 0.28, bus: musicBus, delay });
      beat++; nextNote += len;
    }
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), hud: $('.hud'), score: $('.score'), lives: $('.lives'), lvname: $('.lvname'), oslots: $('.oslots'), opz: $('.opz'),
    chipPizza: $('.chip.pizza'), chipPw: $('.chip.pw'), banner: $('.banner'), count: $('.count'), pops: $('.pops'), dpad: $('.dpad'), turbo: $('.turbo'),
    modal: $('.modal'), card: $('.card'), rk: $('.rk'), rkFile: $('.rk-file'), flash: $('.flash'), lvgrid: $('.lvgrid'),
  };
  let scene = 'title', paused = false, G = null, L = null, lastStart = 1;
  // On tall phones the whole maze is small, so the close view is the default there until the player picks one.
  let view = SAVE.view3d ? (SAVE.view3d === 'chase' ? 'chase' : 'top') : (window.innerHeight > window.innerWidth * 1.3 ? 'chase' : 'top'), dpadOn = SAVE.dpad3d ?? root.hasAttribute('data-touch');
  function show(name) {
    scene = name; root.dataset.scr = name;
    root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name));
    E.rk.classList.toggle('on', name === 'save');
    if (name !== 'save') rkStopCamera();
  }
  function openModal(html, cls = '') { E.card.className = 'card ' + cls; E.card.innerHTML = html; E.modal.classList.add('on'); }
  function closeModal() { E.modal.classList.remove('on'); }

  // =====================================================================================
  // Three.js: renderer, scene, shared resources
  // =====================================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tune.max_dpr, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'cv';
  E.stage.appendChild(canvas);

  const scene3 = new THREE.Scene();
  scene3.background = new THREE.Color('#1b0848');
  const camera = new THREE.PerspectiveCamera(tune.cam_fov, 1, 0.5, 120);
  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  { const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment(); const rt = track(pmrem.fromScene(room, 0.04)); room.dispose(); pmrem.dispose(); scene3.environment = rt.texture; scene3.environmentIntensity = 0.3; }
  const std = (color, roughness = 0.6, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const basic = (color, extra = {}) => track(new THREE.MeshBasicMaterial({ color, ...extra }));
  const geo = g => track(g);
  function mesh(g, m, cast = true, recv = false) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (draw) draw(g, w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { c, g };
    return t;
  }
  const WX = x => x - (COLS - 1) / 2, WZ = y => y - (ROWS - 1) / 2;

  // ---- Lights: one with shadows ----
  const hemi = new THREE.HemisphereLight('#fff2dc', '#3a2460', 1.15); scene3.add(hemi);
  const key = new THREE.DirectionalLight('#fff0db', 2.3);
  key.position.set(7, 16, 6); key.castShadow = true;
  key.shadow.mapSize.set(tune.shadow_size, tune.shadow_size);
  key.shadow.camera.near = 2; key.shadow.camera.far = 40;
  key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 13; key.shadow.camera.bottom = -13;
  key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
  scene3.add(key, key.target);

  // ---- Floor and walls ----
  const ground = mesh(geo(new THREE.PlaneGeometry(140, 140)), std('#1b0848', 0.95), false, false); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.04; scene3.add(ground);
  const TS = 32, floorTex = canvasTex(COLS * TS, ROWS * TS);
  const floor = mesh(geo(new THREE.PlaneGeometry(COLS, ROWS)), std('#ffffff', 0.85, { map: floorTex }), false, true); floor.rotation.x = -Math.PI / 2; scene3.add(floor);
  const WALL_H = 0.62, wallGeo = geo(new RoundedBoxGeometry(1, WALL_H, 1, 2, 0.09)), wallMat = std('#ffffff', 0.7);
  let walls = null, wallAt = new Map();
  const doorBar = mesh(geo(new THREE.BoxGeometry(0.96, 0.12, 0.16)), std('#ff8fc0', 0.4, { emissive: '#ff4a90', emissiveIntensity: 0.5 }), false); doorBar.position.set(WX(DOOR.x), 0.3, WZ(DOOR.y)); scene3.add(doorBar);
  // The PUMO emblem, painted on the roof of the kitchen in the middle of every maze and on the floor where Pumo starts.
  const embTex = track(new THREE.TextureLoader().load(HOME_ART + 'emblem.webp', t => { const im = t.image; if (dead || !im || !im.width) return; const a = im.width / im.height; for (const o of emblems) o.scale.x = o.scale.z * a; })); embTex.colorSpace = THREE.SRGBColorSpace; embTex.anisotropy = 4;
  const embGeo = geo(new THREE.PlaneGeometry(1, 1)); embGeo.rotateX(-Math.PI / 2);
  const embMat = basic('#ffffff', { map: embTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const emblems = [[START.x, START.y, 0.02, 0.86], [6.7, 10, WALL_H * 1.1 + 0.012, 0.8], [11.3, 10, WALL_H * 1.1 + 0.012, 0.8]].map(([x, y, h, sz]) => { const o = new THREE.Mesh(embGeo, embMat); o.position.set(WX(x), h, WZ(y)); o.scale.set(sz, 1, sz); o.renderOrder = 1; scene3.add(o); return o; });
  // A single enamel sign on the continuous kitchen wall in every maze.
  const signMap = canvasTex(768, 192, (g, w, h) => {
    const red = g.createLinearGradient(0, 0, 0, h);
    red.addColorStop(0, '#ff3953'); red.addColorStop(1, '#ae0023');
    g.fillStyle = red; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 40); g.fill();
    g.strokeStyle = '#ffda71'; g.lineWidth = 9; g.stroke();
    g.fillStyle = '#fffaf0'; g.font = '900 174px Arial, PumoIcons, sans-serif';
    g.textAlign = 'center'; g.shadowColor = '#760a27'; g.shadowOffsetY = 7;
    g.fillText('PUMO', w / 2, 157);
  });
  const sign = new THREE.Mesh(embGeo, basic('#ffffff', { map: signMap, transparent: true, depthWrite: false }));
  sign.scale.set(3.48, 1, 0.94);
  sign.position.set(WX(HOME.x), WALL_H * 1.1 + 0.015, WZ(HOME.y + 1));
  scene3.add(sign);

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), c3 = new THREE.Color(), tmpV = new THREE.Vector3();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---- Crumbs: one instanced billboard mesh, one atlas with the 16 ingredients ----
  const MAXC = 280, CELL = 96;
  const atlas = canvasTex(CELL * 4, CELL * 4, g => { ING.forEach((it, i) => { g.fillStyle = ING_COL[it.id]; g.beginPath(); g.arc((i % 4 + 0.5) * CELL, (Math.floor(i / 4) + 0.5) * CELL, CELL * 0.3, 0, TAU); g.fill(); }); });
  const ingTex = {}, texLoader = new THREE.TextureLoader();
  ING.forEach((it, i) => {
    const im = new Image();
    im.onload = () => { if (dead) return; const g = atlas.userData.g, x = (i % 4) * CELL, y = Math.floor(i / 4) * CELL; g.clearRect(x, y, CELL, CELL); g.drawImage(im, x + 4, y + 4, CELL - 8, CELL - 8); atlas.needsUpdate = true; };
    im.src = ING_ART + it.id + '.webp';
  });
  /** The ingredient's own picture as a texture (for the big glowing one). */
  function ingTexture(id) { if (!ingTex[id]) { const t = track(texLoader.load(ING_ART + id + '.webp')); t.colorSpace = THREE.SRGBColorSpace; ingTex[id] = t; } return ingTex[id]; }
  const crumbGeo = geo(new THREE.PlaneGeometry(1, 1));
  const crumbOff = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * 2), 2); crumbGeo.setAttribute('aOff', crumbOff);
  const crumbMat = basic('#ffffff', { map: atlas, alphaTest: 0.4, side: THREE.DoubleSide });
  crumbMat.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 aOff;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = uv * 0.25 + aOff;\n#endif'); };
  const crumbMesh = new THREE.InstancedMesh(crumbGeo, crumbMat, MAXC); crumbMesh.frustumCulled = false; crumbMesh.count = 0; scene3.add(crumbMesh);
  const glowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const glowGeo = geo(new THREE.PlaneGeometry(1, 1)); glowGeo.rotateX(-Math.PI / 2);
  const glowMesh = new THREE.InstancedMesh(glowGeo, basic('#ffd54a', { map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), MAXC); glowMesh.frustumCulled = false; glowMesh.count = 0; scene3.add(glowMesh);
  let crumbs = [], crumbAt = new Map(), crumbDirty = true;

  // ---- Big pizzas (the power) ----
  const pizzaTex = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#d98a3a'; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill();
    g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.fill();
    g.fillStyle = '#e3173e'; for (const [x, y] of [[44, 40], [84, 44], [64, 70], [38, 78], [88, 84], [62, 100]]) { g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill(); }
    g.fillStyle = '#3fa04a'; for (const [x, y] of [[64, 34], [100, 64], [30, 58], [76, 92]]) { g.beginPath(); g.ellipse(x, y, 6, 3, x, 0, TAU); g.fill(); }
  });
  const pizzaGeo = geo(new THREE.CylinderGeometry(0.44, 0.4, 0.1, 24)), pizzaMats = [std('#c9792e', 0.7), std('#ffffff', 0.55, { map: pizzaTex }), std('#c9792e', 0.7)];
  const bigs = [];
  for (let i = 0; i < 8; i++) { const o = mesh(pizzaGeo, pizzaMats); o.visible = false; scene3.add(o); bigs.push({ o, x: 0, y: 0, on: false }); }
  const bigGlow = new THREE.InstancedMesh(glowGeo, basic('#ff9a3a', { map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 8); bigGlow.frustumCulled = false; scene3.add(bigGlow);

  // ---- The glowing ingredient (pizza piece or power) ----
  const item = new THREE.Group(); item.visible = false; scene3.add(item);
  const itemPic = new THREE.Mesh(geo(new THREE.PlaneGeometry(1, 1)), basic('#ffffff', { transparent: true, alphaTest: 0.2, side: THREE.DoubleSide })); item.add(itemPic);
  const itemRing = new THREE.Mesh(geo(new THREE.TorusGeometry(0.5, 0.05, 8, 28)), basic('#ffd54a')); itemRing.rotation.x = Math.PI / 2; itemRing.position.y = -0.5; item.add(itemRing);
  const itemGlow = new THREE.Mesh(glowGeo, basic('#ffd54a', { map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); itemGlow.scale.setScalar(2.4); itemGlow.position.y = -0.55; item.add(itemGlow);

  // ---- Cheese puddles, the boss's warning lane, rings and particles ----
  const MAXCH = 64, cheeseMesh = new THREE.InstancedMesh(geo(new THREE.SphereGeometry(0.42, 12, 8)), std('#ffcc22', 0.35), MAXCH); cheeseMesh.frustumCulled = false; cheeseMesh.count = 0; cheeseMesh.receiveShadow = true; scene3.add(cheeseMesh);
  const lane = new THREE.Mesh(geo(new THREE.PlaneGeometry(1, 1)), basic('#ff2a3a', { transparent: true, opacity: 0.5, depthWrite: false })); lane.rotation.x = -Math.PI / 2; lane.visible = false; scene3.add(lane);
  const ringGeo = geo(new THREE.RingGeometry(0.8, 1, 32)); ringGeo.rotateX(-Math.PI / 2);
  const rings = []; for (let i = 0; i < 8; i++) { const o = new THREE.Mesh(ringGeo, basic('#ffffff', { transparent: true, depthWrite: false })); o.visible = false; scene3.add(o); rings.push({ o, t: 0, life: 0, r: 1 }); }
  const MAXP = 260, partMesh = new THREE.InstancedMesh(geo(new THREE.IcosahedronGeometry(0.09, 0)), basic('#ffffff'), MAXP); partMesh.frustumCulled = false; partMesh.count = 0; scene3.add(partMesh);
  const parts = [];
  /** Sparks from a tile: n bits of one colour flying out and falling. */
  function burst(x, y, col, n, speed = 3, life = 0.6, size = 1, h = 0.4) {
    for (let i = 0; i < n && parts.length < MAXP; i++) { const a = fxr() * TAU, s = speed * (0.4 + fxr() * 0.6); parts.push({ x: WX(x), y: h, z: WZ(y), vx: Math.cos(a) * s, vy: 1.5 + fxr() * 3, vz: Math.sin(a) * s, t: 0, life: life * (0.6 + fxr() * 0.6), c: col, s: size * (0.6 + fxr() * 0.8), g: 9 }); }
  }
  function confetti(n) {
    const cols = ['#e3173e', '#ffcf2e', '#8a4dff', '#3fd060', '#ffffff', '#ff8fc0'];
    for (let i = 0; i < n && parts.length < MAXP; i++) parts.push({ x: (fxr() - 0.5) * COLS, y: 5 + fxr() * 5, z: (fxr() - 0.5) * ROWS, vx: (fxr() - 0.5) * 2, vy: -1 - fxr() * 2, vz: (fxr() - 0.5) * 2, t: 0, life: 1.6 + fxr() * 1.2, c: cols[i % cols.length], s: 1.6, g: 2 });
  }
  function ring(x, y, col, r = 1.6, life = 0.45) { const k = rings.find(q => !q.o.visible) || rings[0]; k.o.visible = true; k.o.material.color.set(col); k.o.position.set(WX(x), 0.06, WZ(y)); k.t = 0; k.life = life; k.r = r; }
  let shake = 0;
  const addShake = a => { shake = Math.max(shake, a); };
  function flash(col, a = 0.5) { E.flash.style.background = col; E.flash.style.transition = 'none'; E.flash.style.opacity = a; void E.flash.offsetWidth; E.flash.style.transition = 'opacity .45s'; E.flash.style.opacity = 0; }
  function fxUpdate(dt) {
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.06) { p.y = 0.06; p.vy *= -0.4; } }
    partMesh.count = parts.length;
    for (let i = 0; i < parts.length; i++) { const p = parts[i], k = p.s * (1 - (p.t / p.life) ** 2); m4.makeScale(k, k, k).setPosition(p.x, p.y, p.z); partMesh.setMatrixAt(i, m4); partMesh.setColorAt(i, c3.set(p.c)); }
    if (parts.length) { partMesh.instanceMatrix.needsUpdate = true; if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true; }
    for (const k of rings) { if (!k.o.visible) continue; k.t += dt; const u = k.t / k.life; if (u >= 1) { k.o.visible = false; continue; } k.o.scale.setScalar(0.2 + k.r * u); k.o.material.opacity = 1 - u; }
    shake = Math.max(0, shake - dt * 1.6);
  }

  // =====================================================================================
  // Characters
  // =====================================================================================
  /** Pumo: the same model as in Pumo Pizzaiolo 3D, so he looks identical. */
  function makePumo() {
    const pumo = new THREE.Group(), PR = 0.78;
    const purple = track(new THREE.MeshPhysicalMaterial({ color: '#8a4dff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d6b8ff') }));
    const pBody = new THREE.Group(); pumo.add(pBody);
    pBody.add(mesh(geo(new THREE.SphereGeometry(PR, 40, 28)), purple));
    const onBody = (x, y, z, k = 1) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(PR * k);
    const white = std('#ffffff', 0.15), ink = std('#1f1d3a', 0.2);
    const eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.copy(onBody(sx * 0.36, 0.3, 0.86, 0.9)); e.lookAt(e.position.clone().multiplyScalar(2));
      const ball = mesh(geo(new THREE.SphereGeometry(0.27, 20, 14)), white, false); ball.scale.z = 0.62;
      const pupil = new THREE.Group(); pupil.position.z = 0.15;
      const pp = mesh(geo(new THREE.SphereGeometry(0.13, 14, 10)), ink, false); pp.scale.z = 0.5;
      const hl = new THREE.Mesh(geo(new THREE.SphereGeometry(0.035, 8, 6)), basic('#ffffff')); hl.position.set(0.04, 0.045, 0.055);
      pupil.add(pp, hl); e.add(ball, pupil);
      const brow = mesh(geo(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8)), ink, false); brow.rotation.z = Math.PI / 2 - sx * 0.14; brow.position.set(0, 0.33, 0.06); e.add(brow);
      pBody.add(e); eyes.push({ e, pupil, brow, sx });
    }
    const mouth = new THREE.Group(); mouth.position.copy(onBody(0, -0.2, 1, 0.985)); mouth.lookAt(mouth.position.clone().multiplyScalar(2)); mouth.rotateX(-0.12);
    const mShape = new THREE.Shape(); mShape.moveTo(-0.24, 0); mShape.lineTo(0.24, 0); mShape.absellipse(0, 0, 0.24, 0.22, 0, Math.PI, true);
    const mouthM = new THREE.Mesh(geo(new THREE.ShapeGeometry(mShape, 16)), std('#5a0f2a', 0.5));
    const tongue = new THREE.Mesh(geo(new THREE.CircleGeometry(0.12, 16)), std('#ff6f8f', 0.5)); tongue.position.set(0, -0.15, 0.005); tongue.scale.y = 0.55;
    const teeth = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.3, 0.05)), white); teeth.position.set(0, -0.02, 0.006);
    mouth.add(mouthM, tongue, teeth); pBody.add(mouth);
    const cheekM = basic('#ff7bb0', { transparent: true, opacity: 0.45, depthWrite: false });
    for (const sx of [-1, 1]) { const c = new THREE.Mesh(geo(new THREE.CircleGeometry(0.11, 16)), cheekM); c.position.copy(onBody(sx * 0.62, -0.05, 0.72, 1.005)); c.lookAt(c.position.clone().multiplyScalar(2)); pBody.add(c); }
    const scarf = mesh(geo(new THREE.TorusGeometry(0.6, 0.075, 10, 32)), std('#e3173e', 0.55)); scarf.rotation.x = Math.PI / 2 + 0.12; scarf.position.y = -0.47; pBody.add(scarf);
    const knot = mesh(geo(new THREE.SphereGeometry(0.1, 12, 10)), scarf.material); knot.position.set(0.28, -0.5, 0.55); pBody.add(knot);
    const hatMat = track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#fff4e0') }));
    const hat = new THREE.Group(); hat.position.y = PR * 0.78; hat.rotation.z = -0.12; pBody.add(hat);
    const hatBand = mesh(geo(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 24)), hatMat); hatBand.position.y = 0.12; hat.add(hatBand);
    const puffG = geo(new THREE.SphereGeometry(0.27, 14, 10));
    [[0, 0.5, 0], [0.22, 0.42, 0.1], [-0.22, 0.42, 0.08], [0.06, 0.44, -0.22], [-0.1, 0.62, -0.05], [0.12, 0.6, 0.12]].forEach(([x, y, z]) => { const p = mesh(puffG, hatMat); p.position.set(x, y, z); hat.add(p); });
    const armG = geo(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12)), arms = [];
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * PR * 0.9, -0.1, 0.1);
      const a = mesh(armG, purple); a.position.set(sx * 0.16, -0.12, 0); a.rotation.z = sx * 0.9; piv.add(a);
      pBody.add(piv); arms.push({ piv, sx });
    }
    return { g: pumo, body: pBody, eyes, mouth, arms, PR };
  }
  const PUMO_S = 0.62;
  const pumo = makePumo(); scene3.add(pumo.g);
  const bubble = new THREE.Mesh(geo(new THREE.SphereGeometry(1.02, 24, 16)), track(new THREE.MeshPhysicalMaterial({ color: '#9ad0ff', transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false }))); bubble.visible = false; pumo.g.add(bubble);
  const P = { rot: 0, grow: 1, blink: 2 }; // Pumo's display state

  /** A low-poly grumpy veggie. Returns its group, the body (hidden while it runs home as eyes) and its eyes. */
  function makeVeg(kind) {
    const g = new THREE.Group(), body = new THREE.Group(), face = new THREE.Group(); g.add(body, face);
    const mats = [];
    const M = c => { const m = std(c, 0.62, { flatShading: true }); mats.push({ m, c: new THREE.Color(c) }); return m; };
    const add = (gm, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(gm, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); body.add(o); return o; };
    let ey = 0.45, ez = 0.3, gap = 0.13;
    if (kind === 'broccoli') {
      add(geo(new THREE.CylinderGeometry(0.17, 0.21, 0.46, 8)), M('#9bd35f'), 0, 0.23, 0);
      const fm = M('#2f9e44'), fg = geo(new THREE.IcosahedronGeometry(0.25, 0));
      [[0, 0.68, 0], [0.24, 0.56, 0.04], [-0.24, 0.56, 0.04], [0, 0.58, 0.2], [0, 0.56, -0.22], [0.14, 0.8, -0.04], [-0.13, 0.78, 0.06]].forEach(([x, y, z], i) => { const o = add(fg, fm, x, y, z); o.rotation.set(i, i * 2, i * 3); });
      ey = 0.27; ez = 0.19; gap = 0.085;
    } else if (kind === 'carrot') {
      const c = add(geo(new THREE.ConeGeometry(0.31, 0.9, 9)), M('#ff8a1f'), 0, 0.47, 0); c.rotation.x = Math.PI;
      const lm = M('#3fb24a'), lg = geo(new THREE.ConeGeometry(0.08, 0.34, 5));
      [[0, 0], [0.12, 0.5], [-0.12, -0.5], [0.02, 0.3]].forEach(([x, r], i) => { const o = add(lg, lm, x, 1.04, i === 3 ? -0.1 : 0); o.rotation.z = -r; });
      ey = 0.66; ez = 0.24; gap = 0.11;
    } else if (kind === 'eggplant') {
      add(geo(new THREE.IcosahedronGeometry(0.34, 1)), M('#5b2a86'), 0, 0.42, 0, 1, 1.25, 1);
      add(geo(new THREE.ConeGeometry(0.24, 0.2, 6)), M('#3f9e3a'), 0, 0.88, 0);
      add(geo(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 5)), mats[1].m, 0.03, 1.02, 0);
      ey = 0.5; ez = 0.31;
    } else {
      add(geo(new THREE.CylinderGeometry(0.36, 0.24, 0.32, 7)), M('#4fae4a'), 0, 0.17, 0);
      const fm = M('#fff3d6'), fg = geo(new THREE.IcosahedronGeometry(0.2, 0));
      [[0, 0.62, 0], [0.2, 0.5, 0.06], [-0.2, 0.5, 0.06], [0, 0.48, 0.2], [0, 0.5, -0.2], [0.12, 0.7, -0.08], [-0.12, 0.7, 0.04], [0.16, 0.42, 0.18], [-0.16, 0.42, 0.18]].forEach(([x, y, z], i) => { const o = add(fg, fm, x, y, z); o.rotation.set(i * 2, i, i * 3); });
      ey = 0.5; ez = 0.36;
    }
    const white = std('#ffffff', 0.2), ink = std('#1f1d3a', 0.3), eyes = [];
    const eb = geo(new THREE.SphereGeometry(0.095, 12, 10)), pg = geo(new THREE.SphereGeometry(0.048, 10, 8)), bg = geo(new THREE.BoxGeometry(0.15, 0.035, 0.04));
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * gap, ey, ez);
      const ball = mesh(eb, white, false), pupil = mesh(pg, ink, false); pupil.position.z = 0.07;
      const brow = mesh(bg, ink, false); brow.position.set(0, 0.11, 0.06); brow.rotation.z = -sx * 0.5;
      e.add(ball, pupil, brow); face.add(e); eyes.push({ e, pupil, brow, sx });
    }
    g.visible = false; scene3.add(g);
    return { g, body, face, eyes, mats, rot: 0, ey };
  }
  const vegModel = {}; for (const v of VEGGIES) vegModel[v.kind] = makeVeg(v.kind);
  const SCARED = new THREE.Color('#3b6bff'), WHITE = new THREE.Color('#ffffff');

  // =====================================================================================
  // The maze
  // =====================================================================================
  const tileAt = (g, x, y) => (y < 0 || y >= ROWS) ? '#' : g[y][((x % COLS) + COLS) % COLS];
  const isOpen = (g, x, y, door) => { const t = tileAt(g, x, y); return t !== '#' && (door || (t !== '-' && t !== 'K')); };
  const tidx = (x, y) => y * COLS + (((x % COLS) + COLS) % COLS);
  /** Breadth-first step counts from (tx, ty) to every tile; -1 where it cannot reach. */
  function distMap(g, tx, ty, door) {
    const d = new Int16Array(COLS * ROWS).fill(-1), q = [tx, ty]; d[ty * COLS + tx] = 0;
    for (let i = 0; i < q.length; i += 2) {
      const x = q[i], y = q[i + 1];
      for (const dir of DIRS) {
        const nx = ((x + dir.x) % COLS + COLS) % COLS, ny = y + dir.y;
        if (ny < 0 || ny >= ROWS || d[ny * COLS + nx] >= 0 || !isOpen(g, nx, ny, door)) continue;
        d[ny * COLS + nx] = d[y * COLS + x] + 1; q.push(nx, ny);
      }
    }
    return d;
  }
  const dotIng = (x, y, level) => ING[(x * 7 + y * 13 + level * 5) % ING.length].id;
  const inHouse = (x, y) => x >= HOUSE.x0 && x <= HOUSE.x1 && y >= HOUSE.y0 && y <= HOUSE.y1;
  const shade = (hex, k) => '#' + c3.set(hex).multiplyScalar(k).getHexString();

  /** Builds the level's maze: logic grid, floor picture, wall instances, crumbs and big pizzas. */
  function buildLevel(level) {
    const mi = mazeOf(level), th = THEMES[mi], g = MAZES[mi].map(r => r.split(''));
    L = { level, mi, theme: th, grid: g, boss: level % Math.round(tune.boss_every) === 0, left: 0, total: 0, lost: 0, cheese: new Map(), tunnels: MAZE_REPORT[mi].tunnels, toPumo: null, toPumoKey: -1 };
    L.toExit = distMap(g, EXIT.x, EXIT.y, true); L.toHome = distMap(g, HOME.x, HOME.y, true);
    // theme
    scene3.background.set(th.bg); ground.material.color.set(shade(th.bg, 0.8)); key.color.set(th.light);
    // floor picture
    const c = floorTex.userData.g;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const t = g[y][x];
      c.fillStyle = t === '#' ? shade(th.wall, 0.45) : t === 'K' ? '#3a2350' : t === '-' ? '#ff8fc0' : ((x + y) % 2 ? th.floorA : th.floorB);
      c.fillRect(x * TS, y * TS, TS, TS);
      if (t !== '#' && (x === 0 || x === COLS - 1)) { c.fillStyle = '#ffcf2e'; c.beginPath(); const s = x === 0 ? -1 : 1, cx = x * TS + TS / 2; c.moveTo(cx - s * 6, y * TS + 6); c.lineTo(cx + s * 8, y * TS + TS / 2); c.lineTo(cx - s * 6, y * TS + TS - 6); c.fill(); }
    }
    floorTex.needsUpdate = true;
    // walls
    if (walls) { scene3.remove(walls); walls.dispose(); }
    const list = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g[y][x] === '#') list.push([x, y]);
    walls = new THREE.InstancedMesh(wallGeo, wallMat, list.length); walls.castShadow = true; walls.receiveShadow = true; wallAt = new Map();
    const base = new THREE.Color(th.wall);
    list.forEach(([x, y], i) => {
      const edge = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1, house = inHouse(x, y);
      const h = edge ? 1.25 : house ? 1.1 : 0.9 + ((x * 7 + y * 3) % 5) * 0.05;
      m4.makeScale(1, h, 1).setPosition(WX(x), WALL_H * h / 2, WZ(y)); walls.setMatrixAt(i, m4);
      c3.copy(base).multiplyScalar(house ? 1 : edge ? 0.72 : 0.9 + ((x * 5 + y * 11) % 4) * 0.05); if (house) c3.set('#e3173e');
      walls.setColorAt(i, c3); wallAt.set(tidx(x, y), i);
    });
    walls.instanceMatrix.needsUpdate = true; if (walls.instanceColor) walls.instanceColor.needsUpdate = true;
    scene3.add(walls);
    // crumbs and big pizzas
    crumbs = []; crumbAt = new Map(); let b = 0;
    for (const k of bigs) { k.on = false; k.o.visible = false; }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (g[y][x] === '.') { const cr = { x, y, id: dotIng(x, y, level), fx: x, fy: y, need: false, pull: false, ph: (x * 3 + y * 5) % 7 }; crumbs.push(cr); crumbAt.set(tidx(x, y), cr); L.left++; }
      else if (g[y][x] === 'o' && b < bigs.length) { const k = bigs[b++]; k.on = true; k.x = x; k.y = y; k.o.visible = true; k.o.position.set(WX(x), 0.5, WZ(y)); L.left++; }
      else if (g[y][x] === 'o') g[y][x] = ' ';
    }
    L.total = L.left; crumbDirty = true;
    cheeseMesh.count = 0; lane.visible = false; item.visible = false;
    parts.length = 0; for (const k of rings) k.o.visible = false;
  }
  /** Marks the crumbs the pizza still needs (they are bigger and glow). */
  function markNeeds() { const need = new Set(G ? G.order.filter((id, i) => !G.got[i]) : []); for (const c of crumbs) c.need = need.has(c.id); }

  // =====================================================================================
  // The game (rules and numbers of the 2D engine)
  // =====================================================================================
  const lvl = () => G.level - 1;
  function pumoSpeed() { return tune.pumo_speed + tune.pumo_speed_per_level * Math.min(lvl(), 8); }
  function vegSpeed(v) {
    if (v.st === 'eyes') return tune.eaten_speed;
    let s = (tune.veg_speed + tune.veg_speed_per_level * Math.min(lvl(), 8)) * (kids() ? tune.kids_speed_factor : 1);
    s = Math.min(s, pumoSpeed() * (kids() ? 0.85 : 1.0));
    if (v.boss) s *= tune.boss_speed_factor;
    if (v.scared) s *= tune.scared_speed_factor;
    if (v.st === 'home' || v.st === 'leaving') s *= 0.6;
    const tx = Math.round(v.x), ty = Math.round(v.y);
    if ((tx <= 1 || tx >= COLS - 2) && L.tunnels.includes(ty)) s *= 0.5; // slow in the tunnel
    if (L.cheese.has(tidx(tx, ty))) s *= tune.cheese_slow;
    return s;
  }
  function powerTime() { return Math.max(tune.power_time_min, tune.power_time - tune.power_time_per_level * lvl()) + (kids() ? tune.kids_power_bonus : 0); }
  const pw = id => G.pw && G.pw.id === id;

  function newRun(level) {
    rng = makeRng(SEED); lastStart = level;
    G = { t: 0, score: 0, level, lives: kids() ? tune.kids_lives : tune.normal_lives, nextLife: tune.extra_life_score, slicesEaten: 0, vegEaten: 0, pizzasDone: 0, odo: 0, events: [], order: [], got: [], have: [], need: 1 };
    closeModal(); paused = false; show('play');
    startLevel(true);
  }
  function startLevel(first) {
    buildLevel(G.level);
    if (first) newOrder(); else markNeeds();
    startLife();
    fitCamera(); cam.zoomT = 1;
    banner(`Nivel ${G.level} · ${L.theme.name}`, L.boss ? '¡Cuidado: la Coliflor Gigante embiste!' : G.level === 1 ? 'Come los que brillan para armar tu pizza' : '¡Las verduras corren más rápido!', 2.4);
    hudForce();
  }
  function startLife() {
    const d0 = [1, 3, 0, 2].find(d => isOpen(L.grid, START.x + DIRS[d].x, START.y + DIRS[d].y, false)) ?? 1; // the first open way: Pumo never starts stuck
    G.pumo = { x: START.x, y: START.y, px: START.x, py: START.y, dir: d0, want: d0, moving: false, chompT: 0 };
    const spots = [{ x: EXIT.x, y: EXIT.y }, { x: 8, y: 9 }, { x: 9, y: 9 }, { x: 10, y: 9 }];
    G.veg = VEGGIES.map((v, i) => ({ ...v, i, x: spots[i].x, y: spots[i].y, px: spots[i].x, py: spots[i].y, dir: i === 0 ? 1 : 0, moving: false,
      st: i === 0 ? 'active' : 'home', release: i * (kids() ? tune.kids_release_gap : tune.release_gap), scared: false, target: null,
      boss: L.boss && v.kind === 'cauliflower', bm: 'walk', bt: tune.boss_charge_gap, lane: null }));
    Object.assign(G, { phase: 'intro', phaseT: 0, power: 0, chain: 0, combo: 0, comboT: 0, mode: 'calm', modeT: 0, lifeT: 0, turbo: 0, turboCd: 0, item: null, itemWait: tune.ingredient_gap, pw: null, inv: 0, countN: -1 });
    L.cheese.clear(); lane.visible = false; P.grow = 1; P.rot = dirAngle(d0);
    for (const c of crumbs) { c.pull = false; c.fx = c.x; c.fy = c.y; }
    sfx.jingle();
  }

  /**
   * Moves an entity dist tiles along its direction, stopping at each tile centre to ask choose()
   * for the next direction. Positions are in tiles; centres are whole numbers. (Same as the 2D game.)
   */
  function travel(e, dist, choose, door) {
    let guard = 8;
    while (dist > 1e-6 && guard-- > 0) {
      const atCentre = Math.abs(e.x - Math.round(e.x)) < 1e-6 && Math.abs(e.y - Math.round(e.y)) < 1e-6;
      if (atCentre) {
        e.x = Math.round(e.x); e.y = Math.round(e.y);
        if (e.x < 0) e.x += COLS; if (e.x >= COLS) e.x -= COLS;
        const nd = choose(e);
        if (nd < 0) { e.moving = false; return; }
        e.dir = nd; e.moving = true;
        const d = DIRS[nd];
        if (!isOpen(L.grid, e.x + d.x, e.y + d.y, door(e))) { e.moving = false; return; }
      }
      const d = DIRS[e.dir];
      const tx = d.x > 0 ? Math.floor(e.x + 1e-6) + 1 : d.x < 0 ? Math.ceil(e.x - 1e-6) - 1 : e.x;
      const ty = d.y > 0 ? Math.floor(e.y + 1e-6) + 1 : d.y < 0 ? Math.ceil(e.y - 1e-6) - 1 : e.y;
      const left = Math.abs(tx - e.x) + Math.abs(ty - e.y);
      if (left <= dist) { e.x = tx; e.y = ty; dist -= left; }
      else { e.x += d.x * dist; e.y += d.y * dist; dist = 0; }
    }
    if (e.x < -0.5) e.x += COLS; if (e.x > COLS - 0.5) e.x -= COLS;
  }
  /** Pumo turns where the player asked as soon as that way is open (the queued turn); otherwise keeps going. */
  function pumoChoose(p) {
    const g = L.grid;
    if (isOpen(g, p.x + DIRS[p.want].x, p.y + DIRS[p.want].y, false)) return p.want;
    if (isOpen(g, p.x + DIRS[p.dir].x, p.y + DIRS[p.dir].y, false)) return p.dir;
    return -1;
  }
  /** Each veggie has its own idea of where to go: Bruno chases, Zana ambushes, Bere patrols, Coli is shy. */
  function vegTarget(v) {
    const p = G.pumo;
    if (G.mode === 'calm' && !v.boss) return v.corner;
    if (v.kind === 'broccoli' || v.boss) return { x: p.x, y: p.y };
    if (v.kind === 'carrot') { const d = DIRS[p.dir]; return { x: p.x + d.x * 4, y: p.y + d.y * 4 }; }
    if (v.kind === 'eggplant') {
      if (!v.target || (Math.round(v.x) === v.target.x && Math.round(v.y) === v.target.y) || rng() < 0.08) v.target = { x: Math.floor(rng() * COLS), y: Math.floor(rng() * ROWS) };
      return v.target;
    }
    return Math.hypot(p.x - v.x, p.y - v.y) > 7 ? { x: p.x, y: p.y } : v.corner;
  }
  function vegChoose(v) {
    const g = L.grid;
    if (v.st === 'leaving' && v.x === EXIT.x && v.y === EXIT.y) v.st = 'active';
    if (v.st === 'eyes' && v.x === HOME.x && v.y === HOME.y) { v.st = 'leaving'; sfx.homePop(); }
    const back = (v.dir + 2) % 4;
    const opts = [0, 1, 2, 3].filter(d => isOpen(g, v.x + DIRS[d].x, v.y + DIRS[d].y, v.st !== 'active'));
    if (!opts.length) return -1;
    if (v.st === 'eyes' || v.st === 'leaving') { // follow the step counts home or out
      const map = v.st === 'eyes' ? L.toHome : L.toExit;
      let bestD = opts[0], bestV = 1e9;
      for (const d of opts) { const m = map[tidx(v.x + DIRS[d].x, v.y + DIRS[d].y)]; if (m >= 0 && m < bestV) { bestV = m; bestD = d; } }
      return bestD;
    }
    const fwd = opts.filter(d => d !== back && tileAt(g, v.x + DIRS[d].x, v.y + DIRS[d].y) !== '-');
    const choices = fwd.length ? fwd : opts;
    const wander = tune.wander_chance * Math.max(0.2, 1 - tune.wander_less_per_level * Math.min(lvl(), 8));
    if (v.scared || rng() < wander) return choices[Math.floor(rng() * choices.length)];
    // Smarter with the levels: the chaser sometimes reads the true shortest path instead of the straight line.
    if ((v.kind === 'broccoli' || v.boss) && (G.mode === 'chase' || v.boss) && rng() < tune.veg_smart_per_level * Math.min(lvl(), 8)) {
      const p = G.pumo, k = tidx(Math.round(p.x), Math.round(p.y));
      if (L.toPumoKey !== k) { L.toPumo = distMap(g, ((Math.round(p.x) % COLS) + COLS) % COLS, Math.round(p.y), false); L.toPumoKey = k; }
      let bestD = choices[0], bestV = 1e9;
      for (const d of choices) { const m = L.toPumo[tidx(v.x + DIRS[d].x, v.y + DIRS[d].y)]; if (m >= 0 && m < bestV) { bestV = m; bestD = d; } }
      return bestD;
    }
    const t = vegTarget(v);
    let bestD = choices[0], bestV = 1e9;
    for (const d of choices) { const nx = v.x + DIRS[d].x, ny = v.y + DIRS[d].y, dd = (nx - t.x) ** 2 + (ny - t.y) ** 2; if (dd < bestV) { bestV = dd; bestD = d; } }
    return bestD;
  }

  // ---- Tu pizza ----
  const leftInMaze = id => crumbs.reduce((n, c) => n + (c.id === id ? 1 : 0), 0);
  /** A new pizza: a few ingredients, each needed several times, picked among those still in the maze. */
  function newOrder() {
    const need = Math.round(tune.ingredient_count);
    let pool = ING.map(g => g.id);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const plenty = pool.filter(id => leftInMaze(id) >= need);
    if (plenty.length >= Math.round(tune.pizza_size)) pool = plenty.concat(pool.filter(id => !plenty.includes(id)));
    G.order = pool.slice(0, Math.round(tune.pizza_size)); G.got = G.order.map(() => false); G.have = G.order.map(() => 0); G.need = need;
    markNeeds(); hud.order = '';
  }
  /** Pumo ate an ingredient: if the pizza needs it, it counts (all at once when `whole`, the big one). */
  function collect(id, tx, ty, whole) {
    const i = G.order.findIndex((o, k) => o === id && !G.got[k]);
    if (i < 0) return false;
    const name = ING.find(g => g.id === id).name;
    G.have[i] = whole ? G.need : G.have[i] + 1; hud.order = '';
    if (G.have[i] >= G.need) {
      G.got[i] = true; addScore(tune.score_ingredient); popup(tx, ty, `¡${name} listo!`, 'ok'); sfx.select(); sfx.giggle(0.05);
      ring(tx, ty, '#5dff9e', 2); markNeeds();
    } else popup(tx, ty, `${name} ${G.have[i]}/${G.need}`, 'gold');
    if (G.got.every(Boolean)) {
      const pts = tune.score_pizza * G.level; addScore(pts); G.pizzasDone++; coins += 10; persist();
      banner('¡Pizza completa!', `+${fmt(pts)} puntos · ¡a por otra!`, 2.2, 'gold'); sfx.jingle(); newOrder();
      confetti(110); addShake(0.4); flash('#ffd54a', 0.45); vib(60); G.events.push({ type: 'pizza', t: G.t });
    }
    return true;
  }
  /** Puts one glowing ingredient on an open tile away from Pumo: a power, or one the pizza still needs. */
  function spawnIngredient() {
    const p = G.pumo, spots = [];
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      const c = L.grid[y][x];
      if (c === '#' || c === 'K' || c === '-') continue;
      if (Math.abs(x - p.x) + Math.abs(y - p.y) < 7) continue;
      if (Math.abs(x - HOME.x) <= 3 && Math.abs(y - HOME.y) <= 2) continue;
      spots.push({ x, y });
    }
    if (!spots.length) return;
    const spot = spots[Math.floor(rng() * spots.length)];
    const missing = G.order.filter((id, i) => !G.got[i]);
    let id;
    if (rng() < tune.power_item_chance) { const five = ['chile', 'queso', 'champinon', 'pina', 'aceituna_negra']; id = rng() < tune.basil_chance ? 'albahaca' : five[Math.floor(rng() * five.length)]; }
    else id = missing.length && rng() < tune.ingredient_needed_chance ? missing[Math.floor(rng() * missing.length)] : ING[Math.floor(rng() * ING.length)].id;
    placeItem(id, spot.x, spot.y);
  }
  function placeItem(id, x, y) { G.item = { id, x, y, t: 0 }; itemPic.material.map = ingTexture(id); itemPic.material.needsUpdate = true; const col = POWERS[id] ? POWERS[id].col : '#ffd54a'; itemRing.material.color.set(col); itemGlow.material.color.set(col); }
  function updateIngredients(dt) {
    const p = G.pumo, it = G.item;
    if (!it) { G.itemWait -= dt; if (G.itemWait <= 0) spawnIngredient(); return; }
    it.t += dt;
    if (Math.round(p.x) === it.x && Math.round(p.y) === it.y) {
      const name = ING.find(g => g.id === it.id).name, col = ING_COL[it.id];
      G.item = null; G.itemWait = tune.ingredient_gap;
      ring(it.x, it.y, col, 2.8, 0.55); burst(it.x, it.y, col, 20, 4, 0.8, 1.3); addShake(0.15); vib(25);
      if (!collect(it.id, it.x, it.y, true)) { addScore(tune.score_ingredient_extra); if (!POWERS[it.id]) popup(it.x, it.y, `${name} +${tune.score_ingredient_extra}`, 'soft'); sfx.select(); }
      if (POWERS[it.id]) givePower(it.id);
      return;
    }
    if (it.t >= tune.ingredient_life) { G.item = null; G.itemWait = tune.ingredient_gap; }
  }
  /** The six powers. One at a time: a new one replaces the old (Albahaca is instant and replaces nothing). */
  function givePower(id) {
    const p = G.pumo, info = POWERS[id];
    sfx.power(); flash(info.col, 0.3); G.events.push({ type: 'power', id, t: G.t });
    banner(info.name, info.tip, 1.6, 'pw');
    if (id === 'albahaca') { G.lives++; sfx.extraLife(); popup(p.x, p.y, '¡Vida extra!', 'ok'); return; }
    const dur = { chile: tune.chile_time, queso: tune.cheese_time, champinon: tune.grow_time, pina: tune.magnet_time, aceituna_negra: tune.shield_time }[id];
    G.pw = { id, t: dur, dur, tile: tidx(Math.round(p.x), Math.round(p.y)) };
    hud.pw = '';
  }

  // ---- Score, eating, hits ----
  function popup(x, y, s, cls = '') {
    const at = toScreen(WX(x), 0.9, WZ(y)), el = document.createElement('div');
    el.className = 'pop ' + cls; el.textContent = s; el.style.left = clamp(at.x, 50, VW - 50) + 'px'; el.style.top = clamp(at.y, 70, VH - 30) + 'px';
    E.pops.appendChild(el); later(() => el.remove(), 950);
    while (E.pops.children.length > 14) E.pops.firstChild.remove();
  }
  let bannerId = 0;
  function banner(s, sub = '', dur = 2.4, cls = '') {
    E.banner.className = 'banner on ' + cls; E.banner.firstElementChild.textContent = s; E.banner.lastElementChild.textContent = sub;
    const id = ++bannerId; later(() => { if (id === bannerId) E.banner.classList.remove('on'); }, dur * 1000);
  }
  function addScore(n) {
    G.score += n;
    if (G.score >= G.nextLife) { G.lives++; G.nextLife += tune.extra_life_score; sfx.extraLife(); popup(START.x, START.y - 1, '¡Vida extra!', 'ok'); }
    if (G.score > best) { best = G.score; touch(); }
  }
  /** Eats the crumb or big pizza on a tile (Pumo is there, or the magnet brought it). */
  function eatAt(x, y) {
    const t = tileAt(L.grid, x, y);
    if (t !== '.' && t !== 'o') return;
    const p = G.pumo;
    L.grid[y][x] = ' '; L.left--; p.chompT = 0.18;
    if (t === '.') {
      const k = tidx(x, y), cr = crumbAt.get(k); crumbAt.delete(k); const i = crumbs.indexOf(cr); if (i >= 0) { crumbs[i] = crumbs[crumbs.length - 1]; crumbs.pop(); crumbDirty = true; }
      addScore(tune.score_slice); G.slicesEaten++; coins++; touch();
      sfx.nam(G.combo); G.combo++; G.comboT = tune.combo_reset;
      collect(cr.id, x, y, false);
      burst(p.x, p.y, ING_COL[cr.id], 4, 2, 0.4, 0.8);
      if (G.combo % 10 === 0) { popup(x, y - 1, `¡Combo x${G.combo}!`, 'ok'); ring(p.x, p.y, '#5dff9e', 1.6); }
    } else {
      const b = bigs.find(q => q.on && q.x === x && q.y === y); if (b) { b.on = false; b.o.visible = false; }
      addScore(tune.score_giant); sfx.burp(); G.power = powerTime(); G.chain = 0; vib(40);
      banner('¡PIZZA PICANTE!', '¡Ahora tú atrapas a las verduras!', 2.2, 'hot');
      ring(x, y, '#ff9a1a', 4, 0.6); ring(x, y, '#ffd54a', 2.6, 0.45); burst(x, y, '#ffb02a', 26, 5, 0.8, 1.4); addShake(0.35); flash('#ff9a1a', 0.3);
      for (const v of G.veg) if (v.st === 'active' || v.st === 'leaving' || v.st === 'home') { if (v.st === 'active' && !v.scared && v.bm === 'walk') v.dir = (v.dir + 2) % 4; v.scared = true; }
      G.events.push({ type: 'pizza_power', t: G.t });
    }
    if (L.left <= 0) { G.phase = 'cleared'; G.phaseT = 0; sfx.fanfare(); confetti(140); addShake(0.3); vib([40, 40, 80]); G.events.push({ type: 'cleared', level: G.level }); flush(); }
  }
  /** Sends a veggie home as a pair of eyes and pays for it. */
  function bump(v, pts, label) {
    v.scared = false; v.st = 'eyes'; v.bm = 'walk'; v.lane = null; lane.visible = false; G.vegEaten++;
    v.x = clamp(v.x, 0, COLS - 1);
    addScore(pts); popup(v.x, v.y, label || fmt(pts), 'pink'); sfx.boing(Math.max(0, G.chain - 1)); vib(30);
    ring(v.x, v.y, '#ff9df0', 2.2, 0.5); burst(v.x, v.y, '#5dff9e', 14, 4, 0.6, 1.2); addShake(0.2);
    G.events.push({ type: 'veg', kind: v.kind, pts });
  }
  function collide() {
    const p = G.pumo, grow = pw('champinon');
    for (const v of G.veg) {
      if (v.st !== 'active' && v.st !== 'leaving') continue;
      const R = tune.hit_radius * (v.boss ? 1.35 : 1) * (grow ? 1.25 : 1);
      const near = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by) < R;
      if (!(near(p.x, p.y, v.x, v.y) || near(p.px, p.py, v.x, v.y) || near(p.x, p.y, v.px, v.py))) continue;
      if (v.boss && v.bm === 'dizzy') { bump(v, tune.score_boss, `¡Jefe! ${fmt(tune.score_boss)}`); confetti(40); continue; }
      if (v.scared || grow) {
        G.chain++; const pts = tune.score_veg * Math.pow(2, Math.min(G.chain, 6) - 1) * (v.boss ? 2 : 1);
        bump(v, pts, G.chain > 1 ? `¡x${G.chain}! ${fmt(pts)}` : fmt(pts));
        if (G.chain >= 2) banner(`¡Combo x${G.chain}!`, '', 1, 'gold');
      } else if (G.inv > 0) { /* just lost the shield: safe for a moment */
      } else if (pw('aceituna_negra')) {
        G.pw = null; G.inv = tune.shield_grace; sfx.shield(); popup(p.x, p.y, '¡Escudo roto!', 'soft'); ring(p.x, p.y, '#9ad0ff', 3, 0.5); addShake(0.3); vib(50);
        v.scared = false; v.st = 'eyes'; v.bm = 'walk'; v.lane = null; lane.visible = false; G.events.push({ type: 'shield' });
      } else {
        G.phase = 'dying'; G.phaseT = 0; L.lost++; sfx.oops(); addShake(0.5); vib([80, 40, 80]); burst(p.x, p.y, '#c06bff', 20, 4, 0.7, 1.4); lane.visible = false;
        G.events.push({ type: 'death', by: v.kind });
        return;
      }
    }
  }
  function useTurbo() {
    if (!G || scene !== 'play' || paused || G.phase !== 'go' || G.turboCd > 0) return;
    G.turbo = tune.turbo_time; G.turboCd = tune.turbo_cooldown; sfx.turbo(); vib(20);
  }

  // ---- The boss: Coli la Coliflor Gigante ----
  /** Walks like the others; every few seconds it stops, shows a red lane, then charges through the walls in it. */
  function bossUpdate(v, dt) {
    const p = G.pumo;
    if (v.bm === 'walk') {
      travel(v, vegSpeed(v) * dt, vegChoose, e => e.st !== 'active');
      v.bt -= dt;
      // Charges start from a tile centre: wait until it is within one step of one, then stand on it.
      const near = Math.abs(v.x - Math.round(v.x)) + Math.abs(v.y - Math.round(v.y)) <= vegSpeed(v) * dt + 1e-6;
      if (v.bt > 0 || v.scared || v.st !== 'active' || !near || Math.round(v.x) < 1 || Math.round(v.x) > COLS - 2) return;
      v.x = Math.round(v.x); v.y = Math.round(v.y);
      const dx = p.x - v.x, dy = p.y - v.y, d = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 2 : 0), D = DIRS[d];
      const path = []; let x = v.x, y = v.y;
      for (let i = 0; i < tune.boss_charge_len; i++) { x += D.x; y += D.y; if (x < 1 || x > COLS - 2 || y < 1 || y > ROWS - 2 || inHouse(x, y)) break; path.push({ x, y }); }
      while (path.length && L.grid[path[path.length - 1].y][path[path.length - 1].x] === '#') path.pop();
      if (path.length < 2) { v.bt = 1; return; }
      v.bm = 'tele'; v.bt = tune.boss_telegraph + (kids() ? tune.kids_telegraph_bonus : 0); v.dir = d; v.lane = { d, path, x0: v.x, y0: v.y };
      sfx.warn(); banner('¡Cuidado!', 'La Coliflor Gigante va a embestir', 1.3, 'hot'); vib(40);
    } else if (v.bm === 'tele') {
      v.bt -= dt;
      if (v.bt > 0) return;
      v.bm = 'charge'; sfx.crash();
      // The walls in the lane open for good (never a dead end: the lane ends on open floor).
      let broke = false; for (const t of v.lane.path) if (L.grid[t.y][t.x] === '#') { L.grid[t.y][t.x] = ' '; t.wall = true; broke = true; }
      if (broke) { L.toExit = distMap(L.grid, EXIT.x, EXIT.y, true); L.toHome = distMap(L.grid, HOME.x, HOME.y, true); L.toPumoKey = -1; }
    } else if (v.bm === 'charge') {
      const D = DIRS[v.lane.d], end = v.lane.path[v.lane.path.length - 1];
      v.x += D.x * tune.boss_charge_speed * dt; v.y += D.y * tune.boss_charge_speed * dt;
      for (const t of v.lane.path) if (t.wall && !t.done && Math.abs(t.x - v.x) + Math.abs(t.y - v.y) < 0.8) { t.done = true; breakWall(t.x, t.y); }
      if ((end.x - v.x) * D.x + (end.y - v.y) * D.y <= 0) {
        v.x = end.x; v.y = end.y; for (const t of v.lane.path) if (t.wall && !t.done) { t.done = true; breakWall(t.x, t.y); }
        v.bm = 'dizzy'; v.bt = tune.boss_dizzy; v.lane = null; addShake(0.5); ring(v.x, v.y, '#ffffff', 3, 0.5); popup(v.x, v.y - 1, '¡Mareada! ¡Empújala!', 'gold');
      }
    } else if (v.bm === 'dizzy') {
      v.bt -= dt; if (v.bt <= 0) { v.bm = 'walk'; v.bt = tune.boss_charge_gap; }
    }
  }
  function breakWall(x, y) {
    const i = wallAt.get(tidx(x, y)); if (i !== undefined) { walls.setMatrixAt(i, ZERO); walls.instanceMatrix.needsUpdate = true; }
    const c = floorTex.userData.g; c.fillStyle = shade(L.theme.floorB, 0.8); c.fillRect(x * TS, y * TS, TS, TS); floorTex.needsUpdate = true;
    burst(x, y, L.theme.wall, 14, 5, 0.9, 1.8); addShake(0.35); noise({ dur: 0.2, vol: 0.3, freq: 500, type: 'lowpass' }); vib(30);
    G.events.push({ type: 'break', x, y });
  }

  // ---- One simulation step (1/60 s) ----
  function updateGame(dt) {
    const p = G.pumo;
    if (p.want === (p.dir + 2) % 4 && p.moving) p.dir = p.want; // Pumo may turn around at any moment
    p.px = p.x; p.py = p.y;
    G.turbo = Math.max(0, G.turbo - dt); G.turboCd = Math.max(0, G.turboCd - dt); G.inv = Math.max(0, G.inv - dt);
    const before = { x: p.x, y: p.y };
    travel(p, pumoSpeed() * (G.turbo > 0 ? tune.turbo_mult : 1) * (pw('chile') ? tune.chile_mult : 1) * dt, pumoChoose, () => false);
    { const dx = Math.abs(p.x - before.x), dy = Math.abs(p.y - before.y); if (dx < 2) G.odo += dx + dy; }
    p.chompT = Math.max(0, p.chompT - dt);
    const tx = Math.round(p.x), ty = Math.round(p.y);
    if (Math.abs(p.x - tx) <= 0.35 && Math.abs(p.y - ty) <= 0.35) eatAt(((tx % COLS) + COLS) % COLS, ty);
    if (G.phase !== 'go') return;
    // powers
    if (G.pw) {
      G.pw.t -= dt;
      if (G.pw.id === 'queso') {
        const k = tidx(tx, ty);
        if (k !== G.pw.tile) { if (L.cheese.size < MAXCH) { L.cheese.set(G.pw.tile, tune.cheese_life); sfx.splat(); } G.pw.tile = k; }
      } else if (G.pw.id === 'pina') {
        const R = tune.magnet_radius;
        for (const c of crumbs) if (!c.pull && Math.hypot(c.x - p.x, c.y - p.y) <= R) c.pull = true;
      }
      if (G.pw.t <= 0) { G.pw = null; }
    }
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const c = crumbs[i]; if (!c.pull) continue;
      const dx = p.x - c.fx, dy = p.y - c.fy, d = Math.hypot(dx, dy), s = tune.magnet_pull * dt;
      if (d <= Math.max(0.3, s)) { eatAt(c.x, c.y); if (G.phase !== 'go') return; } else { c.fx += dx / d * s; c.fy += dy / d * s; }
    }
    for (const [k, t] of L.cheese) { if (t - dt <= 0) L.cheese.delete(k); else L.cheese.set(k, t - dt); }
    updateIngredients(dt);
    G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
    if (G.power > 0) { G.power -= dt; if (G.power <= 0) { G.power = 0; for (const v of G.veg) v.scared = false; } }
    else {
      G.modeT += dt;
      const len = G.mode === 'calm' ? tune.calm_time : tune.chase_time;
      if (G.modeT >= len) { G.modeT = 0; G.mode = G.mode === 'calm' ? 'chase' : 'calm'; for (const v of G.veg) if (v.st === 'active' && v.bm === 'walk') v.dir = (v.dir + 2) % 4; }
    }
    G.lifeT += dt;
    for (const v of G.veg) {
      v.px = v.x; v.py = v.y;
      if (v.st === 'home') { if (G.lifeT >= v.release) { v.st = 'leaving'; sfx.grr(); } continue; }
      if (v.boss && v.st === 'active') bossUpdate(v, dt);
      else travel(v, vegSpeed(v) * dt, vegChoose, e => e.st !== 'active');
    }
    collide();
  }
  function step(dt) {
    G.t += dt;
    if (G.phase === 'intro') {
      G.phaseT += dt;
      const n = Math.min(3, Math.floor(G.phaseT / tune.ready_time * 3));
      if (n !== G.countN) { G.countN = n; if (n < 3) { showCount(String(3 - n)); sfx.tick(1); } }
      if (G.phaseT >= tune.ready_time) { G.phase = 'go'; showCount('¡Ya!'); sfx.tick(0); }
    } else if (G.phase === 'go') updateGame(dt);
    else if (G.phase === 'dying') {
      G.phaseT += dt;
      if (G.phaseT >= tune.death_time) { G.lives--; if (G.lives <= 0) endGame(); else startLife(); }
    } else if (G.phase === 'cleared') {
      G.phaseT += dt;
      if (G.phaseT >= tune.clear_time) { G.phase = 'card'; levelCard(); }
    }
  }
  function showCount(s) { E.count.textContent = s; E.count.classList.remove('on'); void E.count.offsetWidth; E.count.classList.add('on'); }

  // ---- Level end, stars, game over ----
  const starRow = (n, cls = '') => `<div class="stars ${cls}">${[0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.3}s">${svg('star')}</span>`).join('')}</div>`;
  function levelCard() {
    const stars = L.lost === 0 ? 3 : L.lost === 1 ? 2 : 1, mi = L.mi, s3d = SAVE.levels3d;
    if (G.level <= MAZES.length) { s3d.stars[mi] = Math.max(s3d.stars[mi] || 0, stars); s3d.unlocked = Math.max(s3d.unlocked, Math.min(MAZES.length, G.level + 1)); }
    persist();
    for (let i = 0; i < stars; i++) later(() => sfx.star(i), 250 + i * 300);
    const next = THEMES[mazeOf(G.level + 1)], bossNext = (G.level + 1) % Math.round(tune.boss_every) === 0;
    openModal(`<h2>${L.boss ? '¡Jefe superado!' : '¡Nivel superado!'}</h2>${starRow(stars, 'pop')}
      <p>${stars === 3 ? '¡Perfecto, sin perder vidas!' : stars === 2 ? '¡Muy bien! Solo perdiste una vida.' : '¡Lo lograste!'}</p>
      <p class="big-n">${fmt(G.score)} <small>puntos</small></p>
      <p class="next">Sigue: <b>${next.name}</b>${bossNext ? ' · ¡con jefe!' : ''}</p>
      <button class="big" data-a="next">Siguiente nivel</button><button class="btn" data-a="menu">Menú</button>`, 'win');
  }
  function nextLevel() { if (!G || G.phase !== 'card') return; closeModal(); G.level++; startLevel(false); }
  /** The game ended: count it (same stats as the 2D game), then offer the ranking if there are points to save. */
  function endGame() {
    G.phase = 'over';
    SAVE.stats.games++; SAVE.stats.pizzas += G.pizzasDone || 0; SAVE.stats.slices += G.slicesEaten || 0; persist();
    rkRun = { score: G.score, level: G.level, pizzas: G.pizzasDone || 0, mode: difficulty };
    submitScore(G.score);
    G.events.push({ type: 'over', score: G.score });
    rkSaved=false;overCard();
  }
  function overCard() {
    show('over');
    const r = rkRun || { score: 0, level: 1, pizzas: 0 };
    openModal(`<h2>¡Fin del juego!</h2>
      <p class="big-n">${fmt(r.score)} <small>puntos</small></p>
      <p>${r.score >= best && r.score > 0 ? '¡Nuevo récord!' : `Récord: <b>${fmt(best)}</b>`} · Nivel ${r.level} · ${r.pizzas} ${r.pizzas === 1 ? 'pizza' : 'pizzas'}</p>
      ${rkSaved ? '<p class="next">Tu puntaje ya está en el ranking.</p>' : ''}
      <button class="big" data-a="again">Otra vez</button>
      <div class="row"><button class="btn gold" data-a="ranking">Ver ranking</button><button class="btn" data-a="menu">Menú</button></div>`, 'over');
  }
  function goTitle() {
    flush(); G = null; paused = false; closeModal(); E.banner.classList.remove('on'); E.pops.innerHTML = '';
    buildLevel(1); fitCamera(); show('title'); hudTitle();
  }
  function hudTitle() {
    root.querySelectorAll('.bestv').forEach(b => { b.textContent = fmt(best); });
    root.querySelectorAll('.mode').forEach(b => b.classList.toggle('on', b.dataset.a === 'mode-' + difficulty));
  }
  function renderLevels() {
    const s3d = SAVE.levels3d;
    E.lvgrid.innerHTML = THEMES.map((th, i) => {
      const lockd = i + 1 > s3d.unlocked, boss = (i + 1) % Math.round(tune.boss_every) === 0;
      return `<button class="lv${lockd ? ' lock' : ''}${boss ? ' boss' : ''}" data-a="lv" data-n="${i + 1}" ${lockd ? 'disabled' : ''} style="--c:${th.wall};--f:${th.floorA}">
        <span class="num">${lockd ? svg('lock') : i + 1}</span><b>${th.name}</b>${boss ? '<em>Jefe</em>' : ''}${starRow(s3d.stars[i] || 0)}</button>`;
    }).join('');
  }
  function pause() {
    if (!G || scene !== 'play' || paused || G.phase === 'card' || G.phase === 'over') return;
    paused = true; flush();
    openModal(`<h2>Pausa</h2><button class="big" data-a="resume">Seguir</button>
      <div class="row"><button class="btn" data-a="cam">Vista: ${view === 'top' ? 'completa' : 'cercana'}</button><button class="btn" data-a="dpad">Cruceta: ${dpadOn ? 'sí' : 'no'}</button></div>
      <div class="row"><button class="btn" data-a="mute">Sonido: ${muted ? 'no' : 'sí'}</button><button class="btn" data-a="menu">Menú</button></div>
      <p class="next">Desliza o usa las flechas · Espacio: turbo · C: vista</p>`, 'pause');
  }
  function resume() { if (!paused) return; paused = false; closeModal(); }
  function setView(v) { view = v; SAVE.view3d = v; persist(); if (paused) { paused = false; pause(); } }
  function setDpad(v) { dpadOn = v; SAVE.dpad3d = v; persist(); root.classList.toggle('pm3-dpad', v); fitCamera(); if (paused) { paused = false; pause(); } }

  // ---- Ranking with photos: the 2D game's flow and data (saved only on this device) ----
  let rkStream = null, rkPhoto = null, rkGroup = '', rkRun = null, rkSaved = false, toastId = 0;
  function rkToast(msg) {
    let t = root.querySelector('.rk-toast'); if (!t) { t = document.createElement('div'); t.className = 'rk-toast'; root.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); const id = ++toastId; later(() => { if (id === toastId) t.classList.remove('show'); }, 2200);
  }
  function rkStopCamera() { if (rkStream) { rkStream.getTracks().forEach(tr => tr.stop()); rkStream = null; } }
  /** A square crop of any picture, small enough that many fit in localStorage. */
  function rkSquare(src, w, h, mirror) {
    const n = tune.photo_size, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), side = Math.min(w, h);
    if (mirror) { g.translate(n, 0); g.scale(-1, 1); }
    g.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, n, n);
    return c.toDataURL('image/jpeg', 0.72);
  }
  const rkCanCamera = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext);
  const rkList = tab => SAVE.ranking.filter(e => tab === 'todos' || e.group === tab).sort((a, b) => b.score - a.score || String(a.date).localeCompare(String(b.date)));
  function rkRender() {
    const r = rkRun || { score: 0, level: 1, pizzas: 0 };
    const pic = rkStream ? '<video autoplay playsinline muted></video>' : rkPhoto ? `<img src="${rkPhoto}" alt="Tu foto">` : `<img class="def" src="${RK_HERO}" alt="Pumo">`;
    const camBtns = rkStream ? '<button class="rk-btn y" data-r="snap">Tomar foto</button><button class="rk-btn s" data-r="nocam">Cancelar</button>'
      : `<button class="rk-btn" data-r="cam">${rkPhoto ? 'Otra foto' : 'Tomar una foto'}</button>${rkPhoto ? '<button class="rk-btn s" data-r="nophoto">Sin foto</button>' : ''}`;
    E.rk.innerHTML = `<div class="rk-wrap"><div class="rk-card">
      <div class="rk-h">¡Entra al ranking!</div>
      <p class="rk-sub"><b>${fmt(r.score)}</b> puntos · nivel ${r.level} · ${r.pizzas} ${r.pizzas === 1 ? 'pizza' : 'pizzas'}</p>
      <div class="rk-photo">${pic}</div>
      <div class="rk-row">${camBtns}</div>
      <p class="rk-note">La foto es opcional y se guarda solo en este dispositivo.</p>
      <label class="rk-lbl">Tu nombre
      <input class="rk-name" maxlength="14" autocomplete="off" placeholder="Escribe tu nombre" value="${esc(SAVE.profile.name || '')}"></label>
      <span class="rk-lbl">¿En qué grupo juegas?</span>
      <div class="rk-row">${RK_GROUPS.map(g => `<button class="rk-chip${rkGroup === g.id ? ' on' : ''}" data-g="${g.id}">${g.name}<small>${g.sub}</small></button>`).join('')}</div>
      <div class="rk-row" style="margin-top:16px"><button class="rk-btn y" data-r="save">Guardar en el ranking</button><button class="rk-btn s" data-r="skip">Ahora no</button></div>
    </div></div>`;
    const v = E.rk.querySelector('video'); if (v && rkStream) { v.srcObject = rkStream; v.play().catch(() => {}); }
  }
  function rkKeepName() { const n = E.rk.querySelector('.rk-name'); if (n) SAVE.profile.name = n.value.trim(); }
  async function rkCamera() {
    if (!rkCanCamera()) { E.rkFile.value = ''; E.rkFile.click(); return; } // phones open their camera from here
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: false });
      if (dead || scene !== 'save') { st.getTracks().forEach(tr => tr.stop()); return; }
      rkStream = st; rkKeepName(); rkRender();
    } catch (e) { if (dead) return; rkToast('No se pudo abrir la cámara: elige una foto'); E.rkFile.value = ''; E.rkFile.click(); }
  }
  on(E.rkFile, 'change', () => {
    const f = E.rkFile.files && E.rkFile.files[0]; if (!f) return;
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { try { rkPhoto = rkSquare(im, im.naturalWidth, im.naturalHeight, false); } catch (e) { rkToast('No se pudo usar esa foto'); } URL.revokeObjectURL(url); if (dead) return; rkKeepName(); if (scene === 'save') rkRender(); };
    im.onerror = () => { URL.revokeObjectURL(url); if (!dead) rkToast('No se pudo leer esa foto'); };
    im.src = url;
  });
  /** Adds the run to the ranking exactly as the 2D game does (same fields, same top-N per group). */
  function rkSave() {
    rkKeepName();
    if (!rkGroup) { rkToast('Elige tu grupo: Niños, Jóvenes o Adultos'); return; }
    const r = rkRun || { score: 0, level: 1, pizzas: 0, mode: difficulty };
    const e = { id: Date.now().toString(36) + SAVE.ranking.length.toString(36), name: SAVE.profile.name || 'Jugador', group: rkGroup,
      score: r.score, level: r.level, pizzas: r.pizzas, mode: r.mode, photo: rkPhoto, date: new Date().toISOString() };
    SAVE.profile.group = rkGroup; SAVE.ranking.push(e);
    for (const g of RK_GROUPS) { const keep = rkList(g.id).slice(0, tune.ranking_per_group).map(x => x.id); SAVE.ranking = SAVE.ranking.filter(x => x.group !== g.id || keep.includes(x.id)); }
    const ok = persist();
    rkStopCamera(); sfx.jingle();
    rkSaved = ok && SAVE.ranking.some(x => x.id === e.id);
    overCard();
    if (!ok) later(() => rkToast('El dispositivo está lleno: no se pudo guardar'), 50);
    else if (!rkSaved) later(() => rkToast('Buen intento: este puntaje no entró en el top'), 50);
    else later(() => rkToast('¡Guardado en el ranking!'), 50);
  }
  on(E.rk, 'click', e => {
    startAudio();
    const a = e.target.closest('[data-r]'), gr = e.target.closest('[data-g]');
    if (gr) { rkGroup = gr.dataset.g; E.rk.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', b === gr)); sfx.select(); return; }
    if (!a) return;
    const act = a.dataset.r;
    if (act === 'cam') rkCamera();
    else if (act === 'nocam') { rkStopCamera(); rkKeepName(); rkRender(); }
    else if (act === 'nophoto') { rkPhoto = null; rkKeepName(); rkRender(); }
    else if (act === 'snap') {
      const v = E.rk.querySelector('video');
      if (v && v.videoWidth) { rkPhoto = rkSquare(v, v.videoWidth, v.videoHeight, true); sfx.select(); }
      rkStopCamera(); rkKeepName(); rkRender();
    }
    else if (act === 'save') rkSave();
    else if (act === 'skip') { rkStopCamera(); rkKeepName(); persist(); overCard(); }
  });
  on(E.rk, 'keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('rk-name')) { e.preventDefault(); rkSave(); } });

  // =====================================================================================
  // HUD
  // =====================================================================================
  const hud = { score: -1, lives: -1, lv: '', order: 'x', pw: 'x', best: -1, turbo: -1 };
  function hudForce() { hud.score = hud.lives = hud.best = hud.turbo = -1; hud.lv = hud.order = hud.pw = 'x'; }
  function hudUpdate() {
    if (!G) return;
    if (hud.score !== G.score) { hud.score = G.score; E.score.textContent = fmt(G.score); }
    if (hud.best !== best) { hud.best = best; root.querySelectorAll('.bestv').forEach(b => { b.textContent = fmt(best); }); }
    if (hud.lives !== G.lives) { hud.lives = G.lives; E.lives.innerHTML = G.lives > 5 ? `${svg('heart')}<span>×${G.lives}</span>` : svg('heart').repeat(Math.max(0, G.lives)); }
    const lv = `Nivel ${G.level}${L.boss ? ' · Jefe' : ''}`; if (hud.lv !== lv) { hud.lv = lv; E.lvname.textContent = lv; }
    const ok = G.order.map((id, i) => `${id}:${G.have[i]}:${G.got[i]}`).join('|') + G.pizzasDone;
    if (hud.order !== ok) {
      hud.order = ok;
      E.oslots.innerHTML = G.order.map((id, i) => `<span class="os${G.got[i] ? ' got' : ''}" title="${ING.find(g => g.id === id).name}">${ingImg(id)}<b>${G.got[i] ? '\uE61D' : `${G.have[i]}/${G.need}`}</b></span>`).join('');
      E.opz.textContent = G.pizzasDone ? `×${G.pizzasDone}` : '';
    }
    E.chipPizza.classList.toggle('on', G.power > 0);
    if (G.power > 0) E.chipPizza.querySelector('u').style.width = clamp(G.power / powerTime()) * 100 + '%';
    const pk = G.pw ? G.pw.id : '';
    if (hud.pw !== pk) { hud.pw = pk; E.chipPw.classList.toggle('on', !!pk); if (pk) { E.chipPw.querySelector('img').src = ING_ART + pk + '.webp'; E.chipPw.querySelector('b').textContent = POWERS[pk].name; E.chipPw.querySelector('small').textContent = POWERS[pk].tip; E.chipPw.style.setProperty('--c', POWERS[pk].col); } }
    if (G.pw) E.chipPw.querySelector('u').style.width = clamp(G.pw.t / G.pw.dur) * 100 + '%';
    const tk = G.turbo > 0 ? 2 : G.turboCd > 0 ? Math.ceil(G.turboCd * 10) / 10 : 0;
    if (hud.turbo !== tk) { hud.turbo = tk; E.turbo.classList.toggle('cd', G.turboCd > 0 && G.turbo <= 0); E.turbo.classList.toggle('go', G.turbo > 0); E.turbo.lastElementChild.style.height = (G.turbo > 0 ? 0 : clamp(G.turboCd / tune.turbo_cooldown) * 100) + '%'; }
  }

  // =====================================================================================
  // Camera: a tilted view that fits the whole maze, and a closer one that follows Pumo
  // =====================================================================================
  let VW = 1, VH = 1;
  const cam = { d: 30, ox: 0, oy: 0, k: view === 'chase' ? 1 : 0, zoomT: 0, pos: new THREE.Vector3(0, 30, 10), tgt: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0.4), orbit: 0, portrait: false };
  const cA = new THREE.Vector3(), cB = new THREE.Vector3(), tA = new THREE.Vector3(), tB = new THREE.Vector3();
  function toScreen(x, y, z) { tmpV.set(x, y, z).project(camera); return { x: (tmpV.x + 1) / 2 * VW, y: (1 - tmpV.y) / 2 * VH }; }
  /** Screen space the HUD keeps for itself, in pixels: top, right, bottom, left. */
  function insets() {
    const p = VH >= VW;
    if (scene !== 'play' && scene !== 'over' && scene !== 'save') return p ? [VH * 0.42, 6, 10, 6] : [20, 20, 20, VW * 0.46];
    if (p) return [112, 4, dpadOn ? 176 : 92, 4];
    const side = Math.min(176, VW * 0.2); return [58, side, 8, side];
  }
  /** Finds the camera distance at which the whole maze fits in the free part of the screen. */
  function fitCamera() {
    if (VW < 2 || VH < 2) return;
    cam.portrait = VH >= VW;
    const tilt = (cam.portrait ? tune.cam_tilt_port : tune.cam_tilt_land) * Math.PI / 180;
    cam.dir.set(0, Math.cos(tilt), Math.sin(tilt));
    const [T, R, B, Lf] = insets(), fw = Math.max(40, VW - Lf - R), fh = Math.max(40, VH - T - B);
    camera.fov = tune.cam_fov; camera.aspect = VW / VH; camera.clearViewOffset(); camera.updateProjectionMatrix();
    const hx = COLS / 2 + 0.15, hz = ROWS / 2 + 0.15, box = [];
    for (const x of [-hx, hx]) for (const z of [-hz, hz]) for (const y of [0, 0.85]) box.push([x, y, z]);
    const measure = d => {
      camera.position.copy(cam.dir).multiplyScalar(d); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const b of box) { tmpV.set(b[0], b[1], b[2]).project(camera); x0 = Math.min(x0, tmpV.x); x1 = Math.max(x1, tmpV.x); y0 = Math.min(y0, tmpV.y); y1 = Math.max(y1, tmpV.y); }
      return { x0, x1, y0, y1 };
    };
    let lo = 8, hi = 140;
    for (let i = 0; i < 22; i++) { const d = (lo + hi) / 2, m = measure(d); if ((m.x1 - m.x0) / 2 * VW <= fw && (m.y1 - m.y0) / 2 * VH <= fh) hi = d; else lo = d; }
    const m = measure(hi);
    cam.d = hi;
    cam.ox = (m.x0 + m.x1) / 2 * VW / 2 + VW / 2 - (Lf + fw / 2);
    cam.oy = VH / 2 - (m.y0 + m.y1) / 2 * VH / 2 - (T + fh / 2);
  }
  function cameraUpdate(dt, px, pz) {
    const inPlay = !!G;
    cam.k = lerp(cam.k, inPlay && view === 'chase' ? 1 : 0, 1 - Math.exp(-5 * dt));
    cam.zoomT = Math.max(0, cam.zoomT - dt / 1.4);
    const f = inPlay ? tune.cam_follow : 0, z = 1 + 0.22 * cam.zoomT * cam.zoomT;
    tA.set(px * f, 0, pz * f); cA.copy(cam.dir).multiplyScalar(cam.d * z).add(tA);
    if (!inPlay) { cam.orbit += dt * 0.12; cA.set(Math.sin(cam.orbit) * 5, cam.dir.y * cam.d, cam.dir.z * cam.d + Math.cos(cam.orbit) * 2); }
    const far = clamp(1.15 * VH / VW, 1, 2.6); // tall screens see less to the sides: the close view steps back
    tB.set(px, 0.3, pz - 0.6); cB.set(px, tune.chase_height * far, pz + tune.chase_back * far);
    cam.tgt.lerpVectors(tA, tB, cam.k); cam.pos.lerpVectors(cA, cB, cam.k);
    camera.position.copy(cam.pos);
    if (shake > 0) { camera.position.x += (fxr() - 0.5) * shake * 0.5; camera.position.y += (fxr() - 0.5) * shake * 0.5; }
    camera.lookAt(cam.tgt);
    const k = 1 - cam.k, oy = cam.oy * k + (cam.portrait ? -20 : 0) * cam.k;
    camera.setViewOffset(VW, VH, cam.ox * k, oy, VW, VH);
    camera.updateMatrixWorld();
  }

  // =====================================================================================
  // Drawing the world each frame
  // =====================================================================================
  const dirAngle = d => Math.atan2(DIRS[d].x, DIRS[d].y);
  const turnTo = (a, b, k) => { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * k; };
  const mix = (a, b, t) => Math.abs(b - a) > 2 ? b : a + (b - a) * t; // no sliding across the maze when wrapping through a tunnel
  function drawWorld(dt, time, alpha) {
    // Pumo
    const p = G ? G.pumo : { x: START.x, y: START.y, px: START.x, py: START.y, dir: 2, moving: false, chompT: 0 };
    const px = WX(mix(p.px, p.x, alpha)), pz = WZ(mix(p.py, p.y, alpha));
    const dying = G && G.phase === 'dying', go = G && G.phase === 'go', won = G && (G.phase === 'cleared' || G.phase === 'card');
    P.grow = lerp(P.grow, G && pw('champinon') ? tune.grow_scale : 1, 1 - Math.exp(-8 * dt));
    let s = PUMO_S * P.grow, hop = 0, sq = 1;
    if (dying) { const u = clamp(G.phaseT / tune.death_time); P.rot += dt * 16; s *= 1 - u * u; hop = Math.sin(u * Math.PI) * 1.2; }
    else if (won) { hop = Math.abs(Math.sin(time * 7)) * 0.5; P.rot = turnTo(P.rot, 0, 0.15); }
    else {
      P.rot = turnTo(P.rot, G ? dirAngle(p.dir) : Math.sin(time * 0.6) * 0.5, 1 - Math.exp(-18 * dt));
      if (p.moving && go) { hop = Math.abs(Math.sin(time * 13)) * 0.09; sq = 1 + Math.sin(time * 26) * 0.07; } else sq = 1 + Math.sin(time * 3) * 0.03;
    }
    pumo.g.position.set(px, pumo.PR * s + hop, pz); pumo.g.rotation.y = P.rot; pumo.g.scale.setScalar(s);
    pumo.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    pumo.body.rotation.x = p.moving && go ? 0.16 : 0;
    const chomp = p.chompT > 0 ? Math.abs(Math.sin(p.chompT * 35)) : (p.moving ? 0.3 + 0.3 * Math.sin(time * 14) : 0.15);
    pumo.mouth.scale.set(dying ? 0.6 : 1, dying ? -0.5 : 0.5 + chomp * 1.1, 1);
    P.blink -= dt; if (P.blink < -0.12) P.blink = 2 + fxr() * 3;
    for (const e of pumo.eyes) e.e.scale.y = P.blink < 0 ? 0.12 : 1;
    for (const a of pumo.arms) a.piv.rotation.z = won ? a.sx * (2.3 + Math.sin(time * 12 + a.sx) * 0.35) : a.sx * (-0.3 + (p.moving ? Math.sin(time * 13 + a.sx) * 0.5 : 0));
    const shield = G && pw('aceituna_negra'); bubble.visible = !!shield; if (shield) bubble.material.opacity = (G.pw.t < 3 ? 0.18 + 0.18 * Math.sin(time * 14) : 0.3);
    pumo.g.visible = !(G && G.inv > 0 && Math.sin(time * 40) > 0);
    if (go && (pw('chile') || G.turbo > 0) && p.moving && fxr() < 0.6) burst(p.x, p.y, fxr() < 0.5 ? '#ff4a1a' : '#ffcf2e', 1, 1.2, 0.35, 1.1, 0.2);

    // veggies
    const list = G ? G.veg : VEGGIES.map((v, i) => ({ ...v, i, x: [9, 8, 9, 10][i], y: i ? 9 : 7, px: [9, 8, 9, 10][i], py: i ? 9 : 7, dir: 2, st: 'idle' }));
    for (const v of list) {
      const m = vegModel[v.kind], vx = WX(mix(v.px, v.x, alpha)), vz = WZ(mix(v.py, v.y, alpha));
      let sc = v.boss ? tune.boss_scale : 1, y = 0, wob = 0;
      m.g.visible = true; m.body.visible = v.st !== 'eyes';
      if (v.st === 'home' || v.st === 'idle') y = Math.abs(Math.sin(time * 5 + v.i)) * 0.18;
      else if (v.st === 'eyes') y = 0.25;
      else y = Math.abs(Math.sin(time * 11 + v.i * 2)) * 0.1;
      let tint = null, tk = 0;
      if (v.scared && v.st !== 'eyes') { tint = G.power < 2 && Math.sin(time * 18) > 0 ? WHITE : SCARED; tk = 0.8; wob = Math.sin(time * 30 + v.i) * 0.08; }
      if (v.boss && v.bm === 'tele') { tint = WHITE.clone().set('#ff2a3a'); tk = 0.5 + 0.5 * Math.sin(time * 30); wob = Math.sin(time * 50) * 0.06; sc *= 1 + 0.08 * Math.sin(time * 30); }
      if (v.boss && v.bm === 'dizzy') { m.g.rotation.z = Math.sin(time * 6) * 0.25; if (fxr() < 0.25) burst(v.x, v.y, '#ffcf2e', 1, 1.5, 0.5, 1, 1.6); } else m.g.rotation.z = 0;
      for (const mm of m.mats) mm.m.color.copy(mm.c).lerp(tint || mm.c, tk);
      m.rot = turnTo(m.rot, dirAngle(v.dir), 1 - Math.exp(-14 * dt));
      m.g.position.set(vx + wob, y, vz); m.g.rotation.y = m.rot; m.g.scale.setScalar(sc * 0.92);
      // eyes look at Pumo; scared eyes go wide, angry brows otherwise
      tmpV.set(px, 0.4, pz); m.g.worldToLocal(tmpV); tmpV.y -= m.ey; tmpV.normalize();
      for (const e of m.eyes) { e.pupil.position.x = clamp(tmpV.x * 0.05, -0.04, 0.04); e.pupil.position.y = clamp(tmpV.y * 0.05, -0.03, 0.03); e.brow.rotation.z = v.scared ? e.sx * 0.5 : -e.sx * 0.5; e.e.scale.setScalar(v.scared ? 1.25 : 1); }
    }
    // the boss's lane
    const bs = G && G.veg.find(v => v.boss && v.lane && (v.bm === 'tele' || v.bm === 'charge'));
    lane.visible = !!bs;
    if (bs) { const a = bs.lane, n = a.path.length, e = a.path[n - 1], horiz = DIRS[a.d].x !== 0; lane.position.set(WX((a.x0 + e.x) / 2), WALL_H * 1.3, WZ((a.y0 + e.y) / 2)); lane.scale.set(horiz ? n + 1 : 0.9, horiz ? 0.9 : n + 1, 1); lane.material.opacity = 0.45 + 0.35 * Math.abs(Math.sin(time * 12)); }

    // crumbs: billboards that face the camera
    const n = Math.min(crumbs.length, MAXC); crumbMesh.count = n; let gl = 0;
    for (let i = 0; i < n; i++) {
      const c = crumbs[i], bob = Math.sin(time * 3 + c.ph) * 0.04, k = c.need ? 0.66 + Math.sin(time * 6 + c.ph) * 0.06 : 0.5;
      v3.set(WX(c.fx), 0.34 + bob + (c.need ? 0.06 : 0), WZ(c.fy)); s3.set(k, k, k); m4.compose(v3, camera.quaternion, s3); crumbMesh.setMatrixAt(i, m4);
      if (crumbDirty) { const j = ING.findIndex(g => g.id === c.id); crumbOff.setXY(i, (j % 4) * 0.25, 0.75 - Math.floor(j / 4) * 0.25); }
      if (c.need) { const gs = 1.25 + Math.sin(time * 6 + c.ph) * 0.2; m4.makeScale(gs, 1, gs).setPosition(WX(c.fx), 0.03, WZ(c.fy)); glowMesh.setMatrixAt(gl++, m4); }
    }
    if (crumbDirty) { crumbOff.needsUpdate = true; crumbDirty = false; }
    crumbMesh.instanceMatrix.needsUpdate = true; glowMesh.count = gl; glowMesh.instanceMatrix.needsUpdate = true;
    // big pizzas
    let bg = 0;
    for (const b of bigs) { if (!b.on) continue; b.o.rotation.set(0.5, time * 1.6, 0); b.o.position.y = 0.52 + Math.sin(time * 3 + b.x) * 0.08; const gs = 2 + Math.sin(time * 4) * 0.3; m4.makeScale(gs, 1, gs).setPosition(WX(b.x), 0.035, WZ(b.y)); bigGlow.setMatrixAt(bg++, m4); }
    bigGlow.count = bg; bigGlow.instanceMatrix.needsUpdate = true;
    // the glowing ingredient
    const it = G && G.item; item.visible = !!it && (it.t < tune.ingredient_life - 2.5 || Math.sin(time * 16) > -0.3);
    if (it) { item.position.set(WX(it.x), 0.72 + Math.sin(time * 4) * 0.1, WZ(it.y)); itemPic.quaternion.copy(camera.quaternion); const k = 0.95 + Math.sin(time * 8) * 0.06; itemPic.scale.set(k, k, k); itemRing.rotation.z = time * 2; itemRing.scale.setScalar(1 + Math.sin(time * 5) * 0.1); }
    // cheese
    let ch = 0; if (L) for (const [k, t] of L.cheese) { const x = k % COLS, y = Math.floor(k / COLS), sx = Math.min(1, t * 2); m4.makeScale(sx, 0.12, sx).setPosition(WX(x), 0.03, WZ(y)); cheeseMesh.setMatrixAt(ch++, m4); }
    cheeseMesh.count = ch; cheeseMesh.instanceMatrix.needsUpdate = true;
    return { px, pz };
  }

  // =====================================================================================
  // Input: swipe with a queued turn, optional d-pad, keyboard
  // =====================================================================================
  const setWant = d => { if (G && scene === 'play' && !paused) { G.pumo.want = d; } };
  let swipe = null;
  on(E.stage, 'pointerdown', e => { startAudio(); swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { E.stage.setPointerCapture(e.pointerId); } catch (err) { /* fine */ } });
  on(E.stage, 'pointermove', e => {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, th = tune.swipe_px;
    if (Math.abs(dx) < th && Math.abs(dy) < th) return;
    setWant(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 2 : 0));
    swipe.x = e.clientX; swipe.y = e.clientY; // keep the finger down and swipe again: each new stroke queues a turn
  });
  const endSwipe = e => { if (swipe && swipe.id === e.pointerId) swipe = null; };
  on(E.stage, 'pointerup', endSwipe); on(E.stage, 'pointercancel', endSwipe);
  on(E.dpad, 'pointerdown', e => { const b = e.target.closest('[data-d]'); if (!b) return; e.preventDefault(); startAudio(); setWant(+b.dataset.d); vib(8); });
  on(E.turbo, 'pointerdown', e => { e.preventDefault(); startAudio(); useTurbo(); });
  on(root, 'contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
  function act(a, el) {
    if (a === 'play') { sfx.select(); newRun(1); }
    else if (a === 'lv') { sfx.select(); newRun(+el.dataset.n); }
    else if (a === 'levels') { renderLevels(); show('levels'); sfx.select(); }
    else if (a === 'how') { show('how'); sfx.select(); }
    else if (a === 'back') { show('title'); sfx.select(); }
    else if (a === 'juegos') leaveTo('/juegos');
    else if (a === 'ranking') leaveTo('/ranking');
    else if (a === 'mode-kids' || a === 'mode-normal') { difficulty = a === 'mode-kids' ? 'kids' : 'normal'; persist(); hudTitle(); sfx.select(); }
    else if (a === 'mute') { setMuted(!muted); if (paused) { paused = false; pause(); } }
    else if (a === 'cam') { setView(view === 'top' ? 'chase' : 'top'); sfx.select(); }
    else if (a === 'dpad') { setDpad(!dpadOn); sfx.select(); }
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'next') nextLevel();
    else if (a === 'again') { sfx.select(); newRun(lastStart); }
    else if (a === 'menu') { sfx.select(); goTitle(); }
  }
  on(root, 'click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || b.dataset.a === 'turbo') return; startAudio(); act(b.dataset.a, b); });
  on(window, 'keydown', e => {
    if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    startAudio();
    if (scene === 'play' && G) {
      if (e.code in KEYDIR) { setWant(KEYDIR[e.code]); e.preventDefault(); }
      else if (e.code === 'Space') { e.preventDefault(); if (G.phase === 'card') nextLevel(); else if (!e.repeat) useTurbo(); }
      else if (e.code === 'Enter' && G.phase === 'card') nextLevel();
      else if (e.code === 'KeyP' || e.code === 'Escape') { if (paused) resume(); else pause(); }
      else if (e.code === 'KeyC' && !e.repeat) setView(view === 'top' ? 'chase' : 'top');
    } else if (scene === 'title' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); newRun(1); }
    else if ((scene === 'levels' || scene === 'how') && e.code === 'Escape') show('title');
    if (e.code === 'KeyM' && !e.repeat) setMuted(!muted);
  });

  // =====================================================================================
  // Loop: fixed 1/60 s steps, frame time clamped, drawing interpolated between steps
  // =====================================================================================
  let raf = 0, last = 0, acc = 0, time = 0, frames = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, Math.max(0, (now - (last || now)) / 1000)); last = now; time += dt; frames++;
    if (G && scene === 'play' && !paused) {
      acc += dt; let n = 0;
      while (acc >= STEP && n++ < 8) { step(STEP); acc -= STEP; if (!G || scene !== 'play') { acc = 0; break; } }
      if (acc > STEP) acc = 0;
      if (dirty) { dirtyT += dt; if (dirtyT > 2) persist(); }
    }
    const alpha = G && scene === 'play' && !paused && G.phase === 'go' ? acc / STEP : 1;
    const at = drawWorld(dt, time, alpha);
    fxUpdate(dt); cameraUpdate(dt, at.px, at.pz);
    hudUpdate(); music();
    renderer.render(scene3, camera);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function resize() {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    VW = r.width; VH = r.height; renderer.setSize(VW, VH); fitCamera();
  }
  const ro = new ResizeObserver(resize); ro.observe(root);
  on(document, 'visibilitychange', () => { if (document.hidden) { pause(); flush(); stop(); if (AC && AC.state === 'running') AC.suspend().catch(() => {}); } else { if (AC) AC.resume().catch(() => {}); start(); } });
  on(window, 'pagehide', flush);

  if (params.get('debug')) {
    window.__pm3 = {
      get G() { return G; }, get L() { return L; }, get scene() { return scene; }, get paused() { return paused; }, get view() { return view; },
      CONFIG, SAVE, MAZE_REPORT, renderer, camera, cam, canvas, crumbs: () => crumbs, parts: () => parts,
      start: n => newRun(n), setWant, givePower, placeItem, pumoSpeed: () => pumoSpeed(),
      /** Eats everything but n crumbs (default 1) so a level can be finished by hand. */
      leave(n = 1) { for (const b of bigs) if (b.on) { b.on = false; b.o.visible = false; L.grid[b.y][b.x] = ' '; L.left--; } while (crumbs.length > n) { const c = crumbs[crumbs.length - 1]; eatAt(c.x, c.y); } },
      unlock() { SAVE.levels3d.unlocked = MAZES.length; persist(); },
      fps: () => frames, contextLost: () => renderer.getContext().isContextLost(),
      shot(q = 0.85) { renderer.render(scene3, camera); return canvas.toDataURL('image/jpeg', q); },
    };
  }

  setMuted(muted, false); root.classList.toggle('pm3-dpad', dpadOn);
  resize(); goTitle(); start();

  return () => {
    dead = true; stop(); flush();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    rkStopCamera();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; master = null; musicBus = null; }
    if (walls) walls.dispose();
    for (const im of [crumbMesh, glowMesh, bigGlow, cheeseMesh, partMesh]) im.dispose();
    scene3.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene3.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__pm3) delete window.__pm3;
    G = null; L = null;
    root.innerHTML = '';
  };
}
