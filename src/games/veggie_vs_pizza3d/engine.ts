// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Veggie vs Pizza 3D: the arena survival game in Three.js. Pumo runs around a fenced pizza plaza and
// throws spinning slices by himself at the nearest grumpy veggie. Veggies drop gems; each level-up
// offers 3 ingredient power-ups; two specific power-ups at max level fuse into an evolved one.
// Survive CONFIG.duration seconds, then beat the Gran Coliflor. Rules and balance are the 2D game's.
// The simulation runs on the ground plane in the 2D game's units: sim (x, y) = world (X, Z), Y is up.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CONFIG } from './config';

const AS = '/games/pumocman/';
const ICON = (id: string) => `${AS}pumocman/ingredients/${id}.webp`;
const TAU = Math.PI * 2;
const SAVE_KEY = 'pumo.veggie_vs_pizza.save';

/** Power-ups: one per ingredient. txt[0] is the first level, txt[1] every later level. */
const UPS = [
  { id: 'pepperoni', name: 'Pepperoni', max: 5, txt: ['+1 porción en cada lanzamiento', '+1 porción más'] },
  { id: 'aceituna_negra', name: 'Aceituna', max: 5, txt: ['Una aceituna gira a tu alrededor', '+1 aceituna que gira'] },
  { id: 'chile', name: 'Chile', max: 5, txt: ['Dejas un rastro de fuego', 'Fuego más fuerte'] },
  { id: 'queso', name: 'Queso', max: 5, txt: ['Queso que frena a las verduras cerca', 'Más queso, más lento'] },
  { id: 'roquefort', name: 'Roquefort', max: 5, txt: ['Una onda apestosa empuja a todos', 'Onda más fuerte y seguida'] },
  { id: 'cebolla', name: 'Cebolla', max: 5, txt: ['Lanzas más rápido', 'Lanzas aún más rápido'] },
  { id: 'tomate', name: 'Tomate', max: 5, txt: ['Porciones más fuertes', 'Porciones aún más fuertes'] },
  { id: 'champinon', name: 'Champiñón', max: 4, txt: ['Porciones más grandes', 'Porciones gigantes'] },
  { id: 'atun', name: 'Atún', max: 4, txt: ['Tus porciones atraviesan verduras', 'Atraviesan una verdura más'] },
  { id: 'bacon', name: 'Bacon', max: 4, txt: ['Pumo corre más rápido', 'Pumo corre aún más'] },
  { id: 'pina', name: 'Piña', max: 4, txt: ['Atraes las gemas desde lejos', 'Imán de gemas más grande'] },
  { id: 'huevo', name: 'Huevo', max: 3, txt: ['+1 corazón máximo', '+1 corazón máximo'] },
  { id: 'albahaca', name: 'Albahaca', max: 99, txt: ['Cura 2 corazones', 'Cura 2 corazones'] },
];
const UP = Object.fromEntries(UPS.map(u => [u.id, u]));
const PIZZA_CARD = { id: 'pizza', name: 'Pizza entera', max: 99, txt: ['Cura 1 corazón y +300 puntos', 'Cura 1 corazón y +300 puntos'] };

/** Fusions: when power-ups a and b are both at max level they merge into an evolved power. */
const FUS = [
  { id: 'suprema', a: 'pepperoni', b: 'tomate', name: 'Pizza Suprema', txt: 'Lanzas pizzas enteras que lo atraviesan todo' },
  { id: 'tormenta', a: 'aceituna_negra', b: 'roquefort', name: 'Tormenta de Aceitunas', txt: 'Un segundo anillo de aceitunas, más fuertes' },
  { id: 'cometa', a: 'chile', b: 'bacon', name: 'Cometa Picante', txt: 'Tu impulso quema todo a su paso y se recarga antes' },
  { id: 'fondue', a: 'queso', b: 'pina', name: 'Fondue Dorada', txt: 'El queso crece, quema a las verduras y atrae gemas' },
];

/** Veggie kinds: 0 brócoli, 1 zanahoria, 2 berenjena, 3 mini coliflor, 4 Gran Coliflor (boss). */
const VT = [
  { hp: 'broccoli_hp', spd: 'broccoli_speed', r: 22, h: 62, xp: 1, pts: 10, color: '#4caf32' },
  { hp: 'carrot_hp', spd: 'carrot_speed', r: 18, h: 60, xp: 1, pts: 8, color: '#ff8a1c' },
  { hp: 'eggplant_hp', spd: 'eggplant_speed', r: 28, h: 74, xp: 3, pts: 25, color: '#8a4dff' },
  { hp: 'elite_hp', spd: null, r: 36, h: 92, xp: 12, pts: 100, color: '#f3ead2' },
  { hp: 'boss_hp', spd: null, r: 92, h: 236, xp: 0, pts: 2000, color: '#f3ead2' },
];

/** The three arenas: same rules, different place. */
const ARENAS = {
  plaza: { name: 'Plaza', icon: '\uE643', sky: '#bfe6ff', tiles: ['#fff3dd', '#ffe9c6', '#f1d09a'], dot: 'rgba(227,23,62,.07)', out: '#86c96a',
    hemi: ['#fff6e6', '#a08a6a', 1.75], sun: ['#fff2d8', 1.75], post: '#e3173e', rail: '#e3173e', awn: ['#e3173e', '#fff8ec'], tree: ['#3f9a3a', '#57b548'], center: 'fountain', night: false },
  mercado: { name: 'Mercado', icon: '\uE60D', sky: '#ffe0b0', tiles: ['#f0b684', '#e7a56f', '#c98350'], dot: 'rgba(255,248,236,.14)', out: '#e2c690',
    hemi: ['#fff0d2', '#a8744a', 1.7], sun: ['#ffe9c0', 1.85], post: '#2f8f4a', rail: '#ffcf2e', awn: ['#2f8f4a', '#fff8ec'], tree: ['#5a9a34', '#7ab648'], center: 'crates', night: false },
  noche: { name: 'Noche', icon: '\uE69C', sky: '#140a3a', tiles: ['#34468c', '#2e3e80', '#1d2858'], dot: 'rgba(255,207,46,.08)', out: '#18204a',
    hemi: ['#c4c8ff', '#2a1a6a', 1.55], sun: ['#aab8ff', 1.1], post: '#8a4dff', rail: '#ffcf2e', awn: ['#8a4dff', '#ffcf2e'], tree: ['#2a5a66', '#35707a'], center: 'fountain', night: true },
};
const ARENA_IDS = ['plaza', 'mercado', 'noche'];

const MARKUP = `
<div class="vp3-stage"></div>
<div class="vp3-joy" hidden><i></i></div>
<div class="vp3-hud" hidden>
  <div class="vp3-top">
    <div class="vp3-hearts" aria-label="Corazones"></div>
    <div class="vp3-time"><small>¡Aguanta!</small><b>5:00</b></div>
    <div class="vp3-right"><span class="vp3-score">0</span><button class="vp3-mini" data-a="pause" aria-label="Pausa">❚❚</button></div>
  </div>
  <div class="vp3-xp"><i></i><b>Nv 1</b></div>
  <div class="vp3-boss" hidden><span>Gran Coliflor</span><i></i></div>
  <div class="vp3-build" aria-label="Aliados activos en verde y sus niveles"></div>
  <img class="vp3-mark" src="${AS}home/emblem.webp" alt="PUMO">
  <button class="vp3-dash" data-dash aria-label="Impulso"><i></i><b>\uE688</b><small>Impulso</small></button>
  <div class="vp3-arrow" hidden></div>
</div>
<div class="vp3-floats"></div>
<div class="vp3-banner"></div>
<div class="vp3-vig"></div>

<section class="vp3-scr vp3-title on">
  <button class="vp3-corner vp3-left" data-a="games" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="vp3-corner vp3-rightc" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="vp3-wrap">
    <div class="vp3-brand"><img src="${AS}home/emblem.webp" alt=""><img src="${AS}home/wordmark.webp" alt="PUMO"></div>
    <h1 class="vp3-logo">Veggie <i>vs</i> <b>Pizza</b> <em>3D</em></h1>
    <p class="vp3-tag">¡Queso se une a PUMO! Tú muévete y tus aliados lanzarán pizza contigo.</p>
    <div class="vp3-modes" role="group" aria-label="Modo">
      <button class="vp3-chip" data-a="mode" data-m="peques">\uE63B Peques</button>
      <button class="vp3-chip" data-a="mode" data-m="normal">\uE68F Normal</button>
    </div>
    <div class="vp3-modes vp3-arenas" role="group" aria-label="Lugar">
      ${ARENA_IDS.map(k => `<button class="vp3-chip" data-a="arena" data-k="${k}">${ARENAS[k].icon} ${ARENAS[k].name}</button>`).join('')}
    </div>
    <div class="vp3-stack">
      <button class="vp3-btn vp3-go" data-a="play">\uE675 Jugar</button>
      <button class="vp3-btn vp3-ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="vp3-best"></p>
  </div>
</section>

<section class="vp3-scr vp3-help vp3-dim">
  <div class="vp3-wrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="vp3-steps">
      <li><span class="vp3-pic"><img src="${AS}home/purple_hero.webp" alt=""><em>\uE648</em></span><p><b>Muévete.</b> Arrastra el dedo o usa las flechas / WASD.</p></li>
      <li><span class="vp3-pic"><img src="${AS}pumocman/porcion.webp" alt=""><span class="vp3-gem"></span></span><p><b>Pumo lanza pizza solo.</b> Recoge las gemas que sueltan las verduras.</p></li>
      <li><span class="vp3-pic vp3-three"><img src="${ICON('pepperoni')}" alt=""><img src="${ICON('chile')}" alt=""><img src="${ICON('aceituna_negra')}" alt=""></span><p><b>¡Suma aliados!</b> Elige ingredientes al subir de nivel. Tres te acompañan a la vez. Si tienes más, se turnan.</p></li>
      <li><span class="vp3-pic"><em class="vp3-big">\uE688</em></span><p><b>Impulso.</b> Toca el botón o pulsa Espacio para escapar de un salto.</p></li>
      <li><span class="vp3-pic"><img src="${AS}home/cauliflower.webp" alt=""></span><p><b>Aguanta <span class="vp3-dur">5 minutos</span></b> y vence a la <b>Gran Coliflor</b>.</p></li>
    </ol>
    <button class="vp3-btn vp3-go" data-a="back">¡Entendido!</button>
  </div>
</section>

<section class="vp3-scr vp3-pause vp3-dim">
  <div class="vp3-box">
    <h2>Pausa</h2>
    <div class="vp3-stack">
      <button class="vp3-btn vp3-go" data-a="resume">\uE675 Seguir</button>
      <button class="vp3-btn vp3-ghost" data-a="mute" aria-label="Sonido">\uE699</button>
      <button class="vp3-btn vp3-ghost" data-a="menu">Menú</button>
    </div>
  </div>
</section>

<section class="vp3-scr vp3-level vp3-dim">
  <div class="vp3-lvwrap">
    <h2 class="vp3-lvt">¡Nivel 2!</h2>
    <p class="vp3-lvs">Elige un aliado o mejora su poder</p>
    <div class="vp3-cards"></div>
  </div>
</section>

<section class="vp3-scr vp3-over vp3-dim">
  <div class="vp3-box">
    <img class="vp3-overimg" src="${AS}home/purple_hero.webp" alt="">
    <h2 class="vp3-overt">¡Te atraparon!</h2>
    <p class="vp3-rec" hidden>\uE697 ¡Nuevo récord!</p>
    <div class="vp3-stats"></div>
    <div class="vp3-sum"></div>
    <div class="vp3-stack">
      <button class="vp3-btn vp3-go" data-a="again">\uE678 Otra vez</button>
      <button class="vp3-btn vp3-red" data-a="cont" hidden>∞ Seguir jugando</button>
      <button class="vp3-btn vp3-ghost" data-a="menu">Menú</button>
    </div>
  </div>
</section>
`;

/**
 * Mounts Veggie vs Pizza 3D into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, sound and every listener, frees the WebGL context
 * and empties root.
 */
