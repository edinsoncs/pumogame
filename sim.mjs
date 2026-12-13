// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Slice Defender 3D: the tower defence as a Three.js diorama. Veggies march along a dough path to
// the PUMO pizzería; ingredient towers on plates stop them. 3 maps × 10 waves, bosses on 5 and 10.
// The rules live in createSim() (no DOM, no Three.js: it can run headless); mount() draws them.
import { CONFIG } from './config.mjs';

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
  { id: 'jardin', name: 'El jardín', emoji: '🌿', cols: 7, rows: 11,
    wp: [[1, -0.7], [1, 2], [5, 2], [5, 5], [1, 5], [1, 8], [3, 8], [3, 10]],
    plates: [[2, 1], [4, 1], [0, 2], [6, 2], [2, 3], [4, 3], [3, 4], [6, 4], [0, 5], [5, 6], [3, 6], [2, 7], [0, 7], [4, 8], [2, 9], [4, 9]],
    tut: 4, pumo: [1.55, 9.95], shop: [5.7, 10], tiles: ['#79c865', '#6fbf5a'], rim: '#fff8ec', decor: ['#2f9a48', '#e3173e'] },
  { id: 'plaza', name: 'La plaza', emoji: '⛲', cols: 7, rows: 11,
    wp: [[5, -0.7], [5, 1], [1, 1], [1, 4], [3, 4], [3, 6], [5, 6], [5, 9], [2, 9], [2, 10]],
    plates: [[3, 0], [6, 1], [2, 2], [4, 2], [0, 3], [2, 3], [4, 4], [2, 5], [4, 5], [6, 6], [4, 7], [6, 8], [3, 8], [1, 8], [4, 10]],
    tut: 3, pumo: [3.1, 10.05], shop: [0.3, 10], tiles: ['#c3b4ea', '#b5a4e2'], rim: '#fff8ec', decor: ['#3aa856', '#ffcf2e'] },
  { id: 'cocina', name: 'La cocina', emoji: '🍳', cols: 7, rows: 11,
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
