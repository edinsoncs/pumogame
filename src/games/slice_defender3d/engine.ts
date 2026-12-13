// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Slice Defender 3D: the tower defence as a Three.js diorama. Veggies march along a dough path to
// the PUMO pizzería; ingredient towers on plates stop them. 3 maps × 10 waves, bosses on 5 and 10.
// The rules live in createSim() (no DOM, no Three.js: it can run headless); mount() draws them.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG } from './config';

const ING = '/games/pumocman/pumocman/ingredients/';
const HOME = '/games/pumocman/home/';

/** The four ingredient towers. Numbers live in CONFIG under <key>_cost/_dmg/_rate/_range. */
export const TOWERS = {
  pep: { name: 'Pepperoni', img: 'pepperoni', tag: 'Rápido', desc: 'Dispara muy rápido.', col: '#e3173e' },
  cheese: { name: 'Queso', img: 'queso', tag: 'Frena', desc: 'Pega queso: las verduras van lentas.', col: '#ffcf2e' },
  chile: { name: 'Chile', img: 'chile', tag: '¡Fuego!', desc: 'Bola de fuego: quema a varias juntas.', col: '#ff7a1c' },
  mush: { name: 'Champiñón', img: 'champinon', tag: 'Lejos', desc: 'Esporas muy fuertes desde muy lejos.', col: '#c9a27a' },
};
export const ORDER = ['pep', 'cheese', 'chile', 'mush'];

/** Veggies. hp/speed/coins come from CONFIG (<key>_hp, _speed, _coins). */
export const VEG = {
  broc: { name: 'Brócoli', img: 'broccoli', col: '#36b24f', size: 0.8, gap: 1 },
  carrot: { name: 'Zanahoria', img: 'carrot', col: '#ff8a1c', size: 0.74, gap: 0.6 },
  egg: { name: 'Berenjena', img: 'eggplant', col: '#9b4ad8', size: 0.92, gap: 1.35 },
  boss: { name: 'Coliflor gigante', img: 'cauliflower', col: '#efe9da', size: 1.5, gap: 2.5 },
};
const KINDS = Object.keys(VEG);

/** Wave recipes: [veggie, count]. Groups are interleaved; bosses come last. Same on every map. */
export const WAVES = [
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

/**
 * The three maps, in tile space (tile centres are integers; x → world X, y → world Z).
 * wp = path waypoints (the last one is the pizza), plates = where towers go, tut = the plate the
 * tutorial points at, pumo/shop = where Pumo and the pizzería stand, tiles = the two floor colours.
 */
export const MAPS = [
  { id: 'jardin', name: 'El jardín', emoji: '\uE65F', cols: 7, rows: 11,
    wp: [[1, -0.7], [1, 2], [5, 2], [5, 5], [1, 5], [1, 8], [3, 8], [3, 10]],
    plates: [[2, 1], [4, 1], [0, 2], [6, 2], [2, 3], [4, 3], [3, 4], [6, 4], [0, 5], [5, 6], [3, 6], [2, 7], [0, 7], [4, 8], [2, 9], [4, 9]],
    tut: 4, pumo: [1.55, 9.95], shop: [5.7, 10], tiles: ['#79c865', '#6fbf5a'], rim: '#fff8ec', decor: ['#2f9a48', '#e3173e'] },
  { id: 'plaza', name: 'La plaza', emoji: '\uE643', cols: 7, rows: 11,
    wp: [[5, -0.7], [5, 1], [1, 1], [1, 4], [3, 4], [3, 6], [5, 6], [5, 9], [2, 9], [2, 10]],
    plates: [[3, 0], [6, 1], [2, 2], [4, 2], [0, 3], [2, 3], [4, 4], [2, 5], [4, 5], [6, 6], [4, 7], [6, 8], [3, 8], [1, 8], [4, 10]],
    tut: 3, pumo: [3.1, 10.05], shop: [0.3, 10], tiles: ['#c3b4ea', '#b5a4e2'], rim: '#fff8ec', decor: ['#3aa856', '#ffcf2e'] },
  { id: 'cocina', name: 'La cocina', emoji: '\uE676', cols: 7, rows: 11,
    wp: [[1, -0.7], [1, 1], [5, 1], [5, 3], [2, 3], [2, 5], [5, 5], [5, 7], [1, 7], [1, 9], [4, 9], [4, 10]],
    plates: [[3, 0], [3, 2], [6, 2], [0, 2], [1, 4], [4, 4], [6, 5], [3, 6], [1, 6], [6, 7], [3, 8], [0, 8], [5, 8], [2, 10]],
    tut: 1, pumo: [3.05, 10.1], shop: [5.7, 10], tiles: ['#8fd3ea', '#7cc6e0'], rim: '#fff8ec', decor: ['#e3173e', '#2f9a48'] },
];

/** mulberry32. */
export function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Path geometry of a map: segments, length, where the pizza is reached, and posAt(distance). */
export function pathOf(M) {
  const SEG = []; let PLEN = 0;
  for (let i = 0; i < M.wp.length - 1; i++) {
    const [x0, y0] = M.wp[i], [x1, y1] = M.wp[i + 1], len = Math.hypot(x1 - x0, y1 - y0);
    SEG.push({ x0, y0, dx: (x1 - x0) / len, dy: (y1 - y0) / len, len, at: PLEN }); PLEN += len;
  }
  const END = PLEN - 0.45;
  function posAt(d) {
    let s = SEG[SEG.length - 1];
    for (const g of SEG) { if (d <= g.at + g.len) { s = g; break; } }
    const k = Math.min(d - s.at, s.len);
    return { x: s.x0 + s.dx * k, y: s.y0 + s.dy * k, dx: s.dx, dy: s.dy };
  }
  return { SEG, PLEN, END, posAt };
}

const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });

/**
 * The whole game without any drawing: create it, call build/upgrade/sell/setTarget/callWave, and
 * step(dt) it. Everything the view needs to know about is reported through ev(type, a, b).
 * opts: { map: 0..2, mode: 'normal' | 'peques', seed, ev? }.
 */
export function createSim(opts) {
  const mi = Math.max(0, Math.min(MAPS.length - 1, opts.map | 0)), M = MAPS[mi], P = pathOf(M);
  const ev = opts.ev || (() => {});
  const peq = opts.mode === 'peques';
  const rng = makeRng(opts.seed || 1);
  const base = M.wp[M.wp.length - 1];
  const S = {
    map: mi, mode: peq ? 'peques' : 'normal', coins: (peq ? tune.peques_coins : tune.start_coins) + tune['map' + (mi + 1) + '_coins'],
    slices: tune.slices, maxSlices: tune.slices, wave: 0, waves: WAVES.length, state: 'build', queue: [], spawnT: 0, pendingBonus: 0,
    enemies: [], towers: {}, shots: [], over: false, won: false, time: 0, score: 0, final: 0, kills: 0, eid: 0, built: 0,
  };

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
  function addCoins(n) { S.coins += n; ev('coins', n); }

  function queueWave(n) {
    const rec = WAVES[n - 1], groups = rec.filter(g => g[0] !== 'boss').map(g => ({ k: g[0], left: g[1] })), list = [];
    let any = true;
    while (any) { any = false; for (const g of groups) if (g.left > 0) { list.push(g.k); g.left--; any = true; } }
    rec.filter(g => g[0] === 'boss').forEach(g => { for (let i = 0; i < g[1]; i++) list.push('boss'); });
    for (const k of list) S.queue.push({ k, wave: n, gap: tune.spawn_gap * VEG[k].gap * (0.85 + rng() * 0.3) });
  }
  function spawn(q) {
    const k = q.k, w = q.wave;
    const hp = tune[k + '_hp'] * (1 + tune.hp_growth * (w - 1)) * (peq ? tune.peques_hp : 1) * tune['map' + (mi + 1) + '_hp'];
    const sp = tune[k + '_speed'] * (1 + tune.speed_growth * (w - 1)) * (peq ? tune.peques_speed : 1);
    const e = { id: ++S.eid, k, hp, max: hp, speed: sp, d: 0, off: k === 'boss' ? 0 : (rng() - 0.5) * 0.34, x: M.wp[0][0], y: M.wp[0][1], dx: 0, dy: 1,
      slowT: 0, slowA: 0, flash: 0, coins: tune[k + '_coins'], bob: rng() * 6 };
    S.enemies.push(e); ev('spawn', e);
  }

  /** Starts the next wave (allowed while building, or early once the current one has fully spawned). */
  function callWave() {
    if (S.over || S.wave >= WAVES.length) return false;
    const early = S.state === 'wave';
    if (early && S.queue.length) return false;
    if (early && tune.early_bonus > 0) { addCoins(tune.early_bonus); ev('early', tune.early_bonus); }
    S.wave++; queueWave(S.wave); S.state = 'wave'; S.spawnT = Math.min(S.spawnT, 0.3);
    S.pendingBonus += tune.wave_bonus + tune.wave_bonus_step * S.wave;
    ev('wave', S.wave, WAVES[S.wave - 1].some(g => g[0] === 'boss'));
    return true;
  }

  function damage(e, dmg) {
    if (e.dead) return;
    e.hp -= dmg; e.flash = 0.12;
    if (e.hp <= 0) { e.dead = true; S.kills++; S.score += e.coins * 10; addCoins(e.coins); ev('kill', e); }
  }
  function eat(e) {
    e.dead = true;
    const bite = e.k === 'boss' ? tune.boss_bite : 1;
    S.slices = Math.max(0, S.slices - bite);
    ev('eat', e, bite);
    if (S.slices <= 0) end(false);
  }
  function end(won) {
    if (S.over) return;
    S.over = true; S.won = won; S.final = S.score + (won ? S.slices * 100 : 0);
    ev('end', won);
  }
  function hit(s) {
    if (s.k === 'chile') {
      for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - s.tx, e.y - s.ty) <= s.splash) damage(e, s.dmg);
      ev('splash', s); return;
    }
    const e = s.tgt; if (!e || e.dead) { ev('miss', s); return; }
    if (s.k === 'cheese') {
      const res = e.k === 'boss' ? 1 - tune.boss_slow_resist : 1;
      e.slowT = tune.cheese_slow_time; e.slowA = Math.max(e.slowA, s.slow * res);
    }
    ev('hit', s, e);
    damage(e, s.dmg);
  }

  /** Advances the rules by dt seconds (call it with small fixed steps). */
  function step(dt) {
    if (S.over) return;
    S.time += dt;
    if (S.queue.length) {
      S.spawnT -= dt;
      while (S.queue.length && S.spawnT <= 0) {
        if (S.enemies.length >= tune.max_enemies) { S.spawnT = 0; break; }
        const q = S.queue.shift(); spawn(q); S.spawnT += S.queue.length ? S.queue[0].gap : 0;
      }
    } else S.spawnT = 0;
    for (const e of S.enemies) {
      if (e.dead) continue;
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowA = 0; }
      e.flash = Math.max(0, e.flash - dt);
      e.d += e.speed * (1 - e.slowA) * dt;
      const p = P.posAt(e.d); e.x = p.x - p.dy * e.off; e.y = p.y + p.dx * e.off; e.dx = p.dx; e.dy = p.dy;
      if (e.d >= P.END) { eat(e); if (S.over) return; }
    }
    for (const i in S.towers) {
      const t = S.towers[i], st = towerStats(t); t.cd -= dt; t.kick = Math.max(0, t.kick - dt * 4);
      if (t.cd > 0) continue;
      let tgt = null, best = -1; const r2 = st.range * st.range, strong = t.target === 'strong';
      for (const e of S.enemies) {
        if (e.dead) continue; const dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy > r2) continue;
        const v = strong ? e.hp * 1000 + e.d : e.d; // "más fuerte": most hp left, ties to the one further ahead
        if (v > best) { best = v; tgt = e; }
      }
      if (!tgt) { t.cd = 0; continue; }
      t.cd = 1 / st.rate; t.kick = 1; t.ang = Math.atan2(tgt.y - t.y, tgt.x - t.x); t.shots = (t.shots || 0) + 1;
      const s = { k: t.k, x: t.x, y: t.y, tgt, tx: tgt.x, ty: tgt.y, d0: Math.max(0.05, Math.hypot(tgt.x - t.x, tgt.y - t.y)), dmg: st.dmg, slow: st.slow, splash: st.splash, lvl: t.lvl };
      S.shots.push(s); ev('shot', t, s);
    }
    const sp = tune.shot_speed;
    for (const s of S.shots) {
      if (s.tgt && !s.tgt.dead) { s.tx = s.tgt.x; s.ty = s.tgt.y; }
      const dx = s.tx - s.x, dy = s.ty - s.y, dist = Math.hypot(dx, dy), stp = sp * (s.k === 'mush' ? 1.4 : 1) * dt;
      if (dist <= stp + 0.05) { s.done = true; hit(s); }
      else { s.x += dx / dist * stp; s.y += dy / dist * stp; }
    }
    S.shots = S.shots.filter(s => !s.done);
    S.enemies = S.enemies.filter(e => !e.dead);
    if (S.state === 'wave' && !S.queue.length && !S.enemies.length) {
      S.state = 'build';
      const b = S.pendingBonus; S.pendingBonus = 0; S.score += 50;
      if (S.wave >= WAVES.length) { end(true); return; }
      addCoins(b); ev('clear', b);
    }
  }

  /** Puts tower k on plate i. Returns false (and reports 'no') when it cannot. */
  function build(i, k) {
    const cost = tune[k + '_cost'];
    if (!M.plates[i] || !TOWERS[k] || S.towers[i] || S.coins < cost || S.over) { ev('no'); return false; }
    S.coins -= cost; const [x, y] = M.plates[i];
    const t = S.towers[i] = { i: +i, k, lvl: 1, x, y, cd: 0, kick: 0, spent: cost, ang: Math.PI / 2, target: 'first', shots: 0 };
    S.built++; ev('build', t); return true;
  }
  function upgrade(i) {
    const t = S.towers[i]; if (!t || t.lvl >= 3 || S.over) return false;
    const c = upCost(t); if (S.coins < c) { ev('no'); return false; }
    S.coins -= c; t.spent += c; t.lvl++; ev('up', t); return true;
  }
  function sell(i) {
    const t = S.towers[i]; if (!t || S.over) return false;
    const v = sellValue(t); delete S.towers[i]; addCoins(v); ev('sell', t, v); return true;
  }
  /** Who a tower shoots at: 'first' (closest to the pizza) or 'strong' (most hp). */
  function setTarget(i, mode) { const t = S.towers[i]; if (!t) return false; t.target = mode === 'strong' ? 'strong' : 'first'; return true; }

  return { S, M, P, base, towerStats, upCost, sellValue, build, upgrade, sell, setTarget, callWave, step };
}

