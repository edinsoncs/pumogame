// @ts-nocheck -- self-contained canvas game written in plain JS style.
// Slice Defender: tower defence. Veggies march along a dough path to Pumo's pizza; ingredient
// towers on plates beside the path stop them. 10 waves, bosses on 5 and 10.
import { CONFIG } from './config';

const ING = '/games/pumocman/pumocman/ingredients/';
const HOME = '/games/pumocman/home/';
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Verdana, PumoIcons, sans-serif';

/** The four ingredient towers. Numbers live in CONFIG under <key>_cost/_dmg/_rate/_range. */
const TOWERS = {
  pep: { name: 'Pepperoni', img: 'pepperoni', tag: 'Rápido', desc: 'Dispara muy rápido.', col: '#e3173e' },
  cheese: { name: 'Queso', img: 'queso', tag: 'Frena', desc: 'Pega queso: las verduras van lentas.', col: '#ffcf2e' },
  chile: { name: 'Chile', img: 'chile', tag: '¡Fuego!', desc: 'Bola de fuego: quema a varias juntas.', col: '#ff7a1c' },
  mush: { name: 'Champiñón', img: 'champinon', tag: 'Lejos', desc: 'Golpe muy fuerte desde muy lejos.', col: '#9a6a44' },
};
const ORDER = ['pep', 'cheese', 'chile', 'mush'];

/** Veggies. hp/speed/coins come from CONFIG (<key>_hp, _speed, _coins). */
const VEG = {
  broc: { name: 'Brócoli', img: 'broccoli', col: '#36b24f', size: 0.8, gap: 1 },
  carrot: { name: 'Zanahoria', img: 'carrot', col: '#ff8a1c', size: 0.74, gap: 0.6 },
  egg: { name: 'Berenjena', img: 'eggplant', col: '#9b4ad8', size: 0.92, gap: 1.35 },
  boss: { name: 'Coliflor gigante', img: 'cauliflower', col: '#efe9da', size: 1.5, gap: 2.5 },
};

/** Wave recipes: [veggie, count]. Groups are interleaved; bosses come last. */
const WAVES = [
  [['broc', 8]],
  [['broc', 8], ['carrot', 4]],
  [['broc', 6], ['carrot', 9]],
  [['broc', 10], ['egg', 4]],
  [['carrot', 8], ['egg', 5], ['boss', 1]],
  [['broc', 14], ['carrot', 10]],
  [['egg', 9], ['carrot', 12]],
  [['broc', 14], ['egg', 9], ['carrot', 10]],
  [['egg', 13], ['carrot', 16]],
  [['broc', 12], ['carrot', 12], ['egg', 12], ['boss', 1]],
];

// ---- Map (portrait tile space: 7 columns × 11 rows; landscape draws it transposed) ----
const COLS = 7, ROWS = 11;
const WP = [[1, -0.7], [1, 2], [5, 2], [5, 5], [1, 5], [1, 8], [3, 8], [3, 10]];
const PLATES = [[2, 1], [4, 1], [0, 2], [6, 2], [2, 3], [4, 3], [3, 4], [6, 4], [0, 5], [5, 6], [3, 6], [2, 7], [0, 7], [4, 8], [2, 9], [4, 9]];
const BASE = [3, 10];
const PUMO_AT = [1.6, 9.9];
const TUT_PLATE = 4; // [2,3]: covers the first two straights

const MARKUP = `
<section id="title" class="scr on">
  <div class="bg"></div>
  <a class="corner left" href="/juegos" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</a>
  <button class="corner" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="wrap">
    <div class="col"><div class="cover" role="img" aria-label="Slice Defender"></div></div>
    <div class="col">
      <h1 class="logo">Slice <b>Defender</b></h1>
      <p class="tag">¡Las verduras quieren la pizza de Pumo! Pon ingredientes en los platos para frenarlas.</p>
      <div class="stack">
        <div class="modes" role="group" aria-label="Modo">
          <button data-mode="peques">\uE63B Peques</button><button data-mode="normal">\uE68C Normal</button>
        </div>
        <button class="btn" data-a="play">\uE675 Jugar</button>
        <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
      </div>
      <p class="stats" id="stats"></p>
    </div>
  </div>
</section>

<section id="help" class="scr">
  <div class="bg"></div>
  <div class="wrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><span class="num">1</span><span class="pic"><img src="${HOME}broccoli.webp" alt="">➜<img src="/games/pumocman/pumocman/pizza_entera.webp" alt=""></span><span>Las verduras caminan hacia <b>la pizza de Pumo</b>.</span></li>
      <li><span class="num">2</span><span class="pic"><span class="plate"><img src="${ING}pepperoni.webp" alt=""></span></span><span><b>Toca un plato</b> y elige un ingrediente. ¡Él dispara!</span></li>
      <li><span class="num">3</span><span class="pic"><span class="coin" style="width:40px;height:40px"></span></span><span>Cada verdura vencida te da <b>monedas</b>.</span></li>
      <li><span class="num">4</span><span class="pic"><span class="plate"><img src="${ING}chile.webp" alt=""></span>\uE60A</span><span>Toca tu ingrediente para <b>mejorarlo</b> (3 niveles) o venderlo.</span></li>
      <li><span class="num">5</span><span class="pic"><img src="${HOME}cauliflower.webp" alt="">\uE674</span><span>Aguanta <b>10 oleadas</b>. ¡Ojo con la coliflor gigante!</span></li>
    </ol>
    <div class="towers4">
      ${ORDER.map(k => `<div><img src="${ING}${TOWERS[k].img}.webp" alt="">${TOWERS[k].name}<small>${TOWERS[k].tag}</small></div>`).join('')}
    </div>
    <button class="btn" data-a="back">¡Entendido!</button>
  </div>
</section>

<section id="game" class="scr">
  <canvas aria-label="Mapa del juego"></canvas>
  <div class="hud">
    <button class="mini" data-a="pause" aria-label="Pausa">\uE671</button>
    <span class="pill" id="hSl" title="Porciones de pizza"><img src="${HOME}pizza_slice_small.webp" alt="Porciones"><span>10</span></span>
    <span class="pill" id="hCo" title="Monedas"><i class="coin"></i><span>0</span></span>
    <span class="grow"></span>
    <span class="pill wave" id="hWa" title="Oleada"><img src="${HOME}broccoli.webp" alt="Oleada"><span>0/10</span></span>
  </div>
  <div class="ctl">
    <button class="btn next" data-a="next" id="next">\uE675 ¡Empezar!</button>
    <button class="fast" data-a="fast" id="fast" aria-label="Velocidad doble">x2</button>
  </div>
  <div class="sheet" id="sheet" hidden></div>
  <div class="banner" id="banner"></div>
  <div class="tip" id="tip" hidden></div>
</section>

<div class="modal" id="modal"><div class="box" id="box"></div></div>
`;

