// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Pumo Pizzería Tycoon: an isometric Three.js diorama of your pizzería plus a small business sim.
// Customers queue, order, wait, eat and review; staff cook, bake, charge and deliver; you set the
// menu and prices, buy ingredients, hire, build and open more locales across the city.
//
// Sections: DATA (catalogs) · MARKUP · mount(): utils/rng/save/audio · three.js setup · geometry
// kit · world (room, street) · characters · simulation · UI (HUD, sheets, build, tutorial,
// missions, summary) · input · loop · cleanup.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CONFIG } from './config';

// =====================================================================================
// DATA
// =====================================================================================
const HOME = '/games/pumocman/home/';
const ICON = id => `/games/pumocman/pumocman/ingredients/${id}.webp`;
/** The 16 brand ingredients: pack price (coins per pack) and shelf life in days. */
const ING = {
  queso: { name: 'Queso', pack: 16, life: 5 },
  tomate: { name: 'Tomate', pack: 9, life: 4 },
  pina: { name: 'Piña', pack: 13, life: 6 },
  pimiento_rojo: { name: 'Pimiento rojo', pack: 11, life: 4 },
  bacon: { name: 'Bacon', pack: 19, life: 5 },
  aceituna_negra: { name: 'Aceituna negra', pack: 13, life: 10 },
  champinon: { name: 'Champiñón', pack: 12, life: 3 },
  jamon: { name: 'Jamón', pack: 17, life: 5 },
  huevo: { name: 'Huevo', pack: 9, life: 6 },
  pimiento_verde: { name: 'Pimiento verde', pack: 10, life: 4 },
  pepperoni: { name: 'Pepperoni', pack: 20, life: 6 },
  cebolla: { name: 'Cebolla', pack: 7, life: 8 },
  atun: { name: 'Atún', pack: 19, life: 10 },
  chile: { name: 'Chile', pack: 10, life: 7 },
  roquefort: { name: 'Roquefort', pack: 24, life: 6 },
  albahaca: { name: 'Albahaca', pack: 9, life: 3 },
};
const ING_IDS = Object.keys(ING);
/** Pizzas: recipe (ingredient → units), reference price, quality and when the recipe unlocks. */
const PIZZAS = [
  { id: 'margarita', name: 'Margarita', rec: { queso: 1, tomate: 1, albahaca: 1 }, ref: 9, q: 0.85, col: '#2f8a2f', need: null },
  { id: 'pepperoni', name: 'Pepperoni', rec: { queso: 1, tomate: 1, pepperoni: 1 }, ref: 11, q: 0.95, col: '#c8321e', need: null },
  { id: 'hawaiana', name: 'Hawaiana PUMO', rec: { queso: 1, tomate: 1, jamon: 1, pina: 1 }, ref: 12, q: 1, col: '#ffcf2e', need: { day: 2 } },
  { id: 'vegetal', name: 'Vegetal', rec: { queso: 1, tomate: 1, pimiento_verde: 1, pimiento_rojo: 1, champinon: 1, cebolla: 1 }, ref: 12, q: 0.95, col: '#5a8f2e', need: { day: 2 } },
  { id: 'atun', name: 'Atún y cebolla', rec: { queso: 1, tomate: 1, atun: 1, cebolla: 1 }, ref: 12, q: 0.95, col: '#8aa0b8', need: { day: 3 } },
  { id: 'cuatro', name: '4 quesos', rec: { queso: 2, roquefort: 1, albahaca: 1 }, ref: 13, q: 1.05, col: '#f2e3c4', need: { rep: 3.5 } },
  { id: 'diabla', name: 'Diabla', rec: { queso: 1, tomate: 1, pepperoni: 1, chile: 1, bacon: 1 }, ref: 14, q: 1.05, col: '#e3173e', need: { day: 4 } },
  { id: 'especial', name: 'Especial PUMO', rec: { queso: 1, tomate: 1, pepperoni: 1, champinon: 1, bacon: 1, huevo: 1, aceituna_negra: 1 }, ref: 17, q: 1.2, col: '#8a4dff', need: { rep: 4 } },
];
const PZ = Object.fromEntries(PIZZAS.map(p => [p.id, p]));
/** Neighbourhoods: demand curve (hour peaks), price sensitivity, rent, cost and stars to open. */
const HOODS = [
  { id: 'centro', name: 'Centro', emo: '\uE622', blurb: 'Un poco de todo: comidas y cenas.', peaks: [[13.5, 1, 1.1], [21, 1, 1.2]], sens: 1, kids: 0.2, rent: 30, cost: 0, rep: 0, pal: ['#f5b04a', '#ff8a7a', '#8f6fd8', '#7ec8a5'], fav: 'pepperoni' },
  { id: 'escuela', name: 'Barrio del Cole', emo: '\uE67F', blurb: 'Muchos peques: comida y merienda. Buscan precios bajos.', peaks: [[13.5, 0.9, 0.9], [17.5, 1.1, 1]], sens: 1.4, kids: 0.75, rent: 25, cost: 1500, rep: 3.3, pal: ['#ffcf2e', '#ff9ad5', '#5aa8ff', '#9be07a'], fav: 'hawaiana' },
  { id: 'oficinas', name: 'Oficinas', emo: '\uE66E', blurb: 'Una hora de comida a tope. Pagan más.', peaks: [[13.6, 1.5, 0.85], [20.5, 0.35, 1]], sens: 0.7, kids: 0.05, rent: 45, cost: 2500, rep: 3.6, pal: ['#8aa0b8', '#6f86a8', '#b7c4d6', '#9aa7ff'], fav: 'vegetal' },
  { id: 'plaza', name: 'Plaza Mayor', emo: '\uE63D', blurb: 'De noche se llena. Ideal para cenas.', peaks: [[14, 0.6, 1.2], [21.5, 1.5, 1.2]], sens: 0.9, kids: 0.3, rent: 55, cost: 4000, rep: 4, pal: ['#e3173e', '#ffcf2e', '#8a4dff', '#ff8a3a'], fav: 'especial' },
  { id: 'puerto', name: 'Puerto', emo: '\uE603', blurb: 'Marineros con hambre todo el día. ¡Les encanta el atún!', peaks: [[13, 1, 1.6], [20.5, 1.1, 1.5]], sens: 1, kids: 0.15, rent: 50, cost: 6000, rep: 4.2, pal: ['#5aa8ff', '#fff8ec', '#e3173e', '#7ec8a5'], fav: 'atun' },
];
const HOOD = Object.fromEntries(HOODS.map(h => [h.id, h]));
/** Staff roles: base wage per day. */
const ROLES = {
  cook: { name: 'Cocinero', plural: 'Cocineros', emo: '\uE620', wage: 40, what: 'Prepara y hornea las pizzas' },
  cash: { name: 'Cajero', plural: 'Cajeros', emo: '\uE677', wage: 30, what: 'Toma los pedidos y cobra' },
  driver: { name: 'Repartidor', plural: 'Repartidores', emo: '\uE66B', wage: 34, what: 'Lleva pedidos por teléfono' },
};
const FIRST = ['Pumi', 'Lila', 'Tito', 'Momo', 'Nina', 'Rufo', 'Kiko', 'Bela', 'Dani', 'Uma', 'Coco', 'Fito', 'Luz', 'Pipo', 'Mila', 'Teo', 'Gala', 'Nico', 'Rita', 'Bruno'];
/** Things to build. cat: table / deco / oven. amb = ambience points. */
const ITEMS = {
  table2: { name: 'Mesa (2)', emo: '\uE61B', price: 60, amb: 1, cat: 'table', seats: [[-1, 0], [1, 0]], desc: '2 sitios para comer' },
  table4: { name: 'Mesa grande (4)', emo: '\uE681', price: 140, amb: 2, cat: 'table', seats: [[-1, 0], [1, 0], [0, -1], [0, 1]], desc: '4 sitios para comer' },
  plant: { name: 'Planta', emo: '\uE640', price: 30, amb: 6, cat: 'deco', desc: '+6 ambiente' },
  lamp: { name: 'Farolillo', emo: '\uE68E', price: 45, amb: 8, cat: 'deco', desc: '+8 ambiente, brilla de noche' },
  statue: { name: 'Estatua Pumo', emo: '\uE673', price: 120, amb: 16, cat: 'deco', desc: '+16 ambiente' },
  arcade: { name: 'Maquinita', emo: '\uE627', price: 150, amb: 14, cat: 'deco', desc: '+14 ambiente (¡doble con peques!)' },
  fountain: { name: 'Fuente', emo: '\uE643', price: 220, amb: 24, cat: 'deco', desc: '+24 ambiente' },
  oven: { name: 'Horno', emo: '\uE63E', price: 300, amb: 0, cat: 'oven', desc: 'Más hornos = más pizzas a la vez' },
};
const SIZES = [[8, 7], [10, 8], [12, 9]];   // room sizes (W × D cells) by expansion level
const EXPAND_COST = [0, 450, 1000];
const STAR_LINES = {
  5: ['¡La {p} está buenísima!', '¡La mejor pizza del barrio!', '¡Volveré mañana!', '¡Me chupo los dedos!', '¡Qué rápido y qué rico!'],
  4: ['Muy rica la {p}.', 'Buen sitio, me gusta.', 'La {p}, muy buena.', 'Rica y calentita.'],
  3: ['Normalita.', 'Estaba bien, sin más.', 'Bien, pero esperé un poco.'],
  2: ['Tardaron bastante…', 'Un poco cara, ¿no?', 'Esperaba más.'],
  1: ['¡Tardaron muchísimo!', '¡Me fui sin comer!', '¡Carísima!', 'No vuelvo…'],
};
const SLOW_LINES = ['¡Tardaron muchísimo!', '¡Qué cola más larga!', 'Me cansé de esperar…'];
const PRICE_LINES = ['¡Qué cara!', 'Demasiado cara para mí.', '¡Esos precios!'];
const RIVAL_LINES = ['«¡Pizza de brócoli a mitad de precio!»', '«¡Pizza sin queso, ahora con más brócoli!»', '«¡Ven a Verdulandia: la pizza más verde!»', '«¡Pizza de coliflor con extra de coliflor!»', '«¡Oferta: dos pizzas de berenjena por una!»'];
const BUBBLES = ['\uE634', '\uE632', '\uE635', '\uE62E', '\uE62C', '\uE619', '\uE694', '\uE674', '\uE683', '\uE672', '\uE639', '\uE642', '\uE630', '\uE66B', '\uE60E', '\uE628', '\uE654', '\uE655', '\uE68A'];

// =====================================================================================
// MARKUP
// =====================================================================================
const MARKUP = `
<div class="stage"></div>
<div class="fx"></div>

<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <img class="emb" src="${HOME}emblem.webp" alt="">
    <h1 class="logo">PUMO <b>Pizzería</b> <i>Tycoon</i></h1>
    <p class="tag">Elige las pizzas y abre tu local. Tu equipo cocina y atiende a los clientes.</p>
    <div class="modes" role="group" aria-label="Modo de juego">
      <button class="chip" data-mode="peques" aria-label="Modo Peques">\uE691 Peques</button>
      <button class="chip" data-mode="normal" aria-label="Modo Normal">\uE674 Normal</button>
    </div>
    <p class="modeHint" aria-live="polite"></p>
    <button class="btn go big" data-a="continue" aria-label="Continuar partida">\uE675 Continuar</button>
    <button class="btn go big" data-a="new" aria-label="Nueva partida">\uE628 Nueva partida</button>
    <button class="btn ghost" data-a="help" aria-label="Cómo se juega">¿Cómo se juega?</button>
    <p class="best"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>Tu primer día en PUMO</h2>
    <ol class="steps">
      <li><div class="pic"><span class="bigemo">&#xE674;</span></div><p><b>Elige las pizzas.</b> En Menú, activa las que quieras vender. Ya tienes la Margarita.</p></li>
      <li><div class="pic"><span class="bigemo">&#xE61F;</span></div><p><b>Compra lo que falte.</b> En Despensa verás cuánto queda de cada ingrediente. Cada compra cuesta monedas.</p></li>
      <li><div class="pic"><span class="bigemo">&#xE675;</span></div><p><b>Abre la pizzería.</b> Tu equipo recibe los pedidos y prepara las pizzas. Tú decides cómo gastar las ganancias.</p></li>
      <li><div class="pic"><span class="bigemo">&#xE620;</span></div><p><b>Ayuda a tu equipo.</b> Si se forma una cola, contrata en Personal. Si faltan sillas, añade mesas en Construir.</p></li>
      <li><div class="pic"><span class="bigemo">&#xE615;</span></div><p><b>Recoge premios.</b> En Misiones puedes cobrar monedas. Cuando ahorres, abre otro local en Ciudad.</p></li>
    </ol>
    <p class="keys">Arrastra para mirar alrededor. Acerca la vista con dos dedos o con la rueda del ratón.<br> <b>Espacio</b> pausa · <b>1 2 3</b> velocidad · <b>Esc</b> menú</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
    </div>
  </div>
</section>

<section class="scr game" data-s="game">
  <header class="hud">
    <button class="hbtn" data-a="pause" aria-label="Menú de pausa">\uE669</button>
    <div class="pill money" aria-label="Dinero"><span class="coin"></span><b class="mv">0</b></div>
    <div class="pill rep" aria-label="Estrellas"><span class="star">\uE68C</span><b class="rv">3.0</b></div>
    <div class="pill clock" aria-label="Hora"><span class="sun">\uE69E</span><b class="clk">11:00</b><small class="dv">Día 1</small></div>
    <div class="speeds" role="group" aria-label="Velocidad">
      <button class="sp" data-sp="0" aria-label="Pausa">\uE671</button>
      <button class="sp" data-sp="1" aria-label="Velocidad x1">\uE675</button>
      <button class="sp" data-sp="2" aria-label="Velocidad x2">\uE63C</button>
      <button class="sp" data-sp="3" aria-label="Velocidad x3">x3</button>
    </div>
    <button class="hbtn mute" data-a="mute" aria-label="Sonido">\uE699</button>
  </header>
  <div class="locname"></div>
  <div class="coach"><p aria-live="polite"></p><button class="skip" data-a="skiptut" aria-label="Saltar tutorial">Saltar</button></div>
  <div class="dayStatus"><span></span><button data-p2="" hidden></button></div>
  <div class="feed"></div>
  <button class="btn go big openbtn" data-a="open" aria-label="Abrir pizzería">\uE675 ¡Abrir pizzería!</button>
  <div class="buildbar"><span class="bbt"></span><button class="btn go small" data-a="place" aria-label="Poner aquí">\uE61D Poner</button><button class="btn ghost small" data-a="cancelbuild" aria-label="Cancelar construcción">\uE625</button></div>
  <nav class="dock">
    <button class="dk" data-p="menu" aria-label="Menú y precios"><span>\uE674</span><small>Menú</small></button>
    <button class="dk" data-p="stock" aria-label="Despensa de ingredientes"><span>\uE61F</span><small>Despensa</small><i class="badge"></i></button>
    <button class="dk" data-p="staff" aria-label="Personal"><span>\uE620</span><small>Personal</small></button>
    <button class="dk" data-p="build" aria-label="Construir"><span>\uE64B</span><small>Construir</small></button>
    <button class="dk" data-p="city" aria-label="Ciudad y sucursales"><span>\uE622</span><small>Ciudad</small></button>
    <button class="dk" data-p="goals" aria-label="Misiones"><span>\uE615</span><small>Misiones</small><i class="badge"></i></button>
  </nav>
  <aside class="sheet" aria-live="polite">
    <div class="sh-head"><span class="grip"></span><h3></h3><button class="x" data-a="closesheet" aria-label="Cerrar panel">\uE625</button></div>
    <div class="sh-body"></div>
  </aside>
</section>

<div class="modal"><div class="card"></div></div>
<div class="toast"></div>
`;

