// @ts-nocheck -- self-contained canvas engine, loosely typed on purpose.
// Veggie vs Pizza: arena survival. Pumo walks around the pizza plaza and throws slices by himself at
// the nearest grumpy veggie. Veggies drop gems; each level-up offers 3 ingredient power-ups.
// Survive CONFIG.duration seconds, then beat the Gran Coliflor.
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
const PIZZA_CARD = { id: 'pizza', name: 'Pizza entera', max: 99, txt: ['Cura 1 corazón y +300 puntos', 'Cura 1 corazón y +300 puntos'] };
const ING_IDS = ['queso', 'tomate', 'pina', 'pimiento_rojo', 'bacon', 'aceituna_negra', 'champinon', 'jamon', 'huevo',
  'pimiento_verde', 'pepperoni', 'cebolla', 'atun', 'chile', 'roquefort', 'albahaca'];

/** Veggie kinds: 0 brócoli, 1 zanahoria, 2 berenjena, 3 mini coliflor, 4 Gran Coliflor (boss). */
const VT = [
  { img: 'broccoli', hp: 'broccoli_hp', spd: 'broccoli_speed', r: 22, h: 62, xp: 1, pts: 10, color: '#4caf32' },
  { img: 'carrot', hp: 'carrot_hp', spd: 'carrot_speed', r: 18, h: 60, xp: 1, pts: 8, color: '#ff8a1c' },
  { img: 'eggplant', hp: 'eggplant_hp', spd: 'eggplant_speed', r: 28, h: 74, xp: 3, pts: 25, color: '#8a4dff' },
  { img: 'cauliflower', hp: 'elite_hp', spd: null, r: 36, h: 92, xp: 12, pts: 100, color: '#f3ead2' },
  { img: 'cauliflower', hp: 'boss_hp', spd: null, r: 92, h: 236, xp: 0, pts: 2000, color: '#f3ead2' },
];

const MARKUP = `
<canvas class="vp-cv" aria-label="Plaza de la pizza"></canvas>
<div class="vp-hud" hidden>
  <div class="vp-top">
    <div class="vp-hearts" aria-label="Corazones"></div>
    <div class="vp-time"><small>¡Aguanta!</small><b>5:00</b></div>
    <div class="vp-right"><span class="vp-score">0</span><button class="vp-mini" data-a="pause" aria-label="Pausa">❚❚</button></div>
  </div>
  <div class="vp-xp"><i></i><b>Nv 1</b></div>
  <div class="vp-boss" hidden><span>Gran Coliflor</span><i></i></div>
</div>
<div class="vp-banner"></div>

<section class="vp-scr vp-title on">
  <div class="vp-bg"></div>
  <button class="vp-corner vp-left" data-a="games" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="vp-corner vp-rightc" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="vp-wrap">
    <img class="vp-cover" src="${AS}catalog/desktop/veggie_vs_pizza.webp" alt="Veggie vs Pizza">
    <h1 class="vp-logo">Veggie <i>vs</i> <b>Pizza</b></h1>
    <p class="vp-tag">¡Las verduras gruñonas invaden la plaza! Tú mueve a Pumo: él lanza pizza solito.</p>
    <div class="vp-modes" role="group" aria-label="Modo">
      <button class="vp-chip" data-a="mode" data-m="peques">\uE63B Peques</button>
      <button class="vp-chip" data-a="mode" data-m="normal">\uE68F Normal</button>
    </div>
    <div class="vp-stack">
      <button class="vp-btn vp-go" data-a="play">\uE675 Jugar</button>
      <button class="vp-btn vp-ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="vp-best"></p>
  </div>
</section>

<section class="vp-scr vp-help">
  <div class="vp-bg"></div>
  <div class="vp-wrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="vp-steps">
      <li><span class="vp-pic"><img src="${AS}home/purple_hero.webp" alt=""><em>\uE648</em></span><p><b>Muévete.</b> Arrastra el dedo o usa las flechas / WASD.</p></li>
      <li><span class="vp-pic"><img src="${AS}pumocman/porcion.webp" alt=""></span><p><b>Pumo lanza pizza solo</b> a la verdura más cercana.</p></li>
      <li><span class="vp-pic"><span class="vp-gem"></span><span class="vp-gem b"></span></span><p><b>Recoge las gemas</b> que sueltan las verduras.</p></li>
      <li><span class="vp-pic vp-three"><img src="${ICON('pepperoni')}" alt=""><img src="${ICON('chile')}" alt=""><img src="${ICON('aceituna_negra')}" alt=""></span><p><b>¡Sube de nivel!</b> Elige un ingrediente: cada uno da un poder.</p></li>
      <li><span class="vp-pic"><img src="${AS}home/cauliflower.webp" alt=""></span><p><b>Aguanta <span class="vp-dur">5 minutos</span></b> y vence a la <b>Gran Coliflor</b>.</p></li>
    </ol>
    <button class="vp-btn vp-go" data-a="back">¡Entendido!</button>
  </div>
</section>

<section class="vp-scr vp-pause vp-dim">
  <div class="vp-box">
    <h2>Pausa</h2>
    <div class="vp-stack">
      <button class="vp-btn vp-go" data-a="resume">\uE675 Seguir</button>
      <button class="vp-btn vp-ghost" data-a="mute" aria-label="Sonido">\uE699</button>
      <button class="vp-btn vp-ghost" data-a="menu">Menú</button>
    </div>
  </div>
</section>

<section class="vp-scr vp-level vp-dim">
  <div class="vp-lvwrap">
    <h2 class="vp-lvt">¡Nivel 2!</h2>
    <p class="vp-lvs">Elige un ingrediente</p>
    <div class="vp-cards"></div>
  </div>
</section>

<section class="vp-scr vp-over vp-dim">
  <div class="vp-box">
    <img class="vp-overimg" src="${AS}home/purple_hero.webp" alt="">
    <h2 class="vp-overt">¡Te atraparon!</h2>
    <p class="vp-rec" hidden>\uE697 ¡Nuevo récord!</p>
    <div class="vp-stats"></div>
    <div class="vp-stack">
      <button class="vp-btn vp-go" data-a="again">\uE678 Otra vez</button>
      <button class="vp-btn vp-red" data-a="cont" hidden>∞ Seguir jugando</button>
      <button class="vp-btn vp-ghost" data-a="menu">Menú</button>
    </div>
  </div>
</section>
`;

/**
 * Mounts Veggie vs Pizza into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, sound and every listener, and empties root.
 */