/**
 * Plays a whole game headless with a simple bot and returns the result. strat 'good' builds on the
 * plates that see most path, mixes the four towers and upgrades; 'two' only ever owns two Pepperoni.
 */
export function autoplay(map, mode, strat = 'good', seed = CONFIG.seed) {
  const sim = createSim({ map, mode, seed }), { S, M, P } = sim;
  const rank = M.plates.map(([px, py], i) => { let n = 0; for (let d = 0; d < P.END; d += 0.1) { const p = P.posAt(d); if (Math.hypot(p.x - px, p.y - py) <= 2.2) n++; } return { i, n }; })
    .sort((a, b) => b.n - a.n).map(o => o.i);
  const plan = strat === 'two' ? ['pep', 'pep'] : ['pep', 'cheese', 'chile', 'pep', 'mush', 'chile', 'cheese', 'mush', 'chile', 'pep', 'mush', 'chile', 'mush', 'chile', 'mush', 'chile'];
  function think() {
    for (let guard = 0; guard < 20; guard++) {
      const n = Object.keys(S.towers).length, free = rank.find(i => !S.towers[i]);
      const nb = S.built < plan.length && free != null ? { i: free, k: plan[S.built], cost: CONFIG[plan[S.built] + '_cost'].value } : null;
      let up = null;
      if (strat !== 'two') for (const i in S.towers) { const t = S.towers[i]; if (t.lvl < 3) { const c = sim.upCost(t); if (!up || c < up.cost) up = { i, cost: c }; } }
      if (up && n >= 3 && (!nb || up.cost <= nb.cost * 1.3)) { if (S.coins >= up.cost) { sim.upgrade(up.i); if (S.towers[up.i].k !== 'cheese') sim.setTarget(up.i, S.towers[up.i].k === 'mush' ? 'strong' : 'first'); continue; } break; }
      if (nb && S.coins >= nb.cost) { sim.build(nb.i, nb.k); continue; }
      break;
    }
    if (S.state === 'build') sim.callWave();
  }
  let n = 0;
  while (!S.over && n < 60 * 60 * 40) { if (n % 15 === 0) think(); sim.step(1 / 60); n++; }
  return { map, mode, strat, won: S.won, over: S.over, wave: S.wave, slices: S.slices, score: S.final, kills: S.kills, towers: Object.keys(S.towers).length, seconds: Math.round(S.time) };
}
// ==================== MOUNT: everything below draws and listens; the rules are above ====================
const MARKUP = `
<div class="stage"></div>
<section class="scr title on" data-s="title">
  <a class="corner left" href="/juegos" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</a>
  <button class="corner" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <div class="brand"><img class="emb" src="${HOME}emblem.webp" alt=""><img class="wm" src="${HOME}wordmark.webp" alt="PUMO"></div>
    <h1 class="logo">Slice <b>Defender</b> <i>3D</i></h1>
    <p class="tag">¡Las verduras quieren la pizza de Pumo! Pon ingredientes en los platos para frenarlas.</p>
    <div class="modes" role="group" aria-label="Modo"><button data-mode="peques">\uE63B Peques</button><button data-mode="normal">\uE68C Normal</button></div>
    <div class="maps" role="group" aria-label="Mapa"></div>
    <button class="btn play" data-a="play">\uE675 Jugar</button>
    <button class="btn ghost small" data-a="help">¿Cómo se juega?</button>
    <p class="stats"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="wrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><span class="num">1</span><span class="pic"><img src="${HOME}broccoli.webp" alt="">➜<img src="/games/pumocman/pumocman/pizza_entera.webp" alt=""></span><span>Las verduras caminan hacia <b>la pizza de Pumo</b>.</span></li>
      <li><span class="num">2</span><span class="pic"><span class="plate"><img src="${ING}pepperoni.webp" alt=""></span></span><span><b>Toca un plato</b> y elige un ingrediente. ¡Él dispara solo!</span></li>
      <li><span class="num">3</span><span class="pic"><span class="coin" style="width:40px;height:40px"></span></span><span>Cada verdura vencida te da <b>monedas</b>.</span></li>
      <li><span class="num">4</span><span class="pic"><span class="plate"><img src="${ING}chile.webp" alt=""></span>\uE60A</span><span>Toca tu ingrediente para <b>mejorarlo</b>, elegir a quién apunta o venderlo.</span></li>
      <li><span class="num">5</span><span class="pic"><img src="${HOME}cauliflower.webp" alt="">\uE674</span><span>Aguanta <b>10 oleadas</b> en cada mapa. ¡Ojo con la coliflor gigante!</span></li>
    </ol>
    <div class="towers4">
      ${ORDER.map(k => `<div><img src="${ING}${TOWERS[k].img}.webp" alt="">${TOWERS[k].name}<small>${TOWERS[k].tag}</small></div>`).join('')}
    </div>
    <p class="note">Arrastra el tablero para girarlo un poco.</p>
    <button class="btn" data-a="back">¡Entendido!</button>
  </div>
</section>

<section class="scr game" data-s="game">
  <div class="hud">
    <button class="mini" data-a="pause" aria-label="Pausa">\uE671</button>
    <span class="pill hSl" title="Porciones de pizza"><img src="${HOME}pizza_slice_small.webp" alt="Porciones"><span>10</span></span>
    <span class="pill hCo" title="Monedas"><i class="coin"></i><span>0</span></span>
    <span class="grow"></span>
    <img class="hemb" src="${HOME}emblem.webp" alt="PUMO">
    <span class="pill wave hWa" title="Oleada"><img src="${HOME}broccoli.webp" alt="Oleada"><span>0/10</span></span>
  </div>
  <div class="ctl">
    <button class="fast" data-a="fast" aria-label="Velocidad doble">x2</button>
    <button class="btn next" data-a="next">\uE675 ¡Empezar!</button>
  </div>
  <div class="sheet" hidden></div>
  <div class="banner"></div>
  <div class="tip" hidden></div>
  <div class="floats"></div>
</section>

<div class="modal"><div class="box"></div></div>
`;

