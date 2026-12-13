// @ts-nocheck -- self-contained canvas game; loosely typed on purpose.
// Pizza Rush: Pumo rides a delivery scooter up a 3-lane street, collects the order's ingredients
// and delivers the pizza at the house with the green flag. Spanish UI.
import {score as submitScore} from '@/lib/scores';
import { CONFIG } from './config';

const ING = ['queso', 'tomate', 'pina', 'pimiento_rojo', 'bacon', 'aceituna_negra', 'champinon', 'jamon',
  'huevo', 'pimiento_verde', 'pepperoni', 'cebolla', 'atun', 'chile', 'roquefort', 'albahaca'];
const ING_NAME = { queso: 'Queso', tomate: 'Tomate', pina: 'Piña', pimiento_rojo: 'Pimiento rojo', bacon: 'Bacon',
  aceituna_negra: 'Aceituna negra', champinon: 'Champiñón', jamon: 'Jamón', huevo: 'Huevo', pimiento_verde: 'Pimiento verde',
  pepperoni: 'Pepperoni', cebolla: 'Cebolla', atun: 'Atún', chile: 'Chile', roquefort: 'Roquefort', albahaca: 'Albahaca' };
const ING_COLOR = { queso: '#ffd23e', tomate: '#e8322f', pina: '#ffc83a', pimiento_rojo: '#d91e2a', bacon: '#c8553d',
  aceituna_negra: '#2b2233', champinon: '#c9a27a', jamon: '#f29bb0', huevo: '#fff3c4', pimiento_verde: '#3cae3f',
  pepperoni: '#b8212b', cebolla: '#d9b8e8', atun: '#9fb3c8', chile: '#e3173e', roquefort: '#dfe6ee', albahaca: '#2f9e44' };
const VEG = ['broccoli', 'carrot', 'eggplant', 'cauliflower'];
const VEG_COLOR = { broccoli: '#3aa94a', carrot: '#ff8a1f', eggplant: '#7a3db8', cauliflower: '#f1ecd9' };
const KIDS_POOL = ['queso', 'tomate', 'pina', 'pepperoni', 'champinon', 'jamon'];

const HOUSE_SVG = `<svg viewBox="0 0 60 60" width="48" height="48" aria-hidden="true"><rect x="10" y="28" width="34" height="26" rx="3" fill="#ffb36b" stroke="#1f1d3a" stroke-width="2"/><path d="M5 31 27 12 49 31Z" fill="#e3173e"/><rect x="22" y="38" width="10" height="16" rx="2" fill="#8a4dff"/><rect x="50" y="8" width="3" height="46" fill="#1f1d3a"/><path d="M53 9h4l-2 7 2 7h-4Z" fill="#2fd05a"/><path d="M53 9 60 12 53 22Z" fill="#2fd05a"/></svg>`;

const MARKUP = `
<canvas class="cv"></canvas>
<div class="hud" hidden>
  <div class="rushArrows">
    <button data-dir="-1" aria-label="Izquierda"><svg width="32" height="32" viewBox="0 0 24 24"><path d="M16 4 8 12l8 8" stroke="currentColor" fill="none" stroke-width="4"/></svg></button>
    <button data-dir="1" aria-label="Derecha"><svg width="32" height="32" viewBox="0 0 24 24"><path d="M8 4l8 8-8 8" stroke="currentColor" fill="none" stroke-width="4"/></svg></button>
  </div>
  <div class="hrow">
    <button class="ic" data-a="pause" aria-label="Pausa">\uE671</button>
    <div class="lives" aria-label="Porciones"></div>
    <div class="score"><small>Puntos</small><b id="prScore">0</b></div>
  </div>
  <div class="order">
    <div class="olbl" id="prOlbl">Pedido</div>
    <div class="slots" id="prSlots"></div>
    <div class="dels">\uE674 <b id="prDels">0</b></div>
  </div>
  <div class="timer"><i id="prTime"></i><span>\uE693</span></div>
  <div class="banner" id="prBanner"></div>
</div>

<section class="scr on" id="prTitle">
  <a class="corner left" href="/juegos" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</a>
  <button class="corner right" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="wrap">
    <img class="cover" src="/games/pumocman/catalog/mobile/pizza_rush.webp" alt="Pizza Rush">
    <div class="col">
      <h1 class="logo">Pizza <b>Rush</b></h1>
      <p class="tag">¡Junta los ingredientes y reparte la pizza a toda velocidad!</p>
      <div class="modes" role="group" aria-label="Modo">
        <button class="chip" data-mode="kids">\uE63B Peques</button>
        <button class="chip" data-mode="normal">\uE662 Normal</button>
      </div>
      <button class="btn go big" data-a="play">\uE675 Jugar</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
      <p class="best" id="prBestT"></p>
    </div>
  </div>
</section>

<section class="scr" id="prHelp">
  <div class="wrap col">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><i class="pic arrows"><span>\uE66A</span><img src="/games/pumocman/home/purple_hero.webp" alt=""><span>\uE675</span></i>
        <p>Toca a la <b>izquierda</b> o <b>derecha</b> (o usa ← →) para cambiar de carril.</p></li>
      <li><i class="pic"><img src="/games/pumocman/pumocman/ingredients/queso.webp" alt=""><img src="/games/pumocman/pumocman/ingredients/tomate.webp" alt=""><img src="/games/pumocman/pumocman/ingredients/pepperoni.webp" alt=""></i>
        <p>Junta los <b>3 ingredientes</b> del pedido de arriba.</p></li>
      <li><i class="pic">${HOUSE_SVG}</i>
        <p>Pizza lista: pasa por el carril de la <b>casa con bandera verde</b> para entregarla.</p></li>
      <li><i class="pic"><img src="/games/pumocman/home/broccoli.webp" alt=""><span class="cone"></span><span class="puddle"></span></i>
        <p>¡Esquiva <b>verduras, conos y charcos</b>! Cada choque te quita una porción.</p></li>
      <li><i class="pic"><span class="clock">\uE693</span></i>
        <p>Cada entrega te da <b>más tiempo</b>. ¡Cada vez vas más rápido!</p></li>
    </ol>
    <button class="btn go" data-a="back">¡Entendido!</button>
  </div>
</section>

<section class="scr modal" id="prPause">
  <div class="box">
    <h2>Pausa</h2>
    <button class="btn go" data-a="resume">\uE675 Seguir</button>
    <button class="btn ghost" data-a="mute" aria-label="Sonido">\uE699</button>
    <button class="btn ghost" data-a="menu">Menú</button>
  </div>
</section>

<section class="scr modal" id="prOver">
  <div class="box">
    <h2 id="prOverT">¡Fin del reparto!</h2>
    <p class="why" id="prWhy"></p>
    <div class="final"><small>Puntos</small><b id="prFinal">0</b></div>
    <p class="rec" id="prRec" hidden>\uE697 ¡Nuevo récord!</p>
    <p class="best" id="prBestO"></p>
    <p class="best" id="prDelsO"></p>
    <button class="btn go big" data-a="again">\uE678 Otra vez</button>
    <button class="btn ghost" data-a="menu">Menú</button>
  </div>
</section>
`;