export function mount(root: HTMLElement, nav: { go(path: string): void }, _opts?: Record<string, unknown>) {
  root.innerHTML = MARKUP;
  let alive = true, raf = 0;
  const offs = [], timers = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o?) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  /** setTimeout that the cleanup clears. */
  const later = (fn, ms) => { const id = setTimeout(() => { if (alive) fn(); }, ms); timers.push(id); return id; };
  const $ = s => root.querySelector(s);
  const T = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const params = new URLSearchParams(location.search);

  // ---- Randomness: gameplay through rng(), effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const baseSeed = +(params.get('seed') ?? CONFIG.seed) || 1;
  let rng = makeRng(baseSeed);
  const fx = makeRng(4242);

  // ---- Save ----
  function loadSave() {
    let s = null; try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* bad save */ }
    if (!s || s.v !== 1) s = { v: 1 };
    s.muted = !!s.muted; s.mode = s.mode === 'peques' ? 'peques' : 'normal'; s.wins = s.wins | 0; s.plays = s.plays | 0;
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
    dash: () => tone(180, 0.4, 'sawtooth', 0.15, 520),
    win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.6 : 0.15, 'triangle', 0.3, 0, i * 0.13)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.25, 0, i * 0.16)),
    banner: () => { tone(500, 0.12, 'square', 0.12); tone(750, 0.2, 'square', 0.12, 0, 0.1); },
  };
  function setMuted(m) { SAVE.muted = m; persist(); root.querySelectorAll('[data-a="mute"]').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; }); }

  // ---- Images: cached at a sensible size, plus a white silhouette for hit flashes ----
  const IM = {};
  function loadImg(key, src, maxDim, sil = false) {
    const o = { ok: false, c: null, sil: null, w: 1, h: 1 }; IM[key] = o;
    const im = new Image();
    im.onload = () => {
      if (!alive) return;
      const s = Math.min(1, maxDim / Math.max(im.width, im.height));
      const w = Math.max(1, Math.round(im.width * s)), h = Math.max(1, Math.round(im.height * s));
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
      o.c = c; o.w = w; o.h = h;
      if (sil) {
        const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d');
        g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); o.sil = k;
      }
      o.ok = true;
    };
    im.src = src;
  }
  loadImg('hero', AS + 'home/purple_hero.webp', 180, true);
  for (const v of ['broccoli', 'carrot', 'eggplant']) loadImg(v, AS + 'home/' + v + '.webp', 150, true);
  loadImg('cauliflower', AS + 'home/cauliflower.webp', 263, true);
  loadImg('slice', AS + 'pumocman/porcion.webp', 72);
  loadImg('heal', AS + 'home/pizza_slice_small.webp', 71);
  loadImg('pizza', AS + 'pumocman/pizza_entera.webp', 256);
  for (const id of ING_IDS) loadImg('i_' + id, ICON(id), 96);

  /** A small offscreen canvas drawn once. */
  function mk(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  const SHADOW = mk(64, 24, (g, w, h) => { const r = g.createRadialGradient(32, 12, 2, 32, 12, 32); r.addColorStop(0, 'rgba(40,10,60,.38)'); r.addColorStop(1, 'rgba(40,10,60,0)'); g.setTransform(1, 0, 0, 0.375, 0, 7.5); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const FIRE = mk(96, 96, g => { const r = g.createRadialGradient(48, 48, 4, 48, 48, 48); r.addColorStop(0, 'rgba(255,240,140,.95)'); r.addColorStop(0.35, 'rgba(255,140,30,.75)'); r.addColorStop(0.7, 'rgba(227,23,62,.35)'); r.addColorStop(1, 'rgba(227,23,62,0)'); g.fillStyle = r; g.fillRect(0, 0, 96, 96); });
  const GLOW = mk(96, 96, g => { const r = g.createRadialGradient(48, 48, 2, 48, 48, 48); r.addColorStop(0, 'rgba(255,240,170,.9)'); r.addColorStop(1, 'rgba(255,207,46,0)'); g.fillStyle = r; g.fillRect(0, 0, 96, 96); });
  function gemSprite(c1, c2) {
    return mk(44, 44, g => {
      const r = g.createRadialGradient(22, 22, 2, 22, 22, 22); r.addColorStop(0, c1 + 'aa'); r.addColorStop(1, c1 + '00'); g.fillStyle = r; g.fillRect(0, 0, 44, 44);
      g.beginPath(); g.moveTo(22, 7); g.lineTo(34, 20); g.lineTo(22, 37); g.lineTo(10, 20); g.closePath();
      const lg = g.createLinearGradient(10, 7, 34, 37); lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.35, c1); lg.addColorStop(1, c2);
      g.fillStyle = lg; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke();
      g.beginPath(); g.moveTo(15, 19); g.lineTo(22, 11); g.lineTo(24, 14); g.lineTo(18, 20); g.closePath(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill();
    });
  }
  const GEMS = [gemSprite('#3ddc84', '#0f8a4a'), gemSprite('#4aa8ff', '#2050c0'), gemSprite('#ff4a5c', '#a80a2a')];
  const TILE = mk(240, 240, (g) => {
    g.fillStyle = '#f6d9a8'; g.fillRect(0, 0, 240, 240);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      g.fillStyle = (x + y) % 2 ? '#ffe9c6' : '#fff3dd'; g.fillRect(x * 120 + 3, y * 120 + 3, 114, 114);
      g.fillStyle = 'rgba(227,23,62,.06)'; g.beginPath(); g.arc(x * 120 + 60, y * 120 + 60, 18, 0, TAU); g.fill();
    }
  });

  // ---- DOM ----
  const cv = $('.vp-cv'), ctx = cv.getContext('2d');
  const PATTERN = ctx.createPattern(TILE, 'repeat');
  const hud = $('.vp-hud'), elHearts = $('.vp-hearts'), elTime = $('.vp-time b'), elTimeS = $('.vp-time small'),
    elScore = $('.vp-score'), elXp = $('.vp-xp i'), elLv = $('.vp-xp b'), elBoss = $('.vp-boss'), elBossBar = $('.vp-boss i'),
    elBanner = $('.vp-banner');
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  let state = 'title';
  function show(name) {
    state = name;
    root.querySelectorAll('.vp-scr').forEach(s => s.classList.toggle('on', s.classList.contains('vp-' + name)));
    hud.hidden = !(name === 'play' || name === 'pause' || name === 'level');
  }
  let bannerT = 0;
  function banner(text, ms = 2200, big = false) {
    elBanner.textContent = text; elBanner.classList.remove('on', 'big'); void elBanner.offsetWidth;
    elBanner.classList.add('on'); if (big) elBanner.classList.add('big');
    clearTimeout(bannerT); bannerT = later(() => elBanner.classList.remove('on', 'big'), ms);
  }
  const fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const NUM = []; for (let i = 0; i < 1000; i++) NUM.push(String(i));

  // ---- Canvas size ----
  let CW = 1, CH = 1, DPR = 1, SC = 1;
  function resize() {
    CW = root.clientWidth || window.innerWidth; CH = root.clientHeight || window.innerHeight;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(CW * DPR); cv.height = Math.round(CH * DPR);
    SC = Math.min(CW, CH) / T.view;
  }
  resize();

  // ---- Pools (allocated once) ----
  const MAXE = 210, MAXP = 180, MAXG = 320, MAXPT = 600, MAXTX = 60, MAXF = 48, MAXH = 8;
  const E = Array.from({ length: MAXE }, () => ({ on: false, type: 0, x: 0, y: 0, hp: 0, max: 0, spd: 0, r: 0, fl: 0, kx: 0, ky: 0, olT: 0, fT: 0, hitId: 0, wob: 0, face: 1, slow: 0, st: 0, stT: 0, sumT: 0, dx: 0, dy: 0 }));
  const PR = Array.from({ length: MAXP }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, dmg: 0, r: 0, pierce: 0, id: 0, rot: 0 }));
  const GM = Array.from({ length: MAXG }, () => ({ on: false, x: 0, y: 0, val: 1, mag: false, v: 0, t: 0 }));
  const PT = Array.from({ length: MAXPT }, () => ({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, size: 3, color: '#fff', kind: 0, rot: 0 }));
  const TX = Array.from({ length: MAXTX }, () => ({ life: 0, x: 0, y: 0, s: '', color: '#fff', size: 18 }));
  const FP = Array.from({ length: MAXF }, () => ({ life: 0, max: 1, x: 0, y: 0, r: 36 }));
  const HP = Array.from({ length: MAXH }, () => ({ on: false, x: 0, y: 0, t: 0 }));
  let ptI = 0, txI = 0, fpI = 0, projSerial = 0;
  const CELL = 80; let GW = 1, head = new Int32Array(1); const nxt = new Int32Array(MAXE); const near = new Int32Array(MAXE);

  // ---- Run state ----
  const P = { x: 0, y: 0, hp: 5, max: 5, inv: 0, face: 1, walk: 0, mx: 0, my: 0, lv: {}, spin: 0 };
  const ST = { count: 1, cd: 1, dmg: 10, size: 1, pierce: 0, olives: 0, oliveDmg: 0, fire: 0, fireLife: 0, auraR: 0, auraSlow: 0, pulseCd: 0, pulseDmg: 0, pulseR: 0, speed: 230, magnet: 95 };
  const G = { t: 0, kills: 0, score: 0, level: 1, xp: 0, need: 5, spawnAcc: 0, throwT: 0, fireT: 0, pulseT: 0, olA: 0, boss: null, bossN: 0, nextBoss: 0, endless: false, won: false, phase: 'fight', endT: 0, lvDelay: 0, pending: 0, shake: 0, hurtFx: 0, flash: 0, camX: 0, camY: 0, eliteT: 0, events: 0, warned: false, confT: 0, kids: false, arena: 2000, alive: 0 };
  let stickers = [];

  const needFor = L => Math.round(T.xp_base + T.xp_step * (L - 1) + T.xp_quad * (L - 1) * (L - 1));

  /** Recomputes Pumo's stats from his power-up levels. */
  function recompute() {
    const L = P.lv, lv = id => L[id] | 0;
    ST.count = 1 + lv('pepperoni');
    ST.cd = T.throw_cd * Math.pow(0.84, lv('cebolla'));
    ST.dmg = T.slice_dmg * (1 + 0.3 * lv('tomate'));
    ST.size = 1 + 0.28 * lv('champinon');
    ST.pierce = lv('atun');
    ST.olives = lv('aceituna_negra'); ST.oliveDmg = T.olive_dmg * (1 + 0.15 * ST.olives);
    ST.fire = lv('chile') ? T.fire_dps * (1 + 0.45 * (lv('chile') - 1)) : 0; ST.fireLife = 1.5 + 0.3 * lv('chile');
    ST.auraR = lv('queso') ? 95 + 25 * lv('queso') : 0; ST.auraSlow = Math.min(0.85, T.aura_slow + 0.07 * (lv('queso') - 1));
    ST.pulseCd = lv('roquefort') ? 4.6 - 0.5 * lv('roquefort') : 0; ST.pulseDmg = T.pulse_dmg * (1 + 0.35 * (lv('roquefort') - 1)); ST.pulseR = 150 + 22 * lv('roquefort');
    ST.speed = T.player_speed * (1 + 0.1 * lv('bacon'));
    ST.magnet = T.magnet * (1 + 0.55 * lv('pina'));
    P.max = (G.kids ? T.hearts_kids : T.hearts) + lv('huevo');
  }

  function startRun() {
    SAVE.plays++; persist();
    rng = makeRng(baseSeed * 1000 + SAVE.plays);
    G.kids = SAVE.mode === 'peques';
    G.arena = T.arena; GW = Math.ceil(G.arena / CELL); head = new Int32Array(GW * GW);
    for (const e of E) e.on = false; for (const p of PR) p.on = false; for (const g of GM) g.on = false;
    for (const p of PT) p.life = 0; for (const t of TX) t.life = 0; for (const f of FP) f.life = 0; for (const h of HP) h.on = false;
    Object.assign(G, { t: 0, kills: 0, score: 0, level: 1, xp: 0, need: needFor(1), spawnAcc: 0, throwT: 0.4, fireT: 0, pulseT: 2, olA: 0, boss: null, bossN: 0, nextBoss: 0, endless: false, won: false, phase: 'fight', endT: 0, lvDelay: 0, pending: 0, shake: 0, hurtFx: 0, flash: 0, eliteT: 0, events: 0, warned: false, confT: 0, alive: 0 });
    P.lv = {}; recompute(); P.hp = P.max; P.x = G.arena / 2; P.y = G.arena / 2 + 240; P.inv = 1; P.face = 1; P.spin = 0;
    G.camX = P.x; G.camY = P.y;
    stickers = []; const sr = makeRng(77);
    for (let i = 0; i < 22; i++) stickers.push({ id: 'i_' + ING_IDS[i % ING_IDS.length], x: 120 + sr() * (G.arena - 240), y: 120 + sr() * (G.arena - 240), r: sr() * TAU });
    keys.clear(); joy.on = false;
    updateHearts(); hudCache.t = ''; hudCache.s = -1; hudCache.l = -1; hudCache.x = -1; elBoss.hidden = true;
    show('play');
    banner(coarse ? '\uE648 Arrastra el dedo para moverte' : 'Muévete con ← ↑ → ↓ o WASD', 3200);
  }

  // ---- Spawning ----
  function freeEnemy() { for (let i = 0; i < MAXE; i++) if (!E[i].on) return E[i]; return null; }
  function spawnPos(out) {
    const vw = CW / SC, vh = CH / SC, R = Math.hypot(vw, vh) / 2 + 50, A = G.arena, m = 40;
    for (let k = 0; k < 6; k++) {
      const a = rng() * TAU, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R;
      if (x > m && x < A - m && y > m && y < A - m) { out.x = x; out.y = y; return; }
    }
    const a = rng() * TAU; out.x = Math.min(A - m, Math.max(m, P.x + Math.cos(a) * R)); out.y = Math.min(A - m, Math.max(m, P.y + Math.sin(a) * R));
  }
  function spawn(type, x?, y?) {
    if (type !== 4 && G.alive >= Math.min(T.max_enemies, MAXE - 2)) return null;
    const e = freeEnemy(); if (!e) return null;
    const d = VT[type], m = G.t / 60;
    e.on = true; e.type = type; e.r = d.r; e.fl = 0; e.kx = 0; e.ky = 0; e.olT = 0; e.fT = 0; e.hitId = 0; e.wob = rng() * TAU; e.slow = 0; e.st = 0; e.stT = 3; e.sumT = 5;
    let hp = T[d.hp];
    if (type === 4) hp *= (G.kids ? T.boss_kids_mult : 1) * Math.pow(1.6, G.bossN);
    else hp *= (1 + T.hp_ramp * m) * (G.kids ? 0.75 : 1);
    e.hp = e.max = hp;
    e.spd = d.spd ? T[d.spd] : (type === 3 ? 62 : 58);
    if (x === undefined) spawnPos(e); else { e.x = x; e.y = y; }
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
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, x = Math.min(G.arena - 30, Math.max(30, P.x + Math.cos(a) * rad)), y = Math.min(G.arena - 30, Math.max(30, P.y + Math.sin(a) * rad));
      spawn(type, x, y);
    }
  }
  function spawnBoss() {
    const b = spawn(4); if (!b) return;
    G.boss = b; G.bossN++;
    elBoss.hidden = false; banner(G.bossN > 1 ? '¡Vuelve la Gran Coliflor!' : '¡Llega la Gran Coliflor!', 2600, true);
    sfx.boss(); G.shake = Math.max(G.shake, 14);
  }

  // ---- Effects ----
  function part(x, y, vx, vy, life, size, color, kind = 0) {
    const p = PT[ptI]; ptI = (ptI + 1) % MAXPT;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.size = size; p.color = color; p.kind = kind; p.rot = fx() * TAU;
  }
  function burst(x, y, n, color, spd, size = 4, life = 0.5) {
    for (let i = 0; i < n; i++) { const a = fx() * TAU, s = spd * (0.4 + fx() * 0.8); part(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.6 + fx() * 0.6), size * (0.6 + fx() * 0.8), color); }
  }
  function text(x, y, s, color = '#fff', size = 18) {
    const t = TX[txI]; txI = (txI + 1) % MAXTX; t.x = x + (fx() - 0.5) * 14; t.y = y; t.s = s; t.color = color; t.size = size; t.life = 0.8;
  }
  const CONF = ['#e3173e', '#ffcf2e', '#8a4dff', '#3ddc84', '#4aa8ff', '#ff8a1c'];
  function confetti(n) {
    const vw = CW / SC; for (let i = 0; i < n; i++) part(G.camX + (fx() - 0.5) * vw, G.camY - CH / SC / 2 - 20 - fx() * 120, (fx() - 0.5) * 120, 80 + fx() * 160, 3.5, 7 + fx() * 6, CONF[i % CONF.length], 2);
  }
  function addShake(v) { G.shake = Math.min(24, G.shake + v); }

  // ---- Damage ----
  function hurt(e, dmg, nx, ny, kb) {
    if (!e.on) return;
    e.hp -= dmg; e.fl = 1;
    const res = e.type === 4 ? 0.06 : e.type === 3 ? 0.4 : 1;
    e.kx += nx * kb * res; e.ky += ny * kb * res;
    const dn = Math.round(dmg); text(e.x, e.y - e.r - 6, NUM[Math.min(999, dn)], dn >= 30 ? '#ffcf2e' : '#fff', dn >= 30 ? 22 : 17);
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
    const d = VT[e.type];
    burst(e.x, e.y, e.type >= 3 ? 26 : 10, d.color, e.type >= 3 ? 340 : 220, e.type >= 3 ? 7 : 5);
    burst(e.x, e.y, 4, '#ffffff', 160, 3, 0.35);
    if (!quiet) sfx.pop();
    G.kills++; G.score += d.pts;
    if (e.type === 4) { bossDown(e); return; }
    dropGem(e.x, e.y, d.xp, quiet);
    if (e.type === 3 || rng() < T.heal_drop) {
      for (const h of HP) if (!h.on) { h.on = true; h.x = e.x + 10; h.y = e.y; h.t = 0; break; }
    }
  }
  function bossDown(b) {
    G.boss = null; elBoss.hidden = true;
    addShake(22); G.flash = 1; sfx.win();
    burst(b.x, b.y, 70, '#ffcf2e', 520, 8, 0.9); burst(b.x, b.y, 50, '#f3ead2', 420, 9, 0.8);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; dropGem(b.x + Math.cos(a) * 60, b.y + Math.sin(a) * 60, 5, true); }
    text(b.x, b.y - 80, '+2000', '#ffcf2e', 34);
    if (!G.endless && !G.won) {
      G.won = true; G.phase = 'winning'; G.endT = 3; G.score += 1000 + P.hp * 200;
      for (const e of E) if (e.on) kill(e, true);
      banner('¡GANASTE!', 2800, true); confetti(90);
    } else {
      G.nextBoss = G.t + T.endless_boss_every;
    }
  }
  function hitPlayer(srcX, srcY) {
    if (P.inv > 0 || G.phase !== 'fight') return;
    P.hp--; P.inv = T.iframes; G.hurtFx = 1; addShake(12); sfx.hurt(); updateHearts();
    burst(P.x, P.y, 14, '#e3173e', 260, 5);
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
  on(window, 'keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    keys.add(k.length === 1 ? k.toLowerCase() : k);
    if (state === 'play' && (k === 'Escape' || k === 'p' || k === 'P')) { pause(); return; }
    if (state === 'pause' && (k === 'Escape' || k === 'p' || k === 'P' || k === 'Enter')) { resume(); return; }
    if (state === 'level') { const n = +k; if (n >= 1 && n <= 3) pick(n - 1); return; }
    if (k === 'm' || k === 'M') { setMuted(!SAVE.muted); return; }
    if (state === 'title' && (k === 'Enter' || k === ' ')) { ac(); sfx.click(); startRun(); return; }
    if (state === 'over' && (k === 'Enter' || k === ' ')) { ac(); sfx.click(); startRun(); }
  });
  on(window, 'keyup', e => { const k = e.key; keys.delete(k.length === 1 ? k.toLowerCase() : k); });
  on(window, 'blur', () => { keys.clear(); joy.on = false; });
  on(cv, 'pointerdown', e => {
    ac(); if (state !== 'play') return;
    joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = e.clientX; joy.oy = joy.y = e.clientY;
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
  });
  on(cv, 'pointermove', e => { if (!joy.on || e.pointerId !== joy.id) return; joy.x = e.clientX; joy.y = e.clientY; });
  const joyEnd = e => { if (e.pointerId === joy.id) joy.on = false; };
  on(cv, 'pointerup', joyEnd); on(cv, 'pointercancel', joyEnd);
  on(cv, 'contextmenu', e => e.preventDefault());
  on(window, 'resize', resize);
  on(document, 'visibilitychange', () => { if (document.hidden) { if (state === 'play') pause(); persist(); } });

  function pause() { if (state !== 'play') return; show('pause'); joy.on = false; keys.clear(); }
  function resume() { show('play'); last = performance.now(); }

  // ---- Level-up ----
  let choices = [], lvOpenAt = 0;
  function buildChoices() {
    const pool = UPS.filter(u => (P.lv[u.id] | 0) < u.max && (u.id !== 'albahaca' || P.hp < P.max));
    choices = [];
    while (choices.length < 3 && pool.length) {
      let tot = 0; for (const u of pool) tot += (P.lv[u.id] ? 1.35 : 1) * (u.id === 'albahaca' ? 0.6 : 1);
      let r = rng() * tot, k = 0;
      for (; k < pool.length - 1; k++) { r -= (P.lv[pool[k].id] ? 1.35 : 1) * (pool[k].id === 'albahaca' ? 0.6 : 1); if (r <= 0) break; }
      choices.push(pool[k]); pool.splice(k, 1);
    }
    while (choices.length < 3) choices.push(PIZZA_CARD);
    $('.vp-lvt').textContent = '¡Nivel ' + (G.level - G.pending + 1) + '!';
    $('.vp-cards').innerHTML = choices.map((u, i) => {
      const lv = P.lv[u.id] | 0, isMax = u.max < 99;
      const stars = isMax ? Array.from({ length: u.max }, (_, s) => `<i class="${s <= lv ? 'f' : ''}${s === lv ? ' n' : ''}"></i>`).join('') : '';
      const src = u.id === 'pizza' ? AS + 'pumocman/pizza_entera.webp' : ICON(u.id);
      return `<button class="vp-card" data-pick="${i}"><span class="vp-ci"><img src="${src}" alt=""></span><span class="vp-ct"><b>${u.name}</b>` +
        `<em>${u.txt[lv ? 1 : 0]}</em><span class="vp-stars">${lv ? '' : '<u>¡NUEVO!</u>'}${stars}</span></span><kbd>${i + 1}</kbd></button>`;
    }).join('');
  }
  function openLevel() {
    joy.on = false; keys.clear();
    buildChoices(); show('level'); lvOpenAt = performance.now();
  }
  function pick(i) {
    if (state !== 'level' || performance.now() - lvOpenAt < 380) return;
    const u = choices[i]; if (!u) return;
    sfx.pick();
    if (u.id === 'albahaca') { P.hp = Math.min(P.max, P.hp + 2); P.lv.albahaca = (P.lv.albahaca | 0) + 1; }
    else if (u.id === 'pizza') { P.hp = Math.min(P.max, P.hp + 1); G.score += 300; }
    else { P.lv[u.id] = (P.lv[u.id] | 0) + 1; if (u.id === 'huevo') P.hp++; }
    recompute(); updateHearts();
    text(P.x, P.y - 60, u.name + '!', '#ffcf2e', 24);
    burst(P.x, P.y, 20, '#ffcf2e', 300, 5);
    G.pending--;
    if (G.pending > 0) { buildChoices(); lvOpenAt = performance.now(); return; }
    P.inv = Math.max(P.inv, 0.8);
    show('play'); last = performance.now();
  }

  // ---- HUD ----
  const hudCache = { t: '', s: -1, l: -1, x: -1, b: -1, hp: -1, max: -1 };
  function updateHearts() {
    if (hudCache.hp === P.hp && hudCache.max === P.max) return;
    hudCache.hp = P.hp; hudCache.max = P.max;
    let h = ''; for (let i = 0; i < P.max; i++) h += `<i class="${i < P.hp ? 'f' : ''}"></i>`;
    elHearts.innerHTML = h;
    elHearts.classList.remove('hit'); void elHearts.offsetWidth; elHearts.classList.add('hit');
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
  }

  // ---- Update ----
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
    P.x = Math.min(A - 30, Math.max(30, P.x + mx * ST.speed * dt)); P.y = Math.min(A - 30, Math.max(30, P.y + my * ST.speed * dt));
    if (mx) P.face = mx < 0 ? -1 : 1;
    P.walk += (mx || my ? 12 : 3) * dt; if (P.inv > 0) P.inv -= dt;
    if (G.phase === 'dying') P.spin += rdt * 9;

    // Camera
    const vw = CW / SC, vh = CH / SC, k = 1 - Math.exp(-dt * 8);
    G.camX += (P.x - G.camX) * k; G.camY += (P.y - G.camY) * k;
    const mgn = 90; // show the fence and a little night beyond it
    G.camX = vw >= A + mgn * 2 ? A / 2 : Math.min(A + mgn - vw / 2, Math.max(vw / 2 - mgn, G.camX));
    G.camY = vh >= A + mgn * 2 ? A / 2 : Math.min(A + mgn - vh / 2, Math.max(vh / 2 - mgn, G.camY));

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
    const despawn = Math.hypot(vw, vh) * 0.85 + 200;
    const spdMul = T.enemy_speed * (G.kids ? T.kids_speed : 1);
    for (let i = 0; i < MAXE; i++) {
      const e = E[i]; if (!e.on) continue;
      let dx = P.x - e.x, dy = P.y - e.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      let sp = e.spd * spdMul;
      e.slow = 0;
      if (ST.auraR && d < ST.auraR + e.r) { sp *= 1 - ST.auraSlow * (e.type === 4 ? 0.4 : 1); e.slow = 1; }
      if (e.type === 4) {
        e.stT -= dt;
        if (e.st === 0) { e.dx = dx; e.dy = dy; if (e.stT <= 0) { e.st = 1; e.stT = 0.9; sfx.dash(); } }
        else if (e.st === 1) { sp = 0; e.dx = dx; e.dy = dy; if (e.stT <= 0) { e.st = 2; e.stT = 0.85; addShake(6); } }
        else { sp = 430 * (G.kids ? 0.75 : 1); if (e.stT <= 0) { e.st = 0; e.stT = 3 + rng() * 1.5; } }
        e.x += e.dx * sp * dt; e.y += e.dy * sp * dt;
        e.sumT -= dt; if (e.sumT <= 0) { e.sumT = G.kids ? 9 : 6.5; for (let s = 0; s < 6; s++) { const a = s / 6 * TAU; spawn(s % 2 ? 1 : 0, Math.min(A - 30, Math.max(30, e.x + Math.cos(a) * 130)), Math.min(A - 30, Math.max(30, e.y + Math.sin(a) * 130))); } }
      } else {
        e.x += dx * sp * dt; e.y += dy * sp * dt;
        if (d > despawn) spawnPos(e);
      }
      e.x += e.kx * dt; e.y += e.ky * dt; const kd = Math.min(1, dt * 7); e.kx -= e.kx * kd; e.ky -= e.ky * kd;
      if (e.x < e.r) e.x = e.r; else if (e.x > A - e.r) e.x = A - e.r;
      if (e.y < e.r) e.y = e.r; else if (e.y > A - e.r) e.y = A - e.r;
      if (Math.abs(dx) > 0.2) e.face = dx < 0 ? -1 : 1;
      e.wob += dt * (6 + sp * 0.04);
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

    // Contact damage
    if (G.phase === 'fight' && P.inv <= 0) {
      const n = query(P.x, P.y);
      for (let q = 0; q < n; q++) { const e = E[near[q]]; const dx = e.x - P.x, dy = e.y - P.y, rr = e.r + 22; if (dx * dx + dy * dy < rr * rr) { hitPlayer(e.x, e.y); break; } }
      if (boss && P.inv <= 0) { const dx = boss.x - P.x, dy = boss.y - P.y, rr = boss.r * 0.8 + 22; if (dx * dx + dy * dy < rr * rr) hitPlayer(boss.x, boss.y); }
    }

    // Throwing
    if (G.phase === 'fight') {
      G.throwT -= dt;
      if (G.throwT <= 0) {
        let best = null, bd = T.throw_range * T.throw_range;
        for (let i = 0; i < MAXE; i++) { const e = E[i]; if (!e.on) continue; const dx = e.x - P.x, dy = e.y - P.y, d2 = dx * dx + dy * dy - (e.type === 4 ? 8000 : 0); if (d2 < bd) { bd = d2; best = e; } }
        if (best) {
          const base = Math.atan2(best.y - P.y, best.x - P.x), n = ST.count, spread = Math.min(0.2, 1.3 / n);
          for (let s = 0; s < n; s++) {
            let p = null; for (let q = 0; q < MAXP; q++) if (!PR[q].on) { p = PR[q]; break; }
            if (!p) break;
            const a = base + (s - (n - 1) / 2) * spread;
            p.on = true; p.x = P.x; p.y = P.y - 10; p.vx = Math.cos(a) * T.slice_speed; p.vy = Math.sin(a) * T.slice_speed;
            p.life = T.slice_life; p.dmg = ST.dmg; p.r = 15 * ST.size; p.pierce = ST.pierce; p.id = ++projSerial; p.rot = a;
          }
          sfx.toss(); G.throwT = ST.cd;
        } else G.throwT = 0;
      }
    }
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
          e.hitId = p.id; hurt(e, p.dmg, p.vx / sp, p.vy / sp, 260); burst(p.x, p.y, 3, '#ffcf2e', 140, 3, 0.25);
          if (--p.pierce < 0) p.on = false;
        }
      }
      if (p.on && boss && boss.on && boss.hitId !== p.id) {
        const dx = boss.x - p.x, dy = boss.y - p.y, rr = boss.r * 0.85 + p.r;
        if (dx * dx + dy * dy < rr * rr) { boss.hitId = p.id; hurt(boss, p.dmg, 0, 0, 0); burst(p.x, p.y, 4, '#ffcf2e', 160, 3, 0.25); if (--p.pierce < 0) p.on = false; }
      }
    }
    // Chile: fire trail
    if (ST.fire && G.phase === 'fight') {
      G.fireT -= dt;
      if (G.fireT <= 0) { G.fireT = 0.2; const f = FP[fpI]; fpI = (fpI + 1) % MAXF; f.x = P.x + (fx() - 0.5) * 10; f.y = P.y + 18; f.life = f.max = ST.fireLife; f.r = 34 + 3 * (P.lv.chile | 0); }
    }
    for (let i = 0; i < MAXF; i++) {
      const f = FP[i]; if (f.life <= 0) continue; f.life -= dt; if (f.life <= 0) continue;
      const n = query(f.x, f.y);
      for (let q = 0; q < n; q++) { const e = E[near[q]]; if (!e.on || e.fT > 0) continue; const dx = e.x - f.x, dy = e.y - f.y, rr = e.r + f.r; if (dx * dx + dy * dy < rr * rr) { e.fT = 0.4; hurt(e, ST.fire * 0.4, 0, 0, 0); } }
      if (boss && boss.on && boss.fT <= 0) { const dx = boss.x - f.x, dy = boss.y - f.y, rr = boss.r * 0.8 + f.r; if (dx * dx + dy * dy < rr * rr) { boss.fT = 0.4; hurt(boss, ST.fire * 0.4, 0, 0, 0); } }
    }
    // Aceituna: orbiting olives
    if (ST.olives) {
      G.olA += dt * 3.3; const R = 88 + 4 * ST.olives;
      for (let o = 0; o < ST.olives; o++) {
        const a = G.olA + (o / ST.olives) * TAU, ox = P.x + Math.cos(a) * R, oy = P.y + Math.sin(a) * R;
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
        part(P.x, P.y, 0, 0, 0.5, R, '#c9b8ff', 1);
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
          part(g.x, g.y, 0, -40, 0.3, 6, g.val >= 10 ? '#ff4a5c' : g.val >= 3 ? '#4aa8ff' : '#3ddc84');
        }
      }
    }
    // Healing slices
    for (const h of HP) {
      if (!h.on) continue; h.t += dt;
      const dx = P.x - h.x, dy = P.y - h.y;
      if (dx * dx + dy * dy < 44 * 44) {
        h.on = false; if (P.hp < P.max) { P.hp++; updateHearts(); } else G.score += 100;
        sfx.heal(); text(P.x, P.y - 50, '+\uE655', '#ff4a5c', 26); burst(P.x, P.y, 16, '#ff4a5c', 220, 5);
      } else if (h.t > 25) h.on = false;
    }
    // Level-ups (a short slow-motion burst, then the cards)
    if (G.phase === 'fight' && G.xp >= G.need) {
      while (G.xp >= G.need) { G.xp -= G.need; G.level++; G.need = needFor(G.level); G.pending++; }
      if (G.lvDelay <= 0) {
        G.lvDelay = 0.45; sfx.level(); G.flash = 0.6;
        part(P.x, P.y, 0, 0, 0.6, 220, '#ffcf2e', 1); burst(P.x, P.y, 40, '#ffcf2e', 420, 6, 0.7); burst(P.x, P.y, 16, '#8a4dff', 300, 5, 0.6);
        text(P.x, P.y - 70, '¡NIVEL!', '#ffcf2e', 30);
      }
    }
    // Particles and floating text
    for (let i = 0; i < MAXPT; i++) {
      const p = PT[i]; if (p.life <= 0) continue; p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 2) { p.vx *= 0.99; p.rot += dt * 8; } else { p.vx *= 0.92; p.vy *= 0.92; }
    }
    for (let i = 0; i < MAXTX; i++) { const t = TX[i]; if (t.life > 0) { t.life -= rdt; t.y -= 40 * rdt; } }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - rdt * 40);
    if (G.hurtFx > 0) G.hurtFx -= rdt * 2.2; if (G.flash > 0) G.flash -= rdt * 2.5;
    updateHud();
  }

  // ---- Render ----
  const DASH = [46, 46], NODASH = [];
  function spr(o, x, y, h, flip, flash, sq) {
    const w = h * o.w / o.h;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * (1 + sq), 1 - sq);
    ctx.drawImage(o.c, -w / 2, -h / 2, w, h);
    if (flash > 0 && o.sil) { ctx.globalAlpha = Math.min(1, flash); ctx.drawImage(o.sil, -w / 2, -h / 2, w, h); }
    ctx.restore();
  }
  function render() {
    const A = G.arena;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1;
    ctx.fillStyle = '#1b0848'; ctx.fillRect(0, 0, CW, CH);
    const sh = G.shake * T.shake, shx = (fx() - 0.5) * sh, shy = (fx() - 0.5) * sh;
    const s = SC, cx = G.camX + shx / s, cy = G.camY + shy / s;
    const vl = cx - CW / 2 / s, vt = cy - CH / 2 / s, vr = vl + CW / s, vb = vt + CH / s;
    ctx.setTransform(DPR * s, 0, 0, DPR * s, DPR * (CW / 2 - cx * s), DPR * (CH / 2 - cy * s));
    // floor
    const fl = Math.max(0, vl), ft = Math.max(0, vt), fr = Math.min(A, vr), fb = Math.min(A, vb);
    if (fr > fl && fb > ft) { ctx.fillStyle = PATTERN; ctx.fillRect(fl, ft, fr - fl, fb - ft); }
    ctx.globalAlpha = 0.2;
    for (const st of stickers) { const o = IM[st.id]; if (o.ok && st.x > vl - 50 && st.x < vr + 50 && st.y > vt - 50 && st.y < vb + 50) { ctx.save(); ctx.translate(st.x, st.y); ctx.rotate(st.r); ctx.drawImage(o.c, -32, -32, 64, 64); ctx.restore(); } }
    ctx.globalAlpha = 1;
    const pz = IM.pizza; if (pz.ok) { ctx.globalAlpha = 0.85; ctx.drawImage(pz.c, A / 2 - 190, A / 2 - 190, 380, 380); ctx.globalAlpha = 1; }
    // fence
    ctx.lineWidth = 22; ctx.strokeStyle = '#fff8ec'; ctx.setLineDash(NODASH); ctx.strokeRect(-11, -11, A + 22, A + 22);
    ctx.strokeStyle = '#e3173e'; ctx.setLineDash(DASH); ctx.strokeRect(-11, -11, A + 22, A + 22); ctx.setLineDash(NODASH);
    // fire
    for (let i = 0; i < MAXF; i++) { const f = FP[i]; if (f.life <= 0) continue; const a = f.life / f.max; ctx.globalAlpha = Math.min(1, a * 1.6); const r = f.r * (0.7 + 0.3 * a) * 1.4; ctx.drawImage(FIRE, f.x - r, f.y - r, r * 2, r * 2); }
    ctx.globalAlpha = 1;
    // aura
    if (ST.auraR) {
      ctx.fillStyle = 'rgba(255,207,46,.13)'; ctx.beginPath(); ctx.arc(P.x, P.y, ST.auraR, 0, TAU); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,190,30,.45)'; ctx.setLineDash(DASH); ctx.lineDashOffset = -G.t * 40; ctx.stroke(); ctx.setLineDash(NODASH); ctx.lineDashOffset = 0;
    }
    // gems and healing slices
    for (let i = 0; i < MAXG; i++) { const g = GM[i]; if (!g.on || g.x < vl - 30 || g.x > vr + 30 || g.y < vt - 30 || g.y > vb + 30) continue; const sp = g.val >= 10 ? GEMS[2] : g.val >= 3 ? GEMS[1] : GEMS[0], z = g.val >= 10 ? 40 : g.val >= 3 ? 34 : 28; ctx.drawImage(sp, g.x - z / 2, g.y - z / 2 + Math.sin(g.t) * 3, z, z); }
    const hl = IM.heal;
    for (const h of HP) { if (!h.on) continue; if (h.t > 21 && (h.t * 8 | 0) % 2) continue; const b = Math.sin(h.t * 4) * 4; ctx.drawImage(GLOW, h.x - 34, h.y - 34 + b, 68, 68); if (hl.ok) ctx.drawImage(hl.c, h.x - 20, h.y - 19 + b, 40, 38); }
    // veggies
    for (let i = 0; i < MAXE; i++) {
      const e = E[i]; if (!e.on) continue; const d = VT[e.type];
      if (e.x < vl - 140 || e.x > vr + 140 || e.y < vt - 140 || e.y > vb + 140) continue;
      ctx.drawImage(SHADOW, e.x - e.r * 1.2, e.y + d.h * 0.36, e.r * 2.4, e.r * 0.8);
      const o = IM[d.img];
      if (e.type === 4 && e.st === 1) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(G.t * 40); ctx.drawImage(FIRE, e.x - e.r * 1.6, e.y - e.r * 1.6, e.r * 3.2, e.r * 3.2); ctx.globalAlpha = 1; }
      if (o.ok) spr(o, e.x, e.y, d.h, e.face, e.fl, Math.sin(e.wob) * (e.type === 4 ? 0.03 : 0.07));
      else { ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.fill(); }
      if (e.slow) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffcf2e'; ctx.fillRect(e.x - e.r * 0.6, e.y + d.h * 0.32, e.r * 1.2, 5); ctx.globalAlpha = 1; }
      if (e.type === 3) { ctx.fillStyle = 'rgba(31,29,58,.6)'; ctx.fillRect(e.x - 30, e.y - d.h / 2 - 12, 60, 7); ctx.fillStyle = '#e3173e'; ctx.fillRect(e.x - 30, e.y - d.h / 2 - 12, 60 * Math.max(0, e.hp / e.max), 7); }
    }
    // Pumo
    if (!(P.inv > 0 && G.phase === 'fight' && ((P.inv * 12) | 0) % 2)) {
      const moving = P.mx || P.my, bob = moving ? Math.abs(Math.sin(P.walk)) * 7 : Math.sin(P.walk) * 2;
      ctx.drawImage(SHADOW, P.x - 30, P.y + 26, 60, 18);
      const o = IM.hero;
      if (o.ok) {
        const h = 76, w = h * o.w / o.h;
        ctx.save(); ctx.translate(P.x, P.y - bob); if (P.spin) { ctx.rotate(P.spin); ctx.globalAlpha = Math.max(0, G.endT / 1.6); }
        ctx.scale(-P.face, 1); ctx.drawImage(o.c, -w / 2, -h / 2, w, h);
        if (G.hurtFx > 0.5 && o.sil) { ctx.globalAlpha = (G.hurtFx - 0.5) * 2; ctx.drawImage(o.sil, -w / 2, -h / 2, w, h); }
        ctx.restore();
      } else { ctx.fillStyle = '#8a4dff'; ctx.beginPath(); ctx.arc(P.x, P.y - bob, 30, 0, TAU); ctx.fill(); }
    }
    // olives
    if (ST.olives) {
      const ol = IM.i_aceituna_negra, R = 88 + 4 * ST.olives;
      for (let o = 0; o < ST.olives; o++) {
        const a = G.olA + (o / ST.olives) * TAU, ox = P.x + Math.cos(a) * R, oy = P.y + Math.sin(a) * R;
        if (ol.ok) ctx.drawImage(ol.c, ox - 20, oy - 20, 40, 40); else { ctx.fillStyle = '#1f1d3a'; ctx.beginPath(); ctx.arc(ox, oy, 15, 0, TAU); ctx.fill(); }
      }
    }
    // slices
    const sl = IM.slice;
    for (let i = 0; i < MAXP; i++) {
      const p = PR[i]; if (!p.on) continue; const z = p.r * 2.6;
      if (sl.ok) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(sl.c, -z / 2, -z / 2, z, z); ctx.restore(); }
      else { ctx.fillStyle = '#ffcf2e'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
    }
    // boss offscreen pointer target for later; particles
    for (let i = 0; i < MAXPT; i++) {
      const p = PT[i]; if (p.life <= 0) continue; const a = p.life / p.max;
      if (p.kind === 1) { ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = 10 * a + 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.15 - a), 0, TAU); ctx.stroke(); }
      else if (p.kind === 2) { ctx.globalAlpha = Math.min(1, a * 3); ctx.fillStyle = p.color; const w = p.size * Math.abs(Math.cos(p.rot)); ctx.fillRect(p.x - w / 2, p.y - p.size / 3, w + 1, p.size * 0.66); }
      else { ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    // floating text
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (let i = 0; i < MAXTX; i++) {
      const t = TX[i]; if (t.life <= 0) continue;
      ctx.globalAlpha = Math.min(1, t.life * 2.5); ctx.font = `bold ${t.size}px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif`;
      ctx.lineWidth = 4; ctx.strokeStyle = '#1f1d3a'; ctx.strokeText(t.s, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.s, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    // ---- screen space ----
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const bs = G.boss;
    if (bs && (bs.x < vl || bs.x > vr || bs.y < vt || bs.y > vb)) {
      const a = Math.atan2(bs.y - cy, bs.x - cx), ex = CW / 2 + Math.cos(a) * (CW / 2 - 40), ey = CH / 2 + Math.sin(a) * (CH / 2 - 40);
      ctx.save(); ctx.translate(Math.min(CW - 30, Math.max(30, ex)), Math.min(CH - 30, Math.max(110, ey))); ctx.rotate(a);
      ctx.fillStyle = '#e3173e'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, -16); ctx.lineTo(-12, 16); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
    }
    if (joy.on && state === 'play') {
      const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy), k = l > JR ? JR / l : 1;
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#1f1d3a'; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, JR + 8, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.6; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#8a4dff'; ctx.beginPath(); ctx.arc(joy.ox + dx * k, joy.oy + dy * k, 26, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (G.hurtFx > 0) { ctx.globalAlpha = Math.min(0.6, G.hurtFx * 0.6); ctx.lineWidth = 40; ctx.strokeStyle = '#e3173e'; ctx.strokeRect(0, 0, CW, CH); ctx.globalAlpha = 1; }
    if (G.flash > 0) { ctx.globalAlpha = Math.min(0.5, G.flash * 0.5); ctx.fillStyle = '#fff8ec'; ctx.fillRect(0, 0, CW, CH); ctx.globalAlpha = 1; }
  }

  // ---- End of a run ----
  function showOver(win) {
    const m = SAVE.mode, b = SAVE.best[m];
    let rec = false;
    if (G.score > b.score) { b.score = G.score; rec = true; }
    if (G.t > b.time) b.time = Math.floor(G.t);
    if (G.level > b.level) b.level = G.level;
    if (win && !G.endless) SAVE.wins++;
    persist();
    $('.vp-overt').textContent = win ? '¡Salvaste la plaza!' : G.won ? '¡Gran partida!' : '¡Te atraparon!';
    $('.vp-overimg').src = win ? AS + 'pumocman/pizza_entera.webp' : AS + 'home/purple_hero.webp';
    $('.vp-over').classList.toggle('win', !!win);
    $('.vp-rec').hidden = !rec;
    $('.vp-stats').innerHTML = `<div><b>${G.score}</b><span>puntos</span></div><div><b>${fmt(G.t)}</b><span>tiempo</span></div>` +
      `<div><b>${G.level}</b><span>nivel</span></div><div><b>${G.kills}</b><span>verduras</span></div>` +
      `<p>Récord ${m === 'peques' ? 'Peques' : 'Normal'}: <b>${b.score}</b> pts · ${fmt(b.time)}</p>`;
    $('[data-a="cont"]').hidden = !win;
    show('over');
  }
  function goTitle() {
    for (const c of root.querySelectorAll('[data-a="mode"]')) c.classList.toggle('on', c.dataset.m === SAVE.mode);
    const b = SAVE.best[SAVE.mode];
    $('.vp-best').textContent = b.score ? `Récord: ${b.score} pts · ${fmt(b.time)}${SAVE.wins ? ` · \uE697 ${SAVE.wins}` : ''}` : '';
    const mins = T.duration / 60;
    $('.vp-dur').textContent = mins >= 1 && Number.isInteger(mins) ? `${mins} minuto${mins > 1 ? 's' : ''}` : `${T.duration} segundos`;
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
    else if (a === 'mute') { setMuted(!SAVE.muted); sfx.click(); }
    else if (a === 'games') nav.go('/juegos');
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'menu') goTitle();
    else if (a === 'cont') { G.endless = true; G.phase = 'fight'; G.nextBoss = G.t + T.endless_boss_every; P.inv = 1.5; show('play'); banner('∞ ¡Modo infinito!', 2000); last = performance.now(); }
  });

  // ---- Loop ----
  let last = performance.now();
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (state === 'play') update(dt);
    if (state === 'play' || state === 'pause' || state === 'level' || state === 'over') render();
  }
  raf = requestAnimationFrame(frame);

  setMuted(SAVE.muted);
  goTitle();
  // Debug handle for testing (no global): document.querySelector('.vp-root').vpDebug
  root.vpDebug = { CONFIG, G, P, E, get state() { return state; }, start: startRun, recompute };

  return () => {
    alive = false; cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    delete root.vpDebug;
    root.innerHTML = '';
  };
}
