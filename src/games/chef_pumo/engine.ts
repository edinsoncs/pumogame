// @ts-nocheck -- DOM game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Chef Pumo: build the pizza each customer asks for, bake it golden and serve it before their
// patience runs out. 5 days of 8 customers, new ingredients each day.
import {score as submitScore} from '@/lib/scores';
import { CONFIG } from './config';

const ING = {
  queso: 'Queso', tomate: 'Tomate', pina: 'Piña', pimiento_rojo: 'Pimiento rojo', bacon: 'Bacon',
  aceituna_negra: 'Aceituna negra', champinon: 'Champiñón', jamon: 'Jamón', huevo: 'Huevo',
  pimiento_verde: 'Pimiento verde', pepperoni: 'Pepperoni', cebolla: 'Cebolla', atun: 'Atún',
  chile: 'Chile', roquefort: 'Roquefort', albahaca: 'Albahaca',
};
/** Ingredients unlocked on each day (day 1 = first row). */
const UNLOCK = [
  ['queso', 'tomate', 'jamon', 'champinon', 'pepperoni'],
  ['aceituna_negra', 'pimiento_verde'],
  ['pina', 'bacon', 'cebolla'],
  ['pimiento_rojo', 'atun', 'huevo'],
  ['chile', 'roquefort', 'albahaca'],
];
const ICON = id => `/games/pumocman/pumocman/ingredients/${id}.webp`;
const HOME = '/games/pumocman/home/';
const CAST = [
  { name: 'Bruno Brócoli', img: HOME + 'broccoli.webp', f: '' },
  { name: 'Zoe Zanahoria', img: HOME + 'carrot.webp', f: '' },
  { name: 'Berta Berenjena', img: HOME + 'eggplant.webp', f: '' },
  { name: 'Coco Coliflor', img: HOME + 'cauliflower.webp', f: '' },
  { name: 'Pumi', img: HOME + 'purple_hero.webp', f: 'hue-rotate(70deg) saturate(1.2)' },
  { name: 'Tito', img: HOME + 'purple_hero.webp', f: 'hue-rotate(-110deg)' },
  { name: 'Lulú', img: HOME + 'purple_hero.webp', f: 'hue-rotate(150deg) saturate(1.3)' },
];
const KEYS = '1234567890qwerty';
const BAKE_TXT = { raw: '\uE637 ¡Cruda!', ok: '\uE633 ¡Doradita!', perfect: '\uE68C ¡Perfecta!', burnt: '\uE63E ¡Quemada!' };

const MARKUP = `
<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="twrap">
    <div class="cover" role="img" aria-label="Chef Pumo con una pizza"></div>
    <div class="tcol">
      <h1 class="logo">Chef <b>Pumo</b></h1>
      <p class="tag">Prepara la pizza que pide cada cliente y sácala del horno doradita.</p>
      <div class="modes" role="group" aria-label="Modo de juego">
        <button class="chip" data-mode="peques">\uE691 Peques</button>
        <button class="chip" data-mode="normal">\uE63E Normal</button>
      </div>
      <button class="btn go big" data-a="play">\uE675 Jugar</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
      <p class="best"></p>
    </div>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic"><img src="${HOME}broccoli.webp" alt=""><span class="mini-bub"><img src="${ICON('queso')}" alt=""><b>×2</b></span></div>
        <p>Llega un cliente. Su globo dice qué pizza quiere.</p></li>
      <li><div class="pic"><span class="tapme"><img src="${ICON('pepperoni')}" alt=""></span><span class="hand">\uE648</span></div>
        <p>Toca los ingredientes (o arrástralos) para ponerlos en la pizza. ¡Justo los que pide!</p></li>
      <li><div class="pic"><span class="mini-bar"><i></i><em>\uE68C</em></span></div>
        <p>Toca <b>Al horno</b> y luego <b>¡Sacar!</b> cuando la barra esté en la zona dorada.</p></li>
      <li><div class="pic"><span class="big-emo">\uE60F</span><span class="mini-hearts">\uE655\uE655\uE656</span></div>
        <p>Sirve antes de que se acaben sus corazones. ¡Más rápido, más propina!</p></li>
    </ol>
    <p class="keys">Teclado: <b>1–9, 0, Q–Y</b> ponen ingredientes · <b>Espacio</b> horno / sacar / servir · <b>⌫</b> quita el último · <b>Esc</b> pausa</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="play">¡A cocinar!</button>
    </div>
  </div>
</section>

<section class="scr game" data-s="game" data-ph="wait">
  <header class="hud">
    <button class="hbtn" data-a="pause" aria-label="Pausa">\uE671</button>
    <div class="hday"><b class="dayn">Día 1</b><span class="queue"></span></div>
    <div class="hpill hscore"><small>Puntos</small><b class="score">0</b></div>
    <div class="hpill hcoins"><span class="coin"></span><b class="coins">0</b></div>
    <button class="hbtn mute" data-a="mute" aria-label="Sonido">\uE699</button>
  </header>
  <div class="stage">
    <div class="counter">
      <div class="cust"><div class="react"></div><img class="who" alt=""><div class="hearts"></div><div class="cname"></div></div>
      <div class="bubble"><div class="ord"></div></div>
    </div>
    <div class="board">
      <div class="peel"></div>
      <div class="pz"><div class="glow"></div><div class="dough"><div class="sauce"></div><div class="tops"></div></div></div>
      <div class="chef"><div class="hat"></div><img src="${HOME}purple_hero.webp" alt="Chef Pumo"></div>
      <div class="combo"></div>
    </div>
    <div class="panel">
      <div class="shelfwrap">
        <div class="shelf"></div>
        <div class="oven">
          <div class="otitle" aria-label="Horno PUMO">PUMO</div>
          <div class="bar"><div class="fill"></div><div class="zone"><span>\uE68C</span></div><div class="mark"><img src="${HOME}pizza_slice_small.webp" alt=""></div></div>
          <div class="ohint"></div>
        </div>
      </div>
      <div class="acts">
        <button class="btn ghost" data-a="clear" data-ph="build">\uE689 Limpiar</button>
        <button class="btn red" data-a="bake" data-ph="build">\uE63E Al horno</button>
        <button class="btn go wide" data-a="take" data-ph="bake">\uE64C ¡Sacar!</button>
        <button class="btn ghost" data-a="trash" data-ph="out">\uE695 Tirar</button>
        <button class="btn go" data-a="serve" data-ph="out">\uE60F Servir</button>
        <span class="waitmsg" data-ph="wait">Esperando cliente…</span>
      </div>
    </div>
  </div>
  <div class="banner"></div>
</section>

<div class="modal"><div class="card"></div></div>
<div class="fx"></div>
`;