/**
 * Mounts Slice Defender into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, sound and every listener, and empties root.
 */
export function mount(root, nav) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); offs.push(() => el.removeEventListener(type, fn, opts)); };
  const timers = new Set();
  /** setTimeout that the cleanup clears. */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);

  // ---- Randomness: gameplay through rng(), effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const seed = +(params.get('seed') ?? CONFIG.seed) || 1;
  let rng = makeRng(seed);
  const fx = makeRng(4242);

  // ---- Save ----
  const KEY = 'pumo.slice_defender.save';
  function loadSave() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* bad save */ }
    if (!s || s.v !== 1) s = { v: 1 };
    s.muted = !!s.muted; s.mode = s.mode === 'peques' ? 'peques' : 'normal'; s.tut = !!s.tut;
    s.best = s.best || {}; s.wins = s.wins || 0;
    return s;
  }
  const SAVE = loadSave();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }

  // ---- Sound (synthesized, started on first tap) ----
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(v * tune.volume, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  let lastShot = 0;
  const sfx = {
    click: () => tone(700, 0.06, 'square', 0.1),
    place: () => { tone(330, 0.1, 'triangle', 0.3, 660); tone(880, 0.12, 'triangle', 0.2, 0, 0.08); },
    shot: k => { const n = performance.now(); if (n - lastShot < 70) return; lastShot = n;
      if (k === 'pep') tone(900 + fx() * 200, 0.04, 'square', 0.04, 500);
      else if (k === 'cheese') tone(300, 0.08, 'sine', 0.1, 180);
      else if (k === 'chile') tone(200, 0.15, 'sawtooth', 0.06, 90);
      else tone(500, 0.12, 'triangle', 0.1, 1400); },
    boom: () => { tone(120, 0.25, 'sawtooth', 0.12, 50); },
    pop: () => tone(500 + fx() * 300, 0.09, 'triangle', 0.18, 1200),
    coin: () => { tone(988, 0.06, 'square', 0.07); tone(1319, 0.1, 'square', 0.07, 0, 0.05); },
    up: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.1, 'triangle', 0.22, 0, i * 0.06)),
    sell: () => { tone(800, 0.08, 'square', 0.1, 400); tone(1000, 0.1, 'square', 0.08, 0, 0.08); },
    chomp: () => { tone(180, 0.12, 'square', 0.22, 90); tone(140, 0.14, 'square', 0.2, 70, 0.13); },
    wave: () => { tone(392, 0.15, 'square', 0.14); tone(523, 0.3, 'square', 0.14, 0, 0.14); },
    boss: () => { tone(110, 0.6, 'sawtooth', 0.2, 70); tone(98, 0.7, 'sawtooth', 0.16, 60, 0.3); },
    clear: () => [659, 784, 988].forEach((f, i) => tone(f, 0.12, 'triangle', 0.22, 0, i * 0.08)),
    win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.6 : 0.15, 'triangle', 0.3, 0, i * 0.13)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.25, 0, i * 0.2)),
    no: () => tone(160, 0.15, 'square', 0.12, 120),
  };
  function setMuted(m) { SAVE.muted = m; persist(); root.querySelectorAll('[data-a="mute"]').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; }); }

  // ---- Images ----
  const IM = {};
  let bgDirty = true;
  function img(key, src) { const im = new Image(); im.onload = () => { bgDirty = true; }; im.src = src; IM[key] = im; }
  Object.keys(VEG).forEach(k => img(k, HOME + VEG[k].img + '.webp'));
  ORDER.forEach(k => img(k, ING + TOWERS[k].img + '.webp'));
  img('pizza', '/games/pumocman/pumocman/pizza_entera.webp');
  img('pumo', HOME + 'purple_hero.webp');
  img('albahaca', ING + 'albahaca.webp'); img('tomate', ING + 'tomate.webp');
  const ok = im => im && im.complete && im.naturalWidth > 0;
  /** Draws an image centred at (x,y) fitting a size×size box; a coloured disc until it loads. */
  function drawImg(c, im, x, y, size, col = '#8a4dff') {
    if (ok(im)) { const r = im.naturalWidth / im.naturalHeight, w = r >= 1 ? size : size * r, h = r >= 1 ? size / r : size; c.drawImage(im, x - w / 2, y - h / 2, w, h); }
    else { c.fillStyle = col; c.beginPath(); c.arc(x, y, size * 0.4, 0, 7); c.fill(); }
  }

  // ---- Path geometry (tile space; tile centres are integers) ----
  const SEG = []; let PLEN = 0;
  for (let i = 0; i < WP.length - 1; i++) {
    const [x0, y0] = WP[i], [x1, y1] = WP[i + 1], len = Math.hypot(x1 - x0, y1 - y0);
    SEG.push({ x0, y0, dx: (x1 - x0) / len, dy: (y1 - y0) / len, len, at: PLEN }); PLEN += len;
  }
  const END = PLEN - 0.45; // where a veggie reaches the pizza
  function posAt(d) {
    let s = SEG[SEG.length - 1];
    for (const g of SEG) { if (d <= g.at + g.len) { s = g; break; } }
    const k = Math.min(d - s.at, s.len);
    return { x: s.x0 + s.dx * k, y: s.y0 + s.dy * k, dx: s.dx, dy: s.dy };
  }

  // ---- Layout: choose orientation (portrait map or transposed) and bar placement ----
  const cv = $('canvas'), ctx = cv.getContext('2d');
  const canFilter = 'filter' in ctx;
  let W = 0, H = 0, DPR = 1, TS = 40, OX = 0, OY = 0, LAND = false, SIDE = false, MW = 0, MH = 0;
  const bgc = document.createElement('canvas'), bctx = bgc.getContext('2d');
  /** Tile-space point → screen pixels. */
  const sx = (x, y) => OX + ((LAND ? y : x) + 0.5) * TS;
  const sy = (x, y) => OY + ((LAND ? x : y) + 0.5) * TS;
  function layout() {
    W = root.clientWidth || window.innerWidth; H = root.clientHeight || window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    const opts = [];
    for (const land of [false, true]) for (const side of [false, true]) {
      const cols = land ? ROWS : COLS, rows = land ? COLS : ROWS;
      const aw = W - (side ? 96 + 104 : 0) - 8, ah = H - (side ? 0 : 58 + 76) - 8;
      opts.push({ land, side, aw, ah, cols, rows, ts: Math.max(10, Math.min(aw / cols, ah / rows)) });
    }
    const best = s => opts.filter(o => o.side === s).sort((a, b) => b.ts - a.ts)[0];
    const top = best(false), sd = best(true);
    const o = (sd.ts > top.ts * 1.12 && top.ts < 60) ? sd : top;
    LAND = o.land; SIDE = o.side; TS = Math.floor(o.ts);
    MW = o.cols * TS; MH = o.rows * TS;
    OX = Math.round((SIDE ? 96 : 0) + 4 + (o.aw - MW) / 2); OY = Math.round((SIDE ? 0 : 58) + 4 + (o.ah - MH) / 2);
    root.classList.toggle('side', SIDE);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    bgc.width = cv.width; bgc.height = cv.height;
    bgDirty = true;
    if (G && G.sel != null) placeSheet();
  }

  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function pathStroke(c, width, col, dash) {
    c.beginPath(); WP.forEach(([x, y], i) => { const X = sx(x, y), Y = sy(x, y); i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
    c.lineWidth = width; c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
  }
  /** Static scenery (ground, path, plates) into an offscreen canvas. */
  function drawBg() {
    bgDirty = false; const c = bctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a1690'); g.addColorStop(1, '#1b0848');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save();
    rrect(c, OX - 5, OY - 5, MW + 10, MH + 10, TS * 0.45); c.fillStyle = '#fff8ec'; c.fill();
    rrect(c, OX, OY, MW, MH, TS * 0.38); c.clip();
    const cols = LAND ? ROWS : COLS, rows = LAND ? COLS : ROWS;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { c.fillStyle = (r + q) % 2 ? '#6fbf5a' : '#79c865'; c.fillRect(OX + q * TS, OY + r * TS, TS + 1, TS + 1); }
    // garden decor on a few free tiles
    const dr = makeRng(99), busy = new Set(PLATES.map(p => p + ''));
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(dr() * COLS), y = Math.floor(dr() * ROWS); if (busy.has([x, y] + '')) continue;
      c.globalAlpha = 0.45; drawImg(c, dr() < 0.6 ? IM.albahaca : IM.tomate, sx(x, y) + (dr() - 0.5) * TS * 0.4, sy(x, y) + (dr() - 0.5) * TS * 0.4, TS * 0.42, 'rgba(0,0,0,0)');
    }
    c.globalAlpha = 1;
    pathStroke(c, TS * 0.92, 'rgba(0,0,0,.12)');
    pathStroke(c, TS * 0.86, '#c98a3a');
    pathStroke(c, TS * 0.7, '#f6d28e');
    pathStroke(c, TS * 0.06, 'rgba(201,138,58,.45)', [TS * 0.18, TS * 0.22]);
    // direction chevrons
    for (let d = 0.8; d < END - 0.8; d += 2) {
      const p = posAt(d), X = sx(p.x, p.y), Y = sy(p.x, p.y), a = Math.atan2(LAND ? p.dx : p.dy, LAND ? p.dy : p.dx);
      c.save(); c.translate(X, Y); c.rotate(a); c.strokeStyle = 'rgba(160,90,30,.5)'; c.lineWidth = TS * 0.07; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-TS * 0.08, -TS * 0.14); c.lineTo(TS * 0.08, 0); c.lineTo(-TS * 0.08, TS * 0.14); c.stroke(); c.restore();
    }
    // plates
    for (const [x, y] of PLATES) {
      const X = sx(x, y), Y = sy(x, y), r = TS * 0.42;
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(X, Y + r * 0.18, r, r * 0.92, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill();
      c.strokeStyle = '#e6def2'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(X, Y, r * 0.72, 0, 7); c.stroke();
    }
    c.restore();
  }

  // ---- Game state ----
  let G = null, screen = 'title', raf = 0, last = 0;
  const isPeq = () => G ? G.mode === 'peques' : SAVE.mode === 'peques';
  function newGame() {
    rng = makeRng(seed);
    G = { mode: SAVE.mode, coins: SAVE.mode === 'peques' ? tune.peques_coins : tune.start_coins, slices: tune.slices, maxSlices: tune.slices,
      wave: 0, state: 'build', queue: [], spawnT: 0, pendingBonus: 0, enemies: [], towers: {}, shots: [], parts: [], floats: [], rings: [],
      confetti: [], fast: false, paused: false, over: false, sel: null, hover: -1, time: 0, score: 0, kills: 0, shake: 0, bite: 0, eid: 0, built: 0 };
  }

  function towerStats(t) {
    const k = t.k, l = t.lvl - 1;
    return {
      dmg: tune[k + '_dmg'] * Math.pow(tune.up_dmg, l),
      rate: tune[k + '_rate'] * Math.pow(tune.up_rate, l),
      range: tune[k + '_range'] + tune.up_range * l,
      slow: Math.min(0.85, tune.cheese_slow + 0.1 * l),
      splash: tune.chile_splash + 0.2 * l,
    };
  }
  const upCost = t => t.lvl >= 3 ? 0 : Math.round(tune[t.k + '_cost'] * (t.lvl === 1 ? tune.up2_cost : tune.up3_cost) / 5) * 5;
  const sellValue = t => Math.floor(t.spent * tune.sell_pct);

  function queueWave(n) {
    const rec = WAVES[n - 1], groups = rec.filter(g => g[0] !== 'boss').map(g => ({ k: g[0], left: g[1] })), list = [];
    let any = true;
    while (any) { any = false; for (const g of groups) if (g.left > 0) { list.push(g.k); g.left--; any = true; } }
    rec.filter(g => g[0] === 'boss').forEach(g => { for (let i = 0; i < g[1]; i++) list.push('boss'); });
    for (const k of list) G.queue.push({ k, wave: n, gap: tune.spawn_gap * VEG[k].gap * (0.85 + rng() * 0.3) });
  }
  function spawn(q) {
    const k = q.k, w = q.wave, peq = isPeq();
    const hp = tune[k + '_hp'] * (1 + tune.hp_growth * (w - 1)) * (peq ? tune.peques_hp : 1);
    const sp = tune[k + '_speed'] * (1 + tune.speed_growth * (w - 1)) * (peq ? tune.peques_speed : 1);
    G.enemies.push({ id: ++G.eid, k, hp, max: hp, speed: sp, d: 0, off: k === 'boss' ? 0 : (rng() - 0.5) * 0.34, x: WP[0][0], y: WP[0][1],
      slowT: 0, slowA: 0, flash: 0, coins: tune[k + '_coins'], bob: rng() * 6 });
    if (k === 'boss') { banner('¡Coliflor gigante!', 'Come ' + tune.boss_bite + ' porciones'); sfx.boss(); G.shake = Math.max(G.shake, 0.5); }
  }

  function callWave() {
    if (!G || G.over || G.wave >= WAVES.length) return;
    const early = G.state === 'wave';
    if (early && G.queue.length) return;
    if (early && tune.early_bonus > 0) { addCoins(tune.early_bonus); floatAt(BASE[0], BASE[1] - 1.2, '+' + tune.early_bonus + ' ¡rápido!', '#ffcf2e'); }
    G.wave++; queueWave(G.wave); G.state = 'wave'; G.spawnT = Math.min(G.spawnT, 0.3);
    G.pendingBonus += tune.wave_bonus + tune.wave_bonus_step * G.wave;
    const boss = WAVES[G.wave - 1].some(g => g[0] === 'boss');
    banner('Oleada ' + G.wave, G.wave === WAVES.length ? '¡La última!' : boss ? '¡Viene un jefe!' : '');
    sfx.wave();
    if (!SAVE.tut) { SAVE.tut = true; persist(); }
    hud(true);
  }

  function addCoins(n) { G.coins += n; bump('#hCo'); refreshSheet(); }
  function bump(sel, cls = 'bump') { const el = $(sel); if (!el) return; el.classList.remove('bump', 'hurt'); void el.offsetWidth; el.classList.add(cls); }
  function floatAt(x, y, text, col, big) { G.floats.push({ x, y, text, col, life: 1.1, max: 1.1, big }); }
  function burst(x, y, col, n, spd = 3, size = 0.09) {
    for (let i = 0; i < n; i++) { const a = fx() * 6.283, v = spd * (0.4 + fx() * 0.8); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 0.5 + fx() * 0.4, max: 0.9, col, size: size * (0.6 + fx() * 0.8) }); }
  }

  function damage(e, dmg) {
    if (e.dead) return;
    e.hp -= dmg; e.flash = 0.12;
    if (e.hp <= 0) {
      e.dead = true; G.kills++; G.score += e.coins * 10;
      addCoins(e.coins); floatAt(e.x, e.y - 0.3, '+' + e.coins, '#ffcf2e');
      burst(e.x, e.y, VEG[e.k].col, e.k === 'boss' ? 40 : 12, e.k === 'boss' ? 5 : 3);
      burst(e.x, e.y, '#ffcf2e', 4, 2, 0.07);
      G.rings.push({ x: e.x, y: e.y, r0: 0.1, r1: e.k === 'boss' ? 2 : 0.7, life: 0.3, max: 0.3, col: '#fff' });
      sfx.pop(); later(sfx.coin, 60);
      if (e.k === 'boss') { G.shake = 0.6; banner('¡Coliflor vencida!', '+' + e.coins); }
    }
  }

  function eat(e) {
    e.dead = true;
    const bite = e.k === 'boss' ? tune.boss_bite : 1;
    G.slices = Math.max(0, G.slices - bite);
    G.shake = Math.max(G.shake, e.k === 'boss' ? 0.7 : 0.35); G.bite = 0.4;
    floatAt(BASE[0], BASE[1] - 0.9, '-' + bite + ' \uE674', '#ff4a5c', true);
    burst(BASE[0], BASE[1], '#ffb84a', 14, 3.5);
    sfx.chomp(); bump('#hSl', 'hurt');
    if (G.slices <= 0) endGame(false);
  }

  function update(dt) {
    G.time += dt;
    // spawning
    if (G.queue.length) { G.spawnT -= dt; while (G.queue.length && G.spawnT <= 0) { const q = G.queue.shift(); spawn(q); G.spawnT += G.queue.length ? G.queue[0].gap : 0; } }
    else G.spawnT = 0;
    // veggies
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowA = 0; }
      e.flash = Math.max(0, e.flash - dt);
      e.d += e.speed * (1 - e.slowA) * dt;
      const p = posAt(e.d); e.x = p.x - p.dy * e.off; e.y = p.y + p.dx * e.off;
      if (e.d >= END) { eat(e); if (G.over) return; }
    }
    // towers
    for (const i in G.towers) {
      const t = G.towers[i], st = towerStats(t); t.cd -= dt; t.kick = Math.max(0, t.kick - dt * 4);
      if (t.cd > 0) continue;
      let tgt = null, bd = -1; const r2 = st.range * st.range;
      for (const e of G.enemies) { if (e.dead) continue; const dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy <= r2 && e.d > bd) { bd = e.d; tgt = e; } }
      if (!tgt) { t.cd = 0; continue; }
      t.cd = 1 / st.rate; t.kick = 1; t.ang = Math.atan2(tgt.y - t.y, tgt.x - t.x);
      G.shots.push({ k: t.k, x: t.x, y: t.y, tgt, tx: tgt.x, ty: tgt.y, dmg: st.dmg, slow: st.slow, splash: st.splash, rot: fx() * 6 });
      sfx.shot(t.k);
    }
    // shots
    const sp = tune.shot_speed;
    for (const s of G.shots) {
      if (s.tgt && !s.tgt.dead) { s.tx = s.tgt.x; s.ty = s.tgt.y; }
      const dx = s.tx - s.x, dy = s.ty - s.y, dist = Math.hypot(dx, dy), step = sp * (s.k === 'mush' ? 1.4 : 1) * dt;
      s.rot += dt * 10;
      if (dist <= step + 0.05) { s.done = true; hit(s); }
      else { s.x += dx / dist * step; s.y += dy / dist * step; }
    }
    G.shots = G.shots.filter(s => !s.done);
    G.enemies = G.enemies.filter(e => !e.dead);
    // wave cleared / won
    if (G.state === 'wave' && !G.queue.length && !G.enemies.length) {
      G.state = 'build';
      const b = G.pendingBonus; G.pendingBonus = 0; G.score += 50;
      if (G.wave >= WAVES.length) { endGame(true); return; }
      addCoins(b); banner('¡Oleada superada!', '+' + b + ' monedas'); sfx.clear();
    }
    effects(dt);
  }

  function hit(s) {
    if (s.k === 'chile') {
      for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - s.tx, e.y - s.ty) <= s.splash) damage(e, s.dmg);
      G.rings.push({ x: s.tx, y: s.ty, r0: 0.2, r1: s.splash, life: 0.35, max: 0.35, col: '#ff7a1c', fill: true });
      burst(s.tx, s.ty, '#ff7a1c', 8, 2.5); burst(s.tx, s.ty, '#ffcf2e', 5, 2); sfx.boom();
      return;
    }
    const e = s.tgt; if (!e || e.dead) return;
    if (s.k === 'cheese') {
      const res = e.k === 'boss' ? 1 - tune.boss_slow_resist : 1;
      e.slowT = tune.cheese_slow_time; e.slowA = Math.max(e.slowA, s.slow * res);
      burst(e.x, e.y, '#ffcf2e', 5, 1.5);
    } else burst(e.x, e.y, s.k === 'pep' ? '#e3173e' : '#c9a27a', 3, 1.8, 0.06);
    if (s.k === 'mush') G.rings.push({ x: e.x, y: e.y, r0: 0.1, r1: 0.5, life: 0.2, max: 0.2, col: '#fff' });
    damage(e, s.dmg);
  }

  function effects(dt) {
    for (const p of G.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 6 * dt; p.vx *= 0.97; }
    G.parts = G.parts.filter(p => p.life > 0);
    for (const f of G.floats) { f.life -= dt; f.y -= dt * 0.9; }
    G.floats = G.floats.filter(f => f.life > 0);
    for (const r of G.rings) r.life -= dt;
    G.rings = G.rings.filter(r => r.life > 0);
  }

  // ---- Drawing ----
  function draw(real) {
    if (bgDirty) drawBg();
    const c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bgc, 0, 0);
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!G) return;
    c.save();
    if (G.shake > 0) { const m = G.shake * TS * 0.18; c.translate((fx() - 0.5) * m, (fx() - 0.5) * m); }
    rrect(c, OX, OY, MW, MH, TS * 0.38); c.clip();
    const t = performance.now() / 1000;
    // hover + selection + tutorial pulse
    const showPlate = (i, col, a) => { const [x, y] = PLATES[i]; c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = TS * 0.08; c.beginPath(); c.arc(sx(x, y), sy(x, y), TS * 0.46, 0, 7); c.stroke(); c.globalAlpha = 1; };
    if (G.hover >= 0 && G.hover !== G.sel) showPlate(G.hover, '#fff', 0.7);
    if (G.sel != null) showPlate(G.sel, '#ffcf2e', 0.7 + 0.3 * Math.sin(t * 8));
    if (!G.built && !G.over) { const k = 0.5 + 0.5 * Math.sin(t * 5); PLATES.forEach((p, i) => { if (!G.towers[i]) showPlate(i, '#ffcf2e', i === TUT_PLATE ? 0.5 + k * 0.5 : 0.15 + k * 0.2); }); }
    // range circle of selected tower
    if (G.sel != null && G.towers[G.sel]) {
      const tw = G.towers[G.sel], st = towerStats(tw), X = sx(tw.x, tw.y), Y = sy(tw.x, tw.y);
      c.fillStyle = 'rgba(255,255,255,.16)'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.setLineDash([8, 6]);
      c.beginPath(); c.arc(X, Y, st.range * TS, 0, 7); c.fill(); c.stroke(); c.setLineDash([]);
    }
    drawBase(c, t);
    // towers
    for (const i in G.towers) {
      const tw = G.towers[i], X = sx(tw.x, tw.y), Y = sy(tw.x, tw.y), T = TOWERS[tw.k];
      if (tw.lvl > 1) { c.strokeStyle = T.col; c.lineWidth = TS * (tw.lvl === 3 ? 0.1 : 0.06); c.beginPath(); c.arc(X, Y, TS * 0.43, 0, 7); c.stroke(); }
      const s = TS * (0.7 + tw.lvl * 0.04) * (1 + tw.kick * 0.12) * (tw.pop > 0 ? 1 + tw.pop : 1);
      tw.pop = Math.max(0, (tw.pop || 0) - real * 3);
      drawImg(c, IM[tw.k], X, Y - tw.kick * TS * 0.04, s, T.col);
      for (let l = 0; l < tw.lvl; l++) { const px = X + (l - (tw.lvl - 1) / 2) * TS * 0.2, py = Y + TS * 0.4; star(c, px, py, TS * 0.1); }
    }
    // veggies (draw in y order)
    const es = G.enemies.slice().sort((a, b) => sy(a.x, a.y) - sy(b.x, b.y));
    for (const e of es) {
      const V = VEG[e.k], X = sx(e.x, e.y), Y0 = sy(e.x, e.y), size = TS * V.size;
      const Y = Y0 + Math.sin(t * 9 + e.bob) * TS * 0.04 - TS * 0.06;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(X, Y0 + size * 0.36, size * 0.32, size * 0.1, 0, 0, 7); c.fill();
      if (e.slowA > 0) { c.fillStyle = 'rgba(255,207,46,.85)'; c.beginPath(); c.ellipse(X, Y0 + size * 0.36, size * 0.42, size * 0.14, 0, 0, 7); c.fill(); }
      const sq = e.flash > 0 ? 1.12 : 1;
      c.save(); c.translate(X, Y); c.scale(sq, 2 - sq);
      if (e.flash > 0 && canFilter) c.filter = 'brightness(2.3)';
      drawImg(c, IM[e.k], 0, 0, size, V.col);
      c.filter = 'none';
      if (e.slowA > 0) { c.globalAlpha = 0.9; c.fillStyle = '#ffcf2e'; for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse((j - 1) * size * 0.2, -size * 0.28 + j % 2 * size * 0.06, size * 0.07, size * 0.12, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
      c.restore();
      if (e.hp < e.max) {
        const bw = size * 0.75, bh = Math.max(4, TS * 0.08), bx = X - bw / 2, by = Y - size * 0.55;
        c.fillStyle = 'rgba(0,0,0,.55)'; rrect(c, bx - 1, by - 1, bw + 2, bh + 2, bh / 2); c.fill();
        const f = Math.max(0, e.hp / e.max); c.fillStyle = f > 0.5 ? '#3ad65a' : f > 0.25 ? '#ffcf2e' : '#ff4a5c';
        rrect(c, bx, by, bw * f, bh, bh / 2); c.fill();
      }
    }
    // shots
    for (const s of G.shots) {
      const X = sx(s.x, s.y), Y = sy(s.x, s.y);
      if (s.k === 'chile') { c.fillStyle = 'rgba(255,122,28,.35)'; c.beginPath(); c.arc(X, Y, TS * 0.2, 0, 7); c.fill(); }
      c.save(); c.translate(X, Y); c.rotate(s.rot);
      drawImg(c, IM[s.k], 0, 0, TS * (s.k === 'pep' ? 0.26 : s.k === 'mush' ? 0.34 : 0.3), TOWERS[s.k].col); c.restore();
    }
    // rings
    for (const r of G.rings) {
      const k = 1 - r.life / r.max, R = (r.r0 + (r.r1 - r.r0) * k) * TS, X = sx(r.x, r.y), Y = sy(r.x, r.y);
      c.globalAlpha = 1 - k;
      if (r.fill) { c.fillStyle = 'rgba(255,160,40,.35)'; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); }
      c.strokeStyle = r.col; c.lineWidth = TS * 0.08 * (1 - k) + 1; c.beginPath(); c.arc(X, Y, R, 0, 7); c.stroke();
    }
    c.globalAlpha = 1;
    for (const p of G.parts) { c.globalAlpha = Math.min(1, p.life / p.max * 1.5); c.fillStyle = p.col; c.beginPath(); c.arc(sx(p.x, p.y), sy(p.x, p.y), p.size * TS, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const f of G.floats) {
      const k = f.life / f.max, fs = Math.max(15, TS * (f.big ? 0.5 : 0.36)) * (k > 0.85 ? 1 + (k - 0.85) * 3 : 1);
      c.globalAlpha = Math.min(1, k * 2); c.font = `bold ${fs}px ${FONT}`;
      c.lineWidth = 4; c.strokeStyle = '#1f1d3a'; c.strokeText(f.text, sx(f.x, f.y), sy(f.x, f.y)); c.fillStyle = f.col; c.fillText(f.text, sx(f.x, f.y), sy(f.x, f.y));
    }
    c.globalAlpha = 1;
    c.restore();
    // confetti (screen space)
    for (const p of G.confetti) {
      c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); c.restore();
    }
  }
  function star(c, x, y, r) {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fillStyle = '#ffcf2e'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#a86400'; c.stroke();
  }
  function drawBase(c, t) {
    const X = sx(BASE[0], BASE[1]), Y = sy(BASE[0], BASE[1]), R = TS * 0.72, w = G.bite > 0 ? Math.sin(G.bite * 40) * 0.08 * (G.bite / 0.4) : 0;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(X, Y + R * 0.12, R * 1.02, R * 0.96, 0, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill();
    c.strokeStyle = '#e6def2'; c.lineWidth = R * 0.08; c.beginPath(); c.arc(X, Y, R * 0.8, 0, 7); c.stroke();
    const frac = G.slices / G.maxSlices;
    if (frac > 0) {
      c.save(); c.translate(X, Y); c.rotate(w);
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2 - 0.0001); c.closePath(); c.clip();
      drawImg(c, IM.pizza, 0, 0, R * 1.9, '#ffb84a'); c.restore();
    }
    // Pumo, the defender
    const PX = sx(PUMO_AT[0], PUMO_AT[1]), PY = sy(PUMO_AT[0], PUMO_AT[1]) + Math.sin(t * 3) * TS * 0.04;
    drawImg(c, IM.pumo, PX, PY, TS * 0.95, '#8a4dff');
  }

  // ---- HUD and sheet (DOM) ----
  const hudCache = {};
  function setText(sel, v) { if (hudCache[sel] === v) return; hudCache[sel] = v; const el = $(sel); if (el) el.textContent = v; }
  function hud(force) {
    if (!G) return;
    if (force) for (const k in hudCache) delete hudCache[k];
    setText('#hSl span', String(G.slices));
    setText('#hCo span', String(G.coins));
    setText('#hWa span', G.wave + '/' + WAVES.length);
    const nb = $('#next');
    let label, dis = false, pulse = false;
    if (G.over) { label = '…'; dis = true; }
    else if (G.state === 'build') { label = G.wave === 0 ? '\uE675 ¡Empezar!' : '\uE675 Oleada ' + (G.wave + 1); pulse = true; }
    else if (!G.queue.length && G.wave < WAVES.length) { label = '\uE63C Oleada ' + (G.wave + 1) + ' (+' + tune.early_bonus + ')'; }
    else { label = G.wave >= WAVES.length ? '¡Última oleada!' : 'Oleada ' + G.wave + '…'; dis = true; }
    if (SIDE) label = label.replace(/^(\uE675|\uE63C) /, '$1\n');
    if (hudCache.next !== label + dis) { hudCache.next = label + dis; nb.textContent = label; nb.disabled = dis; nb.style.whiteSpace = SIDE ? 'pre-line' : ''; }
    nb.classList.toggle('pulse', pulse && (G.built > 0 || G.wave > 0));
    $('#fast').classList.toggle('on', G.fast);
    tip();
  }
  function tip() {
    const el = $('#tip');
    if (!G || SAVE.tut || G.over || G.paused || screen !== 'game') { el.hidden = true; return; }
    if (!G.built && G.sel == null) {
      const [x, y] = PLATES[TUT_PLATE];
      el.hidden = false; el.classList.remove('up'); el.textContent = '\uE648 ¡Toca un plato!';
      el.style.left = sx(x, y) + 'px'; el.style.top = (sy(x, y) + TS * 0.55) + 'px';
    } else if (G.built && G.wave === 0 && G.sel == null) {
      const r = $('#next').getBoundingClientRect(), rr = root.getBoundingClientRect();
      el.hidden = false; el.classList.add('up'); el.textContent = '¡Ahora empieza! \uE64E';
      el.style.left = (r.left - rr.left + r.width / 2) + 'px'; el.style.top = (r.top - rr.top - 58) + 'px';
      if (SIDE) { el.classList.remove('up'); el.style.left = (r.left - rr.left - 90) + 'px'; el.style.top = (r.bottom - rr.top + 8) + 'px'; el.textContent = '¡Empieza aquí! \uE64F'; }
    } else el.hidden = true;
  }

  const sheet = $('#sheet');
  function placeSheet() {
    if (G.sel == null) return;
    const [x, y] = PLATES[G.sel];
    sheet.classList.toggle('top', sy(x, y) > H * 0.55);
  }
  function closeSheet() { if (!G) return; G.sel = null; sheet.hidden = true; sheet.innerHTML = ''; tip(); }
  function openBuild(i) {
    G.sel = i;
    sheet.innerHTML = `<button class="x" data-a="close" aria-label="Cerrar">\uE625</button><h3>Elige un ingrediente</h3><div class="cards">${ORDER.map((k, n) =>
      `<button class="card" data-build="${k}" data-cost="${tune[k + '_cost']}"><img src="${ING}${TOWERS[k].img}.webp" alt="">${TOWERS[k].name}<small>${TOWERS[k].tag}</small><span class="cost"><i class="coin"></i>${tune[k + '_cost']}</span></button>`).join('')}</div>`;
    sheet.hidden = false; placeSheet(); refreshSheet(); tip();
  }
  function openTower(i) {
    G.sel = i; const t = G.towers[i], T = TOWERS[t.k], st = towerStats(t), uc = upCost(t);
    let next = null; if (t.lvl < 3) next = towerStats({ k: t.k, lvl: t.lvl + 1 });
    const f1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
    const row = (lbl, a, b) => `${lbl} ${a}${b != null && b !== a ? ` → <b>${b}</b>` : ''}`;
    const extra = t.k === 'cheese' ? ' · ' + row('Frena', Math.round(st.slow * 100) + '%', next && Math.round(next.slow * 100) + '%')
      : t.k === 'chile' ? ' · ' + row('Área', f1(st.splash), next && f1(next.splash)) : '';
    sheet.innerHTML = `<button class="x" data-a="close" aria-label="Cerrar">\uE625</button>
      <div class="info"><div class="big"><img src="${ING}${T.img}.webp" alt=""></div><div class="txt">
        <div class="nm">${T.name} <span class="stars">${'\uE68C'.repeat(t.lvl)}<i>${'\uE68C'.repeat(3 - t.lvl)}</i></span></div>
        <div class="ds">${T.desc}</div>
        <div class="stat">${row('Daño', f1(st.dmg), next && f1(next.dmg))} · ${row('Alcance', f1(st.range), next && f1(next.range))} · ${row('Tiros/s', f1(st.rate), next && f1(next.rate))}${extra}</div>
      </div></div>
      <div class="acts">${t.lvl < 3 ? `<button class="btn up" data-a="up" data-cost="${uc}">\uE60A Mejorar <i class="coin"></i>${uc}</button>` : `<button class="btn" disabled>¡Nivel máximo!</button>`}
        <button class="btn sell" data-a="sell">Vender +${sellValue(t)}</button></div>`;
    sheet.hidden = false; placeSheet(); refreshSheet(); tip();
  }
  function refreshSheet() {
    if (!G || sheet.hidden) return;
    sheet.querySelectorAll('[data-cost]').forEach(b => { b.disabled = G.coins < +b.dataset.cost; });
  }
  function build(i, k) {
    const cost = tune[k + '_cost'];
    if (G.towers[i] || G.coins < cost || G.over) { sfx.no(); return false; }
    G.coins -= cost; const [x, y] = PLATES[i];
    G.towers[i] = { k, lvl: 1, x, y, cd: 0, kick: 0, spent: cost, pop: 0.5 };
    G.built++; burst(x, y, '#fff', 10, 2.5); G.rings.push({ x, y, r0: 0.3, r1: 0.9, life: 0.35, max: 0.35, col: TOWERS[k].col });
    sfx.place(); closeSheet(); hud(); return true;
  }
  function upgrade(i) {
    const t = G.towers[i]; if (!t || t.lvl >= 3) return;
    const c = upCost(t); if (G.coins < c) { sfx.no(); return; }
    G.coins -= c; t.spent += c; t.lvl++; t.pop = 0.6;
    burst(t.x, t.y, '#ffcf2e', 14, 3); G.rings.push({ x: t.x, y: t.y, r0: 0.3, r1: 1.1, life: 0.4, max: 0.4, col: '#ffcf2e' });
    floatAt(t.x, t.y - 0.5, '¡Nivel ' + t.lvl + '!', '#fff');
    sfx.up(); openTower(i); hud();
  }
  function sell(i) {
    const t = G.towers[i]; if (!t) return;
    const v = sellValue(t); delete G.towers[i];
    addCoins(v); floatAt(t.x, t.y - 0.3, '+' + v, '#ffcf2e'); burst(t.x, t.y, '#fff', 10, 2.5);
    sfx.sell(); closeSheet(); hud();
  }

  function banner(a, b) {
    const el = $('#banner'); el.innerHTML = a + (b ? `<small>${b}</small>` : '');
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  }

  // ---- Screens ----
  function show(id) {
    screen = id; root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id));
  }
  function goTitle() {
    closeModal(); G = null; show('title'); $('#banner').classList.remove('on');
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === SAVE.mode));
    const b = SAVE.best[SAVE.mode];
    $('#stats').textContent = b ? `Récord ${SAVE.mode === 'peques' ? 'Peques' : 'Normal'}: ${b.score} puntos · oleada ${b.wave}/10${SAVE.wins ? ' · \uE697 ' + SAVE.wins : ''}` : '';
  }
  function startGame() {
    closeModal(); newGame(); sheet.hidden = true; show('game'); layout(); hud(true);
    $('#banner').classList.remove('on');
    banner(SAVE.mode === 'peques' ? '¡Modo Peques!' : '¡Defiende la pizza!', 'Pon ingredientes en los platos');
  }
  function endGame(won) {
    if (G.over) return;
    G.over = true; closeSheet(); hud(true);
    const score = G.score + (won ? G.slices * 100 : 0); G.final = score;
    const prev = SAVE.best[G.mode]; const rec = !prev || score > prev.score;
    if (rec) SAVE.best[G.mode] = { score, wave: G.wave };
    else if (G.wave > prev.wave) prev.wave = G.wave;
    if (won) SAVE.wins++;
    persist();
    if (won) { sfx.win(); confetti(); banner('¡Pizza salvada!', ''); }
    else { sfx.lose(); G.shake = 0.8; banner('¡Oh no!', 'Se comieron la pizza'); }
    later(() => {
      if (!G) return;
      const best = SAVE.best[G.mode];
      modal(`<img class="hero" src="${won ? HOME + 'purple_hero.webp' : HOME + 'broccoli.webp'}" alt="">
        <h3>${won ? '¡Pizza salvada!' : '¡Se comieron la pizza!'}</h3>
        <p>${won ? `¡Aguantaste las 10 oleadas con ${G.slices} porciones!` : `Llegaste a la oleada ${G.wave} de 10.`}</p>
        <div class="score">${score}</div><p>puntos</p>
        ${rec ? '<span class="new">¡Nuevo récord!</span>' : `<p>Récord: ${best.score}</p>`}
        <div class="row"><button class="btn ghost" data-m="menu">Menú</button><button class="btn" data-m="again">\uE678 Otra vez</button></div>`);
    }, won ? 2200 : 1500);
  }
  function confetti() {
    const cols = ['#e3173e', '#ffcf2e', '#8a4dff', '#3ad65a', '#fff', '#ff8a1c'];
    for (let i = 0; i < 140; i++) G.confetti.push({ x: fx() * W, y: -fx() * H * 0.6, vx: (fx() - 0.5) * 60, vy: 120 + fx() * 160, r: fx() * 6, vr: (fx() - 0.5) * 10, w: 7 + fx() * 6, h: 10 + fx() * 8, col: cols[i % cols.length] });
  }
  function pause(p) {
    if (!G || G.over) return;
    G.paused = p;
    if (p) {
      closeSheet();
      modal(`<h3>Pausa</h3><p>Oleada ${G.wave} de 10 · \uE674 ${G.slices}</p>
        <div class="row"><button class="btn ghost" data-a="mute" aria-label="Sonido">${SAVE.muted ? '\uE69A' : '\uE699'}</button><button class="btn ghost" data-m="again">\uE678 Reiniciar</button></div>
        <div class="row"><button class="btn ghost" data-m="menu">Menú</button><button class="btn" data-m="go">\uE675 Seguir</button></div>`);
    } else closeModal();
    tip();
  }

  // ---- Modal ----
  const modalEl = $('#modal');
  function modal(html) { $('#box').innerHTML = html; modalEl.classList.add('on'); }
  function closeModal() { modalEl.classList.remove('on'); }
  on(modalEl, 'click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    ac(); sfx.click(); const k = b.dataset.m;
    if (k === 'go') pause(false);
    else if (k === 'again') startGame();
    else if (k === 'menu') goTitle();
  });

  // ---- Input ----
  function plateAt(px, py) {
    let bi = -1, bd = TS * 0.62;
    PLATES.forEach(([x, y], i) => { const d = Math.hypot(sx(x, y) - px, sy(x, y) - py); if (d < bd) { bd = d; bi = i; } });
    return bi;
  }
  function localXY(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  on(cv, 'click', e => {
    if (!G || G.over || G.paused) return;
    ac();
    const [px, py] = localXY(e), i = plateAt(px, py);
    if (i < 0 || i === G.sel) { if (G.sel != null) sfx.click(); closeSheet(); return; }
    sfx.click();
    if (G.towers[i]) openTower(i); else openBuild(i);
  });
  on(cv, 'mousemove', e => {
    if (!G) return; const [px, py] = localXY(e); G.hover = plateAt(px, py); cv.style.cursor = G.hover >= 0 ? 'pointer' : 'default';
  });
  on(cv, 'mouseleave', () => { if (G) G.hover = -1; });
  on(root, 'click', e => {
    const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const md = e.target.closest('[data-mode]'); if (md) { ac(); sfx.click(); SAVE.mode = md.dataset.mode; persist(); goTitle(); return; }
    const bd = e.target.closest('[data-build]'); if (bd) { ac(); if (G && G.sel != null) build(G.sel, bd.dataset.build); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    ac(); const k = a.dataset.a;
    if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); return; }
    sfx.click();
    if (k === 'play') startGame();
    else if (k === 'help') show('help');
    else if (k === 'back') goTitle();
    else if (!G) return;
    else if (k === 'next') { callWave(); }
    else if (k === 'fast') { G.fast = !G.fast; hud(); }
    else if (k === 'pause') pause(true);
    else if (k === 'close') closeSheet();
    else if (k === 'up') upgrade(G.sel);
    else if (k === 'sell') sell(G.sel);
  });
  on(window, 'keydown', e => {
    if (screen !== 'game' || !G) { if (e.key === 'Enter' && screen === 'title') { ac(); startGame(); } return; }
    const k = e.key.toLowerCase();
    if (modalEl.classList.contains('on')) {
      if (k === 'escape' || k === 'p') { if (G.paused) { e.preventDefault(); pause(false); } }
      else if (k === 'enter') { const b = $('#box [data-m]:last-of-type') || $('#box .row:last-child [data-m]:last-child'); if (b) { e.preventDefault(); b.click(); } }
      return;
    }
    if (k === 'escape') { if (G.sel != null) closeSheet(); else pause(true); }
    else if (k === 'p') pause(true);
    else if (k === ' ' || k === 'enter' || k === 'n') { e.preventDefault(); ac(); callWave(); }
    else if (k === 'f' || k === 'x') { G.fast = !G.fast; hud(); }
    else if (G.sel != null && !G.towers[G.sel] && '1234'.includes(k) && k.length === 1) { ac(); build(G.sel, ORDER[+k - 1]); }
    else if (G.sel != null && G.towers[G.sel] && k === 'u') { ac(); upgrade(G.sel); }
    else if (G.sel != null && G.towers[G.sel] && (k === 'v' || k === 'backspace' || k === 'delete')) { ac(); sell(G.sel); }
  });
  on(window, 'resize', () => { if (screen === 'game') { layout(); hud(true); } });
  on(document, 'visibilitychange', () => { if (document.hidden) { persist(); if (G && !G.over && !G.paused && screen === 'game') pause(true); } });

  // ---- Loop ----
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const real = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    if (screen !== 'game' || !G) return;
    if (!G.paused) {
      let dt = G.over ? 0 : real * (G.fast ? tune.fast_mult : 1);
      while (dt > 0 && !G.over) { const s = Math.min(dt, 1 / 60); update(s); dt -= s; }
      if (G.over) effects(real);
      G.shake = Math.max(0, G.shake - real * 1.5); G.bite = Math.max(0, G.bite - real);
      for (const p of G.confetti) { p.x += p.vx * real; p.y += p.vy * real; p.r += p.vr * real; }
      G.confetti = G.confetti.filter(p => p.y < H + 30);
      hud();
    }
    draw(real);
  }

  // Test hook (used by automated play-tests; harmless for players).
  root.__sd = {
    get G() { return G; }, PLATES, build: (i, k) => G && build(i, k), up: i => G && upgrade(i), call: () => callWave(),
    sim: sec => { for (let n = 0; n < sec * 60 && G && !G.over; n++) update(1 / 60); hud(); },
  };

  setMuted(SAVE.muted);
  layout();
  goTitle();
  if (params.get('scene') === 'game') startGame();
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf); raf = 0;
    timers.forEach(id => clearTimeout(id)); timers.clear();
    persist();
    offs.forEach(f => f());
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    delete root.__sd;
    G = null; root.classList.remove('side'); root.innerHTML = '';
  };
}