/**
 * Mounts Pizza Rush into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, the sound and every listener, and empties root.
 */
export function mount(root, nav) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); offs.push(() => el.removeEventListener(type, fn, opts)); };
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);

  // ---- Randomness: gameplay through rng(), effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const fixedSeed = params.get('seed');
  let rng = makeRng(+(fixedSeed ?? CONFIG.seed));
  const fx = makeRng(424242);
  const ri = n => Math.floor(rng() * n);

  // ---- Save ----
  const KEY = 'pumo.pizza_rush.save';
  let SAVE = null;
  try { SAVE = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* bad save */ }
  if (!SAVE || SAVE.v !== 1) SAVE = { v: 1 };
  SAVE.muted = !!SAVE.muted; SAVE.mode = SAVE.mode === 'kids' ? 'kids' : 'normal';
  SAVE.best = SAVE.best || { kids: 0, normal: 0 }; SAVE.runs = SAVE.runs || 0;
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked */ } }

  // ---- Sound ----
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted) return; const a = ac(); if (!a) return;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(v * tune.volume, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  function noise(d, v = 0.3) {
    if (SAVE.muted) return; const a = ac(); if (!a) return;
    const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (fx() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = v * tune.volume;
    s.connect(g).connect(a.destination); s.start();
  }
  const sfx = {
    click: () => tone(700, 0.06, 'square', 0.1),
    lane: () => tone(300, 0.08, 'triangle', 0.15, 520),
    pick: () => { tone(880, 0.07, 'square', 0.13); tone(1320, 0.12, 'square', 0.13, 0, 0.06); },
    other: () => tone(600, 0.08, 'triangle', 0.15, 800),
    full: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.25, 0, i * 0.07)),
    deliver: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.14, 'square', 0.14, 0, i * 0.06)); tone(1568, 0.3, 'triangle', 0.2, 0, 0.26); },
    miss: () => tone(400, 0.3, 'sawtooth', 0.12, 200),
    hit: () => { noise(0.25, 0.45); tone(220, 0.3, 'sawtooth', 0.2, 70); },
    tick: () => tone(1000, 0.04, 'square', 0.07),
    count: () => tone(523, 0.12, 'square', 0.15),
    go: () => tone(1047, 0.3, 'square', 0.15),
    over: () => [523, 440, 349, 262].forEach((f, i) => tone(f, 0.22, 'triangle', 0.25, 0, i * 0.16)),
    record: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.14, 'triangle', 0.28, 0, i * 0.12)),
  };
  function setMuted(m) { SAVE.muted = m; persist(); root.querySelectorAll('[data-a="mute"]').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; }); }

  // ---- Images (absolute paths, fallback shapes until loaded) ----
  const IMG = {};
  function img(key, src) { const i = new Image(); i.onload = () => { i.ok = true; }; i.src = src; IMG[key] = i; }
  img('hero', '/games/pumocman/home/purple_hero.webp');
  img('emblem', '/games/pumocman/home/emblem.webp');
  img('pizza', '/games/pumocman/pumocman/pizza_entera.webp');
  VEG.forEach(v => img(v, `/games/pumocman/home/${v}.webp`));
  ING.forEach(n => img(n, `/games/pumocman/pumocman/ingredients/${n}.webp`));

  // ---- Canvas & layout ----
  const cv = $('.cv'), ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, roadX = 0, roadW = 0, LW = 0, sideW = 0;
  function resize() {
    W = Math.max(1, root.clientWidth); H = Math.max(1, root.clientHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    roadW = W / H < 0.8 ? W * 0.74 : Math.min(W * 0.62, H * 0.8);
    LW = roadW / 3; roadX = (W - roadW) / 2; sideW = roadX;
  }
  const laneX = l => roadX + LW * (l + 0.5);
  const PY = 0.8; // player's height on screen, as a fraction of H

  // ---- Game state ----
  let state = 'title'; // title | help | count | play | pause | dying | over
  let G = null;
  let raf = 0, last = 0, countT = 0, dist = 0, demoSpeed = 0.25;
  const parts = [], floats = [], decor = [];
  let shakeT = 0, flash = 0;

  function newOrder() {
    const pool = G.kids ? KIDS_POOL : ING, pick = [];
    while (pick.length < 3) { const n = pool[ri(pool.length)]; if (!pick.includes(n)) pick.push(n); }
    G.order = pick.map(n => ({ n, got: false })); G.carrying = false; G.needHouse = false; G.houseIn = 0;
    renderSlots();
  }
  function startRun() {
    const kids = SAVE.mode === 'kids';
    SAVE.runs++; persist();
    rng = makeRng(fixedSeed != null ? +fixedSeed : (CONFIG.seed + SAVE.runs * 7919));
    G = { kids, lives: tune.lives, score: 0, time: kids ? tune.time_max_kids : tune.time_max, t: 0, speed: tune.speed_start,
      lane: 1, lx: 1, tilt: 0, slowT: 9, invT: 0, ents: [], rowT: 0.2, dels: 0, streak: 0, best: SAVE.best[SAVE.mode],
      recShown: false, tickT: 0, why: '', bannerT: 0 };
    parts.length = 0; floats.length = 0;
    newOrder(); renderLives();
    show(null); $('.hud').hidden = false;
    state = 'count'; countT = 0; lastCount = -1;
    banner('¡Junta el pedido!', 2.2);
  }

  // ---- Spawning ----
  function spawnRow() {
    const y = -0.12, kids = G.kids;
    let free = [0, 1, 2];
    const take = l => { free = free.filter(x => x !== l); };
    // delivery house
    if (G.needHouse && G.houseIn <= 0) {
      const side = rng() < 0.5 ? 'L' : 'R';
      G.ents.push({ k: 'house', y: y - 0.05, side, lane: side === 'L' ? 0 : 2, done: false });
      G.needHouse = false; take(side === 'L' ? 0 : 2);
      banner(side === 'L' ? '\uE606 ¡Ve a la bandera verde!' : '¡Ve a la bandera verde! \uE608', 2.5);
    } else if (G.needHouse) G.houseIn--;
    // crossing veggie
    const crossCh = kids ? tune.crosser_chance_kids : tune.crosser_chance;
    if (G.t > tune.crosser_after && free.length === 3 && rng() < crossCh) {
      const fromL = rng() < 0.5;
      G.ents.push({ k: 'veg', y, v: VEG[ri(VEG.length)], lx: fromL ? -1 : 3, vx: (fromL ? 1 : -1) * tune.cross_speed * (kids ? 0.65 : 1) * (0.85 + rng() * 0.3) });
      return;
    }
    // obstacles
    const obsCh = kids ? tune.obstacle_chance_kids : tune.obstacle_chance;
    if (rng() < obsCh) {
      const n = !kids && G.t > tune.double_after && rng() < tune.double_chance ? 2 : 1;
      for (let i = 0; i < n && free.length > 1; i++) {
        const l = free[ri(free.length)]; take(l);
        G.ents.push({ k: rng() < 0.6 ? 'cone' : 'puddle', y, lx: l });
      }
    }
    // ingredient token
    if (free.length && rng() < tune.token_chance) {
      const l = free[ri(free.length)];
      const need = G.order.filter(o => !o.got).map(o => o.n);
      const pool = G.kids ? KIDS_POOL : ING;
      const n = need.length && rng() < tune.needed_bias ? need[ri(need.length)] : pool[ri(pool.length)];
      G.ents.push({ k: 'tok', y, lx: l, n, ph: rng() * 6 });
    }
  }

  // ---- Juice ----
  function burst(x, y, color, n = 12, sp = 240) {
    for (let i = 0; i < n; i++) { const a = fx() * Math.PI * 2, s = sp * (0.3 + fx() * 0.7);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + fx() * 0.4, max: 0.9, c: color, r: 3 + fx() * 4, g: 300 }); }
  }
  function confetti(n = 90) {
    const cols = ['#e3173e', '#ffcf2e', '#8a4dff', '#2fd05a', '#fff8ec', '#ff8a1f'];
    for (let i = 0; i < n; i++) parts.push({ x: fx() * W, y: -10 - fx() * H * 0.3, vx: (fx() - 0.5) * 120, vy: 80 + fx() * 160,
      life: 2.5 + fx() * 1.5, max: 4, c: cols[i % cols.length], r: 4 + fx() * 4, g: 60, rect: true, rot: fx() * 6, vr: (fx() - 0.5) * 10 });
  }
  function floatTxt(x, y, t, c = '#ffcf2e', size = 1) { floats.push({ x, y, t, c, life: 1, size }); }
  let bannerEl = null;
  function banner(t, s) { if (!G) return; G.bannerT = s; bannerEl.textContent = t; bannerEl.classList.add('on'); }

  // ---- HUD ----
  function renderSlots() {
    $('#prSlots').innerHTML = G.order.map(o => `<span class="slot${o.got ? ' got' : ''}"><img src="/games/pumocman/pumocman/ingredients/${o.n}.webp" alt="${ING_NAME[o.n]}" title="${ING_NAME[o.n]}">${o.got ? '<em>\uE61D</em>' : ''}</span>`).join('');
    $('#prOlbl').textContent = G.carrying ? '¡A entregar!' : 'Pedido';
    $('.order').classList.toggle('ready', G.carrying);
  }
  function renderLives() {
    let h = ''; for (let i = 0; i < tune.lives; i++) h += `<img class="${i < G.lives ? '' : 'lost'}" src="/games/pumocman/pumocman/porcion.webp" alt="">`;
    $('.lives').innerHTML = h;
  }
  let hudScore = -1, hudDels = -1;
  function updateHud() {
    const s = Math.floor(G.score); if (s !== hudScore) { hudScore = s; $('#prScore').textContent = s; }
    if (G.dels !== hudDels) { hudDels = G.dels; $('#prDels').textContent = G.dels; }
    const max = G.kids ? tune.time_max_kids : tune.time_max, f = Math.max(0, G.time / max), el = $('#prTime');
    el.style.width = (f * 100).toFixed(1) + '%';
    el.className = f < 0.25 ? 'low' : f < 0.5 ? 'mid' : '';
  }

  // ---- Actions ----
  function move(d) {
    if (state !== 'play') return;
    const n = Math.max(0, Math.min(2, G.lane + d)); if (n === G.lane) return;
    G.lane = n; G.tilt = d; sfx.lane();
  }
  function hurt(e, why) {
    if (G.invT > 0) return;
    G.lives--; G.invT = tune.invuln; G.slowT = 0; G.streak = 0; shakeT = 0.35; flash = 0.25;
    sfx.hit(); renderLives();
    const x = laneX(G.lx), y = PY * H;
    burst(x, y, '#e3173e', 16, 300); burst(x, y, '#ffcf2e', 8, 200);
    floatTxt(x, y - LW * 0.5, '¡Ay!', '#ff6b7f', 1.2);
    if (G.lives <= 0) endRun('¡Te quedaste sin porciones!');
  }
  function pickup(e) {
    const x = laneX(e.lx), y = e.y * H;
    const slot = !G.carrying && G.order.find(o => !o.got && o.n === e.n);
    if (slot) {
      slot.got = true; G.score += tune.pts_token; sfx.pick(); burst(x, y, '#ffcf2e', 14);
      floatTxt(x, y, '+' + tune.pts_token);
      if (G.order.every(o => o.got)) {
        G.carrying = true; G.needHouse = true; G.houseIn = tune.house_delay_rows; sfx.full();
        floatTxt(laneX(G.lx), PY * H - LW, '¡Pizza lista!', '#fff8ec', 1.3);
        banner('\uE674 ¡Pizza lista! Busca la bandera verde', 2.2);
      }
      renderSlots();
    } else {
      G.score += tune.pts_other; sfx.other(); burst(x, y, ING_COLOR[e.n] || '#fff', 8, 160);
      floatTxt(x, y, '+' + tune.pts_other, '#fff8ec', 0.8);
    }
  }
  function deliver(e) {
    G.dels++; G.streak++;
    const pts = tune.pts_delivery + tune.pts_streak * (G.streak - 1);
    G.score += pts;
    const max = G.kids ? tune.time_max_kids : tune.time_max;
    G.time = Math.min(max, G.time + (G.kids ? tune.time_refill_kids : tune.time_refill));
    sfx.deliver();
    const hx = e.side === 'L' ? roadX - sideW * 0.4 : roadX + roadW + sideW * 0.4, y = e.y * H;
    burst(laneX(G.lx), PY * H, '#2fd05a', 22, 320); burst(laneX(G.lx), PY * H, '#ffcf2e', 14, 260);
    floatTxt(laneX(G.lx), PY * H - LW * 0.7, '+' + pts, '#ffcf2e', 1.5);
    floatTxt(laneX(G.lx), PY * H - LW * 1.25, G.streak > 1 ? `¡Entregada! x${G.streak}` : '¡Entregada!', '#2fd05a', 1.1);
    banner('\uE693 ¡+tiempo! Nuevo pedido', 1.8);
    newOrder();
  }
  function endRun(why) {
    if (state !== 'play') return;
    G.why = why; state = 'dying'; G.dieT = 0.9; sfx.over();
  }
  function showOver() {
    state = 'over';
    const s = Math.floor(G.score), mode = SAVE.mode, rec = s > SAVE.best[mode];
    submitScore(s);
    if (rec) { SAVE.best[mode] = s; persist(); }
    $('#prFinal').textContent = s; $('#prWhy').textContent = G.why;
    $('#prRec').hidden = !(rec && s > 0);
    $('#prBestO').textContent = `Récord (${mode === 'kids' ? 'Peques' : 'Normal'}): ${SAVE.best[mode]}`;
    $('#prDelsO').textContent = `Pizzas entregadas: ${G.dels}`;
    $('#prOverT').textContent = rec && s > 0 ? '¡Récord!' : '¡Fin del reparto!';
    if (rec && s > 0) { confetti(140); sfx.record(); }
    show('prOver');
  }

  // ---- Screens ----
  function show(id) {
    root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id));
  }
  function goTitle() {
    state = 'title'; G = null; $('.hud').hidden = true; parts.length = 0; floats.length = 0;
    show('prTitle'); refreshTitle();
  }
  function refreshTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === SAVE.mode));
    const b = SAVE.best[SAVE.mode];
    $('#prBestT').textContent = b > 0 ? `\uE697 Récord ${SAVE.mode === 'kids' ? 'Peques' : 'Normal'}: ${b}` : 'Peques: más lento y con más tiempo.';
  }
  function pause() { if (state !== 'play' && state !== 'count') return; G.pausedFrom = state; state = 'pause'; show('prPause'); }
  function resume() { if (state !== 'pause') return; state = G.pausedFrom || 'play'; show(null); last = performance.now(); }

  // ---- Update ----
  let lastCount = -1;
  function update(dt) {
    // effects always run
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.rot != null) p.rot += p.vr * dt; }
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.life -= dt * 0.9; f.y -= 60 * dt; if (f.life <= 0) floats.splice(i, 1); }
    shakeT = Math.max(0, shakeT - dt); flash = Math.max(0, flash - dt);
    if (G && G.bannerT > 0) { G.bannerT -= dt; if (G.bannerT <= 0) bannerEl.classList.remove('on'); }

    if (state === 'title' || state === 'help') { scrollWorld(demoSpeed * dt); return; }
    if (!G) return;
    if (state === 'count') {
      countT += dt; const c = Math.floor(countT / 0.6);
      if (c !== lastCount) { lastCount = c; if (c < 3) sfx.count(); else sfx.go(); }
      if (countT >= 2.0) { state = 'play'; }
      updateHud(); return;
    }
    if (state === 'dying') {
      G.dieT -= dt; scrollWorld(G.speed * 0.15 * dt);
      if (G.dieT <= 0) showOver(); return;
    }
    if (state !== 'play') return;

    G.t += dt;
    const base = Math.min(tune.speed_max, tune.speed_start + tune.speed_gain * G.t) * (G.kids ? tune.kids_speed_mult : 1);
    G.slowT += dt;
    const slowF = G.slowT < tune.hit_recover ? tune.hit_slow + (1 - tune.hit_slow) * (G.slowT / tune.hit_recover) : 1;
    G.speed = base * slowF;
    const dy = G.speed * dt;
    G.invT = Math.max(0, G.invT - dt);
    G.time -= dt;
    G.score += dy * 4; // a trickle of distance points
    // low-time ticks
    const max = G.kids ? tune.time_max_kids : tune.time_max;
    if (G.time < max * 0.25) { G.tickT -= dt; if (G.tickT <= 0) { G.tickT = 0.5; sfx.tick(); } }
    if (G.time <= 0) { G.time = 0; updateHud(); endRun('¡Se acabó el tiempo!'); return; }

    // lane slide
    const k = 1 - Math.exp(-tune.lane_speed * dt);
    G.lx += (G.lane - G.lx) * k; G.tilt *= Math.exp(-8 * dt);

    // spawning
    G.rowT -= dy;
    while (G.rowT <= 0) { spawnRow(); G.rowT += tune.row_gap * (0.85 + rng() * 0.35); }

    scrollWorld(dy);
    const py = PY;
    for (let i = G.ents.length - 1; i >= 0; i--) {
      const e = G.ents[i], prevY = e.y;
      e.y += dy;
      if (e.k === 'veg') e.lx += e.vx * dt;
      if (e.k === 'house') {
        if (!e.done && prevY < py && e.y >= py) {
          e.done = true;
          if (G.kids || Math.round(G.lx) === e.lane) deliver(e);
          else { sfx.miss(); G.needHouse = true; G.houseIn = tune.house_delay_rows; floatTxt(laneX(G.lx), PY * H - LW * 0.6, '¡Uy! Te pasaste', '#fff8ec', 1); banner('Pasa por el carril de la bandera \uE68B', 2.2); }
        }
      } else if (!e.gone) {
        const dl = Math.abs(e.lx - G.lx), dyPx = Math.abs(e.y - py) * H;
        if (e.k === 'tok' && dl < 0.6 && dyPx < LW * 0.5) { e.gone = true; pickup(e); }
        else if ((e.k === 'cone' || e.k === 'veg') && dl < 0.5 && dyPx < LW * 0.42) { if (G.invT <= 0) { e.gone = e.k === 'cone'; if (e.k === 'cone') e.fly = 1; hurt(e); } }
        else if (e.k === 'puddle' && dl < 0.5 && dyPx < LW * 0.35) { if (G.invT <= 0) { burst(laneX(e.lx), e.y * H, '#6fc6ff', 14, 200); hurt(e); } }
        if (state !== 'play') return;
      }
      if (e.y > 1.25 || (e.k === 'tok' && e.gone) || (e.k === 'veg' && (e.lx < -2 || e.lx > 4))) G.ents.splice(i, 1);
    }
    // record during the run
    if (!G.recShown && G.best > 0 && G.score > G.best) {
      G.recShown = true; confetti(70); sfx.record(); banner('\uE697 ¡Nuevo récord!', 2);
    }
    updateHud();
  }
  function scrollWorld(dy) {
    dist += dy;
    for (const d of decor) d.y += dy;
    for (let i = decor.length - 1; i >= 0; i--) if (decor[i].y > 1.3) decor.splice(i, 1);
    for (const side of ['L', 'R']) {
      let top = 1.3; for (const d of decor) if (d.side === side && d.y < top) top = d.y;
      while (top > -0.3) { top -= 0.16 + fx() * 0.14; decor.push({ side, y: top, kind: fx() < 0.6 ? 'bld' : 'tree', c: ['#ff9db0', '#ffcf2e', '#9ad7ff', '#c7a6ff', '#ffb36b', '#a8e6a1'][Math.floor(fx() * 6)], s: 0.7 + fx() * 0.5 }); }
    }
  }

  // ---- Render ----
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function drawImgFit(im, cx, cy, w, fallback) {
    if (im && im.ok) { const h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); }
    else fallback();
  }
  function circle(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  function drawBackground() {
    ctx.fillStyle = '#2d1470'; ctx.fillRect(0, 0, W, H);
    // sidewalks
    const sw = Math.max(6, LW * 0.16);
    ctx.fillStyle = '#c9bde6'; ctx.fillRect(roadX - sw, 0, sw, H); ctx.fillRect(roadX + roadW, 0, sw, H);
    // decor
    for (const d of decor) {
      const y = d.y * H, avail = sideW - sw;
      if (avail < 14) continue;
      const s = Math.min(avail * 0.8, LW * 0.9) * d.s;
      const x = d.side === 'L' ? roadX - sw - avail * 0.5 : roadX + roadW + sw + avail * 0.5;
      if (d.kind === 'tree') { circle(x, y + s * 0.1, s * 0.32, '#1f7a3a'); circle(x - s * 0.08, y, s * 0.26, '#2fa84f'); }
      else { ctx.fillStyle = 'rgba(0,0,0,.25)'; rrect(x - s / 2 + 4, y - s / 2 + 5, s, s, 8); ctx.fill();
        ctx.fillStyle = d.c; rrect(x - s / 2, y - s / 2, s, s, 8); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)'; rrect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.6, 5); ctx.fill(); }
    }
    // road
    ctx.fillStyle = '#2a2748'; ctx.fillRect(roadX, 0, roadW, H);
    // curb stripes
    const per = LW * 0.5, off = (dist * H) % per, cw = Math.max(4, LW * 0.06);
    for (let y = -per + off; y < H; y += per) {
      ctx.fillStyle = '#e3173e'; ctx.fillRect(roadX - cw, y, cw, per / 2); ctx.fillRect(roadX + roadW, y, cw, per / 2);
      ctx.fillStyle = '#fff8ec'; ctx.fillRect(roadX - cw, y + per / 2, cw, per / 2); ctx.fillRect(roadX + roadW, y + per / 2, cw, per / 2);
    }
    // lane dashes
    const dp = LW * 0.9, doff = (dist * H) % dp;
    ctx.fillStyle = 'rgba(255,248,236,.55)';
    for (let l = 1; l < 3; l++) { const x = roadX + LW * l - 2; for (let y = -dp + doff; y < H; y += dp) ctx.fillRect(x, y, 4, dp * 0.5); }
  }

  function drawHouse(e) {
    const y = e.y * H, sw = Math.max(6, LW * 0.16);
    const hw = Math.max(Math.min(sideW * 0.8, LW * 1.1), LW * 0.55);
    const L = e.side === 'L';
    const cx = L ? roadX - sw - hw * 0.5 + Math.max(0, hw - (sideW - sw)) * 0.5 : roadX + roadW + sw + hw * 0.5 - Math.max(0, hw - (sideW - sw)) * 0.5;
    // lane glow
    if (!e.done && G && G.carrying !== false) {
      const t = performance.now() / 300;
      const g = ctx.createLinearGradient(0, y - H * 0.35, 0, y + LW * 0.4);
      g.addColorStop(0, 'rgba(47,208,90,0)'); g.addColorStop(1, `rgba(47,208,90,${0.32 + Math.sin(t) * 0.1})`);
      ctx.fillStyle = g; ctx.fillRect(roadX + LW * e.lane, y - H * 0.35, LW, H * 0.35 + LW * 0.4);
    }
    // house
    ctx.fillStyle = 'rgba(0,0,0,.3)'; rrect(cx - hw / 2 + 5, y - hw * 0.35 + 6, hw, hw * 0.75, 8); ctx.fill();
    ctx.fillStyle = '#fff8ec'; rrect(cx - hw / 2, y - hw * 0.35, hw, hw * 0.75, 8); ctx.fill();
    ctx.fillStyle = '#e3173e'; ctx.beginPath(); ctx.moveTo(cx - hw * 0.6, y - hw * 0.3); ctx.lineTo(cx, y - hw * 0.8); ctx.lineTo(cx + hw * 0.6, y - hw * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a4dff'; rrect(cx - hw * 0.12, y + hw * 0.05, hw * 0.24, hw * 0.35, 4); ctx.fill();
    // flag on the curb side
    const fx0 = L ? roadX - sw * 0.5 : roadX + roadW + sw * 0.5, fh = LW * 0.9, wave = Math.sin(performance.now() / 150) * LW * 0.04;
    ctx.fillStyle = '#1f1d3a'; ctx.fillRect(fx0 - 2, y - fh, 4, fh);
    ctx.fillStyle = e.done ? '#888' : '#2fd05a';
    ctx.beginPath(); const dir = L ? 1 : -1;
    ctx.moveTo(fx0, y - fh); ctx.lineTo(fx0 + dir * LW * 0.42, y - fh + LW * 0.12 + wave); ctx.lineTo(fx0, y - fh + LW * 0.3); ctx.closePath(); ctx.fill();
    if (!e.done) { ctx.font = `${Math.round(LW * 0.3)}px PumoIcons, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('\uE674', fx0 + dir * LW * 0.2, y - fh - LW * 0.08); }
  }

  function drawEnt(e) {
    const x = laneX(e.lx), y = e.y * H, s = LW * 0.62;
    if (e.k === 'tok') {
      const bob = Math.sin(performance.now() / 220 + e.ph) * LW * 0.04;
      const needed = G && !G.carrying && G.order.some(o => !o.got && o.n === e.n);
      circle(x, y + s * 0.42, s * 0.36, 'rgba(0,0,0,.25)');
      if (needed) { circle(x, y + bob, s * 0.58, `rgba(255,207,46,${0.35 + Math.sin(performance.now() / 150) * 0.15})`); }
      circle(x, y + bob, s * 0.5, needed ? '#ffcf2e' : '#fff8ec');
      circle(x, y + bob, s * 0.43, '#ffffff');
      drawImgFit(IMG[e.n], x, y + bob, s * 0.72, () => { circle(x, y + bob, s * 0.3, ING_COLOR[e.n]); });
    } else if (e.k === 'cone') {
      const w = s * 0.8, h = s * 0.95;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 4, y + h * 0.45, w * 0.55, w * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(x, y - h / 2); ctx.lineTo(x + w / 2, y + h * 0.4); ctx.lineTo(x - w / 2, y + h * 0.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff8ec'; ctx.fillRect(x - w * 0.27, y - h * 0.02, w * 0.54, h * 0.13);
      ctx.fillStyle = '#d95a00'; rrect(x - w * 0.6, y + h * 0.36, w * 1.2, h * 0.14, 4); ctx.fill();
    } else if (e.k === 'puddle') {
      ctx.fillStyle = '#3d8fd6'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.62, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6fc6ff'; ctx.beginPath(); ctx.ellipse(x - s * 0.08, y - s * 0.04, s * 0.45, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(x - s * 0.22, y - s * 0.1, s * 0.12, s * 0.05, -0.4, 0, Math.PI * 2); ctx.fill();
    } else if (e.k === 'veg') {
      const w = s * 1.05, step = Math.sin(performance.now() / 90) * 0.12;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y + w * 0.5, w * 0.4, w * 0.13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.rotate(step); if (e.vx < 0) ctx.scale(-1, 1);
      drawImgFit(IMG[e.v], 0, 0, w, () => { circle(0, 0, w * 0.42, VEG_COLOR[e.v]); });
      ctx.restore();
    }
  }

  function drawPlayer() {
    const x = laneX(G ? G.lx : 1), y = PY * H, s = LW * 0.78;
    if (G && G.invT > 0 && Math.floor(G.invT * 12) % 2 === 0) return;
    const dying = state === 'dying' || state === 'over';
    ctx.save(); ctx.translate(x, y); ctx.rotate((G ? G.tilt : 0) * 0.18 + (dying ? 0.5 : 0));
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(4, s * 0.5, s * 0.34, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    // speed lines
    if (state === 'play') { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { const len = s * (0.3 + ((performance.now() / 60 + i * 7) % 10) / 25); ctx.beginPath(); ctx.moveTo(i * s * 0.18, s * 0.66); ctx.lineTo(i * s * 0.18, s * 0.66 + len); ctx.stroke(); } }
    // wheels
    ctx.fillStyle = '#16142b'; rrect(-s * 0.09, -s * 0.62, s * 0.18, s * 0.26, 6); ctx.fill(); rrect(-s * 0.1, s * 0.34, s * 0.2, s * 0.3, 6); ctx.fill();
    // scooter body
    ctx.fillStyle = '#a80a2a'; rrect(-s * 0.26, -s * 0.2, s * 0.52, s * 0.66, s * 0.16); ctx.fill();
    const g = ctx.createLinearGradient(0, -s * 0.2, 0, s * 0.45); g.addColorStop(0, '#ff4a5c'); g.addColorStop(1, '#d70f31');
    ctx.fillStyle = g; rrect(-s * 0.24, -s * 0.22, s * 0.48, s * 0.6, s * 0.15); ctx.fill();
    // handlebar
    ctx.fillStyle = '#1f1d3a'; rrect(-s * 0.36, -s * 0.42, s * 0.72, s * 0.08, 4); ctx.fill();
    ctx.fillStyle = '#ffcf2e'; circle(0, -s * 0.5, s * 0.06, '#ffcf2e');
    // pizza box on the back
    if (G && G.carrying) {
      ctx.fillStyle = '#d9a35f'; rrect(-s * 0.3, s * 0.18, s * 0.6, s * 0.42, 6); ctx.fill();
      ctx.fillStyle = '#efc489'; rrect(-s * 0.26, s * 0.21, s * 0.52, s * 0.36, 5); ctx.fill();
      drawImgFit(IMG.emblem, 0, s * 0.39, s * 0.26, () => circle(0, s * 0.39, s * 0.1, '#e3173e'));
    }
    // Pumo
    drawImgFit(IMG.hero, 0, -s * 0.08, s * 0.82, () => { circle(0, -s * 0.08, s * 0.36, '#8a4dff'); circle(-s * 0.1, -s * 0.14, s * 0.07, '#fff'); circle(s * 0.1, -s * 0.14, s * 0.07, '#fff'); });
    ctx.restore();
  }

  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    let sx = 0, sy = 0;
    if (shakeT > 0) { const m = tune.shake * (shakeT / 0.35); sx = (fx() - 0.5) * 2 * m; sy = (fx() - 0.5) * 2 * m; }
    ctx.save(); ctx.translate(sx, sy);
    drawBackground();
    if (G) {
      for (const e of G.ents) if (e.k === 'house') drawHouse(e);
      for (const e of G.ents) if (e.k === 'puddle') drawEnt(e);
      const rest = G.ents.filter(e => e.k !== 'house' && e.k !== 'puddle' && !e.gone).sort((a, b) => a.y - b.y);
      for (const e of rest) if (e.y < PY) drawEnt(e);
      drawPlayer();
      for (const e of rest) if (e.y >= PY) drawEnt(e);
    } else drawPlayer();
    // particles & floats
    for (const p of parts) {
      ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c;
      if (p.rect) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of floats) {
      const sz = Math.round(Math.max(18, LW * 0.24) * f.size);
      ctx.globalAlpha = Math.min(1, f.life * 2); ctx.font = `900 ${sz}px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif`;
      ctx.lineWidth = Math.max(3, sz * 0.18); ctx.strokeStyle = '#1f1d3a'; ctx.strokeText(f.t, f.x, f.y); ctx.fillStyle = f.c; ctx.fillText(f.t, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (flash > 0) { ctx.fillStyle = `rgba(227,23,62,${flash * 1.2})`; ctx.fillRect(0, 0, W, H); }
    // touch hints
    if (G && (state === 'play' || state === 'count') && G.t < 6) {
      ctx.globalAlpha = 0.35 * Math.min(1, (6 - G.t) / 2); ctx.fillStyle = '#fff';
      const r = Math.min(34, LW * 0.3), yy = H - r * 1.6;
      ctx.font = `900 ${Math.round(r * 1.2)}px PumoIcons, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      circle(r * 1.5, yy, r, 'rgba(255,255,255,.35)'); circle(W - r * 1.5, yy, r, 'rgba(255,255,255,.35)');
      ctx.fillStyle = '#fff'; ctx.fillText('\uE66A', r * 1.5, yy); ctx.fillText('\uE675', W - r * 1.5, yy);
      ctx.globalAlpha = 1;
    }
    // countdown
    if (state === 'count') {
      const c = Math.floor(countT / 0.6), t = (countT % 0.6) / 0.6, label = c < 3 ? String(3 - c) : '¡YA!';
      const sz = Math.round(Math.min(W, H) * 0.22 * (1.3 - t * 0.3));
      ctx.globalAlpha = c < 3 ? 1 - t * 0.4 : Math.max(0, 1 - (countT - 1.8) * 5);
      ctx.font = `900 ${sz}px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = sz * 0.12; ctx.strokeStyle = '#1f1d3a'; ctx.strokeText(label, W / 2, H * 0.45);
      ctx.fillStyle = c < 3 ? '#fff8ec' : '#ffcf2e'; ctx.fillText(label, W / 2, H * 0.45);
      ctx.globalAlpha = 1;
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (state !== 'pause') update(dt);
    render();
  }

  // ---- Input ----
  on(window, 'keydown', e => {
    const k = e.key;
    if (state === 'play') {
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); move(-1); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); move(1); }
      else if (k === 'p' || k === 'P' || k === 'Escape') pause();
    } else if (state === 'count' && (k === 'Escape' || k === 'p' || k === 'P')) pause();
    else if (state === 'pause' && (k === 'Escape' || k === 'p' || k === 'P' || k === 'Enter' || k === ' ')) { e.preventDefault(); resume(); }
    else if (state === 'title' && (k === 'Enter' || k === ' ') && !(e.target && e.target.closest && e.target.closest('button,a'))) { e.preventDefault(); ac(); startRun(); }
    else if (state === 'over' && (k === 'Enter' || k === ' ') && !(e.target && e.target.closest && e.target.closest('button,a'))) { e.preventDefault(); startRun(); }
  });
  let ptr = null;
  on(cv, 'pointerdown', e => {
    ac(); if (state !== 'play') return;
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, acted: false };
  });
  on(cv, 'pointermove', e => {
    if (!ptr || ptr.id !== e.pointerId || ptr.acted) return;
    const dx = e.clientX - ptr.x;
    if (Math.abs(dx) > 28) { ptr.acted = true; move(dx > 0 ? 1 : -1); }
  });
  on(cv, 'pointerup', e => {
    if (!ptr || ptr.id !== e.pointerId) return;
    if (!ptr.acted) { const r = cv.getBoundingClientRect(); move(e.clientX - r.left < laneX(G ? G.lx : 1) ? -1 : 1); }
    ptr = null;
  });
  on(cv, 'pointercancel', () => { ptr = null; });
  on(cv, 'contextmenu', e => e.preventDefault());
  on(root, 'click', e => {
    const arrow=e.target.closest('[data-dir]');
    if(arrow && state==='play'){ac();move(Number(arrow.dataset.dir));return}
    const nv = e.target.closest('[data-nav]');
    if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const m = e.target.closest('[data-mode]');
    if (m) { ac(); sfx.click(); SAVE.mode = m.dataset.mode; persist(); refreshTitle(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    ac(); const a = b.dataset.a;
    if (a === 'mute') { setMuted(!SAVE.muted); sfx.click(); return; }
    sfx.click();
    if (a === 'play' || a === 'again') startRun();
    else if (a === 'help') { state = 'help'; show('prHelp'); }
    else if (a === 'back') { state = 'title'; show('prTitle'); refreshTitle(); }
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'menu') goTitle();
  });
  on(window, 'resize', resize);
  on(document, 'visibilitychange', () => { if (document.hidden) { pause(); persist(); } });
  let ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(root); }

  bannerEl = $('#prBanner');
  resize(); setMuted(SAVE.muted); goTitle();
  scrollWorld(0);
  last = performance.now(); raf = requestAnimationFrame(frame);
  // Test hook: ?scene=play starts a run right away.
  if (params.get('scene') === 'play') startRun();

  return () => {
    cancelAnimationFrame(raf); raf = 0;
    if (ro) ro.disconnect();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    root.innerHTML = '';
  };
}