/**
 * Mounts Chef Pumo into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, listeners and sound and empties root.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels. */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);

  // ---- Randomness: orders/customers through rng(); topping spots and effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  let rng = makeRng(SEED);
  const fx = makeRng(SEED * 7919 + 13);
  const ri = n => Math.floor(rng() * n);

  // ---- Save ----
  const KEY = 'pumo.chef_pumo.save';
  let SAVE = { v: 1, muted: false, mode: 'normal', best: { peques: 0, normal: 0 } };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) SAVE = { ...SAVE, ...s, best: { ...SAVE.best, ...(s.best || {}) } }; } catch (e) { /* no save */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }

  // ---- Sound (synthesized) ----
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted) return; const a = ac(); if (!a) return;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(v * tune.volume, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  function noise(d, v, freq) {
    if (SAVE.muted) return; const a = ac(); if (!a) return;
    const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (fx() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v * tune.volume;
    s.connect(f).connect(g).connect(a.destination); s.start();
  }
  const sfx = {
    click: () => tone(660, 0.06, 'square', 0.1),
    pop: () => tone(480 + fx() * 300, 0.1, 'triangle', 0.32, 1100),
    unpop: () => tone(520, 0.12, 'triangle', 0.25, 200),
    no: () => tone(200, 0.15, 'square', 0.12, 160),
    oven: () => { noise(0.6, 0.35, 700); tone(160, 0.45, 'sawtooth', 0.07, 90); },
    sizzle: () => noise(0.07, 0.08, 3200),
    ding: () => { tone(1320, 0.3, 'sine', 0.25); tone(1760, 0.35, 'sine', 0.18, 0, 0.08); },
    take: () => tone(300, 0.18, 'triangle', 0.3, 640),
    perfect: () => [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.2, 'triangle', 0.22, 0, i * 0.07)),
    happy: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.22, 0, i * 0.08)),
    coin: () => { tone(988, 0.06, 'square', 0.1); tone(1319, 0.12, 'square', 0.1, 0, 0.05); },
    wrong: () => { tone(260, 0.3, 'sawtooth', 0.16, 130); },
    burnt: () => { noise(0.5, 0.35, 400); tone(150, 0.45, 'sawtooth', 0.14, 70); },
    angry: () => { tone(320, 0.2, 'square', 0.14, 200); tone(240, 0.35, 'square', 0.14, 110, 0.18); },
    tick: () => tone(880, 0.05, 'square', 0.07),
    bell: () => { tone(1568, 0.5, 'sine', 0.22); tone(2093, 0.45, 'sine', 0.1, 0, 0.02); },
    trash: () => tone(420, 0.3, 'sawtooth', 0.1, 80),
    day: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, 'triangle', 0.2, 0, i * 0.11)),
  };
  function setMuted(m) {
    SAVE.muted = m; persist();
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }

  // ---- Elements ----
  const E = {
    game: $('.game'), shelf: $('.shelf'), ord: $('.ord'), tops: $('.tops'), pz: $('.pz'), dough: $('.dough'),
    who: $('.who'), cust: $('.cust'), hearts: $('.hearts'), cname: $('.cname'), react: $('.react'), bubble: $('.bubble'),
    fill: $('.fill'), mark: $('.mark'), zone: $('.zone'), bar: $('.bar'), ohint: $('.ohint'), score: $('.score'), coins: $('.coins'),
    dayn: $('.dayn'), queue: $('.queue'), banner: $('.banner'), modal: $('.modal'), card: $('.card'), fxl: $('.fx'),
    board: $('.board'), stage: $('.stage'), combo: $('.combo'), chef: $('.chef'), hcoins: $('.hcoins'),
  };

  let screen = 'title';
  function show(name) { root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name)); screen = name; }

  // ---- Title ----
  function renderTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === SAVE.mode));
    const b = SAVE.best[SAVE.mode] || 0;
    $('.best').textContent = b ? `\uE697 Mejor puntuación (${SAVE.mode === 'peques' ? 'Peques' : 'Normal'}): ${b}` : '5 días · 8 clientes al día';
  }
  function goTitle() { G = null; paused = false; closeModal(); show('title'); renderTitle(); }

  // ---- Game state ----
  let G = null, paused = false;
  const pq = () => G && G.mode === 'peques';
  const unlocked = d => UNLOCK.slice(0, Math.min(d, UNLOCK.length)).flat();

  function newGame() {
    // rng keeps running between games (still deterministic from the seed), so "Otra vez" brings new orders.
    const startDay0 = Math.max(1, Math.min(tune.days, Math.floor(+(params.get('day') || 1)) || 1)); // ?day=N jumps ahead (testing)
    G = { mode: SAVE.mode, day: startDay0, score: 0, coins: 0, combo: 0, bestCombo: 0, happy: 0, perfect: 0, lastWho: null };
    startDay();
  }

  function startDay() {
    Object.assign(G, { n: 0, done: 0, results: [], dstat: { happy: 0, perfect: 0, score: 0, coins: 0 }, cust: null, tops: [], ph: 'wait', wait: tune.day_intro });
    closeModal(); paused = false; show('game');
    buildShelf(); resetPizza(); hideCustomer(); setPh('wait'); hud(); fitSoon();
    const fresh = G.day > 1 ? (UNLOCK[G.day - 1] || []) : [];
    E.banner.innerHTML = `<div class="bn"><b>Día ${G.day}</b>${G.day === 1 ? '<span>¡Abre la pizzería!</span>' : ''}
      ${fresh.length ? `<span>¡Nuevo! ${fresh.map(id => `<img src="${ICON(id)}" alt="${ING[id]}">`).join('')}</span>` : ''}</div>`;
    E.banner.classList.remove('on'); void E.banner.offsetWidth; E.banner.classList.add('on');
    later(() => E.banner.classList.remove('on'), tune.day_intro * 1000);
  }

  function setPh(p) { G.ph = p; E.game.dataset.ph = p; }

  function hud() {
    E.dayn.textContent = `Día ${G.day}/${tune.days}`;
    E.score.textContent = G.score; E.coins.textContent = G.coins;
    const N = tune.customers_per_day;
    let q = '';
    for (let i = 0; i < N; i++) q += `<i class="${G.results[i] || (i === G.done && G.cust ? 'now' : '')}"></i>`;
    E.queue.innerHTML = q;
  }

  // ---- Shelf ----
  function buildShelf() {
    const ids = unlocked(G.day);
    const fresh = G.day > 1 ? (UNLOCK[G.day - 1] || []) : [];
    E.shelf.innerHTML = ids.map((id, i) => `<button class="ing${fresh.includes(id) ? ' fresh' : ''}" data-id="${id}" aria-label="${ING[id]}">
      <img src="${ICON(id)}" alt="" draggable="false"><span class="nm">${ING[id]}</span>${KEYS[i] ? `<span class="k">${KEYS[i].toUpperCase()}</span>` : ''}</button>`).join('');
    E.shelf.style.setProperty('--n', ids.length);
  }

  // ---- Customers ----
  function nextCustomer() {
    const d = G.day, kids = pq();
    let who; do { who = CAST[ri(CAST.length)]; } while (who === G.lastWho);
    G.lastWho = who;
    const pool = unlocked(d).slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = ri(i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    // The first customer of a new day always asks for something new.
    const fresh = d > 1 ? (UNLOCK[d - 1] || []) : [];
    if (G.n === 0 && fresh.length) { const f = fresh[ri(fresh.length)]; pool.splice(pool.indexOf(f), 1); pool.unshift(f); }
    let maxT, minT, cmax;
    if (kids) { maxT = Math.min(tune.peques_max_types, 1 + Math.ceil(d / 2)); minT = 1; cmax = Math.min(tune.peques_max_count, 1 + Math.floor(d / 3)); }
    else { maxT = Math.min(tune.max_types, 2 + Math.floor((d - 1) * 3 / 4)); minT = Math.max(2, maxT - 1); cmax = Math.min(tune.max_count, 1 + Math.ceil(d / 2)); }
    maxT = Math.min(maxT, pool.length); minT = Math.min(minT, maxT);
    const types = minT + ri(maxT - minT + 1);
    const order = pool.slice(0, types).map(id => ({ id, n: 1 + ri(cmax) }));
    const units = order.reduce((s, o) => s + o.n, 0);
    const max = (Math.max(12, tune.patience_time - tune.patience_drop * (d - 1)) + tune.patience_per_item * units) * (kids ? tune.peques_patience_mult : 1);
    G.cust = { who, order, pat: max, max, hearts: tune.hearts, gone: false };
    G.n++;
    E.who.src = who.img; E.who.style.filter = who.f; E.cname.textContent = who.name; E.react.textContent = '';
    E.cust.classList.add('here'); E.bubble.classList.add('here'); E.bubble.classList.remove('low');
    E.cust.animate([{ transform: 'translateX(130%)' }, { transform: 'translateX(-6%)', offset: 0.75 }, { transform: 'none' }], { duration: 550, easing: 'ease-out' });
    E.bubble.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 300, fill: 'backwards', easing: 'ease-out' });
    renderHearts(); renderOrder(); resetPizza(); setPh('build'); hud(); sfx.bell();
  }
  function hideCustomer() { E.cust.classList.remove('here'); E.bubble.classList.remove('here'); E.ord.innerHTML = ''; }

  function renderHearts() {
    const c = G.cust; if (!c) return;
    const n = tune.hearts, k = Math.max(0, Math.ceil(n * c.pat / c.max - 1e-6));
    if (k !== c.hearts) { if (k < c.hearts && k <= 2 && k > 0) sfx.tick(); c.hearts = k; }
    E.hearts.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('');
    E.hearts.classList.toggle('low', k <= 2);
    E.bubble.classList.toggle('low', k <= 1);
  }

  function counts() { const h = {}; G.tops.forEach(t => { h[t.id] = (h[t.id] || 0) + 1; }); return h; }

  function renderOrder(bump) {
    const c = G.cust; if (!c || c.gone) { E.ord.innerHTML = ''; return; }
    const have = counts(), want = {};
    c.order.forEach(o => { want[o.id] = o.n; });
    let html = c.order.map(o => {
      const h = have[o.id] || 0, st = h === o.n ? 'ok' : h > o.n ? 'over' : '';
      const pips = Array.from({ length: o.n }, (_, i) => `<i class="${i < h ? 'on' : ''}"></i>`).join('');
      return `<div class="oi ${st}${bump === o.id ? ' bump' : ''}" title="${ING[o.id]}"><img src="${ICON(o.id)}" alt="${ING[o.id]}"><b>×${o.n}</b><span class="pips">${pips}</span>${h > o.n ? '<em>¡Sobra!</em>' : ''}</div>`;
    }).join('');
    Object.keys(have).filter(id => !want[id]).forEach(id => {
      html += `<div class="oi extra${bump === id ? ' bump' : ''}" title="No lo pidió"><img src="${ICON(id)}" alt="${ING[id]}"><b>✗</b><em>¡No!</em></div>`;
    });
    E.ord.innerHTML = html;
    E.shelf.querySelectorAll('.ing').forEach(b => {
      const id = b.dataset.id, w = want[id] || 0, h = have[id] || 0;
      b.classList.toggle('need', w > 0 && h < w); b.classList.toggle('done', w > 0 && h === w);
    });
  }

  // ---- Pizza ----
  function resetPizza() {
    if (G) G.tops = [];
    E.tops.innerHTML = ''; E.dough.style.filter = ''; E.pz.classList.remove('inoven', 'raw', 'burnt');
    E.fill.style.width = '0%'; E.mark.style.left = '0%'; E.ohint.textContent = '';
    if (G && G.cust) renderOrder();
  }
  function autoPos() {
    let best = null, bd = -1;
    for (let k = 0; k < 14; k++) {
      const r = Math.sqrt(fx()) * 0.33, a = fx() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r;
      let md = 9; G.tops.forEach(t => { md = Math.min(md, Math.hypot(t.x - x, t.y - y)); });
      if (md > bd) { bd = md; best = { x, y }; }
    }
    return best;
  }
  function addTop(id, at) {
    if (!G || G.ph !== 'build' || !G.cust || paused) return;
    const btn = E.shelf.querySelector(`[data-id="${id}"]`);
    const n = G.tops.filter(t => t.id === id).length;
    if (n >= tune.max_per_topping || G.tops.length >= tune.max_toppings) {
      sfx.no(); if (btn) btn.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 180, iterations: 2 }); return;
    }
    const p = at || autoPos();
    const im = document.createElement('img');
    im.src = ICON(id); im.alt = ING[id]; im.className = 'tp pop'; im.draggable = false;
    im.style.left = (50 + p.x * 100) + '%'; im.style.top = (50 + p.y * 100) + '%';
    im.style.setProperty('--r', Math.round(fx() * 360) + 'deg');
    E.tops.appendChild(im);
    G.tops.push({ id, x: p.x, y: p.y, el: im });
    sfx.pop(); burstAt(im, 7);
    renderOrder(id);
  }
  function removeTop(t) {
    const i = G.tops.indexOf(t); if (i < 0) return;
    G.tops.splice(i, 1); sfx.unpop();
    const a = t.el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(0.2)' }], { duration: 160 });
    a.onfinish = () => t.el.remove();
    renderOrder();
  }

  // ---- Oven ----
  function zoneOf() {
    const w = Math.max(0.05, tune.golden_width - tune.golden_shrink * (G.day - 1) + (pq() ? tune.peques_golden_bonus : 0));
    const c = tune.golden_center;
    return { c, w, z0: c - w / 2, z1: Math.min(0.98, c + w / 2) };
  }
  function bakeTime() { return Math.max(1.2, tune.bake_time * (1 - tune.bake_speedup * (G.day - 1)) * (pq() ? tune.peques_bake_mult : 1)); }
  function startBake() {
    if (!G || G.ph !== 'build' || !G.cust) return;
    if (!G.tops.length) { floatText(E.pz, '¡Ponle ingredientes!', 'warn'); sfx.no(); return; }
    const z = zoneOf();
    G.bake = 0; G.inZone = false; G.sizzle = 0; G.z = z;
    E.zone.style.left = z.z0 * 100 + '%'; E.zone.style.width = (z.z1 - z.z0) * 100 + '%';
    E.bar.classList.toggle('safe', pq());
    E.ohint.textContent = '¡Sácala en la zona dorada \uE68C!';
    E.pz.classList.add('inoven'); setPh('bake'); sfx.oven();
  }
  function bakeVisual(p) {
    const z = G.z, s = Math.min(1, p / z.c) * 0.55;
    const b = p <= z.z1 ? 1.04 - 0.08 * Math.min(1, p / z.c) : Math.max(0.35, 0.96 - (p - z.z1) / (1 - z.z1) * 0.62);
    E.dough.style.filter = `sepia(${(s + Math.max(0, p - z.z1)).toFixed(3)}) saturate(${(1 + s * 0.8).toFixed(3)}) brightness(${b.toFixed(3)})`;
    E.fill.style.width = Math.min(100, p * 100) + '%'; E.mark.style.left = Math.min(100, p * 100) + '%';
  }
  function takeOut() {
    if (!G || G.ph !== 'bake') return;
    const p = G.bake, z = G.z;
    let res = p < z.z0 ? 'raw' : p > z.z1 ? 'burnt' : Math.abs(p - z.c) <= z.w * tune.perfect_frac / 2 ? 'perfect' : 'ok';
    if (pq() && res === 'burnt') res = 'ok';
    G.res = res; setPh('out'); E.pz.classList.remove('inoven');
    E.ohint.innerHTML = `<b class="res ${res}">${BAKE_TXT[res]}</b>`;
    if (res === 'perfect') { sfx.perfect(); sparkles(); floatText(E.pz, '¡Perfecta!', 'gold'); }
    else if (res === 'ok') { sfx.take(); floatText(E.pz, '¡Doradita!', 'good'); }
    else if (res === 'raw') { sfx.wrong(); E.pz.classList.add('raw'); floatText(E.pz, '¡Cruda!', 'bad'); }
    else { sfx.burnt(); E.pz.classList.add('burnt'); smoke(8); shake(); floatText(E.pz, '¡Quemada!', 'bad'); }
    for (let i = 0; i < 3; i++) later(() => steam(), i * 220);
  }

  // ---- Serving ----
  function serve() {
    if (!G || G.ph !== 'out' || !G.cust) return;
    const c = G.cust, have = counts(), want = {};
    c.order.forEach(o => { want[o.id] = o.n; });
    let diff = 0;
    new Set([...Object.keys(have), ...Object.keys(want)]).forEach(id => { diff += Math.abs((have[id] || 0) - (want[id] || 0)); });
    const pf = Math.max(0, c.pat / c.max), res = G.res, good = res === 'ok' || res === 'perfect';
    let pts = 0, coins = 0, mood, msg;
    if (diff === 0 && good) {
      G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
      const mult = Math.min(tune.combo_max, 1 + tune.combo_step * (G.combo - 1));
      pts = Math.round((tune.points_base + tune.points_per_topping * G.tops.length + tune.points_speed * pf + (res === 'perfect' ? tune.points_perfect : 0)) * mult);
      coins = Math.round(tune.price + tune.tip_max * pf + (res === 'perfect' ? tune.tip_perfect : 0));
      mood = 'happy'; msg = res === 'perfect' ? '¡Perfecta! \uE68C' : '¡Riquísima!';
      G.dstat.happy++; G.happy++; if (res === 'perfect') { G.dstat.perfect++; G.perfect++; }
      if (G.combo >= 2) showCombo(mult);
    } else if (diff === 0) {
      G.combo = 0; pts = Math.round(tune.points_base * 0.3); coins = Math.round(tune.price / 2);
      mood = 'meh'; msg = res === 'raw' ? '¡Está cruda!' : '¡Está quemada!';
    } else {
      G.combo = 0; pts = Math.max(0, Math.round(tune.points_base * 0.4 - diff * tune.points_wrong_per_diff));
      mood = 'sad'; msg = '¡Eso no es lo que pedí!';
    }
    G.score += pts; G.coins += coins; G.dstat.score += pts; G.dstat.coins += coins;
    // The pizza slides over to the customer, then a fresh dough pops in.
    const pr = E.pz.getBoundingClientRect(), cr = E.cust.getBoundingClientRect();
    const dx = cr.left + cr.width / 2 - (pr.left + pr.width / 2), dy = cr.top + cr.height / 2 - (pr.top + pr.height / 2);
    E.pz.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(0.25)`, opacity: 0.2 }], { duration: 380, easing: 'ease-in' });
    later(() => { if (!G) return; resetPizza(); E.pz.animate([{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 320 }); }, 390);
    floatText(E.cust, pts ? `+${pts}` : '+0', mood === 'happy' ? 'gold' : 'bad', msg);
    if (mood === 'happy') { sfx.happy(); } else { sfx.wrong(); shake(); }
    customerLeaves(mood);
    if (coins) flyCoins(Math.min(8, Math.ceil(coins / 3)), coins);
  }

  function customerLeaves(mood) {
    const c = G.cust; if (!c || c.gone) return;
    c.gone = true;
    G.results[G.done] = mood === 'happy' ? 'happy' : mood === 'meh' ? 'meh' : 'sad';
    G.done++;
    E.react.textContent = { happy: '\uE639', meh: '\uE635', sad: '\uE62D', angry: '\uE62C' }[mood];
    E.react.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 400 });
    if (mood === 'angry') { G.combo = 0; sfx.angry(); floatText(E.cust, '¡Me voy!', 'bad', 'Se le acabó la paciencia'); resetPizza(); }
    E.ord.innerHTML = ''; E.bubble.classList.remove('here', 'low');
    setPh('wait'); G.wait = tune.arrive_delay + 1.0; hud();
    later(() => {
      if (!G || G.cust !== c) return;
      const a = E.cust.animate([{ transform: 'none' }, { transform: 'translateX(-140%)' }], { duration: 450, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = () => { if (G && G.cust === c) { E.cust.classList.remove('here'); G.cust = null; } a.cancel(); };
    }, 700);
  }

  function endDay() {
    setPh('end'); hideCustomer(); G.cust = null;
    const N = tune.customers_per_day, h = G.dstat.happy / N;
    const stars = h >= 0.875 ? 3 : h >= 0.6 ? 2 : h >= 0.3 ? 1 : 0;
    const last = G.day >= tune.days;
    const kb = SAVE.mode, rec = !params.get('day') && G.score > (SAVE.best[kb] || 0); // a ?day= jump does not count
    if (!params.get("day")) submitScore(G.score);
    if (rec) { SAVE.best[kb] = G.score; persist(); }
    sfx.day(); if (stars > 0 || last) confetti(last ? 140 : 80);
    const starHtml = [0, 1, 2].map(i => `<i class="${i < stars ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.25}s">\uE68C</i>`).join('');
    const stats = `<ul class="stats">
      <li><span>\uE639 Clientes felices</span><b>${G.dstat.happy}/${N}</b></li>
      <li><span>\uE68C Pizzas perfectas</span><b>${G.dstat.perfect}</b></li>
      <li><span><span class="coin"></span> Monedas del día</span><b>${G.dstat.coins}</b></li>
      <li><span>\uE674 Puntos del día</span><b>${G.dstat.score}</b></li>
    </ul>`;
    if (!last) {
      modal(`<img class="mimg" src="${HOME}purple_hero.webp" alt=""><h2>¡Día ${G.day} terminado!</h2><div class="stars">${starHtml}</div>${stats}
        <p class="tot">Total: <b>${G.score}</b> puntos${rec ? ' · <span class="new">¡Récord!</span>' : ''}</p>`,
        [{ a: 'menu', t: 'Menú', c: 'ghost' }, { a: 'next', t: `Día ${G.day + 1} \uE675`, c: 'go' }]);
    } else {
      modal(`<img class="mimg" src="/games/pumocman/pumocman/pizza_entera.webp" alt=""><h2>¡Chef estrella!</h2><div class="stars">${starHtml}</div>
        <p class="bigscore">${G.score} <small>puntos</small></p>
        <ul class="stats"><li><span>\uE639 Clientes felices</span><b>${G.happy}/${N * tune.days}</b></li><li><span>\uE68C Perfectas</span><b>${G.perfect}</b></li>
        <li><span><span class="coin"></span> Monedas</span><b>${G.coins}</b></li><li><span>\uE63E Mejor combo</span><b>${G.bestCombo}</b></li></ul>
        <p class="tot">${rec ? '<span class="new">¡Nuevo récord!</span>' : `\uE697 Mejor: <b>${SAVE.best[kb]}</b>`}</p>`,
        [{ a: 'menu', t: 'Menú', c: 'ghost' }, { a: 'again', t: '\uE678 Otra vez', c: 'go' }]);
    }
  }

  // ---- Modal / pause ----
  function modal(html, btns) {
    E.card.innerHTML = html + `<div class="row">${btns.map(b => `<button class="btn ${b.c}" data-a="${b.a}">${b.t}</button>`).join('')}</div>`;
    E.modal.classList.add('on');
  }
  function closeModal() { E.modal.classList.remove('on'); E.card.innerHTML = ''; }
  function pause() {
    if (!G || screen !== 'game' || paused || G.ph === 'end') return;
    paused = true;
    modal(`<h2>Pausa</h2><p>Los clientes esperan quietos. \uE674</p>`, [{ a: 'menu', t: 'Menú', c: 'ghost' }, { a: 'resume', t: '\uE675 Seguir', c: 'go' }]);
  }
  function resume() { paused = false; closeModal(); }

  // ---- Effects ----
  function rectIn(el) { const r = el.getBoundingClientRect(), o = root.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, h: r.height }; }
  function fxEl(cls, x, y, html) { const d = document.createElement('div'); d.className = cls; d.style.left = x + 'px'; d.style.top = y + 'px'; if (html) d.innerHTML = html; E.fxl.appendChild(d); return d; }
  function anim(d, kf, o) { const a = d.animate(kf, o); a.onfinish = () => d.remove(); return a; }
  function burstAt(target, n) {
    const p = rectIn(target), cols = ['#ffcf2e', '#e3173e', '#8a4dff', '#fff'];
    for (let i = 0; i < n; i++) {
      const a = fx() * Math.PI * 2, r = 22 + fx() * 26, d = fxEl('dot', p.x, p.y);
      d.style.background = cols[i % cols.length];
      anim(d, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(0.2)`, opacity: 0 }], { duration: 380 + fx() * 200, easing: 'ease-out' });
    }
  }
  function floatText(target, txt, cls, sub) {
    const p = rectIn(target), d = fxEl('float ' + (cls || ''), p.x, p.y - p.h * 0.2, `<b>${txt}</b>${sub ? `<small>${sub}</small>` : ''}`);
    anim(d, [{ transform: 'translate(-50%,-30%) scale(0.6)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1.1)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-170%) scale(1)', opacity: 0 }], { duration: 1400, easing: 'ease-out' });
  }
  function sparkles() {
    const p = rectIn(E.pz);
    for (let i = 0; i < 16; i++) {
      const a = fx() * Math.PI * 2, r = p.w * (0.35 + fx() * 0.4), d = fxEl('spark', p.x + Math.cos(a) * p.w * 0.2, p.y + Math.sin(a) * p.w * 0.2, i % 2 ? '\uE628' : '\uE68C');
      anim(d, [{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(1.2) rotate(90deg)`, opacity: 0 }], { duration: 700 + fx() * 400, delay: fx() * 150, easing: 'ease-out', fill: 'backwards' });
    }
  }
  function steam() {
    if (!G) return;
    const p = rectIn(E.pz), x = p.x + (fx() - 0.5) * p.w * 0.5, d = fxEl('puff', x, p.y - p.h * 0.1);
    anim(d, [{ transform: 'translate(-50%,0) scale(0.5)', opacity: 0 }, { opacity: 0.75, offset: 0.25 }, { transform: `translate(calc(-50% + ${(fx() - 0.5) * 40}px), -${p.h * 0.6}px) scale(1.6)`, opacity: 0 }], { duration: 1300, easing: 'ease-out' });
  }
  function smoke(n) {
    const p = rectIn(E.pz);
    for (let i = 0; i < n; i++) {
      const d = fxEl('puff dark', p.x + (fx() - 0.5) * p.w * 0.6, p.y);
      anim(d, [{ transform: 'translate(-50%,0) scale(0.6)', opacity: 0.9 }, { transform: `translate(calc(-50% + ${(fx() - 0.5) * 60}px), -${p.h * 0.7}px) scale(2)`, opacity: 0 }], { duration: 1200 + fx() * 600, delay: i * 70, fill: 'backwards' });
    }
  }
  function shake() { E.stage.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-7px,2px)' }, { transform: 'translate(6px,-2px)' }, { transform: 'translate(-4px,1px)' }, { transform: 'none' }], { duration: 300 }); }
  function flyCoins(n, total) {
    const a = rectIn(E.cust), b = rectIn(E.hcoins);
    let shown = G.coins - total;
    for (let i = 0; i < n; i++) {
      const d = fxEl('fcoin', a.x + (fx() - 0.5) * 40, a.y + (fx() - 0.5) * 30, '<span class="coin"></span>');
      const mx = (a.x + b.x) / 2 + (fx() - 0.5) * 120, my = Math.min(a.y, b.y) - 60;
      const anm = d.animate([
        { transform: 'translate(-50%,-50%) scale(0.4)' },
        { transform: `translate(calc(-50% + ${mx - a.x}px), calc(-50% + ${my - a.y}px)) scale(1.3)`, offset: 0.45 },
        { transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) scale(0.8)` },
      ], { duration: 750, delay: 120 + i * 90, easing: 'ease-in-out', fill: 'backwards' });
      anm.onfinish = () => {
        d.remove(); if (!G) return;
        sfx.coin(); shown = i === n - 1 ? G.coins : Math.min(G.coins, shown + Math.ceil(total / n));
        E.coins.textContent = shown;
        E.hcoins.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 200 });
      };
    }
    E.coins.textContent = shown; E.score.textContent = G.score;
  }
  function confetti(n) {
    const W = root.clientWidth, H = root.clientHeight, cols = ['#e3173e', '#ffcf2e', '#8a4dff', '#fff', '#3ccf6e', '#ff8a3d'];
    for (let i = 0; i < n; i++) {
      const d = fxEl('conf', fx() * W, -20);
      d.style.background = cols[i % cols.length]; d.style.width = 6 + fx() * 8 + 'px'; d.style.height = 8 + fx() * 10 + 'px';
      anim(d, [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${(fx() - 0.5) * 220}px, ${H + 60}px) rotate(${(fx() - 0.5) * 1440}deg)` }], { duration: 1800 + fx() * 1800, delay: fx() * 700, easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'backwards' });
    }
  }
  function showCombo(mult) {
    E.combo.innerHTML = `\uE63E Combo ×${mult.toFixed(2).replace(/\.?0+$/, '')}`;
    E.combo.animate([{ transform: 'translateX(-50%) scale(0)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.2)', opacity: 1, offset: 0.2 }, { transform: 'translateX(-50%) scale(1)', opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1600 });
  }

  // ---- Pizza size follows the board ----
  function fit() {
    const r = E.board.getBoundingClientRect();
    if (!r.width) return;
    const s = Math.max(110, Math.min(r.width * 0.8, r.height * 0.84, 440));
    E.board.style.setProperty('--pz', s + 'px');
  }
  function fitSoon() { later(fit, 0); later(fit, 120); }
  on(window, 'resize', fit);
  // The board shrinks when the order bubble wraps to two rows: refit then too.
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => fit()) : null;
  if (ro) ro.observe(E.board);

  // ---- Main loop ----
  let raf = 0, last = 0;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    if (!G || paused || screen !== 'game') return;
    step(dt);
  }
  function step(dt) {
    if (G.ph === 'wait') {
      G.wait -= dt;
      if (G.wait <= 0) { if (G.done >= tune.customers_per_day) endDay(); else if (!G.cust) nextCustomer(); }
      return;
    }
    const c = G.cust;
    if (c && !c.gone) {
      c.pat -= dt; renderHearts();
      if (c.pat <= 0) { customerLeaves('angry'); return; }
    }
    if (G.ph === 'bake') {
      G.bake += dt / bakeTime();
      const z = G.z;
      if (!G.inZone && G.bake >= z.z0) { G.inZone = true; sfx.ding(); E.zone.animate([{ transform: 'scaleY(1.35)' }, { transform: 'none' }], { duration: 300 }); }
      G.sizzle -= dt; if (G.sizzle <= 0) { G.sizzle = 0.35; sfx.sizzle(); if (fx() < 0.6) steam(); }
      if (pq() && G.bake >= z.z1) { G.bake = z.z1; bakeVisual(G.bake); takeOut(); return; }
      if (G.bake >= 1) { G.bake = 1; bakeVisual(1); takeOut(); return; }
      bakeVisual(G.bake);
    }
  }
  raf = requestAnimationFrame(frame);

  // ---- Input: shelf taps and drags ----
  let drag = null;
  function pizzaRel(cx, cy) {
    const r = E.dough.getBoundingClientRect();
    let x = (cx - r.left) / r.width - 0.5, y = (cy - r.top) / r.height - 0.5;
    const d = Math.hypot(x, y); if (d > 0.56) return null;
    if (d > 0.36) { x *= 0.36 / d; y *= 0.36 / d; }
    return { x, y };
  }
  on(E.shelf, 'pointerdown', e => {
    const b = e.target.closest('.ing'); if (!b || !G || G.ph !== 'build' || paused) return;
    e.preventDefault(); ac();
    drag = { id: b.dataset.id, x0: e.clientX, y0: e.clientY, ghost: null, pid: e.pointerId, btn: b };
    b.classList.add('press');
  });
  on(window, 'pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 10) {
      drag.ghost = fxEl('dragi', 0, 0, `<img src="${ICON(drag.id)}" alt="">`);
    }
    if (drag.ghost) {
      const o = root.getBoundingClientRect();
      drag.ghost.style.left = e.clientX - o.left + 'px'; drag.ghost.style.top = e.clientY - o.top + 'px';
      E.pz.classList.toggle('drop', !!pizzaRel(e.clientX, e.clientY));
    }
  });
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null; d.btn.classList.remove('press');
    if (d.ghost) { d.ghost.remove(); E.pz.classList.remove('drop'); if (!cancel) { const p = pizzaRel(e.clientX, e.clientY); if (p) addTop(d.id, p); } }
    else if (!cancel) addTop(d.id);
  }
  on(window, 'pointerup', e => endDrag(e, false));
  on(window, 'pointercancel', e => endDrag(e, true));

  // ---- Input: buttons ----
  function act(k) {
    if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); return; }
    if (k !== 'take' && k !== 'serve' && k !== 'bake') sfx.click();
    if (k === 'play') newGame();
    else if (k === 'help') show('help');
    else if (k === 'home') goTitle();
    else if (k === 'pause') pause();
    else if (k === 'resume') resume();
    else if (k === 'menu') goTitle();
    else if (k === 'next') { G.day++; startDay(); }
    else if (k === 'again') newGame();
    else if (paused) return;
    else if (k === 'bake') startBake();
    else if (k === 'take') takeOut();
    else if (k === 'serve') serve();
    else if (k === 'clear') { if (G && G.ph === 'build' && G.tops.length) { sfx.trash(); resetPizza(); } }
    else if (k === 'trash') { if (G && G.ph === 'out') { sfx.trash(); G.combo = 0; E.pz.animate([{ transform: 'none' }, { transform: 'translateY(40%) rotate(25deg) scale(0.3)', opacity: 0 }], { duration: 300 }); later(() => { if (G && G.ph === 'out') { resetPizza(); setPh('build'); } }, 300); } }
  }
  on(root, 'click', e => {
    const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const a = e.target.closest('[data-a]'); if (a) { ac(); a.blur(); act(a.dataset.a); return; }
    const m = e.target.closest('[data-mode]'); if (m) { ac(); sfx.click(); SAVE.mode = m.dataset.mode; persist(); renderTitle(); return; }
    const ing = e.target.closest('.ing'); if (ing && e.detail === 0) { ac(); addTop(ing.dataset.id); return; } // keyboard activation
    const tp = e.target.closest('.tp');
    if (tp && G && G.ph === 'build' && !paused) { const t = G.tops.find(t => t.el === tp); if (t) removeTop(t); }
  });
  on(window, 'keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (E.modal.classList.contains('on')) {
      if (k === 'enter' || k === ' ') { const b = E.card.querySelector('.btn.go'); if (b) { e.preventDefault(); ac(); act(b.dataset.a); } }
      else if (k === 'escape' && paused) resume();
      return;
    }
    if (screen === 'title' && (k === 'enter' || k === ' ')) { e.preventDefault(); ac(); act('play'); return; }
    if (screen === 'help' && (k === 'enter' || k === ' ')) { e.preventDefault(); ac(); act('play'); return; }
    if (screen === 'help' && k === 'escape') { goTitle(); return; }
    if (screen !== 'game' || !G) return;
    if (k === 'escape' || k === 'p') { e.preventDefault(); pause(); return; }
    if (k === ' ' || k === 'enter') {
      e.preventDefault(); ac();
      if (G.ph === 'build') startBake(); else if (G.ph === 'bake') takeOut(); else if (G.ph === 'out') serve();
      return;
    }
    if (k === 'backspace' || k === 'z') { e.preventDefault(); if (G.ph === 'build' && G.tops.length) removeTop(G.tops[G.tops.length - 1]); return; }
    const i = KEYS.indexOf(k);
    if (i >= 0) { const ids = unlocked(G.day); if (ids[i]) { ac(); addTop(ids[i]); } }
  });
  on(document, 'visibilitychange', () => { if (document.hidden) { persist(); pause(); } });

  setMuted(SAVE.muted);
  goTitle();
  if (params.get('scene') === 'game') newGame();

  return () => {
    cancelAnimationFrame(raf); raf = 0;
    if (ro) ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    G = null; drag = null;
    root.innerHTML = '';
  };
}