export function mount(root: HTMLElement, nav: { go(path: string): void }, _opts?: Record<string, unknown>) {
  root.innerHTML = MARKUP;
  let dead = false, raf = 0;
  const offs = [], timers = new Set();
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o?) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  /** setTimeout that the cleanup clears. */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  const $ = s => root.querySelector(s);
  const T = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const params = new URLSearchParams(location.search);
  const DEBUG = !!params.get('debug');
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---- Randomness: gameplay through rng(), effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const baseSeed = +(params.get('seed') ?? CONFIG.seed) || 1;
  let rng = makeRng(baseSeed);
  const fx = makeRng(4242);

  // ---- Save (same key and shape as the 2D game, plus the arena) ----
  function loadSave() {
    let s = null; try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* bad save */ }
    if (!s || s.v !== 1) s = { v: 1 };
    s.muted = !!s.muted; s.mode = s.mode === 'peques' ? 'peques' : 'normal'; s.wins = s.wins | 0; s.plays = s.plays | 0;
    s.arena = ARENAS[s.arena] ? s.arena : 'plaza';
    s.best = s.best || {};
    for (const m of ['normal', 'peques']) s.best[m] = Object.assign({ score: 0, time: 0, level: 0 }, s.best[m]);
    return s;
  }
  const SAVE = loadSave();
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* blocked: play on */ } }

  // ---- Sound (synthesized) ----
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(v * T.volume, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  let sndHit = 0, sndPop = 0, sndGem = 0, gemChain = 0, sndNow = 0;
  const sfx = {
    click: () => tone(700, 0.07, 'square', 0.1),
    toss: () => tone(820 + fx() * 120, 0.06, 'triangle', 0.06, 520),
    hit: () => { if (sndNow - sndHit < 0.045) return; sndHit = sndNow; tone(240 + fx() * 60, 0.05, 'square', 0.05, 120); },
    pop: () => { if (sndNow - sndPop < 0.035) return; sndPop = sndNow; tone(420 + fx() * 260, 0.09, 'sine', 0.2, 1300); },
    gem: () => {
      if (sndNow - sndGem < 0.04) return; gemChain = sndNow - sndGem < 0.35 ? Math.min(gemChain + 1, 14) : 0; sndGem = sndNow;
      tone(880 * Math.pow(2, gemChain / 12), 0.06, 'square', 0.07);
    },
    level: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.14, 'triangle', 0.25, 0, i * 0.06)),
    pick: () => { tone(660, 0.1, 'square', 0.12); tone(990, 0.18, 'triangle', 0.2, 1500, 0.06); },
    hurt: () => { tone(320, 0.3, 'sawtooth', 0.22, 70); tone(160, 0.2, 'square', 0.12, 60, 0.05); },
    heal: () => [784, 988, 1175].forEach((f, i) => tone(f, 0.12, 'sine', 0.22, 0, i * 0.07)),
    pulse: () => tone(260, 0.35, 'sine', 0.25, 60),
    boss: () => { tone(110, 0.9, 'sawtooth', 0.25, 45); tone(82, 1.1, 'square', 0.12, 40, 0.15); },
    charge: () => tone(180, 0.4, 'sawtooth', 0.15, 520),
    dash: () => { tone(300, 0.16, 'triangle', 0.16, 1100); tone(900, 0.1, 'sine', 0.08, 300, 0.05); },
    nodash: () => tone(160, 0.06, 'square', 0.05),
    fuse: () => [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.2, 'triangle', 0.28, 0, i * 0.07)),
    win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.6 : 0.15, 'triangle', 0.3, 0, i * 0.13)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.25, 0, i * 0.16)),
    banner: () => { tone(500, 0.12, 'square', 0.12); tone(750, 0.2, 'square', 0.12, 0, 0.1); },
  };
  function setMuted(m) { SAVE.muted = m; persist(); root.querySelectorAll('[data-a="mute"]').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; }); }

  // ---- DOM ----
  const stage = $('.vp3-stage'), hud = $('.vp3-hud'), elHearts = $('.vp3-hearts'), elTime = $('.vp3-time b'), elTimeS = $('.vp3-time small'),
    elScore = $('.vp3-score'), elXp = $('.vp3-xp i'), elLv = $('.vp3-xp b'), elBoss = $('.vp3-boss'), elBossBar = $('.vp3-boss i'),
    elBossName = $('.vp3-boss span'), elBanner = $('.vp3-banner'), elBuild = $('.vp3-build'), elDash = $('.vp3-dash'), elDashFill = $('.vp3-dash i'),
    elArrow = $('.vp3-arrow'), elJoy = $('.vp3-joy'), elKnob = $('.vp3-joy i'), elVig = $('.vp3-vig'), elFloats = $('.vp3-floats');
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  let state = 'title', dirty = true;
  function restJoystick(){
    elJoy.hidden = state !== 'play' || !root.hasAttribute('data-touch');
    elJoy.style.left = ''; elJoy.style.top = '';
    elKnob.style.transform = '';
  }
  function show(name) {
    state = name; dirty = true;
    root.querySelectorAll('.vp3-scr').forEach(s => s.classList.toggle('on', s.classList.contains('vp3-' + name)));
    hud.hidden = !(name === 'play' || name === 'pause' || name === 'level');
    restJoystick();
    if (name !== 'play') { elVig.style.opacity = '0'; }
  }
  let bannerT = 0;
  function banner(text, ms = 2200, big = false) {
    elBanner.textContent = text; elBanner.classList.remove('on', 'big'); void elBanner.offsetWidth;
    elBanner.classList.add('on'); if (big) elBanner.classList.add('big');
    clearTimeout(bannerT); timers.delete(bannerT); bannerT = later(() => elBanner.classList.remove('on', 'big'), ms);
  }
  const fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // =====================================================================================
  // Three.js: renderer, scene, shared resources
  // =====================================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const canvas = renderer.domElement;
  canvas.className = 'vp3-cv'; canvas.setAttribute('aria-label', 'Plaza de la pizza');
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#bfe6ff');
  const camera = new THREE.PerspectiveCamera(40, 1, 20, 9000);
  camera.rotation.order = 'YXZ';

  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = track(pmrem.fromScene(roomEnv, 0.04));
  roomEnv.dispose(); pmrem.dispose();

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const loader = new THREE.TextureLoader();
  /** Brand image as a texture. */
  function imgTex(url) { const t = track(loader.load(url, () => { dirty = true; })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const texEmblem = imgTex(AS + 'home/emblem.webp'), texWord = imgTex(AS + 'home/wordmark.webp');

  const hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1.7); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 1.8); sun.position.set(-0.5, 1, 0.55); scene.add(sun);

  // ---- Geometry kit: low-poly parts with vertex colours, merged into single meshes ----
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color();
  /** Paints a geometry one colour and places it (position, rotation, scale). Returns a non-indexed part. */
  function pc(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    let n = g;
    if (g.index) { n = g.toNonIndexed(); g.dispose(); }
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); n.applyMatrix4(_m);
    const c = new THREE.Color(color), k = n.attributes.position.count, a = new Float32Array(k * 3);
    for (let i = 0; i < k; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    n.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return n;
  }
  /** Merges a veggie and leans it back a little, so its face looks up at the tilted camera. */
  function veggie(parts) { const g = merge(parts); g.rotateX(-0.3); return g; }
  /** Merges parts into one geometry and frees the parts. */
  function merge(parts) { const g = mergeGeometries(parts, false); parts.forEach(p => p.dispose()); return g; }
  /** A copy of a merged prefab, moved to (x, z) with a yaw and a scale. */
  function place(g, x, z, yaw = 0, s = 1, y = 0) { const n = g.clone(); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, yaw, 0)), _s.set(s, s, s)); n.applyMatrix4(_m); return n; }
  const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
  const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);

  /** A grumpy face on the +Z side: two eyes, angry brows and a frown. s is the eye size. */
  function face(parts, y, z, s) {
    for (const sx of [-1, 1]) {
      parts.push(pc(sph(s, 8, 6), '#ffffff', sx * s * 1.15, y, z, 0, 0, 0, 1, 1.12, 0.6));
      parts.push(pc(sph(s * 0.5, 6, 5), '#1f1d3a', sx * s * 1.0, y - s * 0.12, z + s * 0.48, 0, 0, 0, 1, 1, 0.6));
      parts.push(pc(box(s * 1.9, s * 0.46, s * 0.6), '#1f1d3a', sx * s * 1.15, y + s * 1.02, z + s * 0.34, 0, 0, sx * 0.48));
    }
    parts.push(pc(box(s * 1.7, s * 0.36, s * 0.5), '#5a0f2a', 0, y - s * 1.65, z + s * 0.12));
  }
  /** Two little feet. */
  function feetParts(parts, color, dx, r) { for (const sx of [-1, 1]) parts.push(pc(sph(r, 6, 5), color, sx * dx, r * 0.55, r * 0.5, 0, 0, 0, 1, 0.6, 1.3)); }

  function broccoliGeo() {
    const p = [pc(cyl(14, 16, 36, 7), '#a5d974', 0, 20, 0)];
    for (const [x, y, z, r, c] of [[0, 56, -4, 17, '#4caf32'], [-16, 48, -2, 14, '#3f9a2c'], [16, 48, -2, 14, '#44a52f'], [0, 48, -16, 14, '#3a8f28'], [-8, 62, -9, 12, '#55b83a'], [9, 60, -1, 12, '#4caf32']]) p.push(pc(ico(r), c, x, y, z, x * 0.1, y, z * 0.1));
    face(p, 25, 14.5, 5.6); feetParts(p, '#2c6e1e', 8, 6.5);
    return veggie(p);
  }
  function carrotGeo() {
    const p = [pc(cyl(16, 6, 44, 8), '#ff8a1c', 0, 28, 0), pc(sph(16, 8, 5), '#ff9a36', 0, 50, 0, 0, 0, 0, 1, 0.32, 1)];
    for (const [x, z, rx, rz] of [[0, -2, 0, 0], [-6, -1, 0.1, 0.5], [6, -3, -0.1, -0.5]]) p.push(pc(cone(5.5, 20, 5), '#3fa33a', x, 62, z, rx, 0, rz));
    face(p, 38, 13.2, 4.9); feetParts(p, '#c85f00', 6, 5.5);
    return veggie(p);
  }
  function eggplantGeo() {
    const p = [pc(sph(24, 10, 8), '#6a2fc0', 0, 34, 0, 0, 0, 0, 1, 1.35, 1), pc(cone(17, 13, 6), '#3fa33a', 0, 63, 0), pc(cyl(3, 4, 11, 5), '#2f7a2a', 2, 72, 0, 0, 0, -0.3)];
    face(p, 38, 21.5, 6.8); feetParts(p, '#40168a', 10, 7);
    return veggie(p);
  }
  function cauliGeo() {
    const p = [pc(sph(29, 10, 7), '#efe4c6', 0, 46, 0)];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; p.push(pc(cone(15, 46, 4), i % 2 ? '#5bb040' : '#6fc24e', Math.sin(a) * 27, 24, Math.cos(a) * 27, Math.cos(a) * 0.5, a, -Math.sin(a) * 0.5)); }
    for (const [x, y, z, r, c] of [[0, 68, -2, 20, '#fbf5e2'], [-21, 58, 2, 17, '#f3ead2'], [21, 58, 2, 17, '#f7f0da'], [0, 56, -22, 18, '#eadfc0'], [-12, 76, -8, 14, '#fffaf0'], [13, 75, 4, 14, '#f3ead2'], [0, 64, 16, 13, '#fbf5e2']]) p.push(pc(ico(r), c, x, y, z, x, y * 0.3, z));
    face(p, 42, 27.5, 7.8); feetParts(p, '#3f8a2c', 13, 9);
    return veggie(p);
  }
  /** A pizza slice lying flat, tip towards +X, about 18 units long (scaled per slice). */
  function sliceGeo() {
    const th = 0.85, p = [];
    const wedge = new THREE.CylinderGeometry(17, 17, 4, 5, 1, false, Math.PI / 2 - th / 2, th);
    p.push(pc(wedge, '#ffcf2e', -9, 0, 0));
    p.push(pc(new THREE.TorusGeometry(17, 2.6, 5, 5, th), '#c98a3c', -9, 0.5, 0, Math.PI / 2, 0, Math.PI / 2 - th / 2 - Math.PI / 2));
    p.push(pc(cyl(3, 3, 1.4, 6), '#e3173e', 2, 2.4, 2.6)); p.push(pc(cyl(2.4, 2.4, 1.4, 6), '#e3173e', -2, 2.4, -3));
    return merge(p);
  }
  /** A whole pizza of radius 1 (the Pizza Suprema projectile). */
  function pizzaGeo() {
    const p = [pc(cyl(1, 1, 0.12, 14), '#ffcf2e', 0, 0, 0), pc(new THREE.TorusGeometry(1, 0.11, 5, 14), '#c98a3c', 0, 0.02, 0, Math.PI / 2)];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = i % 2 ? 0.62 : 0.34; p.push(pc(cyl(0.15, 0.15, 0.06, 6), '#e3173e', Math.cos(a) * r, 0.08, Math.sin(a) * r)); }
    return merge(p);
  }
  /** A flame of height ~1 on a base of radius ~0.5. */
  function flameGeo() {
    return merge([pc(cone(0.5, 1.1, 5), '#ff5a1f', 0, 0.55, 0), pc(cone(0.34, 0.8, 5), '#ffb02e', 0.05, 0.45, 0.08), pc(cone(0.18, 0.5, 4), '#fff2a0', 0, 0.3, 0.12),
      pc(cone(0.22, 0.6, 4), '#ff7a1f', -0.34, 0.3, -0.1, 0, 0, 0.3), pc(cone(0.2, 0.55, 4), '#ff7a1f', 0.36, 0.28, 0.05, 0, 0, -0.3)]);
  }
  function oliveGeo() {
    return merge([pc(sph(13, 8, 6), '#2a2440', 0, 0, 0, 0, 0, 0, 1, 1.15, 1), pc(cyl(4.5, 4.5, 2, 6), '#e3173e', 0, 14.4, 0), pc(sph(3, 5, 4), '#6a6590', -5, 6, 8)]);
  }
  function crownGeo() {
    const p = [pc(new THREE.CylinderGeometry(1, 0.9, 0.45, 10, 1, true), '#ffcf2e', 0, 0.22, 0)];
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.push(pc(cone(0.26, 0.6, 4), '#ffcf2e', Math.sin(a) * 0.92, 0.7, Math.cos(a) * 0.92)); p.push(pc(sph(0.12, 5, 4), '#e3173e', Math.sin(a) * 0.92, 1.02, Math.cos(a) * 0.92)); }
    return merge(p);
  }

  // ---- Instanced pools ----
  const MAXE = 210, MAXP = 180, MAXG = 320, MAXPT = 420, MAXTX = 48, MAXF = 64, MAXH = 8, MAXRG = 10, MAXOL = 10, MAXD = MAXTX * 4;
  const matVeg = track(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  /** An InstancedMesh that is refilled every frame (count = how many are alive). */
  function inst(g, mat, n, colors = false, order = 0) {
    const im = new THREE.InstancedMesh(track(g), mat, n);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.renderOrder = order; im.matrixAutoUpdate = false;
    if (colors) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    scene.add(im); return im;
  }
  /** Writes instance i of im: position, yaw (and optional roll), scale. No allocations. */
  function put(im, i, x, y, z, yaw, sx, sy, sz, roll = 0) {
    const h = yaw * 0.5, s1 = Math.sin(h), c1 = Math.cos(h);
    if (roll) { const r = roll * 0.5, s2 = Math.sin(r), c2 = Math.cos(r); _q.set(s1 * s2, s1 * c2, c1 * s2, c1 * c2); } else _q.set(0, s1, 0, c1);
    _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); _m.toArray(im.instanceMatrix.array, i * 16);
  }
  /** Writes instance i as a camera-facing quad/blob. */
  function putBill(im, i, x, y, z, sx, sy) { _m.compose(_p.set(x, y, z), camera.quaternion, _s.set(sx, sy, sx)); _m.toArray(im.instanceMatrix.array, i * 16); }
  function done(im, n) { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }

  const imVeg = [inst(broccoliGeo(), matVeg, MAXE, true), inst(carrotGeo(), matVeg, MAXE, true), inst(eggplantGeo(), matVeg, MAXE, true), inst(cauliGeo(), matVeg, MAXE, true)];
  const texBlob = track(canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(30,8,50,.5)'); r.addColorStop(0.6, 'rgba(30,8,50,.28)'); r.addColorStop(1, 'rgba(30,8,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  const flatGeo = new THREE.PlaneGeometry(2, 2); flatGeo.rotateX(-Math.PI / 2);
  const imShadow = inst(flatGeo, track(new THREE.MeshBasicMaterial({ map: texBlob, transparent: true, depthWrite: false })), MAXE + 24, false, 2);
  const imSlice = inst(sliceGeo(), matVeg, MAXP);
  const imPizza = inst(pizzaGeo(), matVeg, 24);
  const imGem = inst(new THREE.OctahedronGeometry(9), track(new THREE.MeshPhongMaterial({ flatShading: true, shininess: 90, specular: '#ffffff', emissive: '#222222' })), MAXG, true);
  const imFire = inst(flameGeo(), track(new THREE.MeshBasicMaterial({ vertexColors: true })), MAXF);
  const imOlive = inst(oliveGeo(), matVeg, MAXOL);
  const imPart = inst(new THREE.OctahedronGeometry(1), track(new THREE.MeshBasicMaterial()), MAXPT, true);
  const imHeal = inst(sliceGeo(), matVeg, MAXH);
  const texGlow = track(canvasTex(96, 96, g => { const r = g.createRadialGradient(48, 48, 2, 48, 48, 48); r.addColorStop(0, 'rgba(255,244,190,.95)'); r.addColorStop(0.5, 'rgba(255,207,46,.45)'); r.addColorStop(1, 'rgba(255,207,46,0)'); g.fillStyle = r; g.fillRect(0, 0, 96, 96); }));
  const imGlow = inst(flatGeo, track(new THREE.MeshBasicMaterial({ map: texGlow, transparent: true, depthWrite: false })), MAXH + 2, false, 3);
  // Damage numbers: one quad per digit from a 10-cell atlas, facing the camera.
  const texDigits = track(canvasTex(640, 96, (g) => {
    g.font = 'bold 84px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (let i = 0; i < 10; i++) { g.lineWidth = 14; g.strokeStyle = '#1f1d3a'; g.strokeText(String(i), i * 64 + 32, 52); g.fillStyle = '#fff'; g.fillText(String(i), i * 64 + 32, 52); }
  }));
  const digitGeo = new THREE.PlaneGeometry(1, 1.5);
  const digitCell = new THREE.InstancedBufferAttribute(new Float32Array(MAXD), 1); digitCell.setUsage(THREE.DynamicDrawUsage);
  digitGeo.setAttribute('aCell', digitCell);
  const matDigit = track(new THREE.MeshBasicMaterial({ map: texDigits, transparent: true, depthTest: false, depthWrite: false }));
  matDigit.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCell;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv.x = ( uv.x + aCell ) * 0.1;\n#endif');
  };
  const imDigit = inst(digitGeo, matDigit, MAXD, true, 10);

  // Shockwave rings, the cheese aura, the boss crown
  const ringGeo = track(new THREE.RingGeometry(0.86, 1, 40)); ringGeo.rotateX(-Math.PI / 2);
  const rings = Array.from({ length: MAXRG }, () => {
    const m = new THREE.Mesh(ringGeo, track(new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })));
    m.visible = false; m.renderOrder = 4; scene.add(m); return m;
  });
  const texAura = track(canvasTex(256, 256, g => {
    const r = g.createRadialGradient(128, 128, 20, 128, 128, 126); r.addColorStop(0, 'rgba(255,214,70,.16)'); r.addColorStop(0.8, 'rgba(255,200,40,.34)'); r.addColorStop(0.97, 'rgba(255,170,20,.75)'); r.addColorStop(1, 'rgba(255,170,20,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,236,150,.55)'; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 40 + (i * 37) % 70; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 7 + (i % 3) * 4, 0, TAU); g.fill(); }
  }));
  const aura = new THREE.Mesh(flatGeo, track(new THREE.MeshBasicMaterial({ map: texAura, transparent: true, depthWrite: false })));
  aura.visible = false; aura.renderOrder = 1; scene.add(aura);
  const crown = new THREE.Mesh(track(crownGeo()), matVeg); crown.visible = false; scene.add(crown);

  // =====================================================================================
  // Pumo (the shared model from Pumo Pizzaiolo, plus little feet)
  // =====================================================================================
  const PSC = 38, PRAD = 0.78;
  const pumo = new THREE.Group(); scene.add(pumo);
  const pRig = new THREE.Group(); pRig.scale.setScalar(PSC); pRig.position.y = 0.98 * PSC; pumo.add(pRig);
  const pBody = new THREE.Group(); pRig.add(pBody);
  const std = (color, roughness = 0.6) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, envMap: envRT.texture, envMapIntensity: 0.4 }));
  const geo = g => track(g);
  const purple = track(new THREE.MeshPhysicalMaterial({ color: '#8a4dff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d6b8ff'), envMap: envRT.texture, envMapIntensity: 0.55, emissive: '#000000' }));
  pBody.add(new THREE.Mesh(geo(new THREE.SphereGeometry(PRAD, 32, 22)), purple));
  /** Point on Pumo's surface for a direction (x right, y up, z front). */
  const onBody = (x, y, z, k = 1) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(PRAD * k);
  const white = std('#ffffff', 0.15), ink = std('#1f1d3a', 0.2);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.copy(onBody(sx * 0.36, 0.3, 0.86, 0.9)); e.lookAt(e.position.clone().multiplyScalar(2));
    const ball = new THREE.Mesh(geo(new THREE.SphereGeometry(0.27, 18, 14)), white); ball.scale.z = 0.62;
    const pupil = new THREE.Group(); pupil.position.z = 0.15;
    const pp = new THREE.Mesh(geo(new THREE.SphereGeometry(0.13, 14, 10)), ink); pp.scale.z = 0.5;
    const hl = new THREE.Mesh(geo(new THREE.SphereGeometry(0.035, 8, 6)), track(new THREE.MeshBasicMaterial({ color: '#ffffff' }))); hl.position.set(0.04, 0.045, 0.055);
    pupil.add(pp, hl); e.add(ball, pupil);
    const brow = new THREE.Mesh(geo(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8)), ink); brow.rotation.z = Math.PI / 2; brow.position.set(0, 0.33, 0.06); e.add(brow);
    pBody.add(e); eyes.push({ e, brow, sx });
  }
  const mouth = new THREE.Group(); mouth.position.copy(onBody(0, -0.2, 1, 0.985)); mouth.lookAt(mouth.position.clone().multiplyScalar(2)); mouth.rotateX(-0.12);
  const mShape = new THREE.Shape(); mShape.moveTo(-0.24, 0); mShape.lineTo(0.24, 0); mShape.absellipse(0, 0, 0.24, 0.22, 0, Math.PI, true);
  const tongue = new THREE.Mesh(geo(new THREE.CircleGeometry(0.12, 16)), std('#ff6f8f', 0.5)); tongue.position.set(0, -0.15, 0.005); tongue.scale.y = 0.55;
  const teeth = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.3, 0.05)), white); teeth.position.set(0, -0.02, 0.006);
  mouth.add(new THREE.Mesh(geo(new THREE.ShapeGeometry(mShape, 16)), std('#5a0f2a', 0.5)), tongue, teeth); pBody.add(mouth);
  const cheekM = track(new THREE.MeshBasicMaterial({ color: '#ff7bb0', transparent: true, opacity: 0.45, depthWrite: false }));
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(geo(new THREE.CircleGeometry(0.11, 16)), cheekM); c.position.copy(onBody(sx * 0.62, -0.05, 0.72, 1.005)); c.lookAt(c.position.clone().multiplyScalar(2)); pBody.add(c); }
  const scarfM = std('#e3173e', 0.55);
  const scarf = new THREE.Mesh(geo(new THREE.TorusGeometry(0.6, 0.075, 10, 28)), scarfM); scarf.rotation.x = Math.PI / 2 + 0.12; scarf.position.y = -0.47; pBody.add(scarf);
  const knot = new THREE.Mesh(geo(new THREE.SphereGeometry(0.1, 12, 10)), scarfM); knot.position.set(0.28, -0.5, 0.55); pBody.add(knot);
  const hatMat = std('#ffffff', 0.85);
  const hat = new THREE.Group(); hat.position.y = PRAD * 0.78; hat.rotation.z = -0.12; pBody.add(hat);
  const hatBand = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 20)), hatMat); hatBand.position.y = 0.12; hat.add(hatBand);
  const puffG = geo(new THREE.SphereGeometry(0.27, 14, 10));
  [[0, 0.5, 0], [0.22, 0.42, 0.1], [-0.22, 0.42, 0.08], [0.06, 0.44, -0.22], [-0.1, 0.62, -0.05], [0.12, 0.6, 0.12]].forEach(([x, y, z]) => { const p = new THREE.Mesh(puffG, hatMat); p.position.set(x, y, z); hat.add(p); });
  const armG = geo(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12));
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * PRAD * 0.9, -0.1, 0.1);
    const a = new THREE.Mesh(armG, purple); a.position.set(sx * 0.16, -0.12, 0); a.rotation.z = sx * 0.9; piv.add(a);
    pBody.add(piv); arms.push({ piv, sx });
  }
  const footG = geo(new THREE.SphereGeometry(0.2, 12, 8)), footM = std('#5f1fc2', 0.4);
  const feet = [];
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(footG, footM); f.scale.set(1, 0.62, 1.45); f.position.set(sx * 0.34, -0.85, 0.08); pRig.add(f); feet.push({ f, sx }); }
  const PA = { yaw: 0, throwT: 0, blink: 2, lean: 0 };

  // =====================================================================================
  // Arena: floor, fence, stalls, the PUMO pizzería, the centrepiece (rebuilt per arena)
  // =====================================================================================
  let arenaG = null, arenaDisp = [], arenaId = '';
  function buildArena(id) {
    if (arenaG) { scene.remove(arenaG); arenaDisp.forEach(d => d.dispose()); arenaDisp = []; }
    const AR = ARENAS[id], A = T.arena, H = A / 2, g = new THREE.Group(), keep = o => { arenaDisp.push(o); return o; };
    arenaId = id; arenaG = g; scene.add(g); dirty = true;
    scene.background.set(AR.sky);
    hemi.color.set(AR.hemi[0]); hemi.groundColor.set(AR.hemi[1]); hemi.intensity = AR.hemi[2]; sun.color.set(AR.sun[0]); sun.intensity = AR.sun[1];
    const add = (geom, mat, order = 0) => { const m = new THREE.Mesh(keep(geom), keep(mat)); m.matrixAutoUpdate = false; m.renderOrder = order; g.add(m); return m; };

    // Floor tiles and the ground outside the fence
    const tex = keep(canvasTex(256, 256, c => {
      c.fillStyle = AR.tiles[2]; c.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
        c.fillStyle = AR.tiles[(x + y) % 2]; c.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
        c.fillStyle = AR.dot; c.beginPath(); c.arc(x * 128 + 64, y * 128 + 64, 20, 0, TAU); c.fill();
      }
    }));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(A / 240, A / 240);
    const fg = new THREE.PlaneGeometry(A, A); fg.rotateX(-Math.PI / 2); fg.translate(H, 0, H);
    add(fg, new THREE.MeshLambertMaterial({ map: tex }));
    const og = new THREE.PlaneGeometry(A * 6, A * 6); og.rotateX(-Math.PI / 2); og.translate(H, -3, H);
    add(og, new THREE.MeshLambertMaterial({ color: AR.out }));

    const lit = [], glow = [];
    // Fence: posts every 100 units and two rails per side
    for (const [x, z, w, d] of [[H, -11, A + 44, 7], [H, A + 11, A + 44, 7], [-11, H, 7, A + 44], [A + 11, H, 7, A + 44]]) { lit.push(pc(box(w, 8, d), '#fff8ec', x, 32, z)); lit.push(pc(box(w, 8, d), AR.rail, x, 15, z)); }
    const post = merge([pc(cyl(6, 7, 46, 6), AR.post, 0, 23, 0), pc(sph(8, 6, 5), '#fff8ec', 0, 49, 0)]);
    for (let k = 0; k <= A; k += 100) { lit.push(place(post, k, -11), place(post, k, A + 11)); if (k > 0 && k < A) lit.push(place(post, -11, k), place(post, A + 11, k)); }
    post.dispose();

    // Stalls (striped awning, counter, pizza boxes) on the north, east and west sides
    const sp = [pc(box(150, 42, 60), '#b9763f', 0, 21, 0), pc(box(158, 6, 68), '#e0a060', 0, 45, 0)];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) sp.push(pc(cyl(3, 3, 118, 5), '#fff8ec', sx * 72, 59, sz * 28));
    for (let i = 0; i < 6; i++) sp.push(pc(box(27, 6, 96), AR.awn[i % 2], -67.5 + i * 27, 122, 8, 0.24));
    sp.push(pc(box(30, 6, 30), '#fff8ec', -40, 51, 4, 0, 0.3), pc(box(30, 6, 30), '#fff8ec', -40, 57, 4, 0, -0.2), pc(cyl(16, 16, 5, 10), '#ffcf2e', 10, 51, 6), pc(sph(9, 6, 5), '#e3173e', 48, 56, 2), pc(sph(8, 6, 5), '#e3173e', 60, 55, 14));
    const stall = merge(sp);
    for (const x of [230, 520, A - 520, A - 230]) lit.push(place(stall, x, -110));
    for (const z of [260, 660, 1060, 1460]) { if (z < A - 100) lit.push(place(stall, -110, z, Math.PI / 2), place(stall, A + 110, z + 140, -Math.PI / 2)); }
    stall.dispose();

    // Trees and bushes outside (none tall on the south side: the camera looks from there)
    const tree = merge([pc(cyl(7, 9, 44, 5), '#8a5a2c', 0, 22, 0), pc(cone(36, 62, 6), AR.tree[0], 0, 72, 0), pc(cone(27, 52, 6), AR.tree[1], 0, 104, 0)]);
    const bush = merge([pc(ico(22), AR.tree[0], 0, 12, 0), pc(ico(16), AR.tree[1], 18, 10, 6), pc(ico(15), AR.tree[1], -17, 9, -4)]);
    const dr = makeRng(91);
    for (let i = 0; i < 46; i++) {
      const side = i % 3, t = dr() * (A + 500) - 250, off = 210 + dr() * 420, s = 0.9 + dr() * 0.7;
      if (side === 0) { if (Math.abs(t - H) < 380 && off < 520) continue; lit.push(place(tree, t, -off, dr() * TAU, s)); } else lit.push(place(tree, side === 1 ? -off : A + off, t, dr() * TAU, s));
    }
    for (let i = 0; i < 26; i++) lit.push(place(bush, dr() * (A + 400) - 200, A + 60 + dr() * 260, dr() * TAU, 0.8 + dr() * 0.8));
    tree.dispose(); bush.dispose();

    // The PUMO pizzería behind the north fence
    const fz = -190;
    lit.push(pc(box(540, 230, 130), '#fff1d6', H, 115, fz), pc(box(580, 26, 170), '#c8102e', H, 243, fz), pc(box(540, 34, 134), '#e3173e', H, 17, fz),
      pc(box(84, 124, 8), '#8a4a22', H, 62, fz + 66), pc(sph(5, 6, 5), '#ffcf2e', H + 28, 62, fz + 72), pc(box(60, 90, 60), '#b0452e', H + 200, 300, fz - 20), pc(box(72, 12, 72), '#8a2f1e', H + 200, 350, fz - 20));
    for (const sx of [-1, 1]) lit.push(pc(box(112, 84, 8), AR.night ? '#ffe9a0' : '#9fdcff', H + sx * 170, 110, fz + 66), pc(box(124, 10, 14), '#fff8ec', H + sx * 170, 64, fz + 70), pc(box(8, 84, 10), '#fff8ec', H + sx * 170, 110, fz + 68));
    for (let i = 0; i < 12; i++) lit.push(pc(box(45, 7, 78), i % 2 ? '#fff8ec' : '#e3173e', H - 247.5 + i * 45, 176, fz + 96, 0.32));
    lit.push(pc(box(336, 136, 10), '#e3173e', H, 330, fz + 14), pc(box(316, 116, 12), '#fff8ec', H, 330, fz + 18), pc(cyl(5, 5, 60, 5), '#8a4a22', H - 120, 268, fz + 12), pc(cyl(5, 5, 60, 5), '#8a4a22', H + 120, 268, fz + 12));
    if (AR.night) glow.push(pc(box(112, 84, 4), '#ffe9a0', H - 170, 110, fz + 70), pc(box(112, 84, 4), '#ffe9a0', H + 170, 110, fz + 70));

    // Little PUMO signs along the north fence, and lamps at the corners
    const board = merge([pc(box(70, 64, 5), '#fff8ec', 0, 84, 0), pc(cyl(3, 3, 54, 5), '#8a4a22', -24, 27, 0), pc(cyl(3, 3, 54, 5), '#8a4a22', 24, 27, 0)]);
    const signX = [150, 450, A - 450, A - 150];
    for (const x of signX) lit.push(place(board, x, -34));
    board.dispose();
    const lampPos = [[-50, -50], [A + 50, -50], [-50, A + 50], [A + 50, A + 50], [-50, H], [A + 50, H], [H - 330, -50], [H + 330, -50]];
    for (const [x, z] of lampPos) { lit.push(pc(cyl(3.5, 5, 150, 5), '#3a3560', x, 75, z), pc(cyl(13, 9, 8, 6), '#3a3560', x, 166, z)); (AR.night ? glow : lit).push(pc(sph(11, 7, 5), '#fff2b0', x, 156, z)); }

    // Centrepiece (solid: nobody walks through it)
    if (AR.center === 'fountain') {
      lit.push(pc(cyl(96, 102, 24, 16), '#d9cdbd', H, 12, H), pc(cyl(14, 18, 64, 8), '#e8dfd0', H, 44, H), pc(cyl(46, 16, 14, 12), '#d9cdbd', H, 80, H), pc(sph(11, 8, 6), '#ffcf2e', H, 104, H), pc(cyl(4, 4, 14, 5), '#e8dfd0', H, 92, H));
      (AR.night ? glow : lit).push(pc(cyl(86, 86, 3, 16), AR.night ? '#6fe0ff' : '#59c2ff', H, 24, H), pc(cyl(40, 40, 3, 12), AR.night ? '#9ff0ff' : '#7fd4ff', H, 87, H));
    } else {
      for (const [x, z, s, r] of [[-46, -40, 1, 0.2], [46, -44, 1, -0.1], [-44, 44, 1, -0.25], [44, 44, 1, 0.15], [0, 0, 1.25, 0.4]]) {
        lit.push(pc(box(70 * s, 52 * s, 70 * s), '#c58a4a', H + x, 26 * s, H + z, 0, r), pc(box(76 * s, 7, 76 * s), '#a06a34', H + x, 52 * s, H + z, 0, r));
      }
      for (const [x, y, z, c] of [[-50, 62, -36, '#e3173e'], [-36, 62, -48, '#e3173e'], [50, 62, -40, '#ffcf2e'], [-40, 62, 48, '#ff8a1c'], [48, 62, 40, '#e3173e'], [36, 62, 52, '#3fa33a']]) lit.push(pc(sph(11, 6, 5), c, H + x, y, H + z));
      lit.push(pc(cyl(4, 4, 130, 5), '#fff8ec', H, 130, H));
      for (let i = 0; i < 8; i++) lit.push(pc(new THREE.CylinderGeometry(0, 112, 34, 1, 1, false, i / 8 * TAU, TAU / 8), AR.awn[i % 2], H, 200, H));
    }
    const litM = keep(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    add(merge(lit), litM);
    if (glow.length) add(merge(glow), new THREE.MeshBasicMaterial({ vertexColors: true }));

    // PUMO emblem: decals on the floor, on the fence signs and on the pizzería sign (with the wordmark)
    const quad = (w, h, x, y, z, flat) => { const q = new THREE.PlaneGeometry(w, h); if (flat) q.rotateX(-Math.PI / 2); q.translate(x, y, z); return q; };
    const decals = [quad(280, 260, H, 0.6, H + 250, true)];
    for (const [x, z] of [[H * 0.45, H * 0.45], [H * 1.55, H * 0.45], [H * 0.45, H * 1.55], [H * 1.55, H * 1.55]]) decals.push(quad(230, 214, x, 0.6, z, true));
    add(mergeGeometries(decals), new THREE.MeshBasicMaterial({ map: texEmblem, transparent: true, opacity: AR.night ? 0.42 : 0.4, depthWrite: false }), 1);
    decals.forEach(d => d.dispose());
    const signs = signX.map(x => quad(58, 54, x, 84, -31));
    signs.push(quad(104, 97, H - 96, 330, fz + 25));
    add(mergeGeometries(signs), new THREE.MeshBasicMaterial({ map: texEmblem, transparent: true, alphaTest: 0.4 }));
    signs.forEach(d => d.dispose());
    add(quad(178, 63, H + 52, 330, fz + 25), new THREE.MeshBasicMaterial({ map: texWord, transparent: true, alphaTest: 0.4 }));

    // Night: warm pools of light under the lamps and a glow around the fountain
    if (AR.night) {
      const pools = lampPos.map(([x, z]) => quad(560, 560, clamp(x, 60, A - 60), 0.8, clamp(z, 60, A - 60), true));
      pools.push(quad(620, 620, H, 0.8, H, true));
      const gt = keep(canvasTex(128, 128, c => { const r = c.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,226,150,.5)'); r.addColorStop(1, 'rgba(255,226,150,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }));
      add(mergeGeometries(pools), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 1);
      pools.forEach(d => d.dispose());
    }
  }

  // =====================================================================================
  // Pools and run state
  // =====================================================================================
  const E = Array.from({ length: MAXE }, () => ({ on: false, type: 0, x: 0, y: 0, hp: 0, max: 0, spd: 0, r: 0, fl: 0, kx: 0, ky: 0, olT: 0, fT: 0, auT: 0, hitId: 0, wob: 0, slow: 0, st: 0, stT: 0, sumT: 0, dx: 0, dy: 0, born: 0, ang: 0 }));
  const PR = Array.from({ length: MAXP }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, dmg: 0, r: 0, pierce: 0, id: 0, rot: 0, kind: 0 }));
  const GM = Array.from({ length: MAXG }, () => ({ on: false, x: 0, y: 0, val: 1, mag: false, v: 0, t: 0 }));
  const PT = Array.from({ length: MAXPT }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 3, r: 1, g: 1, b: 1, kind: 0, rot: 0 }));
  const TX = Array.from({ length: MAXTX }, () => ({ life: 0, x: 0, y: 0, n: 0, gold: false }));
  const FP = Array.from({ length: MAXF }, () => ({ life: 0, max: 1, x: 0, y: 0, r: 36 }));
  const HP = Array.from({ length: MAXH }, () => ({ on: false, x: 0, y: 0, t: 0 }));
  const RG = Array.from({ length: MAXRG }, () => ({ life: 0, max: 1, x: 0, y: 0, r: 100 }));
  let ptI = 0, txI = 0, fpI = 0, rgI = 0, projSerial = 0;
  const CELL = 80; let GW = 1, head = new Int32Array(1); const nxt = new Int32Array(MAXE); const near = new Int32Array(MAXE);

  const P = { x: 0, y: 0, hp: 5, max: 5, inv: 0, walk: 0, mx: 0, my: 0, fx: 0, fy: 1, lv: {}, fus: {}, spin: 0, dashT: 0, dashCd: 0, dashX: 0, dashY: 1, dashFire: 0 };
  const ST = { count: 1, cd: 1, dmg: 10, size: 1, pierce: 0, olives: 0, oliveDmg: 0, fire: 0, fireLife: 0, fireR: 34, auraR: 0, auraSlow: 0, auraDps: 0, pulseCd: 0, pulseDmg: 0, pulseR: 0, speed: 230, magnet: 95, dashCd: 2 };
  const G = { t: 0, kills: 0, score: 0, level: 1, xp: 0, need: 5, spawnAcc: 0, throwT: 0, throwN: 0, fireT: 0, pulseT: 0, olA: 0, boss: null, bossN: 0, nextBoss: 0, endless: false, won: false, phase: 'fight', endT: 0, lvDelay: 0, pending: 0, shake: 0, hurtFx: 0, flash: 0, camX: 0, camY: 0, vx: 0, vy: 0, eliteT: 0, events: 0, warned: false, confT: 0, kids: false, arena: 2000, alive: 0, dashes: 0 };
  /** What the camera sees on the ground, refreshed on resize: spawn radii and the cull radius. */
  const VIEW = { W: 1, H: 1, dist: 800, rx: 600, rn: 600, rs: 500, cull: 900, sin: 0.8, cos: 0.6, hw: 320, far: 500, near: 300, txt: 1 };

  const needFor = L => Math.round(T.xp_base + T.xp_step * (L - 1) + T.xp_quad * (L - 1) * (L - 1));
  const lvOf = id => P.lv[id] | 0;

  /** Recomputes Pumo's stats from his power-up levels and fusions. */
  function recompute() {
    const lv = lvOf, F = P.fus;
    ST.count = 1 + lv('pepperoni');
    ST.cd = T.throw_cd * Math.pow(0.84, lv('cebolla'));
    ST.dmg = T.slice_dmg * (1 + 0.3 * lv('tomate'));
    ST.size = 1 + 0.28 * lv('champinon');
    ST.pierce = lv('atun');
    ST.olives = lv('aceituna_negra'); ST.oliveDmg = T.olive_dmg * (1 + 0.15 * ST.olives) * (F.tormenta ? T.storm_mult : 1);
    ST.fire = lv('chile') ? T.fire_dps * (1 + 0.45 * (lv('chile') - 1)) : 0; ST.fireLife = 1.5 + 0.3 * lv('chile'); ST.fireR = 34 + 3 * lv('chile');
    ST.auraR = lv('queso') ? (95 + 25 * lv('queso')) * (F.fondue ? T.fondue_size : 1) : 0; ST.auraSlow = Math.min(0.85, T.aura_slow + 0.07 * (lv('queso') - 1));
    ST.auraDps = F.fondue ? T.fondue_dps : 0;
    ST.pulseCd = lv('roquefort') ? 4.6 - 0.5 * lv('roquefort') : 0; ST.pulseDmg = T.pulse_dmg * (1 + 0.35 * (lv('roquefort') - 1)); ST.pulseR = 150 + 22 * lv('roquefort');
    ST.speed = T.player_speed * (1 + 0.1 * lv('bacon'));
    ST.magnet = Math.max(T.magnet * (1 + 0.55 * lv('pina')), F.fondue ? ST.auraR : 0);
    ST.dashCd = T.dash_cd * (F.cometa ? T.comet_cd : 1);
    P.max = (G.kids ? T.hearts_kids : T.hearts) + lv('huevo');
  }

  function resetPools() {
    for (const e of E) e.on = false; for (const p of PR) p.on = false; for (const g of GM) g.on = false;
    for (const p of PT) p.life = 0; for (const t of TX) t.life = 0; for (const f of FP) f.life = 0; for (const h of HP) h.on = false; for (const r of RG) r.life = 0;
    G.boss = null; G.alive = 0;
  }
  function placePumo() { const A = T.arena; G.arena = A; P.x = A / 2; P.y = A / 2 + 240; P.fx = 0; P.fy = 1; P.mx = P.my = 0; P.spin = 0; P.dashT = 0; G.camX = P.x; G.camY = P.y; viewTarget(); PA.yaw = 0; }

  // The squad shares Pumo's slice pool and uses the existing hit rules.
  const roster = [];
  const allyMaps = new Map();
  const halo = canvasTex(128,128,c=>{
    c.beginPath(); c.arc(64,64,59,0,TAU);
    c.fillStyle='rgba(16,87,68,.78)'; c.fill();
    c.strokeStyle='#7dffbe'; c.lineWidth=7; c.stroke();
    c.fillStyle='#fff'; c.beginPath(); c.arc(64,64,49,0,TAU); c.fill();
  });
  const squad = Array.from({length:3},()=>{
    const badge = new THREE.Sprite(track(new THREE.SpriteMaterial({map:halo,depthWrite:false,toneMapped:false})));
    const icon = new THREE.Sprite(track(new THREE.SpriteMaterial({depthWrite:false,toneMapped:false})));
    badge.renderOrder=2; icon.renderOrder=3;
    badge.visible=icon.visible=false; scene.add(badge,icon);
    return { badge,icon,id:'',x:0,y:0,cool:0,pop:0 };
  });
  let rotateIn=0;
  function refreshSquad() {
    squad.forEach((a,i)=>{
      const id=roster[i] || '';
      if(a.id===id) return;
      a.id=id;
      if(!id) return;
      if(!allyMaps.has(id)) allyMaps.set(id,imgTex(ICON(id)));
      a.icon.material.map=allyMaps.get(id); a.icon.material.needsUpdate=true;
      a.pop=.3;
    });
    rotateIn=T.ally_rotation;
  }
  function updateSquad(dt) {
    if(roster.length>squad.length && (rotateIn-=dt)<=0){
      roster.push(roster.shift()); refreshSquad(); renderBuild();
    }
    for(let i=0;i<squad.length;i++){
      const a=squad[i]; if(!a.id) continue;
      const angle=G.t*.86+i*TAU/Math.min(squad.length,roster.length);
      a.x=clamp(P.x+Math.cos(angle)*T.ally_radius,16,G.arena-16);
      a.y=clamp(P.y+Math.sin(angle)*T.ally_radius,16,G.arena-16);
      a.pop=Math.max(0,a.pop-dt);
      if((a.cool-=dt)>0) continue;
      let target=null, distance=T.throw_range**2;
      for(const enemy of E){
        if(!enemy.on) continue;
        const d=(enemy.x-a.x)**2+(enemy.y-a.y)**2;
        if(d<distance){target=enemy;distance=d;}
      }
      a.cool=.12;
      if(!target) continue;
      const shot=PR.find(p=>!p.on); if(!shot) continue;
      const dir=Math.atan2(target.y-a.y,target.x-a.x);
      Object.assign(shot,{on:true,x:a.x,y:a.y,vx:Math.cos(dir)*T.slice_speed,vy:Math.sin(dir)*T.slice_speed,
        life:T.slice_life,dmg:T.slice_dmg*T.ally_damage,r:15,pierce:0,id:++projSerial,rot:dir,kind:0});
      a.cool=T.ally_cd; a.pop=.2;
      burst(a.x,a.y,4,COL.green,85,3,.22,31);
    }
  }
  function syncSquad(playing) {
    squad.forEach((a,i)=>{
      a.icon.visible=a.badge.visible=playing && !!a.id && G.phase==='fight';
      if(!a.icon.visible) return;
      const size=46+36*a.pop;
      a.badge.scale.setScalar(size); a.icon.scale.setScalar(size*.73);
      a.badge.position.set(a.x,32+4*Math.sin(G.t*4+i),a.y);
      a.icon.position.copy(a.badge.position);
    });
  }
  function startRun() {
    SAVE.plays++; persist();
    rng = makeRng(baseSeed * 1000 + SAVE.plays);
    G.kids = SAVE.mode === 'peques';
    if (arenaId !== SAVE.arena || G.arena !== T.arena) buildArena(SAVE.arena);
    G.arena = T.arena; GW = Math.ceil(G.arena / CELL); head = new Int32Array(GW * GW);
    resetPools();
    Object.assign(G, { t: 0, kills: 0, score: 0, level: 1, xp: 0, need: needFor(1), spawnAcc: 0, throwT: 0.4, throwN: 0, fireT: 0, pulseT: 2, olA: 0, boss: null, bossN: 0, nextBoss: 0, endless: false, won: false, phase: 'fight', endT: 0, lvDelay: 0, pending: 0, shake: 0, hurtFx: 0, flash: 0, eliteT: 0, events: 0, warned: false, confT: 0, alive: 0, dashes: 0 });
    P.lv = {queso:1}; P.fus = {}; recompute(); P.hp = P.max; placePumo();
    roster.splice(0,roster.length,'queso');
    squad.forEach((a,i)=>{a.id=''; a.x=P.x+T.ally_radius; a.y=P.y; a.cool=T.ally_cd*(i+1)/3;});
    refreshSquad(); P.inv = 1; P.dashCd = 0; P.dashFire = 0;
    keys.clear(); joy.on = false;
    hudCache.hp = -1; updateHearts(); hudCache.t = ''; hudCache.s = -1; hudCache.l = -1; hudCache.x = -1; hudCache.d = -1; elBoss.hidden = true; elArrow.hidden = true; renderBuild();
    show('play'); last = 0;
    banner(coarse ? '\uE648 Arrastra el dedo para moverte' : 'Muévete con ← ↑ → ↓ o WASD · Espacio: impulso', 3200);
  }

  // ---- Spawning ----
  function freeEnemy() { for (let i = 0; i < MAXE; i++) if (!E[i].on) return E[i]; return null; }
  /** A point just outside what the camera shows, inside the fence. */
  function spawnPos(out) {
    const A = G.arena, m = 40;
    for (let k = 0; k < 6; k++) {
      const a = rng() * TAU, s = Math.sin(a), x = G.vx + Math.cos(a) * VIEW.rx, y = G.vy + s * (s < 0 ? VIEW.rn : VIEW.rs);
      if (x > m && x < A - m && y > m && y < A - m) { out.x = x; out.y = y; return; }
    }
    const a = rng() * TAU, s = Math.sin(a);
    out.x = clamp(G.vx + Math.cos(a) * VIEW.rx, m, A - m); out.y = clamp(G.vy + s * (s < 0 ? VIEW.rn : VIEW.rs), m, A - m);
  }
  function spawn(type, x?, y?) {
    if (type !== 4 && G.alive >= Math.min(T.max_enemies, MAXE - 2)) return null;
    const e = freeEnemy(); if (!e) return null;
    const d = VT[type], m = G.t / 60;
    e.on = true; e.type = type; e.r = d.r; e.fl = 0; e.kx = 0; e.ky = 0; e.olT = 0; e.fT = 0; e.auT = 0; e.hitId = 0; e.wob = rng() * TAU; e.slow = 0; e.st = 0; e.stT = 3; e.sumT = 5; e.born = 0;
    let hp = T[d.hp];
    if (type === 4) hp *= (G.kids ? T.boss_kids_mult : 1) * Math.pow(1.6, G.bossN);
    else hp *= (1 + T.hp_ramp * m) * (G.kids ? 0.75 : 1);
    e.hp = e.max = hp;
    e.spd = d.spd ? T[d.spd] : (type === 3 ? 62 : 58);
    if (x === undefined) spawnPos(e); else { e.x = x; e.y = y; }
    e.ang = Math.atan2(P.x - e.x, P.y - e.y);
    G.alive++;
    return e;
  }
  function pickType(m) {
    const wb = 1, wc = m >= 0.6 ? 0.55 : 0, we = m >= 1.5 ? 0.3 + 0.1 * m : 0, r = rng() * (wb + wc + we);
    return r < wb ? 0 : r < wb + wc ? 1 : 2;
  }
  /** Timed swarm moments that spike the pressure. */
  const EVENTS = [{ t: 60, type: 1, n: 16, txt: '¡Cuidado, zanahorias!' }, { t: 150, type: 0, n: 26, txt: '¡Un círculo de brócolis!' }, { t: 225, type: 2, n: 14, txt: '¡Berenjenas gruñonas!' }];
  function ring(type, n, rad) {
    if (G.kids) n = Math.ceil(n * 0.6);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; spawn(type, clamp(P.x + Math.cos(a) * rad, 30, G.arena - 30), clamp(P.y + Math.sin(a) * rad, 30, G.arena - 30)); }
  }
  function spawnBoss() {
    const b = spawn(4); if (!b) return;
    G.boss = b; G.bossN++;
    elBoss.hidden = false; elBossName.textContent = G.bossN > 1 ? 'Gran Coliflor ' + G.bossN : 'Gran Coliflor'; hudCache.b = -1;
    banner(G.bossN > 1 ? '¡Vuelve la Gran Coliflor!' : '¡Llega la Gran Coliflor!', 2600, true);
    sfx.boss(); G.shake = Math.max(G.shake, 14);
  }

  // ---- Effects ----
  const COL = Object.fromEntries(Object.entries({ white: '#ffffff', gold: '#ffcf2e', red: '#e3173e', hot: '#ff4a5c', purple: '#8a4dff', green: '#3ddc84', blue: '#4aa8ff', orange: '#ff8a1c', cream: '#f3ead2', lilac: '#c9b8ff', fire: '#ff7a1f', leaf: '#4caf32', aub: '#7b3fe4' }).map(([k, v]) => [k, new THREE.Color(v)]));
  const VCOL = [COL.leaf, COL.orange, COL.aub, COL.cream, COL.cream];
  const CONF = [COL.red, COL.gold, COL.purple, COL.green, COL.blue, COL.orange];
  /** One particle at sim (x, y) and height h, flying with (vx, vy) on the ground and vz up. */
  function part(x, y, h, vx, vy, vz, life, size, c, kind = 0) {
    const p = PT[ptI]; ptI = (ptI + 1) % MAXPT;
    p.x = x; p.y = y; p.z = h; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.size = size; p.r = c.r; p.g = c.g; p.b = c.b; p.kind = kind; p.rot = fx() * TAU;
  }
  function burst(x, y, n, c, spd, size = 4, life = 0.5, h = 26) {
    for (let i = 0; i < n; i++) { const a = fx() * TAU, s = spd * (0.4 + fx() * 0.8); part(x, y, h, Math.cos(a) * s, Math.sin(a) * s, spd * (0.3 + fx() * 0.9), life * (0.6 + fx() * 0.6), size * (0.6 + fx() * 0.8), c); }
  }
  /** An expanding ring on the ground. */
  function wave(x, y, r, life, c) {
    const w = RG[rgI], m = rings[rgI]; rgI = (rgI + 1) % MAXRG;
    w.x = x; w.y = y; w.r = r; w.life = w.max = life; m.material.color.copy(c);
  }
  /** A floating damage number. */
  function num(x, y, n, gold) { const t = TX[txI]; txI = (txI + 1) % MAXTX; t.x = x + (fx() - 0.5) * 14; t.y = y; t.n = n > 9999 ? 9999 : n; t.gold = gold; t.life = 0.8; }
  /** A floating word above a world point (rare: level, power-up names, +\uE655). */
  const floatEls = Array.from({ length: 6 }, () => { const d = document.createElement('div'); d.className = 'vp3-float'; elFloats.appendChild(d); return d; });
  let floatI = 0;
  function word(x, y, s, cls = '') {
    _v.set(x, 90, y).project(camera);
    const d = floatEls[floatI]; floatI = (floatI + 1) % floatEls.length;
    d.textContent = s; d.className = 'vp3-float ' + cls; d.style.left = ((_v.x + 1) / 2 * VIEW.W).toFixed(0) + 'px'; d.style.top = ((1 - _v.y) / 2 * VIEW.H).toFixed(0) + 'px';
    void d.offsetWidth; d.classList.add('on');
  }
  function confetti(n) {
    for (let i = 0; i < n; i++) part(G.camX + (fx() - 0.5) * VIEW.rx * 1.6, G.camY + (fx() - 0.6) * VIEW.rn, 380 + fx() * 320, (fx() - 0.5) * 90, (fx() - 0.5) * 60, -(120 + fx() * 160), 3.5, 7 + fx() * 6, CONF[i % CONF.length], 2);
  }
  function addShake(v) { G.shake = Math.min(24, G.shake + v); }

  // ---- Damage ----
  function hurt(e, dmg, nx, ny, kb, quiet = false) {
    if (!e.on) return;
    e.hp -= dmg; e.fl = 1;
    if (quiet) { if (e.hp <= 0) kill(e); return; }
    const res = e.type === 4 ? 0.06 : e.type === 3 ? 0.4 : 1;
    e.kx += nx * kb * res; e.ky += ny * kb * res;
    const dn = Math.round(dmg); num(e.x, e.y, dn, dn >= 30);
    sfx.hit();
    if (e.hp <= 0) kill(e);
  }
  function dropGem(x, y, val, mag) {
    let g = null; for (let i = 0; i < MAXG; i++) if (!GM[i].on) { g = GM[i]; break; }
    if (!g) { const k = GM[(fx() * MAXG) | 0]; k.val += val; return; }
    g.on = true; g.x = x; g.y = y; g.val = val; g.mag = mag; g.v = 0; g.t = fx() * TAU;
  }
  function kill(e, quiet = false) {
    e.on = false; G.alive--;
    const d = VT[e.type], big = e.type >= 3;
    burst(e.x, e.y, big ? 26 : 9, VCOL[e.type], big ? 340 : 220, big ? 7 : 5, 0.55, d.h * 0.4);
    burst(e.x, e.y, 3, COL.white, 160, 3, 0.35, d.h * 0.4);
    if (!quiet) sfx.pop();
    G.kills++; G.score += d.pts;
    if (e.type === 4) { bossDown(e); return; }
    dropGem(e.x, e.y, d.xp, quiet);
    if (e.type === 3 || rng() < T.heal_drop) {
      for (const h of HP) if (!h.on) { h.on = true; h.x = e.x + 10; h.y = e.y; h.t = 0; break; }
    }
  }
  function bossDown(b) {
    G.boss = null; elBoss.hidden = true; elArrow.hidden = true;
    addShake(22); G.flash = 1; sfx.win();
    burst(b.x, b.y, 60, COL.gold, 520, 8, 0.9, 110); burst(b.x, b.y, 44, COL.cream, 420, 9, 0.8, 90); wave(b.x, b.y, 420, 0.8, COL.gold);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; dropGem(b.x + Math.cos(a) * 60, b.y + Math.sin(a) * 60, 5, true); }
    word(b.x, b.y, '+2000', 'gold big');
    if (!G.endless && !G.won) {
      G.won = true; G.phase = 'winning'; G.endT = 3; G.score += 1000 + P.hp * 200;
      for (const e of E) if (e.on) kill(e, true);
      banner('¡GANASTE!', 2800, true); confetti(90);
    } else {
      G.nextBoss = G.t + T.endless_boss_every;
    }
  }
  function hitPlayer() {
    if (P.inv > 0 || G.phase !== 'fight') return;
    P.hp--; P.inv = T.iframes; G.hurtFx = 1; addShake(12); sfx.hurt(); updateHearts();
    burst(P.x, P.y, 14, COL.red, 260, 5);
    // push nearby veggies away so the player can escape
    for (const e of E) if (e.on && e.type !== 4) { const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if (d < 160) { e.kx += dx / d * 520; e.ky += dy / d * 520; } }
    if (P.hp <= 0) { G.phase = 'dying'; G.endT = 1.6; sfx.lose(); banner('¡Ay! Te atraparon…', 1800); }
  }

  // ---- Grid ----
  function buildGrid() {
    head.fill(-1);
    for (let i = 0; i < MAXE; i++) {
      const e = E[i]; if (!e.on || e.type === 4) continue;
      const cx = Math.min(GW - 1, Math.max(0, (e.x / CELL) | 0)), cy = Math.min(GW - 1, Math.max(0, (e.y / CELL) | 0)), c = cy * GW + cx;
      nxt[i] = head[c]; head[c] = i;
    }
  }
  /** Fills near[] with enemy indices in the 3×3 cells around (x, y); returns the count. */
  function query(x, y) {
    let n = 0; const cx = (x / CELL) | 0, cy = (y / CELL) | 0;
    for (let yy = cy - 1; yy <= cy + 1; yy++) {
      if (yy < 0 || yy >= GW) continue;
      for (let xx = cx - 1; xx <= cx + 1; xx++) {
        if (xx < 0 || xx >= GW) continue;
        for (let i = head[yy * GW + xx]; i !== -1; i = nxt[i]) near[n++] = i;
      }
    }
    return n;
  }

  // ---- Input ----
  const keys = new Set();
  const joy = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  const JR = 56;
  let dashAsk = false;
  on(window, 'keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    keys.add(k.length === 1 ? k.toLowerCase() : k);
    if (state === 'play' && (k === 'Escape' || k === 'p' || k === 'P')) { pause(); return; }
    if (state === 'play' && (k === ' ' || k === 'Shift') && !e.repeat) { dashAsk = true; return; }
    if (state === 'pause' && (k === 'Escape' || k === 'p' || k === 'P' || k === 'Enter')) { resume(); return; }
    if (state === 'level') { const n = +k; if (n >= 1 && n <= 3) pick(n - 1); return; }
    if (k === 'm' || k === 'M') { setMuted(!SAVE.muted); return; }
    if (state === 'title' && (k === 'Enter' || k === ' ')) { ac(); sfx.click(); startRun(); return; }
    if (state === 'over' && (k === 'Enter' || k === ' ')) { ac(); sfx.click(); startRun(); }
  });
  on(window, 'keyup', e => { const k = e.key; keys.delete(k.length === 1 ? k.toLowerCase() : k); });
  on(window, 'blur', () => { keys.clear(); joy.on = false; restJoystick(); });
  function joyDraw() {
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy), k = l > JR ? JR / l : 1;
    elKnob.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`;
  }
  on(canvas, 'pointerdown', e => {
    ac(); if (state !== 'play') return;
    joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = e.clientX; joy.oy = joy.y = e.clientY;
    const rc = root.getBoundingClientRect();
    elJoy.style.left = Math.max(66, Math.min(rc.width-66,e.clientX-rc.left))+'px'; elJoy.style.top = Math.max(66,Math.min(rc.height-66,e.clientY-rc.top))+'px'; elJoy.hidden = false; joyDraw();
    try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
  });
  on(canvas, 'pointermove', e => { if (!joy.on || e.pointerId !== joy.id) return; joy.x = e.clientX; joy.y = e.clientY; joyDraw(); });
  const joyEnd = e => { if (e.pointerId === joy.id) { joy.on = false; restJoystick(); } };
  on(canvas, 'pointerup', joyEnd); on(canvas, 'pointercancel', joyEnd);
  on(canvas, 'contextmenu', e => e.preventDefault());
  on(elDash, 'pointerdown', e => { e.preventDefault(); ac(); if (state === 'play') dashAsk = true; });

  function pause() { if (state !== 'play') return; show('pause'); joy.on = false; keys.clear(); }
  function resume() { if (state !== 'pause') return; show('play'); last = 0; }

  // ---- Level-up ----
  let choices = [], lvOpenAt = 0;
  /** The fusion a power-up belongs to (or undefined). */
  const fusOf = id => FUS.find(f => f.a === id || f.b === id);
  function weight(u) {
    let w = (P.lv[u.id] ? 1.35 : 1) * (u.id === 'albahaca' ? 0.6 : 1);
    const f = fusOf(u.id);
    if (f && !P.fus[f.id]) { const o = f.a === u.id ? f.b : f.a; if (lvOf(o) >= UP[o].max) w *= T.fusion_weight; }
    return w;
  }
  function buildChoices() {
    const pool = UPS.filter(u => lvOf(u.id) < u.max && (u.id !== 'albahaca' || P.hp < P.max));
    choices = [];
    while (choices.length < 3 && pool.length) {
      let tot = 0; for (const u of pool) tot += weight(u);
      let r = rng() * tot, k = 0;
      for (; k < pool.length - 1; k++) { r -= weight(pool[k]); if (r <= 0) break; }
      choices.push(pool[k]); pool.splice(k, 1);
    }
    while (choices.length < 3) choices.push(PIZZA_CARD);
    $('.vp3-lvt').textContent = '¡Nivel ' + (G.level - G.pending + 1) + '!';
    $('.vp3-cards').innerHTML = choices.map((u, i) => {
      const lv = lvOf(u.id), isMax = u.max < 99;
      const stars = isMax ? Array.from({ length: u.max }, (_, s) => `<i class="${s <= lv ? 'f' : ''}${s === lv ? ' n' : ''}"></i>`).join('') : '';
      const src = u.id === 'pizza' ? AS + 'pumocman/pizza_entera.webp' : ICON(u.id);
      const f = fusOf(u.id), o = f && !P.fus[f.id] ? UP[f.a === u.id ? f.b : f.a] : null;
      const fz = o ? `<span class="vp3-fz${lv + 1 >= u.max && lvOf(o.id) >= o.max ? ' now' : ''}">\uE662 + ${o.name} al máx = <b>${f.name}</b></span>` : '';
      return `<button class="vp3-card" data-pick="${i}"><span class="vp3-ci"><img src="${src}" alt=""></span><span class="vp3-ct"><b>${u.name}</b>` +
        `<em>${u.txt[lv ? 1 : 0]}</em><span class="vp3-stars">${u.max===99 ? '<u>CURA</u>' : lv ? '<u>MEJORAR</u>' : '<u>+ ALIADO</u>'}${stars}</span>${fz}</span><kbd>${i + 1}</kbd></button>`;
    }).join('');
  }
  function openLevel() {
    joy.on = false; keys.clear();
    buildChoices(); show('level'); lvOpenAt = performance.now();
  }
  /** Merges every pair of maxed power-ups that has not fused yet. */
  function checkFusions() {
    for (const f of FUS) {
      if (P.fus[f.id] || lvOf(f.a) < UP[f.a].max || lvOf(f.b) < UP[f.b].max) continue;
      P.fus[f.id] = true; recompute();
      banner('\uE662 ¡FUSIÓN! ' + f.name, 3200, true); sfx.fuse(); G.flash = 0.8; addShake(8);
      wave(P.x, P.y, 300, 0.7, COL.gold); wave(P.x, P.y, 180, 0.5, COL.purple); burst(P.x, P.y, 40, COL.gold, 460, 7, 0.9); confetti(40);
    }
  }
  function pick(i, force = false) {
    if (state !== 'level' || (!force && performance.now() - lvOpenAt < 380)) return;
    const u = choices[i]; if (!u) return;
    sfx.pick();
    if (u.id === 'albahaca') { P.hp = Math.min(P.max, P.hp + 2); P.lv.albahaca = lvOf('albahaca') + 1; }
    else if (u.id === 'pizza') { P.hp = Math.min(P.max, P.hp + 1); G.score += 300; }
    else { P.lv[u.id] = lvOf(u.id) + 1; if (u.id === 'huevo') P.hp++; }
    recompute(); updateHearts();
    const recruit=u.max<99 && !roster.includes(u.id);
    if(u.max<99){
      if(!recruit) roster.splice(roster.indexOf(u.id),1);
      roster.unshift(u.id); refreshSquad();
    }
    word(P.x, P.y, recruit ? '¡Se une '+u.name+'!' : '¡' + u.name + '!', 'gold');
    burst(P.x, P.y, 20, COL.gold, 300, 5);
    checkFusions(); renderBuild();
    G.pending--;
    if (G.pending > 0) { buildChoices(); lvOpenAt = performance.now(); return; }
    P.inv = Math.max(P.inv, 0.8);
    show('play'); last = 0;
  }

  // ---- HUD ----
  const hudCache = { t: '', s: -1, l: -1, x: -1, b: -1, hp: -1, max: -1, d: -1 };
  function updateHearts() {
    if (hudCache.hp === P.hp && hudCache.max === P.max) return;
    hudCache.hp = P.hp; hudCache.max = P.max;
    let h = ''; for (let i = 0; i < P.max; i++) h += `<i class="${i < P.hp ? 'f' : ''}"></i>`;
    elHearts.innerHTML = h;
    elHearts.classList.remove('hit'); void elHearts.offsetWidth; elHearts.classList.add('hit');
  }
  /** The little strip of ingredients Pumo carries (and his fusions). */
  function renderBuild() {
    let h = '';
    for (const f of FUS) if (P.fus[f.id]) h += `<span class="fz" title="${f.name}">\uE662</span>`;
    for (const u of UPS) { const lv = lvOf(u.id); if (lv && u.max < 99) h += `<span data-active="${squad.some(a=>a.id===u.id)}" class="${lv >= u.max ? 'mx' : ''}"><img src="${ICON(u.id)}" alt="${u.name}"><b>${lv}</b></span>`; }
    elBuild.innerHTML = h;
  }
  function updateHud() {
    let t, sub;
    if (G.endless) { t = fmt(G.t); sub = '∞ Infinito'; }
    else if (G.boss || G.won) { t = '¡JEFE!'; sub = 'Vence a la'; }
    else { t = fmt(Math.ceil(T.duration - G.t)); sub = '¡Aguanta!'; }
    if (t !== hudCache.t) { hudCache.t = t; elTime.textContent = t; elTimeS.textContent = sub; }
    if (G.score !== hudCache.s) { hudCache.s = G.score; elScore.textContent = G.score + ' pts'; }
    if (G.level !== hudCache.l) { hudCache.l = G.level; elLv.textContent = 'Nv ' + G.level; }
    const x = Math.round(Math.min(1, G.xp / G.need) * 200);
    if (x !== hudCache.x) { hudCache.x = x; elXp.style.transform = `scaleX(${x / 200})`; }
    if (G.boss) { const b = Math.round(Math.max(0, G.boss.hp / G.boss.max) * 200); if (b !== hudCache.b) { hudCache.b = b; elBossBar.style.transform = `scaleX(${b / 200})`; } }
    const d = P.dashCd <= 0 ? 40 : Math.round((1 - P.dashCd / ST.dashCd) * 39);
    if (d !== hudCache.d) { hudCache.d = d; elDashFill.style.transform = `scaleY(${d / 40})`; elDash.classList.toggle('ready', d === 40); }
  }

  // =====================================================================================
  // Update (the 2D game's simulation, plus the dash, the centrepiece and the fusions)
  // =====================================================================================
  /** Keeps a circle of radius r out of the solid centrepiece. */
  function outOfCenter(o, r) {
    const R = T.center_r; if (!R) return;
    const c = G.arena / 2, dx = o.x - c, dy = o.y - c, rr = R + r, d2 = dx * dx + dy * dy;
    if (d2 < rr * rr) { const d = Math.sqrt(d2); if (d < 0.01) o.y = c + rr; else { o.x = c + dx / d * rr; o.y = c + dy / d * rr; } }
  }
  /** Where the camera looks: Pumo, held back near the fence so little of the outside shows. */
  function viewTarget() {
    const A = G.arena, H = A / 2;
    G.vx = clamp(G.camX, Math.min(H, VIEW.hw - 230), A - Math.min(H, VIEW.hw - 230));
    G.vy = clamp(G.camY, Math.min(H, VIEW.far - 430), A - Math.min(H, VIEW.near - 150));
  }
  function fireAt(x, y, r, life) { const f = FP[fpI]; fpI = (fpI + 1) % MAXF; f.x = x; f.y = y; f.life = f.max = life; f.r = r; }

  function update(rdt) {
    sndNow = AC ? AC.currentTime : 0;
    let dt = rdt;
    if (G.phase === 'dying') dt *= 0.35;
    if (G.lvDelay > 0) { dt *= 0.25; G.lvDelay -= rdt; if (G.lvDelay <= 0) { openLevel(); return; } }
    const A = G.arena;

    if (G.phase === 'fight') G.t += dt;
    if (G.phase !== 'fight') {
      G.endT -= rdt;
      if (G.phase === 'winning') { G.confT -= rdt; if (G.confT <= 0) { G.confT = 0.35; confetti(24); } }
      if (G.endT <= 0) { showOver(G.phase === 'winning'); return; }
    }

    // Pumo
    let mx = 0, my = 0;
    if (G.phase !== 'dying') {
      if (keys.has('ArrowLeft') || keys.has('a')) mx -= 1; if (keys.has('ArrowRight') || keys.has('d')) mx += 1;
      if (keys.has('ArrowUp') || keys.has('w')) my -= 1; if (keys.has('ArrowDown') || keys.has('s')) my += 1;
      if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
      if (joy.on) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy); if (l > 6) { const k = Math.min(1, l / JR) / l; mx = dx * k; my = dy * k; } }
    }
    P.mx = mx; P.my = my;
    if (mx || my) { const l = Math.hypot(mx, my); P.fx = mx / l; P.fy = my / l; }
    // Dash: a short burst in the direction Pumo runs (or faces); he cannot be hurt meanwhile
    if (P.dashCd > 0) P.dashCd -= dt;
    if (dashAsk) {
      dashAsk = false;
      if (G.phase === 'fight' && P.dashCd <= 0 && P.dashT <= 0) {
        P.dashT = T.dash_time; P.dashCd = ST.dashCd; P.dashX = P.fx; P.dashY = P.fy; P.inv = Math.max(P.inv, T.dash_time + 0.12); P.dashFire = 0; G.dashes++;
        sfx.dash(); wave(P.x, P.y, 70, 0.3, COL.white); burst(P.x, P.y, 8, COL.lilac, 180, 4, 0.35, 10);
      } else if (G.phase === 'fight') sfx.nodash();
    }
    if (P.dashT > 0) {
      P.dashT -= dt; const ds = T.dash_speed * dt;
      P.x += P.dashX * ds; P.y += P.dashY * ds;
      part(P.x + (fx() - 0.5) * 20, P.y + (fx() - 0.5) * 20, 20 + fx() * 30, -P.dashX * 60, -P.dashY * 60, 20, 0.3, 6, P.fus.cometa ? COL.fire : COL.lilac);
      if (P.fus.cometa) { P.dashFire -= ds; if (P.dashFire <= 0) { P.dashFire = 34; fireAt(P.x, P.y, ST.fireR * 1.5, ST.fireLife + 1); } }
    } else { P.x += mx * ST.speed * dt; P.y += my * ST.speed * dt; }
    P.x = clamp(P.x, 30, A - 30); P.y = clamp(P.y, 30, A - 30); outOfCenter(P, 22);
    P.walk += (mx || my ? 12 : 3) * dt; if (P.inv > 0) P.inv -= dt;
    if (G.phase === 'dying') P.spin += rdt * 9;

    // Camera target (follows Pumo, shows a little of what is beyond the fence)
    const k = 1 - Math.exp(-dt * 8);
    G.camX += (P.x - G.camX) * k; G.camY += (P.y - G.camY) * k;
    viewTarget();

    // Spawning and scripted moments
    if (G.phase === 'fight') {
      const m = G.t / 60, end = T.duration;
      let rate = (T.spawn_base + T.spawn_ramp * m) * (G.kids ? T.kids_spawn : 1);
      if (G.boss) rate *= 0.3;
      if (!G.boss && !G.endless && G.t > end - 6) rate = 0; // a quiet breath before the boss
      G.spawnAcc += rate * dt;
      while (G.spawnAcc >= 1) { G.spawnAcc--; spawn(pickType(m)); }
      if (G.events < EVENTS.length && G.t >= EVENTS[G.events].t && G.t < end - 10) { const ev = EVENTS[G.events++]; ring(ev.type, ev.n, 540); banner(ev.txt); sfx.banner(); }
      else if (G.events < EVENTS.length && G.t >= end - 10) G.events++;
      if (G.t >= 120) { G.eliteT -= dt; if (G.eliteT <= 0) { G.eliteT = G.kids ? 60 : 40; spawn(3); } }
      if (!G.warned && !G.endless && G.t >= end - 6) { G.warned = true; banner('Algo GRANDE se acerca…', 2400); sfx.banner(); }
      if (!G.endless && G.bossN === 0 && G.t >= end) spawnBoss();
      if (G.endless && !G.boss && G.t >= G.nextBoss) spawnBoss();
    }

    // Veggies
    const despawn = Math.max(VIEW.rx, VIEW.rn) * 1.5 + 200;
    const spdMul = T.enemy_speed * (G.kids ? T.kids_speed : 1), auraR = ST.auraR, auraSlow = ST.auraSlow, auraDps = ST.auraDps, cR = T.center_r, cC = A / 2;
    for (let i = 0; i < MAXE; i++) {
      const e = E[i]; if (!e.on) continue;
      let dx = P.x - e.x, dy = P.y - e.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      let sp = e.spd * spdMul;
      e.slow = 0;
      if (auraR && d < auraR + e.r) {
        sp *= 1 - auraSlow * (e.type === 4 ? 0.4 : 1); e.slow = 1;
        if (auraDps) { e.auT -= dt; if (e.auT <= 0) { e.auT = 0.5; hurt(e, auraDps * 0.5, 0, 0, 0, true); if (!e.on) continue; } }
      }
      if (e.type === 4) {
        e.stT -= dt;
        if (e.st === 0) { e.dx = dx; e.dy = dy; if (e.stT <= 0) { e.st = 1; e.stT = 0.9; sfx.charge(); } }
        else if (e.st === 1) { sp = 0; e.dx = dx; e.dy = dy; if (e.stT <= 0) { e.st = 2; e.stT = 0.85; addShake(6); } }
        else { sp = 430 * (G.kids ? 0.75 : 1); if (e.stT <= 0) { e.st = 0; e.stT = 3 + rng() * 1.5; } }
        e.x += e.dx * sp * dt; e.y += e.dy * sp * dt;
        e.sumT -= dt; if (e.sumT <= 0) { e.sumT = G.kids ? 9 : 6.5; for (let s = 0; s < 6; s++) { const a = s / 6 * TAU; spawn(s % 2 ? 1 : 0, clamp(e.x + Math.cos(a) * 130, 30, A - 30), clamp(e.y + Math.sin(a) * 130, 30, A - 30)); } }
      } else {
        e.x += dx * sp * dt; e.y += dy * sp * dt;
        if (d > despawn) { spawnPos(e); e.born = 0; }
      }
      e.x += e.kx * dt; e.y += e.ky * dt; const kd = Math.min(1, dt * 7); e.kx -= e.kx * kd; e.ky -= e.ky * kd;
      if (e.x < e.r) e.x = e.r; else if (e.x > A - e.r) e.x = A - e.r;
      if (e.y < e.r) e.y = e.r; else if (e.y > A - e.r) e.y = A - e.r;
      if (cR) { const ox = e.x - cC, oy = e.y - cC, rr = cR + e.r * 0.7, d2 = ox * ox + oy * oy; if (d2 < rr * rr) { const dd = Math.sqrt(d2) || 1; e.x = cC + ox / dd * rr; e.y = cC + oy / dd * rr; } }
      // face Pumo (the boss faces where it charges), turning smoothly
      let da = Math.atan2(e.type === 4 ? e.dx : dx, e.type === 4 ? e.dy : dy) - e.ang; if (da > Math.PI) da -= TAU; else if (da < -Math.PI) da += TAU;
      e.ang += da * Math.min(1, dt * 8);
      e.wob += dt * (6 + sp * 0.04); if (e.born < 1) e.born += dt * 4;
      if (e.fl > 0) e.fl -= dt * 6; if (e.olT > 0) e.olT -= dt; if (e.fT > 0) e.fT -= dt;
    }
    buildGrid();
    // Separation (pairs in neighbouring cells), and the boss shoves small veggies aside
    for (let i = 0; i < MAXE; i++) {
      const a = E[i]; if (!a.on || a.type === 4) continue;
      const n = query(a.x, a.y);
      for (let q = 0; q < n; q++) {
        const j = near[q]; if (j <= i) continue; const b = E[j];
        const dx = b.x - a.x, dy = b.y - a.y, rr = (a.r + b.r) * 0.85, d2 = dx * dx + dy * dy;
        if (d2 < rr * rr && d2 > 0.01) { const d = Math.sqrt(d2), push = (rr - d) * 0.5 / d; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push; }
      }
    }
    const boss = G.boss;
    if (boss) for (let i = 0; i < MAXE; i++) {
      const e = E[i]; if (!e.on || e === boss) continue;
      const dx = e.x - boss.x, dy = e.y - boss.y, rr = boss.r + e.r, d2 = dx * dx + dy * dy;
      if (d2 < rr * rr && d2 > 0.01) { const d = Math.sqrt(d2); e.x = boss.x + dx / d * rr; e.y = boss.y + dy / d * rr; }
    }

    // Cometa Picante: the dash burns whatever it crosses
    if (P.dashT > 0 && P.fus.cometa) {
      const n = query(P.x, P.y), dmg = ST.fire * T.comet_dmg;
      for (let q = 0; q < n; q++) { const e = E[near[q]]; if (!e.on || e.fT > 0) continue; const dx = e.x - P.x, dy = e.y - P.y, rr = e.r + 46; if (dx * dx + dy * dy < rr * rr) { e.fT = 0.4; hurt(e, dmg, P.dashX, P.dashY, 420); } }
      if (boss && boss.on && boss.fT <= 0) { const dx = boss.x - P.x, dy = boss.y - P.y, rr = boss.r + 46; if (dx * dx + dy * dy < rr * rr) { boss.fT = 0.4; hurt(boss, dmg, 0, 0, 0); } }
    }
    // Contact damage
    if (G.phase === 'fight' && P.inv <= 0) {
      const n = query(P.x, P.y);
      for (let q = 0; q < n; q++) { const e = E[near[q]]; if (!e.on) continue; const dx = e.x - P.x, dy = e.y - P.y, rr = e.r + 22; if (dx * dx + dy * dy < rr * rr) { hitPlayer(); break; } }
      if (boss && boss.on && P.inv <= 0) { const dx = boss.x - P.x, dy = boss.y - P.y, rr = boss.r * 0.8 + 22; if (dx * dx + dy * dy < rr * rr) hitPlayer(); }
    }

    // Throwing
    if (G.phase === 'fight') {
      G.throwT -= dt;
      if (G.throwT <= 0) {
        let best = null, bd = T.throw_range * T.throw_range;
        for (let i = 0; i < MAXE; i++) { const e = E[i]; if (!e.on) continue; const dx = e.x - P.x, dy = e.y - P.y, d2 = dx * dx + dy * dy - (e.type === 4 ? 8000 : 0); if (d2 < bd) { bd = d2; best = e; } }
        if (best) {
          const base = Math.atan2(best.y - P.y, best.x - P.x), n = ST.count, spread = Math.min(0.2, 1.3 / n), ss = T.slice_speed;
          G.throwN++;
          const sup = P.fus.suprema && G.throwN % T.supreme_every === 0;
          for (let s = 0; s < n + (sup ? 1 : 0); s++) {
            let p = null; for (let q = 0; q < MAXP; q++) if (!PR[q].on) { p = PR[q]; break; }
            if (!p) break;
            const whole = sup && s === n, a = whole ? base : base + (s - (n - 1) / 2) * spread;
            p.on = true; p.x = P.x; p.y = P.y; p.vx = Math.cos(a) * ss * (whole ? 0.8 : 1); p.vy = Math.sin(a) * ss * (whole ? 0.8 : 1);
            p.life = T.slice_life * (whole ? 1.5 : 1); p.dmg = ST.dmg * (whole ? T.supreme_mult : 1); p.r = (whole ? 36 : 15) * ST.size; p.pierce = whole ? 9999 : ST.pierce; p.id = ++projSerial; p.rot = a; p.kind = whole ? 1 : 0;
          }
          sfx.toss(); G.throwT = ST.cd; PA.throwT = 0.25; PA.aim = Math.atan2(best.x - P.x, best.y - P.y);
        } else G.throwT = 0;
      }
    }
    if(G.phase==='fight') updateSquad(dt);
    // Slices
    for (let i = 0; i < MAXP; i++) {
      const p = PR[i]; if (!p.on) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 13; p.life -= dt;
      if (p.life <= 0 || p.x < -50 || p.y < -50 || p.x > A + 50 || p.y > A + 50) { p.on = false; continue; }
      const n = query(p.x, p.y); const sp = Math.hypot(p.vx, p.vy) || 1;
      for (let q = 0; q < n && p.on; q++) {
        const e = E[near[q]]; if (!e.on || e.hitId === p.id) continue;
        const dx = e.x - p.x, dy = e.y - p.y, rr = e.r + p.r;
        if (dx * dx + dy * dy < rr * rr) {
          e.hitId = p.id; hurt(e, p.dmg, p.vx / sp, p.vy / sp, 260); burst(p.x, p.y, 3, COL.gold, 140, 3, 0.25, 30);
          if (--p.pierce < 0) p.on = false;
        }
      }
      if (p.on && boss && boss.on && boss.hitId !== p.id) {
        const dx = boss.x - p.x, dy = boss.y - p.y, rr = boss.r * 0.85 + p.r;
        if (dx * dx + dy * dy < rr * rr) { boss.hitId = p.id; hurt(boss, p.dmg, 0, 0, 0); burst(p.x, p.y, 4, COL.gold, 160, 3, 0.25, 40); if (--p.pierce < 0) p.on = false; }
      }
    }
    // Chile: fire trail
    if (ST.fire && G.phase === 'fight') {
      G.fireT -= dt;
      if (G.fireT <= 0) { G.fireT = 0.2; fireAt(P.x + (fx() - 0.5) * 10, P.y + (fx() - 0.5) * 10, ST.fireR, ST.fireLife); }
    }
    for (let i = 0; i < MAXF; i++) {
      const f = FP[i]; if (f.life <= 0) continue; f.life -= dt; if (f.life <= 0) continue;
      const n = query(f.x, f.y);
      for (let q = 0; q < n; q++) { const e = E[near[q]]; if (!e.on || e.fT > 0) continue; const dx = e.x - f.x, dy = e.y - f.y, rr = e.r + f.r; if (dx * dx + dy * dy < rr * rr) { e.fT = 0.4; hurt(e, ST.fire * 0.4, 0, 0, 0); } }
      if (boss && boss.on && boss.fT <= 0) { const dx = boss.x - f.x, dy = boss.y - f.y, rr = boss.r * 0.8 + f.r; if (dx * dx + dy * dy < rr * rr) { boss.fT = 0.4; hurt(boss, ST.fire * 0.4, 0, 0, 0); } }
    }
    // Aceituna: orbiting olives (Tormenta de Aceitunas adds a second ring turning the other way)
    if (ST.olives) {
      G.olA += dt * 3.3; const R = 88 + 4 * ST.olives, tot = P.fus.tormenta ? ST.olives * 2 : ST.olives;
      for (let o = 0; o < tot; o++) {
        const outer = o >= ST.olives, a = outer ? -G.olA * 0.8 + (o / ST.olives) * TAU : G.olA + (o / ST.olives) * TAU, rr0 = outer ? R + 72 : R;
        const ox = P.x + Math.cos(a) * rr0, oy = P.y + Math.sin(a) * rr0;
        const n = query(ox, oy);
        for (let q = 0; q < n; q++) { const e = E[near[q]]; if (!e.on || e.olT > 0) continue; const dx = e.x - ox, dy = e.y - oy, rr = e.r + 16; if (dx * dx + dy * dy < rr * rr) { e.olT = 0.45; const ex = e.x - P.x, ey = e.y - P.y, el = Math.hypot(ex, ey) || 1; hurt(e, ST.oliveDmg, ex / el, ey / el, 380); } }
        if (boss && boss.on && boss.olT <= 0) { const dx = boss.x - ox, dy = boss.y - oy, rr = boss.r * 0.8 + 16; if (dx * dx + dy * dy < rr * rr) { boss.olT = 0.45; hurt(boss, ST.oliveDmg, 0, 0, 0); } }
      }
    }
    // Roquefort: shockwave
    if (ST.pulseCd && G.phase === 'fight') {
      G.pulseT -= dt;
      if (G.pulseT <= 0) {
        G.pulseT = ST.pulseCd; const R = ST.pulseR; sfx.pulse(); addShake(3);
        wave(P.x, P.y, R, 0.5, COL.lilac); wave(P.x, P.y, R * 0.7, 0.4, COL.green);
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; part(P.x + Math.cos(a) * 30, P.y + Math.sin(a) * 30, 14, Math.cos(a) * R * 1.6, Math.sin(a) * R * 1.6, 40, 0.5, 7, COL.lilac); }
        for (let i = 0; i < MAXE; i++) { const e = E[i]; if (!e.on) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if (d < R + e.r) hurt(e, ST.pulseDmg, dx / d, dy / d, 600); }
      }
    }
    // Gems
    const mg = ST.magnet, mg2 = mg * mg;
    for (let i = 0; i < MAXG; i++) {
      const g = GM[i]; if (!g.on) continue; g.t += dt * 4;
      const dx = P.x - g.x, dy = P.y - g.y, d2 = dx * dx + dy * dy;
      if (!g.mag && d2 < mg2) g.mag = true;
      if (g.mag) {
        const d = Math.sqrt(d2) || 1; g.v = Math.min(1100, g.v + dt * 1500); const st = Math.min(d, g.v * dt);
        g.x += dx / d * st; g.y += dy / d * st;
        if (d < 26) {
          g.on = false; G.xp += g.val; G.score += g.val; sfx.gem();
          part(g.x, g.y, 30, 0, 0, 120, 0.3, 6, g.val >= 10 ? COL.hot : g.val >= 3 ? COL.blue : COL.green);
        }
      }
    }
    // Healing slices
    for (const h of HP) {
      if (!h.on) continue; h.t += dt;
      const dx = P.x - h.x, dy = P.y - h.y;
      if (dx * dx + dy * dy < 44 * 44) {
        h.on = false; if (P.hp < P.max) { P.hp++; updateHearts(); } else G.score += 100;
        sfx.heal(); word(P.x, P.y, '+\uE655', 'red'); burst(P.x, P.y, 16, COL.hot, 220, 5);
      } else if (h.t > 25) h.on = false;
    }
    // Level-ups (a short slow-motion burst, then the cards)
    if (G.phase === 'fight' && G.xp >= G.need) {
      while (G.xp >= G.need) { G.xp -= G.need; G.level++; G.need = needFor(G.level); G.pending++; }
      if (G.lvDelay <= 0) {
        G.lvDelay = 0.45; sfx.level(); G.flash = 0.6;
        wave(P.x, P.y, 220, 0.6, COL.gold); burst(P.x, P.y, 34, COL.gold, 420, 6, 0.7); burst(P.x, P.y, 14, COL.purple, 300, 5, 0.6);
        word(P.x, P.y, '¡NIVEL!', 'gold big');
      }
    }
    // Particles, rings and floating numbers
    const drag = Math.exp(-dt * 4);
    for (let i = 0; i < MAXPT; i++) {
      const p = PT[i]; if (p.life <= 0) continue; p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.kind === 2) { p.rot += dt * 8; if (p.z < 4) { p.z = 4; p.vz = 0; p.vx = 0; p.vy = 0; } }
      else { p.vx *= drag; p.vy *= drag; p.vz -= 900 * dt; if (p.z < 3) { p.z = 3; p.vz *= -0.4; } }
    }
    for (let i = 0; i < MAXRG; i++) if (RG[i].life > 0) RG[i].life -= dt;
    for (let i = 0; i < MAXTX; i++) { const t = TX[i]; if (t.life > 0) t.life -= rdt; }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - rdt * 40);
    if (G.hurtFx > 0) G.hurtFx -= rdt * 2.2; if (G.flash > 0) G.flash -= rdt * 2.5;
    updateHud();
  }

  // =====================================================================================
  // Sync: writes the simulation into the scene (instance buffers, Pumo, camera)
  // =====================================================================================
  const vegN = [0, 0, 0, 0];
  let vigQ = -1, time = 0;
  function sync(dt) {
    const playing = state !== 'title' && state !== 'help';
    syncSquad(playing);
    // Camera: fixed tilt, follows Pumo; the title looks from closer
    const sh = G.shake * T.shake;
    let tx = G.camX, tz = G.camY, dist = VIEW.dist;
    if (playing) { viewTarget(); tx = G.vx; tz = G.vy; }
    else { dist *= 0.8; tx = P.x + Math.sin(time * 0.25) * 30; tz = P.y - (VIEW.W < VIEW.H ? 420 : 90); }
    camera.position.set(tx + (fx() - 0.5) * sh, 24 + VIEW.sin * dist + (fx() - 0.5) * sh, tz + VIEW.cos * dist);
    camera.updateMatrixWorld();
    const cull2 = VIEW.cull * VIEW.cull;

    // Veggies and their blob shadows
    vegN[0] = vegN[1] = vegN[2] = vegN[3] = 0; let ns = 0;
    const sa = imShadow.instanceMatrix.array;
    for (let i = 0; i < MAXE; i++) {
      const e = E[i]; if (!e.on) continue;
      const cx = e.x - tx, cz = e.y - tz; if (cx * cx + cz * cz > cull2 && e.type !== 4) continue;
      const mi = e.type > 3 ? 3 : e.type, im = imVeg[mi], n = vegN[mi]++;
      const b = e.born < 1 ? Math.max(0.05, e.born * (2 - e.born)) : 1, base = (e.type === 4 ? 92 / 36 : 1) * b;
      const wb = Math.sin(e.wob), sq = 1 + Math.sin(e.wob * 2) * (e.type === 4 ? 0.025 : 0.06);
      let hop = Math.abs(wb) * VT[e.type].h * 0.07, roll = wb * (e.type === 4 ? 0.04 : 0.11), sx = base / Math.sqrt(sq);
      if (e.type === 4 && e.st === 1) { roll = Math.sin(time * 50) * 0.05; hop = 0; }
      put(im, n, e.x, hop, e.y, e.ang, sx, base * sq, sx, roll);
      const ca = im.instanceColor.array, o = n * 3;
      if (e.fl > 0) { const f = 1 + e.fl * 2.2; ca[o] = f; ca[o + 1] = f; ca[o + 2] = f; }
      else if (e.type === 4 && e.st === 1) { const f = 0.5 + 0.5 * Math.sin(time * 40); ca[o] = 1.2 + f * 0.6; ca[o + 1] = 0.75 - f * 0.3; ca[o + 2] = 0.75 - f * 0.3; }
      else if (e.slow) { ca[o] = 1.12; ca[o + 1] = 1; ca[o + 2] = 0.5; }
      else { ca[o] = 1; ca[o + 1] = 1; ca[o + 2] = 1; }
      const sr = e.r * 1.25 * b; _m.makeScale(sr, 1, sr * 0.9); _m.elements[12] = e.x; _m.elements[13] = 1.4; _m.elements[14] = e.y + e.r * 0.15; _m.toArray(sa, ns++ * 16);
    }
    for (let k = 0; k < 4; k++) done(imVeg[k], vegN[k]);
    const boss = G.boss;
    crown.visible = !!(boss && boss.on);
    if (crown.visible) { const s = 92 / 36; crown.position.set(boss.x, 86 * s + Math.abs(Math.sin(boss.wob)) * 16, boss.y); crown.scale.setScalar(30 * Math.min(1, boss.born)); crown.rotation.y = boss.ang; }

    // Pumo
    const moving = !!(P.mx || P.my), dashing = P.dashT > 0, dying = playing && G.phase === 'dying';
    let ty = PA.yaw;
    if (moving || dashing) ty = Math.atan2(dashing ? P.dashX : P.fx, dashing ? P.dashY : P.fy);
    else if (!playing) ty = Math.sin(time * 0.8) * 0.25;
    let dy = ty - PA.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
    PA.yaw += dy * Math.min(1, dt * 12);
    const stride = Math.sin(P.walk), bob = moving ? Math.abs(stride) * 0.1 : Math.sin(time * 2.4) * 0.025;
    pumo.position.set(P.x, 0, P.y); pumo.rotation.y = PA.yaw + (dying ? P.spin : 0);
    pumo.visible = !(playing && P.inv > 0 && G.phase === 'fight' && !dashing && ((P.inv * 12) | 0) % 2);
    const ds = dying ? Math.max(0.02, G.endT / 1.6) : 1;
    pumo.scale.setScalar(ds);
    PA.lean += ((dashing ? 0.55 : moving ? 0.16 : 0) - PA.lean) * Math.min(1, dt * 12);
    pBody.position.y = bob; pBody.rotation.x = PA.lean; pBody.rotation.z = moving ? stride * 0.07 : 0;
    const sq = dashing ? 0.8 : 1 + (moving ? Math.cos(P.walk * 2) * 0.04 : Math.sin(time * 2.4 + 1) * 0.02);
    pBody.scale.set(1 / Math.sqrt(sq), sq, dashing ? 1.3 : 1 / Math.sqrt(sq));
    for (const f of feet) {
      const ph = stride * f.sx;
      f.f.position.z = 0.08 + (moving ? ph * 0.34 : 0); f.f.position.y = -0.85 + (moving ? Math.max(0, Math.cos(P.walk) * f.sx) * 0.16 : 0) + (dashing ? 0.1 : 0);
      f.f.rotation.x = moving ? -ph * 0.5 : 0;
    }
    if (PA.throwT > 0) PA.throwT -= dt;
    const th = PA.throwT > 0 ? Math.sin((1 - PA.throwT / 0.25) * Math.PI) : 0;
    for (const a of arms) {
      const idle = playing ? a.sx * (-0.35 + (moving ? stride * a.sx * 0.5 : Math.sin(time * 2 + a.sx) * 0.08)) : (a.sx > 0 ? 1.55 + Math.sin(time * 5) * 0.35 : 0.35);
      a.piv.rotation.z = a.sx > 0 && th ? a.sx * (0.4 + th * 1.4) : idle;
      a.piv.rotation.x = a.sx > 0 ? -th * 1.3 : (moving ? -stride * 0.4 : 0);
    }
    PA.blink -= dt; const bl = PA.blink < 0 ? 0.12 : 1; if (PA.blink < -0.12) PA.blink = 2 + fx() * 3;
    const hurtF = playing && (G.hurtFx > 0 || dying);
    for (const e of eyes) { e.e.scale.set(1, bl * (hurtF ? 0.75 : 1), 1); e.brow.rotation.z = Math.PI / 2 + (hurtF ? -e.sx * 0.4 : -e.sx * 0.14); }
    mouth.scale.y = hurtF ? 0.4 : dashing ? 1.4 : 1 + Math.sin(time * 3) * 0.05;
    purple.emissive.setScalar(playing && G.hurtFx > 0.5 ? (G.hurtFx - 0.5) * 1.4 : 0);
    hat.rotation.z = -0.12 + (moving ? stride * 0.06 : 0);
    if (pumo.visible && !dying) { _m.makeScale(34, 1, 30); _m.elements[12] = P.x; _m.elements[13] = 1.5; _m.elements[14] = P.y + 4; _m.toArray(sa, ns++ * 16); }

    // Slices and whole pizzas
    let n0 = 0, n1 = 0;
    for (let i = 0; i < MAXP; i++) {
      const p = PR[i]; if (!p.on) continue;
      if (p.kind) { if (n1 >= 24) continue; const s = p.r * 1.05; put(imPizza, n1++, p.x, 34, p.y, -p.rot * 0.7, s, s, s, 0.12); }
      else { const s = p.r / 9; put(imSlice, n0++, p.x, 32, p.y, -p.rot, s, s, s, 0.2); }
    }
    done(imSlice, n0); done(imPizza, n1);

    // Gems
    n0 = 0; const ga = imGem.instanceColor.array;
    for (let i = 0; i < MAXG; i++) {
      const g = GM[i]; if (!g.on) continue;
      const cx = g.x - tx, cz = g.y - tz; if (cx * cx + cz * cz > cull2) continue;
      const big = g.val >= 10 ? 2 : g.val >= 3 ? 1 : 0, s = 1.25 + big * 0.3, c = big === 2 ? COL.hot : big === 1 ? COL.blue : COL.green, o = n0 * 3;
      put(imGem, n0, g.x, 15 * s + Math.sin(g.t) * 3 + (g.mag ? 12 : 0), g.y, g.t * 0.6, s, s * 1.35, s);
      ga[o] = c.r; ga[o + 1] = c.g; ga[o + 2] = c.b; n0++;
    }
    done(imGem, n0);

    // Healing slices with a golden glow under them
    n0 = 0; n1 = 0;
    for (const h of HP) {
      if (!h.on || (h.t > 21 && (h.t * 8 | 0) % 2)) continue;
      const b = Math.sin(h.t * 4) * 4;
      put(imHeal, n0++, h.x, 24 + b, h.y, h.t * 2.2, 1.7, 1.7, 1.7, 0.5);
      _m.makeScale(42, 1, 42); _m.elements[12] = h.x; _m.elements[13] = 2; _m.elements[14] = h.y; _m.toArray(imGlow.instanceMatrix.array, n1++ * 16);
    }
    done(imHeal, n0); done(imGlow, n1);

    // Chile: flames
    n0 = 0;
    for (let i = 0; i < MAXF; i++) {
      const f = FP[i]; if (f.life <= 0) continue;
      const a = f.life / f.max, fl = 1 + Math.sin(time * 19 + i * 1.7) * 0.18, fdx = f.x - P.x, fdy = f.y - P.y;
      // flames right on top of Pumo stay small so he is never hidden
      const s = f.r * 1.7 * (0.45 + 0.55 * Math.min(1, a * 2.2)) * clamp((fdx * fdx + fdy * fdy) / 4900, 0.3, 1);
      put(imFire, n0++, f.x, 0, f.y, time * 2 + i, s, s * 1.35 * fl, s);
    }
    done(imFire, n0);

    // Aceituna: olives
    n0 = 0;
    if (ST.olives && playing) {
      const R = 88 + 4 * ST.olives, tot = Math.min(MAXOL, P.fus.tormenta ? ST.olives * 2 : ST.olives);
      for (let o = 0; o < tot; o++) {
        const outer = o >= ST.olives, a = outer ? -G.olA * 0.8 + (o / ST.olives) * TAU : G.olA + (o / ST.olives) * TAU, rr = outer ? R + 72 : R, s = outer ? 1.25 : 1.05;
        const ox = P.x + Math.cos(a) * rr, oy = P.y + Math.sin(a) * rr;
        put(imOlive, n0++, ox, 30 + Math.sin(time * 5 + o) * 3, oy, time * 4 + o, s, s, s, 0.3);
        _m.makeScale(13, 1, 12); _m.elements[12] = ox; _m.elements[13] = 1.5; _m.elements[14] = oy; _m.toArray(sa, ns++ * 16);
      }
    }
    done(imOlive, n0); done(imShadow, ns);

    // Queso: the cheese aura on the floor
    aura.visible = playing && ST.auraR > 0;
    if (aura.visible) { aura.position.set(P.x, 1, P.y); aura.scale.set(ST.auraR, 1, ST.auraR); aura.rotation.y = time * 0.5; const g = P.fus.fondue ? 0.75 + Math.sin(time * 6) * 0.2 : 1; aura.material.color.setRGB(1, g, P.fus.fondue ? 0.55 : 1); }

    // Rings
    for (let i = 0; i < MAXRG; i++) {
      const w = RG[i], m = rings[i]; m.visible = w.life > 0; if (!m.visible) continue;
      const a = w.life / w.max, r = w.r * (1.12 - a * 0.95); m.position.set(w.x, 2.2, w.y); m.scale.set(r, 1, r); m.material.opacity = Math.min(1, a * 1.6);
    }

    // Particles
    n0 = 0; const pa = imPart.instanceColor.array;
    for (let i = 0; i < MAXPT; i++) {
      const p = PT[i]; if (p.life <= 0) continue;
      const a = p.life / p.max, o = n0 * 3;
      if (p.kind === 2) { const w = p.size * 1.3; put(imPart, n0, p.x, p.z, p.y, p.rot, w * Math.max(0.15, Math.abs(Math.cos(p.rot * 0.7))), w * 0.2 * Math.min(1, a * 3), w * 0.7, p.rot * 0.5); }
      else { const s = p.size * 1.25 * (0.35 + 0.65 * a); put(imPart, n0, p.x, p.z, p.y, p.rot, s, s, s); }
      pa[o] = p.r; pa[o + 1] = p.g; pa[o + 2] = p.b; n0++;
    }
    done(imPart, n0);

    // Damage numbers
    n0 = 0; const da = imDigit.instanceColor.array, ce = digitCell.array;
    for (let i = 0; i < MAXTX; i++) {
      const t = TX[i]; if (t.life <= 0) continue;
      const n = t.n, len = n >= 1000 ? 4 : n >= 100 ? 3 : n >= 10 ? 2 : 1, a = Math.min(1, t.life * 3), s = (t.gold ? 26 : 19) * (0.5 + 0.5 * a) * VIEW.txt, h = 70 + (0.8 - t.life) * 60;
      let div = len === 4 ? 1000 : len === 3 ? 100 : len === 2 ? 10 : 1;
      for (let d = 0; d < len; d++) {
        const digit = ((n / div) | 0) % 10; div /= 10;
        putBill(imDigit, n0, t.x + (d - (len - 1) / 2) * s * 0.78, h, t.y, s, s);
        ce[n0] = digit; const o = n0 * 3; da[o] = 1; da[o + 1] = t.gold ? 0.82 : 1; da[o + 2] = t.gold ? 0.2 : 1; n0++;
      }
    }
    done(imDigit, n0); digitCell.needsUpdate = true;

    // Screen overlays: hurt / flash vignette, the arrow that points at an off-screen boss
    if (playing) {
      const q = Math.round(Math.max(0, G.hurtFx) * 10) * 10 + Math.round(Math.max(0, G.flash) * 8);
      if (q !== vigQ) {
        vigQ = q; elVig.style.opacity = q ? '1' : '0';
        if (q) elVig.style.background = G.flash > 0.05 && G.flash * 0.5 > G.hurtFx * 0.6 ? `rgba(255,248,236,${(Math.min(0.5, G.flash * 0.5)).toFixed(2)})` : `radial-gradient(ellipse at center, rgba(227,23,62,0) 55%, rgba(227,23,62,${Math.min(0.7, Math.max(0, G.hurtFx) * 0.7).toFixed(2)}) 100%)`;
      }
      if (boss && boss.on) {
        _v.set(boss.x, 80, boss.y).project(camera);
        const off = Math.abs(_v.x) > 0.96 || Math.abs(_v.y) > 0.9;
        if (off) {
          const a = Math.atan2(-_v.y, _v.x), ex = clamp(VIEW.W / 2 + Math.cos(a) * VIEW.W, 34, VIEW.W - 34), ey = clamp(VIEW.H / 2 + Math.sin(a) * VIEW.H, 130, VIEW.H - 110);
          elArrow.style.transform = `translate(${ex.toFixed(0)}px, ${ey.toFixed(0)}px) rotate(${a.toFixed(2)}rad)`;
        }
        if (elArrow.hidden === off) elArrow.hidden = !off;
      }
    }
  }

  // ---- Size: renderer, camera distance and what the camera sees on the ground ----
  function resize() {
    const W = Math.max(1, root.clientWidth || window.innerWidth), H = Math.max(1, root.clientHeight || window.innerHeight);
    VIEW.W = W; VIEW.H = H;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
    const asp = W / H, th = T.cam_tilt * Math.PI / 180, hf = T.cam_fov * Math.PI / 360, tan = Math.tan(hf);
    camera.fov = T.cam_fov; camera.aspect = asp; camera.updateProjectionMatrix();
    camera.rotation.set(-th, 0, 0);
    const view = asp < 1 ? T.view * T.view_portrait : T.view;
    const d = asp < 1 ? view / 2 / (tan * asp) : view * 0.9 / 2 / tan;
    VIEW.dist = d; VIEW.sin = Math.sin(th); VIEW.cos = Math.cos(th);
    const h = d * VIEW.sin, back = d * VIEW.cos, lo = Math.max(0.15, th - hf), hi = Math.min(Math.PI / 2 - 0.01, th + hf);
    const far = h / Math.tan(lo) - back, nearZ = back - h / Math.tan(hi), halfW = (h / Math.sin(lo)) * Math.cos(hf) * tan * asp;
    VIEW.rx = Math.max(480, halfW + 70); VIEW.rn = Math.max(480, far + 80); VIEW.rs = Math.max(480, nearZ + 130);
    VIEW.cull = Math.hypot(halfW, far) + 220; VIEW.hw = d * tan * asp; VIEW.far = far; VIEW.near = nearZ;
    VIEW.txt = clamp(d / 800, 1, 1.25); // damage numbers keep a readable size when the camera is far (portrait)
    dirty = true;
  }

  // ---- End of a run ----
  function showOver(win) {
    const m = SAVE.mode, b = SAVE.best[m];
    submitScore(G.score);
    let rec = false;
    if (G.score > b.score) { b.score = G.score; rec = true; }
    if (G.t > b.time) b.time = Math.floor(G.t);
    if (G.level > b.level) b.level = G.level;
    if (win && !G.endless) SAVE.wins++;
    persist();
    $('.vp3-overt').textContent = win ? '¡Salvaste la plaza!' : G.won ? '¡Gran partida!' : '¡Te atraparon!';
    $('.vp3-overimg').src = win ? AS + 'pumocman/pizza_entera.webp' : AS + 'home/purple_hero.webp';
    $('.vp3-over').classList.toggle('win', !!win);
    $('.vp3-rec').hidden = !rec;
    $('.vp3-stats').innerHTML = `<div><b>${G.score}</b><span>puntos</span></div><div><b>${fmt(G.t)}</b><span>tiempo</span></div>` +
      `<div><b>${G.level}</b><span>nivel</span></div><div><b>${G.kills}</b><span>verduras</span></div>` +
      `<p>${ARENAS[arenaId].icon} ${ARENAS[arenaId].name} · Récord ${m === 'peques' ? 'Peques' : 'Normal'}: <b>${b.score}</b> pts · ${fmt(b.time)}</p>`;
    // Build summary: every ingredient taken, its level, and the fusions
    const own = UPS.filter(u => lvOf(u.id) > 0);
    let h = '<h3>Tu pizza</h3>';
    const fus = FUS.filter(f => P.fus[f.id]);
    if (fus.length) h += `<div class="vp3-sfz">${fus.map(f => `<span>\uE662 ${f.name}</span>`).join('')}</div>`;
    h += own.length ? `<div class="vp3-sing">${own.map(u => `<span class="${u.max < 99 && lvOf(u.id) >= u.max ? 'mx' : ''}" title="${u.name}"><img src="${ICON(u.id)}" alt="${u.name}"><b>${u.max < 99 && lvOf(u.id) >= u.max ? 'MÁX' : (u.max < 99 ? 'Nv ' : '×') + lvOf(u.id)}</b></span>`).join('')}</div>` : '<p>Sin ingredientes esta vez.</p>';
    h += `<p>\uE688 ${G.dashes} impulso${G.dashes === 1 ? '' : 's'}${fus.length ? '' : ' · Lleva dos ingredientes al máximo para fusionarlos'}</p>`;
    $('.vp3-sum').innerHTML = h;
    $('[data-a="cont"]').hidden = !win;
    show('over');
  }
  function goTitle() {
    for (const c of root.querySelectorAll('[data-a="mode"]')) c.classList.toggle('on', c.dataset.m === SAVE.mode);
    for (const c of root.querySelectorAll('[data-a="arena"]')) c.classList.toggle('on', c.dataset.k === SAVE.arena);
    const b = SAVE.best[SAVE.mode];
    $('.vp3-best').textContent = b.score ? `Récord: ${b.score} pts · ${fmt(b.time)}${SAVE.wins ? ` · \uE697 ${SAVE.wins}` : ''}` : '';
    const mins = T.duration / 60;
    $('.vp3-dur').textContent = mins >= 1 && Number.isInteger(mins) ? `${mins} minuto${mins > 1 ? 's' : ''}` : `${T.duration} segundos`;
    if (state !== 'help') {
      resetPools(); P.lv = {}; P.fus = {}; G.phase = 'fight'; G.hurtFx = 0; G.flash = 0; G.shake = 0; recompute(); P.inv = 0;
      if (arenaId !== SAVE.arena || G.arena !== T.arena) buildArena(SAVE.arena);
      placePumo();
    }
    show('title');
  }

  // ---- Buttons ----
  on(root, 'click', e => {
    const c = e.target.closest('[data-pick]'); if (c) { pick(+c.dataset.pick); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    ac(); const a = b.dataset.a;
    if (a !== 'mute') sfx.click();
    if (a === 'play' || a === 'again') startRun();
    else if (a === 'help') show('help');
    else if (a === 'back') goTitle();
    else if (a === 'mode') { SAVE.mode = b.dataset.m; persist(); goTitle(); }
    else if (a === 'arena') { SAVE.arena = b.dataset.k; persist(); goTitle(); }
    else if (a === 'mute') { setMuted(!SAVE.muted); sfx.click(); }
    else if (a === 'games') nav.go('/juegos');
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'menu') goTitle();
    else if (a === 'cont') { G.endless = true; G.phase = 'fight'; G.nextBoss = G.t + T.endless_boss_every; P.inv = 1.5; show('play'); banner('∞ ¡Modo infinito!', 2000); last = 0; }
  });

  // ---- Loop (stops while the tab is hidden) ----
  let last = 0;
  /** One frame: simulate dt seconds if playing, then draw if anything moves or changed. */
  function tick(dt) {
    time += dt;
    if (state === 'play') update(dt);
    if (state === 'play' || state === 'title' || dirty) { dirty = false; sync(dt); renderer.render(scene, camera); }
  }
  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0; last = now;
    if (!dbg.hold) tick(dt);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  const dbg = { autoPause: !DEBUG, hold: false }; // test switches: hold = only step() advances the game
  on(document, 'visibilitychange', () => {
    if (document.hidden) { persist(); if (dbg.autoPause) { if (state === 'play') pause(); stop(); } }
    else start();
  });
  const ro = new ResizeObserver(resize); ro.observe(root);
  on(window, 'resize', resize);

  setMuted(SAVE.muted);
  resize();
  buildArena(SAVE.arena);
  goTitle();
  start();

  if (DEBUG) {
    // Test handle (only with ?debug=1): step the simulation by hand when the tab is throttled.
    window.__vp3 = {
      CONFIG, G, P, E, GM, ST, SAVE, VIEW, FUS, UPS, dbg, renderer, scene, camera, keys, joy,
      get state() { return state; }, get arena() { return arenaId; }, get running() { return !!raf; }, get choices() { return choices.map(c => c.id); },
      start: startRun, title: goTitle, pause, resume, pick: i => pick(i, true), spawn, spawnBoss, ring, resize,
      /** Runs n simulation steps of dt seconds, then draws one frame. */
      step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) { time += dt; if (state === 'play') update(dt); } dirty = false; sync(dt); renderer.render(scene, camera); return state; },
      /** Sets a power-up level (and fuses what is ready). */
      give(id, lv) { P.lv[id] = lv === undefined ? lvOf(id) + 1 : lv; recompute(); checkFusions(); renderBuild(); updateHearts(); },
      dash() { dashAsk = true; },
      /** Milliseconds per frame (update + sync + draw, GPU flushed) over n frames. */
      bench(n = 120, dt = 1 / 60) {
        const gl = renderer.getContext(), px = new Uint8Array(4); let worst = 0; const t0 = performance.now();
        for (let i = 0; i < n; i++) { const a = performance.now(); time += dt; if (state === 'play') update(dt); sync(dt); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); worst = Math.max(worst, performance.now() - a); }
        return { avg: +((performance.now() - t0) / n).toFixed(2), worst: +worst.toFixed(2), alive: G.alive, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, state };
      },
      shot(q = 0.85) { dirty = false; sync(0); renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
    };
  }

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
    arenaDisp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__vp3 && window.__vp3.renderer === renderer) delete window.__vp3;
    root.innerHTML = '';
  };
}
