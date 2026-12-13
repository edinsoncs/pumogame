// @ts-nocheck -- canvas game engine written in plain JS style; values come from config.ts.
// Pumo Kart: a top-down kart race through Ciudad Pizza. Pumo against three veggie karts, 3 laps,
// pizza boost pads and item boxes (Pepperoni turbo, Queso pegajoso, Aceituna).
import {score as submitScore} from '@/lib/scores';
import { CONFIG } from './config';

const ART = '/games/pumocman/home/';
const ING = '/games/pumocman/pumocman/ingredients/';
const IMG = {
  pumo: ART + 'purple_hero.webp', broccoli: ART + 'broccoli.webp', carrot: ART + 'carrot.webp', eggplant: ART + 'eggplant.webp',
  pepperoni: ING + 'pepperoni.webp', queso: ING + 'queso.webp', aceituna: ING + 'aceituna_negra.webp',
  pizza: '/games/pumocman/pumocman/pizza_entera.webp',
};
const RACERS = [
  { id: 'pumo', name: 'Pumo', col: '#8a4dff', dark: '#4a17a8' },
  { id: 'broccoli', name: 'Brócoli', col: '#36b24f', dark: '#1d7231' },
  { id: 'carrot', name: 'Zanahoria', col: '#ff8a1c', dark: '#b65400' },
  { id: 'eggplant', name: 'Berenjena', col: '#e04fb4', dark: '#8c2272' },
];
const ITEMS = {
  turbo: { name: 'Pepperoni turbo', img: 'pepperoni' },
  cheese: { name: 'Queso pegajoso', img: 'queso' },
  olive: { name: 'Aceituna', img: 'aceituna' },
};
// Ciudad Pizza: the loop's control points (a Catmull-Rom spline runs through them).
const CP = [[300, 1650], [1100, 1700], [1900, 1640], [2300, 1380], [2300, 980], [2000, 800], [1650, 950], [1300, 900], [1250, 600],
  [1650, 470], [2150, 430], [2380, 220], [2150, 0], [1600, -30], [800, -20], [350, 250], [700, 700], [500, 1100], [180, 1300]];
const TRACK_SCALE = 1.3;
const SP = 14;            // spacing of the centerline samples, world units
const START_FRAC = 0.08;  // the start line sits this far along the spline: the middle of the long straight
const STEP = 1 / 120;     // fixed simulation step
const KR = 19;            // kart collision radius
const SHOPS = ['Pizzería Pumo', 'La Mozzarella', 'Don Tomate', 'Pizza Napoli', 'El Horno', 'Queso Feliz', 'Pizza Piña', 'La Albahaca', 'Pepperoni Bros', 'Masa Madre'];
const ROOFS = ['#ffb4c4', '#c9b4ff', '#ffe08a', '#a8e0ff', '#ffc89a', '#b8f0c0', '#f3d1ff'];

/** Samples the closed spline at even spacing, starting at the start line. */
function buildTrack() {
  const P = CP.map(p => [p[0] * TRACK_SCALE, p[1] * TRACK_SCALE]), n = P.length, dense = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < 60; k++) {
      const t = k / 60, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  let out = [dense[0]], acc = 0;
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    let ax = a[0], ay = a[1], d = Math.hypot(b[0] - ax, b[1] - ay);
    while (acc + d >= SP) { const r = (SP - acc) / d; ax += (b[0] - ax) * r; ay += (b[1] - ay) * r; out.push([ax, ay]); d = Math.hypot(b[0] - ax, b[1] - ay); acc = 0; }
    acc += d;
  }
  if (Math.hypot(out[out.length - 1][0] - out[0][0], out[out.length - 1][1] - out[0][1]) < SP * 0.5) out.pop();
  const s0 = Math.round(out.length * START_FRAC);
  out = out.slice(s0).concat(out.slice(0, s0));
  const N = out.length, PX = new Float64Array(N), PY = new Float64Array(N), TX = new Float64Array(N), TY = new Float64Array(N), SL = new Float64Array(N), TA = new Float64Array(N);
  for (let i = 0; i < N; i++) { PX[i] = out[i][0]; PY[i] = out[i][1]; }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, dx = PX[j] - PX[i], dy = PY[j] - PY[i], l = Math.hypot(dx, dy) || 1;
    TX[i] = dx / l; TY[i] = dy / l; SL[i] = l; TA[i] = Math.atan2(dy, dx);
  }
  return { N, PX, PY, TX, TY, SL, TA };
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const ord = n => n + 'º';
const fmt = t => { if (!(t > 0)) return '—'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };

const MARKUP = `
<canvas class="cv"></canvas>
<div class="hud" hidden>
  <div class="top">
    <button class="rb" data-a="pause" aria-label="Pausa">❚❚</button>
    <div class="pos"><b id="pkPos">4º</b><small>de 4</small></div>
    <div class="lap"><span>Vuelta</span><b id="pkLap">1/3</b><i id="pkTime">0:00.0</i></div>
    <button class="rb" data-a="mute" aria-label="Sonido">\uE699</button>
  </div>
  <canvas class="map" aria-hidden="true"></canvas>
  <div class="msg" id="pkMsg"></div>
  <button class="btn go skip" data-a="podium" hidden>Ver podio \uE675</button>
  <div class="ctl">
    <div class="steer">
      <button class="pad" data-k="left" aria-label="Girar a la izquierda">\uE66A</button>
      <button class="pad" data-k="right" aria-label="Girar a la derecha">\uE675</button>
    </div>
    <div class="acts">
      <button class="item" data-k="item" aria-label="Usar premio"><span class="ic" id="pkItem"></span><small>PREMIO</small></button>
      <button class="pad brake" data-k="brake" aria-label="Frenar">FRENO</button>
    </div>
  </div>
</div>
<div class="count" id="pkCount"></div>

<section class="scr on" data-s="title">
  <a class="corner back" href="/juegos" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</a>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="wrap">
    <div class="cover" role="img" aria-label="Pumo en su kart"></div>
    <div class="col">
      <h1 class="logo">Pumo<b>Kart</b></h1>
      <p class="tag">¡Corre por Ciudad Pizza contra las verduras!</p>
      <div class="modes" role="group" aria-label="Modo">
        <button data-mode="peques">\uE63B Peques</button><button data-mode="normal">\uE63F Normal</button>
      </div>
      <button class="btn go big" data-a="play">\uE675 Jugar</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
      <p class="best" id="pkBest"></p>
      <p class="keys">Teclado: ← → girar · ↓ frenar · Espacio usar premio</p>
    </div>
  </div>
</section>

<section class="scr" data-s="help">
  <div class="wrap help">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic"><span class="k">\uE66A</span><span class="k">\uE675</span></div><p>Toca <b>\uE66A \uE675</b> para girar.<br>¡El kart <b>acelera solo</b>!</p></li>
      <li><div class="pic road"><i></i></div><p>Sigue la <b>carretera</b>.<br>El césped te frena.</p></li>
      <li><div class="pic boostpic"><span>»</span></div><p>Pasa por las <b>flechas de pizza</b>: ¡turbo!</p></li>
      <li><div class="pic"><span class="qbox">?</span></div><p>Rompe una <b>caja ?</b> y toca <b>PREMIO</b>:</p>
        <div class="legend">
          <span><img src="${IMG.pepperoni}" alt="">Turbo</span>
          <span><img src="${IMG.queso}" alt="">Charco pegajoso</span>
          <span><img src="${IMG.aceituna}" alt="">¡Hace girar!</span>
        </div></li>
      <li><div class="pic">\uE697</div><p><b>3 vueltas</b>. ¡Llega el <b>primero</b>!</p></li>
    </ol>
    <p class="tip">Truco: <b>FRENO + girar</b> a toda velocidad = derrape. Al soltar, ¡mini turbo!</p>
    <button class="btn go" data-a="back">¡Entendido!</button>
  </div>
</section>

<section class="scr dim" data-s="pause">
  <div class="wrap box">
    <h2>Pausa</h2>
    <button class="btn go" data-a="resume">\uE675 Seguir</button>
    <button class="btn ghost" data-a="again">\uE678 Empezar de nuevo</button>
    <button class="btn ghost" data-a="menu">Menú</button>
  </div>
</section>

<section class="scr dim" data-s="end">
  <div class="wrap box end">
    <h2 id="pkEndT"></h2>
    <div class="podium" id="pkPodium"></div>
    <p class="endS" id="pkEndS"></p>
    <div class="row">
      <button class="btn ghost" data-a="menu">Menú</button>
      <button class="btn go" data-a="again">\uE678 Otra vez</button>
    </div>
  </div>
</section>
<canvas class="fx" aria-hidden="true"></canvas>
`;