/**
 * Mounts Pumo Pizzería Tycoon into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, listeners, sound and WebGL and empties root.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels. */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  let dead = false;

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  const num = (v, def, lo = -Infinity, hi = Infinity) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : def);
  const fmt = n => Math.round(n).toLocaleString('es-ES');
  const coin = n => `<span class="coin"></span>${fmt(n)}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- Randomness: gameplay through rng(); visual scatter and effects through fxr() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  let rng = makeRng(SEED);
  const fxr = makeRng(SEED * 7919 + 13);
  const pick = (arr, r = rng) => arr[Math.floor(r() * arr.length) % arr.length];
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));

  // ---- Save ----
  const KEY = 'pumo.pumo_tycoon.save';
  let SAVE = { v: 1, muted: false, mode: 'normal', best: { days: 0, profit: 0, locales: 1 }, game: null };
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) {
      SAVE.muted = !!s.muted; SAVE.mode = s.mode === 'peques' ? 'peques' : 'normal';
      const b = s.best || {}; SAVE.best = { days: num(b.days, 0, 0), profit: num(b.profit, 0), locales: num(b.locales, 1, 1, 5) };
      SAVE.game = s.game && typeof s.game === 'object' ? s.game : null;
    }
  } catch (e) { /* no save */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }

  // ---- Sound (synthesized) ----
  let AC = null, master = null;
  function ac() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.connect(AC.destination); } catch (e) { return null; } }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC || document.hidden || quiet) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * tune.volume), t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + d + 0.03);
  }
  let noiseBuf = null;
  function getNoise() {
    if (!noiseBuf && AC) { const n = AC.sampleRate * 2; noiseBuf = AC.createBuffer(1, n, AC.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = fxr() * 2 - 1; }
    return noiseBuf;
  }
  function noise(d, v, freq, q = 1, type = 'bandpass', delay = 0) {
    if (SAVE.muted || !AC || document.hidden || quiet) return; const a = AC;
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = getNoise(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(Math.max(0.0002, v * tune.volume), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(f).connect(g).connect(master); s.start(t0, fxr() * 1.5); s.stop(t0 + d + 0.02);
  }
  let lastSfx = {};
  /** Rate-limits a sound so x3 speed doesn't turn it into a buzz. */
  const limit = (k, ms, fn) => { const n = performance.now(); if (n - (lastSfx[k] || 0) < ms) return; lastSfx[k] = n; fn(); };
  const sfx = {
    click: () => tone(660, 0.05, 'square', 0.07),
    tap: () => tone(420, 0.06, 'triangle', 0.14, 300),
    no: () => { tone(220, 0.14, 'square', 0.09, 160); },
    cash: () => limit('cash', 140, () => { noise(0.05, 0.25, 3000, 2, 'bandpass'); tone(1568, 0.09, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, 0, 0.07); }),
    bell: () => limit('bell', 400, () => { tone(1320, 0.5, 'sine', 0.13); tone(1760, 0.6, 'sine', 0.09, 0, 0.11); }),
    oven: () => limit('oven', 300, () => { noise(0.55, 0.12, 320, 0.8, 'lowpass'); tone(90, 0.4, 'sine', 0.08, 70); }),
    ding: () => limit('ding', 160, () => tone(1760, 0.25, 'sine', 0.09)),
    phone: () => limit('phone', 900, () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 1100 : 1400, 0.07, 'square', 0.05, 0, i * 0.08); }),
    pop: () => tone(500 + fxr() * 300, 0.1, 'triangle', 0.18, 1100),
    place: () => { noise(0.12, 0.3, 400, 1, 'lowpass'); tone(330, 0.12, 'triangle', 0.16, 520); },
    coin: () => { tone(988, 0.06, 'square', 0.07); tone(1319, 0.16, 'square', 0.07, 0, 0.05); },
    jingle: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, 0, i * 0.08)); tone(1568, 0.5, 'sine', 0.1, 0, 0.42); },
    sad: () => { tone(392, 0.25, 'triangle', 0.14); tone(311, 0.4, 'triangle', 0.14, 0, 0.22); },
    angry: () => limit('angry', 600, () => tone(180, 0.18, 'sawtooth', 0.05, 120)),
    scoot: () => limit('scoot', 700, () => { tone(110, 0.5, 'sawtooth', 0.04, 160); }),
  };
  // Ambient chatter: a looping filtered noise "murmur" whose volume follows how busy the room is.
  let amb = null;
  function ambStart() {
    if (amb || SAVE.muted || !AC || document.hidden) return;
    const a = AC, src = a.createBufferSource(), f = a.createBiquadFilter(), f2 = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
    src.buffer = getNoise(); src.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 1.4; f2.type = 'lowpass'; f2.frequency.value = 1400;
    g.gain.value = 0; lfo.frequency.value = 3.3; lg.gain.value = 0.012; lfo.connect(lg).connect(g.gain);
    src.connect(f).connect(f2).connect(g).connect(master); src.start(); lfo.start();
    amb = { src, g, lfo, level: 0 };
  }
  function ambStop() { if (!amb) return; try { amb.src.stop(); amb.lfo.stop(); amb.src.disconnect(); amb.g.disconnect(); } catch (e) { /* stopped */ } amb = null; }
  function ambUpdate(busy) {
    if (!amb) return; const target = SAVE.muted ? 0 : clamp(busy / 18) * 0.05 * tune.volume * 2;
    amb.g.gain.setTargetAtTime(target, AC.currentTime, 0.4);
  }
  function setMuted(m) {
    SAVE.muted = m; persist();
    if (m) ambStop(); else { ac(); ambStart(); }
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), fx: $('.fx'), best: $('.best'), mv: $('.mv'), rv: $('.rv'), cv: $('.clk'), dv: $('.dv'), sun: $('.sun'),
    coach: $('.coach'), coachP: $('.coach p'), feed: $('.feed'), openbtn: $('.openbtn'), buildbar: $('.buildbar'), bbt: $('.bbt'),
    dock: $('.dock'), sheet: $('.sheet'), shTitle: $('.sheet h3'), shBody: $('.sh-body'), modal: $('.modal'), card: $('.card'), toast: $('.toast'),
    locname: $('.locname'), hud: $('.hud'),
  };
  let screen = 'title';
  function show(name) { screen = name; root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name)); root.dataset.scr = name; }

  // =====================================================================================
  // Three.js: renderer, scene, camera, lights
  // =====================================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'cv';
  E.stage.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fd4ff');
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, -60, 140);
  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };

  const hemi = new THREE.HemisphereLight('#fff4e0', '#6a5a7a', 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0db', 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const lampLight = new THREE.PointLight('#ffb35a', 0, 14, 1.4); scene.add(lampLight);
  const ovenLight = new THREE.PointLight('#ff7a2a', 0, 6, 1.6); scene.add(ovenLight);

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  const loader = new THREE.TextureLoader();
  const imgCache = {};
  /** Brand image as a texture (cached). */
  function imgTex(url) {
    if (imgCache[url]) return imgCache[url];
    const t = track(loader.load(url)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (imgCache[url] = t);
  }

  // =====================================================================================
  // Geometry kit: every prop and character is ONE merged, vertex-coloured geometry
  // =====================================================================================
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
  /** One coloured part: geometry g placed at (x,y,z), rotated (rx,ry,rz), scaled (sx,sy,sz). */
  function P(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const gg = g.index ? g.toNonIndexed() : g; if (gg !== g) g.dispose();
    for (const k of Object.keys(gg.attributes)) if (k !== 'position' && k !== 'normal') gg.deleteAttribute(k);
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); gg.applyMatrix4(_m);
    _c.set(color); const n = gg.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    gg.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return gg;
  }
  /** Merges parts into one tracked geometry. */
  function merge(parts) { const g = mergeGeometries(parts, false); parts.forEach(p => p.dispose()); g.computeBoundingSphere(); return track(g); }
  const Sph = (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
  const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cyl = (rt, rb, h, s = 14) => new THREE.CylinderGeometry(rt, rb, h, s);
  const Cone = (r, h, s = 12) => new THREE.ConeGeometry(r, h, s);
  const vcMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }));
  const vcGloss = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0 }));

  // ---- Characters ----
  const INK = '#1f1d3a';
  /** Eyes + smile shared by every character (front = +z). */
  function face(y, z, sep = 0.09, size = 1) {
    return [
      P(Sph(0.07 * size, 10, 8), '#ffffff', -sep, y, z, 0, 0, 0, 1, 1.1, 0.6), P(Sph(0.07 * size, 10, 8), '#ffffff', sep, y, z, 0, 0, 0, 1, 1.1, 0.6),
      P(Sph(0.037 * size, 8, 6), INK, -sep, y + 0.005, z + 0.04 * size), P(Sph(0.037 * size, 8, 6), INK, sep, y + 0.005, z + 0.04 * size),
      P(Sph(0.012 * size, 5, 4), '#ffffff', -sep + 0.015, y + 0.025, z + 0.065 * size), P(Sph(0.012 * size, 5, 4), '#ffffff', sep + 0.015, y + 0.025, z + 0.065 * size),
      P(new THREE.TorusGeometry(0.045 * size, 0.012, 4, 10, Math.PI), '#5a0f2a', 0, y - 0.09 * size, z - 0.005, 0, 0, Math.PI),
    ];
  }
  const feet = (c, w = 0.1) => [P(Sph(0.075, 8, 6), c, -w, 0.04, 0.03, 0, 0, 0, 1, 0.6, 1.3), P(Sph(0.075, 8, 6), c, w, 0.04, 0.03, 0, 0, 0, 1, 0.6, 1.3)];
  /** A small Pumo-like character with an optional hat. */
  function pumoGeo(color, hat, dark = '#4a2a8a') {
    const parts = [P(Sph(0.24, 16, 12), color, 0, 0.3, 0, 0, 0, 0, 1, 0.95, 1), ...feet(dark), ...face(0.35, 0.2),
      P(new THREE.CapsuleGeometry(0.05, 0.1, 3, 6), color, -0.24, 0.24, 0.02, 0, 0, 0.7), P(new THREE.CapsuleGeometry(0.05, 0.1, 3, 6), color, 0.24, 0.24, 0.02, 0, 0, -0.7),
      P(Sph(0.035, 6, 5), '#ff7bb0', -0.16, 0.29, 0.17), P(Sph(0.035, 6, 5), '#ff7bb0', 0.16, 0.29, 0.17)];
    if (hat === 'chef') parts.push(P(Cyl(0.12, 0.13, 0.12), '#ffffff', 0, 0.55, 0), P(Sph(0.1, 8, 6), '#ffffff', -0.06, 0.65, 0), P(Sph(0.1, 8, 6), '#ffffff', 0.06, 0.65, 0.02), P(Sph(0.1, 8, 6), '#ffffff', 0, 0.68, -0.05));
    if (hat === 'cap') parts.push(P(new THREE.SphereGeometry(0.17, 12, 6, 0, TAU, 0, Math.PI / 2), '#e3173e', 0, 0.47, 0), P(Box(0.2, 0.02, 0.13), '#e3173e', 0, 0.48, 0.16), P(Box(0.3, 0.16, 0.02), '#fff8ec', 0, 0.2, 0.235));
    if (hat === 'helmet') parts.push(P(new THREE.SphereGeometry(0.2, 12, 6, 0, TAU, 0, Math.PI / 2), '#ffcf2e', 0, 0.44, 0), P(Box(0.26, 0.03, 0.04), '#1f1d3a', 0, 0.47, 0.18));
    if (hat === 'bow') parts.push(P(Sph(0.06, 8, 6), '#e3173e', -0.06, 0.55, 0), P(Sph(0.06, 8, 6), '#e3173e', 0.06, 0.55, 0), P(Sph(0.03, 6, 5), '#ffcf2e', 0, 0.55, 0.02));
    if (hat === 'tie') parts.push(P(Box(0.05, 0.12, 0.02), '#1f3a8a', 0, 0.17, 0.23, -0.2));
    return merge(parts);
  }
  const GEO = {
    cook: pumoGeo('#8a4dff', 'chef'), cash: pumoGeo('#8a4dff', 'cap'), driver: pumoGeo('#8a4dff', 'helmet'),
    pink: pumoGeo('#ff7bb0', 'bow', '#b84a7a'), blue: pumoGeo('#5aa8ff', null, '#2a5a9a'), orange: pumoGeo('#ff9a3a', null, '#a8561a'),
    mint: pumoGeo('#3fc9a0', 'bow', '#1f7a60'), worker: pumoGeo('#9aa7ff', 'tie', '#4a52a0'),
    broccoli: merge([P(Cyl(0.12, 0.15, 0.32), '#9ccf5a', 0, 0.18, 0), P(Sph(0.17, 10, 8), '#2f8a2f', 0, 0.44, 0), ...[0, 1, 2, 3, 4].map(i => P(Sph(0.11, 8, 6), i % 2 ? '#3a9a35' : '#257a25', Math.cos(i * 1.26) * 0.14, 0.38 + (i % 2) * 0.06, Math.sin(i * 1.26) * 0.14)), ...feet('#4a7a2a', 0.08), ...face(0.24, 0.12, 0.07, 0.85)]),
    carrot: merge([P(Cone(0.18, 0.52, 12), '#ff8a1a', 0, 0.32, 0, Math.PI), P(Cone(0.05, 0.2, 5), '#2f8a2f', 0, 0.66, 0), P(Cone(0.05, 0.18, 5), '#3a9a35', 0.06, 0.64, 0, 0, 0, -0.5), P(Cone(0.05, 0.18, 5), '#3a9a35', -0.06, 0.64, 0, 0, 0, 0.5), ...feet('#b85a10', 0.07), ...face(0.42, 0.13, 0.075, 0.9)]),
    eggplant: merge([P(Sph(0.2, 14, 10), '#5a2a7a', 0, 0.3, 0, 0, 0, 0, 1, 1.4, 1), P(Cone(0.12, 0.1, 8), '#2f8a2f', 0, 0.6, 0, Math.PI), P(Cyl(0.025, 0.025, 0.1, 5), '#2f8a2f', 0, 0.68, 0), ...feet('#3a1a52'), ...face(0.38, 0.17, 0.08, 0.95)]),
    cauli: merge([P(Sph(0.18, 12, 9), '#b8d88a', 0, 0.22, 0), ...[0, 1, 2, 3, 4, 5].map(i => P(Sph(0.11, 8, 6), '#f4ecd2', Math.cos(i * 1.05) * 0.12, 0.42 + (i % 2) * 0.04, Math.sin(i * 1.05) * 0.12)), P(Sph(0.12, 8, 6), '#fffaf0', 0, 0.5, 0), ...feet('#7a9a4a'), ...face(0.24, 0.16, 0.075, 0.9)]),
  };
  const CUST_KINDS = ['broccoli', 'carrot', 'eggplant', 'cauli', 'pink', 'blue', 'orange', 'mint'];
  const CUST_NAMES = { broccoli: 'Bruno Brócoli', carrot: 'Zoe Zanahoria', eggplant: 'Berta Berenjena', cauli: 'Coco Coliflor', pink: 'Pumi Rosa', blue: 'Pumo Azul', orange: 'Toni Naranja', mint: 'Menta', worker: 'Oficinista' };

  // ---- Props ----
  const WOOD = '#b8743a', DWOOD = '#7a4524', CREAM = '#fff8ec', RED = '#e3173e', BRICK = '#c9643f';
  const G = {
    table: merge([P(Cyl(0.36, 0.36, 0.05, 18), CREAM, 0, 0.5, 0), P(Cyl(0.37, 0.37, 0.04, 18), RED, 0, 0.47, 0), P(Cyl(0.04, 0.05, 0.45, 8), DWOOD, 0, 0.24, 0), P(Cyl(0.18, 0.2, 0.03, 12), DWOOD, 0, 0.015, 0)]),
    chair: merge([P(Box(0.3, 0.05, 0.28), WOOD, 0, 0.27, 0), P(Box(0.3, 0.32, 0.05), RED, 0, 0.44, -0.13), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => P(Box(0.04, 0.26, 0.04), DWOOD, a * 0.12, 0.13, b * 0.11))]),
    plant: merge([P(Cyl(0.16, 0.12, 0.26, 12), '#c2562e', 0, 0.13, 0), P(Cyl(0.17, 0.17, 0.04, 12), '#a8441f', 0, 0.26, 0), ...[0, 1, 2, 3, 4, 5, 6].map(i => P(Sph(0.12, 8, 6), i % 2 ? '#2f8a2f' : '#3faa3a', Math.cos(i * 0.9) * 0.1, 0.4 + (i % 3) * 0.1, Math.sin(i * 0.9) * 0.1, 0, 0, 0, 1, 1.3, 1))]),
    lamp: merge([P(Cyl(0.13, 0.15, 0.05, 10), INK, 0, 0.025, 0), P(Cyl(0.025, 0.025, 0.95, 6), INK, 0, 0.5, 0), P(Cyl(0.1, 0.13, 0.08, 8), RED, 0, 1.05, 0)]),
    lampGlow: merge([P(Sph(0.11, 10, 8), '#ffffff', 0, 0.96, 0, 0, 0, 0, 1, 1.25, 1)]),
    statue: merge([P(Box(0.52, 0.26, 0.52), '#d8d2e6', 0, 0.13, 0), P(Sph(0.24, 16, 12), '#ffcf2e', 0, 0.5, 0), ...face(0.55, 0.2), P(Cyl(0.12, 0.13, 0.12), '#ffe680', 0, 0.76, 0), P(Sph(0.11, 8, 6), '#ffe680', 0, 0.86, 0)]),
    arcade: merge([P(Box(0.44, 0.86, 0.4), '#5f1fc2', 0, 0.43, 0), P(Box(0.34, 0.26, 0.02), '#3fe0ff', 0, 0.66, 0.205), P(Box(0.4, 0.06, 0.16), '#8a4dff', 0, 0.45, 0.25, -0.3), P(Sph(0.035, 6, 5), RED, -0.08, 0.5, 0.29), P(Sph(0.035, 6, 5), '#ffcf2e', 0.06, 0.5, 0.29), P(Box(0.44, 0.1, 0.42), RED, 0, 0.9, 0)]),
    fountain: merge([P(Cyl(0.44, 0.48, 0.22, 18), '#d8d2e6', 0, 0.11, 0), P(Cyl(0.38, 0.38, 0.02, 18), '#5ac8ff', 0, 0.21, 0), P(Cyl(0.06, 0.08, 0.5, 8), '#d8d2e6', 0, 0.4, 0), P(Cyl(0.18, 0.08, 0.08, 12), '#d8d2e6', 0, 0.65, 0), P(Sph(0.1, 8, 6), '#9ee6ff', 0, 0.72, 0, 0, 0, 0, 1, 0.6, 1)]),
    oven: merge([P(Box(0.92, 0.38, 0.84), '#a8441f', 0, 0.19, 0), P(Box(0.96, 0.05, 0.88), '#d8d2e6', 0, 0.4, 0), P(new THREE.SphereGeometry(0.42, 16, 8, 0, TAU, 0, Math.PI / 2), BRICK, 0, 0.42, -0.02, 0, 0, 0, 1, 0.9, 1), P(Box(0.36, 0.26, 0.1), '#2b1a14', 0, 0.55, 0.37), P(Cyl(0.07, 0.08, 0.4, 8), '#7a4524', 0.18, 0.9, -0.18), P(Box(0.44, 0.05, 0.06), '#e3a050', 0, 0.69, 0.4)]),
    fire: merge([P(Sph(0.15, 10, 6), '#ffffff', 0, 0.52, 0.38, 0, 0, 0, 1, 0.7, 0.4)]),
    pizza: merge([P(Cyl(0.2, 0.2, 0.035, 16), '#e8b25e', 0, 0.018, 0), P(Cyl(0.17, 0.17, 0.04, 16), '#ffd36b', 0, 0.022, 0), ...[0, 1, 2, 3, 4, 5].map(i => P(Cyl(0.035, 0.035, 0.045, 8), '#c8321e', Math.cos(i * 1.05 + 0.3) * 0.1, 0.024, Math.sin(i * 1.05 + 0.3) * 0.1)), P(Cyl(0.03, 0.03, 0.045, 6), '#2f8a2f', 0, 0.024, 0)]),
    box: merge([P(Box(0.3, 0.07, 0.3), '#e9d7b6', 0, 0.035, 0), P(Box(0.31, 0.02, 0.08), RED, 0, 0.07, 0)]),
    scooter: merge([P(Box(0.2, 0.18, 0.7), RED, 0, 0.26, 0), P(Box(0.24, 0.08, 0.3), INK, 0, 0.4, -0.1), P(Cyl(0.13, 0.13, 0.08, 12), INK, 0, 0.13, 0.3, 0, 0, Math.PI / 2), P(Cyl(0.13, 0.13, 0.08, 12), INK, 0, 0.13, -0.3, 0, 0, Math.PI / 2), P(Cyl(0.02, 0.02, 0.4, 5), '#d9dde3', 0, 0.5, 0.32), P(Box(0.34, 0.04, 0.04), '#d9dde3', 0, 0.7, 0.32), P(Box(0.34, 0.3, 0.34), '#fff8ec', 0, 0.6, -0.28), P(Box(0.35, 0.08, 0.35), RED, 0, 0.6, -0.28)]),
    tree: merge([P(Cyl(0.07, 0.1, 0.6, 7), DWOOD, 0, 0.3, 0), P(Sph(0.42, 10, 8), '#3faa3a', 0, 0.85, 0), P(Sph(0.3, 9, 7), '#2f8a2f', 0.18, 1.1, 0.05), P(Sph(0.26, 9, 7), '#4ab845', -0.15, 1.08, -0.1)]),
    post: merge([P(Cyl(0.04, 0.05, 2, 6), '#3a3858', 0, 1, 0), P(Box(0.4, 0.04, 0.06), '#3a3858', 0.18, 2, 0), P(Cyl(0.1, 0.12, 0.1, 8), '#3a3858', 0.34, 1.96, 0)]),
    postGlow: merge([P(Sph(0.08, 8, 6), '#ffffff', 0.34, 1.9, 0)]),
    bld: track(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),
    cell: merge([P(new THREE.PlaneGeometry(0.9, 0.9), '#ffffff', 0, 0.02, 0, -Math.PI / 2)]),
  };

  // ---- Instanced props (allocated once at max capacity; only .count changes) ----
  const IM = {};
  /** Creates an InstancedMesh pool. */
  function pool(name, geom, mat, cap, shadow = true) {
    const m = new THREE.InstancedMesh(geom, mat, cap); m.count = 0; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
    m.setColorAt(0, _c.set('#ffffff')); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    IM[name] = m; scene.add(m); return m;
  }
  const glowMat = track(new THREE.MeshBasicMaterial({ color: '#ffe0a0', toneMapped: false }));
  const fireMat = track(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
  const cellMat = track(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }));
  const bldTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { g.fillStyle = '#5b6aa8'; g.fillRect(14 + c * 38, 18 + r * 48, 24, 30); g.fillStyle = '#9fd4ff'; g.fillRect(16 + c * 38, 20 + r * 48, 20, 26); }
  });
  const bldGlowTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const vr = makeRng(4);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { if (vr() < 0.6) { g.fillStyle = '#ffcf6a'; g.fillRect(16 + c * 38, 20 + r * 48, 20, 26); } }
  });
  const bldMat = track(new THREE.MeshStandardMaterial({ map: bldTex, emissiveMap: bldGlowTex, emissive: '#ffcf6a', emissiveIntensity: 0, roughness: 0.8 }));
  pool('table', G.table, vcGloss, 48); pool('chair', G.chair, vcMat, 200); pool('plant', G.plant, vcMat, 48);
  pool('lamp', G.lamp, vcMat, 48); pool('lampGlow', G.lampGlow, glowMat, 48, false); pool('statue', G.statue, vcGloss, 24);
  pool('arcade', G.arcade, vcGloss, 24); pool('fountain', G.fountain, vcGloss, 24); pool('oven', G.oven, vcMat, 12);
  pool('fire', G.fire, fireMat, 12, false); pool('tree', G.tree, vcMat, 80); pool('post', G.post, vcMat, 40);
  pool('postGlow', G.postGlow, glowMat, 40, false); pool('bld', G.bld, bldMat, 40); pool('cell', G.cell, cellMat, 160, false);
  pool('pizza', G.pizza, vcMat, 80, false); pool('box', G.box, vcMat, 40, false);
  IM.cell.renderOrder = 2;
  const _o = new THREE.Object3D();
  /** Writes instance i of pool p. */
  function setInst(p, i, x, y, z, ry = 0, s = 1, color = null, sy = s) {
    _o.position.set(x, y, z); _o.rotation.set(0, ry, 0); _o.scale.set(s, sy, s); _o.updateMatrix();
    p.setMatrixAt(i, _o.matrix); if (color) p.setColorAt(i, _c.set(color));
  }
  function flush(p, n) { p.count = n; p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true; }

  // =====================================================================================
  // World: the room (rebuilt when the locale or its size changes) and the street outside
  // Grid: x 0..W-1 (left→right), z 0..D-1 (back→front). Row 0 kitchen (prep + ovens),
  // row 1 staff lane, row 2 counter, row 3 queue/pick-up lane, rows 4.. dining. Column W-1
  // from row 3 down is the queue; the door is on the right wall at row D-1; street at x > W.
  // =====================================================================================
  let W = 8, D = 7;
  const roomGroup = new THREE.Group(); scene.add(roomGroup);
  let roomDisp = [];
  const rgeo = g => { roomDisp.push(g); return g; };
  const floorTex = canvasTex(128, 128, (g, w, h) => {
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { g.fillStyle = (r + c) % 2 ? '#f6e3c8' : '#fff4e2'; g.fillRect(c * 64, r * 64, 64, 64); }
    g.strokeStyle = 'rgba(160,110,80,.18)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64);
  }, [4, 4]);
  const kTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#c9c4d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#b5afc6'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); }, [8, 3]);
  const wallTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#ffe9d6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(227,23,62,.10)' : 'rgba(255,255,255,.3)'; g.fillRect(i * 16, 0, 16, h * 0.62); }
    g.fillStyle = '#8a4dff'; g.fillRect(0, h * 0.62, w, 10); g.fillStyle = '#7a4524'; g.fillRect(0, h * 0.66, w, h * 0.34);
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(i * 32 + 30, h * 0.66, 2, h * 0.34); }
  }, [4, 1]);
  const roadTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#4a4860'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(w / 2 - 3, 10, 6, 50); g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 60; i++) g.fillRect((i * 37) % w, (i * 53) % h, 2, 2); }, [1, 12]);
  const awnTex = canvasTex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? CREAM : RED; g.fillRect(i * 16, 0, 16, h); } });
  const signTex = canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = RED; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 30); g.fill(); g.strokeStyle = CREAM; g.lineWidth = 8; g.stroke();
    g.fillStyle = CREAM; g.font = 'bold 74px "Arial Rounded MT Bold", "Trebuchet MS", PumoIcons, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PUMO', w / 2 + 40, 66);
    g.font = 'bold 34px "Trebuchet MS", PumoIcons, sans-serif'; g.fillStyle = '#ffcf2e'; g.fillText('PIZZERÍA', w / 2 + 40, 122);
    g.fillStyle = '#8a4dff'; g.beginPath(); g.arc(78, h / 2, 46, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 70, 12, 0, TAU); g.arc(94, 70, 12, 0, TAU); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(66, 72, 6, 0, TAU); g.arc(96, 72, 6, 0, TAU); g.fill(); g.strokeStyle = '#5a0f2a'; g.lineWidth = 5; g.beginPath(); g.arc(79, 92, 14, 0.2, Math.PI - 0.2); g.stroke();
  });
  const boardTex = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#2b2a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8743a'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#fff8ec'; g.font = 'bold 34px "Trebuchet MS", PumoIcons, sans-serif'; g.textAlign = 'center'; g.fillText('MENÚ', w / 2, 46);
    g.font = '20px "Trebuchet MS", PumoIcons, sans-serif'; ['Margarita', 'Pepperoni', 'Hawaiana PUMO'].forEach((t, i) => g.fillText('\uE674 ' + t, w / 2, 80 + i * 26));
  });
  const rivalTex = canvasTex(512, 140, (g, w, h) => {
    g.fillStyle = '#2f8a2f'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill(); g.strokeStyle = '#d6f5a8'; g.lineWidth = 8; g.stroke();
    g.fillStyle = '#d6f5a8'; g.font = 'bold 62px "Arial Rounded MT Bold", "Trebuchet MS", PumoIcons, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VERDULANDIA', w / 2, h / 2 + 4);
  });
  const M = {
    floor: track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 })),
    kfloor: track(new THREE.MeshStandardMaterial({ map: kTex, roughness: 0.5 })),
    wall: track(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 })),
    plain: c => track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 })),
    road: track(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.95 })),
    awn: track(new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.7 })),
    sign: track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: 0.15 })),
    board: track(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 })),
    emblem: track(new THREE.MeshStandardMaterial({ map: imgTex(HOME + 'emblem.webp'), transparent: true, alphaTest: 0.3, roughness: 0.5 })),
    rival: track(new THREE.MeshStandardMaterial({ map: rivalTex, roughness: 0.5, emissive: '#ffffff', emissiveMap: rivalTex, emissiveIntensity: 0.15 })),
    broc: track(new THREE.MeshStandardMaterial({ map: imgTex(HOME + 'broccoli.webp'), transparent: true, alphaTest: 0.3, roughness: 0.6, side: THREE.DoubleSide })),
    window: track(new THREE.MeshStandardMaterial({ color: '#9fd4ff', roughness: 0.15, emissive: '#ffcf6a', emissiveIntensity: 0 })),
  };
  const matCache = {};
  const colMat = c => matCache[c] || (matCache[c] = M.plain(c));
  /** Adds a mesh to the room group (geometry is freed on the next rebuild). */
  function rm(g, mat, x, y, z, cast = true, ry = 0) { const o = new THREE.Mesh(rgeo(g), mat); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = cast; o.receiveShadow = true; roomGroup.add(o); return o; }
  let rivalShop = null;
  const passStreetZ = [-14, 0];

  /** Rebuilds the room, walls, counter and street for the active locale. */
  function buildRoom() {
    roomDisp.forEach(g => g.dispose()); roomDisp = []; roomGroup.clear();
    const L = loc(); [W, D] = SIZES[L.lvl]; const hood = HOOD[L.hood];
    const zA = -14, zB = D + 14; passStreetZ[0] = zA; passStreetZ[1] = zB;
    // Ground, floors
    const grass = { centro: '#9fcf7a', escuela: '#a8d870', oficinas: '#b9c2a8', plaza: '#d8c8a8', puerto: '#c8d8a0' }[hood.id];
    rm(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), colMat(grass), W / 2 + 3, -0.03, D / 2, false);
    floorTex.repeat.set(W / 2, (D - 3) / 2); kTex.repeat.set(W, 3); wallTex.repeat.set(W / 2, 1);
    rm(new THREE.PlaneGeometry(W, D - 3).rotateX(-Math.PI / 2), M.floor, W / 2, 0.005, 3 + (D - 3) / 2, false);
    rm(new THREE.PlaneGeometry(W, 3).rotateX(-Math.PI / 2), M.kfloor, W / 2, 0.005, 1.5, false);
    rm(new THREE.BoxGeometry(W + 0.5, 0.1, D + 0.5), colMat('#e7d8c6'), W / 2, -0.045, D / 2, false);
    // Walls
    const wb = rm(new THREE.BoxGeometry(W + 0.3, 2.3, 0.2), M.wall, W / 2 - 0.15, 1.15, -0.1);
    const wlTex = wallTex; // same pattern on the left wall
    rm(new THREE.BoxGeometry(0.2, 2.3, D + 0.3), M.wall, -0.1, 1.15, D / 2 - 0.15);
    rm(new THREE.BoxGeometry(W + 0.3, 0.36, 0.14), colMat('#e7cfb8'), W / 2 - 0.15, 0.18, D + 0.07);
    rm(new THREE.BoxGeometry(0.14, 0.36, D - 1), colMat('#e7cfb8'), W + 0.07, 0.18, (D - 1) / 2);
    rm(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), colMat(RED), W + 0.07, 1.1, D - 1);
    rm(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), colMat(RED), W + 0.07, 1.1, D);
    rm(new THREE.BoxGeometry(1.1, 0.06, 1.3), M.awn, W + 0.45, 2.12, D - 0.5);
    rm(new THREE.PlaneGeometry(2.3, 0.72), M.sign, W + 0.16, 2.5, 1.6, false, Math.PI / 2);
    const emb = rm(new THREE.PlaneGeometry(0.9, 0.9), M.emblem, Math.min(W - 1.2, W / 2 + 1.5), 1.75, 0.01, false);
    rm(new THREE.PlaneGeometry(1.3, 0.8), M.board, 3.2, 1.75, 0.01, false);
    for (let z = 4; z < D - 1; z += 2) rm(new THREE.PlaneGeometry(1.1, 0.8), M.window, 0.01, 1.45, z + 0.5, false, Math.PI / 2);
    // Kitchen: prep table with dough balls, counter with register and pass
    rm(new THREE.BoxGeometry(1.8, 0.82, 0.78), colMat('#d9dde3'), 1, 0.41, 0.45);
    for (let i = 0; i < 3; i++) rm(new THREE.SphereGeometry(0.1, 10, 8), colMat('#f4e2bd'), 0.4 + i * 0.25, 0.86, 0.35);
    rm(new THREE.BoxGeometry(W - 1, 0.86, 0.72), colMat('#fff3e0'), 1 + (W - 1) / 2, 0.43, 2.5);
    rm(new THREE.BoxGeometry(W - 1, 0.32, 0.04), colMat(RED), 1 + (W - 1) / 2, 0.5, 2.88, false);
    rm(new THREE.BoxGeometry(W - 0.96, 0.06, 0.8), colMat('#b8743a'), 1 + (W - 1) / 2, 0.89, 2.5);
    rm(new THREE.BoxGeometry(0.42, 0.3, 0.34), colMat('#3a3858'), W - 0.5, 1.07, 2.45);
    rm(new THREE.BoxGeometry(0.3, 0.04, 0.2), colMat('#5ac8ff'), W - 0.5, 1.24, 2.5, false);
    // Sidewalk, road, far sidewalk
    const len = zB - zA;
    rm(new THREE.BoxGeometry(1.8, 0.08, len), colMat('#d8d2e6'), W + 0.9, 0.0, D / 2, false);
    const road = rm(new THREE.PlaneGeometry(3.2, len).rotateX(-Math.PI / 2), M.road, W + 3.4, 0.01, D / 2, false);
    roadTex.repeat.set(1, len / 3);
    rm(new THREE.BoxGeometry(1.6, 0.08, len), colMat('#d8d2e6'), W + 5.8, 0.0, D / 2, false);
    // Neighbourhood buildings across the street (their roofs and sides face the camera)
    const bH = { centro: [0.9, 1.4], escuela: [0.8, 1.2], oficinas: [1.3, 1.9], plaza: [0.8, 1.2], puerto: [0.7, 1.1] }[hood.id];
    const vr = makeRng(L.hood.length * 97 + 5);
    let nb = 0;
    for (let z = zA + 1; z < zB - 1; z += 2.7) {
      if (Math.abs(z - (D / 2 - 0.5)) < 1.6) continue; // rival lot
      const h = lerp(bH[0], bH[1], vr());
      _o.position.set(W + 7.9, 0, z); _o.rotation.set(0, 0, 0); _o.scale.set(2.4, h, 2.3); _o.updateMatrix(); IM.bld.setMatrixAt(nb, _o.matrix); IM.bld.setColorAt(nb, _c.set(hood.pal[nb % hood.pal.length])); nb++;
    }
    for (let x = -4; x < W + 2; x += 2.8) { // behind the room
      const h = lerp(bH[0], bH[1], vr()) * 2;
      _o.position.set(x, 0, -3.2); _o.rotation.set(0, 0, 0); _o.scale.set(2.5, h, 2.2); _o.updateMatrix(); IM.bld.setMatrixAt(nb, _o.matrix); IM.bld.setColorAt(nb, _c.set(hood.pal[(nb + 1) % hood.pal.length])); nb++;
    }
    flush(IM.bld, nb);
    if (hood.id === 'puerto') rm(new THREE.PlaneGeometry(30, 90).rotateX(-Math.PI / 2), colMat('#4a9ad8'), W + 24, 0.0, D / 2, false);
    // Rival shop lot
    rivalShop = new THREE.Group(); rivalShop.position.set(W + 7.9, 0, D / 2 - 0.5); roomGroup.add(rivalShop);
    const rb = new THREE.Mesh(rgeo(new THREE.BoxGeometry(2.4, 1.7, 2.6)), colMat('#7ec850')); rb.position.y = 0.85; rb.castShadow = rb.receiveShadow = true; rivalShop.add(rb);
    const rr = new THREE.Mesh(rgeo(new THREE.BoxGeometry(2.6, 0.12, 2.8)), colMat('#2f8a2f')); rr.position.y = 1.76; rivalShop.add(rr);
    const rs = new THREE.Mesh(rgeo(new THREE.PlaneGeometry(2.6, 0.72)), M.rival); rs.position.set(0, 2.25, 0); rs.rotation.y = Math.PI / 4; rivalShop.add(rs);
    const bro = new THREE.Mesh(rgeo(new THREE.PlaneGeometry(1.1, 1.1)), M.broc); bro.position.set(0, 3.1, 0); bro.rotation.y = Math.PI / 4; rivalShop.add(bro);
    rivalShop.visible = false;
    // Trees and lamp posts
    let nt = 0, np = 0;
    for (let z = zA + 2; z < zB - 1; z += 3.4) { setInst(IM.tree, nt++, W + 6.3, 0, z, z, 0.9 + ((z * 7) % 3) * 0.1); }
    for (let z = 0.5; z < D + 1; z += 2.2) setInst(IM.tree, nt++, -1.3, 0, z, z, 0.8);
    for (let x = -1; x < W; x += 2.6) setInst(IM.tree, nt++, x + 0.6, 0, D + 1.6, x, 0.75);
    flush(IM.tree, nt);
    for (let z = zA + 1; z < zB; z += 4.2) { setInst(IM.post, np, W + 1.65, 0, z, Math.PI); setInst(IM.postGlow, np, W + 1.65, 0, z, Math.PI); np++; }
    flush(IM.post, np); flush(IM.postGlow, np);
    // Shadow frustum around the diorama
    const r = Math.max(W, D) + 8;
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 80 }); sun.shadow.camera.updateProjectionMatrix();
    lampLight.position.set(W / 2, 2.2, D / 2 + 1);
    refreshProps(); rivalVisible(); fitView(true);
  }

  // =====================================================================================
  // Props, seats, ovens and the walk grid of the active locale
  // =====================================================================================
  /** Runtime of the active locale (never saved): characters, orders, ovens, seats. */
  let RT = null;
  function freshRT() { return { chars: [], orders: [], ovens: [], seats: [], queue: [], kq: [], waitSpots: [], grid: new Uint8Array(1), fly: [], passT: 0, lost: 0 }; }
  const DECO_POOL = { plant: 'plant', lamp: 'lamp', statue: 'statue', arcade: 'arcade', fountain: 'fountain' };
  /** Writes every placed item of the locale into the instanced pools and rebuilds seats/ovens/grid. */
  function refreshProps() {
    const L = loc(); const n = { table: 0, chair: 0, plant: 0, lamp: 0, statue: 0, arcade: 0, fountain: 0 };
    const old = new Map(RT.seats.map(s => [s.key, s])); RT.seats = [];
    for (const it of L.items) {
      const d = ITEMS[it.t], x = it.x + 0.5, z = it.z + 0.5;
      if (d.cat === 'table') {
        setInst(IM.table, n.table++, x, 0, z, 0, it.t === 'table4' ? 1.25 : 1, null, 1);
        for (const [dx, dz] of d.seats) {
          const cx = it.x + dx, cz = it.z + dz, ry = Math.atan2(-dx, -dz), px = cx + 0.5 - dx * 0.22, pz = cz + 0.5 - dz * 0.22;
          setInst(IM.chair, n.chair++, px, 0, pz, ry);
          const key = cx + ',' + cz, prev = old.get(key);
          RT.seats.push({ key, cx, cz, x: px, z: pz, ry, tx: x, tz: z, occ: prev ? prev.occ : null, item: it });
        }
      } else if (DECO_POOL[it.t]) {
        setInst(IM[it.t], n[it.t], x, 0, z, it.t === 'arcade' ? Math.PI * 0.25 : 0);
        if (it.t === 'lamp') setInst(IM.lampGlow, n.lamp, x, 0, z);
        n[it.t]++;
      }
    }
    for (const k in n) flush(IM[k], n[k]);
    flush(IM.lampGlow, n.lamp);
    const ovs = L.items.filter(i => i.t === 'oven').sort((a, b) => a.x - b.x);
    RT.ovens = ovs.map(it => RT.ovens.find(o => o.x === it.x) || { x: it.x, order: null, t: 0, glow: 0 });
    RT.ovens.forEach((o, i) => { setInst(IM.oven, i, o.x + 0.5, 0, 0.45); setInst(IM.fire, i, o.x + 0.5, 0, 0.45, 0, 1, '#401500'); });
    flush(IM.oven, RT.ovens.length); flush(IM.fire, RT.ovens.length);
    RT.waitSpots = []; for (let x = W - 2; x >= 1; x--) RT.waitSpots.push({ x: x + 0.5, z: 3.5, occ: null });
    RT.grid = makeGrid(L.items);
  }
  // Grid codes: 0 free dining, 1 reserved lane (walkable, not buildable), 2 item, 3 chair, 4 kitchen/counter.
  /** Builds the walk/build grid for a list of items. */
  function makeGrid(items) {
    const g = new Uint8Array(W * D);
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) g[z * W + x] = z < 3 ? 4 : (z === 3 || x === W - 1) ? 1 : 0;
    for (const it of items) {
      if (it.t === 'oven') continue;
      g[it.z * W + it.x] = 2;
      for (const [dx, dz] of ITEMS[it.t].seats || []) { const cx = it.x + dx, cz = it.z + dz; if (cx >= 0 && cz >= 0 && cx < W && cz < D) g[cz * W + cx] = 3; }
    }
    return g;
  }
  const walkable = (g, x, z) => x >= 0 && z >= 3 && x < W && z < D && (g[z * W + x] === 0 || g[z * W + x] === 1);
  /** BFS over the dining grid from cell a to cell b (b may be a chair). Returns cell-centre points. */
  function path(a, b, g = RT.grid) {
    if (a.x === b.x && a.z === b.z) return [{ x: b.x + 0.5, z: b.z + 0.5 }];
    const prev = new Int16Array(W * D).fill(-1), qx = [a.x], qz = [a.z]; prev[a.z * W + a.x] = a.z * W + a.x;
    for (let h = 0; h < qx.length; h++) {
      const x = qx[h], z = qz[h];
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
        const i = nz * W + nx; if (prev[i] !== -1) continue;
        if (nx === b.x && nz === b.z) { prev[i] = z * W + x; const out = []; let c = i; while (c !== a.z * W + a.x) { out.push({ x: c % W + 0.5, z: Math.floor(c / W) + 0.5 }); c = prev[c]; } return out.reverse(); }
        if (!walkable(g, nx, nz)) continue;
        prev[i] = z * W + x; qx.push(nx); qz.push(nz);
      }
    }
    return [{ x: b.x + 0.5, z: b.z + 0.5 }]; // unreachable: walk straight (never expected after canPlace)
  }
  /** Can item t go at cell (x,z)? Returns { ok, why }. */
  function canPlace(t, x, z) {
    const L = loc(), d = ITEMS[t];
    if (d.cat === 'oven') {
      if (z !== 0 || x < 2 || x > W - 1) return { ok: false, why: 'Los hornos van en la pared de la cocina.' };
      if (L.items.some(i => i.t === 'oven' && i.x === x)) return { ok: false, why: 'Ya hay un horno aquí.' };
      return { ok: true };
    }
    if (x < 0 || z < 4 || x > W - 2 || z > D - 1) return { ok: false, why: 'Aquí no: tiene que ser en el comedor.' };
    const g = RT.grid; if (g[z * W + x] !== 0) return { ok: false, why: 'Esta casilla está ocupada.' };
    for (const [dx, dz] of d.seats || []) {
      const cx = x + dx, cz = z + dz;
      if (cx < 0 || cz < 4 || cx > W - 2 || cz > D - 1 || g[cz * W + cx] !== 0) return { ok: false, why: 'No caben las sillas aquí.' };
    }
    const g2 = makeGrid([...L.items, { t, x, z }]);
    // Every chair must stay reachable from the queue lane.
    const seen = new Uint8Array(W * D), qx = [W - 1], qz = [3]; seen[3 * W + W - 1] = 1;
    for (let h = 0; h < qx.length; h++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = qx[h] + dx, nz = qz[h] + dz; if (!walkable(g2, nx, nz) || seen[nz * W + nx]) continue; seen[nz * W + nx] = 1; qx.push(nx); qz.push(nz);
    }
    for (let i = 0; i < W * D; i++) if (g2[i] === 3) {
      const cx = i % W, cz = Math.floor(i / W);
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => { const nx = cx + dx, nz = cz + dz; return nx >= 0 && nz >= 0 && nx < W && nz < D && seen[nz * W + nx]; })) return { ok: false, why: '¡Así nadie podría llegar a una silla!' };
    }
    return { ok: true };
  }

  // =====================================================================================
  // Game state (serializable) and the economy helpers
  // =====================================================================================
  /** S = the saved game. demo = the title-screen diorama (never saved). */
  let S = null, demo = false;
  const loc = () => S.locales[S.active];
  const peques = () => S.mode === 'peques';
  const hourOf = clock => 11 + 12 * clamp(clock / tune.day_seconds, 0, 1.2);
  const unitCost = id => ING[id].pack / Math.max(1, Math.floor(tune.pack_size));
  const pizzaCost = p => Object.entries(p.rec).reduce((s, [id, n]) => s + unitCost(id) * n, 0);
  const have = id => (S.stock[id] || []).reduce((s, b) => s + b[0], 0);
  const unlocked = p => !p.need || (p.need.day && S.day >= p.need.day) || (p.need.rep && S.stats.bestRep >= p.need.rep);
  const inStock = p => Object.entries(p.rec).every(([id, n]) => have(id) >= n);
  const missing = p => Object.entries(p.rec).filter(([id, n]) => have(id) < n).map(([id]) => id);
  const roleCount = (L, r) => L.staff.filter(s => s.role === r).length;
  const ambience = L => clamp(15 + L.items.reduce((s, it) => s + (ITEMS[it.t].amb || 0) * (it.t === 'arcade' && HOOD[L.hood].kids > 0.5 ? 2 : 1), 0), 0, 100);
  const seatsOf = L => L.items.reduce((s, it) => s + (ITEMS[it.t].seats ? ITEMS[it.t].seats.length : 0), 0);
  const ovensOf = L => L.items.filter(i => i.t === 'oven').length;
  function emptyToday() { return { income: 0, served: 0, lost: 0, lostPrice: 0, lostWait: 0, lostStock: 0, lostFull: 0, deliv: 0, hourS: new Array(12).fill(0), hourL: new Array(12).fill(0), starSum: 0, starN: 0, reviews: [], sold: {} }; }
  function emptyCompanyDay() { return { purchases: 0, invest: 0, wages: 0, rent: 0, waste: 0, bank: 0, bonus: 0 }; }
  /** Every money change goes through here: integer, finite, categorised. */
  function addMoney(v, cat, L) {
    v = Math.round(v); if (!Number.isFinite(v) || !S) return false;
    S.money = Math.round(S.money + v); if (!Number.isFinite(S.money)) S.money = 0;
    if (cat === 'income' && L) L.today.income += v;
    else if (cat === 'bonus') S.cday.bonus += v;
    else if (cat && S.cday[cat] !== undefined) S.cday[cat] += -v;
    return true;
  }
  /** Pays price if affordable. */
  function spend(price, cat) { if (!S || S.money < price) { sfx.no(); toast('No tienes bastantes monedas \uE621'); return false; } addMoney(-price, cat); sfx.coin(); renderHUD(); return true; }
  function addStock(id, n) { if (!S.stock[id]) S.stock[id] = []; S.stock[id].push([n, peques() ? 99999 : S.day + ING[id].life - 1]); }
  function takeStock(id, n) {
    const bs = (S.stock[id] || []).sort((a, b) => a[1] - b[1]);
    for (const b of bs) { const t = Math.min(b[0], n); b[0] -= t; n -= t; if (n <= 0) break; }
    S.stock[id] = bs.filter(b => b[0] > 0);
  }
  const usedIngs = () => { const set = new Set(); for (const L of S.locales) for (const p of PIZZAS) if (L.menu[p.id].on && unlocked(p)) Object.keys(p.rec).forEach(id => set.add(id)); return set; };

  function newStaff(role, skill) {
    const name = pick(FIRST);
    return { id: S.nextId++, role, name, skill, energy: 100, mood: 80, wage: Math.round(ROLES[role].wage * (0.75 + 0.25 * skill)) };
  }
  function newLocale(hood) {
    const L = { hood, lvl: 0, items: [], staff: [], menu: {}, rep: tune.start_rep, reviews: [], flyer: false, today: emptyToday(), opened: S.day, ab: null };
    for (const p of PIZZAS) L.menu[p.id] = { on: p.id === 'margarita' || (hood !== 'centro' && p.id === 'pepperoni'), price: p.ref };
    L.items.push({ t: 'oven', x: 2, z: 0 }, { t: 'table2', x: 1, z: 5 }, { t: 'table2', x: 5, z: 5 });
    L.staff.push(newStaff('cook', 2), newStaff('cash', 2));
    return L;
  }
  function makeCandidates() {
    S.cands = [];
    for (const role of ['cook', 'cash', 'driver']) { const sk = 1 + Math.floor(rng() * 3); S.cands.push(newStaff(role, sk)); }
    S.cands.push(newStaff(pick(['cook', 'cook', 'cash', 'driver']), rng() < 0.5 ? 3 : 2));
  }
  /** A brand-new game. */
  function newGameState(mode) {
    rng = makeRng(SEED);
    S = { v: 1, mode, day: 1, money: mode === 'peques' ? tune.peques_start_money : tune.start_money, phase: 'prep', clock: 0, tut: 0, autoRestock: mode === 'peques',
      stock: {}, locales: [], active: 0, missions: {}, history: [], rival: { open: false, hood: 'centro', price: 0.8, rep: 3.3, streak: 0, gone: false, line: '' },
      stats: { bestServed: 0, bestProfit: 0, totalServed: 0, bestRep: 3, days: 0 }, redDays: 0, nextId: 1, cands: [], cday: emptyCompanyDay(), over: false };
    S.locales.push(newLocale('centro'));
    addStock('queso', 60); addStock('tomate', 50); addStock('albahaca', 30);
    makeCandidates();
    return S;
  }
  /** Rebuilds a saved game, checking every number so a bad save can't poison the money. */
  function sanitize(g) {
    if (!g || typeof g !== 'object' || !Array.isArray(g.locales) || !g.locales.length) return null;
    const mode = g.mode === 'peques' ? 'peques' : 'normal';
    const s = { v: 1, mode, day: Math.floor(num(g.day, 1, 1, 99999)), money: Math.round(num(g.money, 0, -1e7, 1e9)), phase: 'prep', clock: 0, tut: g.tut === -1 ? -1 : Math.floor(num(g.tut, -1, -1, 30)),
      autoRestock: !!g.autoRestock, stock: {}, locales: [], active: 0, missions: {}, history: [], rival: { open: false, hood: 'centro', price: 0.8, rep: 3.3, streak: 0, gone: false, line: '' },
      stats: { bestServed: 0, bestProfit: 0, totalServed: 0, bestRep: 3, days: 0 }, redDays: Math.floor(num(g.redDays, 0, 0, 99)), nextId: Math.floor(num(g.nextId, 1000, 1)), cands: [], cday: emptyCompanyDay(), over: false };
    for (const id of ING_IDS) for (const b of (g.stock && Array.isArray(g.stock[id]) ? g.stock[id] : [])) if (Array.isArray(b)) { const q = Math.floor(num(b[0], 0, 0, 99999)); if (q > 0) (s.stock[id] = s.stock[id] || []).push([q, Math.floor(num(b[1], s.day, 0, 99999))]); }
    for (const L0 of g.locales.slice(0, HOODS.length)) {
      if (!L0 || !HOOD[L0.hood] || s.locales.some(l => l.hood === L0.hood)) continue;
      const lvl = Math.floor(num(L0.lvl, 0, 0, SIZES.length - 1)), [w, d] = SIZES[lvl];
      const L = { hood: L0.hood, lvl, items: [], staff: [], menu: {}, rep: num(L0.rep, 3, 1, 5), reviews: [], flyer: false, today: emptyToday(), opened: Math.floor(num(L0.opened, 1, 1)), ab: null };
      for (const it of Array.isArray(L0.items) ? L0.items : []) {
        if (!it || !ITEMS[it.t]) continue; const x = Math.floor(num(it.x, -1)), z = Math.floor(num(it.z, -1));
        if (x < 0 || z < 0 || x >= w || z >= d) continue; L.items.push({ t: it.t, x, z });
      }
      if (!L.items.some(i => i.t === 'oven')) L.items.push({ t: 'oven', x: 2, z: 0 });
      for (const st of Array.isArray(L0.staff) ? L0.staff.slice(0, 24) : []) {
        if (!st || !ROLES[st.role]) continue;
        L.staff.push({ id: Math.floor(num(st.id, s.nextId++)), role: st.role, name: String(st.name || 'Pumi').slice(0, 14), skill: Math.floor(num(st.skill, 1, 1, 3)), energy: 100, mood: num(st.mood, 70, 0, 100), wage: Math.round(num(st.wage, ROLES[st.role].wage, 0, 999)) });
      }
      for (const p of PIZZAS) { const m = L0.menu && L0.menu[p.id]; L.menu[p.id] = { on: !!(m && m.on), price: Math.round(num(m && m.price, p.ref, 1, 99)) }; }
      for (const r of Array.isArray(L0.reviews) ? L0.reviews.slice(0, 20) : []) if (r) L.reviews.push({ s: Math.floor(num(r.s, 3, 1, 5)), txt: String(r.txt || '').slice(0, 80), who: String(r.who || '').slice(0, 24), day: Math.floor(num(r.day, 1)) });
      s.locales.push(L);
    }
    if (!s.locales.length) return null;
    s.active = Math.floor(num(g.active, 0, 0, s.locales.length - 1));
    if (g.missions && typeof g.missions === 'object') for (const m of MISSIONS) if (g.missions[m.id] === 'done' || g.missions[m.id] === 'claimed') s.missions[m.id] = g.missions[m.id];
    for (const h of Array.isArray(g.history) ? g.history.slice(-14) : []) if (h) s.history.push({ day: Math.floor(num(h.day, 0)), income: Math.round(num(h.income, 0)), costs: Math.round(num(h.costs, 0)), profit: Math.round(num(h.profit, 0)), served: Math.floor(num(h.served, 0, 0)) });
    const r = g.rival || {}; s.rival = { open: !!r.open, hood: HOOD[r.hood] ? r.hood : 'centro', price: num(r.price, 0.8, 0.5, 1.2), rep: num(r.rep, 3.3, 1, 5), streak: Math.floor(num(r.streak, 0, 0, 99)), gone: !!r.gone, line: String(r.line || '').slice(0, 90) };
    const st = g.stats || {}; s.stats = { bestServed: Math.floor(num(st.bestServed, 0, 0)), bestProfit: Math.round(num(st.bestProfit, 0)), totalServed: Math.floor(num(st.totalServed, 0, 0)), bestRep: num(st.bestRep, 3, 1, 5), days: Math.floor(num(st.days, 0, 0)) };
    for (const c of Array.isArray(g.cands) ? g.cands.slice(0, 6) : []) if (c && ROLES[c.role]) s.cands.push({ id: Math.floor(num(c.id, s.nextId++)), role: c.role, name: String(c.name || 'Pumi').slice(0, 14), skill: Math.floor(num(c.skill, 1, 1, 3)), energy: 100, mood: 80, wage: Math.round(num(c.wage, ROLES[c.role].wage, 0, 999)) });
    return s;
  }
  /** Saves the game (only between days, or while the doors are still closed). */
  function saveGame() {
    if (!S || demo || S.over) return;
    const snap = JSON.parse(JSON.stringify({ ...S, locales: S.locales.map(L => ({ ...L, today: null, ab: null })) }));
    SAVE.game = snap; SAVE.mode = S.mode; persist();
  }

  // ---- Demand ----
  function hourCurve(hood, h) { let v = tune.arrival_floor; for (const [c, a, w] of hood.peaks) v += a * Math.exp(-(((h - c) / w) ** 2)); return v; }
  function menuOn(L) { return PIZZAS.filter(p => L.menu[p.id].on && unlocked(p)); }
  /** avg(price / ref) of the pizzas on the menu. */
  function priceIndex(L) { const m = menuOn(L); return m.length ? m.reduce((s, p) => s + L.menu[p.id].price / p.ref, 0) / m.length : 1; }
  function menuFactor(L) {
    const m = menuOn(L).filter(inStock); if (!m.length) return 0.35; // they still come in… and find nothing
    const e = tune.price_elasticity * HOOD[L.hood].sens;
    const avg = m.reduce((s, p) => s + Math.pow(p.ref / Math.max(1, L.menu[p.id].price), e), 0) / m.length;
    return clamp(avg, 0.08, 2.6) * (0.85 + 0.05 * Math.min(6, m.length));
  }
  function rivalPull(L) {
    const r = S.rival; if (!r.open || r.gone || r.hood !== L.hood) return 0;
    return tune.rival_pull * clamp(0.35 + (priceIndex(L) - r.price) * 1.4 + (r.rep - L.rep) * 0.3, 0, 1);
  }
  /** Walk-in customers per second right now. */
  function arrivalRate(L, h) {
    const hood = HOOD[L.hood];
    let v = tune.base_arrivals * hourCurve(hood, h) * menuFactor(L) * Math.max(0.2, 1 + (L.rep - 3) * tune.rep_weight) * Math.max(0.5, 1 + (ambience(L) - 30) * tune.ambience_weight);
    v *= (peques() ? tune.peques_demand : 1) * (1 - rivalPull(L)) * (L.flyer ? 1 + tune.flyer_boost : 1);
    return Number.isFinite(v) ? Math.max(0, v) : 0;
  }
  /** Picks what a customer wants from what is on the menu and in stock (or null). */
  function choosePizza(L, kid) {
    const m = menuOn(L).filter(inStock); if (!m.length) return null;
    const hood = HOOD[L.hood], e = tune.price_elasticity * hood.sens;
    const w = m.map(p => Math.pow(p.ref / Math.max(1, L.menu[p.id].price), e) * p.q * (p.id === hood.fav ? 1.7 : 1) * (kid && (p.id === 'margarita' || p.id === 'hawaiana') ? 1.5 : 1));
    let r = rng() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < m.length; i++) { r -= w[i]; if (r <= 0) return m[i]; }
    return m[m.length - 1];
  }
  /** Will this customer pay that price? */
  function willPay(L, p) { const price = L.menu[p.id].price, rich = rng() < 0.18 ? 1.45 : 1; return price <= p.ref * (1 + tune.price_tolerance * rng() * 1.6) * rich / Math.sqrt(HOOD[L.hood].sens) + 0.001; }
  const staffMult = st => (0.75 + 0.2 * st.skill) * (st.energy < tune.tired_at ? tune.tired_speed : 1);
  function tire(st) { st.energy = Math.max(0, st.energy - tune.energy_per_task); }
  /** Stars for a pizza handed over after `wait` seconds. Returns { s, txt }. */
  function judge(L, p, wait, quality, eatIn) {
    const price = L.menu[p.id].price;
    const wp = clamp((wait - tune.wait_good) / Math.max(1, tune.wait_bad - tune.wait_good), 0, 1.2) * 3;
    const pp = clamp((price / p.ref - 1.15) * 3, 0, 1.6);
    let s = 5 - wp - pp + (p.q * quality - 1) * 3 + (eatIn ? (ambience(L) - 40) / 60 * 0.7 : 0) + (peques() ? 0.4 : 0);
    s = clamp(Math.round(s), 1, 5);
    let txt = wp > 1.3 && wp >= pp ? pick(SLOW_LINES, fxr) : pp > 1 ? pick(PRICE_LINES, fxr) : pick(STAR_LINES[s], fxr).replace('{p}', p.name);
    if (s >= 4 && txt.includes('{p}')) txt = txt.replace('{p}', p.name);
    return { s, txt };
  }
  function addReview(L, s, txt, who, hidden) {
    L.reviews.unshift({ s, txt, who, day: S.day }); if (L.reviews.length > 20) L.reviews.length = 20;
    L.rep = clamp(L.rep + (s - L.rep) * tune.rep_ema, 1, 5);
    L.today.starSum += s; L.today.starN++;
    if (L.today.reviews.length < 40) L.today.reviews.push({ s, txt, who });
    S.stats.bestRep = Math.max(S.stats.bestRep, L.rep);
    if (!hidden && L === loc() && !demo) pushFeed(`<b class="st">${'\uE68C'.repeat(s)}<i>${'\uE68C'.repeat(5 - s)}</i></b> ${esc(txt)}`, s <= 2 ? 'bad' : s >= 5 ? 'good' : '');
  }
  const hourIdx = () => clamp(Math.floor((hourOf(S.clock) - 11)), 0, 11);
  function countLost(L, why) { L.today.lost++; L.today.hourL[hourIdx()]++; if (why) L.today[why]++; }
  function countServed(L, p) { L.today.served++; L.today.hourS[hourIdx()]++; L.today.sold[p.id] = (L.today.sold[p.id] || 0) + 1; S.stats.totalServed++; }

  // =====================================================================================
  // Characters (active locale only)
  // =====================================================================================
  const bubbleMats = {};
  function bubbleMat(emo) {
    if (bubbleMats[emo]) return bubbleMats[emo];
    const t = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = 'rgba(31,29,58,.25)'; g.beginPath(); g.ellipse(64, 60, 52, 46, 0, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(64, 56, 50, 44, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(50, 92); g.lineTo(64, 118); g.lineTo(76, 92); g.fill();
      g.fillStyle = '#431392'; g.font = '58px PumoIcons, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emo, 64, 60);
    });
    return (bubbleMats[emo] = track(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })));
  }
  let uid = 0;
  function addChar(kind, type, x, z, extra = {}) {
    const mesh = new THREE.Mesh(GEO[type], vcGloss); mesh.castShadow = true; mesh.position.set(x, 0, z); scene.add(mesh);
    const c = { id: ++uid, kind, type, mesh, x, z, ry: 0, vy: 0, path: [], spd: kind === 'staff' ? tune.staff_speed : tune.walk_speed * (0.85 + fxr() * 0.3), state: 'idle', t: 0, ph: fxr() * 10, bub: null, bubT: 0, carry: null, sit: false, scale: 1, moving: false, ...extra };
    mesh.scale.setScalar(c.scale); mesh.userData.char = c;
    RT.chars.push(c); return c;
  }
  function removeChar(c) {
    scene.remove(c.mesh); if (c.bub) scene.remove(c.bub); if (c.scooter) scene.remove(c.scooter);
    const i = RT.chars.indexOf(c); if (i >= 0) RT.chars.splice(i, 1);
    if (c.seat) { c.seat.occ = null; c.seat = null; } if (c.spot) { c.spot.occ = null; c.spot = null; }
  }
  function bubble(c, emo, secs = 2.2) {
    if (!c.bub) { c.bub = new THREE.Sprite(bubbleMat(emo)); c.bub.scale.set(0.42, 0.42, 1); c.bub.renderOrder = 5; scene.add(c.bub); }
    c.bub.material = bubbleMat(emo); c.bub.visible = true; c.bubT = secs;
  }
  /** Moves c along its path; true when it has arrived. */
  function walk(c, dt) {
    if (!c.path.length) { c.moving = false; return true; }
    const p = c.path[0], dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), step = c.spd * dt * (c.st ? Math.max(0.5, staffMult(c.st)) : 1);
    if (d > 0.001) c.ry = Math.atan2(dx, dz);
    if (d <= step) { c.x = p.x; c.z = p.z; c.path.shift(); c.moving = c.path.length > 0; return !c.path.length; }
    c.x += dx / d * step; c.z += dz / d * step; c.moving = true; return false;
  }
  // ---- Queue geometry ----
  const inSlots = () => D - 3;
  const maxQueue = () => inSlots() + 6;
  function qPos(i) { const n = inSlots(); return i < n ? { x: W - 0.5, z: 3.5 + i } : { x: W + 0.55, z: D - 0.5 + (i - n) * 0.72 }; }
  /** Path from c's position to queue slot i, through the door when needed. */
  function queuePath(c, i) {
    const t = qPos(i), out = c.x > W - 0.05;
    if (out && t.x < W) return [{ x: W + 0.55, z: D - 0.5 }, { x: W - 0.5, z: D - 0.5 }, t];
    if (out) return [{ x: W + 0.55, z: Math.max(c.z, D - 0.5) }, t];
    return [{ x: W - 0.5, z: c.z }, t];
  }
  const doorIn = () => ({ x: W - 1, z: D - 1 });
  /** Path from inside the room to off-street. */
  function exitPath(c) {
    const cx = clamp(Math.floor(c.x), 0, W - 1), cz = clamp(Math.floor(c.z), 3, D - 1);
    const pts = cx === W - 1 ? [{ x: W - 0.5, z: D - 0.5 }] : path({ x: cx, z: cz }, doorIn());
    const away = rng() < 0.5 ? passStreetZ[0] : passStreetZ[1];
    return [...pts, { x: W + 0.95, z: D - 0.5 }, { x: W + 0.95, z: away }];
  }
  function leave(c, emo) {
    if (emo) bubble(c, emo, 2.5);
    const qi = RT.queue.indexOf(c); if (qi >= 0) { RT.queue.splice(qi, 1); requeue(); }
    if (c.seat) { c.seat.occ = null; c.seat = null; } if (c.spot) { c.spot.occ = null; c.spot = null; }
    c.sit = false; c.state = 'leave';
    c.path = c.x > W - 0.05 ? [{ x: W + 0.95, z: c.z }, { x: W + 0.95, z: rng() < 0.5 ? passStreetZ[0] : passStreetZ[1] }] : exitPath(c);
  }
  function requeue() { RT.queue.forEach((c, i) => { if (c.qi !== i) { c.qi = i; if (c.state === 'queue') { c.path = queuePath(c, i); } } }); }

  // ---- Staff characters ----
  function staffHome(st, L) {
    const same = L.staff.filter(s => s.role === st.role), i = same.indexOf(st);
    if (st.role === 'cook') return { x: Math.min(W - 1.5, 2.5 + i * 0.9), z: 1.45 };
    if (st.role === 'cash') return { x: W - 0.5 - i * 0.85, z: 1.75 };
    return { x: W + 1.25 + (i % 2) * 0.55, z: D + 0.6 + Math.floor(i / 2) * 1.2 };
  }
  function spawnStaff(st) {
    const L = loc(), h = staffHome(st, L);
    const c = addChar('staff', st.role, h.x, h.z, { st, home: h, order: null, scale: 1.12 });
    if (st.role === 'driver') {
      c.scooter = new THREE.Mesh(G.scooter, vcGloss); c.scooter.castShadow = true; c.scooter.position.set(h.x + 0.05, 0, h.z + 0.55); scene.add(c.scooter);
      c.sx = h.x + 0.05; c.sz = h.z + 0.55;
    }
    return c;
  }
  function syncStaff() {
    const L = loc();
    for (const c of [...RT.chars]) if (c.kind === 'staff' && !L.staff.includes(c.st)) { if (c.order) { c.order.st = 'q'; c.order.cook = null; RT.kq.unshift(c.order); } removeChar(c); }
    for (const st of L.staff) if (!RT.chars.some(c => c.st === st)) spawnStaff(st);
    for (const c of RT.chars) if (c.kind === 'staff') { c.home = staffHome(c.st, L); if (c.state === 'idle' && !c.path.length) c.path = [c.home]; }
  }

  // =====================================================================================
  // Simulation step (fixed dt, run `speed` times per frame)
  // =====================================================================================
  const PASS = () => ({ x: W - 1.5, y: 0.95, z: 2.5 });
  function newCustomer(L) {
    const n = RT.chars.length;
    if (n >= tune.max_chars) { countLost(L, 'lostFull'); return; }
    if (RT.queue.length >= maxQueue()) { countLost(L, 'lostFull'); if (!demo) limit('full', 4000, () => pushFeed('\uE62C ¡La cola llega a la calle! Algunos clientes se van.', 'bad')); return; }
    const hood = HOOD[L.hood], kid = rng() < hood.kids;
    const type = hood.id === 'oficinas' && rng() < 0.4 ? 'worker' : pick(CUST_KINDS);
    const fromTop = rng() < 0.5, z0 = fromTop ? -3 - rng() * 2 : D + 3 + rng() * 2;
    const c = addChar('cust', type, W + 0.95, z0, { kid, scale: kid ? 0.82 : 1.15, t0: S.clock, name: CUST_NAMES[type] });
    c.mesh.scale.setScalar(c.scale); c.t0 = S.clock + Math.abs(z0 - (D - 0.5)) / c.spd; // the wait starts at the door
    c.state = 'queue'; c.qi = RT.queue.length; RT.queue.push(c);
    c.path = [{ x: W + 0.95, z: Math.max(D - 0.5, qPos(c.qi).z) }, ...queuePath({ x: W + 0.95, z: Math.max(D - 0.5, qPos(c.qi).z) }, c.qi)];
    if (!demo) sfx.bell();
  }
  function makeOrder(L, p, kind, cust) {
    const o = { id: S.nextId++, pz: p.id, kind, cust, t0: cust ? cust.t0 : S.clock, st: 'q', cook: null, price: L.menu[p.id].price, q: 1 };
    for (const [id, n] of Object.entries(p.rec)) takeStock(id, n);
    RT.orders.push(o); RT.kq.push(o); return o;
  }
  /** The customer at the head of the queue tells the cashier what they want. */
  function decide(c) {
    const L = loc(); const p = choosePizza(L, c.kid);
    RT.queue.shift(); requeue();
    if (!p) { countLost(L, 'lostStock'); addReview(L, 2, menuOn(L).length ? '¡No quedaba ninguna pizza!' : '¡No había menú!', c.name); leave(c, '\uE630'); sfx.sad(); return; }
    if (!willPay(L, p)) { countLost(L, 'lostPrice'); if (rng() < 0.3) addReview(L, 2, pick(PRICE_LINES, fxr), c.name); leave(c, '\uE619'); return; }
    const o = makeOrder(L, p, 'eat', c); c.order = o;
    addMoney(o.price, 'income', L); sfx.cash(); floatAt(c.x, 1.1, c.z, `+${o.price}`, 'money');
    const free = RT.seats.filter(s => !s.occ);
    const stay = free.length && rng() < tune.eat_in_chance * (0.6 + ambience(L) / 100 * 0.8);
    if (stay) {
      const s = free[Math.floor(rng() * free.length)]; s.occ = c; c.seat = s; c.state = 'toSeat';
      c.path = path({ x: W - 1, z: 3 }, { x: s.cx, z: s.cz }); c.path[c.path.length - 1] = { x: s.x, z: s.z };
    } else {
      o.kind = 'take'; const sp = RT.waitSpots.find(s => !s.occ) || RT.waitSpots[RT.waitSpots.length - 1]; if (!sp.occ) sp.occ = c; c.spot = sp;
      c.state = 'toWait'; c.path = [{ x: sp.x + (sp.occ === c ? 0 : (fxr() - 0.5) * 0.4), z: 3.5 + (sp.occ === c ? 0 : 0.3) }];
    }
    bubble(c, '\uE674', 1.4);
  }
  function phoneOrder(L) {
    const p = choosePizza(L, false); if (!p || !willPay(L, p)) return;
    const o = makeOrder(L, p, 'deliv', null); o.t0 = S.clock;
    const cash = RT.chars.find(c => c.st && c.st.role === 'cash'); if (cash) bubble(cash, '\uE672', 1.6);
    sfx.phone();
  }
  function fly(kind, from, to, dur, done) { RT.fly.push({ kind, from, to, t: 0, dur, done }); }
  /** A baked pizza leaves the oven for its customer. */
  function pizzaReady(o, oven) {
    const L = loc(); o.st = 'ready'; sfx.ding();
    const from = { x: oven.x + 0.5, y: 0.6, z: 0.85 };
    if (o.kind === 'deliv') { fly('box', from, PASS(), 0.5, () => { o.atPass = true; }); return; }
    const c = o.cust; if (!c || !RT.chars.includes(c)) { o.st = 'done'; return; }
    if (o.kind === 'eat' && c.seat) { o.waitingSeat = true; tryServeSeat(c); return; }
    fly('box', from, () => ({ x: c.x, y: 0.7 * c.scale, z: c.z }), 0.7, () => { if (!RT.chars.includes(c)) return; handOver(c, o, false); c.carry = 'box'; leave(c, '\uE642'); });
  }
  function tryServeSeat(c) {
    const o = c.order; if (!o || !o.waitingSeat || c.state !== 'waitSeat') return;
    o.waitingSeat = false; const s = c.seat;
    const to = { x: lerp(s.tx, s.x, 0.42), y: 0.53, z: lerp(s.tz, s.z, 0.42) };
    fly('pizza', { x: RT.ovens[0] ? RT.ovens[0].x + 0.5 : 2.5, y: 0.6, z: 0.85 }, to, 0.8, () => { if (!RT.chars.includes(c)) return; c.plate = to; handOver(c, o, true); c.state = 'eat'; c.t = tune.eat_time * (0.8 + rng() * 0.4); bubble(c, '\uE639', 1.5); });
  }
  /** The customer gets the pizza: count it and judge the wait. */
  function handOver(c, o, eatIn) {
    const L = loc(), p = PZ[o.pz]; o.st = 'done';
    countServed(L, p);
    const j = judge(L, p, S.clock - o.t0, o.q, eatIn);
    c.pending = j;
    if (!eatIn) { addReview(L, j.s, j.txt, c.name); bubble(c, ['\uE62C', '\uE62E', '\uE635', '\uE632', '\uE634'][j.s - 1], 2.5); }
  }

  function custStep(c, dt) {
    const L = loc(); const arrived = walk(c, dt);
    switch (c.state) {
      case 'queue': {
        if (arrived && c.qi === 0 && RT.chars.some(s => s.st && s.st.role === 'cash')) { c.state = 'order'; const cs = RT.chars.filter(s => s.st && s.st.role === 'cash'); c.t = tune.order_time / Math.max(0.3, cs.reduce((a, s) => a + staffMult(s.st), 0) * (1 / (1 + (cs.length - 1) * 0.25))); c.ry = Math.PI; bubble(c, '\uE654', 1.2); cs.forEach(s => s.serving = 0.6); }
        if (S.clock - c.t0 > tune.patience * (peques() ? 1.6 : 1) && c.qi > 0) {
          countLost(L, 'lostWait'); addReview(L, 1, pick(SLOW_LINES, fxr), c.name); leave(c, '\uE62C'); sfx.angry(); return;
        }
        if (S.clock - c.t0 > tune.patience * 0.6 && c.bubT <= 0 && fxr() < 0.01) bubble(c, '\uE694', 1.5);
        break;
      }
      case 'order': c.t -= dt; if (c.t <= 0) { const cs = RT.chars.filter(s => s.st && s.st.role === 'cash'); cs.forEach(s => tire(s.st)); decide(c); } break;
      case 'toSeat': if (arrived) { c.state = 'waitSeat'; c.sit = true; c.ry = c.seat.ry; tryServeSeat(c); } break;
      case 'waitSeat': if (c.order && c.order.waitingSeat) tryServeSeat(c); break;
      case 'eat': c.t -= dt; if (c.t <= 0) { const j = c.pending || { s: 3, txt: 'Bien.' }; addReview(L, j.s, j.txt, c.name); c.plate = null; c.sit = false; leave(c, ['\uE62C', '\uE62E', '\uE635', '\uE632', '\uE634'][j.s - 1]); } break;
      case 'toWait': if (arrived) { c.state = 'waitTake'; c.ry = Math.PI; } break;
      case 'leave': if (arrived) removeChar(c); break;
    }
  }
  function cookStep(c, dt) {
    const L = loc(); walk(c, dt);
    if (c.state === 'idle') {
      const o = RT.kq.shift();
      if (o) { c.order = o; o.cook = c; o.st = 'prep'; c.state = 'toPrep'; c.path = [{ x: 0.5 + (RT.chars.filter(k => k.st && k.st.role === 'cook').indexOf(c) % 3) * 0.55, z: 1.25 }]; }
      else if (!c.path.length && (Math.abs(c.x - c.home.x) > 0.05 || Math.abs(c.z - c.home.z) > 0.05)) c.path = [c.home];
      else if (!c.path.length) c.ry = 0;
    } else if (c.state === 'toPrep') { if (!c.path.length) { c.state = 'prep'; c.t = tune.prep_time / Math.max(0.3, staffMult(c.st)); c.ry = Math.PI; } }
    else if (c.state === 'prep') { c.t -= dt; if (c.t <= 0) { c.state = 'toOven'; c.order.q = 0.85 + 0.1 * c.st.skill; tire(c.st); } }
    else if (c.state === 'toOven') {
      const ov = RT.ovens.find(o => !o.order && !o.claim);
      if (ov) { ov.claim = c; c.oven = ov; c.state = 'walkOven'; c.path = [{ x: ov.x + 0.5, z: 1.25 }]; }
      else if (!c.path.length) { c.ry = Math.PI; if (c.bubT <= 0 && fxr() < 0.01) bubble(c, '\uE694', 1.2); }
    } else if (c.state === 'walkOven') {
      if (!c.path.length) { const ov = c.oven; ov.claim = null; ov.order = c.order; ov.t = tune.bake_time; c.order.st = 'bake'; c.order = null; c.oven = null; c.state = 'idle'; c.ry = Math.PI; if (L === loc()) sfx.oven(); }
    }
  }
  function driverStep(c, dt) {
    const L = loc(); const arrived = walk(c, dt);
    if (c.state === 'idle') {
      const o = RT.orders.find(o => o.kind === 'deliv' && o.atPass && !o.driver);
      if (o) {
        o.driver = c; c.order = o; c.state = 'toPass';
        c.path = [{ x: W + 0.55, z: D - 0.5 }, ...path(doorIn(), { x: W - 2, z: 3 })];
      } else if (!c.path.length && (Math.abs(c.x - c.home.x) > 0.05 || Math.abs(c.z - c.home.z) > 0.05)) c.path = [c.home];
    } else if (c.state === 'toPass' && arrived) {
      c.carry = 'box'; c.order.atPass = false; c.state = 'toScoot';
      c.path = [...path({ x: W - 2, z: 3 }, doorIn()), { x: W + 0.55, z: D - 0.5 }, { x: c.sx - 0.3, z: c.sz }];
    } else if (c.state === 'toScoot' && arrived) {
      c.state = 'ride'; c.t = 0; c.ride = { z0: c.sz, dir: rng() < 0.5 ? -1 : 1 }; sfx.scoot();
    } else if (c.state === 'ride') {
      c.t += dt; const T = tune.delivery_trip / Math.max(0.4, staffMult(c.st)), half = T / 2, far = (c.ride.dir < 0 ? passStreetZ[0] - 6 : passStreetZ[1] + 6);
      const k = c.t < half ? c.t / half : 2 - c.t / half;
      const lane = c.t < half ? W + 2.6 : W + 4.2;
      c.x = c.t < 0.4 ? lerp(c.sx, lane, c.t / 0.4) : lane; c.z = lerp(c.ride.z0, far, clamp(k));
      c.ry = (c.t < half) === (c.ride.dir > 0) ? 0 : Math.PI;
      if (c.order && c.t >= half) { // delivered
        const o = c.order, p = PZ[o.pz]; addMoney(o.price, 'income', L); countServed(L, p); L.today.deliv++;
        const j = judge(L, p, S.clock - o.t0, o.q, false); addReview(L, j.s, j.txt, 'Pedido a domicilio'); o.st = 'done'; c.order = null; c.carry = null; tire(c.st);
      }
      if (c.t >= T) { c.state = 'idle'; c.x = c.sx - 0.3; c.z = c.sz; c.path = [c.home]; }
    }
    if (c.scooter) {
      const riding = c.state === 'ride';
      c.scooter.position.set(riding ? c.x : c.sx, 0, riding ? c.z : c.sz); c.scooter.rotation.y = riding ? c.ry : 0;
    }
  }
  function passerStep(c, dt) {
    if (walk(c, dt)) {
      if (c.state === 'rival') { removeChar(c); return; }
      c.dir = -c.dir; const lane = c.lane;
      c.path = [{ x: lane, z: c.dir > 0 ? passStreetZ[1] : passStreetZ[0] }];
      if (S.rival.open && !S.rival.gone && S.rival.hood === loc().hood && rng() < 0.35) { c.state = 'rival'; c.path = [{ x: lane, z: D / 2 - 0.5 }, { x: W + 6.9, z: D / 2 - 0.5 }]; }
    }
  }
  function spawnPassers() {
    const want = Math.floor(tune.passersby), have = RT.chars.filter(c => c.kind === 'pass').length;
    for (let i = have; i < want; i++) {
      if (RT.chars.length >= tune.max_chars) break;
      const lane = fxr() < 0.5 ? W + 5.6 : W + 1.25, dir = fxr() < 0.5 ? 1 : -1, z = lerp(passStreetZ[0], passStreetZ[1], fxr());
      const c = addChar('pass', pick(CUST_KINDS, fxr), lane, z, { lane, dir, spd: tune.walk_speed * 0.7, scale: 1.1 });
      c.path = [{ x: lane, z: dir > 0 ? passStreetZ[1] : passStreetZ[0] }];
    }
  }
  /** Ovens bake; ready pizzas go out. */
  function ovenStep(dt) {
    for (const ov of RT.ovens) {
      if (ov.order) { ov.t -= dt; ov.glow = lerp(ov.glow, 1, dt * 3); if (ov.t <= 0) { const o = ov.order; ov.order = null; pizzaReady(o, ov); } }
      else ov.glow = lerp(ov.glow, 0.25, dt * 1.5);
    }
  }
  /** Locales you're not looking at run as numbers: arrivals, a service capacity, a virtual queue. */
  function abstractStep(L, dt) {
    if (!L.ab) L.ab = { arr: 0, cap: 0, q: [], ph: 0 };
    const A = L.ab, h = hourOf(S.clock);
    const cash = L.staff.filter(s => s.role === 'cash'), cooks = L.staff.filter(s => s.role === 'cook'), drv = Math.min(2, roleCount(L, 'driver'));
    if (S.phase === 'open') A.arr += arrivalRate(L, h) * (1 + tune.delivery_share * drv) * dt;
    while (A.arr >= 1) {
      A.arr -= 1; const kid = rng() < HOOD[L.hood].kids, p = choosePizza(L, kid);
      if (!p) { countLost(L, 'lostStock'); continue; }
      if (!willPay(L, p)) { countLost(L, 'lostPrice'); continue; }
      A.q.push({ pz: p.id, t0: S.clock });
    }
    const capCash = cash.length ? cash.reduce((a, s) => a + staffMult(s), 0) / tune.order_time : 0;
    const capKitchen = Math.min(cooks.reduce((a, s) => a + staffMult(s), 0) / tune.prep_time, ovensOf(L) / tune.bake_time);
    const rate = Math.min(capCash, capKitchen);
    A.cap = Math.min(A.cap + rate * dt, 3);
    while (A.cap >= 1 && A.q.length) {
      A.cap -= 1; const it = A.q.shift(), p = PZ[it.pz];
      if (!inStock(p)) { countLost(L, 'lostStock'); continue; }
      for (const [id, n] of Object.entries(p.rec)) takeStock(id, n);
      addMoney(L.menu[p.id].price, 'income', L); countServed(L, p);
      const j = judge(L, p, S.clock - it.t0 + tune.prep_time + tune.bake_time, 0.85 + 0.1 * (cooks[0] ? cooks[0].skill : 1), rng() < 0.5);
      addReview(L, j.s, j.txt, pick(Object.values(CUST_NAMES)), true);
      if (rng() < 0.6) { const st = pick([...cash, ...cooks]); if (st) tire(st); }
    }
    while (A.q.length && S.clock - A.q[0].t0 > tune.patience * (peques() ? 1.6 : 1)) { A.q.shift(); countLost(L, 'lostWait'); addReview(L, 1, pick(SLOW_LINES, fxr), 'Cliente', true); }
  }

  let arrAcc = 0, phoneAcc = 0;
  /** One fixed simulation step. */
  function simStep(dt) {
    const L = loc();
    if (S.phase === 'open' || S.phase === 'closing') S.clock += dt;
    if (S.phase === 'open' && S.autoRestock && !S.midRestock && hourOf(S.clock) >= 16) {
      S.midRestock = true; const sp = autoRestock(); if (sp && !demo) pushFeed(`\uE60D Reparto de las 16:00: −${sp} \uE621`, '');
    }
    if (S.phase === 'open') {
      if (S.clock >= tune.day_seconds) { S.phase = 'closing'; if (!demo) { pushFeed('\uE69C ¡Son las 23:00! Cerramos la puerta.', ''); } }
      else {
        const lam = arrivalRate(L, hourOf(S.clock));
        arrAcc += lam * dt; while (arrAcc >= 1) { arrAcc -= 1; newCustomer(L); }
        const drv = roleCount(L, 'driver');
        if (drv > 0) { phoneAcc += lam * tune.delivery_share * Math.min(2, drv) * dt; while (phoneAcc >= 1) { phoneAcc -= 1; phoneOrder(L); } }
        else if (!demo && lam > 0.3) limit('phonehint', 45000, () => { sfx.phone(); pushFeed('\uE672 ¡Llaman para pedir a domicilio! Contrata un <b>repartidor</b> \uE66B', ''); });
      }
    }
    for (const c of [...RT.chars]) {
      if (c.kind === 'cust') custStep(c, dt);
      else if (c.kind === 'pass') passerStep(c, dt);
      else if (c.st.role === 'cook') cookStep(c, dt);
      else if (c.st.role === 'driver') driverStep(c, dt);
      else { walk(c, dt); if (!c.path.length) c.ry = 0; }
      if (c.serving) c.serving = Math.max(0, c.serving - dt);
      if (c.bubT > 0) { c.bubT -= dt; if (c.bubT <= 0 && c.bub) c.bub.visible = false; }
      if (c.st && c.st.energy < tune.tired_at && c.bubT <= 0 && fxr() < 0.002) bubble(c, '\uE683', 1.5);
    }
    ovenStep(dt);
    for (let i = RT.fly.length - 1; i >= 0; i--) { const f = RT.fly[i]; f.t += dt; if (f.t >= f.dur) { RT.fly.splice(i, 1); f.done(); } }
    RT.orders = RT.orders.filter(o => o.st !== 'done');
    if (!demo) for (const L2 of S.locales) if (L2 !== L) abstractStep(L2, dt);
    if (S.phase === 'closing') {
      const busy = RT.chars.some(c => c.kind === 'cust') || RT.orders.length || S.locales.some(l => l.ab && l.ab.q.length);
      if (!busy || S.clock >= tune.day_seconds + tune.close_grace) endDay();
    }
    spawnPassersT -= dt; if (spawnPassersT <= 0) { spawnPassersT = 1; spawnPassers(); }
  }
  let spawnPassersT = 0;

  // =====================================================================================
  // Days, missions, rival
  // =====================================================================================
  const maxOf = f => S.locales.reduce((m, L) => Math.max(m, f(L)), 0);
  const decoCount = L => L.items.filter(i => ITEMS[i.t].cat === 'deco').length;
  const MISSIONS = [
    { id: 'day1', emo: '\uE69C', txt: 'Termina tu primer día', reward: 50, prog: () => [S.stats.days, 1] },
    { id: 'sell20', emo: '\uE674', txt: 'Vende 20 pizzas en un día', reward: 80, prog: () => [S.stats.bestServed, 20] },
    { id: 'menu4', emo: '\uE624', txt: 'Ten 4 pizzas en el menú', reward: 60, prog: () => [maxOf(L => menuOn(L).length), 4] },
    { id: 'cook2', emo: '\uE620', txt: 'Contrata a un 2º cocinero', reward: 60, prog: () => [maxOf(L => roleCount(L, 'cook')), 2] },
    { id: 'oven2', emo: '\uE63E', txt: 'Compra un 2º horno', reward: 100, prog: () => [maxOf(ovensOf), 2] },
    { id: 'deco3', emo: '\uE640', txt: 'Pon 3 decoraciones', reward: 60, prog: () => [maxOf(decoCount), 3] },
    { id: 'driver', emo: '\uE66B', txt: 'Contrata un repartidor', reward: 80, prog: () => [maxOf(L => roleCount(L, 'driver')), 1] },
    { id: 'rep4', emo: '\uE68C', txt: 'Llega a 4 estrellas', reward: 150, prog: () => [Math.floor(S.stats.bestRep * 10) / 10, 4] },
    { id: 'profit300', emo: '\uE61A', txt: 'Gana 300 en un día', reward: 150, prog: () => [Math.max(0, S.stats.bestProfit), 300] },
    { id: 'sell50', emo: '\uE697', txt: 'Vende 50 pizzas en un día', reward: 200, prog: () => [S.stats.bestServed, 50] },
    { id: 'expand', emo: '\uE67E', txt: 'Amplía tu pizzería', reward: 150, prog: () => [maxOf(L => L.lvl), 1] },
    { id: 'loc2', emo: '\uE622', txt: 'Abre tu 2ª pizzería', reward: 300, prog: () => [S.locales.length, 2] },
    { id: 'rival', emo: '\uE68A', txt: 'Gana a Verdulandia', reward: 300, prog: () => [S.rival.gone ? tune.rival_win_days : S.rival.streak, tune.rival_win_days] },
    { id: 'loc3', emo: '\uE623', txt: 'Ten 3 pizzerías', reward: 500, prog: () => [S.locales.length, 3] },
    { id: 'rich', emo: '\uE629', txt: 'Ahorra 10.000 monedas', reward: 1000, prog: () => [Math.max(0, S.money), 10000] },
  ];
  /** Marks newly completed missions (they are claimed by hand in the Misiones panel). */
  function checkMissions(quiet) {
    if (!S || demo) return;
    let any = false;
    for (const m of MISSIONS) {
      if (S.missions[m.id]) continue; const [a, b] = m.prog();
      if (a >= b) { S.missions[m.id] = 'done'; any = true; if (!quiet) { toast(`\uE615 ¡Misión cumplida! ${m.emo} ${m.txt}`); sfx.jingle(); } }
    }
    if (any) renderBadges();
    return any;
  }
  function visibleMissions() { return MISSIONS.filter(m => S.missions[m.id] !== 'claimed').slice(0, 4); }

  function autoRestock() {
    let spent = 0; const pack = Math.max(1, Math.floor(tune.pack_size));
    for (const id of usedIngs()) {
      const need = tune.restock_target * S.locales.length - have(id); if (need <= 0) continue;
      const packs = Math.ceil(need / pack);
      for (let i = 0; i < packs; i++) { if (S.money < ING[id].pack) break; addMoney(-ING[id].pack, 'purchases'); addStock(id, pack); spent += ING[id].pack; }
    }
    return spent;
  }
  /** Day over: pay wages and rent, throw out expired food, update staff, rival, missions; show the summary. */
  function endDay() {
    if (S.phase === 'summary') return;
    for (const c of [...RT.chars]) if (c.kind === 'cust') removeChar(c);
    RT.queue = []; RT.kq = []; RT.orders = []; RT.fly = []; RT.ovens.forEach(o => { o.order = null; o.claim = null; });
    for (const c of RT.chars) if (c.kind === 'staff') { c.order = null; c.oven = null; c.carry = null; c.state = 'idle'; c.x = c.home.x; c.z = c.home.z; c.path = []; }
    for (const L of S.locales) if (L.ab) L.ab.q = [];
    S.phase = 'summary';
    if (demo) { nextDay(); S.phase = 'open'; return; }
    let wages = 0, rent = 0;
    for (const L of S.locales) { for (const st of L.staff) wages += Math.round(st.wage * tune.wage_mult); rent += Math.round(HOOD[L.hood].rent * tune.rent_mult); }
    addMoney(-wages, 'wages'); addMoney(-rent, 'rent');
    if (peques() && S.money < 0) { S.cday.bank = -S.money; S.money = 0; }
    const expired = [];
    if (!peques()) for (const id of ING_IDS) {
      const bs = S.stock[id] || []; let q = 0;
      S.stock[id] = bs.filter(b => { if (b[1] <= S.day) { q += b[0]; return false; } return true; });
      if (q > 0) { expired.push([id, q]); S.cday.waste += Math.round(q * unitCost(id)); }
    }
    const quits = [];
    for (const L of S.locales) {
      for (const st of L.staff) { st.mood = clamp(st.mood + (st.energy < 15 ? -15 : st.energy < 40 ? -4 : 6), 0, 100); st.energy = 100; }
      if (!peques()) { const q = L.staff.filter(st => st.mood < tune.quit_mood); q.forEach(st => quits.push([st, L])); L.staff = L.staff.filter(st => !q.includes(st)); }
    }
    const sad = peques() ? [] : S.locales.flatMap(L => L.staff.filter(st => st.mood < tune.quit_mood + 20));
    const income = S.locales.reduce((s, L) => s + L.today.income, 0) + S.cday.bonus;
    const costs = S.cday.purchases + S.cday.invest + wages + rent;
    const profit = income - costs, served = S.locales.reduce((s, L) => s + L.today.served, 0);
    submitScore(served);
    S.stats.bestServed = Math.max(S.stats.bestServed, served); S.stats.bestProfit = Math.max(S.stats.bestProfit, profit); S.stats.days++;
    S.history.push({ day: S.day, income, costs, profit, served }); if (S.history.length > 14) S.history.shift();
    let rivalNews = '';
    const R = S.rival;
    if (R.open && !R.gone) {
      const L = S.locales.find(l => l.hood === R.hood);
      R.rep = clamp(R.rep + (rng() - 0.45) * 0.25, 2.6, 4.6);
      if (L && L.rep > R.rep) R.streak++; else R.streak = 0;
      if (R.streak >= tune.rival_win_days) { R.gone = true; rivalNews = '\uE68A ¡Verdulandia cierra! Dicen que ahora van a vender… sopa de brócoli. \uE610'; }
      else rivalNews = L && L.rep > R.rep ? `\uE68A Hoy les ganaste a Verdulandia (${R.streak}/${tune.rival_win_days}).` : '\uE68A Verdulandia tuvo más estrellas que tú hoy. ¡Mejora el servicio!';
    }
    if (!peques()) S.redDays = S.money < 0 ? S.redDays + 1 : 0;
    checkMissions(true);
    SAVE.best.days = Math.max(SAVE.best.days, S.stats.days); SAVE.best.profit = Math.max(SAVE.best.profit, profit); SAVE.best.locales = Math.max(SAVE.best.locales, S.locales.length);
    const over = !peques() && S.redDays >= tune.bankrupt_days;
    if (over) { S.over = true; SAVE.game = null; persist(); }
    sfx.jingle(); syncStaff();
    showSummary({ income, costs, profit, served, wages, rent, expired, quits, sad, rivalNews, over });
  }
  /** Morning: new candidates, rival news, auto-restock, save. */
  function nextDay() {
    S.day++; S.phase = 'prep'; S.clock = 0; S.midRestock = false; S.cday = emptyCompanyDay(); arrAcc = 0; phoneAcc = 0;
    for (const L of S.locales) { L.today = emptyToday(); L.flyer = false; L.ab = null; }
    rng = makeRng(SEED * 31 + S.day * 977);
    makeCandidates();
    const R = S.rival;
    if (!R.open && !R.gone && S.day >= tune.rival_day + (peques() ? 1 : 0)) { R.open = true; R.hood = 'centro'; if (!demo) later(() => openModal(rivalCard(true)), 400); }
    if (R.open && !R.gone) { R.price = 0.62 + rng() * 0.3; R.line = pick(RIVAL_LINES); }
    if (S.autoRestock && !demo) { const sp = autoRestock(); if (sp) pushFeed(`\uE60D Reposición automática: −${sp} \uE621`, ''); }
    if (!demo) {
      const newly = PIZZAS.filter(p => p.need && p.need.day === S.day);
      newly.forEach(p => pushFeed(`\uE66D ¡Nueva receta: <b>${p.name}</b>! Actívala en \uE674 Menú.`, 'good'));
      if (R.open && !R.gone && S.locales.some(l => l.hood === R.hood)) pushFeed(`\uE68A Verdulandia: ${esc(R.line)}`, '');
      saveGame();
    }
    rivalVisible(); renderAll();
  }
  function rivalVisible() { if (rivalShop) rivalShop.visible = !!(S && S.rival.open && !S.rival.gone && S.rival.hood === loc().hood); }

  // =====================================================================================
  // UI: HUD, feed, toasts, floating numbers
  // =====================================================================================
  let speed = 1, lastSpeed = 1;
  const stars = r => `${'\uE68C'.repeat(Math.round(r))}<i>${'\uE68C'.repeat(5 - Math.round(r))}</i>`;
  function clockText() {
    if (S.phase === 'prep') return '10:00';
    const h = Math.min(23, hourOf(S.clock)), hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
    return `${hh}:${String(mm).padStart(2, '0')}`;
  }
  // Keep the most useful next action visible once the guided steps end.
  const dayStatus = $('.dayStatus'), dailyText = $('.dayStatus span'), dailyAction = $('.dayStatus button');
  function updateDayStatus(L) {
    const prep = S.phase === 'prep';
    dayStatus.hidden = S.tut >= 0 || !!buildT || !!sheet;
    if (dayStatus.hidden) return;
    const pizzas = menuOn(L), ready = pizzas.filter(inStock).length;
    let message = prep ? `\uE674 Pizzas disponibles · ${ready} de ${pizzas.length}`
      : `${speed === 0 ? '\uE671 En pausa' : '\uE675 Abierto'} · ${L.today.served} ventas · +${fmt(L.today.income)} \uE621`;
    let panel = '', label = '';
    if (!roleCount(L,'cook') || !roleCount(L,'cash')) {
      message = !roleCount(L,'cook') ? 'Falta un cocinero' : 'Falta un cajero';
      panel = 'staff'; label = '\uE620 Contratar';
    } else if (ready < pizzas.length) {
      message = ready ? 'Faltan ingredientes para algunas pizzas' : 'Sin ingredientes para vender';
      panel = 'stock'; label = '\uE61F Despensa';
    } else if (MISSIONS.some(m=>S.missions[m.id]==='done')) {
      panel = 'goals'; label = '\uE615 Ver premios';
    }
    if (dailyText.textContent !== message) dailyText.textContent = message;
    dailyAction.hidden = !panel;
    dailyAction.dataset.p2 = panel;
    if (dailyAction.textContent !== label) dailyAction.textContent = label;
  }
  function renderHUD() {
    if (!S || demo) return;
    const L = loc();
    updateDayStatus(L);
    E.mv.textContent = fmt(S.money); E.mv.parentElement.classList.toggle('neg', S.money < 0);
    E.rv.textContent = L.rep.toFixed(1);
    E.cv.textContent = clockText(); E.dv.textContent = `Día ${S.day}`;
    const h = hourOf(S.clock); E.sun.textContent = S.phase === 'prep' ? '\uE6A0' : h >= 20.5 ? '\uE69C' : h >= 18.5 ? '\uE69F' : '\uE69E';
    root.querySelectorAll('.sp').forEach(b => b.classList.toggle('on', +b.dataset.sp === speed));
    E.openbtn.classList.toggle('on', S.phase === 'prep' && !buildT); root.classList.toggle('prep', S.phase === 'prep');
    E.locname.innerHTML = S.locales.length > 1 ? `${HOOD[L.hood].emo} ${HOOD[L.hood].name}` : '';
  }
  function renderBadges() {
    if (!S || demo) return;
    const done = MISSIONS.filter(m => S.missions[m.id] === 'done').length;
    const b1 = $('.dk[data-p="goals"] .badge'); b1.textContent = done || ''; b1.classList.toggle('on', done > 0);
    const low = [...usedIngs()].filter(id => have(id) < 6).length;
    const b2 = $('.dk[data-p="stock"] .badge'); b2.textContent = low ? '!' : ''; b2.classList.toggle('on', low > 0);
  }
  function pushFeed(html, cls) {
    if (demo) return;
    const d = document.createElement('div'); d.className = 'fi ' + (cls || ''); d.innerHTML = html; E.feed.prepend(d);
    while (E.feed.children.length > 3) E.feed.lastChild.remove();
    later(() => { d.classList.add('out'); later(() => d.remove(), 500); }, 6500);
  }
  let toastT = 0;
  function toast(html) { E.toast.innerHTML = html; E.toast.classList.add('on'); clearTimeout(toastT); timers.delete(toastT); toastT = later(() => E.toast.classList.remove('on'), 2600); }
  const tmpV = new THREE.Vector3();
  function toScreen(x, y, z) { const r = canvas.getBoundingClientRect(); tmpV.set(x, y, z).project(camera); return { x: (tmpV.x + 1) / 2 * r.width, y: (1 - tmpV.y) / 2 * r.height }; }
  function floatAt(x, y, z, html, cls = '') {
    if (demo || E.fx.childElementCount > 14) return;
    const p = toScreen(x, y, z), d = document.createElement('div');
    d.className = 'float ' + cls; d.innerHTML = html; d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; E.fx.appendChild(d);
    later(() => d.remove(), 1100);
  }
  function confetti(n = 50) {
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i'); d.className = 'conf';
      d.style.left = (fxr() * 100) + '%'; d.style.background = ['#e3173e', '#8a4dff', '#ffcf2e', '#3fc9a0', '#5aa8ff'][i % 5];
      d.style.animationDelay = (fxr() * 0.4) + 's'; d.style.setProperty('--dx', ((fxr() - 0.5) * 160) + 'px'); E.fx.appendChild(d);
      later(() => d.remove(), 2200);
    }
  }

  // =====================================================================================
  // UI: bottom sheets
  // =====================================================================================
  let sheet = null, sheetTouch = 0, lastSheetHTML = '';
  const SHEET_TITLES = { menu: '\uE674 Menú y precios', stock: '\uE61F Despensa', staff: '\uE620 Personal', build: '\uE64B Construir', city: '\uE622 Ciudad y sucursales', goals: '\uE615 Misiones' };
  function openSheet(name) {
    if (buildT) cancelBuild();
    if (sheet === name) { closeSheet(); return; }
    sheet = name; E.sheet.classList.add('on'); root.classList.add('sheet-on'); E.shTitle.textContent = SHEET_TITLES[name];
    root.querySelectorAll('.dk').forEach(b => b.classList.toggle('on', b.dataset.p === name));
    E.shBody.scrollTop = 0; renderSheet(); sfx.tap();
    tutEvent('open_' + name);
  }
  function closeSheet() { if (E.sheet.contains(document.activeElement)) document.activeElement.blur(); root.scrollLeft = 0; root.scrollTop = 0; sheet = null; E.sheet.classList.remove('on'); root.classList.remove('sheet-on'); root.querySelectorAll('.dk').forEach(b => b.classList.remove('on')); applyTut(); }
  function renderSheet() {
    if (!sheet || !S) return;
    const st = E.shBody.scrollTop;
    const html = ({ menu: menuHTML, stock: stockHTML, staff: staffHTML, build: buildHTML, city: cityHTML, goals: goalsHTML })[sheet]();
    if (html !== lastSheetHTML || E.shBody.dataset.s !== sheet) { E.shBody.innerHTML = html; lastSheetHTML = html; E.shBody.dataset.s = sheet; E.shBody.scrollTop = st; }
    applyTut();
  }
  const ingIcons = (rec, cls = '') => Object.entries(rec).map(([id, n]) => `<img class="ii ${cls}" src="${ICON(id)}" alt="${ING[id].name}" title="${ING[id].name}">${n > 1 ? '<sup>×' + n + '</sup>' : ''}`).join('');
  function demandLabel(L, p) {
    const r = Math.pow(p.ref / L.menu[p.id].price, tune.price_elasticity * HOOD[L.hood].sens);
    return r > 1.3 ? ['\uE631', 'Muy alta'] : r > 0.92 ? ['\uE62B', 'Alta'] : r > 0.62 ? ['\uE633', 'Media'] : r > 0.35 ? ['\uE635', 'Baja'] : ['\uE636', 'Muy baja'];
  }
  function menuHTML() {
    const L = loc();
    return `<p class="note">\uE666 ${HOOD[L.hood].name}: ${HOOD[L.hood].blurb}<br><b>Barata</b> = más clientes · <b>Cara</b> = más dinero por pizza.</p>` + PIZZAS.map(p => {
      const m = L.menu[p.id], ok = unlocked(p), cost = pizzaCost(p), stockOk = inStock(p);
      if (!ok) return `<div class="pzc locked"><div class="pzh"><span class="pzdot" style="background:${p.col}"></span><b>${p.name}</b><span class="lock">\uE663 ${p.need.day ? 'Día ' + p.need.day : 'Con ' + p.need.rep + '\uE68C'}</span></div><div class="ings">${ingIcons(p.rec)}</div></div>`;
      const [de, dt] = demandLabel(L, p), margin = m.price - cost;
      return `<div class="pzc ${m.on ? 'on' : 'off'}">
        <div class="pzh"><span class="pzdot" style="background:${p.col}"></span><b>${p.name}</b>${p.id === HOOD[L.hood].fav ? '<span class="fav">\uE655 favorita</span>' : ''}
          <button class="sw ${m.on ? 'on' : ''}" data-menu-on="${p.id}" aria-pressed="${m.on}" aria-label="${m.on ? 'Quitar' : 'Poner'} ${p.name} en el menú"><i></i></button></div>
        <div class="ings">${ingIcons(p.rec)}</div>
        ${m.on ? `<div class="price"><button class="pm" data-pm="${p.id}" data-d="-1" aria-label="Bajar precio">−</button><input type="range" min="${Math.max(1, Math.ceil(cost) - 1)}" max="${Math.round(p.ref * 2.4)}" step="1" value="${m.price}" data-price="${p.id}" aria-label="Precio de ${p.name}"><button class="pm" data-pm="${p.id}" data-d="1" aria-label="Subir precio">+</button><b class="pv"><span class="coin"></span><span data-pv="${p.id}">${m.price}</span></b></div>
        <div class="meta"><span>Coste ${cost.toFixed(1)}</span><span class="mg ${margin < 0 ? 'neg' : ''}" data-mg="${p.id}">Por pizza ${margin >= 0 ? '+' : ''}${margin.toFixed(1)}</span><span class="dem" data-dem="${p.id}">${de} ${dt}</span></div>` : ''}
        ${m.on && !stockOk ? `<p class="miss">\uE626 No se puede pedir. Falta: ${missing(p).map(id => `<img class="ii" src="${ICON(id)}" alt="${ING[id].name}">`).join('')} <button class="lnk" data-p2="stock">Comprar</button></p>` : ''}
      </div>`;
    }).join('');
  }
  function expiryText(id) {
    if (peques()) return 'no caduca';
    const bs = (S.stock[id] || []).filter(b => b[0] > 0); if (!bs.length) return '';
    const d = Math.min(...bs.map(b => b[1])) - S.day + 1;
    return d <= 1 ? '\uE602 caduca hoy' : `caduca en ${d} días`;
  }
  function stockHTML() {
    const used = usedIngs(), pack = Math.max(1, Math.floor(tune.pack_size));
    const ids = [...ING_IDS].sort((a, b) => (used.has(b) ? 1 : 0) - (used.has(a) ? 1 : 0));
    return `<div class="autorow"><button class="sw ${S.autoRestock ? 'on' : ''}" data-a="auto" aria-pressed="${S.autoRestock}" aria-label="Reposición automática"><i></i></button><p><b>Compra automática ${S.autoRestock ? "activada" : "desactivada"}</b><br>Usa tus monedas por la mañana y a las 16:00 para reponer ingredientes.</p></div>
      <div class="inggrid">${ids.map(id => {
        const q = have(id), u = used.has(id), cls = u ? (q === 0 ? 'out' : q < 6 ? 'low' : 'used') : '';
        return `<div class="ing ${cls}"><img src="${ICON(id)}" alt=""><b>${ING[id].name}</b><span class="q">${q}</span><small>${u ? (q === 0 ? '¡Agotado!' : expiryText(id)) : 'no lo usas'}</small>
          <button class="btn buy" data-buy="${id}" ${S.money < ING[id].pack ? 'disabled' : ''} aria-label="Comprar ${ING[id].name}">+${pack} por <span class="coin"></span>${ING[id].pack}</button></div>`;
      }).join('')}</div>`;
  }
  /** What is slowing the active pizzería down right now (for tips). */
  function bottleneck() {
    const L = loc(), b = RT.stat;
    if (!b || S.phase === 'prep') return null;
    if (!roleCount(L, 'cash')) return { k: 'cash', txt: '¡No tienes cajero! Nadie puede pedir. Contrata uno en \uE620 Personal.' };
    if (!roleCount(L, 'cook')) return { k: 'cook', txt: '¡No tienes cocinero! Contrata uno en \uE620 Personal.' };
    if (b.kq > 2.2) return b.ov > 0.85 ? { k: 'oven', txt: 'Los hornos no paran \uE63E: compra otro horno en \uE64B Construir.' } : { k: 'cook', txt: 'La cocina va lenta: contrata otro cocinero \uE620.' };
    if (b.q > 4.5 && b.kq < 1.5) return { k: 'cash', txt: 'La cola de la caja es larga: contrata otro cajero \uE677.' };
    if (b.seat > 0.95 && b.q > 2) return { k: 'seat', txt: 'No hay sitio para sentarse: pon más mesas \uE61B.' };
    return null;
  }
  function staffHTML() {
    const L = loc(), bn = bottleneck();
    const card = (st, cand) => `<div class="stf"><span class="se">${ROLES[st.role].emo}</span><div class="si"><b>${esc(st.name)}</b> <span class="sk">${'\uE68C'.repeat(st.skill)}<i>${'\uE68C'.repeat(3 - st.skill)}</i></span>
      <small>${ROLES[st.role].name} · <span class="coin"></span>${st.wage}/día</small>
      ${cand ? `<small class="what">${ROLES[st.role].what}</small>` : `<div class="bars"><span title="Energía">\uE662<i class="bar"><u style="width:${st.energy}%"></u></i></span><span title="Ánimo">${st.mood > 60 ? '\uE632' : st.mood > 30 ? '\uE635' : '\uE636'}<i class="bar mood"><u style="width:${st.mood}%"></u></i></span></div>`}</div>
      ${cand ? `<button class="btn go small" data-hire="${st.id}" ${S.money < st.wage ? 'disabled' : ''} aria-label="Contratar a ${esc(st.name)}">Contratar</button>`
        : `<div class="sb"><button class="btn ghost small" data-raise="${st.id}" aria-label="Subir sueldo a ${esc(st.name)}">+\uE632 <span class="coin"></span>${Math.round(st.wage * 0.15)}</button><button class="btn ghost small warn" data-fire="${st.id}" aria-label="Despedir a ${esc(st.name)}">Despedir</button></div>`}</div>`;
    return `${bn ? `<p class="note hot">\uE661 ${bn.txt}</p>` : '<p class="note">Más personal = menos espera. Los cansados \uE662 van más lentos. El sueldo se paga cada noche.</p>'}
      ${Object.keys(ROLES).map(r => `<h4>${ROLES[r].emo} ${ROLES[r].plural} (${roleCount(L, r)})</h4>${L.staff.filter(s => s.role === r).map(s => card(s, false)).join('') || '<p class="empty">Nadie todavía.</p>'}`).join('')}
      <h4>\uE653 Quieren trabajar contigo hoy</h4>${S.cands.map(c => card(c, true)).join('') || '<p class="empty">Mañana vendrán más.</p>'}
      <p class="note small">Contratar cuesta el primer sueldo. Los \uE68C hacen pizzas más rápidas y más ricas.</p>`;
  }
  function buildHTML() {
    const L = loc(), amb = ambience(L), [w, d] = SIZES[L.lvl], next = SIZES[L.lvl + 1];
    return `<div class="ambrow"><span>\uE628 Ambiente</span><i class="bar big"><u style="width:${amb}%"></u></i><b>${Math.round(amb)}</b></div>
      <p class="note">\uE61B ${seatsOf(L)} sitios · \uE63E ${ovensOf(L)} hornos · Local ${w}×${d}. Buen ambiente = más clientes y más estrellas.</p>
      <div class="bgrid">${Object.entries(ITEMS).map(([t, it]) => `<button class="bi" data-build="${t}" ${S.money < it.price ? 'disabled' : ''} aria-label="Construir ${it.name}"><span class="be">${it.emo}</span><b>${it.name}</b><small>${it.desc}</small><em><span class="coin"></span>${it.price}</em></button>`).join('')}
      ${next ? `<button class="bi wide" data-a="expand" ${S.money < EXPAND_COST[L.lvl + 1] ? 'disabled' : ''} aria-label="Ampliar el local"><span class="be">\uE67E</span><b>Ampliar local</b><small>${w}×${d} → ${next[0]}×${next[1]}: más mesas y hornos</small><em><span class="coin"></span>${EXPAND_COST[L.lvl + 1]}</em></button>` : ''}
      <button class="bi wide sell" data-build="sell" aria-label="Vender objetos"><span class="be">\uE695</span><b>Quitar y vender</b><small>Devuelve el ${Math.round(tune.sell_refund * 100)}% del precio</small></button></div>`;
  }
  const canOpen = h => S.money >= h.cost && S.stats.bestRep >= h.rep;
  function rivalCard(news) {
    const R = S.rival;
    return `<div class="rival"><img src="${HOME}broccoli.webp" alt=""><div><h3>${news ? '¡Ha abierto Verdulandia!' : 'Verdulandia'}</h3>
      <p>${news ? 'Una cadena de vegetales gruñones abrió enfrente de tu pizzería del Centro. Ponen precios bajos para quitarte clientes.' : esc(R.line)}</p>
      <p class="small">Sus precios: ${Math.round((1 - R.price) * 100)}% más baratos · Sus estrellas: ${R.rep.toFixed(1)}\uE68C · Ganados seguidos: ${R.streak}/${tune.rival_win_days}</p>
      <p class="small">\uE661 Gana más estrellas que ellos ${tune.rival_win_days} días seguidos y se irán.</p></div></div>
      ${news ? '<button class="btn go" data-a="closemodal">¡A por ellos!</button>' : ''}`;
  }
  function cityHTML() {
    const R = S.rival, act = loc();
    const pins = [[60, 70], [170, 40], [280, 70], [120, 130], [240, 135]];
    const map = `<svg class="map" viewBox="0 0 340 170" aria-hidden="true"><rect width="340" height="170" rx="18" fill="#bfe3a0"/><path d="M0 100 H340 M110 0 V170 M230 0 V170" stroke="#8a87a8" stroke-width="16"/><path d="M0 100 H340 M110 0 V170 M230 0 V170" stroke="#fff" stroke-width="2" stroke-dasharray="8 8"/>${HOODS.map((h, i) => {
      const own = S.locales.find(l => l.hood === h.id), [x, y] = pins[i];
      return `<g transform="translate(${x} ${y})"><circle r="17" fill="${own ? (own === act ? '#ffcf2e' : '#e3173e') : '#d8d2e6'}" stroke="#fff" stroke-width="3"/><text y="6" text-anchor="middle" font-size="17">${h.emo}</text></g>`;
    }).join('')}${R.open && !R.gone ? `<g transform="translate(${pins[0][0] + 30} ${pins[0][1] - 16})"><circle r="11" fill="#2f8a2f"/><text y="5" text-anchor="middle" font-size="12">\uE68A</text></g>` : ''}</svg>`;
    return map + HOODS.map(h => {
      const L = S.locales.find(l => l.hood === h.id);
      if (L) return `<div class="loc mine ${L === act ? 'here' : ''}"><span class="le">${h.emo}</span><div><b>${h.name}</b><small>\uE68C ${L.rep.toFixed(1)} · hoy ${L.today.served} \uE674 · <span class="coin"></span>${fmt(L.today.income)}</small></div>
        ${L === act ? '<span class="tag">Estás aquí</span>' : `<button class="btn go small" data-goto="${h.id}" aria-label="Ir a ${h.name}">Ir</button>`}</div>`;
      const ok = canOpen(h);
      return `<div class="loc"><span class="le">${h.emo}</span><div><b>${h.name}</b><small>${h.blurb}</small><small class="req ${ok ? 'ok' : ''}">Necesitas <span class="coin"></span>${fmt(h.cost)} y ${h.rep}\uE68C · alquiler ${h.rent}/día</small></div>
        <button class="btn gold small" data-openloc="${h.id}" ${ok ? '' : 'disabled'} aria-label="Abrir pizzería en ${h.name}">Abrir</button></div>`;
    }).join('') + (R.open ? (R.gone ? '<p class="note">\uE610 Verdulandia cerró. ¡Ahora vende sopa de brócoli!</p>' : rivalCard(false)) : `<p class="note small">\uE68A Dicen que una cadena de vegetales quiere abrir en el Centro…</p>`)
      + `<button class="btn ghost wide" data-a="flyer" ${act.flyer || S.money < 60 ? 'disabled' : ''} aria-label="Repartir folletos">\uE614 Repartir folletos aquí hoy (+${Math.round(tune.flyer_boost * 100)}% clientes) · <span class="coin"></span>60</button>`;
  }
  function goalsHTML() {
    const vis = visibleMissions(), n = MISSIONS.filter(m => S.missions[m.id] === 'claimed').length;
    return `<p class="note">Cumple misiones y cobra el premio. Hechas: <b>${n}/${MISSIONS.length}</b></p>` + (vis.map(m => {
      const [a, b] = m.prog(), done = S.missions[m.id] === 'done', pct = clamp(a / b) * 100;
      return `<div class="goal ${done ? 'done' : ''}"><span class="ge">${m.emo}</span><div><b>${m.txt}</b><i class="bar"><u style="width:${pct}%"></u></i><small>${done ? '¡Hecho!' : `${fmt(Math.min(a, b))} / ${fmt(b)}`}</small></div>
        ${done ? `<button class="btn gold small" data-claim="${m.id}" aria-label="Cobrar premio">Cobrar <span class="coin"></span>${m.reward}</button>` : `<em><span class="coin"></span>${m.reward}</em>`}</div>`;
    }).join('') || '<p class="note">\uE697 ¡Has completado todas las misiones! Eres un magnate de la pizza.</p>');
  }

  // =====================================================================================
  // UI: summary, modals, tutorial
  // =====================================================================================
  let paused = false;
  function openModal(html, cls = '') { E.card.className = 'card ' + cls; E.card.innerHTML = html; E.modal.classList.add('on'); }
  function closeModal() { E.modal.classList.remove('on'); paused = false; }
  function barsSVG(s, l) {
    const max = Math.max(1, ...s.map((v, i) => v + l[i])), W2 = 300, H = 104, bw = W2 / 12;
    return `<svg class="chart" viewBox="0 0 ${W2} ${H + 18}" role="img" aria-label="Clientes por hora">${s.map((v, i) => {
      const hs = v / max * H, hl = l[i] / max * H, x = i * bw + 3;
      return `<rect x="${x}" y="${H - hs}" width="${bw - 6}" height="${hs}" rx="3" fill="#8a4dff"/><rect x="${x}" y="${H - hs - hl}" width="${bw - 6}" height="${hl}" rx="3" fill="#ff8a9a"/>${i % 2 === 0 ? `<text x="${x + (bw - 6) / 2}" y="${H + 14}" text-anchor="middle">${11 + i}h</text>` : ''}`;
    }).join('')}</svg><p class="legend"><i style="background:#8a4dff"></i>Atendidos <i style="background:#ff8a9a"></i>Se fueron</p>`;
  }
  function profitSVG() {
    const hs = S.history.slice(-7); if (!hs.length) return '';
    const max = Math.max(1, ...hs.map(h => Math.abs(h.profit))), W2 = 300, H = 90, mid = H / 2, bw = W2 / 7;
    return `<svg class="chart" viewBox="0 0 ${W2} ${H + 18}" role="img" aria-label="Beneficio de los últimos días"><line x1="0" x2="${W2}" y1="${mid}" y2="${mid}" stroke="#cdbdf0" stroke-width="2"/>${hs.map((h, i) => {
      const v = h.profit / max * (mid - 6), x = i * bw + 5;
      return `<rect x="${x}" y="${v >= 0 ? mid - v : mid}" width="${bw - 10}" height="${Math.max(2, Math.abs(v))}" rx="4" fill="${v >= 0 ? '#3fc9a0' : '#e3173e'}"/><text x="${x + (bw - 10) / 2}" y="${H + 14}" text-anchor="middle">D${h.day}</text>`;
    }).join('')}</svg>`;
  }
  function showSummary(d) {
    const Ls = S.locales, all = k => Ls.reduce((s, L) => s + L.today[k], 0);
    const hourS = new Array(12).fill(0), hourL = new Array(12).fill(0);
    Ls.forEach(L => L.today.hourS.forEach((v, i) => { hourS[i] += v; hourL[i] += L.today.hourL[i]; }));
    const starN = all('starN'), avg = starN ? all('starSum') / starN : 0;
    const revs = Ls.flatMap(L => L.today.reviews).filter(r => r.txt);
    const pickR = [...revs].sort((a, b) => b.s - a.s); const shown = [pickR[0], pickR[pickR.length - 1], pickR[Math.floor(pickR.length / 2)]].filter((r, i, a) => r && a.indexOf(r) === i);
    const lostWait = all('lostWait') + all('lostFull'), lostPrice = all('lostPrice'), lostStock = all('lostStock');
    const tips = [];
    if (lostWait >= Math.max(3, lostPrice, lostStock)) tips.push('Mucha gente se cansó de esperar: más cocineros, cajeros u hornos.');
    if (lostPrice >= Math.max(3, lostWait, lostStock)) tips.push('Muchos dijeron "¡qué caro!": prueba a bajar un poco los precios.');
    if (lostStock >= 2) tips.push('Te faltaron ingredientes: compra más o activa "Reponer solo".');
    if (!tips.length && d.served > 0 && avg >= 4.2) tips.push('¡Clientes felices! Quizá puedas subir un poco los precios.');
    const row = (lbl, v, cls = '') => `<tr class="${cls}"><td>${lbl}</td><td>${v > 0 ? '+' : v < 0 ? '−' : ''}<span class="coin"></span>${fmt(Math.abs(v))}</td></tr>`;
    const html = `<h2>${d.over ? '¡Bancarrota! \uE630' : `Fin del día ${S.day}`}</h2>
      ${d.over ? `<p class="over">Llevas ${tune.bankrupt_days} noches con números rojos y el banco cerró la pizzería. ¡Pero Pumo nunca se rinde!</p>` : ''}
      <div class="profit ${d.profit < 0 ? 'neg' : ''}"><small>Beneficio del día</small><b>${d.profit >= 0 ? '+' : '−'}<span class="coin"></span>${fmt(Math.abs(d.profit))}</b></div>
      <div class="kpis"><span>\uE674 <b>${d.served}</b> vendidas</span><span>\uE68C <b>${avg ? avg.toFixed(1) : '–'}</b> hoy</span><span>\uE621 <b>${fmt(S.money)}</b> en caja</span></div>
      <table class="mtab">${row('\uE61A Ventas', all('income'))}${S.cday.bonus ? row('\uE615 Premios', S.cday.bonus) : ''}${row('\uE61F Despensa', -S.cday.purchases)}${S.cday.invest ? row('\uE64B Compras y fichajes', -S.cday.invest) : ''}${row('\uE620 Sueldos', -d.wages)}${row('\uE659 Alquiler', -d.rent)}
        ${S.cday.waste ? `<tr class="info"><td>\uE695 Caducado (ya pagado)</td><td>${fmt(S.cday.waste)}</td></tr>` : ''}${S.cday.bank ? `<tr class="info"><td>\uE655 El Banco Pumo te ayudó</td><td>+${fmt(S.cday.bank)}</td></tr>` : ''}</table>
      <h4>Clientes por hora</h4>${barsSVG(hourS, hourL)}
      ${(lostWait + lostPrice + lostStock) ? `<p class="lost">Se fueron: ${lostWait ? `\uE62C ${lostWait} por la espera ` : ''}${lostPrice ? `\uE619 ${lostPrice} por el precio ` : ''}${lostStock ? `\uE630 ${lostStock} sin pizza` : ''}</p>` : ''}
      ${S.history.length > 1 ? `<h4>Beneficio por día</h4>${profitSVG()}` : ''}
      ${Ls.length > 1 ? `<h4>Tus pizzerías</h4><table class="mtab">${Ls.map(L => `<tr><td>${HOOD[L.hood].emo} ${HOOD[L.hood].name} · \uE68C${L.rep.toFixed(1)} · ${L.today.served}\uE674</td><td>+<span class="coin"></span>${fmt(L.today.income)}</td></tr>`).join('')}</table>` : ''}
      ${shown.length ? `<h4>Opiniones</h4><ul class="revs">${shown.map(r => `<li><b class="st">${stars(r.s)}</b> “${esc(r.txt)}” <small>— ${esc(r.who)}</small></li>`).join('')}</ul>` : ''}
      ${d.expired.length ? `<p class="note">\uE695 Caducó: ${d.expired.map(([id, q]) => `${q} ${ING[id].name}`).join(', ')}.</p>` : ''}
      ${d.quits.length ? `<p class="note hot">\uE651 Se fue: ${d.quits.map(([st]) => `${esc(st.name)} (${ROLES[st.role].name})`).join(', ')}. Estaba muy cansado: contrata más gente para repartir el trabajo.</p>` : ''}
      ${(d.sad = d.sad || []).length ? `<p class="note hot">\uE636 ${d.sad.map(st => esc(st.name)).join(', ')} ${d.sad.length > 1 ? 'están' : 'está'} agotado${d.sad.length > 1 ? 's' : ''}. Contrata ayuda o sube el sueldo (+\uE632), ¡o se irá!</p>` : ''}
      ${d.rivalNews ? `<p class="note">${d.rivalNews}</p>` : ''}
      ${!d.over && S.redDays > 0 ? `<p class="note hot">\uE602 ¡Números rojos! Si sigues así ${tune.bankrupt_days - S.redDays} noche(s) más, cerrará la pizzería.</p>` : ''}
      ${tips.length ? `<p class="note tip">\uE661 ${tips[0]}</p>` : ''}
      ${d.over ? `<div class="row"><button class="btn ghost" data-a="menu">Menú</button><button class="btn go" data-a="again">Otra vez</button></div>` : `<button class="btn go big" data-a="next" aria-label="Siguiente día">Siguiente día \uE675</button>`}`;
    openModal(html, 'summary');
    if (!d.over && d.profit > 0) confetti(30);
  }
  function pauseMenu() {
    if (!S || demo) return;
    paused = true; sfx.click();
    openModal(`<h2>Pausa</h2><p class="note">${S.phase === 'prep' ? 'Tu partida está guardada.' : 'La partida se guarda al empezar cada día.'}</p>
      <button class="btn go big" data-a="resume">\uE675 Seguir</button>
      <button class="btn ghost" data-a="help2">¿Cómo se juega?</button>
      <button class="btn ghost" data-a="mute">${SAVE.muted ? '\uE69A Sonido apagado' : '\uE699 Sonido encendido'}</button>
      <button class="btn ghost" data-a="menu">Salir al menú</button>`, 'pause');
  }
  const TUT = [
    { on: 'open_menu', target: '.dk[data-p="menu"]', txt: 'Elige qué vender. Toca <b>\uE674 Menú</b>.' },
    { on: 'menu_pepperoni', target: '[data-menu-on="pepperoni"]', via: '.dk[data-p="menu"]', txt: 'Toca el interruptor de <b>Pepperoni</b> para venderla.' },
    { on: 'open_stock', target: '.dk[data-p="stock"]', txt: 'Revisa tus ingredientes. Toca <b>\uE61F Despensa</b>.' },
    { on: 'buy_pepperoni', target: '[data-buy="pepperoni"]', via: '.dk[data-p="stock"]', txt: 'Pulsa el precio del <b>pepperoni</b> para comprarlo.' },
    { on: 'open_build', target: '.dk[data-p="build"]', txt: 'Añade una mesa. Toca <b>\uE64B Construir</b>.' },
    { on: 'pick_table2', target: '[data-build="table2"]', via: '.dk[data-p="build"]', txt: 'Elige la <b>Mesa (2)</b>.' },
    { on: 'placed', target: '.buildbar [data-a="place"]', via: '.dk[data-p="build"]', txt: 'Toca una casilla <b>verde</b> del comedor.' },
    { on: 'opened', target: '.openbtn', txt: '¡Todo listo! Toca <b>\uE675 ¡Abrir pizzería!</b>' },
    { auto: 9, txt: 'Los clientes hacen cola \uE65B, piden en la caja \uE677, el cocinero hornea \uE63E… ¡y te dan estrellas \uE68C!' },
    { on: 'speed2', auto: 12, target: '[data-sp="2"]', txt: '¿Va lento? Toca <b>\uE63C</b> para ir más rápido.' },
    { auto: 9, txt: '¡Genial! Si la cola crece, contrata gente o compra hornos. Por la noche verás el resumen del día. \uE61C' },
  ];
  let lastGuideTarget = null;
  let tutT = 0, tipT = 20, lastTip = '';
  function applyTut() {
    root.querySelectorAll('.pt-hl').forEach(e => e.classList.remove('pt-hl'));
    if (!S || demo || screen !== 'game') { E.coach.classList.remove('on'); return; }
    updateDayStatus(loc());
    root.classList.toggle('guided', S.tut >= 0 && S.tut < 7);
    E.coach.classList.toggle('big', peques());
    if (S.tut < 0) { if (!E.coach.classList.contains('tip')) E.coach.classList.remove('on'); return; }
    if (S.phase === 'prep' && S.tut > 7) S.tut = 7;
    if (S.tut === 6 && !buildT) S.tut = 5;
    if (S.tut === 1 && loc().menu.pepperoni.on) S.tut = 2;
    if (S.tut === 3 && have('pepperoni') > 0) S.tut = 4;
    const st = TUT[S.tut]; if (!st) { S.tut = -1; E.coach.classList.remove('on'); return; }
    const section = S.tut < 2 ? 'Menú' : S.tut < 4 ? 'Despensa' : S.tut < 7 ? 'Mesas' : S.tut === 7 ? 'Apertura' : 'En marcha';
    const instruction = st.on === 'opened' && sheet ? 'Cierra este panel para abrir la pizzería.' :
      st.on === 'placed' && !buildT ? 'Elige una mesa en <b>Construir</b>.' :
      st.on === 'placed' && buildCell ? 'Pulsa <b>Poner</b> para comprar la mesa.' : st.txt;
    const content = `<small class="stepCount">${section} · Paso ${S.tut+1} de ${TUT.length}</small>${instruction}`;
    E.coach.classList.remove('tip');
    if (E.coachP.innerHTML !== content) E.coachP.innerHTML = content;
    E.coach.classList.add('on');
    let el = st.target ? $(st.target) : null;
    if (st.on === 'placed' && buildT && !buildCell) el = null;
    if ((!el || !el.offsetParent || (!sheet && E.shBody.contains(el))) && st.via && !(st.on === 'placed' && buildT)) el = $(st.via);
    if (st.on === 'opened' && sheet) el = $('.sh-head .x');
    if (el) {
      el.classList.add('pt-hl');
      if (E.shBody.contains(el) && el !== lastGuideTarget) {
        const group = el.closest('.pzc,.ing');
        const card = group && group.offsetHeight < E.shBody.clientHeight - 20 ? group : el;
        const bounds = E.shBody.getBoundingClientRect(), item = card.getBoundingClientRect();
        if (item.bottom > bounds.bottom - 8 || item.top < bounds.top + 8)
          E.shBody.scrollTop += item.top - bounds.top - 10;
      }
    }
    lastGuideTarget = el;
  }
  function tutEvent(ev) {
    if (!S || demo || S.tut < 0) return;
    if (ev === 'opened') { const i = TUT.findIndex(t => t.on === 'opened'); if (S.tut <= i) { S.tut = i + 1; tutT = 0; } applyTut(); return; }
    const st = TUT[S.tut]; if (st && st.on === ev) { S.tut++; tutT = 0; if (!TUT[S.tut]) S.tut = -1; later(applyTut, 30); }
  }
  function tutTick(dt) {
    if (!S || demo || screen !== 'game') return;
    if (S.tut >= 0) { const st = TUT[S.tut]; if (st && st.auto) { tutT += dt; if (tutT >= st.auto) { S.tut++; tutT = 0; if (!TUT[S.tut]) S.tut = -1; applyTut(); } } return; }
    // After the tutorial: a friendly tip when something is clearly the bottleneck.
    tipT -= dt; if (tipT > 0 || S.phase !== 'open') return; tipT = peques() ? 18 : 30;
    const b = bottleneck(); if (!b) return;
    if (b.txt === lastTip && fxr() < 0.5) return; lastTip = b.txt;
    if (peques()) { E.coachP.innerHTML = '\uE661 ' + b.txt; E.coach.classList.add('on', 'tip'); later(() => { if (S && S.tut < 0) E.coach.classList.remove('on', 'tip'); }, 7000); }
    else pushFeed('\uE661 ' + b.txt, 'tipf');
  }

  // =====================================================================================
  // Actions
  // =====================================================================================
  let buildT = null, buildCell = null;
  const ghostMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false }));
  const ghost = new THREE.Mesh(G.table, ghostMat); ghost.visible = false; ghost.renderOrder = 3; scene.add(ghost);
  const GHOST_GEO = { table2: G.table, table4: G.table, plant: G.plant, lamp: G.lamp, statue: G.statue, arcade: G.arcade, fountain: G.fountain, oven: G.oven };
  const itemAt = (x, z) => loc().items.find(i => i.x === x && i.z === z);
  function buildCells() {
    const L = loc(); let n = 0;
    const put = (x, z, col) => { setInst(IM.cell, n++, x + 0.5, 0, z + 0.5, 0, 1, col); };
    if (buildT === 'sell') L.items.forEach(it => put(it.x, it.z, '#ffcf2e'));
    else if (buildT === 'oven') for (let x = 2; x < W; x++) put(x, 0, canPlace('oven', x, 0).ok ? '#3fc9a0' : '#e3173e');
    else for (let z = 4; z < D; z++) for (let x = 0; x < W - 1; x++) { const ok = canPlace(buildT, x, z).ok; if (ok || RT.grid[z * W + x] === 0) put(x, z, ok ? '#21d07a' : '#ff6a7e'); }
    flush(IM.cell, n);
  }
  function enterBuild(t) {
    closeSheet(); buildT = t; buildCell = null; ghost.visible = false;
    if (t !== 'sell') { ghost.geometry = GHOST_GEO[t]; ghost.scale.setScalar(t === 'table4' ? 1.25 : 1); ghost.scale.y = 1; }
    buildCells(); E.buildbar.classList.add('on'); updateBuildBar(); sfx.tap(); renderHUD(); tutEvent('pick_' + t); applyTut();
  }
  function updateBuildBar() {
    const it = ITEMS[buildT];
    E.bbt.innerHTML = buildT === 'sell' ? '\uE695 Toca lo que quieras vender' : buildCell ? `${it.emo} ${it.name} · <span class="coin"></span>${it.price}` : `${it.emo} Toca una casilla <b class="g">verde</b>`;
    E.buildbar.querySelector('[data-a="place"]').style.display = buildT !== 'sell' && buildCell ? '' : 'none';
  }
  function cancelBuild() { buildT = null; buildCell = null; ghost.visible = false; flush(IM.cell, 0); E.buildbar.classList.remove('on'); renderHUD(); applyTut(); }
  function buildTap(cx, cz, direct) {
    if (buildT === 'sell') {
      const it = itemAt(cx, cz); if (!it) return;
      const price = Math.round(ITEMS[it.t].price * tune.sell_refund);
      openModal(`<h2>¿Vender ${ITEMS[it.t].emo} ${ITEMS[it.t].name}?</h2><p class="note">Te devuelven <span class="coin"></span>${price}.</p><div class="row"><button class="btn ghost" data-a="closemodal">No</button><button class="btn go" data-sell="${cx},${cz}">Vender</button></div>`);
      return;
    }
    const r = canPlace(buildT, cx, cz); if (!r.ok) { toast(r.why); sfx.no(); return; }
    buildCell = { x: cx, z: cz }; ghost.position.set(cx + 0.5, 0.02, cz + 0.5 - (buildT === 'oven' ? 0.05 : 0)); ghost.visible = true; sfx.tap();
    updateBuildBar(); applyTut();
    if (direct) placeNow();
  }
  function placeNow() {
    if (!buildCell || !buildT) return; const { x, z } = buildCell, t = buildT;
    if (!canPlace(t, x, z).ok) { sfx.no(); return; }
    if (!spend(ITEMS[t].price, 'invest')) return;
    loc().items.push({ t, x, z }); refreshProps(); sfx.place(); floatAt(x + 0.5, 0.8, z + 0.5, '\uE628', 'sparkle');
    tutEvent('placed'); cancelBuild(); checkMissions(); afterChange();
  }
  function sellAt(x, z) {
    const L = loc(), it = itemAt(x, z); closeModal(); if (!it) return;
    if (it.t === 'oven' && ovensOf(L) <= 1) { toast('¡Necesitas al menos un horno!'); sfx.no(); return; }
    if (it.t === 'oven') { const ov = RT.ovens.find(o => o.x === x); if (ov && (ov.order || ov.claim)) { toast('Ese horno está horneando. Espera un poco.'); sfx.no(); return; } }
    if (ITEMS[it.t].seats && RT.seats.some(s => s.item === it && s.occ)) { toast('Hay clientes sentados en esa mesa.'); sfx.no(); return; }
    L.items.splice(L.items.indexOf(it), 1);
    addMoney(Math.round(ITEMS[it.t].price * tune.sell_refund), 'invest'); sfx.coin(); refreshProps(); buildCells(); afterChange();
  }
  /** After any change made by the player: refresh what's visible; save while the doors are closed. */
  function afterChange() { renderHUD(); renderBadges(); renderSheet(); if (S && S.phase === 'prep') saveGame(); }
  function setLocale(i) {
    if (i === S.active) return;
    const L = loc();
    if (RT) for (const c of [...RT.chars]) { if (c.kind === 'cust' && c.order && c.order.st !== 'done') { countServed(L, PZ[c.order.pz]); } removeChar(c); }
    S.active = i; RT = freshRT(); loc().ab = null; arrAcc = 0; phoneAcc = 0;
    buildRoom(); syncStaff(); closeSheet(); renderAll(); sfx.bell();
    toast(`${HOOD[loc().hood].emo} Estás en <b>${HOOD[loc().hood].name}</b>`);
  }
  function openLocale(hid) {
    const h = HOOD[hid]; if (!h || S.locales.some(l => l.hood === hid)) return;
    if (!canOpen(h)) { sfx.no(); toast(`Necesitas ${h.cost} monedas y ${h.rep}\uE68C`); return; }
    if (!spend(h.cost, 'invest')) return;
    const L = newLocale(hid); S.locales.push(L);
    sfx.jingle(); confetti(60); checkMissions(); setLocale(S.locales.length - 1); afterChange();
    toast(`\uE670 ¡Nueva pizzería en <b>${h.name}</b>!`);
  }
  function openShop() {
    if (S.phase !== 'prep') return;
    if (buildT) cancelBuild();
    saveGame(); S.phase = 'open'; S.clock = 0; arrAcc = 0.6;
    sfx.bell(); pushFeed('\uE60E ¡Abierto! Llegan los primeros clientes…', 'good');
    if (!menuOn(loc()).filter(inStock).length) pushFeed('\uE602 ¡No hay ninguna pizza disponible! Revisa \uE674 Menú y \uE61F Despensa.', 'bad');
    tutEvent('opened'); renderHUD(); applyTut();
  }
  function setSpeed(v) {
    if (v > 0) lastSpeed = v; speed = v; sfx.click(); renderHUD();
    if (v === 2 || v === 3) tutEvent('speed2');
  }
  function act(el) {
    const d = el.dataset;
    if (d.nav) { sfx.click(); nav.go(d.nav); return; }
    if (d.mode) { SAVE.mode = d.mode; persist(); renderTitle(); sfx.click(); return; }
    if (d.sp !== undefined) { setSpeed(+d.sp); return; }
    if (d.p) { openSheet(d.p); return; }
    if (d.p2) { openSheet(d.p2); return; }
    if (!S) return;
    const L = loc();
    if (d.menuOn) {
      const m = L.menu[d.menuOn]; m.on = !m.on;
      if (!menuOn(L).length) { m.on = true; toast('Deja al menos una pizza en el menú \uE674'); sfx.no(); return; }
      sfx.tap(); if (m.on) tutEvent('menu_' + d.menuOn); checkMissions(); afterChange(); return;
    }
    if (d.pm) { const p = PZ[d.pm], m = L.menu[p.id]; m.price = clamp(m.price + +d.d, Math.max(1, Math.ceil(pizzaCost(p)) - 1), Math.round(p.ref * 2.4)); sfx.tap(); afterChange(); return; }
    if (d.buy) { if (spend(ING[d.buy].pack, 'purchases')) { addStock(d.buy, Math.max(1, Math.floor(tune.pack_size))); tutEvent('buy_' + d.buy); afterChange(); } return; }
    if (d.hire) {
      const c = S.cands.find(x => x.id === +d.hire); if (!c) return;
      if (L.staff.length >= 14) { toast('¡No cabe más gente en este local!'); sfx.no(); return; }
      if (!spend(c.wage, 'invest')) return;
      S.cands = S.cands.filter(x => x !== c); c.energy = 100; L.staff.push(c); syncStaff(); sfx.jingle(); toast(`\uE653 ¡${esc(c.name)} se une al equipo!`); checkMissions(); afterChange(); return;
    }
    if (d.fire) {
      const st = L.staff.find(x => x.id === +d.fire); if (!st) return;
      openModal(`<h2>¿Despedir a ${esc(st.name)}?</h2><p class="note">${ROLES[st.role].emo} ${ROLES[st.role].name} · ya no cobrará sueldo.</p><div class="row"><button class="btn ghost" data-a="closemodal">No</button><button class="btn go" data-fireok="${st.id}">Despedir</button></div>`); return;
    }
    if (d.fireok) { closeModal(); L.staff = L.staff.filter(x => x.id !== +d.fireok); syncStaff(); sfx.sad(); afterChange(); return; }
    if (d.raise) { const st = L.staff.find(x => x.id === +d.raise); if (!st) return; const c = Math.round(st.wage * 0.15); if (st.mood >= 100) { toast('¡Ya está feliz!'); return; } if (spend(c, 'invest')) { st.wage += Math.max(1, Math.round(st.wage * 0.05)); st.mood = clamp(st.mood + tune.raise_mood, 0, 100); toast(`\uE632 ¡${esc(st.name)} está más contento!`); afterChange(); } return; }
    if (d.build) { enterBuild(d.build); return; }
    if (d.sell) { const [x, z] = d.sell.split(',').map(Number); sellAt(x, z); return; }
    if (d.goto) { setLocale(S.locales.findIndex(l => l.hood === d.goto)); return; }
    if (d.openloc) { openLocale(d.openloc); return; }
    if (d.claim) {
      const m = MISSIONS.find(x => x.id === d.claim); if (!m || S.missions[m.id] !== 'done') return;
      S.missions[m.id] = 'claimed'; addMoney(m.reward, 'bonus'); sfx.jingle(); confetti(40); toast(`\uE670 +${m.reward} \uE621`); checkMissions(); afterChange(); return;
    }
    if (d.a) action(d.a);
  }
  function action(a) {
    switch (a) {
      case 'mute': ac(); setMuted(!SAVE.muted); if (E.modal.classList.contains('on') && E.card.classList.contains('pause')) pauseMenu(); break;
      case 'help': sfx.click(); show('help'); break;
      case 'help2': closeModal(); show('help'); helpBack = 'game'; break;
      case 'home': sfx.click(); show(helpBack === 'game' && S && !demo ? 'game' : 'title'); helpBack = 'title'; if (screen === 'title') renderTitle(); break;
      case 'continue': { const g = sanitize(SAVE.game); if (!g) { toast('No se pudo cargar la partida'); SAVE.game = null; persist(); renderTitle(); return; } startGame(g); break; }
      case 'new': if (SAVE.game) openModal(`<h2>¿Nueva partida?</h2><p class="note">Se borrará la partida guardada (día ${num(SAVE.game.day, 1)}).</p><div class="row"><button class="btn ghost" data-a="closemodal">No</button><button class="btn go" data-a="confirmnew">Sí, empezar</button></div>`); else startGame(newGameState(SAVE.mode)); break;
      case 'confirmnew': closeModal(); SAVE.game = null; persist(); startGame(newGameState(SAVE.mode)); break;
      case 'again': closeModal(); startGame(newGameState(S ? S.mode : SAVE.mode)); break;
      case 'menu': closeModal(); if (S && S.phase === 'prep') saveGame(); goTitle(); break;
      case 'pause': pauseMenu(); break;
      case 'resume': case 'closemodal': closeModal(); sfx.click(); break;
      case 'open': openShop(); break;
      case 'closesheet': closeSheet(); sfx.click(); break;
      case 'skiptut': S.tut = -1; applyTut(); sfx.click(); break;
      case 'place': placeNow(); break;
      case 'cancelbuild': cancelBuild(); sfx.click(); break;
      case 'auto': S.autoRestock = !S.autoRestock; sfx.tap(); if (S.autoRestock && S.phase === 'prep') { const sp = autoRestock(); if (sp) toast(`\uE60D Repuesto: −${sp} \uE621`); } afterChange(); break;
      case 'expand': {
        const L = loc(); if (L.lvl >= SIZES.length - 1) return;
        if (S.phase !== 'prep') { toast('Amplía por la mañana, antes de abrir \uE6A0'); sfx.no(); return; }
        if (!spend(EXPAND_COST[L.lvl + 1], 'invest')) return;
        L.lvl++; for (const c of [...RT.chars]) removeChar(c); RT = freshRT(); buildRoom(); syncStaff(); closeSheet(); confetti(40); sfx.jingle(); checkMissions(); afterChange(); break;
      }
      case 'flyer': { const L = loc(); if (L.flyer) return; if (spend(60, 'invest')) { L.flyer = true; toast('\uE614 ¡Folletos repartidos! Hoy vendrá más gente.'); afterChange(); } break; }
      case 'next': closeModal(); nextDay(); break;
    }
  }
  let helpBack = 'title';
  function renderAll() { renderHUD(); renderBadges(); renderSheet(); applyTut(); }

  // =====================================================================================
  // Camera (orthographic, isometric) and input
  // =====================================================================================
  const cam = { tx: 5, tz: 4, zoom: 1, base: 8, az: Math.PI / 4, el: 0.6, vw: 1, vh: 1 };
  const camDir = new THREE.Vector3(), camRight = new THREE.Vector3(), camUp = new THREE.Vector3();
  function applyCam() {
    camDir.set(Math.sin(cam.az) * Math.cos(cam.el), Math.sin(cam.el), Math.cos(cam.az) * Math.cos(cam.el));
    camera.position.set(cam.tx + camDir.x * 40, camDir.y * 40, cam.tz + camDir.z * 40); camera.lookAt(cam.tx, 0, cam.tz);
    const h = cam.base / cam.zoom, a = cam.vw / Math.max(1, cam.vh);
    camera.left = -h * a; camera.right = h * a; camera.top = h; camera.bottom = -h; camera.updateProjectionMatrix();
    sun.position.set(cam.tx - 9, 16, cam.tz + 6); sun.target.position.set(cam.tx, 0, cam.tz);
  }
  /** Frames the room and the street for the current screen shape. */
  function fitView(reset) {
    camDir.set(Math.sin(cam.az) * Math.cos(cam.el), Math.sin(cam.el), Math.cos(cam.az) * Math.cos(cam.el));
    camRight.set(Math.cos(cam.az), 0, -Math.sin(cam.az)); camUp.crossVectors(camDir, camRight).negate();
    const cx = W / 2 + 0.9, cz = D / 2 + 0.2;
    let mx = 0, my = 0;
    for (const [x, y, z] of [[-0.3, 0, -0.3], [W + 2.2, 0, -0.3], [-0.3, 0, D + 0.6], [W + 2.2, 0, D + 0.6], [-0.3, 2.3, -0.3], [W, 2.3, -0.3], [-0.3, 2.3, D]]) {
      tmpV.set(x - cx, y, z - cz); mx = Math.max(mx, Math.abs(tmpV.dot(camRight))); my = Math.max(my, Math.abs(tmpV.dot(camUp)));
    }
    const a = cam.vw / Math.max(1, cam.vh), portrait = a < 1;
    cam.base = Math.max(my * (portrait ? 1.5 : 1.28), mx / a * 1.06);
    if (reset) { cam.tx = cx - (portrait ? 0.4 : 0); cam.tz = cz; cam.zoom = portrait ? 1.22 : 1.2; }
    applyCam();
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function groundAt(px, py) {
    const r = canvas.getBoundingClientRect(); ndc.set((px - r.left) / r.width * 2 - 1, -((py - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(ground, hit) ? hit : null;
  }
  function charAt(px, py) {
    const r = canvas.getBoundingClientRect(); ndc.set((px - r.left) / r.width * 2 - 1, -((py - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hs = ray.intersectObjects(RT.chars.map(c => c.mesh), false); return hs.length ? hs[0].object.userData.char : null;
  }
  function pan(dxPx, dyPx) {
    const wpp = (cam.base / cam.zoom) * 2 / Math.max(1, cam.vh);
    camRight.set(Math.cos(cam.az), 0, -Math.sin(cam.az)); const fwd = { x: -Math.sin(cam.az), z: -Math.cos(cam.az) };
    const k = wpp / Math.sin(cam.el);
    cam.tx -= dxPx * wpp * camRight.x; cam.tz -= dxPx * wpp * camRight.z;
    cam.tx += dyPx * k * fwd.x; cam.tz += dyPx * k * fwd.z;
    const r = Math.max(W, D) / 2 + 1.5; cam.tx = clamp(cam.tx, W / 2 + 0.9 - r, W / 2 + 0.9 + r); cam.tz = clamp(cam.tz, D / 2 - r, D / 2 + r); applyCam();
  }
  function zoomBy(f) { cam.zoom = clamp(cam.zoom * f, tune.zoom_min, tune.zoom_max); applyCam(); }
  const ptrs = new Map(); let drag = null, pinch = null;
  on(canvas, 'pointerdown', e => {
    ac(); if (!SAVE.muted) ambStart();
    canvas.setPointerCapture?.(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false, type: e.pointerType };
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; drag = null; }
  });
  on(canvas, 'pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) { if (buildT && buildT !== 'sell' && e.pointerType === 'mouse' && screen === 'game') hoverBuild(e.clientX, e.clientY); return; }
    p.x = e.clientX; p.y = e.clientY;
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (pinch.d > 0) zoomBy(d / pinch.d); pan(mx - pinch.mx, my - pinch.my); pinch.d = d; pinch.mx = mx; pinch.my = my; return;
    }
    if (drag) {
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
      if (drag.moved && screen === 'game') pan(e.clientX - drag.x, e.clientY - drag.y);
      drag.x = e.clientX; drag.y = e.clientY;
    }
  });
  const endPtr = e => {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (drag && !drag.moved && e.type === 'pointerup' && performance.now() - drag.t < 600) tapAt(e.clientX, e.clientY, drag.type === 'mouse');
    if (!ptrs.size) drag = null;
  };
  on(canvas, 'pointerup', endPtr); on(canvas, 'pointercancel', endPtr);
  on(canvas, 'wheel', e => { e.preventDefault(); if (screen === 'game') zoomBy(e.deltaY > 0 ? 0.9 : 1.11); }, { passive: false });
  let hoverCell = '';
  function hoverBuild(px, py) {
    const g = groundAt(px, py); if (!g) return; const cx = Math.floor(g.x), cz = Math.floor(g.z), k = cx + ',' + cz; if (k === hoverCell) return; hoverCell = k;
    if (canPlace(buildT, cx, cz).ok) { ghost.position.set(cx + 0.5, 0.02, cz + 0.5); ghost.visible = true; } else if (!buildCell) ghost.visible = false;
  }
  function tapAt(px, py, mouse) {
    if (screen !== 'game' || !S || demo) return;
    if (buildT) { const g = groundAt(px, py); if (g) buildTap(Math.floor(g.x), Math.floor(g.z), mouse); return; }
    const c = charAt(px, py);
    if (c) {
      sfx.tap();
      if (c.kind === 'staff') { const st = c.st; toast(`${ROLES[st.role].emo} <b>${esc(st.name)}</b> · ${ROLES[st.role].name} ${'\uE68C'.repeat(st.skill)} · \uE662${Math.round(st.energy)}% · ${st.mood > 60 ? '\uE632' : st.mood > 30 ? '\uE635' : '\uE636'}`); bubble(c, st.energy < tune.tired_at ? '\uE683' : '\uE632', 1.5); return; }
      if (c.kind === 'cust') {
        const o = c.order, w = Math.round(S.clock - c.t0);
        const what = c.state === 'eat' ? `comiendo su ${PZ[o.pz].name} \uE639` : o ? `esperando su ${PZ[o.pz].name} (${w} s)` : c.state === 'leave' ? 'se va a casa' : `en la cola (${w} s)`;
        toast(`<b>${esc(c.name)}</b>: ${what}`); bubble(c, c.state === 'eat' ? '\uE639' : o ? '\uE694' : '\uE654', 1.5); return;
      }
      if (c.kind === 'pass') { toast(`${esc(CUST_NAMES[c.type] || 'Vecino')} pasea por la calle.`); bubble(c, c.type === 'broccoli' ? '\uE68A' : '\uE628', 1.4); return; }
    }
    const g = groundAt(px, py); if (!g) return;
    const cx = Math.floor(g.x), cz = Math.floor(g.z);
    if (cz === 0 && cx >= 2 && cx < W) { const ov = RT.ovens.find(o => o.x === cx); if (ov) { sfx.tap(); toast(ov.order ? `\uE63E Horneando una ${PZ[ov.order.pz].name}…` : '\uE63E Horno libre'); } }
  }
  on(root, 'click', e => { const el = e.target.closest('button, [data-a]'); if (!el || !root.contains(el) || el.disabled) return; ac(); if (!SAVE.muted) ambStart(); act(el); });
  on(root, 'input', e => {
    const el = e.target; if (!el.dataset || !el.dataset.price || !S) return;
    const L = loc(), p = PZ[el.dataset.price], v = Math.round(+el.value); if (!Number.isFinite(v)) return;
    L.menu[p.id].price = v; sheetTouch = performance.now();
    const pv = root.querySelector(`[data-pv="${p.id}"]`); if (pv) pv.textContent = v;
    const mg = root.querySelector(`[data-mg="${p.id}"]`), m = v - pizzaCost(p); if (mg) { mg.textContent = `Ganas ${m >= 0 ? '+' : ''}${m.toFixed(1)}`; mg.classList.toggle('neg', m < 0); }
    const de = root.querySelector(`[data-dem="${p.id}"]`); if (de) de.textContent = demandLabel(L, p).join(' ');
  });
  on(root, 'change', e => { if (e.target.dataset && e.target.dataset.price) { sfx.tap(); if (S && S.phase === 'prep') saveGame(); } });
  on(E.sheet, 'pointerdown', () => { sheetTouch = performance.now(); });
  on(window, 'keydown', e => {
    if (screen !== 'game' || !S || demo) return;
    if (e.target && (e.target.tagName === 'INPUT')) return;
    if (e.code === 'Space') { e.preventDefault(); setSpeed(speed ? 0 : lastSpeed); }
    else if (e.key === '1' || e.key === '2' || e.key === '3') setSpeed(+e.key);
    else if (e.key === 'Escape') { if (E.modal.classList.contains('on')) { if (!E.card.classList.contains('summary')) closeModal(); } else if (buildT) cancelBuild(); else if (sheet) closeSheet(); else pauseMenu(); }
    else if (e.key === 'Enter' && S.phase === 'prep' && !E.modal.classList.contains('on')) openShop();
  });

  // =====================================================================================
  // Visuals per frame: characters, pizzas, ovens, sky
  // =====================================================================================
  const _col = new THREE.Color(), _col2 = new THREE.Color();
  const SKY = [[10, '#bfe6ff'], [13, '#9fd4ff'], [18.3, '#a8d0ff'], [19.6, '#ffb37a'], [20.6, '#a05ab8'], [21.6, '#2a1660'], [24, '#1b0848']];
  function skyColor(h, out) {
    for (let i = 0; i < SKY.length - 1; i++) if (h <= SKY[i + 1][0]) { const t = clamp((h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])); return out.set(SKY[i][1]).lerp(_col2.set(SKY[i + 1][1]), t); }
    return out.set(SKY[SKY.length - 1][1]);
  }
  function skyUpdate() {
    const h = !S ? 13 : S.phase === 'prep' ? 10.4 : hourOf(S.clock);
    const night = clamp((h - 19.6) / 1.8), dusk = clamp(1 - Math.abs(h - 19.8) / 1.2);
    skyColor(h, scene.background);
    sun.color.set('#fff0db').lerp(_col2.set('#ff9a5a'), dusk * 0.8).lerp(_col2.set('#8fa0ff'), night);
    sun.intensity = lerp(2.3, 0.45, night);
    hemi.intensity = lerp(1.1, 0.42, night); hemi.color.set('#fff4e0').lerp(_col2.set('#8a7aff'), night * 0.6);
    const lamps = loc().items.filter(i => i.t === 'lamp').length;
    lampLight.intensity = night * (6 + lamps * 1.2);
    glowMat.color.set('#c8b890').lerp(_col2.set('#ffd27a'), Math.max(night, dusk * 0.5));
    bldMat.emissiveIntensity = night * 1.1; M.window.emissiveIntensity = night * 0.7;
    M.sign.emissiveIntensity = 0.2 + night * 0.9; M.rival.emissiveIntensity = 0.2 + night * 0.8;
    renderer.toneMappingExposure = lerp(1.05, 1.25, night);
  }
  function visuals(dt, t) {
    for (const c of RT.chars) {
      const m = c.mesh, s = c.scale; let y = 0, rz = 0, sy = 1;
      if (c.state === 'ride') y = 0.3;
      else if (c.sit) y = 0.18 + (c.state === 'eat' ? Math.abs(Math.sin(t * 7 + c.ph)) * 0.035 : 0);
      else if (c.moving) { const w = t * 11 * Math.min(1.6, speed || 1) + c.ph; y = Math.abs(Math.sin(w)) * 0.07; rz = Math.sin(w) * 0.09; }
      else if (c.serving > 0 || c.state === 'prep' || c.state === 'order') { y = Math.abs(Math.sin(t * 9 + c.ph)) * 0.04; }
      else sy = 1 + Math.sin(t * 2.2 + c.ph) * 0.025;
      m.position.set(c.x, y, c.z);
      let d = c.ry - m.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); m.rotation.y += d * Math.min(1, dt * 12); m.rotation.z = rz;
      m.scale.set(s / Math.sqrt(sy), s * sy, s / Math.sqrt(sy));
      if (c.bub && c.bub.visible) c.bub.position.set(c.x, y + 0.98 * s + (c.st && c.st.role === 'cook' ? 0.15 : 0), c.z);
    }
    let np = 0, nb = 0;
    const P2 = (x, y, z, ry = 0) => { if (np < 80) setInst(IM.pizza, np++, x, y, z, ry); };
    const B2 = (x, y, z, ry = 0) => { if (nb < 40) setInst(IM.box, nb++, x, y, z, ry); };
    for (const c of RT.chars) {
      if (c.st && c.st.role === 'cook' && c.order) {
        if (c.state === 'prep') P2(c.x, 0.83, 0.62, t * 0.5); else P2(c.x + Math.sin(c.mesh.rotation.y) * 0.28, 0.42, c.z + Math.cos(c.mesh.rotation.y) * 0.28);
      }
      if (c.plate) P2(c.plate.x, c.plate.y, c.plate.z);
      if (c.carry === 'box') { if (c.state === 'ride') B2(c.x, 0.86, c.z, c.ry); else B2(c.x, c.mesh.position.y + 0.66 * c.scale, c.z, c.mesh.rotation.y); }
    }
    for (const f of RT.fly) {
      const k = clamp(f.t / f.dur), to = typeof f.to === 'function' ? f.to() : f.to;
      const x = lerp(f.from.x, to.x, k), z = lerp(f.from.z, to.z, k), y = lerp(f.from.y, to.y, k) + Math.sin(Math.PI * k) * 0.9;
      if (f.kind === 'pizza') P2(x, y, z, k * 6); else B2(x, y, z, k * 6);
    }
    let stack = 0; for (const o of RT.orders) if (o.atPass) B2(PASS().x - (stack % 3) * 0.32, 0.92 + Math.floor(stack / 3) * 0.08, 2.45), stack++;
    flush(IM.pizza, np); flush(IM.box, nb);
    let best = null;
    RT.ovens.forEach((ov, i) => {
      const k = clamp(ov.glow * (0.82 + 0.18 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.3 + i)));
      IM.fire.setColorAt(i, _col.set('#3a1200').lerp(_col2.set('#ffb040'), k));
      if (ov.order && (!best || ov.glow > best.glow)) best = ov;
    });
    if (IM.fire.instanceColor) IM.fire.instanceColor.needsUpdate = true;
    if (best) { ovenLight.position.set(best.x + 0.5, 0.9, 1.1); ovenLight.intensity = 2.2 * best.glow * (0.85 + 0.15 * Math.sin(t * 11)); } else ovenLight.intensity *= 0.9;
    if (buildT) cellMat.opacity = 0.62 + 0.25 * Math.sin(t * 5);
    skyUpdate();
  }
  /** Running averages the tips use to name the bottleneck. */
  function statUpdate(dt) {
    if (!RT || !dt) return; if (!RT.stat) RT.stat = { q: 0, kq: 0, ov: 0, seat: 0 };
    const k = clamp(dt * 0.25), s = RT.stat;
    s.q = lerp(s.q, RT.queue.length, k); s.kq = lerp(s.kq, RT.kq.length, k);
    s.ov = lerp(s.ov, RT.ovens.length ? RT.ovens.filter(o => o.order).length / RT.ovens.length : 0, k);
    s.seat = lerp(s.seat, RT.seats.length ? RT.seats.filter(x => x.occ).length / RT.seats.length : 1, k);
  }

  // =====================================================================================
  // Screens: title (with a live diorama behind it), game
  // =====================================================================================
  function clearChars() { if (RT) for (const c of [...RT.chars]) removeChar(c); }
  function goTitle() {
    closeSheet(); if (buildT) cancelBuild(); closeModal(); clearChars();
    demo = true; newGameState('normal');
    S.day = 4; S.stats.bestRep = 4.2;
    const L = loc(); L.lvl = 1; L.rep = 4.3;
    L.items = [{ t: 'oven', x: 2, z: 0 }, { t: 'oven', x: 3, z: 0 }, { t: 'oven', x: 5, z: 0 }, { t: 'table2', x: 1, z: 5 }, { t: 'table4', x: 5, z: 5 }, { t: 'table2', x: 1, z: 7 },
      { t: 'plant', x: 8, z: 7 }, { t: 'lamp', x: 8, z: 4 }, { t: 'fountain', x: 3, z: 6 }, { t: 'arcade', x: 7, z: 7 }, { t: 'lamp', x: 0, z: 4 }];
    L.staff.push(newStaff('cook', 3), newStaff('driver', 2), newStaff('cash', 1));
    ['margarita', 'pepperoni', 'hawaiana', 'vegetal', 'cuatro'].forEach(id => { L.menu[id].on = true; });
    for (const id of ING_IDS) addStock(id, 9999);
    S.phase = 'open'; S.clock = tune.day_seconds * (12.6 - 11) / 12;
    RT = freshRT(); buildRoom(); syncStaff(); spawnPassers();
    quiet = true; for (let i = 0; i < 26 * 60; i++) simStep(1 / 60); quiet = false;
    speed = 1; show('title'); renderTitle(); fitView(true);
  }
  function renderTitle() {
    root.querySelectorAll('.chip').forEach(b => b.classList.toggle('on', b.dataset.mode === SAVE.mode));
    $('.modeHint').textContent = SAVE.mode === 'peques'
      ? 'Peques · Más monedas al empezar. Los ingredientes no caducan.'
      : 'Normal · Vigila los gastos y usa los ingredientes antes de que caduquen.';
    root.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===SAVE.mode)));
    const g = SAVE.game, cont = $('[data-a="continue"]');
    cont.style.display = g ? '' : 'none';
    if (g) cont.innerHTML = `\uE675 Continuar <small>Día ${Math.floor(num(g.day, 1))} · ${g.mode === 'peques' ? '\uE691' : '\uE674'} · \uE621${fmt(num(g.money, 0))}</small>`;
    $('[data-a="new"]').classList.toggle('ghost', !!g); $('[data-a="new"]').classList.toggle('go', !g);
    E.best.textContent = SAVE.best.days ? `Récord: ${SAVE.best.days} días · mejor día +${fmt(SAVE.best.profit)} \uE621 · ${SAVE.best.locales} pizzería${SAVE.best.locales > 1 ? 's' : ''}` : '';
  }
  function startGame(g) {
    clearChars(); closeModal(); closeSheet();
    demo = false; S = g; S.phase = 'prep'; S.clock = 0; S.cday = emptyCompanyDay(); S.over = false;
    for (const L of S.locales) { L.today = emptyToday(); L.ab = null; }
    rng = makeRng(SEED * 31 + S.day * 977); arrAcc = 0; phoneAcc = 0;
    RT = freshRT(); buildRoom(); syncStaff(); spawnPassers();
    speed = 1; lastSpeed = 1; paused = false; show('game'); fitView(true); renderAll(); saveGame();
    if (S.tut < 0) pushFeed(`\uE6A0 Día ${S.day}. Prepara tu pizzería y pulsa <b>Abrir</b>.`, '');
    sfx.bell();
  }

  // =====================================================================================
  // Loop, resize, visibility
  // =====================================================================================
  let raf = 0, last = 0, time = 0, acc = 0, hudT = 0, sheetT = 0, missT = 0, quiet = false;
  const STEP = 1 / 60;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, Math.max(0, (now - (last || now)) / 1000)); last = now; time += dt;
    if (S && RT) {
      const running = demo || (screen === 'game' && !paused && !S.over && S.phase !== 'summary');
      const sp = demo ? 1 : speed;
      if (running && sp > 0) {
        acc += dt * sp; let n = 0; quiet = demo;
        while (acc >= STEP && n < 16) { simStep(STEP); acc -= STEP; n++; }
        quiet = false; if (n >= 16) acc = 0; statUpdate(dt * sp);
      }
      if (demo) { cam.az = Math.PI / 4 + Math.sin(time * 0.07) * 0.32; applyCam(); }
      visuals(dt, time);
      tutTick(dt);
      hudT -= dt; if (hudT <= 0) { hudT = 0.25; renderHUD(); if (screen === 'game') root.style.setProperty('--hudb', E.hud.offsetHeight + 'px'); ambUpdate(demo ? 0 : RT.chars.filter(c => c.kind === 'cust' && c.x < W).length); }
      missT -= dt; if (missT <= 0) { missT = 1; if (!demo && screen === 'game') { checkMissions(); renderBadges(); } }
      sheetT -= dt; if (sheetT <= 0) { sheetT = 2; if (sheet && performance.now() - sheetTouch > 2500) renderSheet(); }
    }
    renderer.render(scene, camera);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  let lastPortrait = null;
  function resize() {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setSize(r.width, r.height); cam.vw = r.width; cam.vh = r.height;
    const portrait = r.width < r.height; fitView(portrait !== lastPortrait); lastPortrait = portrait;
  }
  const ro = new ResizeObserver(resize); ro.observe(root);
  on(document, 'visibilitychange', () => {
    if (document.hidden) { if (S && !demo && S.phase === 'prep') saveGame(); stop(); ambStop(); if (AC && AC.state === 'running') AC.suspend(); }
    else { start(); if (AC) AC.resume(); if (!SAVE.muted && AC) ambStart(); }
  });

  if (params.get('debug')) {
    window.__pt = {
      get S() { return S; }, get RT() { return RT; }, CONFIG, MISSIONS, PIZZAS,
      setSpeed, openShop, endDay, nextDay, addMoney: v => { addMoney(v, 'bonus'); renderAll(); }, checkMissions,
      setPrice(id, p) { loc().menu[id].price = p; renderAll(); }, setOn(id, on) { loc().menu[id].on = on; renderAll(); },
      setStock(id, n) { S.stock[id] = n > 0 ? [[n, S.day + 5]] : []; renderAll(); },
      cellToScreen(x, z) { const p = toScreen(x + 0.5, 0, z + 0.5), r = canvas.getBoundingClientRect(); return { x: p.x + r.left, y: p.y + r.top }; },
      openLocale(h) { S.money += HOOD[h].cost; S.stats.bestRep = Math.max(S.stats.bestRep, HOOD[h].rep); openLocale(h); }, setLocale,
      arrivalRate: () => arrivalRate(loc(), hourOf(S.clock)),
      /** Plays n whole days synchronously (summary closed, next day started). */
      runDays(n = 1, keepLast = false) {
        const out = [];
        for (let i = 0; i < n && !S.over; i++) {
          if (S.phase === 'prep') openShop();
          let k = 0; quiet = true; while (S.phase !== 'summary' && k++ < 60 * 400) simStep(1 / 60); quiet = false;
          const h = S.history[S.history.length - 1]; out.push({ ...h, money: S.money, rep: +loc().rep.toFixed(2), lost: loc().today.lost, lostPrice: loc().today.lostPrice, lostWait: loc().today.lostWait, lostStock: loc().today.lostStock });
          if (!S.over && !(keepLast && i === n - 1)) { closeModal(); nextDay(); }
        }
        return out;
      },
      shot(q = 0.85) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
    };
  }

  root.querySelectorAll('.mute').forEach(b => { b.textContent = SAVE.muted ? '\uE69A' : '\uE699'; });
  { const r = root.getBoundingClientRect(); renderer.setSize(Math.max(1, r.width), Math.max(1, r.height)); cam.vw = Math.max(1, r.width); cam.vh = Math.max(1, r.height); }
  goTitle(); lastPortrait = cam.vw < cam.vh;
  start();
  if (params.get('scene') === 'game') startGame(SAVE.game && sanitize(SAVE.game) || newGameState(SAVE.mode));

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    if (S && !demo && S.phase === 'prep') saveGame(); else persist();
    ambStop();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    clearChars();
    scene.traverse(o => {
      if (o.isSprite) return;
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => m.dispose());
    });
    roomDisp.forEach(g => g.dispose());
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__pt) delete window.__pt;
    S = null; RT = null;
    root.innerHTML = '';
  };
}