/**
 * Mounts Slice Defender 3D into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, listeners, sound and WebGL and empties root.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels. */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  let dead = false;
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  const lerpAng = (a, b, t) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * t; };

  // ---- Randomness: gameplay inside the sim (seeded); effects through fx() ----
  const seed = +(params.get('seed') ?? CONFIG.seed) || 1;
  const fx = makeRng(4242);

  // ---- Save (same key and shape as the 2D game, plus maps) ----
  const KEY = 'pumo.slice_defender.save';
  function loadSave() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* bad save */ }
    if (!s || s.v !== 1) s = { v: 1 };
    s.muted = !!s.muted; s.mode = s.mode === 'peques' ? 'peques' : 'normal'; s.tut = !!s.tut;
    s.best = s.best || {}; s.best2 = s.best2 || {}; s.best3 = s.best3 || {}; s.wins = s.wins || 0;
    s.unlocked = clamp(s.unlocked | 0, 1, MAPS.length); s.map = clamp(s.map | 0, 0, s.unlocked - 1);
    return s;
  }
  const SAVE = loadSave();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }
  /** Best scores of a map: { normal: { score, wave }, peques: … }. Map 1 keeps the 2D game's record. */
  const bestOf = m => SAVE[m ? 'best' + (m + 1) : 'best'];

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

  const E = { stage: $('.stage'), sheet: $('.sheet'), banner: $('.banner'), tip: $('.tip'), floats: $('.floats'), modal: $('.modal'), box: $('.box'), next: $('.next'), fast: $('.fast'), hud: $('.hud'), ctl: $('.ctl') };
  let screen = 'title';
  function show(name) { screen = name; root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name)); root.dataset.scr = name; cam.dirty = true; }

  // =====================================================================================
  // Three.js: renderer, scene, shared resources
  // =====================================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'cv';
  canvas.setAttribute('aria-label', 'Mapa del juego');
  E.stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  const geo = g => track(g);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = track(pmrem.fromScene(roomEnv, 0.04));
  roomEnv.dispose(); pmrem.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.3;

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const loader = new THREE.TextureLoader();
  /** Brand image as a texture. */
  function imgTex(url) { const t = track(loader.load(url)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const std = (color, roughness = 0.6, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const basic = (color, extra = {}) => track(new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra }));
  /** Mesh with shadows. */
  function mesh(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }
  scene.background = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a1fb0'); gr.addColorStop(1, '#1b0848'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

  const sph = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
  const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
  const cyl = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);
  const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const tM = new THREE.Matrix4(), tP = new THREE.Vector3(), tQ = new THREE.Quaternion(), tS = new THREE.Vector3(), tE = new THREE.Euler(), tC = new THREE.Color(), tV = new THREE.Vector3(), tV2 = new THREE.Vector3();
  const WHITE = new THREE.Color(1, 1, 1);
  /**
   * Merges coloured parts into one vertex-coloured geometry (one draw call per model).
   * Each part: [geometry, colour, position?, rotation?, scale?].
   */
  function bake(parts) {
    const list = parts.map(([g, col, p = [0, 0, 0], r = [0, 0, 0], s = 1]) => {
      const q = g.index ? g.toNonIndexed() : g.clone();
      const sc = typeof s === 'number' ? [s, s, s] : s;
      q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...sc)));
      for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
      const c = new THREE.Color(col), n = q.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      q.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      g.dispose(); return q;
    });
    const out = mergeGeometries(list); list.forEach(q => q.dispose());
    return geo(out);
  }
  /** InstancedMesh that starts empty, never culls and is disposed by the cleanup. */
  function inst(g, m, n, cast = true, recv = false) {
    const o = track(new THREE.InstancedMesh(g, m, n)); o.count = 0; o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = recv;
    o.setColorAt(0, WHITE); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return o;
  }
  const flatMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7 }));
  const softMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));

  // ---- Lights (one shadow light) ----
  scene.add(new THREE.HemisphereLight('#fff1dc', '#5a3aa8', 1.25));
  const key = new THREE.DirectionalLight('#fff4e0', 2.3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1; key.shadow.camera.far = 40;
  key.shadow.camera.left = -8; key.shadow.camera.right = 8; key.shadow.camera.top = 8; key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
  key.position.set(5, 13, 6);
  scene.add(key, key.target);

  // =====================================================================================
  // Models (all built in code, merged per model)
  // =====================================================================================
  /** Adds an angry face looking at +Z to a part list. */
  function face(P, y, z, s = 1, mouth = 1) {
    for (const sx of [-1, 1]) {
      P.push([sph(0.11 * s), '#ffffff', [sx * 0.13 * s, y, z], [0, 0, 0], [1, 1, 0.6]]);
      P.push([sph(0.055 * s, 8, 6), '#1f1d3a', [sx * 0.115 * s, y - 0.012 * s, z + 0.06 * s], [0, 0, 0], [1, 1, 0.6]]);
      P.push([box(0.19 * s, 0.05 * s, 0.05 * s), '#1f1d3a', [sx * 0.13 * s, y + 0.125 * s, z + 0.05 * s], [0, 0, sx * 0.5]]);
    }
    P.push([sph(0.075 * s, 8, 6), '#5a0f2a', [0, y - 0.17 * s, z + 0.02 * s], [0, 0, 0], [1.25 * mouth, 0.8, 0.5]]);
    return P;
  }
  const feet = (P, col, x = 0.13, r = 0.085) => { for (const sx of [-1, 1]) P.push([sph(r, 8, 6), col, [sx * x, r * 0.6, 0.05], [0, 0, 0], [1, 0.7, 1.3]]); return P; };
  const VGEO = {
    broc: bake(face(feet([
      [cyl(0.14, 0.18, 0.34, 8), '#9bdc74', [0, 0.2, 0]],
      [ico(0.34), '#2f9a48', [0, 0.62, 0]],
      [ico(0.19), '#37a851', [0.27, 0.74, -0.04]], [ico(0.19), '#278a3f', [-0.27, 0.74, -0.04]], [ico(0.2), '#37a851', [0, 0.9, -0.06]],
      [ico(0.18), '#278a3f', [0.17, 0.56, -0.24]], [ico(0.18), '#37a851', [-0.17, 0.56, -0.24]], [ico(0.17), '#2f9a48', [0, 0.78, -0.27]],
      [ico(0.13), '#37a851', [0.3, 0.5, 0.08]], [ico(0.13), '#37a851', [-0.3, 0.5, 0.08]],
    ], '#6fbf5a'), 0.6, 0.3, 1.25)),
    carrot: bake(face(feet([
      [cone(0.27, 0.8, 9), '#ff8a1c', [0, 0.47, 0], [Math.PI, 0, 0]],
      [sph(0.27, 9, 6), '#ff9a36', [0, 0.87, 0], [0, 0, 0], [1, 0.35, 1]],
      [cone(0.075, 0.34, 6), '#3aa856', [0, 1.08, 0]], [cone(0.07, 0.3, 6), '#2f9a48', [0.12, 1.03, 0], [0, 0, -0.5]], [cone(0.07, 0.3, 6), '#2f9a48', [-0.12, 1.03, 0], [0, 0, 0.5]],
      [box(0.2, 0.02, 0.03), '#d96a00', [0.02, 0.36, 0.115]], [box(0.14, 0.02, 0.03), '#d96a00', [-0.02, 0.26, 0.075]],
    ], '#d96a00', 0.09, 0.07), 0.68, 0.21, 1.05)),
    egg: bake(face(feet([
      [sph(0.3, 10, 8), '#7a3fc4', [0, 0.4, 0], [0, 0, 0], [1, 1.2, 1]],
      [sph(0.23, 10, 8), '#8a4ed6', [0, 0.74, 0]],
      [cone(0.24, 0.18, 6), '#3aa856', [0, 0.96, 0]], [cyl(0.04, 0.055, 0.16, 6), '#2f9a48', [0.02, 1.1, 0], [0, 0, -0.2]],
    ], '#5c2a9c', 0.14), 0.56, 0.27, 1.2)),
    boss: bake(face(feet([
      [ico(0.42), '#f4eedd', [0, 0.64, 0]],
      ...[[0.33, 0.84, -0.02], [-0.33, 0.84, -0.02], [0, 1.0, -0.05], [0.36, 0.62, -0.12], [-0.36, 0.62, -0.12], [0.18, 0.86, -0.28], [-0.18, 0.86, -0.28], [0, 0.66, -0.36], [0.2, 1.0, 0.06], [-0.2, 1.0, 0.06]]
        .map((p, i) => [ico(0.23), i % 2 ? '#ebe3cd' : '#fbf6e8', p]),
      ...[-Math.PI / 2 - 0.85, -Math.PI / 2 + 0.85, 0.15, Math.PI - 0.15, Math.PI / 2 - 0.6, Math.PI / 2 + 0.6].map((a, i) => [cone(0.2, 0.62, 5), i % 2 ? '#3aa856' : '#2f9a48', [Math.cos(a) * 0.43, 0.36, -Math.sin(a) * 0.43], [0, a, -0.7], [0.45, 1, 1]]),
      [cyl(0.15, 0.12, 0.1, 6), '#ffcf2e', [0, 1.24, -0.04]],
      ...[0, 1, 2, 3, 4, 5].map(i => [cone(0.045, 0.12, 4), '#ffcf2e', [Math.cos(i * TAU / 6) * 0.125, 1.33, -0.04 + Math.sin(i * TAU / 6) * 0.125]]),
    ], '#3aa856', 0.2, 0.11), 0.64, 0.4, 1.7, 1.3)),
  };
  const VH = { broc: 1.1, carrot: 1.25, egg: 1.2, boss: 1.42 }; // model heights (for hp bars)

  // Towers: a base that stays, and a head that aims.
  const TGEO = {
    base: bake([[cyl(0.3, 0.35, 0.1, 14), '#b98552', [0, 0.05, 0]], [cyl(0.33, 0.33, 0.02, 14), '#9a6a3c', [0, 0.1, 0]]]),
    base3: bake([[cyl(0.3, 0.35, 0.1, 14), '#ffcf2e', [0, 0.05, 0]], [cyl(0.33, 0.33, 0.02, 14), '#e0a100', [0, 0.1, 0]]]),
    pep: bake([
      [cyl(0.25, 0.25, 0.075, 16), '#c81a37', [0.02, 0.04, 0]], [cyl(0.25, 0.25, 0.075, 16), '#d4213f', [-0.03, 0.12, 0.02]], [cyl(0.25, 0.25, 0.075, 16), '#e3274a', [0.01, 0.2, -0.01]],
      ...[[0, 0], [0.12, 0.08], [-0.11, 0.09], [0.05, -0.13], [-0.1, -0.09], [0.15, -0.06]].map(([x, z]) => [sph(0.04, 8, 6), '#9c0f28', [0.01 + x, 0.24, -0.01 + z], [0, 0, 0], [1, 0.35, 1]]),
      [cyl(0.06, 0.08, 0.16, 8), '#9c0f28', [0, 0.2, 0.25], [Math.PI / 2, 0, 0]],
    ]),
    cheese: (() => {
      const sh = new THREE.Shape(); sh.moveTo(0, 0.36); sh.lineTo(-0.27, -0.2); sh.lineTo(0.27, -0.2); sh.closePath();
      return bake([
        [new THREE.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: false }), '#ffcf2e', [0, 0.28, 0], [Math.PI / 2, 0, 0]],
        [box(0.56, 0.3, 0.03), '#ffe680', [0, 0.14, -0.2]],
        ...[[0, 0.285, 0.08, 0.06], [-0.1, 0.285, -0.08, 0.05], [0.11, 0.285, -0.1, 0.04], [0.02, 0.285, -0.14, 0.03]].map(([x, y, z, r]) => [sph(r, 8, 6), '#d99a00', [x, y, z], [0, 0, 0], [1, 0.3, 1]]),
        ...[[-0.14, 0.18, 0.06], [0.1, 0.1, -0.215], [-0.12, 0.2, -0.215]].map(p => [sph(0.045, 8, 6), '#d99a00', p, [0, 0, 0], [1, 1, 0.5]]),
      ]);
    })(),
    chile: (() => {
      const pts = [[0, 0], [0.05, 0.06], [0.11, 0.22], [0.145, 0.42], [0.13, 0.56], [0.08, 0.64], [0, 0.65]].map(([r, y]) => new THREE.Vector2(r, y));
      const th = -2.27; // tip (profile origin) points forward and up
      return bake([
        [new THREE.LatheGeometry(pts, 10), '#e3173e', [0, 0.52, 0.27], [th, 0, 0]],
        [sph(0.1, 8, 6), '#3aa856', [0, 0.11, -0.22], [th, 0, 0], [1, 0.5, 1]],
        [cyl(0.03, 0.045, 0.16, 6), '#2f9a48', [0, 0.05, -0.28], [th + Math.PI, 0, 0]],
        [box(0.1, 0.24, 0.1), '#9a6a3c', [0, 0.1, 0.02]],
        [sph(0.05, 8, 6), '#ffcf2e', [0, 0.52, 0.27]],
      ]);
    })(),
    mush: bake([
      [cyl(0.13, 0.17, 0.3, 10), '#f6ecd8', [0, 0.15, 0]],
      [new THREE.SphereGeometry(0.33, 12, 6, 0, TAU, 0, Math.PI / 2), '#c9a27a', [0, 0.28, 0], [0, 0, 0], [1, 0.85, 1]],
      [cyl(0.33, 0.3, 0.04, 12), '#ead9bd', [0, 0.27, 0]],
      ...[[0, 0.55, 0], [0.16, 0.47, 0.1], [-0.15, 0.46, 0.12], [0.05, 0.45, -0.2], [-0.2, 0.42, -0.1]].map(p => [sph(0.055, 8, 6), '#fff3dc', p, [0, 0, 0], [1, 0.5, 1]]),
    ]),
    star: geo(new THREE.OctahedronGeometry(0.06, 0)),
  };
  const goldMat = std('#ffcf2e', 0.3, { emissive: '#7a5200', metalness: 0.2 });
  // Projectiles
  const SGEO = {
    pep: bake([[cyl(0.13, 0.13, 0.045, 10), '#e3274a'], [sph(0.035, 6, 4), '#9c0f28', [0.05, 0.02, 0.02], [0, 0, 0], [1, 0.4, 1]], [sph(0.035, 6, 4), '#9c0f28', [-0.05, 0.02, -0.03], [0, 0, 0], [1, 0.4, 1]]]),
    cheese: bake([[ico(0.11), '#ffcf2e'], [ico(0.07), '#ffe15a', [0.07, 0.05, 0]], [ico(0.06), '#ffb81c', [-0.06, -0.03, 0.05]]]),
    chile: geo(ico(0.13)),
    mush: bake([[ico(0.07), '#fff3dc', [0, 0, 0.06]], [ico(0.055), '#ead9bd', [0.07, 0.03, -0.04]], [ico(0.055), '#f6ecd8', [-0.07, -0.02, -0.05]], [ico(0.04), '#fff3dc', [0, 0.07, -0.02]]]),
  };

  // ---- Per-frame instanced things (shared by every map) ----
  const vegI = {}; for (const k of KINDS) { vegI[k] = inst(VGEO[k], flatMat, k === 'boss' ? 4 : 48); scene.add(vegI[k]); }
  const shotI = {}; for (const k of ORDER) { shotI[k] = inst(SGEO[k], k === 'chile' ? basic('#ff8a1c') : flatMat, 48, k !== 'chile'); scene.add(shotI[k]); }
  const barMat = basic('#ffffff', { depthTest: false, depthWrite: false, transparent: true });
  const barG = geo(new THREE.PlaneGeometry(1, 1));
  const barBg = inst(barG, barMat, 64, false), barFg = inst(barG, barMat, 64, false); barBg.renderOrder = 20; barFg.renderOrder = 21; scene.add(barBg, barFg);
  const partI = inst(geo(ico(1, 0)), basic('#ffffff'), 420, false); scene.add(partI);
  const puddleG = geo(cyl(1, 1, 0.02, 14));
  const puddleI = inst(puddleG, std('#ffcf2e', 0.35), 40, false, true); scene.add(puddleI);
  const slowI = inst(puddleG, std('#ffdf5e', 0.35), 48, false, true); scene.add(slowI);
  const ringG = geo(new THREE.RingGeometry(0.86, 1, 40)); ringG.rotateX(-Math.PI / 2);
  const discG = geo(new THREE.CircleGeometry(1, 40)); discG.rotateX(-Math.PI / 2);
  const ringPool = [];
  for (let i = 0; i < 12; i++) {
    const r = new THREE.Mesh(ringG, basic('#ffffff', { transparent: true, depthWrite: false })); r.visible = false; r.renderOrder = 5;
    const d = new THREE.Mesh(discG, basic('#ff9a28', { transparent: true, depthWrite: false })); d.visible = false; d.renderOrder = 4;
    scene.add(r, d); ringPool.push({ r, d, life: 0 });
  }
  // selection, hover and range markers
  const torG = geo(new THREE.TorusGeometry(0.47, 0.035, 8, 32)); torG.rotateX(Math.PI / 2);
  const selRing = new THREE.Mesh(torG, basic('#ffcf2e')); selRing.visible = false; scene.add(selRing);
  const hovRing = new THREE.Mesh(torG, basic('#ffffff', { transparent: true, opacity: 0.8 })); hovRing.visible = false; scene.add(hovRing);
  const rangeG = geo(new THREE.RingGeometry(0.955, 1, 72)); rangeG.rotateX(-Math.PI / 2);
  const rangeRing = new THREE.Mesh(rangeG, basic('#ffffff', { transparent: true, opacity: 0.95, depthTest: false })); rangeRing.renderOrder = 8;
  const rangeDisc = new THREE.Mesh(discG, basic('#ffffff', { transparent: true, opacity: 0.2, depthWrite: false })); rangeDisc.renderOrder = 6;
  const rangeNext = new THREE.Mesh(rangeG, basic('#3ad65a', { transparent: true, opacity: 0.9, depthTest: false })); rangeNext.renderOrder = 7;
  rangeRing.visible = rangeDisc.visible = rangeNext.visible = false; scene.add(rangeRing, rangeDisc, rangeNext);
  const arrow = new THREE.Mesh(geo(cone(0.22, 0.5, 4)), basic('#ffcf2e')); arrow.rotation.x = Math.PI; arrow.visible = false; scene.add(arrow);

  // ---- Pizza: one wedge per slice on a plate ----
  const pizza = new THREE.Group(); scene.add(pizza);
  pizza.add(mesh(geo(cyl(0.66, 0.7, 0.07, 24)), std('#b98552', 0.7)));
  { const pl = mesh(geo(cyl(0.6, 0.56, 0.05, 24)), std('#ffffff', 0.3)); pl.position.y = 0.06; pizza.add(pl); }
  const pizzaTex = imgTex('/games/pumocman/pumocman/pizza_entera.webp'); pizzaTex.repeat.set(0.84, 0.84); pizzaTex.offset.set(0.08, 0.08);
  const pizzaMats = [std('#d99a4a', 0.8), std('#ffffff', 0.6, { map: pizzaTex }), std('#d99a4a', 0.8)];
  const slicesG = new THREE.Group(); slicesG.position.y = 0.125; pizza.add(slicesG);
  let sliceN = 0;
  function buildSlices(n) {
    if (n === sliceN) return; sliceN = n;
    for (const c of slicesG.children.slice()) { c.geometry.dispose(); slicesG.remove(c); }
    for (let i = 0; i < n; i++) slicesG.add(mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.07, Math.max(3, Math.round(40 / n)), 1, false, i * TAU / n, TAU / n), pizzaMats));
  }

  // ---- The PUMO pizzería (emblem on the front board and on a turning roof sign) ----
  const emblemTex = imgTex(HOME + 'emblem.webp');
  const shop = new THREE.Group(); scene.add(shop);
  {
    const facade = canvasTex(256, 168, (g, w, h) => {
      g.fillStyle = '#fff3dc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e3173e'; g.fillRect(0, 0, w, 26);
      g.fillStyle = '#5f1fc2'; g.beginPath(); g.roundRect(100, 70, 56, 98, [28, 28, 0, 0]); g.fill();
      g.fillStyle = '#ffcf2e'; g.beginPath(); g.arc(146, 124, 5, 0, 7); g.fill();
      for (const x of [22, 176]) { g.fillStyle = '#ffffff'; g.fillRect(x - 4, 62, 66, 66); g.fillStyle = '#8fd3ea'; g.fillRect(x, 66, 58, 58); g.fillStyle = '#ffffff'; g.fillRect(x + 27, 66, 4, 58); g.fillRect(x, 93, 58, 4); }
    });
    const stripes = canvasTex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#e3173e'; g.fillRect(i * 16, 0, 16, h); } });
    const wall = std('#fff3dc', 0.8);
    const body = mesh(geo(box(1.3, 0.85, 1.0)), [wall, wall, wall, wall, std('#ffffff', 0.8, { map: facade }), wall]); body.position.y = 0.425; shop.add(body);
    const eave = mesh(geo(box(1.44, 0.08, 1.14)), std('#b5122f', 0.6)); eave.position.y = 0.89; shop.add(eave);
    const roof = mesh(geo(cone(1.0, 0.5, 4)), std('#e3173e', 0.55, { flatShading: true })); roof.rotation.y = Math.PI / 4; roof.scale.set(1.02, 1, 0.8); roof.position.y = 1.18; shop.add(roof);
    const aw = mesh(geo(box(1.36, 0.05, 0.36)), std('#ffffff', 0.7, { map: stripes })); aw.position.set(0, 0.6, 0.64); aw.rotation.x = 0.4; shop.add(aw);
    const board = new THREE.Group(); board.position.set(0, 1.16, 0.44); board.rotation.x = -0.55; shop.add(board);
    board.add(mesh(geo(box(0.86, 0.56, 0.05)), std('#ffffff', 0.5)));
    const embMat = track(new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true, alphaTest: 0.3 }));
    const eg = geo(new THREE.PlaneGeometry(0.5, 0.465));
    const e1 = new THREE.Mesh(eg, embMat); e1.position.z = 0.03; board.add(e1);
    const pole = mesh(geo(cyl(0.03, 0.03, 0.62, 6)), std('#1f1d3a', 0.5)); pole.position.set(0, 1.7, -0.1); shop.add(pole);
    const sign = new THREE.Group(); sign.position.set(0, 2.2, -0.1); shop.add(sign); shop.userData.sign = sign;
    const sd = mesh(geo(cyl(0.34, 0.34, 0.06, 24)), std('#ffffff', 0.4)); sd.rotation.x = Math.PI / 2; sign.add(sd);
    const rim = mesh(geo(new THREE.TorusGeometry(0.34, 0.03, 8, 24)), std('#e3173e', 0.5)); sign.add(rim);
    const s1 = new THREE.Mesh(eg, embMat); s1.position.z = 0.034; sign.add(s1);
    const s2 = new THREE.Mesh(eg, embMat); s2.position.z = -0.034; s2.rotation.y = Math.PI; sign.add(s2);
  }

  // =====================================================================================
  // Pumo (the shared 3D model of PUMO GAMES), guarding the pizza
  // =====================================================================================
  const pumo = new THREE.Group(); scene.add(pumo);
  const PSC = 0.5, PR = 0.78;
  pumo.scale.setScalar(PSC);
  pumo.rotation.order = 'YXZ';
  const purple = track(new THREE.MeshPhysicalMaterial({ color: '#8a4dff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d6b8ff') }));
  const pBody = new THREE.Group(); pumo.add(pBody);
  pBody.add(mesh(geo(new THREE.SphereGeometry(PR, 40, 28)), purple));
  /** Point on Pumo's surface for a direction (x right, y up, z front). */
  const onBody = (x, y, z, k = 1) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(PR * k);
  const white = std('#ffffff', 0.15), ink = std('#1f1d3a', 0.2);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.copy(onBody(sx * 0.36, 0.3, 0.86, 0.9)); e.lookAt(e.position.clone().multiplyScalar(2));
    const ball = mesh(geo(new THREE.SphereGeometry(0.27, 20, 14)), white, false, false); ball.scale.z = 0.62;
    const pupil = new THREE.Group(); pupil.position.z = 0.15;
    const pp = mesh(geo(new THREE.SphereGeometry(0.13, 16, 12)), ink, false, false); pp.scale.z = 0.5;
    const hl = new THREE.Mesh(geo(new THREE.SphereGeometry(0.035, 8, 6)), track(new THREE.MeshBasicMaterial({ color: '#ffffff' }))); hl.position.set(0.04, 0.045, 0.055);
    pupil.add(pp, hl); e.add(ball, pupil);
    const brow = mesh(geo(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8)), ink, false, false); brow.rotation.z = Math.PI / 2; brow.position.set(0, 0.33, 0.06); e.add(brow);
    pBody.add(e); eyes.push({ e, pupil, brow, sx });
  }
  const mouth = new THREE.Group(); mouth.position.copy(onBody(0, -0.2, 1, 0.985)); mouth.lookAt(mouth.position.clone().multiplyScalar(2)); mouth.rotateX(-0.12);
  const mShape = new THREE.Shape(); mShape.moveTo(-0.24, 0); mShape.lineTo(0.24, 0); mShape.absellipse(0, 0, 0.24, 0.22, 0, Math.PI, true);
  const mouthM = new THREE.Mesh(geo(new THREE.ShapeGeometry(mShape, 16)), std('#5a0f2a', 0.5));
  const tongue = new THREE.Mesh(geo(new THREE.CircleGeometry(0.12, 16)), std('#ff6f8f', 0.5)); tongue.position.set(0, -0.15, 0.005); tongue.scale.y = 0.55;
  const teeth = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.3, 0.05)), white); teeth.position.set(0, -0.02, 0.006);
  mouth.add(mouthM, tongue, teeth); pBody.add(mouth);
  const cheekM = track(new THREE.MeshBasicMaterial({ color: '#ff7bb0', transparent: true, opacity: 0.45, depthWrite: false }));
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(geo(new THREE.CircleGeometry(0.11, 16)), cheekM); c.position.copy(onBody(sx * 0.62, -0.05, 0.72, 1.005)); c.lookAt(c.position.clone().multiplyScalar(2)); pBody.add(c); }
  const scarf = mesh(geo(new THREE.TorusGeometry(0.6, 0.075, 10, 32)), std('#e3173e', 0.55)); scarf.rotation.x = Math.PI / 2 + 0.12; scarf.position.y = -0.47; pBody.add(scarf);
  const knot = mesh(geo(new THREE.SphereGeometry(0.1, 12, 10)), scarf.material); knot.position.set(0.28, -0.5, 0.55); pBody.add(knot);
  const hatMat = track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#fff4e0') }));
  const hat = new THREE.Group(); hat.position.y = PR * 0.78; hat.rotation.z = -0.12; pBody.add(hat);
  const hatBand = mesh(geo(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 24)), hatMat); hatBand.position.y = 0.12; hat.add(hatBand);
  const puffG = geo(new THREE.SphereGeometry(0.27, 18, 14));
  [[0, 0.5, 0], [0.22, 0.42, 0.1], [-0.22, 0.42, 0.08], [0.06, 0.44, -0.22], [-0.1, 0.62, -0.05], [0.12, 0.6, 0.12]].forEach(([x, y, z]) => { const p = mesh(puffG, hatMat); p.position.set(x, y, z); hat.add(p); });
  const armG = geo(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12));
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * PR * 0.9, -0.1, 0.1);
    const a = mesh(armG, purple); a.position.set(sx * 0.16, -0.12, 0); a.rotation.z = sx * 0.9; piv.add(a);
    pBody.add(piv); arms.push({ piv, sx });
  }
  const pumoState = { mood: 'happy', moodT: 0, hop: 0, hopPh: 0, cheer: 0, blink: 2, x: 0, z: 0 };
  /** Sets Pumo's face for a while: happy, wow, worried, sad. */
  function mood(m, secs = 2.5) { pumoState.mood = m; pumoState.moodT = secs; }
  function hop(n = 1) { pumoState.hop = Math.max(pumoState.hop, n); }
  function cheer(secs = 2) { pumoState.cheer = secs; mood('wow', secs); hop(1); }

  // =====================================================================================
  // The map: tiles, dough path, plates, scenery (rebuilt when the map changes)
  // =====================================================================================
  let M = MAPS[0], P = pathOf(M), mapIdx = -1, mapG = null;
  const wx = x => x - (M.cols - 1) / 2, wz = y => y - (M.rows - 1) / 2;
  const tileG = geo(box(0.97, 0.3, 0.97)), unitBox = geo(box(1, 1, 1));
  const tileMat = std('#ffffff', 0.85), crustMat = std('#c98a3a', 0.8), doughMat = std('#f6d28e', 0.75), rimMat = std('#fff8ec', 0.7), floorMat = std('#2a1266', 0.95);
  const plateG = bake([[cyl(0.42, 0.36, 0.06, 20), '#ffffff', [0, 0.03, 0]], [new THREE.TorusGeometry(0.3, 0.02, 6, 20), '#e3dcf0', [0, 0.062, 0], [Math.PI / 2, 0, 0]]]);
  const chevG = bake([[cone(0.2, 0.3, 3), '#e2b468', [0, 0, 0], [Math.PI / 2, 0, 0], [1, 0.1, 1]]]);
  const bushG = geo(ico(0.2, 0)), berryG = geo(ico(0.07, 0));
  const floor = mesh(geo(new THREE.CircleGeometry(30, 40)), floorMat, false, true); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.56; scene.add(floor);
  let platesI = null;
  function buildMap(mi) {
    if (mi === mapIdx) return;
    mapIdx = mi; M = MAPS[mi]; P = pathOf(M);
    if (mapG) { scene.remove(mapG); mapG.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
    mapG = new THREE.Group(); scene.add(mapG);
    const add = (g, m, n, cast, recv) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = cast; o.receiveShadow = recv; mapG.add(o); return o; };
    const slab = mesh(geo(box(M.cols + 0.5, 0.36, M.rows + 0.5)), rimMat); slab.position.y = -0.34; mapG.add(slab);
    // tiles
    const tiles = add(tileG, tileMat, M.cols * M.rows, false, true);
    let n = 0; const ca = new THREE.Color(M.tiles[0]), cb = new THREE.Color(M.tiles[1]);
    for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) { tM.makeTranslation(wx(x), -0.15, wz(y)); tiles.setMatrixAt(n, tM); tiles.setColorAt(n++, (x + y) % 2 ? cb : ca); }
    // dough path: a crust slab and a lighter dough slab per segment
    const crust = add(unitBox, crustMat, P.SEG.length, false, true), dough = add(unitBox, doughMat, P.SEG.length, false, true);
    P.SEG.forEach((s, i) => {
      const cx = s.x0 + s.dx * s.len / 2, cy = s.y0 + s.dy * s.len / 2, horiz = Math.abs(s.dx) > 0.5;
      const put = (o, w, h) => { tM.compose(tP.set(wx(cx), h / 2, wz(cy)), tQ.identity(), tS.set(horiz ? s.len + w : w, h, horiz ? w : s.len + w)); o.setMatrixAt(i, tM); };
      put(crust, 0.9, 0.05); put(dough, 0.72, 0.07);
    });
    const chev = []; for (let d = 0.8; d < P.END - 0.6; d += 1.5) chev.push(P.posAt(d));
    const ch = add(chevG, softMat, chev.length, false, false);
    chev.forEach((p, i) => { tM.compose(tP.set(wx(p.x), 0.078, wz(p.y)), tQ.setFromEuler(tE.set(0, Math.atan2(p.dx, p.dy), 0)), tS.set(1, 1, 1)); ch.setMatrixAt(i, tM); });
    // plates
    platesI = add(plateG, softMat, M.plates.length, true, true);
    M.plates.forEach(([x, y], i) => { tM.makeTranslation(wx(x), 0, wz(y)); platesI.setMatrixAt(i, tM); platesI.setColorAt(i, WHITE); });
    // scenery on free tiles (seeded, cosmetic)
    const busy = new Set(M.plates.map(p => p + ''));
    for (let d = 0; d <= P.PLEN; d += 0.25) { const p = P.posAt(d); busy.add([Math.round(p.x), Math.round(p.y)] + ''); }
    for (const q of [M.pumo, M.shop]) for (const ox of [-0.6, 0, 0.6]) for (const oy of [-0.6, 0, 0.6]) busy.add([Math.round(q[0] + ox), Math.round(q[1] + oy)] + '');
    const dr = makeRng(99 + mi), spots = [];
    for (let i = 0; i < 60 && spots.length < 11; i++) { const x = Math.floor(dr() * M.cols), y = Math.floor(dr() * M.rows); if (busy.has([x, y] + '')) continue; busy.add([x, y] + ''); spots.push([x + (dr() - 0.5) * 0.3, y + (dr() - 0.5) * 0.3, 0.8 + dr() * 0.5]); }
    const bush = add(bushG, std(M.decor[0], 0.8, { flatShading: true }), spots.length * 2, true, false), berry = add(berryG, std(M.decor[1], 0.5, { flatShading: true }), spots.length * 3, false, false);
    spots.forEach(([x, y, s], i) => {
      tM.compose(tP.set(wx(x), 0.13 * s, wz(y)), tQ.setFromEuler(tE.set(dr() * 3, dr() * 3, 0)), tS.set(s, s * 0.85, s)); bush.setMatrixAt(i * 2, tM);
      tM.compose(tP.set(wx(x) + 0.16, 0.09 * s, wz(y) + 0.1), tQ, tS.set(s * 0.7, s * 0.6, s * 0.7)); bush.setMatrixAt(i * 2 + 1, tM);
      for (let j = 0; j < 3; j++) { const a = dr() * TAU; tM.compose(tP.set(wx(x) + Math.cos(a) * 0.15 * s, 0.2 * s + dr() * 0.08, wz(y) + Math.sin(a) * 0.15 * s), tQ.identity(), tS.set(1, 1, 1)); berry.setMatrixAt(i * 3 + j, tM); }
    });
    mapG.traverse(o => { if (o.isInstancedMesh) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } });
    // fixed actors
    const b = M.wp[M.wp.length - 1];
    pizza.position.set(wx(b[0]), 0.035, wz(b[1]));
    shop.position.set(wx(M.shop[0]), 0, wz(M.shop[1]));
    pumoState.x = wx(M.pumo[0]); pumoState.z = wz(M.pumo[1]);
    key.target.position.set(0, 0, 0); key.position.set(5, 13, 6);
    cam.dirty = true; cam.snap = true;
  }

  // ---- Tower views ----
  const towerV = {};
  function dropTower(i) { const v = towerV[i]; if (!v) return; scene.remove(v.g); delete towerV[i]; }
  function makeTower(t) {
    dropTower(t.i);
    const g = new THREE.Group(); g.position.set(wx(t.x), 0.06, wz(t.y));
    g.add(mesh(t.lvl >= 3 ? TGEO.base3 : TGEO.base, softMat));
    const aim = new THREE.Group(); aim.position.y = 0.11; aim.scale.setScalar(1 + 0.16 * (t.lvl - 1)); g.add(aim);
    const head = mesh(TGEO[t.k], t.k === 'pep' || t.k === 'mush' ? softMat : flatMat); aim.add(head);
    for (let l = 0; l < t.lvl; l++) { const s = new THREE.Mesh(TGEO.star, goldMat); const a = (l - (t.lvl - 1) / 2) * 0.5; s.position.set(Math.sin(a) * 0.43, 0.08, Math.cos(a) * 0.43); s.userData.star = 1; g.add(s); }
    scene.add(g);
    towerV[t.i] = { g, aim, head, k: t.k, yaw: Math.PI / 2 - t.ang, pop: 0.5 };
  }
  function clearTowers() { for (const i in towerV) dropTower(i); }

  // ---- Effects ----
  const parts = [], puddles = [];
  /** Particle burst at tile (x, y), height h. */
  function burst(x, y, h, col, n, spd = 3, size = 0.07, up = 2.5, grav = 9) {
    tC.set(col);
    for (let i = 0; i < n && parts.length < 400; i++) {
      const a = fx() * TAU, v = spd * (0.4 + fx() * 0.8);
      parts.push({ x: wx(x), y: h, z: wz(y), vx: Math.cos(a) * v, vy: up * (0.4 + fx()), vz: Math.sin(a) * v, life: 0.45 + fx() * 0.4, max: 0.85, size: size * (0.6 + fx() * 0.8), r: tC.r, g: tC.g, b: tC.b, grav });
    }
  }
  function ringFx(x, y, r0, r1, life, col, fill) {
    let slot = ringPool.find(s => s.life <= 0); if (!slot) slot = ringPool[0];
    Object.assign(slot, { x: wx(x), z: wz(y), r0, r1, life, max: life, fill: !!fill });
    slot.r.material.color.set(col);
  }
  function floatAt(x, y, h, text, col, big) {
    if (E.floats.childElementCount > 16) E.floats.firstChild.remove();
    const p = toScreen(tV.set(wx(x), h, wz(y))), el = document.createElement('span');
    el.className = 'float' + (big ? ' big' : ''); el.textContent = text; el.style.color = col; el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    E.floats.appendChild(el); later(() => el.remove(), 1100);
  }
  function confetti() {
    const cols = ['#e3173e', '#ffcf2e', '#8a4dff', '#3ad65a', '#ffffff', '#ff8a1c'];
    for (let i = 0; i < 150 && parts.length < 420; i++) {
      tC.set(cols[i % cols.length]);
      parts.push({ x: (fx() - 0.5) * (M.cols + 2), y: 5 + fx() * 5, z: (fx() - 0.5) * (M.rows + 2), vx: (fx() - 0.5) * 1.5, vy: -1 - fx() * 2, vz: (fx() - 0.5) * 1.5, life: 3 + fx() * 2, max: 5, size: 0.09 + fx() * 0.06, r: tC.r, g: tC.g, b: tC.b, grav: 1.2, flat: true });
    }
  }
  function banner(a, b) {
    E.banner.innerHTML = a + (b ? `<small>${b}</small>` : '');
    E.banner.classList.remove('on'); void E.banner.offsetWidth; E.banner.classList.add('on');
  }
  function bump(sel, cls = 'bump') { const el = $(sel); if (!el) return; el.classList.remove('bump', 'hurt'); void el.offsetWidth; el.classList.add(cls); }

  // =====================================================================================
  // Game state and what the rules report
  // =====================================================================================
  /** G: the running game — sim (rules), plus view-only state. */
  let G = null;
  const vis = new WeakMap();
  const base = () => M.wp[M.wp.length - 1];
  function onEv(type, a, b) {
    if (!G || G.silent) return;
    const S = G.sim.S;
    switch (type) {
      case 'coins': bump('.hCo'); refreshSheet(); break;
      case 'spawn': if (a.k === 'boss') { banner('¡Coliflor gigante!', 'Come ' + tune.boss_bite + ' porciones'); sfx.boss(); cam.shake = Math.max(cam.shake, 0.5); mood('worried', 3); } break;
      case 'wave': banner('Oleada ' + a, a === WAVES.length ? '¡La última!' : b ? '¡Viene un jefe!' : ''); sfx.wave(); if (!SAVE.tut) { SAVE.tut = true; persist(); } hud(true); break;
      case 'early': floatAt(base()[0], base()[1], 1.3, '+' + a + ' ¡rápido!', '#ffcf2e'); break;
      case 'clear': banner('¡Oleada superada!', '+' + a + ' monedas'); sfx.clear(); cheer(1.6); break;
      case 'shot': sfx.shot(a.k); if (a.k === 'chile') burst(a.x, a.y, 0.7, '#ffcf2e', 3, 1, 0.05, 1.5, 2); break;
      case 'hit':
        if (a.k === 'cheese') { burst(b.x, b.y, 0.4, '#ffcf2e', 5, 1.5, 0.06); if (puddles.length < 40) puddles.push({ x: wx(b.x), z: wz(b.y), r: 0.3 + fx() * 0.12, life: tune.puddle_time, max: tune.puddle_time }); }
        else burst(b.x, b.y, 0.45, a.k === 'pep' ? '#e3173e' : '#ead9bd', a.k === 'mush' ? 7 : 3, 1.8, 0.05);
        if (a.k === 'mush') ringFx(b.x, b.y, 0.1, 0.55, 0.22, '#ffffff');
        break;
      case 'splash':
        ringFx(a.tx, a.ty, 0.2, a.splash, 0.4, '#ff7a1c', true);
        burst(a.tx, a.ty, 0.2, '#ff7a1c', 10, 2.2, 0.09, 3.2, 3); burst(a.tx, a.ty, 0.2, '#ffcf2e', 6, 1.6, 0.06, 4, 2); sfx.boom();
        break;
      case 'kill': {
        const boss = a.k === 'boss';
        floatAt(a.x, a.y, 0.9, '+' + a.coins, '#ffcf2e');
        burst(a.x, a.y, 0.4, VEG[a.k].col, boss ? 40 : 12, boss ? 5 : 3, boss ? 0.12 : 0.08); burst(a.x, a.y, 0.4, '#ffcf2e', 4, 2, 0.05);
        ringFx(a.x, a.y, 0.1, boss ? 2 : 0.7, 0.3, '#ffffff');
        sfx.pop(); later(sfx.coin, 60);
        if (boss) { cam.shake = 0.6; banner('¡Coliflor vencida!', '+' + a.coins); cheer(2.2); } else if (S.kills % 6 === 0) hop(0.5);
        break;
      }
      case 'eat':
        cam.shake = Math.max(cam.shake, a.k === 'boss' ? 0.7 : 0.35); G.bite = 0.4;
        floatAt(base()[0], base()[1], 1.1, '-' + b + ' \uE674', '#ff4a5c', true);
        burst(base()[0], base()[1], 0.3, '#ffb84a', 14, 3.5); sfx.chomp(); bump('.hSl', 'hurt'); mood('sad', 1.6);
        break;
      case 'build': makeTower(a); burst(a.x, a.y, 0.3, '#ffffff', 10, 2.5); ringFx(a.x, a.y, 0.3, 0.9, 0.35, TOWERS[a.k].col); sfx.place(); break;
      case 'up': makeTower(a); towerV[a.i].pop = 0.6; burst(a.x, a.y, 0.4, '#ffcf2e', 14, 3); ringFx(a.x, a.y, 0.3, 1.1, 0.4, '#ffcf2e'); floatAt(a.x, a.y, 1.1, '¡Nivel ' + a.lvl + '!', '#ffffff'); sfx.up(); break;
      case 'sell': dropTower(a.i); floatAt(a.x, a.y, 0.7, '+' + b, '#ffcf2e'); burst(a.x, a.y, 0.3, '#ffffff', 10, 2.5); sfx.sell(); break;
      case 'no': sfx.no(); break;
      case 'end': endGame(a); break;
    }
  }
  function newGame(mi = SAVE.map) {
    buildMap(mi); clearTowers(); parts.length = 0; puddles.length = 0; ringPool.forEach(s => { s.life = 0; }); E.floats.innerHTML = '';
    G = { sim: createSim({ map: mi, mode: SAVE.mode, seed, ev: onEv }), map: mi, fast: false, paused: false, sel: null, hover: -1, bite: 0, acc: 0, preview: 'pep' };
    buildSlices(G.sim.S.maxSlices);
  }

  // =====================================================================================
  // Camera: fits the whole board in the free part of the screen, any size
  // =====================================================================================
  const cam = { W: 1, H: 1, dirty: true, snap: true, shake: 0, yawOff: 0, tiltOff: 0, land: false,
    g: { yaw: 0, el: 1, dist: 20, offX: 0, offY: 0, look: new THREE.Vector3() }, c: { yaw: 0, el: 1, dist: 20, offX: 0, offY: 0, look: new THREE.Vector3() } };
  function place(yaw, el, dist, look) {
    camera.position.set(look.x + Math.sin(yaw) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(yaw) * Math.cos(el) * dist);
    camera.lookAt(look); camera.updateMatrixWorld();
  }
  /** Smallest distance at which every point fits a safe rectangle of the screen, and the shift that centres it there. */
  function solve(pts, yaw, el, look, safe) {
    camera.clearViewOffset(); camera.fov = tune.cam_fov; camera.aspect = cam.W / cam.H; camera.updateProjectionMatrix();
    const bb = d => { place(yaw, el, d, look); let a = 9, b = -9, c = 9, e = -9; for (const p of pts) { tV.copy(p).project(camera); a = Math.min(a, tV.x); b = Math.max(b, tV.x); c = Math.min(c, tV.y); e = Math.max(e, tV.y); } return [a, b, c, e]; };
    let lo = 3, hi = 120;
    for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2, q = bb(mid); if ((q[1] - q[0]) / 2 <= safe.w / cam.W && (q[3] - q[2]) / 2 <= safe.h / cam.H) hi = mid; else lo = mid; }
    const q = bb(hi);
    return { dist: hi, offX: ((q[0] + q[1]) / 2 + 1) / 2 * cam.W - (safe.x + safe.w / 2), offY: (1 - (q[2] + q[3]) / 2) / 2 * cam.H - (safe.y + safe.h / 2) };
  }
  function fitCamera() {
    cam.dirty = false;
    const r = root.getBoundingClientRect(); cam.W = Math.max(1, r.width); cam.H = Math.max(1, r.height);
    const land = cam.W > cam.H * 1.15; cam.land = land;
    root.classList.toggle('side', land);
    const g = cam.g;
    if (screen !== 'game') {
      // title: a close look at Pumo, the pizza and the pizzería, in the part of the screen the panel leaves free
      const b = base(), cx = (wx(b[0]) + wx(M.pumo[0]) + wx(M.shop[0])) / 3, cz = (wz(b[1]) + wz(M.shop[1])) / 2;
      const safe = land ? { x: 0, y: 40, w: cam.W * 0.48, h: cam.H - 60 } : { x: 0, y: 56, w: cam.W, h: cam.H * 0.3 };
      const pts = [];
      for (const dx of [-0.85, 0.85]) for (const y of [0, 2.6]) pts.push(new THREE.Vector3(wx(M.shop[0]) + dx, y, wz(M.shop[1])));
      for (const dx of [-0.6, 0.6]) for (const y of [0, 1.1]) pts.push(new THREE.Vector3(wx(M.pumo[0]) + dx, y, wz(M.pumo[1])), new THREE.Vector3(wx(b[0]) + dx, y * 0.3, wz(b[1]) + 0.7));
      g.look.set(cx, 0.6, cz); g.yaw = 0; g.el = 0.5;
      Object.assign(g, solve(pts, g.yaw, g.el, g.look, safe));
      return;
    }
    const hw = M.cols / 2 + 0.3, hd = M.rows / 2 + 0.3, pts = [];
    for (const x of [-hw, hw]) for (const z of [-hd, hd]) for (const y of [0, 0.95]) pts.push(new THREE.Vector3(x, y, z));
    pts.push(new THREE.Vector3(wx(M.wp[0][0]), 0.9, wz(M.wp[0][1]) - 0.2), new THREE.Vector3(wx(M.shop[0]), 2.6, wz(M.shop[1])), new THREE.Vector3(wx(M.shop[0]) + (M.shop[0] > M.cols / 2 ? 0.75 : -0.75), 0, wz(M.shop[1]) + 0.6));
    const safe = land ? { x: 6, y: 62, w: cam.W - 132, h: cam.H - 70 } : { x: 4, y: 62, w: cam.W - 8, h: cam.H - 62 - 88 };
    g.look.set(0, 0, 0);
    // seen along the path (tall screens, steeper so the long board fills them) or from the side (wide screens)
    const elA = THREE.MathUtils.degToRad(tune.cam_tilt_tall) + cam.tiltOff, elB = THREE.MathUtils.degToRad(tune.cam_tilt) + cam.tiltOff;
    const sideYaw = M.shop[0] > M.cols / 2 ? -Math.PI / 2 : Math.PI / 2;
    const a = solve(pts, cam.yawOff, elA, g.look, safe), b2 = solve(pts, sideYaw + cam.yawOff, elB, g.look, safe);
    const side = b2.dist < a.dist * 0.97;
    cam.base = side ? sideYaw : 0;
    g.yaw = cam.base + cam.yawOff; g.el = side ? elB : elA; Object.assign(g, side ? b2 : a);
  }
  function cameraUpdate(dt) {
    if (cam.dirty) fitCamera();
    const c = cam.c, g = cam.g, k = cam.snap ? 1 : 1 - Math.exp(-tune.cam_speed * dt); cam.snap = false;
    c.yaw = lerpAng(c.yaw, g.yaw, k); c.el = lerp(c.el, g.el, k); c.dist = lerp(c.dist, g.dist, k); c.offX = lerp(c.offX, g.offX, k); c.offY = lerp(c.offY, g.offY, k); c.look.lerp(g.look, k);
    const orbit = screen !== 'game' ? Math.sin(time * 0.4) * 0.28 : 0;
    place(c.yaw + orbit, c.el, c.dist, c.look);
    if (cam.shake > 0) { cam.shake = Math.max(0, cam.shake - dt * 1.5); camera.position.x += (fx() - 0.5) * cam.shake * 0.35; camera.position.y += (fx() - 0.5) * cam.shake * 0.35; camera.updateMatrixWorld(); }
    camera.fov = tune.cam_fov; camera.aspect = cam.W / cam.H;
    camera.setViewOffset(cam.W, cam.H, c.offX, c.offY, cam.W, cam.H);
    camera.updateProjectionMatrix();
    shop.rotation.y = lerpAng(shop.rotation.y, screen === 'game' ? cam.base || 0 : 0, k);
  }
  /** Screen position (px inside root) of a world point. */
  function toScreen(p) { const v = p.project(camera); return { x: (v.x + 1) / 2 * cam.W, y: (1 - v.y) / 2 * cam.H }; }
  const plateXY = i => toScreen(tV.set(wx(M.plates[i][0]), 0.1, wz(M.plates[i][1])));
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  /** Which plate (or tower on it) a screen point hits: a ray from the camera, nearest plate wins. */
  function pick(px, py) {
    ndc.set(px / cam.W * 2 - 1, 1 - py / cam.H * 2); ray.setFromCamera(ndc, camera);
    let bi = -1, bd = 0.5;
    M.plates.forEach(([x, y], i) => {
      const hs = G && G.sim.S.towers[i] ? [0.08, 0.4, 0.75] : [0.08];
      for (const h of hs) { const d = ray.ray.distanceToPoint(tV.set(wx(x), h, wz(y))); if (d < bd) { bd = d; bi = i; } }
    });
    return bi;
  }

  // =====================================================================================
  // Drawing the running game (reads the sim, never changes it)
  // =====================================================================================
  let time = 0;
  const leanQ = new THREE.Quaternion();
  function viewUpdate(dt) {
    const S = G && G.sim.S;
    // ---- veggies ----
    const cnt = { broc: 0, carrot: 0, egg: 0, boss: 0 }; let nb = 0, ns = 0, lead = null;
    leanQ.setFromAxisAngle(tV.set(Math.cos(cam.c.yaw), 0, -Math.sin(cam.c.yaw)), -clamp(cam.c.el - 0.6, 0.15, 0.55));
    if (S) for (const e of S.enemies) {
      const V = VEG[e.k], I = vegI[e.k], n = cnt[e.k]; if (n >= I.instanceMatrix.count) continue;
      const walk = Math.atan2(e.dx, e.dy), yawT = walk + clamp(lerpAng(0, cam.c.yaw - walk, 1), -1.3, 1.3) * 0.9; let v = vis.get(e); // walks its way, but turns its face part of the way to the camera
      if (!v) { v = { yaw: yawT, born: 0, ph: e.bob }; vis.set(e, v); }
      if (!G.paused) { v.yaw = lerpAng(v.yaw, yawT, 1 - Math.exp(-10 * dt)); v.born = Math.min(1, v.born + dt * 4); v.ph += dt * 9 * clamp(e.speed * (1 - e.slowA), 0.3, 2.2) * (G.fast ? tune.fast_mult : 1); }
      const sq = e.flash > 0 ? 1.14 : 1, s = V.size * 0.92 * v.born, X = wx(e.x), Z = wz(e.y);
      tQ.setFromEuler(tE.set(0, v.yaw, Math.sin(v.ph) * 0.1, 'YXZ')).premultiply(leanQ); // every veggie leans back from the camera so its face shows
      I.setMatrixAt(n, tM.compose(tP.set(X, 0.07 + Math.abs(Math.sin(v.ph)) * 0.07 * V.size, Z), tQ, tS.set(s * sq, s * (2 - sq), s * sq)));
      if (e.flash > 0) tC.setRGB(3, 3, 3); else if (e.slowA > 0) tC.setRGB(1.25, 1.1, 0.55); else tC.setRGB(1, 1, 1);
      I.setColorAt(n, tC); cnt[e.k] = n + 1;
      if (e.slowA > 0 && ns < 48) { const r = V.size * 0.36; slowI.setMatrixAt(ns++, tM.compose(tP.set(X, 0.085, Z), tQ.identity(), tS.set(r, 1, r))); }
      if (e.hp < e.max && nb < 64) {
        const w = 0.55 * V.size, f = Math.max(0, e.hp / e.max), h = VH[e.k] * s + 0.16;
        barBg.setMatrixAt(nb, tM.compose(tP.set(X, h, Z), camera.quaternion, tS.set(w + 0.05, 0.11, 1))); barBg.setColorAt(nb, tC.setRGB(0.07, 0.05, 0.16));
        tV2.set(1, 0, 0).applyQuaternion(camera.quaternion);
        barFg.setMatrixAt(nb, tM.compose(tP.set(X, h, Z).addScaledVector(tV2, -(1 - f) * w / 2), camera.quaternion, tS.set(Math.max(0.001, w * f), 0.065, 1)));
        barFg.setColorAt(nb, f > 0.5 ? tC.set('#3ad65a') : f > 0.25 ? tC.set('#ffcf2e') : tC.set('#ff4a5c')); nb++;
      }
      if (!lead || e.d > lead.d) lead = e;
    }
    for (const k of KINDS) { const I = vegI[k]; I.count = cnt[k]; I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; }
    slowI.count = ns; slowI.instanceMatrix.needsUpdate = true;
    barBg.count = barFg.count = nb; for (const b of [barBg, barFg]) { b.instanceMatrix.needsUpdate = true; b.instanceColor.needsUpdate = true; }

    // ---- projectiles ----
    const sc = { pep: 0, cheese: 0, chile: 0, mush: 0 };
    if (S) for (const s of S.shots) {
      const I = shotI[s.k], n = sc[s.k]; if (n >= 48) continue;
      const f = clamp(1 - Math.hypot(s.tx - s.x, s.ty - s.y) / s.d0), lob = s.k === 'cheese' || s.k === 'chile';
      const y = lerp(0.66, 0.4, f) + Math.sin(Math.PI * f) * (lob ? tune.shot_arc * Math.min(1, s.d0 / 2) : 0.06);
      const sz = (s.k === 'chile' ? 1 + Math.sin(time * 30) * 0.15 : 1) * (1 + 0.12 * (s.lvl - 1));
      tQ.setFromEuler(tE.set(s.k === 'pep' ? 0.3 : time * 6, time * (s.k === 'pep' ? 22 : 8), 0, 'YXZ'));
      I.setMatrixAt(n, tM.compose(tP.set(wx(s.x), y, wz(s.y)), tQ, tS.set(sz, s.k === 'cheese' ? sz * (1 + Math.sin(time * 25) * 0.2) : sz, sz))); sc[s.k] = n + 1;
      if (!G.paused && parts.length < 380) {
        if (s.k === 'chile') { tC.set(fx() < 0.5 ? '#ff7a1c' : '#ffcf2e'); parts.push({ x: wx(s.x), y, z: wz(s.y), vx: (fx() - 0.5) * 0.6, vy: 0.4, vz: (fx() - 0.5) * 0.6, life: 0.25, max: 0.25, size: 0.07, r: tC.r, g: tC.g, b: tC.b, grav: -2 }); }
        else if (s.k === 'mush' && fx() < 0.6) { tC.set('#fff3dc'); parts.push({ x: wx(s.x), y, z: wz(s.y), vx: (fx() - 0.5) * 0.8, vy: (fx() - 0.5) * 0.8, vz: (fx() - 0.5) * 0.8, life: 0.3, max: 0.3, size: 0.035, r: tC.r, g: tC.g, b: tC.b, grav: 0 }); }
      }
    }
    for (const k of ORDER) { shotI[k].count = sc[k]; shotI[k].instanceMatrix.needsUpdate = true; }

    // ---- towers ----
    if (S) for (const i in towerV) {
      const v = towerV[i], t = S.towers[i]; if (!t) continue;
      v.yaw = lerpAng(v.yaw, Math.PI / 2 - t.ang, 1 - Math.exp(-14 * dt)); v.aim.rotation.y = v.yaw;
      v.pop = Math.max(0, v.pop - dt * 3); v.g.scale.setScalar(1 + v.pop * 0.5);
      const k = t.kick, h = v.head, idle = Math.sin(time * 3 + (+i) * 1.7);
      if (t.k === 'pep') { h.scale.set(1 - k * 0.08, 1 + k * 0.3, 1 - k * 0.08); h.rotation.y = (t.shots || 0) * 0.9; }
      else if (t.k === 'cheese') { h.scale.set(1 + k * 0.18, 1 - k * 0.2 + idle * 0.03, 1 + k * 0.18); }
      else if (t.k === 'chile') { h.position.z = -k * 0.1; h.rotation.x = -k * 0.15 + idle * 0.03; }
      else { h.scale.set(1 + k * 0.2, 1 - k * 0.28 + idle * 0.03, 1 + k * 0.2); }
      for (const c of v.g.children) if (c.userData.star) c.rotation.y = time * 2.5;
    }

    // ---- particles, puddles, rings ----
    let np = 0;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0 || p.y < -0.6) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.grav * dt;
      if (p.flat) { p.vy = Math.max(p.vy, -2.2); p.vx += Math.sin(time * 5 + i) * dt; } else if (p.y < 0.05 && p.vy < 0 && p.grav > 0) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; }
    }
    for (const p of parts) {
      if (np >= 420) break; const s = p.size * Math.min(1, p.life / p.max * 2.2);
      if (p.flat) tQ.setFromEuler(tE.set(time * 4 + np, time * 3 + np * 2, 0)); else tQ.identity();
      partI.setMatrixAt(np, tM.compose(tP.set(p.x, p.y, p.z), tQ, p.flat ? tS.set(s, s * 0.25, s * 1.4) : tS.set(s, s, s))); partI.setColorAt(np++, tC.setRGB(p.r, p.g, p.b));
    }
    partI.count = np; partI.instanceMatrix.needsUpdate = true; partI.instanceColor.needsUpdate = true;
    let nu = 0;
    for (let i = puddles.length - 1; i >= 0; i--) { const p = puddles[i]; p.life -= dt; if (p.life <= 0) { puddles.splice(i, 1); continue; } const r = p.r * Math.min(1, p.life / p.max * 3) * Math.min(1, (p.max - p.life) * 8 + 0.3); puddleI.setMatrixAt(nu++, tM.compose(tP.set(p.x, 0.078, p.z), tQ.identity(), tS.set(r, 1, r))); }
    puddleI.count = nu; puddleI.instanceMatrix.needsUpdate = true;
    for (const s of ringPool) {
      if (s.life <= 0) { s.r.visible = s.d.visible = false; continue; }
      s.life -= dt; const k = 1 - Math.max(0, s.life) / s.max, R = lerp(s.r0, s.r1, k);
      s.r.visible = true; s.r.position.set(s.x, 0.1, s.z); s.r.scale.setScalar(R); s.r.material.opacity = 1 - k;
      s.d.visible = s.fill; if (s.fill) { s.d.position.set(s.x, 0.095, s.z); s.d.scale.setScalar(R); s.d.material.opacity = 0.45 * (1 - k); }
    }

    // ---- pizza ----
    if (S) { slicesG.children.forEach((c, i) => { c.visible = i < Math.round(S.slices / S.maxSlices * sliceN); }); G.bite = Math.max(0, G.bite - dt); slicesG.rotation.y = G.bite > 0 ? Math.sin(G.bite * 40) * 0.12 * (G.bite / 0.4) : 0; }
    else slicesG.children.forEach(c => { c.visible = true; });
    shop.userData.sign.rotation.y = time * 1.2;

    // ---- markers: selection, hover, range, tutorial arrow ----
    const at = (o, i, y) => { const [x, z] = M.plates[i]; o.position.set(wx(x), y, wz(z)); };
    const sel = G && G.sel != null ? G.sel : -1;
    selRing.visible = sel >= 0; if (sel >= 0) { at(selRing, sel, 0.1); selRing.scale.setScalar(1 + Math.sin(time * 8) * 0.06); }
    hovRing.visible = !!G && G.hover >= 0 && G.hover !== sel && !G.sim.S.over; if (hovRing.visible) at(hovRing, G.hover, 0.1);
    let range = 0, next = 0;
    if (sel >= 0 && S) {
      const t = S.towers[sel];
      if (t) { range = G.sim.towerStats(t).range; if (t.lvl < 3) next = G.sim.towerStats({ k: t.k, lvl: t.lvl + 1 }).range; }
      else range = tune[G.preview + '_range'];
      rangeRing.material.color.set(t ? '#ffffff' : TOWERS[G.preview].col); rangeDisc.material.color.set(t ? '#ffffff' : TOWERS[G.preview].col);
    }
    rangeRing.visible = rangeDisc.visible = range > 0; rangeNext.visible = next > range;
    if (range > 0) { at(rangeRing, sel, 0.12); at(rangeDisc, sel, 0.1); rangeRing.scale.setScalar(range); rangeDisc.scale.setScalar(range); rangeDisc.material.opacity = 0.2 + Math.sin(time * 4) * 0.04; }
    if (rangeNext.visible) { at(rangeNext, sel, 0.12); rangeNext.scale.setScalar(next); }
    const tut = !!S && !S.built && !S.over && screen === 'game' && sel < 0;
    arrow.visible = tut; if (tut) { at(arrow, M.tut, 0.9 + Math.abs(Math.sin(time * 4)) * 0.3); arrow.rotation.y = time * 3; }
    if (platesI && S) { const k = 0.5 + 0.5 * Math.sin(time * 5); M.plates.forEach((p, i) => { platesI.setColorAt(i, !S.built && !S.towers[i] ? tC.setRGB(1 + k * 0.5, 1 + k * 0.35, 1 - k * 0.5) : WHITE); }); platesI.instanceColor.needsUpdate = true; }

    // ---- Pumo: cheers, worries, watches the veggie that is closest to the pizza ----
    const s = pumoState, danger = lead ? lead.d / P.END : 0;
    s.moodT -= dt; if (s.moodT <= 0) s.mood = S && !S.over && danger > 0.72 ? 'worried' : 'happy';
    s.cheer = Math.max(0, s.cheer - dt);
    let y = PR * PSC + 0.02 + Math.sin(time * 2.2) * 0.015;
    if (s.hop > 0) { s.hopPh += dt * 9; y += Math.abs(Math.sin(s.hopPh)) * 0.2; s.hop -= dt * 1.6; if (s.hop <= 0) s.hopPh = 0; }
    if (s.mood === 'worried') y += Math.abs(Math.sin(time * 14)) * 0.02;
    pumo.position.set(s.x, y, s.z);
    const sq = 1 + Math.sin(time * 2.2 + 1) * 0.025 + (s.hop > 0 ? Math.cos(s.hopPh * 2) * 0.05 : 0);
    pBody.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    let ty = Math.atan2(camera.position.x - s.x, camera.position.z - s.z);
    if (lead && danger > 0.5 && s.cheer <= 0) ty = lerpAng(ty, Math.atan2(wx(lead.x) - s.x, wz(lead.y) - s.z), 0.55);
    pumo.rotation.y = lerpAng(pumo.rotation.y, ty, 1 - Math.exp(-4 * dt));
    pumo.rotation.x = -0.25; // looks up at the player a little
    if (lead) tV2.set(wx(lead.x), 0.4, wz(lead.y)); else tV2.copy(camera.position);
    s.blink -= dt; const bl = s.blink < 0 ? 0.12 : 1; if (s.blink < -0.12) s.blink = 2 + fx() * 3;
    const m = s.mood;
    for (const e of eyes) {
      const loc = e.e.worldToLocal(tV.copy(tV2)).normalize();
      e.pupil.position.x = lerp(e.pupil.position.x, clamp(loc.x * 0.1, -0.08, 0.08), 0.2);
      e.pupil.position.y = lerp(e.pupil.position.y, clamp(loc.y * 0.1, -0.08, 0.08), 0.2);
      const big = m === 'wow' ? 1.12 : m === 'worried' ? 1.06 : 1;
      e.e.scale.set(big, big * bl, big);
      const br = m === 'worried' ? -e.sx * 0.4 : m === 'wow' ? -e.sx * 0.08 : m === 'sad' ? -e.sx * 0.3 : -e.sx * 0.14;
      e.brow.rotation.z = lerp(e.brow.rotation.z, Math.PI / 2 + br, 0.2);
      e.brow.position.y = lerp(e.brow.position.y, m === 'wow' ? 0.38 : m === 'worried' ? 0.35 : 0.33, 0.2);
    }
    const mx = m === 'wow' ? 0.7 : m === 'worried' ? 0.55 : m === 'sad' ? 0.6 : 1, my = m === 'wow' ? 1.45 : m === 'worried' ? 0.35 : m === 'sad' ? -0.35 : 1 + Math.sin(time * 3) * 0.05;
    mouth.scale.x = lerp(mouth.scale.x, mx, 0.2); mouth.scale.y = lerp(mouth.scale.y, my, 0.2);
    for (const a of arms) {
      let rz;
      if (s.cheer > 0) rz = a.sx * (2.3 + Math.sin(time * 12 + a.sx) * 0.35);
      else if (!S) rz = a.sx > 0 ? 1.55 + Math.sin(time * 5) * 0.35 : 0.35 + Math.sin(time * 2) * 0.06;
      else if (m === 'worried' || m === 'sad') rz = a.sx * (1.9 + Math.sin(time * 16 + a.sx) * 0.12);
      else rz = a.sx * (-0.35 + Math.sin(time * 2 + a.sx) * 0.08);
      a.piv.rotation.z = lerp(a.piv.rotation.z, rz, 1 - Math.exp(-10 * dt));
    }
  }

  // =====================================================================================
  // HUD, build menu and tower panel (DOM)
  // =====================================================================================
  const hudCache = {};
  function setText(sel, v) { if (hudCache[sel] === v) return; hudCache[sel] = v; const el = $(sel); if (el) el.textContent = v; }
  function hud(force) {
    if (!G) return;
    const S = G.sim.S;
    if (force) for (const k in hudCache) delete hudCache[k];
    setText('.hSl span', String(S.slices)); setText('.hCo span', String(S.coins)); setText('.hWa span', S.wave + '/' + S.waves);
    let label, dis = false, pulse = false;
    if (S.over) { label = '…'; dis = true; }
    else if (S.state === 'build') { label = S.wave === 0 ? '\uE675 ¡Empezar!' : '\uE675 Oleada ' + (S.wave + 1); pulse = true; }
    else if (!S.queue.length && S.wave < S.waves) { label = '\uE63C Oleada ' + (S.wave + 1) + ' (+' + tune.early_bonus + ')'; }
    else { label = S.wave >= S.waves ? '¡Última oleada!' : 'Oleada ' + S.wave + '…'; dis = true; }
    if (cam.land) label = label.replace(/^(\uE675|\uE63C) /, '$1\n');
    if (hudCache.next !== label + dis) { hudCache.next = label + dis; E.next.textContent = label; E.next.disabled = dis; }
    E.next.classList.toggle('pulse', pulse && (S.built > 0 || S.wave > 0));
    E.fast.classList.toggle('on', G.fast);
    tip();
  }
  function tip() {
    const el = E.tip, S = G && G.sim.S;
    let txt = '', x = 0, y = 0, up = false;
    if (S && !SAVE.tut && !S.over && !G.paused && screen === 'game' && G.sel == null) {
      if (!S.built) { const p = plateXY(M.tut); txt = '\uE648 ¡Toca un plato!'; x = p.x; y = p.y + 26; }
      else if (S.wave === 0) {
        const r = E.next.getBoundingClientRect(), rr = root.getBoundingClientRect();
        if (cam.land) { txt = '¡Empieza aquí! \uE64F'; x = r.left - rr.left - 92; y = r.top - rr.top + r.height / 2 - 20; }
        else { txt = '¡Ahora empieza! \uE64E'; x = r.left - rr.left + r.width / 2; y = r.top - rr.top - 58; up = true; }
      }
    }
    const key = txt + '|' + Math.round(x) + '|' + Math.round(y);
    if (hudCache.tip === key) return; hudCache.tip = key;
    el.hidden = !txt; if (!txt) return;
    el.textContent = txt; el.classList.toggle('up', up); el.classList.toggle('plain', txt.includes('\uE64F'));
    el.style.left = clamp(x, 90, cam.W - 90) + 'px'; el.style.top = y + 'px';
  }

  const sheet = E.sheet;
  /** The panel goes to the half of the screen away from the selected plate, and never over the wave buttons (see the CSS). */
  function placeSheet() { if (!G || G.sel == null) return; sheet.classList.toggle('top', plateXY(G.sel).y > cam.H * 0.52); }
  function closeSheet() { if (!G) return; G.sel = null; sheet.hidden = true; sheet.innerHTML = ''; tip(); }
  function openBuild(i) {
    G.sel = i; G.preview = 'pep';
    sheet.innerHTML = `<button class="x" data-a="close" aria-label="Cerrar">\uE625</button><h3>Elige un ingrediente</h3><div class="cards">${ORDER.map(k =>
      `<button class="card" data-build="${k}" data-cost="${tune[k + '_cost']}"><img src="${ING}${TOWERS[k].img}.webp" alt="">${TOWERS[k].name}<small>${TOWERS[k].tag}</small><span class="cost"><i class="coin"></i>${tune[k + '_cost']}</span></button>`).join('')}</div>`;
    sheet.hidden = false; placeSheet(); refreshSheet(); tip();
  }
  function openTower(i) {
    G.sel = i; const sim = G.sim, t = sim.S.towers[i], T = TOWERS[t.k], st = sim.towerStats(t), uc = sim.upCost(t);
    let next = null; if (t.lvl < 3) next = sim.towerStats({ k: t.k, lvl: t.lvl + 1 });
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
      <div class="tgt" role="group" aria-label="Apunta a"><span>Apunta a</span><button data-tg="first" class="${t.target === 'first' ? 'on' : ''}">\uE615 La primera</button><button data-tg="strong" class="${t.target === 'strong' ? 'on' : ''}">\uE604 La más fuerte</button></div>
      <div class="acts">${t.lvl < 3 ? `<button class="btn up" data-a="up" data-cost="${uc}">\uE60A Mejorar <i class="coin"></i>${uc}</button>` : `<button class="btn" disabled>¡Nivel máximo!</button>`}
        <button class="btn sell" data-a="sell">Vender +${sim.sellValue(t)}</button></div>`;
    sheet.hidden = false; placeSheet(); refreshSheet(); tip();
  }
  function refreshSheet() {
    if (!G || sheet.hidden) return;
    sheet.querySelectorAll('[data-cost]').forEach(b => { b.disabled = G.sim.S.coins < +b.dataset.cost; });
  }
  function build(i, k) { if (!G.sim.build(i, k)) return false; closeSheet(); hud(); return true; }
  function upgrade(i) { if (G.sim.upgrade(i)) { openTower(i); hud(); } }
  function sell(i) { if (G.sim.sell(i)) { closeSheet(); hud(); } }
  function setTarget(i, m) { if (G.sim.setTarget(i, m)) { sfx.click(); openTower(i); } }
  function callWave() { if (G && !G.paused) G.sim.callWave(); }

  // ---- Screens ----
  function goTitle() {
    closeModal(); G = null; clearTowers(); parts.length = 0; puddles.length = 0; E.floats.innerHTML = ''; sheet.hidden = true;
    buildMap(SAVE.map); show('title'); E.banner.classList.remove('on');
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === SAVE.mode));
    $('.maps').innerHTML = MAPS.map((m, i) => {
      const open = i < SAVE.unlocked, b = bestOf(i)[SAVE.mode];
      return `<button data-map="${i}" class="${i === SAVE.map ? 'on' : ''}" ${open ? '' : 'disabled'} aria-label="Mapa ${i + 1}: ${m.name}${open ? '' : ' (bloqueado)'}"><span class="e">${open ? m.emoji : '\uE663'}</span><b>${i + 1}. ${m.name}</b><small>${!open ? 'Gana el mapa ' + i : b ? (b.wave >= WAVES.length && b.won ? '\uE697 ' : '') + b.score + ' pts' : '10 oleadas'}</small></button>`;
    }).join('');
    const b = bestOf(SAVE.map)[SAVE.mode];
    $('.stats').textContent = b ? `Récord ${SAVE.mode === 'peques' ? 'Peques' : 'Normal'} en ${MAPS[SAVE.map].name}: ${b.score} puntos · oleada ${b.wave}/10${SAVE.wins ? ' · \uE697 ' + SAVE.wins : ''}` : '';
  }
  function startGame(mi = SAVE.map) {
    closeModal(); SAVE.map = mi; persist(); newGame(mi); sheet.hidden = true; show('game'); fitCamera(); hud(true);
    E.banner.classList.remove('on');
    banner(SAVE.mode === 'peques' ? '¡Modo Peques!' : MAPS[mi].name, 'Pon ingredientes en los platos');
  }
  function endGame(won) {
    const S = G.sim.S, g = G;
    closeSheet(); hud(true);
    const score = S.final, bests = bestOf(g.map), prev = bests[S.mode], rec = !prev || score > prev.score;
    submitScore(score);
    if (rec) bests[S.mode] = { score, wave: S.wave, won: won || !!(prev && prev.won) };
    else { if (S.wave > prev.wave) prev.wave = S.wave; if (won) prev.won = true; }
    let unlocked = false;
    if (won) { SAVE.wins++; if (g.map + 2 > SAVE.unlocked && g.map + 1 < MAPS.length) { SAVE.unlocked = g.map + 2; unlocked = true; } }
    persist();
    if (won) { sfx.win(); confetti(); banner('¡Pizza salvada!', ''); cheer(5); }
    else { sfx.lose(); cam.shake = 0.8; banner('¡Oh no!', 'Se comieron la pizza'); mood('sad', 6); }
    later(() => {
      if (G !== g) return;
      const best = bests[S.mode], nextMap = won && g.map + 1 < MAPS.length;
      modal(`<img class="hero" src="${won ? HOME + 'purple_hero.webp' : HOME + 'broccoli.webp'}" alt="">
        <h3>${won ? '¡Pizza salvada!' : '¡Se comieron la pizza!'}</h3>
        <p>${won ? `¡Aguantaste las 10 oleadas con ${S.slices} porciones!` : `Llegaste a la oleada ${S.wave} de 10.`}</p>
        <div class="score">${score}</div><p>puntos</p>
        ${rec ? '<span class="new">¡Nuevo récord!</span>' : `<p>Récord: ${best.score}</p>`}
        ${unlocked ? `<p class="unl">\uE664 Nuevo mapa: <b>${MAPS[g.map + 1].name}</b></p>` : ''}
        <div class="row"><button class="btn ghost" data-m="menu">Menú</button><button class="btn ${nextMap ? 'ghost' : ''}" data-m="again">\uE678 Otra vez</button>${nextMap ? '<button class="btn" data-m="nextmap">Siguiente mapa \uE675</button>' : ''}</div>`);
    }, won ? 2200 : 1500);
  }
  function pause(p) {
    if (!G || G.sim.S.over) return;
    G.paused = p;
    if (p) {
      closeSheet(); const S = G.sim.S;
      modal(`<h3>Pausa</h3><p>${MAPS[G.map].name} · Oleada ${S.wave} de 10 · \uE674 ${S.slices}</p>
        <div class="row"><button class="btn ghost" data-a="mute" aria-label="Sonido">${SAVE.muted ? '\uE69A' : '\uE699'}</button><button class="btn ghost" data-m="again">\uE678 Reiniciar</button></div>
        <div class="row"><button class="btn ghost" data-m="menu">Menú</button><button class="btn" data-m="go">\uE675 Seguir</button></div>`);
    } else closeModal();
    tip();
  }
  function modal(html) { E.box.innerHTML = html; E.modal.classList.add('on'); }
  function closeModal() { E.modal.classList.remove('on'); }
  on(E.modal, 'click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    ac(); sfx.click(); const k = b.dataset.m;
    if (k === 'go') pause(false);
    else if (k === 'again') startGame(G ? G.map : SAVE.map);
    else if (k === 'nextmap') startGame(Math.min(MAPS.length - 1, (G ? G.map : SAVE.map) + 1));
    else if (k === 'menu') goTitle();
  });

  // ---- Input: tap a plate (ray from the camera), drag to turn the board a little ----
  let ptr = null;
  const localXY = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function tap(px, py) {
    if (!G || G.sim.S.over || G.paused || screen !== 'game') return;
    ac();
    const i = pick(px, py);
    if (i < 0 || i === G.sel) { if (G.sel != null) sfx.click(); closeSheet(); return; }
    sfx.click();
    if (G.sim.S.towers[i]) openTower(i); else openBuild(i);
  }
  on(canvas, 'pointerdown', e => {
    if (screen !== 'game' || !G) return;
    const [x, y] = localXY(e); ptr = { id: e.pointerId, x, y, moved: false, yaw: cam.yawOff, tilt: cam.tiltOff };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
  });
  on(canvas, 'pointermove', e => {
    if (!G || screen !== 'game') return;
    const [x, y] = localXY(e);
    if (ptr && ptr.id === e.pointerId) {
      if (!ptr.moved && Math.hypot(x - ptr.x, y - ptr.y) > 12) ptr.moved = true;
      if (ptr.moved) { cam.yawOff = clamp(ptr.yaw - (x - ptr.x) * 0.005, -tune.cam_drag, tune.cam_drag); cam.tiltOff = clamp(ptr.tilt + (y - ptr.y) * 0.003, -0.22, 0.16); cam.dirty = true; hudCache.tip = ''; if (G.sel != null) placeSheet(); }
    } else if (e.pointerType === 'mouse') { G.hover = pick(x, y); canvas.style.cursor = G.hover >= 0 ? 'pointer' : 'grab'; }
  });
  const endPtr = e => {
    if (!ptr || ptr.id !== e.pointerId) return;
    const p = ptr; ptr = null;
    if (!p.moved && e.type === 'pointerup') { const [x, y] = localXY(e); tap(x, y); }
  };
  on(canvas, 'pointerup', endPtr); on(canvas, 'pointercancel', endPtr);
  on(canvas, 'pointerleave', () => { if (G) G.hover = -1; });
  on(sheet, 'pointerover', e => { const c = e.target.closest('[data-build]'); if (c && G) G.preview = c.dataset.build; });
  on(sheet, 'focusin', e => { const c = e.target.closest('[data-build]'); if (c && G) G.preview = c.dataset.build; });
  on(root, 'click', e => {
    const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const md = e.target.closest('[data-mode]'); if (md) { ac(); sfx.click(); SAVE.mode = md.dataset.mode; persist(); goTitle(); return; }
    const mp = e.target.closest('[data-map]'); if (mp) { ac(); if (+mp.dataset.map < SAVE.unlocked) { sfx.click(); SAVE.map = +mp.dataset.map; persist(); goTitle(); } else sfx.no(); return; }
    const bd = e.target.closest('[data-build]'); if (bd) { ac(); if (G && G.sel != null) build(G.sel, bd.dataset.build); return; }
    const tg = e.target.closest('[data-tg]'); if (tg) { ac(); if (G && G.sel != null) setTarget(G.sel, tg.dataset.tg); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    ac(); const k = a.dataset.a;
    if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); return; }
    sfx.click();
    if (k === 'play') startGame();
    else if (k === 'help') show('help');
    else if (k === 'back') goTitle();
    else if (!G) return;
    else if (k === 'next') callWave();
    else if (k === 'fast') { G.fast = !G.fast; hud(); }
    else if (k === 'pause') pause(true);
    else if (k === 'close') closeSheet();
    else if (k === 'up') upgrade(G.sel);
    else if (k === 'sell') sell(G.sel);
  });
  on(window, 'keydown', e => {
    if (screen !== 'game' || !G) { if (e.key === 'Enter' && screen === 'title') { ac(); startGame(); } else if (e.key === 'Escape' && screen === 'help') goTitle(); return; }
    const k = e.key.toLowerCase(), S = G.sim.S;
    if (E.modal.classList.contains('on')) {
      if (k === 'escape' || k === 'p') { if (G.paused) { e.preventDefault(); pause(false); } }
      else if (k === 'enter') { const b = E.box.querySelector('.row:last-child [data-m]:last-child'); if (b) { e.preventDefault(); b.click(); } }
      return;
    }
    if (k === 'escape') { if (G.sel != null) closeSheet(); else pause(true); }
    else if (k === 'p') pause(true);
    else if (k === ' ' || k === 'enter' || k === 'n') { e.preventDefault(); ac(); callWave(); }
    else if (k === 'f' || k === 'x') { G.fast = !G.fast; hud(); }
    else if (G.sel != null && !S.towers[G.sel] && '1234'.includes(k) && k.length === 1) { ac(); build(G.sel, ORDER[+k - 1]); }
    else if (G.sel != null && S.towers[G.sel] && k === 'u') { ac(); upgrade(G.sel); }
    else if (G.sel != null && S.towers[G.sel] && k === 't') { ac(); setTarget(G.sel, S.towers[G.sel].target === 'first' ? 'strong' : 'first'); }
    else if (G.sel != null && S.towers[G.sel] && (k === 'v' || k === 'backspace' || k === 'delete')) { ac(); sell(G.sel); }
  });

  // =====================================================================================
  // Loop: fixed simulation steps, then one drawn frame
  // =====================================================================================
  const STEP = 1 / 60;
  let raf = 0, last = 0;
  /** Runs the rules for dt seconds in fixed steps (the x2 button just feeds it twice the time). */
  function advance(dt) {
    if (!G) return; const g = G;
    g.acc += dt;
    while (g.acc >= STEP && G === g && !g.sim.S.over) { g.sim.step(STEP); g.acc -= STEP; }
    if (g.sim.S.over) g.acc = 0;
  }
  function frame(dt) {
    time += dt;
    if (G && screen === 'game' && !G.paused) advance(dt * (G.fast ? tune.fast_mult : 1));
    cameraUpdate(dt);
    viewUpdate(G && G.paused ? 0 : dt);
    hud();
    renderer.render(scene, camera);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    frame(dt);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  const ro = new ResizeObserver(() => {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setSize(r.width, r.height); cam.dirty = true; cam.snap = true; for (const k in hudCache) delete hudCache[k];
    if (G && G.sel != null) later(placeSheet, 0);
  });
  ro.observe(root);
  on(document, 'visibilitychange', () => {
    if (document.hidden) { persist(); if (G && !G.sim.S.over && !G.paused && screen === 'game' && !(window.__sd3 && window.__sd3.keepAwake)) pause(true); stop(); } else start();
  });

  // Test hook (?debug=1): lets automated play-tests step the game while the tab is hidden.
  if (params.get('debug')) {
    window.__sd3 = {
      get G() { return G; }, get S() { return G && G.sim.S; }, get M() { return M; }, MAPS, CONFIG, SAVE, cam, camera, canvas, renderer, autoplay, createSim,
      plateXY: i => { const p = plateXY(i), r = canvas.getBoundingClientRect(); return { x: Math.round(p.x + r.left), y: Math.round(p.y + r.top) }; },
      pick, startGame, goTitle,
      /** Advances the rules by sec seconds (ignores pause), then draws one frame. */
      step(sec = 1, draws = 4) { if (G) { G.paused = false; closeModal(); for (let i = 0; i < draws; i++) { advance(sec / draws); cameraUpdate(0.05); viewUpdate(0.05); time += 0.05; } hud(); } else { cameraUpdate(0.05); viewUpdate(0.05); } renderer.render(scene, camera); return G && { wave: G.sim.S.wave, coins: G.sim.S.coins, slices: G.sim.S.slices, enemies: G.sim.S.enemies.length, over: G.sim.S.over }; },
      draw(n = 1, dt = 0.05) { for (let i = 0; i < n; i++) { time += dt; cameraUpdate(dt); viewUpdate(dt); } hud(); renderer.render(scene, camera); return renderer.info.render; },
      shot(q = 0.9) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
      running: () => !!raf,
      keepAwake: false, // true: a hidden tab does not open the pause box (screenshots hide the tab for a moment)
    };
  }

  setMuted(SAVE.muted);
  { const r = root.getBoundingClientRect(); renderer.setSize(Math.max(1, r.width), Math.max(1, r.height)); }
  buildSlices(tune.slices);
  goTitle(); cam.snap = true;
  if (params.get('scene') === 'game') startGame(clamp(+(params.get('map') || 1) - 1, 0, SAVE.unlocked - 1));
  start();

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    clearTowers(); buildSlices(0);
    scene.traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
    if (scene.background && scene.background.dispose) scene.background.dispose();
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__sd3) delete window.__sd3;
    G = null; ptr = null;
    root.classList.remove('side'); delete root.dataset.scr; root.innerHTML = '';
  };
}