/**
 * Mounts Pumo Kart into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, the sound and every listener, and empties root.
 */
export function mount(root, nav) {
  root.innerHTML = MARKUP;
  let dead = false;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); offs.push(() => el.removeEventListener(type, fn, opts)); };
  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);

  // ---- Randomness: gameplay through rng(), effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const rng = makeRng(+(params.get('seed') ?? CONFIG.seed));
  const fx = makeRng(4242);

  // ---- Save ----
  const KEY = 'pumo.pumo_kart.save';
  function loadSave() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* bad save */ }
    if (!s || s.v !== 1) s = { v: 1 };
    s.muted = !!s.muted; s.mode = s.mode === 'peques' ? 'peques' : 'normal';
    s.best = s.best || {}; s.lap = s.lap || {}; s.wins = s.wins || 0; s.races = s.races || 0;
    return s;
  }
  const SAVE = loadSave();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }

  // ---- Sound (synthesized) ----
  let AC = null, hum = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(v * tune.volume, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  function noise(d, v = 0.2, freq = 800) {
    if (SAVE.muted || !AC) return; const a = AC, len = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (fx() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v * tune.volume;
    src.connect(f).connect(g).connect(a.destination); src.start();
  }
  const sfx = {
    click: () => tone(700, 0.07, 'square', 0.12),
    beep: () => tone(440, 0.18, 'square', 0.2),
    go: () => tone(880, 0.45, 'square', 0.22),
    box: () => { tone(660, 0.08, 'triangle', 0.25); tone(990, 0.12, 'triangle', 0.2, 0, 0.06); },
    roll: () => tone(1200 + fx() * 400, 0.03, 'square', 0.06),
    item: () => [784, 1047].forEach((f, i) => tone(f, 0.1, 'triangle', 0.25, 0, i * 0.07)),
    boost: () => { tone(200, 0.45, 'sawtooth', 0.16, 900); noise(0.35, 0.15, 2500); },
    pad: () => tone(500, 0.25, 'triangle', 0.22, 1300),
    mt: () => tone(700, 0.2, 'square', 0.12, 1500),
    throw: () => tone(600, 0.15, 'sine', 0.25, 200),
    splat: () => { noise(0.25, 0.3, 600); tone(180, 0.25, 'sine', 0.25, 90); },
    hit: () => { noise(0.3, 0.35, 1200); tone(500, 0.5, 'square', 0.15, 120); },
    bump: () => noise(0.12, 0.3, 400),
    lap: () => [660, 880].forEach((f, i) => tone(f, 0.14, 'square', 0.2, 0, i * 0.1)),
    final: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.18, 0, i * 0.08)),
    win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.15, 'triangle', 0.3, 0, i * 0.13)),
    lose: () => [523, 440, 392].forEach((f, i) => tone(f, 0.22, 'triangle', 0.25, 0, i * 0.16)),
  };
  function humStart() {
    const a = ac(); if (!a || hum) return;
    try {
      const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g).connect(a.destination); o.start(); o2.start(); hum = { o, o2, g };
    } catch (e) { hum = null; }
  }
  function humSet(frac, boost, quiet) {
    if (!hum || !AC) return; const t = AC.currentTime, fq = 48 + frac * 105 + (boost ? 35 : 0);
    hum.o.frequency.setTargetAtTime(fq, t, 0.05); hum.o2.frequency.setTargetAtTime(fq * 0.5, t, 0.05);
    hum.g.gain.setTargetAtTime(SAVE.muted || quiet ? 0 : 0.03 * tune.volume, t, 0.08);
  }
  function humStop() { if (!hum) return; try { hum.o.stop(); hum.o2.stop(); } catch (e) { /* stopped */ } hum = null; }
  function setMuted(m) { SAVE.muted = m; persist(); root.querySelectorAll('[data-a="mute"]').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; }); }

  // ---- Images (drawn with a fallback until loaded) ----
  const imgs = {};
  for (const k in IMG) { const im = new Image(); im.decoding = 'async'; im.src = IMG[k]; imgs[k] = im; }
  const ok = im => im && im.complete && im.naturalWidth > 0;

  // ---- Track ----
  const { N, PX, PY, TX, TY, SL, TA } = buildTrack();
  const half = () => tune.track_half;
  const wallR = () => tune.track_half + tune.grass;
  const idx = s => ((Math.floor(s) % N) + N) % N;
  /** Point on the centerline at fractional index s, plus the left normal. */
  function at(s, lat = 0) { const i = idx(s), f = s - Math.floor(s); return { x: PX[i] + TX[i] * SL[i] * f - TY[i] * lat, y: PY[i] + TY[i] * SL[i] * f + TX[i] * lat, a: TA[i] }; }
  const trackPath = new Path2D();
  trackPath.moveTo(PX[0], PY[0]); for (let i = 1; i < N; i++) trackPath.lineTo(PX[i], PY[i]); trackPath.closePath();
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, PX[i]); maxX = Math.max(maxX, PX[i]); minY = Math.min(minY, PY[i]); maxY = Math.max(maxY, PY[i]); }
  function distTrack(x, y) { let b = 1e18; for (let i = 0; i < N; i += 2) { const dx = x - PX[i], dy = y - PY[i], d = dx * dx + dy * dy; if (d < b) b = d; } return Math.sqrt(b); }

  // Scenery (fixed layout from its own seed): buildings, trees, grass tufts.
  const deco = makeRng(1234);
  const buildings = [], trees = [], tufts = [];
  {
    const W = wallR(), cell = 240;
    for (let gx = minX - 700; gx < maxX + 700; gx += cell) for (let gy = minY - 700; gy < maxY + 700; gy += cell) {
      const w = 140 + deco() * 70, h = 130 + deco() * 70, x = gx + (cell - w) / 2 + (deco() - 0.5) * 20, y = gy + (cell - h) / 2 + (deco() - 0.5) * 20;
      const cx = x + w / 2, cy = y + h / 2, r = deco();
      if (distTrack(cx, cy) < W + 50 + Math.hypot(w, h) / 2) continue;
      if (r < 0.12) { for (let k = 0; k < 4; k++) trees.push({ x: cx + (deco() - 0.5) * w, y: cy + (deco() - 0.5) * h, r: 26 + deco() * 16 }); continue; }
      const pizza = r < 0.42;
      buildings.push({ x, y, w, h, pizza, name: SHOPS[Math.floor(deco() * SHOPS.length)], roof: ROOFS[Math.floor(deco() * ROOFS.length)], vents: Math.floor(deco() * 3), side: Math.floor(deco() * 4) });
    }
    for (let i = 0; i < N; i += 5) for (const sg of [-1, 1]) {
      if (deco() < 0.35) continue;
      const p = at(i, sg * (W + 38 + deco() * 30));
      if (distTrack(p.x, p.y) < W + 26) continue;
      if (buildings.some(b => p.x > b.x - 30 && p.x < b.x + b.w + 30 && p.y > b.y - 30 && p.y < b.y + b.h + 30)) continue;
      trees.push({ x: p.x, y: p.y, r: 24 + deco() * 14 });
    }
    for (let i = 0; i < N; i += 3) { const sg = deco() < 0.5 ? -1 : 1, p = at(i + deco(), sg * (half() + 30 + deco() * (tune.grass - 45))); if (distTrack(p.x, p.y) > half() + 20) tufts.push({ x: p.x, y: p.y, r: 4 + deco() * 5, f: deco() < 0.25 }); }
  }
  // Boost pads and item-box rows, placed on straights (fractions of a lap from the start line).
  const pads = [[0.025, 0], [0.39, -0.35], [0.59, 0.35], [0.86, 0]].map(([f, l]) => { const s = Math.round(f * N), p = at(s, l * half()); return { s, lat: l * half(), x: p.x, y: p.y, a: p.a }; });
  const boxes = [];
  for (const f of [0.12, 0.52, 0.75]) for (const l of [-0.6, -0.2, 0.2, 0.6]) { const s = Math.round(f * N), p = at(s, l * half()); boxes.push({ x: p.x, y: p.y, t: 0, ph: fx() * 6 }); }

  // ---- Canvas and view ----
  const cv = $('.cv'), ctx = cv.getContext('2d');
  const mapCv = $('.map'), mctx = mapCv.getContext('2d');
  const fxCv = $('.fx'), fctx = fxCv.getContext('2d');
  let W = 0, H = 0, DPR = 1, zoom = 1, mapT = null;
  function resize() {
    W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [cv, fxCv]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
    const mw = mapCv.clientWidth || 100, mh = mapCv.clientHeight || 80;
    mapCv.width = Math.round(mw * DPR); mapCv.height = Math.round(mh * DPR);
    const sc = Math.min((mw - 12) / (maxX - minX), (mh - 12) / (maxY - minY));
    mapT = { sc, ox: (mw - (maxX - minX) * sc) / 2 - minX * sc, oy: (mh - (maxY - minY) * sc) / 2 - minY * sc, mw, mh };
  }

  // ---- Game state ----
  let scene = 'attract', paused = false, time = 0, countT = 0, lastCount = 0, finishT = 0, finished = 0, shake = 0;
  let karts = [], shots = [], puddles = [], parts = [], confetti = [], msgT = 0;
  const cam = { x: 0, y: 0, a: 0, z: 1 };
  const keys = { left: false, right: false, brake: false };
  const ptr = { left: new Set(), right: new Set(), brake: new Set() };
  const held = k => keys[k] || ptr[k].size > 0;
  const peques = () => SAVE.mode === 'peques';
  const player = () => karts[0];
  const auto = params.get('auto') === '1';

  function newRace(attract) {
    scene = attract ? 'attract' : 'count'; time = 0; finishT = 0; finished = 0; shake = 0; paused = false;
    countT = attract ? 0 : 3.99; lastCount = 4;
    shots = []; puddles = []; parts = []; confetti = []; boxes.forEach(b => { b.t = 0; });
    // Grid: 2 × 2 behind the line. Pumo starts last: ¡adelanta a todos!
    const slots = [3, 1, 0, 2]; // kart index → grid slot
    karts = RACERS.map((r, i) => {
      const sl = slots[i], row = Math.floor(sl / 2), col = sl % 2;
      const p = at(N - 2.5 - row * 4.5 - col * 1.2, (col ? 1 : -1) * 40);
      const base = (peques() ? tune.ai_skill_peques : tune.ai_skill) - (i - 1) * tune.ai_spread;
      const k = {
        i, ...r, x: p.x, y: p.y, a: p.a, vx: 0, vy: 0, seg: idx(N - 3 - row * 4.5), s: 0, lat: 0, lap: -1, maxLap: -1, prog: 0,
        fin: 0, finPlace: 0, place: i + 1, ai: i > 0 || attract || auto, base, steerIn: 0, item: null, next: null, roll: 0, rollTick: 0,
        boost: 0, spin: 0, spinDir: 1, sticky: 0, inv: 0, charge: 0, drift: false, off: false, padCd: 0, lapStart: 0, bestLap: 0,
        lane: i === 0 ? 0 : [-0.45, 0.45, 0][i - 1], phase: rng() * 6.28, wf: 0.5 + rng() * 0.6, hold: 0, padLove: rng() < 0.5, wrongT: 0, dustT: 0,
      };
      trackKart(k, true); k.s = k.s; k.prog = k.lap * N + k.s;
      return k;
    });
    const P = player(); cam.x = P.x; cam.y = P.y; cam.a = P.a;
    rankKarts();
    if (!attract) { msg(''); $('#pkCount').textContent = ''; }
    $('.skip').hidden = true;
    updateItemSlot(true);
  }

  /** Finds the kart's place on the centerline with a local search; counts laps on wrap. */
  function trackKart(k, full) {
    let best = 1e18, bi = k.seg, bt = 0;
    const from = full ? 0 : k.seg - 40, to = full ? N : k.seg + 40;
    for (let j = from; j < to; j++) {
      const i = ((j % N) + N) % N, tx = TX[i], ty = TY[i], dx = k.x - PX[i], dy = k.y - PY[i];
      let t = (dx * tx + dy * ty) / SL[i]; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = dx - tx * SL[i] * t, ey = dy - ty * SL[i] * t, d = ex * ex + ey * ey;
      if (d < best) { best = d; bi = i; bt = t; }
    }
    const prev = k.s, s = bi + bt;
    k.seg = bi; k.s = s; k.lat = (k.x - PX[bi]) * -TY[bi] + (k.y - PY[bi]) * TX[bi];
    if (full) return;
    const d = s - prev;
    if (d < -N / 2) { k.lap++; onLap(k); } else if (d > N / 2) k.lap--;
    k.prog = k.lap * N + k.s;
  }
  function onLap(k) {
    if (k.lap <= k.maxLap) return;
    k.maxLap = k.lap;
    if (k.lap >= 1) { const lt = time - k.lapStart; k.lapStart = time; if (!k.bestLap || lt < k.bestLap) k.bestLap = lt; }
    if (scene !== 'race' && scene !== 'finish') return;
    const L = tune.laps;
    if (k.lap >= L && !k.fin) {
      k.fin = time; k.finPlace = ++finished;
      if (k === player()) playerFinished();
      return;
    }
    if (k === player() && k.lap >= 1) {
      if (k.lap === L - 1) { msg('¡Última vuelta!', 1.8); sfx.final(); } else { msg(`Vuelta ${k.lap + 1}`, 1.4); sfx.lap(); }
    }
  }
  function rankKarts() {
    const order = karts.slice().sort((a, b) => (a.finPlace && b.finPlace) ? a.finPlace - b.finPlace : a.finPlace ? -1 : b.finPlace ? 1 : b.prog - a.prog);
    order.forEach((k, i) => { k.place = i + 1; });
    return order;
  }

  // ---- Controls ----
  function playerControl(k, dt) {
    const target = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
    k.steerIn += clamp(target - k.steerIn, -9 * dt, 9 * dt);
    return { steer: k.steerIn, throttle: 1, brake: held('brake') };
  }
  /** Rival driving: aim at a point ahead on its lane, brake for corners, dodge karts ahead. */
  function aiControl(k) {
    const fxh = Math.cos(k.a), fyh = Math.sin(k.a), v = k.vx * fxh + k.vy * fyh;
    let lane = k.lane + Math.sin(time * k.wf + k.phase) * tune.ai_wobble;
    for (const o of karts) {
      if (o === k) continue; const dx = o.x - k.x, dy = o.y - k.y, ah = dx * fxh + dy * fyh, sd = -dx * fyh + dy * fxh;
      if (ah > 0 && ah < 120 && Math.abs(sd) < 40) lane += sd > 0 ? -0.6 : 0.6;
    }
    if (k.padLove) for (const p of pads) { const ds = ((p.s - k.s) % N + N) % N; if (ds > 4 && ds < 45) lane = p.lat / (half() * 0.7); }
    lane = clamp(lane, -0.85, 0.85);
    const look = 7 + Math.max(0, v) * 0.02, tp = at(k.s + look, lane * half() * 0.7);
    const diff = wrapA(Math.atan2(tp.y - k.y, tp.x - k.x) - k.a);
    // Corner speed: v·κ must stay within the turn rate, with room to brake before it.
    const vmax = tune.max_speed * k.skill, tr = tune.turn_rate * 0.85;
    let tgt = vmax;
    for (let j = 2; j <= 44; j += 3) {
      const kap = Math.abs(wrapA(TA[idx(k.s + j + 3)] - TA[idx(k.s + j - 3)])) / (6 * SP);
      const vc = tr / (kap + tr * 0.25 / tune.max_speed + 1e-6);
      const allowed = Math.sqrt(vc * vc + 2 * 650 * Math.max(0, j - 3) * SP);
      if (allowed < tgt) tgt = allowed;
    }
    // Back on the road after a spin or a push.
    if (Math.abs(k.lat) > half() + 10) tgt = Math.min(tgt, vmax * 0.8);
    return { steer: clamp(diff * 3, -1, 1), throttle: v < tgt ? 1 : 0, brake: v > tgt + 70 };
  }
  function aiItems(k, dt) {
    if (!k.item || k.roll > 0) return;
    k.hold -= dt; if (k.hold > 0) return;
    if (k.item === 'turbo') { if (Math.abs(wrapA(TA[idx(k.s + 25)] - TA[k.seg])) < 0.3) useItem(k); return; }
    let ahead = false, behind = false;
    for (const o of karts) { if (o === k) continue; const d = o.prog - k.prog; if (d > 3 && d < 45) ahead = true; if (d < -2 && d > -30) behind = true; }
    if ((k.item === 'olive' && ahead) || (k.item === 'cheese' && behind) || k.hold < -6) useItem(k);
  }
  function rollItem(k) {
    const r = rng(), p = k.place;
    if (k.ai && peques()) return r < 0.6 ? 'turbo' : 'cheese';
    if (p === 1) return r < 0.5 ? 'cheese' : r < 0.85 ? 'olive' : 'turbo';
    if (p === 4) return r < 0.55 ? 'turbo' : r < 0.85 ? 'olive' : 'cheese';
    return r < 0.34 ? 'turbo' : r < 0.67 ? 'olive' : 'cheese';
  }
  function useItem(k) {
    if (!k.item || k.roll > 0 || k.spin > 0) return;
    const it = k.item, c = Math.cos(k.a), s = Math.sin(k.a); k.item = null;
    const me = k === player() && !k.ai;
    if (it === 'turbo') { k.boost = Math.max(k.boost, tune.turbo_time); if (near(k)) sfx.boost(); if (me) msg('¡Pepperoni turbo!', 0.9); }
    else if (it === 'cheese') { puddles.push({ x: k.x - c * 48, y: k.y - s * 48, r: 34, life: 25, owner: k, imm: 0.7 }); if (near(k)) sfx.splat(); }
    else if (it === 'olive') { const o = { x: k.x + c * 34, y: k.y + s * 34, a: k.a, seg: k.seg, s: k.s, lat: 0, life: 3, owner: k, rot: 0 }; shots.push(o); if (near(k)) sfx.throw(); }
    if (k === player()) updateItemSlot(true);
  }
  const near = k => { const P = player(); return k === P || Math.hypot(k.x - P.x, k.y - P.y) < 700; };

  function spinOut(k) {
    if (k.inv > 0) return;
    k.spin = tune.spin_time; k.inv = tune.spin_time + 0.8; k.spinDir = rng() < 0.5 ? -1 : 1; k.vx *= 0.35; k.vy *= 0.35; k.boost = 0; k.charge = 0;
    for (let i = 0; i < 10; i++) addP(k.x, k.y, (fx() - 0.5) * 260, (fx() - 0.5) * 260, 0.7, 7, '#ffcf2e', 'star');
    if (k === player()) { shake = 16; sfx.hit(); if (!k.ai) msg('¡Ay! ¡Aceituna!', 1); } else if (near(k)) sfx.hit();
  }

  // ---- Physics ----
  function physics(k, c, dt) {
    const P = player(), off = Math.abs(k.lat) > half() + 4;
    k.off = off;
    let maxV = tune.max_speed * (k.ai && k !== P ? k.skill : 1);
    if (k.ai && k === P) maxV = tune.max_speed * 0.97;
    if (k.boost > 0) maxV *= tune.boost_mult;
    else if (off) maxV *= peques() && k === P ? tune.offroad_peques : tune.offroad;
    if (k.sticky > 0) maxV *= 0.35;
    const vmaxRef = tune.max_speed;
    let vf0 = k.vx * Math.cos(k.a) + k.vy * Math.sin(k.a);
    // Steering and drift
    let drifting = false;
    if (k.spin > 0) { k.spin -= dt; k.a += 13 * dt * k.spinDir; }
    else {
      const sp = clamp(Math.abs(vf0) / 150, 0, 1), fast = vf0 > vmaxRef * 0.55;
      drifting = Math.abs(c.steer) > 0.5 && fast && !off;
      const power = drifting && c.brake;
      let tr = tune.turn_rate * (1 - 0.25 * clamp(vf0 / vmaxRef, 0, 1.3)) * sp * (power ? tune.drift_turn : drifting ? 1.1 : 1);
      k.a += c.steer * tr * dt * (vf0 < -5 ? -1 : 1);
      if (drifting) k.charge += dt * (power ? 1.4 : 0.8);
      else { if (k.charge > tune.mt_time && tune.mt_boost > 0) { k.boost = Math.max(k.boost, tune.mt_boost); if (k === P && !k.ai) { sfx.mt(); msg('¡Mini turbo!', 0.7); } } k.charge = 0; }
    }
    k.drift = drifting;
    const fxh = Math.cos(k.a), fyh = Math.sin(k.a);
    let vf = k.vx * fxh + k.vy * fyh, vl = -k.vx * fyh + k.vy * fxh;
    if (k.spin > 0) { vf *= Math.exp(-2.5 * dt); }
    else if (c.brake && !drifting) { if (vf > 20) vf -= tune.brake * dt; else vf = Math.max(vf - tune.accel * 0.5 * dt, -vmaxRef * 0.3); }
    else if (c.brake && drifting) vf -= 90 * dt;
    else if (c.throttle > 0) { if (vf < maxV) vf = Math.min(maxV, vf + tune.accel * (k.boost > 0 ? 2.5 : 1) * (vf < 0 ? 2 : 1) * dt); }
    else vf *= Math.exp(-0.9 * dt);
    if (vf > maxV) vf = Math.max(maxV, vf - (off ? 950 : 520) * dt);
    vl *= Math.exp(-(drifting ? tune.grip_drift : k.spin > 0 ? 4 : tune.grip) * dt);
    k.vx = vf * fxh - vl * fyh; k.vy = vf * fyh + vl * fxh;
    // Peques: a soft hand pulls you back to the road from the grass.
    if (off && peques() && k === P && !k.ai) { const sg = Math.sign(k.lat); k.x += TY[k.seg] * sg * 45 * dt; k.y -= TX[k.seg] * sg * 45 * dt; }
    k.x += k.vx * dt; k.y += k.vy * dt;
    k.boost = Math.max(0, k.boost - dt); k.sticky = Math.max(0, k.sticky - dt); k.inv = Math.max(0, k.inv - dt); k.padCd = Math.max(0, k.padCd - dt);
    trackKart(k, false);
    // Wall at the edge of the grass
    const WR = wallR();
    if (Math.abs(k.lat) > WR) {
      const sg = Math.sign(k.lat), nx = -TY[k.seg] * sg, ny = TX[k.seg] * sg, push = Math.abs(k.lat) - WR;
      k.x -= nx * push; k.y -= ny * push;
      const vn = k.vx * nx + k.vy * ny;
      if (vn > 0) { k.vx -= nx * vn * 1.4; k.vy -= ny * vn * 1.4; k.vx *= 0.8; k.vy *= 0.8; if (k === P && vn > 120) { shake = Math.max(shake, 8); sfx.bump(); } }
      trackKart(k, false);
    }
    // Wrong way (player only)
    if (k === P) { const cs = Math.cos(k.a - TA[k.seg]); k.wrongT = cs < -0.3 && vf > 20 ? k.wrongT + dt : 0; }
    // Effects
    const sp = Math.hypot(k.vx, k.vy);
    k.dustT -= dt;
    if (k.dustT <= 0 && sp > 60) {
      k.dustT = 0.035;
      const bx = k.x - fxh * 22, by = k.y - fyh * 22;
      if (k.boost > 0) for (let j = 0; j < 2; j++) addP(bx + (fx() - 0.5) * 10, by + (fx() - 0.5) * 10, -fxh * 120 + (fx() - 0.5) * 60, -fyh * 120 + (fx() - 0.5) * 60, 0.3, 9, fx() < 0.5 ? '#ffcf2e' : '#ff5a2a', 'flame');
      if (off) addP(bx + (fx() - 0.5) * 24, by + (fx() - 0.5) * 24, -k.vx * 0.15, -k.vy * 0.15, 0.6, 8, '#8fd06a', 'dust');
      if (drifting) for (const sg of [-1, 1]) {
        addP(bx - fyh * 14 * sg, by + fxh * 14 * sg, (fx() - 0.5) * 40, (fx() - 0.5) * 40, 0.55, 9, '#e8e2f2', 'dust');
        if (k.charge > 0.3) addP(bx - fyh * 14 * sg, by + fxh * 14 * sg, (fx() - 0.5) * 160, (fx() - 0.5) * 160, 0.22, 3, k.charge > tune.mt_time ? '#ff9a1c' : '#6ad2ff', 'spark');
      }
      if (k.sticky > 0) addP(bx, by, (fx() - 0.5) * 50, (fx() - 0.5) * 50, 0.5, 6, '#ffd54a', 'dust');
    }
  }

  function collide() {
    const P = player();
    for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= KR * 2 || d < 0.01) continue;
      const nx = dx / d, ny = dy / d, ov = KR * 2 - d;
      a.x -= nx * ov / 2; a.y -= ny * ov / 2; b.x += nx * ov / 2; b.y += ny * ov / 2;
      const vr = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vr < 0) { const jv = -vr * 0.8; a.vx -= nx * jv * 0.5; a.vy -= ny * jv * 0.5; b.vx += nx * jv * 0.5; b.vy += ny * jv * 0.5; }
      if ((a === P || b === P) && vr < -90) { shake = Math.max(shake, 6); sfx.bump(); }
    }
  }

  function items(dt) {
    const P = player();
    for (const b of boxes) {
      if (b.t > 0) { b.t -= dt; continue; }
      for (const k of karts) {
        if (Math.hypot(k.x - b.x, k.y - b.y) > 32) continue;
        b.t = tune.box_respawn;
        for (let i = 0; i < 8; i++) addP(b.x, b.y, (fx() - 0.5) * 300, (fx() - 0.5) * 300, 0.5, 6, ['#ffcf2e', '#e3173e', '#8a4dff', '#fff'][i % 4], 'spark');
        if (!k.item && k.roll <= 0) { k.roll = tune.roulette; k.next = rollItem(k); k.hold = 1 + rng() * 3; }
        if (k === P && !k.ai) sfx.box();
        break;
      }
    }
    for (const p of pads) for (const k of karts) {
      if (k.padCd > 0) continue;
      const dx = k.x - p.x, dy = k.y - p.y, c = Math.cos(p.a), s = Math.sin(p.a), al = dx * c + dy * s, ac2 = -dx * s + dy * c;
      if (Math.abs(al) < 36 && Math.abs(ac2) < 34) { k.boost = Math.max(k.boost, tune.pad_boost); k.padCd = 0.5; if (k === P && !k.ai) { sfx.pad(); msg('¡Turbo!', 0.6); } }
    }
    for (const k of karts) if (k.roll > 0) {
      k.roll -= dt;
      if (k === P) { k.rollTick -= dt; if (k.rollTick <= 0) { k.rollTick = 0.08; if (!k.ai) sfx.roll(); updateItemSlot(true); } }
      if (k.roll <= 0) { k.item = k.next; if (k === P) { updateItemSlot(true); if (!k.ai) sfx.item(); } }
    }
    for (let i = puddles.length - 1; i >= 0; i--) {
      const q = puddles[i]; q.life -= dt; q.imm -= dt;
      let gone = q.life <= 0;
      for (const k of karts) {
        if (gone || (k === q.owner && q.imm > 0) || k.inv > 0) continue;
        if (Math.hypot(k.x - q.x, k.y - q.y) < q.r + 14) {
          gone = true; k.sticky = tune.sticky_time; k.vx *= 0.55; k.vy *= 0.55; k.inv = 0.5;
          for (let j = 0; j < 10; j++) addP(q.x, q.y, (fx() - 0.5) * 200, (fx() - 0.5) * 200, 0.6, 8, '#ffd54a', 'dust');
          if (k === P) { shake = Math.max(shake, 8); sfx.splat(); if (!k.ai) msg('¡Queso pegajoso!', 0.9); } else if (near(k)) sfx.splat();
        }
      }
      if (gone) puddles.splice(i, 1);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const o = shots[i]; o.life -= dt; o.rot += dt * 14;
      trackKart(o, false);
      const tp = at(o.s + 8, clamp(o.lat, -half() * 0.6, half() * 0.6) * 0.8);
      const want = Math.atan2(tp.y - o.y, tp.x - o.x); o.a += clamp(wrapA(want - o.a), -7 * dt, 7 * dt);
      o.x += Math.cos(o.a) * tune.olive_speed * dt; o.y += Math.sin(o.a) * tune.olive_speed * dt;
      let gone = o.life <= 0;
      for (const k of karts) {
        if (gone || (k === o.owner && o.life > 2.6) || k.spin > 0) continue;
        if (Math.hypot(k.x - o.x, k.y - o.y) < KR + 12) { gone = true; spinOut(k); }
      }
      if (gone) { for (let j = 0; j < 6; j++) addP(o.x, o.y, (fx() - 0.5) * 220, (fx() - 0.5) * 220, 0.4, 5, '#3a2a40', 'dust'); shots.splice(i, 1); }
    }
  }

  function addP(x, y, vx, vy, life, size, col, kind) { if (parts.length > 500) parts.shift(); parts.push({ x, y, vx, vy, life, max: life, size, col, kind }); }

  /** One fixed simulation step. */
  function step(dt) {
    if (scene === 'count') {
      countT -= dt;
      const n = Math.ceil(countT);
      if (n !== lastCount && n >= 1 && n <= 3) { lastCount = n; showCount(String(n)); sfx.beep(); }
      if (countT <= 0) { scene = 'race'; showCount('¡YA!'); sfx.go(); humStart(); }
    }
    if (scene !== 'count') {
      time += dt;
      const P = player();
      for (const k of karts) {
        // Rubber band: rivals speed up when far behind Pumo and ease off when far ahead (only in a race).
        const racing = scene === 'race' && !P.ai;
        const gap = racing ? (P.prog - k.prog) / (N * 0.25) : 0;
        k.skill = k.base + clamp(gap, -1, 1) * tune.rubber;
        const c = k.ai ? aiControl(k) : playerControl(k, dt);
        if (k.ai) aiItems(k, dt);
        physics(k, c, dt);
      }
      collide(); items(dt); rankKarts();
      if (scene === 'finish') {
        finishT += dt;
        if (finished >= karts.length || finishT > tune.finish_wait) endRace();
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96;
    }
    shake = Math.max(0, shake - dt * 30);
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#pkMsg').classList.remove('on'); }
  }

  function playerFinished() {
    const P = player(); P.ai = true; scene = 'finish'; finishT = 0;
    const pl = P.finPlace;
    msg(pl === 1 ? '¡META! ¡1º!' : `¡META! ${ord(pl)}`, 3);
    if (pl === 1) { sfx.win(); burstConfetti(); } else sfx.final();
    $('.skip').hidden = false;
  }
  function endRace() {
    if (scene === 'end') return;
    scene = 'end'; humStop();
    const P = player(), order = rankKarts(), pl = P.place, tm = P.fin || time;
    SAVE.races++; if (pl === 1) SAVE.wins++;
    if (P.fin) submitScore(P.fin);
    const m = SAVE.mode, rec = P.fin && (!SAVE.best[m] || P.fin < SAVE.best[m]);
    if (rec) SAVE.best[m] = P.fin;
    if (P.bestLap && (!SAVE.lap[m] || P.bestLap < SAVE.lap[m])) SAVE.lap[m] = P.bestLap;
    persist();
    $('#pkEndT').textContent = pl === 1 ? '¡Ganaste! \uE697' : pl === 2 ? '¡2º lugar! ¡Muy bien!' : pl === 3 ? '3º lugar. ¡Casi!' : '4º lugar. ¡Otra vez!';
    const col = k => `<div class="step s${k.place}${k === P ? ' me' : ''}"><div class="face" style="--c:${k.col}"><img src="${IMG[k.id]}" alt=""></div><b>${ord(k.place)}</b><span>${k.name}</span><i></i></div>`;
    const [a, b, c, d] = order;
    $('#pkPodium').innerHTML = col(b) + col(a) + col(c) + `<p class="fourth">${ord(4)} ${d.name}</p>`;
    $('#pkEndS').innerHTML = `Tu tiempo: <b>${fmt(tm)}</b>${rec ? ' <em>\uE68C ¡Nuevo récord!</em>' : ''}<br>Mejor tiempo: ${fmt(SAVE.best[m])} · Vuelta más rápida: ${fmt(SAVE.lap[m])}`;
    $('.skip').hidden = true; msg('');
    show('end');
    if (pl === 1) burstConfetti(); else if (pl > 2) sfx.lose();
  }
  function burstConfetti() {
    const cols = ['#e3173e', '#ffcf2e', '#8a4dff', '#36b24f', '#fff', '#ff8a1c'];
    for (let i = 0; i < 160; i++) confetti.push({ x: fx() * W, y: -20 - fx() * H * 0.6, vx: (fx() - 0.5) * 80, vy: 120 + fx() * 160, r: fx() * 6, vr: (fx() - 0.5) * 10, s: 6 + fx() * 6, c: cols[i % cols.length], life: 5 });
  }

  // ---- HUD ----
  let lastHud = '';
  function msg(t, d = 1.2) { const el = $('#pkMsg'); el.textContent = t; el.classList.toggle('on', !!t); msgT = t ? d : 0; }
  function showCount(t) { const el = $('#pkCount'); el.textContent = t; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  let slotKey = '';
  function updateItemSlot(force) {
    const P = player(); if (!P) return;
    let key = P.item || '', rolling = P.roll > 0;
    if (rolling) key = ['turbo', 'cheese', 'olive'][Math.floor(P.roll / 0.08) % 3];
    const k2 = key + (rolling ? 'r' : '');
    if (!force && k2 === slotKey) return; slotKey = k2;
    const el = $('#pkItem'), btn = $('.item');
    el.innerHTML = key ? `<img src="${IMG[ITEMS[key].img]}" alt="${ITEMS[key].name}">` : '?';
    btn.classList.toggle('ready', !!P.item && !rolling); btn.classList.toggle('empty', !key);
  }
  function hud() {
    const P = player(); if (!P) return;
    const L = tune.laps, lap = clamp(P.maxLap + 1, 1, L);
    const s = `${P.place}|${lap}|${fmt(time)}`;
    if (s !== lastHud) { lastHud = s; $('#pkPos').textContent = ord(P.place); $('#pkLap').textContent = `${lap}/${L}`; $('#pkTime').textContent = scene === 'count' ? '0:00.0' : fmt(time) === '—' ? '0:00.0' : fmt(time); }
    if (P.wrongT > 1.2 && scene === 'race' && msgT <= 0) msg('¡Al revés! Da la vuelta \uE678', 0.5);
  }

  // ---- Drawing ----
  function render(rdt) {
    const P = player(); if (!P || !W) return;
    // Camera: follows Pumo, turns with the kart (not with a spin), zooms out a bit at speed.
    const sp = Math.hypot(P.vx, P.vy);
    const k1 = 1 - Math.exp(-rdt * 10), k2 = 1 - Math.exp(-rdt * 3.5);
    cam.x += (P.x - cam.x) * k1; cam.y += (P.y - cam.y) * k1;
    if (P.spin <= 0) cam.a += wrapA(P.a - cam.a) * k2;
    const anchorY = H * 0.68, ahead = tune.cam_ahead + clamp(sp / tune.max_speed, 0, 1.5) * 80;
    let zt = anchorY / ahead; zt = Math.min(zt, W / 380);
    cam.z += (zt - cam.z) * (1 - Math.exp(-rdt * 2)); if (!isFinite(cam.z) || cam.z <= 0) cam.z = zt;
    zoom = cam.z;
    const shk = shake * tune.shake, sx = (fx() - 0.5) * shk, sy = (fx() - 0.5) * shk;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#d9cbb0'; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2 + sx, anchorY + sy); ctx.scale(zoom, zoom); ctx.rotate(-cam.a - Math.PI / 2); ctx.translate(-cam.x, -cam.y);
    const R = Math.hypot(W / 2, Math.max(anchorY, H - anchorY)) / zoom + 40;
    const vis = (x, y, r) => Math.abs(x - cam.x) < R + r && Math.abs(y - cam.y) < R + r;
    const up = cam.a + Math.PI / 2; // rotate by this to draw upright on screen
    // City block lines
    ctx.strokeStyle = 'rgba(120,100,80,.18)'; ctx.lineWidth = 6; ctx.beginPath();
    const g0x = Math.floor((cam.x - R) / 240) * 240, g0y = Math.floor((cam.y - R) / 240) * 240;
    for (let x = g0x; x < cam.x + R; x += 240) { ctx.moveTo(x, cam.y - R); ctx.lineTo(x, cam.y + R); }
    for (let y = g0y; y < cam.y + R; y += 240) { ctx.moveTo(cam.x - R, y); ctx.lineTo(cam.x + R, y); }
    ctx.stroke();
    // Buildings and pizzerías
    for (const b of buildings) if (vis(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h))) drawBuilding(b, up);
    // Road layers
    const WR = wallR(), HW = half();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#5f1fc2'; ctx.lineWidth = 2 * WR + 26; ctx.stroke(trackPath);
    ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 2 * WR + 12; ctx.stroke(trackPath);
    ctx.strokeStyle = '#6cc24a'; ctx.lineWidth = 2 * WR; ctx.stroke(trackPath);
    ctx.strokeStyle = '#62b642'; ctx.lineWidth = 2 * HW + 70; ctx.stroke(trackPath);
    for (const t of tufts) if (vis(t.x, t.y, 10)) { ctx.fillStyle = t.f ? '#ffcf2e' : '#4fa23a'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#e3173e'; ctx.lineWidth = 2 * HW + 18; ctx.stroke(trackPath);
    ctx.setLineDash([26, 26]); ctx.strokeStyle = '#ffffff'; ctx.stroke(trackPath); ctx.setLineDash([]);
    ctx.strokeStyle = '#4b4763'; ctx.lineWidth = 2 * HW; ctx.stroke(trackPath);
    ctx.setLineDash([34, 40]); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5; ctx.stroke(trackPath); ctx.setLineDash([]);
    // Start line + grid
    drawStart(HW);
    for (const p of pads) if (vis(p.x, p.y, 60)) drawPad(p);
    for (const q of puddles) if (vis(q.x, q.y, 50)) drawPuddle(q);
    for (const b of boxes) if (b.t <= 0 && vis(b.x, b.y, 40)) drawBox(b, up);
    for (const p of parts) if (p.kind === 'dust' && vis(p.x, p.y, 20)) { const f = p.life / p.max; ctx.globalAlpha = f * 0.7; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.8 - f), 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    // Karts: far ones first so Pumo is on top
    for (const k of karts.slice().sort((a, b) => (b === P) - (a === P))) if (vis(k.x, k.y, 60)) drawKart(k, up);
    for (const o of shots) if (vis(o.x, o.y, 30)) drawOlive(o);
    for (const p of parts) if (p.kind !== 'dust' && vis(p.x, p.y, 20)) {
      const f = p.life / p.max; ctx.globalAlpha = Math.min(1, f * 1.5); ctx.fillStyle = p.col;
      if (p.kind === 'star') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 8); star(p.size); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.kind === 'flame' ? f : 1), 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    for (const t of trees) if (vis(t.x, t.y, t.r + 10)) drawTree(t);
    drawBanner(HW);
    drawMap();
    drawConfetti(rdt);
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function star(r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); ctx.fill(); }
  function drawBuilding(b, up) {
    ctx.fillStyle = 'rgba(40,20,60,.22)'; rr(b.x + 10, b.y + 12, b.w, b.h, 10); ctx.fill();
    if (b.pizza) {
      ctx.fillStyle = '#fff8ec'; rr(b.x, b.y, b.w, b.h, 10); ctx.fill(); ctx.strokeStyle = '#e3173e'; ctx.lineWidth = 6; ctx.stroke();
      // Striped awning along one side
      const n = 8, aw = 26;
      for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e3173e'; const t = b.w / n; ctx.fillRect(b.x + i * t, b.side % 2 ? b.y + b.h - aw : b.y, t, aw); }
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2 + (b.side % 2 ? -12 : 12);
      if (ok(imgs.pizza)) ctx.drawImage(imgs.pizza, cx - 34, cy - 34, 68, 68);
      else { ctx.fillStyle = '#ffcf2e'; ctx.beginPath(); ctx.arc(cx, cy, 32, 0, 7); ctx.fill(); }
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(up);
      ctx.font = 'bold 17px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.strokeText(b.name, 0, 52); ctx.fillStyle = '#c40f33'; ctx.fillText(b.name, 0, 52);
      ctx.restore();
    } else {
      ctx.fillStyle = b.roof; rr(b.x, b.y, b.w, b.h, 10); ctx.fill(); ctx.strokeStyle = 'rgba(31,29,58,.35)'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(b.x + 14, b.y + 14, b.w - 28, b.h - 28, 6); ctx.fill();
      ctx.fillStyle = 'rgba(31,29,58,.25)';
      for (let i = 0; i < b.vents + 1; i++) ctx.fillRect(b.x + 24 + i * 34, b.y + b.h - 44, 22, 22);
    }
  }
  function drawTree(t) {
    ctx.fillStyle = 'rgba(30,40,20,.25)'; ctx.beginPath(); ctx.arc(t.x + 8, t.y + 10, t.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#2f8f3a'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#46b24a'; ctx.beginPath(); ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.62, 0, 7); ctx.fill();
  }
  function drawStart(HW) {
    const p = at(0), c = Math.cos(p.a), s = Math.sin(p.a);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    const sq = 13, n = Math.ceil(2 * HW / sq);
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { ctx.fillStyle = (i + r) % 2 ? '#1f1d3a' : '#fff'; ctx.fillRect(-sq + r * sq, -HW + i * sq, sq, Math.min(sq, HW * 2 - i * sq)); }
    // Grid boxes
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3;
    for (let sl = 0; sl < 4; sl++) { const row = Math.floor(sl / 2), col = sl % 2, d = -(2.5 + row * 4.5 + col * 1.2) * SP; ctx.beginPath(); ctx.moveTo(d + 26, (col ? 1 : -1) * 40 - 20); ctx.lineTo(d + 26, (col ? 1 : -1) * 40 + 20); ctx.stroke(); }
    // PUMO painted on the road
    ctx.rotate(Math.PI / 2); ctx.font = 'bold 46px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillText('PUMO', 0, -140);
    ctx.restore(); void c; void s;
  }
  function drawBanner(HW) {
    const p = at(1.5);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-4, -HW - 30, 20, 2 * HW + 60);
    ctx.fillStyle = '#5f1fc2'; ctx.beginPath(); ctx.arc(0, -HW - 34, 10, 0, 7); ctx.arc(0, HW + 34, 10, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.92; ctx.fillStyle = '#e3173e'; ctx.fillRect(-12, -HW - 30, 24, 2 * HW + 60); ctx.globalAlpha = 1;
    ctx.rotate(Math.PI / 2); ctx.font = 'bold 20px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff'; ctx.fillText('\uE68C PUMO KART \uE68C META \uE68C', 0, 1);
    ctx.restore();
  }
  function drawPad(p) {
    const t = performance.now() / 1000;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    ctx.fillStyle = '#ffcf2e'; rr(-38, -34, 76, 68, 14); ctx.fill(); ctx.strokeStyle = '#c77a00'; ctx.lineWidth = 4; ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const glow = (Math.sin(t * 8 - i * 1.3) + 1) / 2;
      ctx.fillStyle = `rgba(227,23,62,${0.45 + glow * 0.55})`;
      // A pizza-slice chevron pointing forward
      ctx.beginPath(); const x0 = -26 + i * 20; ctx.moveTo(x0, -24); ctx.lineTo(x0 + 18, 0); ctx.lineTo(x0, 24); ctx.lineTo(x0 + 8, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function drawBox(b, up) {
    const t = performance.now() / 1000, s = 1 + Math.sin(t * 4 + b.ph) * 0.08;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(up + Math.sin(t * 2 + b.ph) * 0.25); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(-15, -11, 32, 32, 8); ctx.fill();
    const g = ctx.createLinearGradient(-16, -16, 16, 16); g.addColorStop(0, '#ff4a5c'); g.addColorStop(1, '#8a4dff');
    ctx.fillStyle = g; rr(-17, -17, 34, 34, 8); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 2);
    ctx.restore();
  }
  function drawPuddle(q) {
    ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.arc(q.x + 20, q.y + 8, q.r * 0.6, 0, 7); ctx.arc(q.x - 16, q.y + 14, q.r * 0.55, 0, 7); ctx.fill();
    ctx.fillStyle = '#f0b020'; ctx.beginPath(); ctx.arc(q.x - 8, q.y - 6, 6, 0, 7); ctx.arc(q.x + 12, q.y + 4, 4, 0, 7); ctx.arc(q.x - 4, q.y + 14, 5, 0, 7); ctx.fill();
  }
  function drawOlive(o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot);
    if (ok(imgs.aceituna)) ctx.drawImage(imgs.aceituna, -16, -16, 32, 32);
    else { ctx.fillStyle = '#2a2030'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#7a3a3a'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function drawKart(k, up) {
    ctx.save(); ctx.translate(k.x, k.y);
    if (k.boost > 0) { ctx.fillStyle = 'rgba(255,170,40,.35)'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fill(); }
    ctx.save(); ctx.rotate(k.a);
    ctx.fillStyle = 'rgba(20,10,40,.28)'; rr(-22, -14, 48, 34, 10); ctx.fill();
    ctx.fillStyle = '#1f1d3a';
    for (const [wx, wy] of [[13, -17], [13, 17], [-14, -18], [-14, 18]]) { rr(wx - 7, wy - 4.5, 14, 9, 3); ctx.fill(); }
    ctx.fillStyle = k.col; rr(-24, -15, 48, 30, 11); ctx.fill(); ctx.strokeStyle = k.dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(4, -10, 16, 20, 7); ctx.fill();
    ctx.fillStyle = k.dark; ctx.fillRect(-28, -17, 6, 34);
    if (k.drift && k.charge > 0.3) { ctx.fillStyle = k.charge > tune.mt_time ? '#ff9a1c' : '#6ad2ff'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(-16, 19 * sg, 4, 0, 7); ctx.fill(); } }
    ctx.restore();
    // Driver, upright on screen
    ctx.rotate(up + (k.spin > 0 ? k.spin * 9 * k.spinDir : 0));
    const im = imgs[k.id], hgt = 44;
    if (ok(im)) { const w = hgt * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, -w / 2, -hgt * 0.72, w, hgt); }
    else { ctx.fillStyle = k.col; ctx.beginPath(); ctx.arc(0, -10, 16, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-5, -12, 4, 0, 7); ctx.arc(5, -12, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#1f1d3a'; ctx.beginPath(); ctx.arc(-5, -12, 2, 0, 7); ctx.arc(5, -12, 2, 0, 7); ctx.fill(); }
    if (k.sticky > 0) { ctx.fillStyle = 'rgba(255,213,74,.8)'; ctx.beginPath(); ctx.arc(0, 10, 12, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function drawMap() {
    if (!mapT || $('.hud').hidden) return;
    const { sc, ox, oy, mw, mh } = mapT;
    mctx.setTransform(DPR, 0, 0, DPR, 0, 0); mctx.clearRect(0, 0, mw, mh);
    mctx.save(); mctx.translate(ox, oy); mctx.scale(sc, sc);
    mctx.lineJoin = 'round';
    mctx.strokeStyle = '#fff'; mctx.lineWidth = 7 / sc; mctx.stroke(trackPath);
    mctx.strokeStyle = '#4b4763'; mctx.lineWidth = 4 / sc; mctx.stroke(trackPath);
    const p0 = at(0); mctx.fillStyle = '#ffcf2e'; mctx.fillRect(p0.x - 4 / sc, p0.y - 6 / sc, 8 / sc, 12 / sc);
    const P = player();
    for (const k of karts.slice().reverse()) {
      mctx.fillStyle = k.col; mctx.strokeStyle = '#fff'; mctx.lineWidth = 2 / sc;
      mctx.beginPath(); mctx.arc(k.x, k.y, (k === P ? 5.5 : 4) / sc, 0, 7); mctx.fill(); if (k === P) mctx.stroke();
    }
    mctx.restore();
  }
  function drawConfetti(rdt) {
    if (!confetti.length && !fxDirty) return;
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0); fctx.clearRect(0, 0, W, H); fxDirty = confetti.length > 0;
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i]; c.life -= rdt; c.x += c.vx * rdt; c.y += c.vy * rdt; c.r += c.vr * rdt; c.vx += Math.sin(c.life * 3 + i) * 10 * rdt;
      if (c.life <= 0 || c.y > H + 20) { confetti.splice(i, 1); continue; }
      fctx.save(); fctx.translate(c.x, c.y); fctx.rotate(c.r); fctx.fillStyle = c.c; fctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2); fctx.restore();
    }
  }
  let fxDirty = false;

  // ---- Screens ----
  function show(name) {
    root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name));
    const inGame = name === null || name === 'pause' || name === 'end';
    $('.hud').hidden = !inGame || name === 'end';
    root.classList.toggle('pk-playing', name === null);
  }
  function refreshTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === SAVE.mode));
    const m = SAVE.mode, b = SAVE.best[m];
    $('#pkBest').textContent = b ? `\uE63F Mejor tiempo (${m === 'peques' ? 'Peques' : 'Normal'}): ${fmt(b)} · \uE697 ${SAVE.wins}` : '';
  }
  function goTitle() { paused = false; humStop(); confetti = []; fxDirty = true; newRace(true); show('title'); refreshTitle(); }
  function play() { ac(); confetti = []; fxDirty = true; newRace(false); show(null); resize(); }
  function pause(p) {
    if (scene === 'attract' || scene === 'end') return;
    paused = p; show(p ? 'pause' : null); humSet(0, false, p);
  }

  // ---- Input ----
  on(root, 'click', e => {
    const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const md = e.target.closest('[data-mode]'); if (md) { ac(); sfx.click(); SAVE.mode = md.dataset.mode; persist(); refreshTitle(); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    ac(); const k = a.dataset.a; if (k !== 'mute') sfx.click();
    if (k === 'mute') setMuted(!SAVE.muted);
    else if (k === 'play' || k === 'again') play();
    else if (k === 'help') show('help');
    else if (k === 'back' || k === 'menu') goTitle();
    else if (k === 'pause') pause(true);
    else if (k === 'resume') pause(false);
    else if (k === 'podium') endRace();
  });
  root.querySelectorAll('[data-k]').forEach(btn => {
    const k = btn.dataset.k;
    on(btn, 'pointerdown', e => {
      e.preventDefault(); ac();
      if (k === 'item') { const P = player(); if (P && !P.ai && (scene === 'race')) useItem(P); btn.classList.add('down'); return; }
      try { btn.setPointerCapture(e.pointerId); } catch (er) { /* no capture */ }
      ptr[k].add(e.pointerId); btn.classList.add('down');
    });
    const up = e => { if (ptr[k]) ptr[k].delete(e.pointerId); if (!ptr[k] || !ptr[k].size) btn.classList.remove('down'); };
    on(btn, 'pointerup', up); on(btn, 'pointercancel', up); on(btn, 'lostpointercapture', up);
  });
  on(root, 'contextmenu', e => e.preventDefault());
  const KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowDown: 'brake', s: 'brake', S: 'brake' };
  on(window, 'keydown', e => {
    const onTitle = $('[data-s="title"]').classList.contains('on'), onEnd = $('[data-s="end"]').classList.contains('on');
    if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = true; if (scene !== 'attract') e.preventDefault(); return; }
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { if (scene !== 'attract') e.preventDefault(); return; }
    if (e.key === ' ' || e.key === 'x' || e.key === 'X' || e.key === 'Shift') {
      if (onTitle || onEnd) return;
      e.preventDefault(); if (!e.repeat) { const P = player(); if (P && !P.ai && scene === 'race' && !paused) useItem(P); }
      return;
    }
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (scene === 'count' || scene === 'race' || scene === 'finish') pause(!paused); return; }
    if (e.key === 'Enter') { if (onTitle) { e.preventDefault(); ac(); play(); } else if (onEnd) { e.preventDefault(); play(); } }
  });
  on(window, 'keyup', e => { if (KEYMAP[e.key]) keys[KEYMAP[e.key]] = false; });
  on(window, 'blur', () => { keys.left = keys.right = keys.brake = false; });
  on(window, 'resize', resize);
  on(document, 'visibilitychange', () => { if (document.hidden) { persist(); if ((scene === 'race' || scene === 'count') && !paused) pause(true); } });

  // ---- Loop ----
  let raf = 0, last = performance.now(), acc = 0;
  function frame(t) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t;
    if (!paused) { acc += dt; let n = 0; while (acc >= STEP && n < 24) { step(STEP); acc -= STEP; n++; } if (n >= 24) acc = 0; }
    render(dt);
    if (scene !== 'attract') { hud(); updateItemSlot(false); }
    const P = player();
    if (P && hum) humSet(clamp(Math.hypot(P.vx, P.vy) / tune.max_speed, 0, 1.5), P.boost > 0, paused || scene === 'end');
  }

  // Test hook (only with ?debug=1 or ?auto=1): run the simulation synchronously and read the state.
  if (params.has('debug') || auto) {
    window.__pk = {
      sim(sec) { const n = Math.round(sec / STEP); for (let i = 0; i < n && scene !== 'end'; i++) step(STEP); hud(); return this.state(); },
      state() { return { scene, time: +time.toFixed(2), paused, karts: karts.map(k => ({ id: k.id, lap: k.lap, maxLap: k.maxLap, place: k.place, fin: +k.fin.toFixed(2), finPlace: k.finPlace, off: k.off, item: k.item, ai: k.ai })) }; },
    };
  }

  setMuted(SAVE.muted);
  resize();
  goTitle();
  raf = requestAnimationFrame(frame);

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    persist();
    humStop();
    offs.forEach(f => f());
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    if (window.__pk) delete window.__pk;
    root.innerHTML = '';
  };
}
