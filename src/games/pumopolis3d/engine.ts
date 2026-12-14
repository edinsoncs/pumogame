// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// PumoPolis 3D: the pizza-city board game as a Three.js diorama. Same rules and tuning as the 2D
// game (src/games/pumopolis), plus 24 cards, trades, auctions, "apuro" sales, daily events, a quick
// mode, end stats and a 3D podium. The rules live in createLogic(): a pure state machine driven by
// the seeded rng that knows nothing about the DOM or WebGL, so it can auto-play headless. mount()
// only plays back the events that the logic emits. Every model is built in code.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG } from './config';

// =========================================================================================
// The city (data shared by the rules and the renderer)
// =========================================================================================
const CHARS = {
  pumo: { name: 'Pumo', img: 'purple_hero', col: '#8a4dff' },
  broccoli: { name: 'Brócoli', img: 'broccoli', col: '#36b24f' },
  carrot: { name: 'Zanahoria', img: 'carrot', col: '#ff8a1c' },
  eggplant: { name: 'Berenjena', img: 'eggplant', col: '#b04ad8' },
  cauliflower: { name: 'Coliflor', img: 'cauliflower', col: '#5fb8e8' },
};
const charImg = c => `/games/pumopolis/chars/${CHARS[c].img}.webp`;
const ART = '/games/pumopolis/art/';
const BARRIOS = [
  { id: 'queso', dish: 'Cuatro Quesos', name: 'Barrio Queso', short: 'Queso', col: '#f2b705', day: 'Día de la Cuatro Quesos', shops: ['Calle Mozzarella', 'Plaza Gouda', 'Pasaje Cheddar'] },
  { id: 'tomate', dish: 'Margarita', name: 'Barrio Tomate', short: 'Tomate', col: '#ff4b3e', day: 'Día de la Salsa', shops: ['Avenida Salsa', 'Calle Tomatito', 'Rincón Pomodoro'] },
  { id: 'champinon', dish: 'Pizza del Bosque', name: 'Barrio Champiñón', short: 'Champiñón', col: '#a8744a', day: 'Día del Hongo', shops: ['Bosque Hongo', 'Calle Seta', 'Plaza Portobello'] },
  { id: 'albahaca', dish: 'Pizza al Pesto', name: 'Barrio Albahaca', short: 'Albahaca', col: '#2fa84a', day: 'Día del Pesto', shops: ['Jardín Pesto', 'Huerta Verde', 'Calle Orégano'] },
  { id: 'pina', dish: 'Hawaiana', name: 'Barrio Piña', short: 'Piña', col: '#ff8f1a', day: 'Día de la Hawaiana', shops: ['Playa Piña', 'Isla Tropical', 'Muelle Coco'] },
  { id: 'pepperoni', dish: 'Doble Pepperoni', name: 'Barrio Pepperoni', short: 'Pepperoni', col: '#d92a7a', day: 'Día del Picante', shops: ['Torre Pepperoni', 'Mirador Picante', 'Cima Salami'] },
];
const ingImg = g => `/games/pumopolis/ing/${BARRIOS[g].id}.webp`;
const SPECIAL = {
  start: { name: 'Horno de salida', lb: 'SALIDA', col: '#e3173e' },
  park: { name: 'Plaza del Parque', lb: 'PARQUE', col: '#2fa84a' },
  party: { name: 'Fiesta de pizza', lb: 'FIESTA', col: '#ff8f1a' },
  jam: { name: 'Atasco de delivery', lb: 'ATASCO', col: '#5f6a8a' },
  chef: { name: 'Sorpresa del chef', lb: 'SORPRESA', col: '#8a4dff' },
};
// 24 spaces round a 7×7 ring, clockwise from the top-left corner. Letters: barrio + its shop number.
const RING = ['start', 'q0', 'q1', 'q2', 't0', 't1', 'park', 't2', 'chef', 'c0', 'c1', 'c2', 'party', 'a0', 'a1', 'a2', 'p0', 'p1', 'jam', 'p2', 'chef', 'r0', 'r1', 'r2'];
const GL = { q: 0, t: 1, c: 2, a: 3, p: 4, r: 5 };
const SPACES = RING.map(k => SPECIAL[k] ? { kind: k, ...SPECIAL[k] } : { kind: 'shop', g: GL[k[0]], k: +k[1], name: BARRIOS[GL[k[0]]].shops[+k[1]] });
const N = SPACES.length;
const SHOPS = SPACES.map((s, i) => i).filter(i => SPACES[i].kind === 'shop');
const LOTS_OF = BARRIOS.map((_, g) => SHOPS.filter(i => SPACES[i].g === g));
const PARTY_AT = RING.indexOf('party'), PARK_AT = RING.indexOf('park');
/** Grid cell (row, col) of ring space i. */
function rc(i) { if (i <= 6) return [0, i]; if (i <= 12) return [i - 6, 6]; if (i <= 18) return [6, 18 - i]; return [24 - i, 0]; }

/** mulberry32 with a readable/settable state, so a saved game continues the same sequence. */
function makeRng(s) { let a = s >>> 0 || 1; const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.get = () => a; f.set = v => { a = v >>> 0 || 1; }; return f; }

// ---- Sorpresa del chef: 24 cards. Texts here; what each one does is in createLogic (CARD_RUN). ----
// The first 12 keep the order of the 2D game, so an old saved deck still means the same cards.
const CARDS = [
  { hat: '\uE697', t: '¡Concurso de pizza!', d: a => `Ganaste el primer premio: cobras ${a(50)}.` },
  { hat: '\uE63E', t: 'Se quemó la masa', d: a => `Pagas ${a(30)} al horno.` },
  { hat: '\uE674', t: '¡Al horno!', d: () => 'Vuelas al Horno de salida y cobras el bono.' },
  { hat: '\uE66B', t: 'Delivery en moto', d: () => 'Avanzas 3 casillas.' },
  { hat: '\uE61F', t: 'Olvidaste el queso', d: () => 'Vuelves 2 casillas atrás.' },
  { hat: '\uE616', t: '¡Es tu cumpleaños!', d: a => `Cada jugador te regala ${a(15)}.` },
  { hat: '\uE66F', t: 'Reparto a domicilio', d: a => `Cobras ${a(10)} por cada pizzería tuya.` },
  { hat: '\uE689', t: 'Limpieza de hornos', d: a => `Pagas ${a(10)} por cada casita extra (o símbolo PUMO) que tengas.` },
  { hat: '\uE655', t: 'Propina generosa', d: a => `Un cliente feliz te deja ${a(25)}.` },
  { hat: '\uE647', t: 'Calle cortada', d: () => 'Pierdes tu próximo turno.' },
  { hat: '\uE659', t: '¡Casita gratis!', d: () => 'Una de tus pizzerías sube un nivel.' },
  { hat: '\uE649', t: 'Pizza para todos', d: a => `Le regalas ${a(10)} a cada jugador.` },
  { hat: '\uE69D', t: 'Día de lluvia', d: a => `Todos piden pizza a domicilio: cobras ${a(40)}.` },
  { hat: '\uE618', t: 'Foto viral', d: a => `Tu pizza sale en todas las pantallas: cobras ${a(35)}.` },
  { hat: '\uE67C', t: '¡Un ratón en la cocina!', d: a => `Pagas ${a(20)} para que se mude.` },
  { hat: '\uE60C', t: 'Viaje en globo', d: () => 'Vuelas hasta la Fiesta de pizza.' },
  { hat: '\uE60D', t: 'Día de picnic', d: () => 'Vas a la Plaza del Parque a descansar.' },
  { hat: '\uE620', t: 'Chef invitado', d: () => '¡Turno extra! Vuelves a tirar el dado.' },
  { hat: '\uE67B', t: 'Pedido exprés', d: a => `Corres hasta la próxima pizzería libre. Si no queda ninguna, cobras ${a(20)}.` },
  { hat: '\uE677', t: 'Recibo de la harina', d: a => `Pagas ${a(5)} por cada pizzería tuya.` },
  { hat: '\uE653', t: 'Vecino amable', d: a => `El jugador con más monedas te regala ${a(20)}.` },
  { hat: '\uE6A2', t: 'Se rompió un horno', d: () => 'Una de tus pizzerías pierde una casita.' },
  { hat: '\uE644', t: '¿Piña sí o piña no?', d: a => `El debate anima al que menos monedas tiene: cobra ${a(30)}.` },
  { hat: '\uE684', t: 'Rasca y gana', d: a => `Tiras el dado: cobras ${a(10)} por cada punto.` },
];

// ---- Daily events: one per round, drawn with the seeded rng ----
const DAYS = [
  { id: 'horno', em: '\uE63E', t: 'Hora feliz del Horno', d: () => 'Pasar por el Horno paga el doble.' },
  { id: 'obras', em: '\uE69B', t: 'Rebajas de ladrillos', d: () => 'Hoy las casitas cuestan menos.' },
  { id: 'propinas', em: '\uE619', t: 'Lluvia de propinas', d: tune => `Cada jugador cobra ${tune.event_tip} por cada pizzería suya.` },
  { id: 'despejado', em: '\uE66B', t: 'Calles despejadas', d: () => 'Hoy el Atasco no te hace perder el turno.' },
  { id: 'feria', em: '\uE670', t: 'Feria de la pizza', d: () => 'La Fiesta de pizza regala el doble.' },
  { id: 'mercado', em: '\uE690', t: 'Mercado abierto', d: () => 'Las pizzerías libres están rebajadas.' },
  { id: 'viento', em: '\uE6A1', t: 'Viento a favor', d: () => 'Todos avanzan 1 casilla extra al tirar.' },
];
/** Title, emoji and one-line rule of a day ({ id, g }), for the HUD. */
function dayText(day, tune) {
  if (!day || day.id === 'inaug') return { em: '\uE60C', t: 'Gran inauguración', d: 'Hoy todo funciona normal. ¡A comprar pizzerías!' };
  if (day.id === 'barrio') { const b = BARRIOS[day.g]; return { em: '\uE68C', t: b.day, d: `El ${b.name} cobra ×${tune.event_rent_mult}.`, g: day.g }; }
  const d = DAYS.find(x => x.id === day.id) || DAYS[0];
  return { em: d.em, t: d.t, d: d.d(tune) };
}

// =========================================================================================
// The rules: a pure state machine. No DOM, no time, no Math.random.
//   G        plain JSON (this is what gets saved)
//   G.q      queue of pending steps, e.g. ['move', 0, 4], ['land', 0], ['end']
//   G.ask    the decision the game is waiting for (roll, buy, build, bid, apuro, tradeReply) or null
//   input(a) answers G.ask and runs until the next decision; returns the events that happened,
//            which the renderer plays back one by one (or a headless test simply ignores).
// =========================================================================================
/**
 * Creates the PumoPolis rules engine. tune.x must return the live tuning value x; seed feeds the rng.
 * Returns { newGame, load, run, input, cpu, suggest, ... } plus the money formulas.
 */
export function createLogic(tune, seed) {
  const rng = makeRng(seed);
  const ri = n => Math.floor(rng() * n);
  let G = null, ev = [];
  const emit = e => { ev.push(e); };
  const r5 = v => Math.round(v / 5) * 5;
  const P = i => G.players[i];
  const others = p => G.players.filter(q => q !== p);
  const dayIs = id => !!G.day && G.day.id === id;

  // ---- Money rules (all from config; the first four are the 2D formulas) ----
  const price = i => tune.price_first + SPACES[i].g * tune.price_step + SPACES[i].k * 5;
  const casitaCost = i => r5(price(i) * tune.topping_cost_pct);
  const ownsBarrio = (pi, g) => LOTS_OF[g].every(i => G.owner[i] === pi);
  /** Rent of lot i if it had `tops` upgrades and (full) its owner held the whole barrio. */
  const rentWith = (i, tops, full, day = false) => Math.max(5, r5(price(i) * tune.rent_pct * (1 + tops * tune.topping_rent_add) * (full ? tune.barrio_rent_mult : 1) * (day ? tune.event_rent_mult : 1)));
  const isDayBarrio = g => dayIs('barrio') && G.day.g === g;
  const rent = i => G.owner[i] < 0 ? 0 : rentWith(i, G.tops[i], ownsBarrio(G.owner[i], SPACES[i].g), isDayBarrio(SPACES[i].g));
  const buyPrice = i => dayIs('mercado') ? Math.max(5, r5(price(i) * tune.event_market_discount)) : price(i);
  const buildCost = i => dayIs('obras') ? Math.max(5, r5(casitaCost(i) * tune.event_build_discount)) : casitaCost(i);
  const sellCasita = i => Math.max(5, r5(casitaCost(i) * tune.apuro_pct));
  const sellLot = i => Math.max(5, r5(price(i) * tune.apuro_pct));
  const lotsOf = pi => SHOPS.filter(i => G.owner[i] === pi);
  const shopsOf = pi => lotsOf(pi).length;
  const lotVal = i => price(i) + G.tops[i] * casitaCost(i);
  const worth = pi => P(pi).coins + lotsOf(pi).reduce((w, i) => w + lotVal(i), 0);
  const liquid = pi => lotsOf(pi).reduce((w, i) => w + sellLot(i) + G.tops[i] * sellCasita(i), 0);
  const cardAmt = n => Math.max(5, r5(n * tune.card_scale));
  const startBonus = () => tune.start_bonus * (dayIs('horno') ? tune.event_bonus_mult : 1);
  const reserve = () => tune.cpu_reserve + (G.kids ? tune.kids_cpu_reserve_add : 0);
  /** Own pizzerías the player may still upgrade before rolling this turn (empty once the turn's allowance is used). */
  const buildable = pi => (G.built || 0) >= tune.builds_per_turn ? [] : lotsOf(pi).filter(i => G.tops[i] < tune.max_toppings && P(pi).coins >= buildCost(i));
  /** What a player in "apuro" can sell: one casita off a lot, or the bare pizzería itself. */
  const sellables = pi => lotsOf(pi).map(i => G.tops[i] > 0 ? { i, lot: false, gain: sellCasita(i) } : { i, lot: true, gain: sellLot(i) });
  /** Final order: total worth, then coins, pizzerías, rents collected, seat. Always one winner. */
  function ranking() {
    return G.players.map(p => ({ i: p.i, w: worth(p.i), coins: p.coins, lots: shopsOf(p.i), rent: p.st.rent }))
      .sort((a, b) => b.w - a.w || b.coins - a.coins || b.lots - a.lots || b.rent - a.rent || a.i - b.i);
  }

  // ---- Small moves ----
  function gain(p, amt, why) { if (amt <= 0) return; p.coins += amt; emit({ t: 'gain', p: p.i, amt, why }); }
  function moveTo(p, at) { G.q.unshift(['move', p.i, (at - p.pos + N) % N || N], ['land', p.i]); }
  function buildOn(p, i, cost, free) {
    p.coins -= cost; G.tops[i]++; p.st.built++;
    emit({ t: 'build', p: p.i, i, cost, tops: G.tops[i], emblem: G.tops[i] >= tune.max_toppings, free: !!free, rent: rent(i) });
  }
  function take(p, i, cost, how) {
    p.coins -= cost; G.owner[i] = p.i; G.tops[i] = 0;
    emit({ t: how, p: p.i, i, cost, bid: cost, full: ownsBarrio(p.i, SPACES[i].g) });
  }

  // ---- Cards ----
  const CARD_RUN = [
    p => gain(p, cardAmt(50), 'card'),
    p => G.q.unshift(['pay', p.i, -1, cardAmt(30), 'card']),
    p => moveTo(p, 0),
    p => G.q.unshift(['move', p.i, 3], ['land', p.i]),
    p => G.q.unshift(['move', p.i, -2], ['land', p.i]),
    p => G.q.unshift(...others(p).map(q => ['pay', q.i, p.i, cardAmt(15), 'gift'])),
    p => { const n = shopsOf(p.i); if (n) gain(p, cardAmt(10) * n, 'card'); else emit({ t: 'note', a: 'Todavía no tienes pizzerías', b: 'Esta vez no cobras nada.' }); },
    p => { const n = lotsOf(p.i).reduce((s, i) => s + G.tops[i], 0); if (n) G.q.unshift(['pay', p.i, -1, cardAmt(10) * n, 'card']); else emit({ t: 'note', a: '¡Sin casitas extra, sin limpieza!', b: 'No pagas nada.' }); },
    p => gain(p, cardAmt(25), 'card'),
    p => { p.skip = Math.max(p.skip, 1); emit({ t: 'jam', p: p.i, turns: 1, card: true }); },
    p => {
      const mine = lotsOf(p.i).filter(i => G.tops[i] < tune.max_toppings);
      if (!mine.length) { emit({ t: 'note', a: 'No tienes dónde ponerla', b: 'Compra pizzerías para usar esta carta.' }); return; }
      buildOn(p, mine[ri(mine.length)], 0, true);
    },
    p => G.q.unshift(...others(p).map(q => ['pay', p.i, q.i, cardAmt(10), 'gift'])),
    p => gain(p, cardAmt(40), 'card'),
    p => gain(p, cardAmt(35), 'card'),
    p => G.q.unshift(['pay', p.i, -1, cardAmt(20), 'card']),
    p => moveTo(p, PARTY_AT),
    p => moveTo(p, PARK_AT),
    () => { G.again = true; },
    p => {
      let at = -1; for (let k = 1; k < N; k++) { const j = (p.pos + k) % N; if (SPACES[j].kind === 'shop' && G.owner[j] < 0) { at = j; break; } }
      if (at < 0) gain(p, cardAmt(20), 'card'); else moveTo(p, at);
    },
    p => { const n = shopsOf(p.i); if (n) G.q.unshift(['pay', p.i, -1, cardAmt(5) * n, 'card']); else emit({ t: 'note', a: '¡Sin pizzerías, sin recibo!', b: 'No pagas nada.' }); },
    p => {
      const q = others(p).reduce((a, b) => (b.coins > a.coins ? b : a));
      if (q.coins <= p.coins) emit({ t: 'note', a: 'Tú eres quien más tiene', b: 'Nadie te regala nada.' }); else G.q.unshift(['pay', q.i, p.i, cardAmt(20), 'gift']);
    },
    p => {
      const mine = lotsOf(p.i).filter(i => G.tops[i] > 0);
      if (!mine.length) { emit({ t: 'note', a: '¡Qué suerte!', b: 'No tienes casitas extra que perder.' }); return; }
      const i = mine[ri(mine.length)]; G.tops[i]--; emit({ t: 'unbuild', p: p.i, i, tops: G.tops[i] });
    },
    () => { const q = G.players.reduce((a, b) => (b.coins < a.coins ? b : a)); emit({ t: 'note', a: `¡${q.name} es quien menos tiene!`, b: 'El debate le anima el día.' }); gain(q, cardAmt(30), 'card'); },
    p => { const n = 1 + ri(tune.dice_sides); emit({ t: 'dice', p: p.i, n, steps: 0, lottery: true }); gain(p, cardAmt(10) * n, 'card'); },
  ];

  // ---- Trades ----
  /** Is offer { from, to, give[], get[], coins } possible right now? coins > 0: `from` pays; < 0: `from` asks. */
  function validTrade(o) {
    if (!o || o.from === o.to || !P(o.from) || !P(o.to) || !Array.isArray(o.give) || !Array.isArray(o.get)) return false;
    if (!Number.isFinite(o.coins) || o.give.length + o.get.length === 0) return false;
    if (new Set([...o.give, ...o.get]).size !== o.give.length + o.get.length) return false;
    if (!o.give.every(i => G.owner[i] === o.from) || !o.get.every(i => G.owner[i] === o.to)) return false;
    return o.coins >= 0 ? P(o.from).coins >= o.coins : P(o.to).coins >= -o.coins;
  }
  /** How the receiver of an offer values it. ok: a CPU would accept. extra: coins that would tip it. */
  function judgeTrade(o) {
    const after = G.owner.slice(); o.give.forEach(i => { after[i] = o.to; }); o.get.forEach(i => { after[i] = o.from; });
    const cnt = (arr, pi, g) => LOTS_OF[g].filter(i => arr[i] === pi).length;
    let got = 0, lost = 0;
    for (const i of o.give) { const g = SPACES[i].g, n = cnt(after, o.to, g); got += lotVal(i) * (n === 3 ? 1.8 : n === 2 ? 1.2 : 1); }
    for (const i of o.get) { const g = SPACES[i].g, n = cnt(G.owner, o.to, g); lost += lotVal(i) * (n === 3 ? 2 : n === 2 ? 1.3 : 1) * (cnt(after, o.from, g) === 3 ? 1.5 : 1); }
    const net = o.coins + got - lost * tune.trade_margin;
    const canPay = o.coins >= 0 || P(o.to).coins + o.coins >= reserve() * 0.5;
    return { ok: net >= 0 && canPay, extra: net < 0 ? Math.ceil(-net / 5) * 5 : 0, canPay };
  }
  function applyTrade(o) {
    o.give.forEach(i => { G.owner[i] = o.to; }); o.get.forEach(i => { G.owner[i] = o.from; });
    P(o.from).coins -= o.coins; P(o.to).coins += o.coins;
    const full = [...o.give, ...o.get].map(i => SPACES[i].g).filter((g, k, a) => a.indexOf(g) === k).filter(g => G.owner[LOTS_OF[g][0]] >= 0 && ownsBarrio(G.owner[LOTS_OF[g][0]], g));
    emit({ t: 'trade', from: o.from, to: o.to, give: o.give.slice(), get: o.get.slice(), coins: o.coins, full });
  }

  // ---- Queue steps ----
  const OPS = {
    turn() {
      const p = P(G.turn);
      if (G.turn === 0 && G.dayRound !== G.round) {
        G.dayRound = G.round;
        if (G.round === 1) G.day = { id: 'inaug' };
        else {
          const prev = G.day ? (G.day.id === 'barrio' ? 'b' + G.day.g : G.day.id) : '';
          let k = ri(BARRIOS.length + DAYS.length);
          const key = x => (x < BARRIOS.length ? 'b' + x : DAYS[x - BARRIOS.length].id);
          if (key(k) === prev) k = (k + 1) % (BARRIOS.length + DAYS.length);
          G.day = k < BARRIOS.length ? { id: 'barrio', g: k } : { id: DAYS[k - BARRIOS.length].id };
        }
        emit({ t: 'day', day: G.day, round: G.round });
        if (G.day.id === 'propinas') for (const q of G.players) gain(q, tune.event_tip * shopsOf(q.i), 'tip');
      }
      G.trades = 0; G.again = false; G.built = 0;
      emit({ t: 'turn', p: p.i, round: G.round });
      if (p.skip > 0) { p.skip--; emit({ t: 'skip', p: p.i }); G.q.unshift(['end']); return; }
      G.q.unshift(['cpuTrade', p.i], ['askRoll', p.i]);
    },
    askRoll(pi) { G.ask = { k: 'roll', p: pi }; },
    /** A CPU that owns two pizzerías of a barrio offers coins for the third. */
    cpuTrade(pi) {
      const p = P(pi);
      if (p.human || G.kids || tune.trades_per_turn < 1 || G.round - (p.lt ?? -99) < tune.cpu_trade_gap) return;
      for (let g = BARRIOS.length - 1; g >= 0; g--) {
        const miss = LOTS_OF[g].filter(i => G.owner[i] !== pi);
        if (miss.length !== 1 || G.owner[miss[0]] < 0) continue;
        const o = { from: pi, to: G.owner[miss[0]], give: [], get: [miss[0]], coins: r5(lotVal(miss[0]) * tune.cpu_trade_offer) };
        if (p.coins - o.coins < reserve() || !validTrade(o)) continue;
        if (P(o.to).human) { p.lt = G.round; G.ask = { k: 'tradeReply', p: o.to, offer: o, back: -1 }; return; }
        if (judgeTrade(o).ok) { p.lt = G.round; applyTrade(o); return; }
      }
    },
    move(pi, n) {
      const p = P(pi), dir = Math.sign(n), path = [], bonus = [];
      for (let k = 0; k < Math.abs(n); k++) {
        p.pos = (p.pos + dir + N) % N; path.push(p.pos);
        if (dir > 0 && p.pos === 0 && startBonus() > 0) { p.coins += startBonus(); p.st.laps++; bonus.push(k); }
      }
      if (path.length) emit({ t: 'move', p: pi, path, bonus, amt: startBonus() });
    },
    land(pi) {
      const p = P(pi), i = p.pos, sp = SPACES[i];
      if (sp.kind === 'start' || sp.kind === 'park') { emit({ t: 'info', p: pi, kind: sp.kind }); return; }
      if (sp.kind === 'jam') {
        const turns = dayIs('despejado') ? 0 : tune.jam_turns;
        p.skip = Math.max(p.skip, turns); emit({ t: 'jam', p: pi, turns, clear: dayIs('despejado') }); return;
      }
      if (sp.kind === 'party') {
        const gift = tune.party_gift * (dayIs('feria') ? tune.event_bonus_mult : 1);
        emit({ t: 'party', p: pi, gift });
        if (gift > 0) G.q.unshift(...others(p).map(q => ['pay', q.i, pi, gift, 'gift']));
        return;
      }
      if (sp.kind === 'chef') { G.q.unshift(['draw', pi]); return; }
      const o = G.owner[i];
      if (o < 0) {
        const cost = buyPrice(i);
        if (p.coins < cost) { emit({ t: 'cant', p: pi, i, cost }); OPS.startAuction(pi, i); return; }
        G.ask = { k: 'buy', p: pi, i, cost }; return;
      }
      if (o === pi) {
        if (G.tops[i] >= tune.max_toppings) { emit({ t: 'mine', p: pi, i, max: true }); return; }
        const cost = buildCost(i);
        if (p.coins < cost) { emit({ t: 'mine', p: pi, i, cost, poor: true }); return; }
        G.ask = { k: 'build', p: pi, i, cost }; return;
      }
      const amt = rent(i);
      emit({ t: 'rent', p: pi, o, i, amt, day: isDayBarrio(sp.g), full: ownsBarrio(o, sp.g) });
      G.q.unshift(['pay', pi, o, amt, 'rent', i]);
    },
    draw(pi) {
      if (!G.deck.length) { G.deck = CARDS.map((_, k) => k); for (let k = G.deck.length - 1; k > 0; k--) { const j = ri(k + 1); [G.deck[k], G.deck[j]] = [G.deck[j], G.deck[k]]; } }
      const c = G.deck.pop(); P(pi).st.cards++;
      emit({ t: 'card', p: pi, c });
      CARD_RUN[c](P(pi));
    },
    /** p pays amt to q (the city when q < 0). Short of coins: "apuro" sale; nothing left to sell: the game ends. */
    pay(pi, qi, amt, why, i) {
      const p = P(pi), q = qi >= 0 ? P(qi) : null;
      if (amt <= 0) return;
      if (p.coins < amt) {
        if (p.coins + liquid(pi) >= amt) { G.q.unshift(['pay', pi, qi, amt, why, i]); G.ask = { k: 'apuro', p: pi, need: amt, to: qi }; return; }
        const lots = lotsOf(pi), got = liquid(pi);
        if (lots.length) { lots.forEach(j => { G.owner[j] = -1; G.tops[j] = 0; }); p.coins += got; emit({ t: 'liquidate', p: pi, lots, gain: got }); }
      }
      const paid = Math.min(amt, p.coins);
      p.coins -= paid; p.st.paid += paid;
      if (q) { q.coins += paid; if (why === 'rent') { q.st.rent += paid; q.st.br[SPACES[i].g] += paid; } }
      emit({ t: 'pay', p: pi, q: qi, amt: paid, why });
      if (paid < amt) { G.over = true; G.why = `¡${p.name} se quedó sin monedas!`; G.q = []; }
    },
    startAuction(pi, i) {
      const order = G.players.map((_, k) => (pi + 1 + k) % G.players.length);
      G.auc = { i, bid: 0, high: -1, act: order, last: pi };
      emit({ t: 'aucStart', i, by: pi, start: Math.max(5, r5(price(i) * tune.auction_start_pct)) });
      G.q.unshift(['auc']);
    },
    auc() {
      const a = G.auc, n = G.players.length;
      const next = a.high < 0 ? Math.max(5, r5(price(a.i) * tune.auction_start_pct)) : a.bid + tune.auction_step;
      for (const x of a.act.slice()) if (x !== a.high && P(x).coins < next) { a.act.splice(a.act.indexOf(x), 1); emit({ t: 'aucOut', p: x, broke: true }); }
      const rest = a.act.filter(x => x !== a.high);
      if (!rest.length) {
        if (a.high >= 0) take(P(a.high), a.i, a.bid, 'aucWin'); else emit({ t: 'aucNone', i: a.i });
        G.auc = null; return;
      }
      const pick = rest.reduce((b, x) => ((x - a.last - 1 + n) % n < (b - a.last - 1 + n) % n ? x : b));
      G.ask = { k: 'bid', p: pick, i: a.i, next, bid: a.bid, high: a.high };
    },
    end() {
      if (G.again) { G.again = false; emit({ t: 'again', p: G.turn }); G.q.unshift(['askRoll', G.turn], ['end']); return; }
      G.turn = (G.turn + 1) % G.players.length;
      if (G.turn === 0) { G.round++; if (G.round > G.rounds) { G.over = true; G.why = '¡Se acabaron las rondas!'; return; } }
      G.q.push(['turn']);
    },
  };

  /** Runs queued steps until the game needs a decision or ends. Returns the events since the last call. */
  function run() {
    ev = [];
    let guard = 0;
    while (G && !G.ask && !G.over) {
      if (!G.q.length) G.q.push(['turn']);
      const op = G.q.shift();
      if (OPS[op[0]]) OPS[op[0]](...op.slice(1));
      if (++guard > 5000) { G.over = true; G.why = '¡Se acabaron las rondas!'; break; }
    }
    if (G && G.over && !G.done) { G.done = true; G.ask = null; G.q = []; emit({ t: 'over', why: G.why }); }
    if (G) G.rs = rng.get();
    return ev;
  }

  /** Answers the pending decision (G.ask). Unknown or impossible answers are ignored. Returns the events. */
  function input(a) {
    const k = G && G.ask, p = k && P(k.p);
    if (!k || !a || G.over) return [];
    ev = [];
    const pre = [];
    const done = () => { const mine = ev; const more = run(); return pre.concat(mine, more); };
    if (k.k === 'roll') {
      if (a.a === 'roll') {
        G.ask = null;
        const n = 1 + ri(tune.dice_sides), steps = n + (dayIs('viento') ? 1 : 0);
        emit({ t: 'dice', p: k.p, n, steps, wind: steps > n });
        G.q.unshift(['move', k.p, steps], ['land', k.p], ['end']);
        return done();
      }
      if (a.a === 'build') {
        if (!buildable(k.p).includes(a.i)) return [];
        G.built = (G.built || 0) + 1; buildOn(p, a.i, buildCost(a.i));
        return done();
      }
      if (a.a === 'trade') {
        const o = { from: k.p, to: a.to, give: a.give || [], get: a.get || [], coins: Math.round(+a.coins || 0) };
        if (G.trades >= tune.trades_per_turn || !validTrade(o)) return [];
        G.trades++;
        if (P(o.to).human) { G.ask = { k: 'tradeReply', p: o.to, offer: o, back: k.p }; return done(); }
        const j = judgeTrade(o);
        if (j.ok) applyTrade(o); else emit({ t: 'tradeNo', from: o.from, to: o.to, extra: j.canPay && o.coins + j.extra <= P(o.from).coins ? j.extra : 0 });
        return done();
      }
      return [];
    }
    if (k.k === 'tradeReply') {
      if (a.a !== 'accept' && a.a !== 'reject') return [];
      if (a.a === 'accept' && validTrade(k.offer)) applyTrade(k.offer); else emit({ t: 'tradeNo', from: k.offer.from, to: k.offer.to, extra: 0 });
      G.ask = k.back >= 0 ? { k: 'roll', p: k.back } : null;
      return done();
    }
    if (k.k === 'buy') {
      if (a.a === 'buy' && p.coins >= k.cost) { G.ask = null; take(p, k.i, k.cost, 'buy'); return done(); }
      if (a.a === 'pass') { G.ask = null; emit({ t: 'decline', p: k.p, i: k.i }); OPS.startAuction(k.p, k.i); return done(); }
      return [];
    }
    if (k.k === 'build') {
      if (a.a === 'build' && p.coins >= k.cost) { G.ask = null; buildOn(p, k.i, k.cost); return done(); }
      if (a.a === 'pass') { G.ask = null; return done(); }
      return [];
    }
    if (k.k === 'bid') {
      const au = G.auc;
      if (a.a === 'bid' && p.coins >= k.next) { G.ask = null; au.bid = k.next; au.high = k.p; au.last = k.p; emit({ t: 'aucBid', p: k.p, bid: k.next }); G.q.unshift(['auc']); return done(); }
      if (a.a === 'out') { G.ask = null; au.act.splice(au.act.indexOf(k.p), 1); au.last = k.p; emit({ t: 'aucOut', p: k.p }); G.q.unshift(['auc']); return done(); }
      return [];
    }
    if (k.k === 'apuro') {
      const s = sellables(k.p).find(x => x.i === a.i);
      if (a.a !== 'sell' || !s) return [];
      G.ask = null;
      if (s.lot) G.owner[s.i] = -1; else G.tops[s.i]--;
      p.coins += s.gain; emit({ t: 'sell', p: k.p, i: s.i, gain: s.gain, lot: s.lot, tops: G.tops[s.i] });
      return done();
    }
    return [];
  }

  /** What a CPU answers to the pending decision. Also the auto-pilot of the headless tests. */
  function cpu() {
    const k = G.ask, p = P(k.p), res = reserve();
    if (k.k === 'roll') {
      // Before rolling: upgrade the pizzería where one more casita pays best, if there is money to spare.
      const b = buildable(k.p).filter(i => p.coins - buildCost(i) >= res + tune.cpu_build_spare);
      if (b.length) { const up = i => rentWith(i, G.tops[i] + 1, ownsBarrio(k.p, SPACES[i].g)) - rentWith(i, G.tops[i], ownsBarrio(k.p, SPACES[i].g)); return { a: 'build', i: b.reduce((x, y) => (up(y) > up(x) ? y : x)) }; }
      return { a: 'roll' };
    }
    if (k.k === 'buy') { const g = SPACES[k.i].g, closes = LOTS_OF[g].every(j => j === k.i || G.owner[j] === k.p); return { a: p.coins - k.cost >= (closes ? 0 : res) ? 'buy' : 'pass' }; }
    if (k.k === 'build') return { a: p.coins - k.cost >= res ? 'build' : 'pass' };
    if (k.k === 'bid') {
      const g = SPACES[k.i].g, mine = LOTS_OF[g].filter(j => G.owner[j] === k.p).length;
      const rival = G.players.some(q => q.i !== k.p && LOTS_OF[g].filter(j => G.owner[j] === q.i).length === 2);
      const top = price(k.i) * tune.cpu_auction_value * (mine === 2 ? 1.8 : rival ? 1.35 : 1) * (G.kids ? 0.8 : 1);
      return { a: k.next <= top && p.coins - k.next >= res * 0.5 ? 'bid' : 'out' };
    }
    if (k.k === 'apuro') {
      // Sell the cheapest thing first, casitas before pizzerías, pizzerías of a complete barrio last.
      const s = sellables(k.p).sort((x, y) => (x.lot - y.lot) || (ownsBarrio(k.p, SPACES[x.i].g) - ownsBarrio(k.p, SPACES[y.i].g)) || x.gain - y.gain || x.i - y.i)[0];
      return { a: 'sell', i: s.i };
    }
    if (k.k === 'tradeReply') return { a: judgeTrade(k.offer).ok ? 'accept' : 'reject' };
    return null;
  }
  /** Peques helper: the answer Pumo would recommend to a child, or null when it is a matter of taste. */
  function suggest() {
    const k = G.ask; if (!k) return null; const p = P(k.p);
    if (k.k === 'roll') return 'roll';
    if (k.k === 'buy') return p.coins - k.cost >= 40 ? 'buy' : 'pass';
    if (k.k === 'build') return p.coins - k.cost >= 40 ? 'build' : 'pass';
    if (k.k === 'bid') return k.next <= price(k.i) && p.coins - k.next >= 60 ? 'bid' : 'out';
    if (k.k === 'tradeReply') return judgeTrade(k.offer).ok ? 'accept' : 'reject';
    return null;
  }

  /** Starts a game. setup: { rivals: { broccoli: 'cpu' | 'friend', … }, len: quick|short|normal|long, mode: kids|normal }. */
  function newGame(setup) {
    const list = [{ c: 'pumo', human: true }];
    for (const c of Object.keys(CHARS)) if (c !== 'pumo' && setup.rivals && setup.rivals[c]) list.push({ c, human: setup.rivals[c] === 'friend' });
    if (list.length < 2) list.push({ c: 'broccoli', human: false });
    const lens = { quick: tune.quick_rounds, short: Math.max(3, tune.rounds - 4), normal: tune.rounds, long: tune.rounds + 8 };
    G = {
      v: 2, players: list.map((p, i) => ({ i, c: p.c, human: p.human, name: CHARS[p.c].name, coins: tune.start_coins, pos: 0, skip: 0, st: newStats() })),
      owner: Array(N).fill(-1), tops: Array(N).fill(0), turn: 0, round: 1, rounds: lens[setup.len] || tune.rounds, deck: [], over: false, why: '',
      quick: setup.len === 'quick', kids: setup.mode === 'kids', day: null, dayRound: 0, q: [['turn']], ask: null, auc: null, trades: 0, built: 0, again: false, rs: rng.get(),
    };
    if (G.quick) {
      const free = SHOPS.slice();
      for (let k = free.length - 1; k > 0; k--) { const j = ri(k + 1); [free[k], free[j]] = [free[j], free[k]]; }
      for (let n = 0; n < tune.quick_lots; n++) for (const p of G.players) { const i = free.pop(); if (i !== undefined) G.owner[i] = p.i; }
    }
    G.rs = rng.get();
    return G;
  }
  function newStats() { return { rent: 0, paid: 0, built: 0, cards: 0, laps: 0, br: BARRIOS.map(() => 0) }; }

  /**
   * Adopts a saved game: a v2 save as it is, or an in-progress game of the 2D engine (same board,
   * players and deck) upgraded in place. Returns false when the data cannot be trusted.
   */
  function load(g) {
    try {
      if (!g || typeof g !== 'object' || g.over || !Array.isArray(g.players) || g.players.length < 2 || g.players.length > 4) return false;
      if (!Array.isArray(g.owner) || g.owner.length !== N || !Array.isArray(g.tops) || g.tops.length !== N) return false;
      const n = g.players.length, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
      const players = g.players.map((p, i) => {
        if (!p || !CHARS[p.c] || !Number.isFinite(p.coins) || p.coins < 0 || !int(p.pos, 0, N - 1)) throw 0;
        const st = { ...newStats(), ...(p.st && typeof p.st === 'object' ? p.st : {}) };
        if (!Array.isArray(st.br) || st.br.length !== BARRIOS.length) st.br = BARRIOS.map(() => 0);
        return { i, c: p.c, human: !!p.human, name: CHARS[p.c].name, coins: Math.round(p.coins), pos: p.pos, skip: int(p.skip, 0, 9) ? p.skip : 0, st, lt: Number.isFinite(p.lt) ? p.lt : undefined };
      });
      if (new Set(players.map(p => p.c)).size !== n) return false;
      const owner = g.owner.map((o, i) => (SPACES[i].kind === 'shop' && int(o, 0, n - 1) ? o : -1));
      const tops = g.tops.map((t, i) => (owner[i] >= 0 && int(t, 0, tune.max_toppings) ? t : 0));
      if (!int(g.turn, 0, n - 1) || !int(g.round, 1, 999) || !int(g.rounds, 1, 999) || g.round > g.rounds) return false;
      const v2 = g.v === 2 && Array.isArray(g.q);
      G = {
        v: 2, players, owner, tops, turn: g.turn, round: g.round, rounds: g.rounds,
        deck: (Array.isArray(g.deck) ? g.deck : []).filter(c => int(c, 0, CARDS.length - 1)), over: false, why: '',
        quick: !!g.quick, kids: !!g.kids, day: v2 && g.day && typeof g.day.id === 'string' ? g.day : null, dayRound: v2 && int(g.dayRound, 0, 999) ? g.dayRound : g.round,
        q: v2 ? g.q.filter(o => Array.isArray(o) && OPS[o[0]]) : [['turn']], ask: v2 && g.ask && typeof g.ask === 'object' ? g.ask : null,
        auc: v2 ? g.auc || null : null, trades: v2 && int(g.trades, 0, 99) ? g.trades : 0, built: v2 && int(g.built, 0, 99) ? g.built : 0, again: v2 && !!g.again, rs: g.rs,
      };
      if (G.day && G.day.id === 'barrio' && !int(G.day.g, 0, BARRIOS.length - 1)) G.day = null;
      // A pending decision must still make sense; otherwise restart the current player's turn.
      const k = G.ask;
      const okAsk = !k || (int(k.p, 0, n - 1) && (
        k.k === 'roll' || (k.k === 'buy' && G.owner[k.i] === -1 && SPACES[k.i]?.kind === 'shop') || (k.k === 'build' && G.owner[k.i] === k.p) ||
        (k.k === 'bid' && G.auc && G.auc.i === k.i && Array.isArray(G.auc.act)) || (k.k === 'apuro' && sellables(k.p).length > 0) || (k.k === 'tradeReply' && validTrade(k.offer))));
      if (!okAsk || (G.auc && (!k || k.k !== 'bid'))) { G.ask = null; G.auc = null; G.q = [['turn']]; }
      if (Number.isFinite(g.rs)) rng.set(g.rs);
      return true;
    } catch (e) { G = null; return false; }
  }

  return {
    get G() { return G; }, drop() { G = null; }, rng,
    newGame, load, run, input, cpu, suggest, ranking, validTrade, judgeTrade,
    price, buyPrice, casitaCost, buildCost, rent, rentWith, ownsBarrio, isDayBarrio, worth, shopsOf, lotsOf, lotVal, sellables, buildable, sellCasita, sellLot, liquid, cardAmt, startBonus,
  };
}

/**
 * Headless auto-play: runs whole games with no rendering and checks the invariants after every
 * decision. opts: { games, seed, players (2–4, 0 = cycle), len ('' = cycle), friends, trades }.
 * Returns counts plus the list of problems found (empty when all is well).
 */
export function simulate(tune, opts = {}) {
  const games = opts.games || 100, lens = ['quick', 'short', 'normal', 'long'], rivals = ['broccoli', 'carrot', 'eggplant', 'cauliflower'];
  const out = { games: 0, finished: 0, decisions: 0, turns: 0, byPlayers: {}, byLen: {}, byEnd: {}, wins: {}, trades: 0, auctions: 0, apuros: 0, cards: 0, builds: 0, emblems: 0, maxDecisions: 0, problems: [] };
  const chaos = makeRng(4242 + (opts.seed || 0));
  for (let n = 0; n < games; n++) {
    const seed = (opts.seed || 1) + n * 7919, np = opts.players || 2 + (n % 3), len = opts.len || lens[n % 4], mode = n % 5 === 0 ? 'kids' : 'normal';
    const setup = { rivals: {}, len, mode };
    rivals.slice(n % 2, (n % 2) + np - 1).forEach((c, k) => { setup.rivals[c] = opts.friends && k === 0 ? 'friend' : 'cpu'; });
    const L = createLogic(tune, seed);
    let steps = 0, label = `seed ${seed} ${np}p ${len}`;
    try {
      L.newGame(setup);
      const count = evs => { for (const e of evs) { if (e.t === 'trade') out.trades++; else if (e.t === 'aucStart') out.auctions++; else if (e.t === 'sell' || e.t === 'liquidate') out.apuros++; else if (e.t === 'card') out.cards++; else if (e.t === 'build') { out.builds++; if (e.emblem) out.emblems++; } else if (e.t === 'turn') out.turns++; } };
      count(L.run());
      while (!L.G.over && steps < 20000) {
        const G = L.G, k = G.ask;
        if (!k) { out.problems.push(`${label}: no decision pending and not over`); break; }
        let a = L.cpu();
        // Humans in the test also try trades now and then (sensible and silly ones) to exercise that path.
        if (k.k === 'roll' && opts.trades !== false && G.trades < tune.trades_per_turn && chaos() < 0.25) {
          const to = (k.p + 1 + Math.floor(chaos() * (G.players.length - 1))) % G.players.length;
          const mine = L.lotsOf(k.p), theirs = L.lotsOf(to);
          const give = mine.length && chaos() < 0.5 ? [mine[Math.floor(chaos() * mine.length)]] : [];
          const get = theirs.length && chaos() < 0.7 ? [theirs[Math.floor(chaos() * theirs.length)]] : [];
          const coins = Math.round((chaos() * 2 - 0.8) * 120 / 5) * 5;
          if (give.length + get.length) a = { a: 'trade', to, give, get, coins: Math.max(-G.players[to].coins, Math.min(G.players[k.p].coins, coins)) };
        }
        let evs = L.input(a);
        if (!evs.length && a.a === 'trade') evs = L.input(L.cpu());
        count(evs); steps++;
        for (const p of L.G.players) if (!Number.isFinite(p.coins) || p.coins < 0 || !Number.isInteger(p.coins)) { out.problems.push(`${label}: ${p.name} has ${p.coins} coins`); steps = 1e9; }
        for (const i of SHOPS) if (L.G.owner[i] < -1 || L.G.owner[i] >= np || L.G.tops[i] < 0 || L.G.tops[i] > tune.max_toppings || (L.G.owner[i] < 0 && L.G.tops[i])) { out.problems.push(`${label}: bad lot ${i}`); steps = 1e9; }
        if (!evs.length) { out.problems.push(`${label}: input ${JSON.stringify(a)} did nothing at ${JSON.stringify(k)}`); break; }
      }
      out.games++; out.decisions += steps; out.maxDecisions = Math.max(out.maxDecisions, steps);
      if (L.G.over) {
        const r = L.ranking();
        if (!r.length || !L.G.players[r[0].i]) out.problems.push(`${label}: no winner`);
        else { out.finished++; const w = L.G.players[r[0].i].c; out.wins[w] = (out.wins[w] || 0) + 1; }
        const end = L.G.why.includes('rondas') ? 'rounds' : 'broke'; out.byEnd[end] = (out.byEnd[end] || 0) + 1;
      } else if (steps < 1e9) out.problems.push(`${label}: did not finish`);
      out.byPlayers[np] = (out.byPlayers[np] || 0) + 1; out.byLen[len] = (out.byLen[len] || 0) + 1;
    } catch (e) { out.problems.push(`${label}: exception ${e && e.message}`); }
  }
  return out;
}

// =========================================================================================
// The page: DOM overlay + Three.js diorama. Everything below only shows what the rules decided.
// =========================================================================================
const HOME = '/games/pumocman/home/';
const HOUSE_SVG = (col, w = 30) => `<svg width="${w}" height="${Math.round(w * 1.1)}" viewBox="0 0 20 22" aria-hidden="true"><path d="M1.5 10.5 10 2.2l8.5 8.3z" fill="#ffcf2e" stroke="#c77a00" stroke-width="1.2" stroke-linejoin="round"/><circle cx="8" cy="7.6" r="1.3" fill="#d92a2a"/><circle cx="12.2" cy="8.6" r="1.1" fill="#d92a2a"/><rect x="3.8" y="10.5" width="12.4" height="10" rx="1.6" fill="${col}" stroke="#fff" stroke-width="1.2"/><rect x="8.2" y="14" width="3.6" height="6.5" rx="1" fill="#fff"/></svg>`;
const MARKUP = `
<div class="stage"></div>
<div class="vign"></div>
<div class="fx"></div>

<section class="scr" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← Juegos</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="card title inset">
    <span class="seal"><img src="${HOME}emblem.webp" alt="">PUMO</span>
    <h1 class="logo">Pumo<b>Polis</b> <i>3D</i></h1>
    <p class="tag">Compra pizzerías y cobra por cada visita. Al final se suman tus monedas y el valor de tus pizzerías y mejoras. ¡Gana quien tenga más!</p>
    <div class="stack">
      <button class="btn go big" data-a="continue" hidden>\uE675 Continuar partida</button>
      <button class="btn go big" data-a="netresume" hidden>\uE675 Volver a la partida con amigo</button>
      <button class="btn go big" data-a="new">\uE62A Nueva partida</button>
      <button class="btn gold big" data-a="online">\uE653 Jugar con amigo · 2 tabletas</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="stats"></p>
    <p class="note" hidden></p>
  </div>
</section>

<section class="scr" data-s="setup">
  <div class="sheet">
    <div class="identity"><img src="${charImg('pumo')}" alt="">Tú juegas con Pumo<span class="seal"><img src="${HOME}emblem.webp" alt="">PUMO</span></div>
    <h2>¿Contra quién juegas?</h2>
    <p class="guide">Elige de 1 a 3 rivales. La compu juega sola. Si eliges «Amigo», compartan este dispositivo por turnos.</p>
    <div class="rivals"></div>
    <p class="lineup" role="status"></p>
    <h3 class="lbl">Duración de la partida</h3>
    <div class="chips" data-g="len"></div>
    <h3 class="lbl">Ayuda durante la partida</h3>
    <div class="chips" data-g="mode"></div>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go big" data-a="start">¡A jugar!</button>
    </div>
  </div>
</section>

<section class="scr" data-s="online">
  <div class="sheet">
    <div class="identity"><img src="${charImg('pumo')}" alt=""><img src="${charImg('broccoli')}" alt="">Pumo contra Brócoli<span class="seal"><img src="${HOME}emblem.webp" alt="">PUMO</span></div>
    <h2>Jugar con un amigo</h2>
    <p class="guide">Cada uno juega en su tableta. Quien crea la partida juega con <b>Pumo</b> y le dice el código al otro, que se une con <b>Brócoli</b>.</p>
    <div data-net="pick">
      <h3 class="lbl">Duración de la partida</h3>
      <div class="chips" data-g="len"></div>
      <h3 class="lbl">Ayuda durante la partida</h3>
      <div class="chips" data-g="mode"></div>
      <div class="row"><button class="btn go big" data-a="host">\uE62A Crear partida</button></div>
      <h3 class="lbl netor">¿Tu amigo ya tiene un código?</h3>
      <form class="join" novalidate>
        <label class="sr" for="pp3-code">Código de 4 números</label>
        <input id="pp3-code" name="code" inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]{4}" placeholder="0000">
        <button class="btn ghost big" type="submit">Unirme</button>
      </form>
    </div>
    <div data-net="wait" hidden>
      <h3 class="lbl">Dile este código a tu amigo</h3>
      <div class="netcode" aria-live="polite"></div>
      <p class="guide">En su tableta: <b>Jugar con amigo</b> → escribe el código → <b>Unirme</b>. La partida empieza sola cuando entre.</p>
      <p class="netwait">Esperando a tu amigo…</p>
    </div>
    <p class="netmsg" role="status"></p>
    <div class="row"><button class="btn ghost" data-a="nethome">← Volver</button></div>
  </div>
</section>

<section class="scr" data-s="help">
  <div class="sheet">
    <h2>¿Cómo se juega?</h2><p class="guide">En cada ronda todos juegan por turnos. Cuando tengas que elegir, toca <b>?</b> para ver un ejemplo.</p>
    <ul class="rules">
      <li><i><span class="die2"><b></b><b></b><b></b><b></b><b></b></span></i><span>Tira el dado y tu ficha salta por la ciudad.</span></li>
      <li><i><img src="/games/pumopolis/ing/queso.webp" alt=""></i><span>Si la pizzería está libre, puedes <b>comprarla</b>. Si pasas, hay una <b>subasta</b>. Se la queda quien ofrezca más monedas.</span></li>
      <li><i><span class="coin big"></span></i><span>Si alguien cae en tu pizzería, <b>te paga</b>. Si caes en la suya, <b>pagas tú</b>.</span></li>
      <li><i class="hs"></i><span>Cae otra vez en la tuya para construir <b>casitas</b>: cada una cobra más.</span></li>
      <li><i><img src="${ART}emblem.webp" alt=""></i><span>La última mejora levanta el <b>símbolo PUMO</b> dorado: ¡la que más cobra!</span></li>
      <li><i><img src="/games/pumopolis/ing/pina.webp" alt=""><img src="/games/pumopolis/ing/pina.webp" alt=""><img src="/games/pumopolis/ing/pina.webp" alt=""></i><span>Junta las 3 pizzerías de un barrio (mismo ingrediente): <b>¡cobras el doble!</b></span></li>
      <li><i><span class="qm">?</span></i><span><b>Sorpresa del chef</b>: 24 cartas con premios… o con líos.</span></li>
      <li><i><img src="${charImg('pumo')}" alt=""><img src="${charImg('broccoli')}" alt=""></i><span>Antes de tirar puedes proponer un <b>cambio</b>: pizzerías y monedas.</span></li>
      <li><i><img src="${ART}pizza_entera.webp" alt=""></i><span>Cada vuelta por el <b>Horno de salida</b> cobras un bono. Y cada ronda trae un <b>evento del día</b>.</span></li>
      <li><i><span class="cup">\uE697</span></i><span>Al acabar las rondas gana quien tenga más: monedas + pizzerías + casitas.</span></li>
    </ul>
    <p class="lbl small">Arrastra para girar la ciudad, pellizca para acercar y toca una casilla para ver su ficha.</p>
    <div class="row"><button class="btn go big" data-a="back">¡Entendido!</button></div>
  </div>
</section>

<section class="scr" data-s="game">
  <div class="hud inset">
    <div class="top">
      <button class="mini" data-a="pause" aria-label="Menú">\uE669</button>
      <button class="day" data-a="day"><img class="brand" src="${HOME}emblem.webp" alt=""><span class="rd"></span><span class="dy"></span></button>
      <button class="mini" data-a="view" aria-label="Ver tablero">\uE665</button>
      <button class="mini" data-a="speed" aria-label="Velocidad">\uE675</button>
      <button class="mini mute" data-a="mute" aria-label="Sonido">\uE699</button>
    </div>
    <div class="players"></div>
  </div>
  <div class="panel inset">
    <div class="who"><img alt=""><b class="msgT" aria-live="polite"></b><button class="explain" data-a="explain" aria-label="¿Qué hago ahora?">?</button></div>
    <div class="msgS"></div>
    <div class="deal"></div>
    <div class="tip"></div>
    <div class="acts"></div>
  </div>
</section>

<div class="banner"></div>
<div class="toast"></div>
<div class="modal"><div class="box"></div></div>
`;

/**
 * Mounts PumoPolis 3D into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, sound and listeners and frees the WebGL context.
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

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const coin = n => `<span class="amount"><span class="coin"></span>${n}</span>`;

  // ---- Randomness: the rules own the gameplay rng; effects use fx() ----
  const SEED = +(params.get('seed') ?? CONFIG.seed) || 1;
  const L = createLogic(tune, SEED);
  const fx = makeRng(97531);

  // ---- Save: same key as the 2D game. v2 is ours; a v1 save (2D) is upgraded once. ----
  const KEY = 'pumopolis.save';
  let saveNote = '';
  function loadSave() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* bad save */ }
    if (!s || typeof s !== 'object' || (s.v !== 1 && s.v !== 2)) s = { v: 2 };
    const old = s.v === 1;
    const st = s.stats && typeof s.stats === 'object' ? s.stats : {};
    const out = { v: 2, muted: !!s.muted, stats: { games: +st.games || 0, wins: +st.wins || 0, started: +st.started || +st.games || 0 }, game: null, setup: { rivals: { broccoli: 'cpu', carrot: 'cpu' }, len: 'normal', mode: 'normal' }, fast: !!s.fast, over: !!s.over };
    const su = s.setup;
    if (su && typeof su === 'object') {
      const r = {}; if (su.rivals && typeof su.rivals === 'object') for (const c of Object.keys(CHARS)) if (c !== 'pumo' && (su.rivals[c] === 'cpu' || su.rivals[c] === 'friend')) r[c] = su.rivals[c];
      if (Object.keys(r).length >= 1 && Object.keys(r).length <= 3) out.setup.rivals = r;
      if (['quick', 'short', 'normal', 'long'].includes(su.len)) out.setup.len = su.len;
      if (su.mode === 'kids') out.setup.mode = 'kids';
    }
    if (s.game) {
      // Trust nothing: the rules validate (and upgrade) the saved game; a broken one is dropped, the stats stay.
      if (L.load(s.game)) { out.game = JSON.parse(JSON.stringify(L.G)); if (old) saveNote = 'Encontramos tu partida del PumoPolis clásico: puedes continuarla en 3D.'; }
      else saveNote = 'Tu partida guardada era de otra versión y no se pudo recuperar. Tus estadísticas siguen aquí.';
      L.drop();
    }
    return out;
  }
  const SAVE = loadSave();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage full or blocked: play on */ } }

  // ---- Sound (synthesized): effects + a little looping tune, both through one master gain ----
  let AC = null, master = null, musicG = null, musicT = 0, musicStep = 0;
  function ac() {
    if (!AC) {
      try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      master = AC.createGain(); master.gain.value = SAVE.muted ? 0 : 1; master.connect(AC.destination);
      musicG = AC.createGain(); musicG.gain.value = tune.music_volume; musicG.connect(master);
    }
    if (AC.state === 'suspended' && !document.hidden) AC.resume();
    return AC;
  }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0, dest) {
    if (SAVE.muted || !AC || AC.state !== 'running') return; const a = AC;
    const t0 = Math.max(a.currentTime, delay > 1e3 ? delay - 1e3 : a.currentTime + delay), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * tune.volume), t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(dest || master); o.start(t0); o.stop(t0 + d + 0.03);
  }
  let noiseBuf = null;
  function noise(d, v, freq, q = 1, type = 'bandpass', delay = 0) {
    if (SAVE.muted || !AC || AC.state !== 'running') return; const a = AC;
    if (!noiseBuf) { const n = a.sampleRate; noiseBuf = a.createBuffer(1, n, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = fx() * 2 - 1; }
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(v * tune.volume, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    s.connect(f).connect(g).connect(master); s.start(t0, fx() * 0.5); s.stop(t0 + d + 0.02);
  }
  const sfx = {
    turn: () => [523, 784, 1047].forEach((f, i) => tone(f, 0.16, 'sine', 0.17, 0, i * 0.085)),
    click: () => tone(700, 0.06, 'square', 0.1),
    hop: () => tone(380 + fx() * 120, 0.09, 'triangle', 0.26, 760),
    tick: () => { noise(0.05, 0.3, 900 + fx() * 600, 2, 'bandpass'); tone(170 + fx() * 60, 0.05, 'sine', 0.2, 90); },
    coin: () => { tone(988, 0.07, 'square', 0.12); tone(1319, 0.15, 'square', 0.12, 0, 0.06); },
    pay: () => { tone(420, 0.12, 'sawtooth', 0.1); tone(300, 0.24, 'sawtooth', 0.1, 160, 0.1); },
    buy: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.13, 'triangle', 0.26, 0, i * 0.07)),
    top: () => { noise(0.08, 0.3, 500, 1, 'lowpass'); [784, 988, 1175].forEach((f, i) => tone(f, 0.1, 'square', 0.11, 0, i * 0.06)); },
    card: () => { noise(0.18, 0.15, 2600, 0.8, 'highpass'); tone(400, 0.32, 'sine', 0.22, 1100); tone(1200, 0.2, 'triangle', 0.1, 0, 0.28); },
    boing: () => tone(140, 0.3, 'sine', 0.3, 480),
    gavel: () => { noise(0.07, 0.5, 300, 1, 'lowpass'); tone(160, 0.09, 'square', 0.16, 90); },
    bid: () => tone(620, 0.1, 'triangle', 0.22, 930),
    no: () => { tone(240, 0.14, 'square', 0.09, 180); tone(180, 0.2, 'square', 0.09, 130, 0.12); },
    deal: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.22, 0, i * 0.08)),
    day: () => [392, 523, 659].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.1)),
    jam: () => { tone(330, 0.16, 'square', 0.12); tone(330, 0.22, 'square', 0.12, 0, 0.22); },
    crumble: () => noise(0.35, 0.3, 350, 0.8, 'lowpass'),
    win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.15, 'triangle', 0.26, 0, i * 0.13)),
  };
  // A cheerful 32-step loop (melody + bass), scheduled a little ahead of time.
  const MEL = [72, 0, 76, 79, 0, 76, 72, 0, 74, 0, 77, 81, 0, 77, 74, 0, 76, 0, 79, 84, 0, 79, 76, 0, 74, 77, 76, 74, 72, 0, 67, 0];
  const BAS = [48, 55, 50, 57, 52, 55, 53, 55];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const musicTimer = setInterval(() => {
    if (dead || SAVE.muted || !AC || AC.state !== 'running' || document.hidden) return;
    const step = 0.21;
    if (musicT < AC.currentTime) musicT = AC.currentTime + 0.05;
    while (musicT < AC.currentTime + 0.45) {
      const k = musicStep % 32, m = MEL[k];
      if (m) tone(hz(m), 0.19, 'triangle', 0.16, 0, 1e3 + musicT, musicG);
      if (k % 4 === 0) tone(hz(BAS[(k / 4) | 0]), 0.36, 'sine', 0.3, 0, 1e3 + musicT, musicG);
      if (k % 4 === 2) tone(hz(BAS[(k / 4) | 0] + 12), 0.1, 'square', 0.035, 0, 1e3 + musicT, musicG);
      musicT += step; musicStep++;
    }
  }, 140);
  function setMuted(m) {
    SAVE.muted = m; persist();
    if (master) master.gain.value = m ? 0 : 1;
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }
  function vib(ms) { try { if (!SAVE.muted && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no vibration here */ } }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), fx: $('.fx'), players: $('.players'), who: $('.who'), msgT: $('.msgT'), msgS: $('.msgS'), deal: $('.deal'), tip: $('.tip'), acts: $('.acts'),
    modal: $('.modal'), box: $('.box'), banner: $('.banner'), toast: $('.toast'), day: $('.day'), panel: $('.panel'),
  };
  let screen = '';
  function show(name) { screen = name; root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name)); root.dataset.scr = name; cam.dirty = true; }

  // =====================================================================================
  // Three.js: renderer, scene, resources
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
  scene.background = new THREE.Color('#1b0848');
  scene.fog = new THREE.Fog('#1b0848', 34, 78);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 500);
  const cam = { yaw: 0, pitch: 0, zoom: 1, mode: 'auto', focus: null, tgt: new THREE.Vector3(), dist: 30, fit: 30, dirty: true, snap: true, W: 1, H: 1, ins: { l: 0, r: 0, t: 0, b: 0 }, cx: 0, cy: 0, spin: 0, key: '' };

  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  {
    const pmrem = new THREE.PMREMGenerator(renderer), roomEnv = new RoomEnvironment();
    const envRT = track(pmrem.fromScene(roomEnv, 0.04));
    roomEnv.dispose(); pmrem.dispose();
    scene.environment = envRT.texture; scene.environmentIntensity = 0.35;
  }
  const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Verdana, PumoIcons, sans-serif';
  /** A CanvasTexture drawn by draw(ctx, w, h). Returns the texture; texture.userData.redraw(draw) repaints it. */
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    t.userData.redraw = d => { g.clearRect(0, 0, w, h); d(g, w, h); t.needsUpdate = true; };
    return t;
  }
  const imgs = {};
  /** Loads a brand image once; cb(image) runs when it is ready (never after the cleanup). */
  function loadImg(url, cb) {
    let r = imgs[url];
    if (!r) { r = imgs[url] = { im: new Image(), ok: false, cbs: [] }; r.im.onload = () => { r.ok = true; if (!dead) r.cbs.forEach(f => f(r.im)); r.cbs = []; }; r.im.src = url; }
    if (r.ok) cb(r.im); else r.cbs.push(cb);
  }
  const std = (color, roughness = 0.6, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const basic = (color, extra = {}) => track(new THREE.MeshBasicMaterial({ color, ...extra }));
  const geo = g => track(g);
  /** Mesh with shadows. */
  function mesh(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

  // ---- Lights: one shadow-casting sun, a sky fill and a cool rim ----
  scene.add(new THREE.HemisphereLight('#fff1d6', '#5b3a8a', 1.25));
  const sun = new THREE.DirectionalLight('#fff3dd', 2.5);
  sun.position.set(-9, 18, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 50;
  sun.shadow.camera.left = -11.5; sun.shadow.camera.right = 11.5; sun.shadow.camera.top = 11.5; sun.shadow.camera.bottom = -11.5;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#b8a2ff', 0.5); rim.position.set(8, 6, -10); scene.add(rim);

  // =====================================================================================
  // The diorama: table, board, lots, centre park, corners
  // =====================================================================================
  const CS = 2, TOP = 0.15;                       // cell size and the height of the tile faces
  const world = new THREE.Group(); scene.add(world);
  /** World x,z of the centre of ring space i. */
  const cellXZ = i => { const [r, c] = rc(i); return [(c - 3) * CS, (r - 3) * CS]; };
  /** Unit vector from space i towards the middle of the board (diagonal at the corners), and its tangent. */
  function inward(i) { const [r, c] = rc(i); const x = c === 0 ? 1 : c === 6 ? -1 : 0, z = r === 0 ? 1 : r === 6 ? -1 : 0, n = Math.hypot(x, z) || 1; return [x / n, z / n]; }
  /** Which edge of the tile texture touches the outside of the board: t, r, b, l (corners use the row). */
  const outerSide = i => { const [r, c] = rc(i); return r === 0 ? 't' : r === 6 ? 'b' : c === 6 ? 'r' : 'l'; };

  // Table: a red-and-cream pizzeria tablecloth that fades into the night.
  const cloth = canvasTex(64, 64, (g, w) => {
    g.fillStyle = '#fff3e0'; g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(227,23,62,.42)'; g.fillRect(0, 0, w / 2, w); g.fillRect(0, 0, w, w / 2);
  }, [26, 26]);
  const table = mesh(geo(new THREE.CircleGeometry(60, 48)), std('#ffffff', 0.85, { map: cloth }), false, true);
  table.rotation.x = -Math.PI / 2; table.position.y = -0.62; world.add(table);
  // Board: red tray with a cream top, tiles on the ring, a park in the middle.
  world.add(at(mesh(geo(new RoundedBoxGeometry(15.3, 0.62, 15.3, 4, 0.3)), std('#e3173e', 0.45)), 0, -0.31, 0));
  world.add(at(mesh(geo(new RoundedBoxGeometry(14.6, 0.1, 14.6, 2, 0.05)), std('#3a1c6e', 0.7), false, true), 0, -0.035, 0));
  const tileBox = new THREE.InstancedMesh(geo(new RoundedBoxGeometry(1.92, 0.13, 1.92, 2, 0.05)), std('#fff8ec', 0.7), N);
  tileBox.castShadow = false; tileBox.receiveShadow = true; world.add(tileBox);
  const faceG = geo(new THREE.PlaneGeometry(1.8, 1.8)), rimG = geo(new THREE.PlaneGeometry(1.98, 1.98)), plotG = geo(new THREE.PlaneGeometry(1.8, 0.7));
  const tiles = [];        // per space: { face, rimMesh, tex }
  const ownerMat = {};     // per character: flat colour for the owner's frame
  for (const c of Object.keys(CHARS)) ownerMat[c] = std(CHARS[c].col, 0.7);
  /** Paints the top of tile i (barrio colour strip on the outer side, ingredient icon, price). */
  function drawTile(i, g, w, img) {
    const sp = SPACES[i], side = outerSide(i);
    g.fillStyle = '#fff8ec'; g.fillRect(0, 0, w, w);
    if (sp.kind === 'shop') {
      const b = BARRIOS[sp.g], band = 100;
      const R = side === 't' ? [0, band, w, w - band] : side === 'b' ? [0, 0, w, w - band] : side === 'r' ? [0, 0, w - band, w] : [band, 0, w - band, w];
      const B = side === 't' ? [0, 0, w, band] : side === 'b' ? [0, w - band, w, band] : side === 'r' ? [w - band, 0, band, w] : [0, 0, band, w];
      g.fillStyle = b.col; g.fillRect(...B);
      g.fillStyle = 'rgba(255,255,255,.22)'; for (let k = 0; k < 6; k++) g.fillRect(B[0] + (B[2] > B[3] ? k * 48 : 0), B[1] + (B[2] > B[3] ? 0 : k * 48), B[2] > B[3] ? 24 : B[2], B[2] > B[3] ? B[3] : 24);
      g.fillStyle = 'rgba(31,29,58,.18)'; if (B[2] > B[3]) g.fillRect(0, side === 't' ? band - 6 : w - band, w, 6); else g.fillRect(side === 'l' ? band - 6 : w - band, 0, 6, w);
      const wide = R[2] > R[3], ix = wide ? R[0] + 78 : R[0] + R[2] / 2, iy = wide ? R[1] + R[3] / 2 : R[1] + 84;
      if (img) g.drawImage(img, ix - 62, iy - 62, 124, 124);
      const px = wide ? R[0] + 196 : R[0] + R[2] / 2, py = wide ? R[1] + R[3] / 2 : R[1] + 204;
      const txt = String(L.price(i));
      g.font = `bold 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const cg = g.createRadialGradient(px - 6, py - 44, 2, px, py - 38, 22); cg.addColorStop(0, '#fff6b0'); cg.addColorStop(0.5, '#ffc928'); cg.addColorStop(1, '#d58a00');
      if (wide) { g.fillStyle = cg; g.beginPath(); g.arc(px, py - 38, 20, 0, TAU); g.fill(); g.strokeStyle = '#b06b00'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#1f1d3a'; g.fillText(txt, px, py + 20); }
      else { g.fillStyle = '#1f1d3a'; g.fillText(txt, px, py); }
    } else {
      g.fillStyle = sp.col; g.fillRect(0, 0, w, w);
      g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(w / 2, w / 2, 104, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, w - 20);
      if (sp.kind === 'chef') { g.font = `bold 150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffcf2e'; g.fillText('?', w / 2, w / 2 - 14); }
      g.font = `bold 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = 'rgba(31,29,58,.55)'; g.strokeText(sp.lb, w / 2, w - 38); g.fillStyle = '#fff'; g.fillText(sp.lb, w / 2, w - 38);
    }
  }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const [x, z] = cellXZ(i);
    m4.makeTranslation(x, TOP - 0.07, z); tileBox.setMatrixAt(i, m4);
    const tex = canvasTex(256, 256, (g, w) => drawTile(i, g, w, null));
    const face = mesh(faceG, std('#ffffff', 0.75, { map: tex }), false, true);
    face.rotation.x = -Math.PI / 2; face.position.set(x, TOP, z); face.userData.i = i; world.add(face);
    const rimMesh = new THREE.Mesh(rimG, ownerMat.pumo); rimMesh.rotation.x = -Math.PI / 2; rimMesh.position.set(x, TOP - 0.004, z); rimMesh.visible = false; world.add(rimMesh);
    // The building plot turns the owner's colour, so who owns what reads from any angle.
    const [pix, piz] = inward(i), flat = Math.abs(pix) > 0.5;
    const plotMesh = new THREE.Mesh(plotG, ownerMat.pumo); plotMesh.rotation.x = -Math.PI / 2; plotMesh.rotation.z = flat ? Math.PI / 2 : 0; plotMesh.position.set(x - pix * 0.55, TOP + 0.004, z - piz * 0.55); plotMesh.visible = false; plotMesh.receiveShadow = true; world.add(plotMesh);
    tiles.push({ face, rimMesh, plotMesh, tex, x, z });
    if (SPACES[i].kind === 'shop') loadImg(ingImg(SPACES[i].g), im => tex.userData.redraw((g, w) => drawTile(i, g, w, im)));
  }
  tileBox.instanceMatrix.needsUpdate = true;
  /** World position of the building plot of lot i (outer part of the tile). */
  function plotPos(i, out = new THREE.Vector3()) { const [x, z] = cellXZ(i), [ix, iz] = inward(i); return out.set(x - ix * 0.52, TOP, z - iz * 0.52); }
  /** Where token number k of n stands on space i (inner part of the tile, towards the street). */
  function spot(i, k = 0, n = 1, out = new THREE.Vector3()) {
    const [x, z] = cellXZ(i), [ix, iz] = inward(i), tx = -iz, tz = ix;
    const offs = n <= 1 ? [[0, 0.34]] : n === 2 ? [[-0.42, 0.34], [0.42, 0.34]] : n === 3 ? [[-0.52, 0.2], [0.52, 0.2], [0, 0.58]] : [[-0.46, 0.14], [0.46, 0.14], [-0.46, 0.66], [0.46, 0.66]];
    const o = offs[Math.min(k, offs.length - 1)];
    return out.set(x + tx * o[0] + ix * o[1], TOP, z + tz * o[0] + iz * o[1]);
  }

  // ---- Centre: grass, plaza for the die, fountain, the big pizza sign, the card deck, trees ----
  const centre = new THREE.Group(); world.add(centre);
  centre.add(at(mesh(geo(new RoundedBoxGeometry(9.9, 0.2, 9.9, 3, 0.09)), std('#86d36b', 0.9), false, true), 0, 0.05, 0));
  const plaza = mesh(geo(new THREE.CylinderGeometry(2.7, 2.7, 0.06, 40)), std('#f6e7c8', 0.85), false, true); at(plaza, 0, 0.17, 1.7); centre.add(plaza);
  const plazaRing = mesh(geo(new THREE.TorusGeometry(2.7, 0.07, 6, 48)), std('#e3173e', 0.5), false, true); plazaRing.rotation.x = Math.PI / 2; at(plazaRing, 0, 0.2, 1.7); centre.add(plazaRing);
  // Fountain
  const stone = std('#d9d2e6', 0.8), water = std('#6fd3ff', 0.15, { emissive: '#1b6fa8', emissiveIntensity: 0.35 });
  const fountain = new THREE.Group(); at(fountain, -3.1, 0.15, -1.9); centre.add(fountain);
  fountain.add(at(mesh(geo(new THREE.CylinderGeometry(1.05, 1.15, 0.36, 24)), stone), 0, 0.18, 0));
  fountain.add(at(mesh(geo(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 24)), water, false, false), 0, 0.36, 0));
  fountain.add(at(mesh(geo(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 10)), stone), 0, 0.75, 0));
  fountain.add(at(mesh(geo(new THREE.CylinderGeometry(0.42, 0.16, 0.14, 16)), stone), 0, 1.22, 0));
  const dropM = new THREE.InstancedMesh(geo(new THREE.SphereGeometry(0.06, 6, 5)), water, 14); dropM.castShadow = false; fountain.add(dropM);
  // Big pizza sign on a pole
  const pizzaTex = track(new THREE.Texture()); pizzaTex.colorSpace = THREE.SRGBColorSpace;
  loadImg(`${ART}pizza_entera.webp`, im => { pizzaTex.image = im; pizzaTex.needsUpdate = true; });
  const sign = new THREE.Group(); at(sign, 0, 0.15, -3.1); centre.add(sign);
  sign.add(at(mesh(geo(new THREE.CylinderGeometry(0.12, 0.16, 1.5, 10)), std('#7a4a2a', 0.7)), 0, 0.75, 0));
  const bigPizza = new THREE.Group(); at(bigPizza, 0, 2.3, 0); bigPizza.rotation.x = 0.95; sign.add(bigPizza);
  bigPizza.add(mesh(geo(new THREE.CylinderGeometry(1.45, 1.45, 0.16, 36)), std('#d9903a', 0.7)));
  const pizzaTop = mesh(geo(new THREE.CircleGeometry(1.42, 36)), std('#ffffff', 0.6, { map: pizzaTex, transparent: true, alphaTest: 0.4 }), false, false);
  pizzaTop.rotation.x = -Math.PI / 2; pizzaTop.position.y = 0.085; bigPizza.add(pizzaTop);
  // Card deck "Sorpresa del chef"
  const deck = new THREE.Group(); at(deck, 3.2, 0.15, -1.7); deck.rotation.y = -0.35; centre.add(deck);
  const cardTex = canvasTex(128, 176, (g, w, h) => {
    g.fillStyle = '#8a4dff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffcf2e'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.font = `bold 110px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffcf2e'; g.fillText('?', w / 2, h / 2 + 4);
  });
  deck.add(at(mesh(geo(new RoundedBoxGeometry(1.25, 0.42, 1.7, 2, 0.05)), std('#fff8ec', 0.6)), 0, 0.21, 0));
  const deckTop = mesh(geo(new THREE.PlaneGeometry(1.2, 1.65)), std('#ffffff', 0.5, { map: cardTex }), false, false); deckTop.rotation.x = -Math.PI / 2; at(deckTop, 0, 0.425, 0); deck.add(deckTop);
  const flyCard = mesh(geo(new THREE.BoxGeometry(1.2, 0.03, 1.65)), [std('#fff8ec'), std('#fff8ec'), std('#ffffff', 0.5, { map: cardTex }), std('#fff8ec'), std('#fff8ec'), std('#fff8ec')], true, false);
  flyCard.visible = false; world.add(flyCard);
  // Trees and bushes (instanced, low-poly)
  const TREES = [[-4.1, -4.1, 1.2], [4.1, -4.1, 1.1], [-4.2, 3.9, 1], [4.2, 3.9, 1.15], [-1.9, -4.2, 0.85], [1.9, -4.2, 0.9], [-4.3, 0.6, 0.9], [4.3, 0.9, 0.95], [4.2, -0.2, 0.7], [-4.2, 2.1, 0.75], [3.3, 3.2, 0.7], [-3.3, 3.3, 0.72],
    [6.75, -6.75, 0.8], [5.5, -6.7, 0.62], [6.7, -5.5, 0.66]];
  const trunkM = new THREE.InstancedMesh(geo(new THREE.CylinderGeometry(0.09, 0.13, 0.5, 6)), std('#8a5a34', 0.8), TREES.length);
  const leafG = geo(new THREE.IcosahedronGeometry(0.55, 0));
  const leafM = new THREE.InstancedMesh(leafG, std('#ffffff', 0.85, { flatShading: true }), TREES.length * 2);
  trunkM.castShadow = leafM.castShadow = true; trunkM.receiveShadow = leafM.receiveShadow = false;
  const col = new THREE.Color();
  TREES.forEach(([x, z, s], k) => {
    trunkM.setMatrixAt(k, m4.compose(v3.set(x, 0.15 + 0.25 * s, z), q4.identity(), s3.set(s, s, s)));
    leafM.setMatrixAt(k * 2, m4.compose(v3.set(x, 0.15 + 0.85 * s, z), q4.setFromAxisAngle(UP, k * 1.3), s3.set(s, s * 1.05, s)));
    leafM.setMatrixAt(k * 2 + 1, m4.compose(v3.set(x + 0.08 * s, 0.15 + 1.4 * s, z - 0.05 * s), q4.setFromAxisAngle(UP, k * 2.1), s3.set(s * 0.68, s * 0.72, s * 0.68)));
    leafM.setColorAt(k * 2, col.set(k % 3 === 0 ? '#2fa84a' : k % 3 === 1 ? '#3fbf5a' : '#279446')); leafM.setColorAt(k * 2 + 1, col.set(k % 2 ? '#52cc68' : '#3fbf5a'));
  });
  world.add(trunkM, leafM);

  // ---- Corner and special props ----
  const props = new THREE.Group(); world.add(props);
  const cornerAt = (i, d = 0.5) => { const [x, z] = cellXZ(i), [ix, iz] = inward(i); return [x - ix * d, z - iz * d]; };
  // Horno de salida: a brick oven with a glowing mouth and a pizza going in.
  {
    const [x, z] = cornerAt(0, 0.45), o = new THREE.Group(); at(o, x, TOP, z); o.rotation.y = Math.PI / 4; props.add(o);
    const brick = std('#c9623c', 0.85);
    o.add(at(mesh(geo(new THREE.CylinderGeometry(0.62, 0.66, 0.3, 16)), std('#8a4a34', 0.9)), 0, 0.15, 0));
    const dome = mesh(geo(new THREE.SphereGeometry(0.6, 18, 12, 0, TAU, 0, Math.PI / 2)), brick); at(dome, 0, 0.3, 0); dome.scale.y = 1.05; o.add(dome);
    const mouthO = mesh(geo(new THREE.CircleGeometry(0.26, 16, 0, Math.PI)), basic('#ffb347'), false, false); at(mouthO, 0, 0.31, 0.585); mouthO.scale.y = 1.15; o.add(mouthO);
    o.add(at(mesh(geo(new THREE.TorusGeometry(0.27, 0.05, 6, 14, Math.PI)), std('#7a3a26', 0.9)), 0, 0.31, 0.58));
    o.add(at(mesh(geo(new THREE.CylinderGeometry(0.1, 0.12, 0.45, 8)), brick), -0.2, 0.98, -0.2));
    const flag = mesh(geo(new THREE.PlaneGeometry(0.5, 0.3)), basic('#ffcf2e', { side: THREE.DoubleSide }), false, false); at(flag, 0.5, 1.15, 0); o.add(flag);
    o.add(at(mesh(geo(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6)), std('#fff8ec')), 0.25, 0.65, 0));
  }
  // Plaza del Parque: a bench between the instanced trees.
  {
    const [x, z] = cornerAt(PARK_AT, 0.2), o = new THREE.Group(); at(o, x, TOP, z); o.rotation.y = -Math.PI / 4; props.add(o);
    const wood = std('#b9783f', 0.8);
    o.add(at(mesh(geo(new THREE.BoxGeometry(0.8, 0.07, 0.28)), wood), 0, 0.28, 0));
    o.add(at(mesh(geo(new THREE.BoxGeometry(0.8, 0.26, 0.06)), wood), 0, 0.46, -0.13));
    for (const sx of [-1, 1]) o.add(at(mesh(geo(new THREE.BoxGeometry(0.07, 0.28, 0.26)), std('#5f6a8a')), sx * 0.32, 0.14, 0));
  }
  // Fiesta de pizza: balloons and a gift.
  const balloons = [];
  {
    const [x, z] = cornerAt(PARTY_AT, 0.5), o = new THREE.Group(); at(o, x, TOP, z); props.add(o);
    const bG = geo(new THREE.SphereGeometry(0.26, 14, 12)), strG = geo(new THREE.CylinderGeometry(0.012, 0.012, 1, 4));
    [['#e3173e', -0.3, 0.1, 1.25], ['#ffcf2e', 0.12, -0.18, 1.5], ['#8a4dff', 0.36, 0.22, 1.15], ['#36b24f', -0.05, 0.3, 0.95]].forEach(([c, bx, bz, h], k) => {
      const b = new THREE.Group(); at(b, bx, 0, bz);
      const ball = mesh(bG, std(c, 0.25)); at(ball, 0, h, 0); ball.scale.y = 1.18;
      const str = mesh(strG, std('#ffffff'), false, false); str.scale.y = h; at(str, 0, h / 2, 0);
      b.add(ball, str); o.add(b); balloons.push({ b, k });
    });
    o.add(at(mesh(geo(new THREE.BoxGeometry(0.34, 0.26, 0.34)), std('#ff7bb0', 0.6)), -0.36, 0.13, -0.3));
    o.add(at(mesh(geo(new THREE.BoxGeometry(0.36, 0.06, 0.1)), std('#ffcf2e', 0.5)), -0.36, 0.27, -0.3));
  }
  // Atasco de delivery: two scooters with pizza boxes and a cone.
  {
    const [x, z] = cornerAt(RING.indexOf('jam'), 0.45), o = new THREE.Group(); at(o, x, TOP, z); o.rotation.y = -Math.PI / 4; props.add(o);
    const wheelG = geo(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12)), tyre = std('#2b2b3a', 0.9), boxM = std('#fff8ec', 0.7);
    [['#e3173e', -0.28, 0.1, 0.2], ['#5fb8e8', 0.3, -0.12, -0.5]].forEach(([c, sx, sz, ry]) => {
      const s = new THREE.Group(); at(s, sx, 0, sz); s.rotation.y = ry;
      for (const wz of [-0.26, 0.26]) { const w = mesh(wheelG, tyre); w.rotation.z = Math.PI / 2; at(w, 0, 0.11, wz); s.add(w); }
      s.add(at(mesh(geo(new THREE.BoxGeometry(0.16, 0.16, 0.56)), std(c, 0.4)), 0, 0.24, 0));
      s.add(at(mesh(geo(new THREE.BoxGeometry(0.14, 0.3, 0.08)), std(c, 0.4)), 0, 0.42, 0.24));
      s.add(at(mesh(geo(new THREE.BoxGeometry(0.3, 0.04, 0.04)), tyre), 0, 0.58, 0.24));
      s.add(at(mesh(geo(new THREE.BoxGeometry(0.3, 0.1, 0.3)), boxM), 0, 0.39, -0.2));
      o.add(s);
    });
    o.add(at(mesh(geo(new THREE.ConeGeometry(0.11, 0.3, 10)), std('#ff8a1c', 0.5)), 0, 0.15, 0.55));
  }
  // Sorpresa del chef: a chef hat floating over each "?" space.
  const chefHats = [];
  {
    const hatM = std('#ffffff', 0.8), bandG = geo(new THREE.CylinderGeometry(0.3, 0.33, 0.26, 16)), puffG = geo(new THREE.SphereGeometry(0.22, 12, 10));
    SPACES.forEach((sp, i) => {
      if (sp.kind !== 'chef') return;
      const [x, z] = cornerAt(i, 0.55), h = new THREE.Group(); at(h, x, TOP + 0.55, z);
      h.add(mesh(bandG, hatM));
      [[0, 0.3, 0], [0.2, 0.24, 0.05], [-0.2, 0.24, 0.03], [0.03, 0.25, -0.2], [0, 0.26, 0.2]].forEach(([px, py, pz]) => h.add(at(mesh(puffG, hatM), px, py, pz)));
      props.add(h); chefHats.push(h);
    });
  }

  // Inward-facing pizzerias on the outer ledge. One draw call per shared part.
  const storefront = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#fff0c8'; g.fillRect(0, 0, w, h);
    for (const x of [12, 166]) {
      g.fillStyle = '#462533'; g.fillRect(x, 35, 78, 70);
      g.fillStyle = '#ffbd50'; g.fillRect(x + 5, 40, 68, 58);
      g.fillStyle = '#fff3a1'; g.fillRect(x + 8, 41, 58, 12);
      g.fillStyle = '#703328'; g.fillRect(x + 36, 35, 6, 70);
    }
    g.fillStyle = '#68282b'; g.fillRect(100, 26, 56, 102);
    g.fillStyle = '#69c6d5'; g.fillRect(107, 35, 42, 54);
    g.fillStyle = '#ffe58c'; g.fillRect(107, 94, 8, 8);
  });
  const roofLogo = canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#c70d35'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff9df'; g.font = '900 138px Arial, PumoIcons, sans-serif';
    g.textAlign = 'center'; g.fillText('PUMO', w / 2, 130);
  });
  const canopy = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#fff8dc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#df1538';
    for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 32, h);
  });
  function shopPart(geometry, material, y, forward, tint = false, slope = 0) {
    geometry.rotateX(slope);
    const part = new THREE.InstancedMesh(geo(geometry), material, SHOPS.length);
    SHOPS.forEach((i, n) => {
      const [x, z] = cellXZ(i), [dx, dz] = inward(i);
      m4.makeRotationY(Math.atan2(dx, dz));
      m4.setPosition(x - dx * (1.13 - forward), y, z - dz * (1.13 - forward));
      part.setMatrixAt(n, m4);
      if (tint) part.setColorAt(n, col.set(BARRIOS[SPACES[i].g].col));
    });
    part.receiveShadow = true; world.add(part);
    return part;
  }
  shopPart(new RoundedBoxGeometry(1.63, 0.62, 0.59, 2, 0.045), std('#ffffff', 0.74, { map: storefront }), 0.32, 0);
  shopPart(new RoundedBoxGeometry(1.77, 0.14, 0.71, 2, 0.055), std('#ffffff'), 0.67, 0, true);
  shopPart(new THREE.PlaneGeometry(1.42, 0.51), basic('#ffffff', { map: roofLogo }), 0.746, 0, false, -Math.PI / 2);
  shopPart(new THREE.BoxGeometry(1.65, 0.09, 0.37), std('#ffffff', 0.7, { map: canopy }), 0.53, 0.44, false, 0.38);
  // A warm illuminated sign appears when a restaurant opens.
  const openSigns = shopPart(new THREE.BoxGeometry(1.46, 0.075, 0.065), basic('#ffffff'), 0.39, 0.61, true);

  // ---- Casitas (instanced): pizza-roof houses in the owner's colour ----
  const SLOTS = 5, HOUSES = SHOPS.length * SLOTS;
  const roofTex = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#ffcf2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9903a'; g.fillRect(0, h - 12, w, 12);
    g.fillStyle = '#d92a2a'; [[14, 22], [40, 38], [66, 20], [92, 36], [116, 18], [28, 8], [80, 6]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fill(); });
    g.fillStyle = '#2fa84a'; [[52, 12], [104, 8], [6, 40]].forEach(([x, y]) => g.fillRect(x, y, 7, 4));
  });
  const wallG = geo(new THREE.BoxGeometry(0.46, 0.5, 0.44)); wallG.translate(0, 0.25, 0);
  const roofG = geo(new THREE.ConeGeometry(0.36, 0.3, 4)); roofG.rotateY(Math.PI / 4); roofG.translate(0, 0.65, 0);
  const doorG = geo(new THREE.BoxGeometry(0.14, 0.24, 0.03)); doorG.translate(0, 0.12, 0.225);
  const wallM = new THREE.InstancedMesh(wallG, std('#ffffff', 0.6), HOUSES);
  const roofM = new THREE.InstancedMesh(roofG, std('#ffffff', 0.55, { map: roofTex }), HOUSES);
  const doorM = new THREE.InstancedMesh(doorG, std('#ffffff', 0.5), HOUSES);
  for (const im of [wallM, roofM, doorM]) { im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; world.add(im); }
  const houses = [];       // per slot: { s: scale now, to: target, v: spring velocity, base matrix parts }
  SHOPS.forEach((i, n) => {
    const [ix, iz] = inward(i), tx = -iz, tz = ix, p = plotPos(i), yaw = Math.atan2(ix, iz);
    for (let k = 0; k < SLOTS; k++) {
      const along = [-0.63, 0, 0.63, -0.32, 0.32][k], back = k > 2 ? 0.4 : 0;
      houses.push({ i, k, x: p.x + tx * along + ix * back, z: p.z + tz * along + iz * back, yaw, s: 0, to: 0, v: 0 });
      wallM.setColorAt(n * SLOTS + k, col.set('#ffffff'));
    }
  });
  function houseMatrix(n) {
    const h = houses[n], s = Math.max(0, h.s) * 1.32;
    m4.compose(v3.set(h.x, TOP, h.z), q4.setFromAxisAngle(UP, h.yaw), s3.set(s, s * (1 + (h.s - h.to) * 0.6), s));
    wallM.setMatrixAt(n, m4); roofM.setMatrixAt(n, m4); doorM.setMatrixAt(n, m4);
  }
  for (let n = 0; n < HOUSES; n++) houseMatrix(n);

  // ---- The PUMO emblem monument: golden emblem on a red sign, on a gold pedestal, with a glow ----
  const gold = std('#ffcf2e', 0.25, { metalness: 0.85, emissive: '#7a4a00', emissiveIntensity: 0.35 });
  const goldEmblem = canvasTex(256, 256, () => {});
  loadImg(`${ART}emblem.webp`, im => goldEmblem.userData.redraw((g, w) => {
    const k = Math.min(w / im.width, w / im.height) * 0.9, dw = im.width * k, dh = im.height * k;
    g.drawImage(im, (w - dw) / 2, (w - dh) / 2, dw, dh);
    g.globalCompositeOperation = 'source-in';
    const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#fff6b0'); gr.addColorStop(0.45, '#ffcf2e'); gr.addColorStop(1, '#e89a00');
    g.fillStyle = gr; g.fillRect(0, 0, w, w); g.globalCompositeOperation = 'source-over';
  }));
  const glowTex = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,225,120,.95)'); r.addColorStop(0.4, 'rgba(255,190,60,.4)'); r.addColorStop(1, 'rgba(255,170,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const glowM = track(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const monG = {
    base: geo(new THREE.CylinderGeometry(0.44, 0.52, 0.16, 20)), step: geo(new THREE.CylinderGeometry(0.3, 0.36, 0.12, 16)), pole: geo(new THREE.CylinderGeometry(0.07, 0.1, 0.4, 8)),
    disc: geo(new THREE.CylinderGeometry(0.52, 0.52, 0.09, 28)), ring: geo(new THREE.TorusGeometry(0.52, 0.05, 8, 28)), face: geo(new THREE.PlaneGeometry(0.82, 0.82)),
  };
  const signRed = std('#e3173e', 0.35), embM = basic('#ffffff', { map: goldEmblem, transparent: true, alphaTest: 0.35 });
  const monuments = {};    // lot index → { g, spin, s, to }
  function monument(i) {
    if (monuments[i]) return monuments[i];
    const g = new THREE.Group(); plotPos(i, g.position); g.scale.setScalar(0.001); g.visible = false;
    g.add(at(mesh(monG.base, gold), 0, 0.08, 0), at(mesh(monG.step, gold), 0, 0.22, 0), at(mesh(monG.pole, gold), 0, 0.46, 0));
    const spin = new THREE.Group(); at(spin, 0, 1.12, 0);
    const disc = mesh(monG.disc, signRed); disc.rotation.x = Math.PI / 2; spin.add(disc);
    spin.add(mesh(monG.ring, gold));
    const f1 = new THREE.Mesh(monG.face, embM); f1.position.z = 0.05; const f2 = new THREE.Mesh(monG.face, embM); f2.position.z = -0.05; f2.rotation.y = Math.PI; spin.add(f1, f2);
    const glow = new THREE.Sprite(glowM); glow.scale.setScalar(2.6); at(glow, 0, 1.1, 0);
    g.add(spin, glow); world.add(g);
    return (monuments[i] = { g, spin, glow, s: 0, to: 0, v: 0 });
  }

  // The PUMO logo painted on the plaza in the middle of the city.
  {
    const logoTex = canvasTex(768, 768, () => {});
    loadImg(`${HOME}emblem.webp`, im => logoTex.userData.redraw((g, w) => {
      const size = 486, scale = size / Math.max(im.width, im.height);
      g.drawImage(im, (w - im.width * scale) / 2, 35, im.width * scale, im.height * scale);
      g.fillStyle = '#d80e36'; g.beginPath(); g.roundRect(86, 535, 596, 160, 50); g.fill();
      g.fillStyle = '#fff'; g.font = '900 148px Arial, PumoIcons, sans-serif'; g.textAlign = 'center';
      g.fillText('PUMO', w / 2, 668);
    }));
    const logo = mesh(geo(new THREE.PlaneGeometry(4.5, 4.5)), std('#ffffff', 0.8, { map: logoTex, transparent: true, alphaTest: 0.3 }), false, true);
    logo.rotation.x = -Math.PI / 2; at(logo, 0, 0.205, 1.7); centre.add(logo);
  }
  // Highlight frame that flashes on a lot when something happens there.
  const hitM = basic('#ffe15a', { transparent: true, opacity: 0, depthWrite: false });
  const hitMesh = new THREE.Mesh(geo(new THREE.RingGeometry(0.98, 1.36, 4, 1)), hitM); hitMesh.rotation.x = -Math.PI / 2; hitMesh.rotation.z = Math.PI / 4; hitMesh.visible = false; world.add(hitMesh);
  // Reuse three fading frames so the last few hops show the direction of travel.
  const trailWhite = new THREE.Color(0xffffff);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const trail = Array.from({ length: 3 }, () => {
    const ring = new THREE.Mesh(hitMesh.geometry, basic('#ffffff', { transparent: true, depthWrite: false }));
    ring.rotation.copy(hitMesh.rotation); ring.visible = false; world.add(ring);
    return { ring, life: 0 };
  });
  function lightStep(i, color) {
    if (reducedMotion.matches) return;
    const frame = trail.shift(); trail.push(frame);
    frame.life = 1; frame.ring.visible = true;
    frame.ring.material.color.set(color).lerp(trailWhite, 0.4);
    frame.ring.position.set(tiles[i].x, TOP + 0.035, tiles[i].z);
  }
  let hitT = 0;
  function hit(i) { const t = tiles[i]; hitMesh.position.set(t.x, TOP + 0.02, t.z); hitMesh.visible = true; hitT = 1; }

  // =====================================================================================
  // Tokens: Pumo (same model as Pumo Pizzaiolo) and the four grumpy veggies
  // =====================================================================================
  const white = std('#ffffff', 0.15), ink = std('#1f1d3a', 0.2), mouthDark = std('#5a0f2a', 0.5);
  const PR = 0.78;
  function makePumo() {
    const pBody = new THREE.Group();
    const purple = track(new THREE.MeshPhysicalMaterial({ color: '#8a4dff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d6b8ff') }));
    pBody.add(mesh(geo(new THREE.SphereGeometry(PR, 40, 28)), purple));
    const onBody = (x, y, z, k = 1) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(PR * k);
    const eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.copy(onBody(sx * 0.36, 0.3, 0.86, 0.9)); e.lookAt(e.position.clone().multiplyScalar(2));
      const ball = mesh(geo(new THREE.SphereGeometry(0.27, 20, 16)), white, false, false); ball.scale.z = 0.62;
      const pupil = new THREE.Group(); pupil.position.z = 0.15;
      const pp = mesh(geo(new THREE.SphereGeometry(0.13, 16, 12)), ink, false, false); pp.scale.z = 0.5;
      const hl = new THREE.Mesh(geo(new THREE.SphereGeometry(0.035, 8, 6)), basic('#ffffff')); hl.position.set(0.04, 0.045, 0.055);
      pupil.add(pp, hl); e.add(ball, pupil);
      const brow = mesh(geo(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8)), ink, false, false); brow.rotation.z = Math.PI / 2 - sx * 0.14; brow.position.set(0, 0.33, 0.06); e.add(brow);
      pBody.add(e); eyes.push(e);
    }
    const mouth = new THREE.Group(); mouth.position.copy(onBody(0, -0.2, 1, 0.985)); mouth.lookAt(mouth.position.clone().multiplyScalar(2)); mouth.rotateX(-0.12);
    const mShape = new THREE.Shape(); mShape.moveTo(-0.24, 0); mShape.lineTo(0.24, 0); mShape.absellipse(0, 0, 0.24, 0.22, 0, Math.PI, true);
    const tongue = new THREE.Mesh(geo(new THREE.CircleGeometry(0.12, 16)), std('#ff6f8f', 0.5)); tongue.position.set(0, -0.15, 0.005); tongue.scale.y = 0.55;
    const teeth = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.3, 0.05)), white); teeth.position.set(0, -0.02, 0.006);
    mouth.add(new THREE.Mesh(geo(new THREE.ShapeGeometry(mShape, 16)), mouthDark), tongue, teeth); pBody.add(mouth);
    const cheekM = basic('#ff7bb0', { transparent: true, opacity: 0.45, depthWrite: false });
    for (const sx of [-1, 1]) { const c = new THREE.Mesh(geo(new THREE.CircleGeometry(0.11, 16)), cheekM); c.position.copy(onBody(sx * 0.62, -0.05, 0.72, 1.005)); c.lookAt(c.position.clone().multiplyScalar(2)); pBody.add(c); }
    const scarfM = std('#e3173e', 0.55);
    const scarf = mesh(geo(new THREE.TorusGeometry(0.6, 0.075, 10, 32)), scarfM); scarf.rotation.x = Math.PI / 2 + 0.12; scarf.position.y = -0.47; pBody.add(scarf);
    pBody.add(at(mesh(geo(new THREE.SphereGeometry(0.1, 12, 10)), scarfM), 0.28, -0.5, 0.55));
    const hatMat = track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#fff4e0') }));
    const hat = new THREE.Group(); hat.position.y = PR * 0.78; hat.rotation.z = -0.12; pBody.add(hat);
    hat.add(at(mesh(geo(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 24)), hatMat), 0, 0.12, 0));
    const puffG = geo(new THREE.SphereGeometry(0.27, 16, 12));
    [[0, 0.5, 0], [0.22, 0.42, 0.1], [-0.22, 0.42, 0.08], [0.06, 0.44, -0.22], [-0.1, 0.62, -0.05], [0.12, 0.6, 0.12]].forEach(([x, y, z]) => hat.add(at(mesh(puffG, hatMat), x, y, z)));
    const armG = geo(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12)), arms = [];
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * PR * 0.9, -0.1, 0.1);
      const a = mesh(armG, purple); a.position.set(sx * 0.16, -0.12, 0); a.rotation.z = sx * 0.9; piv.add(a);
      pBody.add(piv); arms.push({ piv, sx });
    }
    return { g: pBody, eyes, arms };
  }
  const eyeG = geo(new THREE.SphereGeometry(1, 16, 12)), browG = geo(new THREE.BoxGeometry(1, 0.22, 0.2));
  /** Grumpy veggie face: two eyes with angry brows and a small frown. Returns the eye groups (for blinking). */
  function face(parent, y, z, spread, r) {
    const eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * spread, y, z);
      const ball = mesh(eyeG, white, false, false); ball.scale.set(r, r * 1.1, r * 0.55);
      const pp = mesh(eyeG, ink, false, false); pp.scale.set(r * 0.46, r * 0.5, r * 0.25); pp.position.set(-sx * r * 0.14, -r * 0.08, r * 0.42);
      const brow = mesh(browG, ink, false, false); brow.scale.setScalar(r * 1.5); brow.rotation.z = sx * 0.42; brow.position.set(-sx * r * 0.05, r * 0.98, r * 0.5);
      e.add(ball, pp, brow); parent.add(e); eyes.push(e);
    }
    const m = mesh(eyeG, mouthDark, false, false); m.scale.set(r * 0.62, r * 0.3, r * 0.2); m.position.set(0, y - r * 1.75, z + r * 0.12); parent.add(m);
    return eyes;
  }
  function makeVeg(c) {
    const g = new THREE.Group(); let eyes = [];
    const armG = geo(new THREE.CapsuleGeometry(0.1, 0.2, 4, 8)), arms = [];
    const addArms = (m, x, y) => { for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * x, y, 0.05); const a = mesh(armG, m); a.position.set(sx * 0.14, -0.1, 0); a.rotation.z = sx * 0.9; piv.add(a); g.add(piv); arms.push({ piv, sx }); } };
    if (c === 'broccoli') {
      const stalk = std('#a5d955', 0.6), crown = std('#2e9e3f', 0.75, { flatShading: true });
      g.add(at(mesh(geo(new THREE.CylinderGeometry(0.44, 0.54, 1.1, 14)), stalk), 0, -0.23, 0));
      const fG = geo(new THREE.IcosahedronGeometry(0.44, 1));
      [[0, 0.95, 0, 1.25], [0.5, 0.62, 0.12, 1], [-0.5, 0.62, 0.1, 1], [0.22, 0.7, -0.42, 1], [-0.25, 0.68, -0.4, 1], [0.3, 0.6, 0.42, 0.85], [-0.32, 0.6, 0.42, 0.85], [0, 0.55, 0.5, 0.7]].forEach(([x, y, z, s]) => { const f = mesh(fG, crown); at(f, x, y, z); f.scale.setScalar(s); g.add(f); });
      eyes = face(g, -0.02, 0.45, 0.2, 0.2); addArms(stalk, 0.46, -0.25);
    } else if (c === 'carrot') {
      const body = std('#ff8a1c', 0.5), leaf = std('#36b24f', 0.7, { flatShading: true });
      g.add(at(mesh(geo(new THREE.CylinderGeometry(0.6, 0.16, 1.7, 16)), body), 0, 0.07, 0));
      const cap = mesh(geo(new THREE.SphereGeometry(0.6, 16, 10)), body); at(cap, 0, 0.92, 0); cap.scale.y = 0.4; g.add(cap);
      const lG = geo(new THREE.ConeGeometry(0.16, 0.7, 6));
      [[0, 0], [0.28, 0.5], [-0.28, -0.5], [0.1, 0.25], [-0.12, -0.22]].forEach(([x, rz], k) => { const l = mesh(lG, leaf); at(l, x, 1.38 - Math.abs(x) * 0.3, k > 2 ? -0.12 : 0.02); l.rotation.z = -rz; g.add(l); });
      eyes = face(g, 0.42, 0.5, 0.21, 0.19); addArms(body, 0.5, 0.1);
    } else if (c === 'eggplant') {
      const body = std('#7a35c9', 0.3), cap = std('#3fa348', 0.7, { flatShading: true });
      const b = mesh(geo(new THREE.SphereGeometry(0.74, 28, 20)), body); at(b, 0, 0.02, 0); b.scale.set(1, 1.08, 1); g.add(b);
      g.add(at(mesh(geo(new THREE.CylinderGeometry(0.12, 0.5, 0.26, 7)), cap), 0, 0.78, 0));
      const stem = mesh(geo(new THREE.CylinderGeometry(0.08, 0.11, 0.42, 7)), cap); at(stem, 0.06, 1.08, 0); stem.rotation.z = -0.25; g.add(stem);
      eyes = face(g, 0.2, 0.64, 0.24, 0.22); addArms(body, 0.7, -0.1);
    } else {
      const head = std('#fff6e2', 0.75, { flatShading: true }), leaf = std('#4fb34a', 0.7);
      g.add(at(mesh(geo(new THREE.IcosahedronGeometry(0.66, 2)), head), 0, 0.1, 0));
      const bG = geo(new THREE.IcosahedronGeometry(0.34, 1));
      [[0, 0.72, 0], [0.48, 0.5, 0.05], [-0.48, 0.5, 0.05], [0.25, 0.55, -0.4], [-0.25, 0.55, -0.4], [0.3, 0.6, 0.35], [-0.3, 0.6, 0.35], [0.6, 0.1, -0.1], [-0.6, 0.1, -0.1]].forEach(([x, y, z]) => g.add(at(mesh(bG, head), x, y, z)));
      const lG = geo(new THREE.SphereGeometry(0.42, 10, 8));
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.5, l = mesh(lG, leaf); at(l, Math.cos(a) * 0.62, -0.42, Math.sin(a) * 0.62); l.scale.set(0.75, 0.95, 0.2); l.rotation.y = -a + Math.PI / 2; l.rotation.x = -0.5; g.add(l); }
      eyes = face(g, 0.12, 0.6, 0.22, 0.2); addArms(leaf, 0.62, -0.3);
    }
    return { g, eyes, arms };
  }
  const TS = 0.56;                                  // token scale (model units → board units)
  const baseG = geo(new THREE.CylinderGeometry(0.44, 0.48, 0.07, 24));
  const toks = {};
  for (const c of Object.keys(CHARS)) {
    const m = c === 'pumo' ? makePumo() : makeVeg(c);
    const g = new THREE.Group(), sq = new THREE.Group();
    m.g.position.y = PR; sq.add(m.g); sq.scale.setScalar(TS); sq.position.y = 0.07;
    g.add(mesh(baseG, std(CHARS[c].col, 0.4)).translateY(0.035), sq); g.visible = false; world.add(g);
    toks[c] = { c, g, sq, eyes: m.eyes, arms: m.arms, pos: new THREE.Vector3(), tw: null, land: 0, cheer: 0, big: 1, bigTo: 1, blink: 1 + fx() * 3, ph: fx() * 6 };
  }
  const activeRing = new THREE.Mesh(geo(new THREE.TorusGeometry(0.58, 0.06, 8, 28)), basic('#ffe15a', { transparent: true, opacity: 0.9 })); activeRing.rotation.x = Math.PI / 2; activeRing.visible = false; world.add(activeRing);
  const nowS = () => performance.now() / 1000;
  /** Sends a token to a point: a hop (with squash and stretch) or a quick slide. */
  function tokTo(c, to, dur, hop = 0) { const t = toks[c]; t.tw = { from: t.pos.clone(), to: to.clone(), t0: nowS(), dur: Math.max(0.01, dur), hop }; }
  function tokSet(c, to) { const t = toks[c]; t.tw = null; t.pos.copy(to); }

  // ---- The die ----
  const DIE = 1.15, PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function drawDieFace(g, w, n) {
    g.fillStyle = '#fff8ec'; g.fillRect(0, 0, w, w);
    if (!PIPS[n]) { g.font = `bold 84px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e3173e'; g.fillText(String(n), w / 2, w / 2 + 4); return; }
    for (const k of PIPS[n]) { g.fillStyle = n === 1 ? '#e3173e' : '#1f1d3a'; g.beginPath(); g.arc(w * (0.24 + (k % 3) * 0.26), w * (0.24 + ((k / 3) | 0) * 0.26), n === 1 ? w * 0.17 : w * 0.095, 0, TAU); g.fill(); }
  }
  const DIE_FACES = [3, 4, 1, 6, 2, 5];           // BoxGeometry material order: +x −x +y −y +z −z
  const DIE_AXIS = { 3: [1, 0, 0], 4: [-1, 0, 0], 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1] };
  const dieTex = DIE_FACES.map(n => canvasTex(128, 128, (g, w) => drawDieFace(g, w, n)));
  const die = mesh(geo(new RoundedBoxGeometry(DIE, DIE, DIE, 4, 0.16)), dieTex.map(t => std('#ffffff', 0.35, { map: t })));
  die.visible = false; world.add(die);
  let dieA = null, dieTopCustom = false;
  /** Tumbles the die onto the plaza so that it comes to rest showing n. */
  function rollDie(n, dur) {
    let faceN = n;
    if (!DIE_AXIS[n]) { dieTex[2].userData.redraw((g, w) => drawDieFace(g, w, n)); dieTopCustom = true; faceN = 1; }
    else if (dieTopCustom) { dieTex[2].userData.redraw((g, w) => drawDieFace(g, w, 1)); dieTopCustom = false; }
    const a = fx() * TAU, r = fx() * 1.1, ex = Math.cos(a) * r, ez = 1.7 + Math.sin(a) * r;
    const qEnd = new THREE.Quaternion().setFromAxisAngle(UP, cam.yaw + (fx() - 0.5) * 0.9).multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...DIE_AXIS[faceN]), UP));
    dieA = { t0: nowS(), dur, from: new THREE.Vector3(ex - 3 + fx() * 6, 5.2, ez - 2.4), to: new THREE.Vector3(ex, 0.2 + DIE / 2, ez), qEnd, axis: new THREE.Vector3(fx() - 0.5, fx() - 0.5, fx() - 0.5).normalize(), A: 11 + fx() * 5, hits: 0 };
    die.visible = true;
  }
  function dieUpdate() {
    if (!dieA) return;
    const u = clamp((nowS() - dieA.t0) / dieA.dur), e = 1 - (1 - u) * (1 - u);
    die.position.lerpVectors(dieA.from, dieA.to, e);
    die.position.y = dieA.to.y + (dieA.from.y - dieA.to.y) * Math.pow(1 - u, 1.5) * Math.abs(Math.cos(u * 2.5 * Math.PI));
    die.quaternion.copy(dieA.qEnd).multiply(q4.setFromAxisAngle(dieA.axis, dieA.A * (1 - u) * (1 - u)));
    const hits = u >= 1 ? 3 : u >= 0.6 ? 2 : u >= 0.2 ? 1 : 0;
    if (hits > dieA.hits) { dieA.hits = hits; sfx.tick(); if (hits === 3) { burst(dieA.to, ['#ffffff', '#ffcf2e'], 8, 2.2); vib(25); } }
    if (u >= 1) dieA = null;
  }

  // ---- Particles (one instanced mesh): sparks, dust and confetti ----
  const PN = 300, partM = new THREE.InstancedMesh(geo(new THREE.BoxGeometry(0.12, 0.12, 0.03)), basic('#ffffff'), PN);
  partM.frustumCulled = false; partM.castShadow = false; world.add(partM);
  const parts = Array.from({ length: PN }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, rv: 0, g: 9, s: 1 }));
  let partNext = 0, rain = 0, rainAcc = 0;
  for (let k = 0; k < PN; k++) { partM.setMatrixAt(k, m4.makeScale(0, 0, 0)); partM.setColorAt(k, col.set('#fff')); }
  function spawn(p, color, vx, vy, vz, life, g = 9, s = 1) {
    const q = parts[partNext]; q.p.copy(p); q.v.set(vx, vy, vz); q.life = q.max = life; q.r = fx() * 6; q.rv = (fx() - 0.5) * 14; q.g = g; q.s = s;
    partM.setColorAt(partNext, col.set(color)); partM.instanceColor.needsUpdate = true; partNext = (partNext + 1) % PN;
  }
  /** A pop of coloured bits at a world point. */
  function burst(p, colors, n = 14, speed = 3.2) {
    if (document.hidden) return;
    for (let k = 0; k < n; k++) { const a = fx() * TAU, sp = speed * (0.4 + fx() * 0.8); spawn(tmpV.set(p.x, p.y + 0.3, p.z), colors[k % colors.length], Math.cos(a) * sp, 2.5 + fx() * 3.5, Math.sin(a) * sp, 0.7 + fx() * 0.5); }
  }
  const CONF = ['#ffcf2e', '#e3173e', '#36b24f', '#8a4dff', '#5fb8e8', '#ff8a1c', '#ffffff'];
  function partsUpdate(dt) {
    if (rain > 0) {
      rain -= dt; rainAcc += dt * 70;
      while (rainAcc > 1) { rainAcc--; spawn(tmpV.set((fx() - 0.5) * 11, 8 + fx() * 3, (fx() - 0.5) * 7), CONF[(fx() * CONF.length) | 0], (fx() - 0.5) * 1.5, -1 - fx() * 1.5, (fx() - 0.5) * 1.5, 3.2, 1.6, 1.5); }
    }
    let any = false;
    for (let k = 0; k < PN; k++) {
      const q = parts[k]; if (q.life <= 0) continue; any = true;
      q.life -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); q.r += q.rv * dt;
      if (q.p.y < TOP) { q.p.y = TOP; q.v.set(0, 0, 0); q.rv = 0; }
      const s = q.life <= 0 ? 0 : q.s * Math.min(1, q.life / 0.25);
      partM.setMatrixAt(k, m4.compose(q.p, q4.setFromAxisAngle(v3.set(0.5, 0.7, 0.3).normalize(), q.r), s3.set(s, s, s)));
    }
    if (any) partM.instanceMatrix.needsUpdate = true;
  }

  // ---- Podium (built when a game ends) ----
  let podium = null;
  const POD = [[0, 1.5, '#ffcf2e'], [-2.1, 1.05, '#cfd6e6'], [2.1, 0.72, '#e09a5a'], [4, 0.42, '#b9a4ff']];
  function buildPodium() {
    if (podium) return podium;
    podium = new THREE.Group(); podium.visible = false; world.add(podium);
    POD.forEach(([x, h, c], k) => {
      podium.add(at(mesh(geo(new THREE.CylinderGeometry(0.95, 1.02, h, 28)), std(c, 0.35, { metalness: k < 3 ? 0.5 : 0 })), x, 0.15 + h / 2, 0.4));
      const t = canvasTex(64, 64, (g, w) => { g.font = `bold 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1f1d3a'; g.fillText(String(k + 1), w / 2, w / 2 + 3); });
      const n = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.5, 0.5)), basic('#ffffff', { map: t, transparent: true })); at(n, x, 0.15 + h * 0.55, 0.4 + 1.03); podium.add(n);
    });
    return podium;
  }

  // =====================================================================================
  // Camera: overview that fits the free part of the screen, gentle follow, orbit and zoom
  // =====================================================================================
  const fitCam = new THREE.PerspectiveCamera(), ORIGIN = new THREE.Vector3(0, 0.3, 0);
  const FIT_PTS = []; for (const x of [-7.75, 7.75]) for (const z of [-7.75, 7.75]) for (const y of [0, 1.9]) FIT_PTS.push(new THREE.Vector3(x, y, z));
  function placeCam(c, tgt, yaw, pitch, dist) {
    const p = pitch * Math.PI / 180;
    c.position.set(tgt.x + Math.sin(yaw) * Math.cos(p) * dist, tgt.y + Math.sin(p) * dist, tgt.z + Math.cos(yaw) * Math.cos(p) * dist);
    c.lookAt(tgt); c.updateMatrixWorld();
  }
  function measureInsets() {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    const ins = { l: 0, r: 0, t: 0, b: 0 }, W = r.width, H = r.height;
    root.querySelectorAll('.scr.on .inset, .modal.on .inset').forEach(el => {
      const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return;
      const x0 = b.left - r.left, y0 = b.top - r.top;
      if (b.width > W * 0.7) { if (y0 + b.height / 2 < H / 2) ins.t = Math.max(ins.t, y0 + b.height); else ins.b = Math.max(ins.b, H - y0); }
      else if (x0 + b.width / 2 < W / 2) ins.l = Math.max(ins.l, x0 + b.width); else ins.r = Math.max(ins.r, W - x0);
    });
    if (W - ins.l - ins.r < 140) ins.l = ins.r = 0;
    if (H - ins.t - ins.b < 140) ins.t = ins.b = 0;
    const key = [W, H, ins.l, ins.r, ins.t, ins.b].map(Math.round).join(',');
    if (key !== cam.key) { cam.key = key; cam.W = W; cam.H = H; cam.ins = ins; cam.dirty = true; }
  }
  const basePitch = () => clamp(tune.camera_pitch + (cam.H > cam.W ? 8 : 0) + cam.pitch, 24, 86);
  /** Finds the distance (and screen centre) at which the whole board fits the free rectangle. */
  function computeFit(yaw) {
    const { W, H, ins } = cam, pad = 6 + Math.min(W, H) * 0.015;
    const x0 = ins.l + pad, x1 = W - ins.r - pad, y0 = ins.t + pad, y1 = H - ins.b - pad;
    let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, best = 40;
    fitCam.fov = camera.fov; fitCam.aspect = W / H; fitCam.near = 0.5; fitCam.far = 400;
    for (let pass = 0; pass < 3; pass++) {
      fitCam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); fitCam.updateProjectionMatrix();
      let lo = 6, hi = 220, box = null;
      const test = d => {
        placeCam(fitCam, ORIGIN, yaw, basePitch(), d);
        let a = 1e9, b = -1e9, c = 1e9, e = -1e9;
        for (const p of FIT_PTS) { tmpV.copy(p).project(fitCam); const sx = (tmpV.x + 1) / 2 * W, sy = (1 - tmpV.y) / 2 * H; a = Math.min(a, sx); b = Math.max(b, sx); c = Math.min(c, sy); e = Math.max(e, sy); }
        box = [a, b, c, e]; return a >= x0 && b <= x1 && c >= y0 && e <= y1;
      };
      for (let k = 0; k < 20; k++) { const mid = (lo + hi) / 2; if (test(mid)) hi = mid; else lo = mid; }
      test(hi); best = hi;
      cx += (x0 + x1) / 2 - (box[0] + box[1]) / 2; cy += (y0 + y1) / 2 - (box[2] + box[3]) / 2;
    }
    cam.fit = best; cam.cxT = cx; cam.cyT = cy;
  }
  let lastYawFit = 9, lastPitchFit = 0;
  function cameraUpdate(dt, time) {
    let yaw = cam.yaw;
    if (screen !== 'game') yaw += Math.sin(time * 0.18) * 0.55;
    else if (podiumOn) yaw += Math.sin(time * 0.5) * 0.3;
    if (cam.dirty || Math.abs(yaw - lastYawFit) > 0.01 || lastPitchFit !== basePitch()) { computeFit(yaw); lastYawFit = yaw; lastPitchFit = basePitch(); cam.dirty = false; }
    const follow = screen === 'game' && cam.focus && (cam.mode === 'auto' || podiumOn);
    const k = podiumOn ? 0.62 : follow ? tune.camera_follow_zoom : 1;
    const dist = cam.fit * k * cam.zoom;
    if (follow) tmpV2.copy(ORIGIN).lerp(cam.focus, podiumOn ? 1 : tune.camera_follow_pull); else tmpV2.copy(ORIGIN);
    const s = cam.snap ? 1 : 1 - Math.exp(-3.2 * dt);
    cam.tgt.lerp(tmpV2, s); cam.dist = lerp(cam.dist, dist, s);
    cam.cx = lerp(cam.cx, cam.cxT, cam.snap ? 1 : 1 - Math.exp(-6 * dt)); cam.cy = lerp(cam.cy, cam.cyT, cam.snap ? 1 : 1 - Math.exp(-6 * dt));
    cam.snap = false;
    camera.aspect = cam.W / cam.H;
    camera.setViewOffset(cam.W, cam.H, cam.W / 2 - cam.cx, cam.H / 2 - cam.cy, cam.W, cam.H);
    camera.updateProjectionMatrix();
    placeCam(camera, cam.tgt, yaw, basePitch(), cam.dist);
    scene.fog.near = cam.dist + 16; scene.fog.far = cam.dist + 80;
    cam.yawNow = yaw;
  }
  /** World point → pixels inside root. */
  function toScreen(p) { const v = tmpV.copy(p).project(camera); return { x: (v.x + 1) / 2 * cam.W, y: (1 - v.y) / 2 * cam.H }; }

  // =====================================================================================
  // View state: what is on screen right now (the rules may already be a few events ahead)
  // =====================================================================================
  let V = null, RUN = 0, paused = false, pending = null, podiumOn = false, speed = 1, helpBack = 'title';
  const STOP = { stop: true };
  const snap = G => ({ coins: G.players.map(p => p.coins), pos: G.players.map(p => p.pos), skip: G.players.map(p => p.skip), owner: G.owner.slice(), tops: G.tops.slice(), turn: G.turn, round: G.round, day: G.day, asked: G.ask ? G.ask.p : G.turn });
  const pl = i => L.G.players[i];
  /** The seat this tablet plays: Pumo (0) alone or as host, Brócoli (1) when it joined a room. */
  const me = () => (NET ? NET.seat : 0);
  const mine = i => (NET ? i === NET.seat : pl(i).human);
  const pcol = i => CHARS[pl(i).c].col;
  /** Waits s seconds of game time (shorter in fast mode, frozen while paused). Rejects when the game is left. */
  const wait = s => { const my = RUN; return new Promise((res, rej) => { const tick = () => { if (my !== RUN || dead) return rej(STOP); if (paused) { later(tick, 120); return; } res(); }; later(tick, Math.max(0, s) * 1000 / speed); }); };

  /** Shows on lot i what V says: casitas in the owner's colour, or the emblem monument. pop animates the change. */
  function setLot(i, pop) {
    const n = SHOPS.indexOf(i); if (n < 0 || !V) return;
    openSigns.setColorAt(n, col.set(V.owner[i] < 0 ? '#733137' : '#fff49b'));
    openSigns.instanceColor.needsUpdate = true;
    const o = V.owner[i], emblem = o >= 0 && V.tops[i] >= tune.max_toppings, count = o < 0 || emblem ? 0 : Math.min(SLOTS, V.tops[i] + 1);
    for (let k = 0; k < SLOTS; k++) {
      const h = houses[n * SLOTS + k]; h.to = k < count ? 1 : 0;
      if (!pop) { h.s = h.to; h.v = 0; }
      if (o >= 0) wallM.setColorAt(n * SLOTS + k, col.set(pcol(o)));
      houseMatrix(n * SLOTS + k);
    }
    wallM.instanceColor.needsUpdate = true; wallM.instanceMatrix.needsUpdate = roofM.instanceMatrix.needsUpdate = doorM.instanceMatrix.needsUpdate = true;
    if (emblem || monuments[i]) { const m = monument(i); m.to = emblem ? 1 : 0; if (!pop) { m.s = m.to; m.v = 0; } m.g.visible = m.s > 0.002 || m.to > 0; m.g.scale.setScalar(Math.max(0.001, m.s)); }
    const t = tiles[i]; t.rimMesh.visible = t.plotMesh.visible = o >= 0; if (o >= 0) t.rimMesh.material = t.plotMesh.material = ownerMat[pl(o).c];
  }
  function lotsUpdate(dt) {
    let any = false;
    for (let n = 0; n < HOUSES; n++) {
      const h = houses[n]; if (h.s === h.to && !h.v) continue;
      h.v += ((h.to - h.s) * 190 - h.v * 15) * dt; h.s += h.v * dt;
      if (Math.abs(h.to - h.s) < 0.003 && Math.abs(h.v) < 0.05) { h.s = h.to; h.v = 0; }
      houseMatrix(n); any = true;
    }
    if (any) wallM.instanceMatrix.needsUpdate = roofM.instanceMatrix.needsUpdate = doorM.instanceMatrix.needsUpdate = true;
    for (const i in monuments) {
      const m = monuments[i]; if (!m.g.visible) continue;
      if (m.s !== m.to || m.v) { m.v += ((m.to - m.s) * 90 - m.v * 9) * dt; m.s += m.v * dt; if (Math.abs(m.to - m.s) < 0.003 && Math.abs(m.v) < 0.05) { m.s = m.to; m.v = 0; } m.g.scale.setScalar(Math.max(0.001, m.s)); if (m.to === 0 && m.s <= 0.01) m.g.visible = false; }
      m.spin.rotation.y += dt * 1.1;
    }
  }
  /** Puts every resting token on its space (side by side when they share it). */
  function arrange(slide = true, skip = -1) {
    if (!V || podiumOn) return;
    const groups = {};
    L.G.players.forEach(p => (groups[V.pos[p.i]] = groups[V.pos[p.i]] || []).push(p));
    for (const [pos, ps] of Object.entries(groups)) ps.forEach((p, k) => {
      if (p.i === skip) return;
      const to = spot(+pos, k, ps.length, v3);
      if (slide && toks[p.c].pos.distanceTo(to) > 0.02) tokTo(p.c, to, 0.25 / speed); else if (!slide) tokSet(p.c, to);
    });
  }
  function tokensUpdate(dt, time) {
    const t0 = nowS(), G = L.G;
    for (const c in toks) {
      const t = toks[c]; if (!t.g.visible) continue;
      let y = 0, sy = 1;
      if (t.tw) {
        const u = clamp((t0 - t.tw.t0) / t.tw.dur);
        t.pos.lerpVectors(t.tw.from, t.tw.to, u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
        if (t.tw.hop) { y = Math.sin(u * Math.PI) * t.tw.hop; sy = 1 + Math.sin(u * Math.PI) * 0.2 - (u < 0.12 ? (0.12 - u) * 1.6 : 0); }
        if (u >= 1) { if (t.tw.hop) t.land = 0.16; t.tw = null; }
      } else if (t.land > 0) { t.land -= dt; sy = 1 - Math.sin((1 - t.land / 0.16) * Math.PI) * 0.26; }
      const active = G && V && screen === 'game' && !podiumOn && pl(V.asked) && pl(V.asked).c === c;
      if (!t.tw && t.land <= 0) {
        if (t.cheer > 0) { t.cheer -= dt; y = Math.abs(Math.sin(time * 9 + t.ph)) * 0.55; sy = 1 + Math.cos(time * 18 + t.ph * 2) * 0.07; }
        else if (active) { y = Math.abs(Math.sin(time * 4.2)) * 0.16; sy = 1 + Math.cos(time * 8.4) * 0.04; }
        else sy = 1 + Math.sin(time * 2.2 + t.ph) * 0.02;
      }
      t.big = lerp(t.big, t.bigTo, 1 - Math.exp(-5 * dt));
      t.g.position.set(t.pos.x, t.pos.y + y, t.pos.z); t.g.scale.setScalar(t.big); t.g.rotation.y = cam.yawNow || 0;
      t.sq.scale.set(TS / Math.sqrt(sy), TS * sy, TS / Math.sqrt(sy));
      t.sq.rotation.x = -clamp((basePitch() - 25) / 60) * 0.8;   // lean back so the face looks at a high camera
      t.blink -= dt; const bl = t.blink < 0 ? 0.12 : 1; if (t.blink < -0.12) t.blink = 1.8 + fx() * 3.2;
      for (const e of t.eyes) e.scale.y = bl;
      for (const a of t.arms) a.piv.rotation.z = lerp(a.piv.rotation.z, t.cheer > 0 || (t.tw && t.tw.hop) ? a.sx * (2.2 + Math.sin(time * 12 + a.sx) * 0.3) : a.sx * (-0.3 + Math.sin(time * 2 + a.sx + t.ph) * 0.08), 1 - Math.exp(-10 * dt));
      if (active) { activeRing.visible = true; activeRing.position.set(t.pos.x, t.pos.y + 0.05, t.pos.z); activeRing.scale.setScalar(t.big * (1 + Math.sin(time * 5) * 0.08)); }
    }
    if (!(G && V && screen === 'game' && !podiumOn)) activeRing.visible = false;
  }
  /** Characters lined up on the plaza behind the title card, Pumo in front. */
  function titlePose() {
    podiumOn = false; if (podium) podium.visible = false; fountain.visible = deck.visible = true; die.visible = false; dieA = null; rain = 0; cam.focus = null;
    Object.keys(CHARS).forEach((c, k) => {
      const t = toks[c]; t.g.visible = true; t.cheer = 0;
      if (c === 'pumo') { tokSet(c, v3.set(0, TOP + 0.06, 2.3)); t.big = t.bigTo = 2.1; }
      else { tokSet(c, v3.set([-3.1, -1.6, 1.6, 3.1][k - 1], TOP + 0.06, [1.3, 0.3, 0.3, 1.3][k - 1])); t.big = t.bigTo = 1.45; }
    });
    for (const i of SHOPS) { if (V) { V.owner[i] = -1; V.tops[i] = 0; } }
    if (V) for (const i of SHOPS) setLot(i, false);
    V = null;
  }

  // =====================================================================================
  // UI helpers
  // =====================================================================================
  let announceTurn = true;
  function say(t, s = '') { E.msgT.textContent = t; E.msgS.innerHTML = s; }
  function setWho(i) {
    const p = pl(i); if (!p) return;
    E.who.querySelector('img').src = charImg(p.c); E.panel.style.setProperty('--pc', CHARS[p.c].col);
    if (V) V.asked = i;
    E.players.querySelectorAll('.pl').forEach(el => el.classList.toggle('cur', +el.dataset.p === i));
  }
  const bldText = n => n >= tune.max_toppings ? 'símbolo PUMO' : n === 0 ? '1 casita' : `${n + 1} casitas`;
  function restaurantTitle(sp) {
    const b = BARRIOS[sp.g];
    return `<div class="restaurant"><b>${sp.name}</b><small>${b.name}</small><strong>\uE674 ${b.dish}</strong></div>`;
  }
  function showDeal(i, lines) {
    const sp = SPACES[i], b = BARRIOS[sp.g];
    E.deal.innerHTML = `<div class="dl" style="--gc:${b.col}"><img src="${ingImg(sp.g)}" alt="">${restaurantTitle(sp)}<div class="ln">${lines.map(l => `<span>${l}</span>`).join('')}</div></div>`;
  }
  function clearDeal() { E.deal.innerHTML = ''; E.tip.textContent = ''; }
  /** Shows buttons in the panel and waits for the tap. opts: { k, label, cls, hint }. */
  function choose(list) {
    return new Promise(res => {
      pending = res;
      E.acts.innerHTML = list.map(o => `<button class="btn ${o.cls || ''}${o.hint ? ' hint' : ''}" data-ch="${o.k}">${o.label}</button>`).join('');
    });
  }
  let bannerT = 0;
  function banner(html, ms = 1700, cls = '') { E.banner.className = 'banner on ' + cls; E.banner.innerHTML = html; clearTimeout(bannerT); timers.delete(bannerT); bannerT = later(() => E.banner.classList.remove('on'), ms); }
  let toastT = 0;
  function toast(text, ms = 1600) { E.toast.textContent = text; E.toast.classList.add('on'); clearTimeout(toastT); timers.delete(toastT); toastT = later(() => E.toast.classList.remove('on'), ms); }
  /** Floating text over a world point. */
  function floatAt(p, text, cls = '') {
    if (document.hidden) return;
    const s = toScreen(tmpV2.copy(p).setY(p.y + 1.3)), f = document.createElement('div');
    f.className = 'float ' + cls; f.innerHTML = text; f.style.left = s.x + 'px'; f.style.top = s.y + 'px';
    E.fx.appendChild(f); later(() => f.remove(), 1500);
  }
  const chipPt = i => { const el = E.players.querySelector(`.pl[data-p="${i}"]`); if (!el) return null; const b = el.getBoundingClientRect(), r = root.getBoundingClientRect(); return { x: b.left - r.left + Math.min(26, b.width / 2), y: b.top - r.top + b.height / 2 }; };
  const tokPt = i => toScreen(tmpV2.copy(toks[pl(i).c].pos).setY(1));
  /** Coins that fly across the screen from a to b ({x, y} in px). */
  function flyCoins(a, b, n = 4) {
    if (!a || !b || document.hidden) return;
    for (let k = 0; k < n; k++) {
      const c = document.createElement('i'); c.className = 'coin fly'; c.style.left = a.x + (fx() - 0.5) * 16 + 'px'; c.style.top = a.y + (fx() - 0.5) * 16 + 'px';
      E.fx.appendChild(c);
      later(() => { c.style.transform = `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(.8)`; c.style.opacity = '0.2'; }, 30 + k * 70);
      later(() => c.remove(), 800 + k * 70);
    }
  }
  function bumpChip(i) { const el = E.players.querySelector(`.pl[data-p="${i}"]`); if (el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }

  // ---- Modal ----
  let modalRes = null, modalClick = null;
  /** Opens the modal. btns: [{ k, label, cls }]. Resolves with the key of the button tapped (data-m). */
  function modal(html, btns, cls = '') {
    E.box.className = 'box ' + cls; E.modal.className = 'modal on ' + (cls.includes('end') ? 'docked' : '');
    E.box.innerHTML = html + (btns && btns.length ? `<div class="row">${btns.map(b => `<button class="btn ${b.cls || ''}" data-m="${b.k}">${b.label}</button>`).join('')}</div>` : '');
    E.box.scrollTop = 0; modalClick = null; cam.key = '';
    return new Promise(res => { modalRes = res; });
  }
  function closeModal() { E.modal.className = 'modal'; modalRes = null; modalClick = null; cam.key = ''; }
  const modalOpen = () => E.modal.classList.contains('on');

  // ---- HUD ----
  function renderHUD() {
    const G = L.G; if (!G || !V) return;
    if (E.players.children.length !== G.players.length || E.players.dataset.k !== G.players.map(p => p.c).join()) {
      E.players.dataset.k = G.players.map(p => p.c).join();
      E.players.className = 'players n' + G.players.length;
      E.players.innerHTML = G.players.map(p => `<button class="pl" data-p="${p.i}" style="--pc:${CHARS[p.c].col}"><span class="seat"><img src="${charImg(p.c)}" alt="">${p.i === me() ? 'Tú' : p.human ? 'Amigo' : 'Compu'}</span>
        <span class="t"><span class="n">${esc(p.name)}</span><span class="m"><span class="coin"></span><b class="v"></b></span><span class="s"></span></span></button>`).join('');
    }
    G.players.forEach(p => {
      const el = E.players.querySelector(`.pl[data-p="${p.i}"]`), v = el.querySelector('.v');
      if (v.textContent !== String(V.coins[p.i])) v.textContent = V.coins[p.i];
      const n = V.owner.reduce((s, o) => s + (o === p.i), 0);
      el.querySelector('.s').textContent = `\uE674 ${n}` + (V.skip[p.i] ? ' · \uE66B' : '');
      el.classList.toggle('cur', p.i === V.asked);
    });
    const d = dayText(V.day, tune);
    E.day.querySelector('.rd').textContent = `PUMO · Ronda ${Math.min(V.round, G.rounds)}/${G.rounds}`;
    E.day.querySelector('.dy').textContent = V.day ? `${d.em} ${d.t}` : '';
  }
  function syncView(pop = false) {
    V = snap(L.G);
    for (const i of SHOPS) setLot(i, pop);
    arrange(true); renderHUD();
  }

  // ---- Info cards ----
  function lotCard(i) {
    const G = L.G, sp = SPACES[i], b = BARRIOS[sp.g], o = V.owner[i], full = o >= 0 && LOTS_OF[sp.g].every(j => V.owner[j] === o), day = L.isDayBarrio(sp.g);
    const rows = Array.from({ length: tune.max_toppings + 1 }, (_, n) => `<tr class="${o >= 0 && V.tops[i] === n ? 'on' : ''}"><td>${n >= tune.max_toppings ? `<img src="${ART}emblem.webp" alt=""> Símbolo PUMO` : `${HOUSE_SVG(o >= 0 ? pcol(o) : '#8a4dff', 16).repeat(n + 1)}`}</td><td>${coin(L.rentWith(i, n, full, day))}</td></tr>`).join('');
    return `<div class="lotcard" style="--gc:${b.col}"><div class="hd"><img src="${ingImg(sp.g)}" alt="">${restaurantTitle(sp)}</div>
      <div class="bd"><p class="own">${o < 0 ? `Libre · precio ${coin(L.buyPrice(i))}` : `<img src="${charImg(pl(o).c)}" alt=""> De <b>${esc(pl(o).name)}</b> · tiene ${bldText(V.tops[i])}`}</p>
      <table><tr><th>Con…</th><th>Cobra</th></tr>${rows}</table>
      <p class="sm">Cada casita cuesta ${coin(L.buildCost(i))}. ${full ? `<b>Barrio completo: ya cobra ×${tune.barrio_rent_mult}.</b>` : `Con las 3 del barrio cobra ×${tune.barrio_rent_mult}.`}${day ? ` <b>Hoy cobra ×${tune.event_rent_mult} por el evento del día.</b>` : ''}</p></div></div>`;
  }
  function openInfo(i) {
    if (!L.G || !V || modalOpen() || screen !== 'game' || podiumOn) return;
    const sp = SPACES[i]; sfx.click(); hit(i);
    if (sp.kind === 'shop') { modal(lotCard(i), [{ k: 'ok', label: 'Cerrar', cls: 'ghost' }], 'info'); return; }
    const tx = { start: `Cada vez que pasas por aquí cobras ${coin(L.startBonus())}.`, park: 'Un descanso: aquí no pasa nada.', party: `Cada jugador te regala ${coin(tune.party_gift)}.`, jam: `Pierdes ${tune.jam_turns} turno${tune.jam_turns === 1 ? '' : 's'} esperando al repartidor.`, chef: 'Sacas una de las 24 cartas: premio… o lío.' }[sp.kind];
    modal(`<h3>${sp.name}</h3><p>${tx}</p>`, [{ k: 'ok', label: 'Cerrar', cls: 'ghost' }], 'info');
  }
  function openPlayer(i) {
    if (!L.G || !V || modalOpen() || podiumOn) return;
    const p = pl(i), lots = SHOPS.filter(j => V.owner[j] === i); sfx.click();
    modal(`<div class="pcard" style="--pc:${CHARS[p.c].col}"><img src="${charImg(p.c)}" alt=""><div><h3>${esc(p.name)} · ${i === me() ? "Tú" : p.human ? "Amigo" : "Compu"}</h3><p>Monedas ${coin(V.coins[i])} · Patrimonio ${coin(L.worth(i))}</p></div></div>
      <div class="lots">${lots.length ? lots.map(j => `<div class="lot" style="--gc:${BARRIOS[SPACES[j].g].col}"><img src="${ingImg(SPACES[j].g)}" alt=""><span>${SPACES[j].name}<small>${bldText(V.tops[j])} · cobra ${L.rent(j)}</small></span></div>`).join('') : '<p class="sm">Todavía no tiene pizzerías.</p>'}</div>`, [{ k: 'ok', label: 'Cerrar', cls: 'ghost' }], 'info');
  }

  // ---- Trade builder ----
  /** Lets the human (player pi) compose an offer. Resolves with { to, give, get, coins } or null. */
  function openTrade(pi) {
    const G = L.G, rivals = G.players.filter(q => q.i !== pi);
    const T = { to: (rivals.find(q => L.lotsOf(q.i).length) || rivals[0]).i, give: [], get: [], coins: 0 };
    const lotBtn = (j, kind, onSet) => `<button class="lot${onSet.includes(j) ? ' on' : ''}" data-t="${kind}" data-v="${j}" style="--gc:${BARRIOS[SPACES[j].g].col}"><img src="${ingImg(SPACES[j].g)}" alt=""><span>${SPACES[j].name}<small>${bldText(G.tops[j])}</small></span></button>`;
    const draw = () => {
      const me = pl(pi), q = pl(T.to), mine = L.lotsOf(pi), theirs = L.lotsOf(T.to);
      T.coins = clamp(T.coins, -q.coins, me.coins);
      const o = { from: pi, to: T.to, give: T.give, get: T.get, coins: T.coins }, ok = L.validTrade(o), j = ok ? L.judgeTrade(o) : null;
      const hint = !ok ? 'Toca una pizzería para darla o pedirla.' : q.human ? `${esc(q.name)} decidirá si acepta.` : j.ok ? `\uE692 A ${esc(q.name)} le gusta este trato.` : `\uE654 ${esc(q.name)} quiere más${j.extra && j.canPay ? `: unas ${j.extra} monedas más` : ''}.`;
      E.box.innerHTML = `<h3>\uE653 Proponer un cambio</h3>
        <div class="tr-who">${rivals.map(r => `<button class="pchip${r.i === T.to ? ' on' : ''}" data-t="to" data-v="${r.i}" style="--pc:${CHARS[r.c].col}"><img src="${charImg(r.c)}" alt=""><span>${esc(r.name)}</span></button>`).join('')}</div>
        <div class="tr-cols"><div><h4>Tú das</h4>${mine.length ? mine.map(x => lotBtn(x, 'give', T.give)).join('') : '<p class="sm">No tienes pizzerías.</p>'}</div>
        <div><h4>Tú recibes</h4>${theirs.length ? theirs.map(x => lotBtn(x, 'get', T.get)).join('') : '<p class="sm">No tiene pizzerías.</p>'}</div></div>
        <div class="tr-coins"><button class="btn ghost sm" data-t="c" data-v="-50" aria-label="Pedir 50 monedas">−50</button><button class="btn ghost sm" data-t="c" data-v="-10" aria-label="Pedir 10 monedas">−10</button><div class="tc">${T.coins > 0 ? `Tú pagas ${coin(T.coins)}` : T.coins < 0 ? `Tú recibes ${coin(-T.coins)}` : 'Sin monedas'}</div><button class="btn ghost sm" data-t="c" data-v="10" aria-label="Dar 10 monedas">+10</button><button class="btn ghost sm" data-t="c" data-v="50" aria-label="Dar 50 monedas">+50</button></div>
        <p class="tr-hint${j && j.ok ? ' ok' : ''}">${hint}</p>
        <div class="row"><button class="btn ghost" data-m="cancel">Cancelar</button><button class="btn go" data-m="ok"${ok ? '' : ' disabled'}>Proponer</button></div>`;
    };
    const pr = modal('', null, 'trade'); draw();
    modalClick = el => {
      const k = el.dataset.t, v = +el.dataset.v;
      if (k === 'to') { T.to = v; T.get = []; }
      else if (k === 'give' || k === 'get') { const a = T[k], n = a.indexOf(v); if (n >= 0) a.splice(n, 1); else a.push(v); }
      else if (k === 'c') T.coins += v;
      sfx.click(); draw();
    };
    return pr.then(k => (k === 'ok' ? { to: T.to, give: T.give, get: T.get, coins: T.coins } : null));
  }
  const offerHtml = (o, you) => {
    const list = a => a.length ? a.map(j => `<div class="lot on" style="--gc:${BARRIOS[SPACES[j].g].col}"><img src="${ingImg(SPACES[j].g)}" alt=""><span>${SPACES[j].name}<small>${bldText(L.G.tops[j])}</small></span></div>`).join('') : '';
    const gives = list(o.give) + (o.coins > 0 ? `<div class="lot on coins">${coin(o.coins)}</div>` : ''), wants = list(o.get) + (o.coins < 0 ? `<div class="lot on coins">${coin(-o.coins)}</div>` : '');
    return `<div class="tr-cols"><div><h4>${you ? 'Te da' : 'Da'}</h4>${gives || '<p class="sm">Nada</p>'}</div><div><h4>${you ? 'Te pide' : 'Pide'}</h4>${wants || '<p class="sm">Nada</p>'}</div></div>`;
  };

  // =====================================================================================
  // Playing back what the rules decided, one event at a time
  // =====================================================================================
  const lotP = (i, out = new THREE.Vector3()) => out.set(tiles[i].x, TOP, tiles[i].z);
  let cardA = null;
  function celebrateBarrio(g, name) {
    LOTS_OF[g].forEach(j => { hit(j); burst(plotPos(j, v3), [BARRIOS[g].col, '#ffe15a'], 10); });
    sfx.win(); banner(`<b>¡Barrio completo!</b><span>${esc(name)} cobra ×${tune.barrio_rent_mult} en el ${BARRIOS[g].name}</span>`, 1900);
  }
  /** Shows one event: moves the 3D pieces, updates the HUD numbers, speaks, and waits the right time. */
  async function play(e) {
    const G = L.G, nm = i => esc(pl(i).name), T = i => toks[pl(i).c];
    switch (e.t) {
      case 'day': {
        V.day = e.day; V.round = e.round; renderHUD();
        const d = dayText(e.day, tune);
        say(`Ronda ${e.round}: ${d.t}`, d.d); sfx.day(); cam.focus = null;
        banner(`<i>${d.em}</i><b>${d.t}</b><span>${d.d}</span>`, 2100, 'day');
        if (e.day.id === 'barrio') LOTS_OF[e.day.g].forEach(j => { hit(j); burst(plotPos(j, v3), [BARRIOS[e.day.g].col, '#ffffff'], 8); });
        await wait(e.round === 1 ? 1.3 : 1.9); break;
      }
      case 'turn': {
        announceTurn = true;
        V.turn = e.p; V.round = e.round; setWho(e.p); renderHUD(); clearDeal();
        cam.focus = T(e.p).pos;
        say(`Turno de ${pl(e.p).name}`, mine(e.p) ? 'Turno en este dispositivo' : pl(e.p).human ? 'Juega en la otra tableta' : 'La compu está jugando…');
        await wait(0.25); break;
      }
      case 'skip': V.skip[e.p] = Math.max(0, V.skip[e.p] - 1); renderHUD(); say(`${pl(e.p).name} sigue en el atasco`, 'Pierde este turno. \uE66B'); floatAt(T(e.p).pos, '\uE683', 'ev'); sfx.jam(); await wait(1.3); break;
      case 'dice': {
        cam.focus = null; clearDeal();
        say(e.lottery ? 'Rasca y gana' : `${pl(e.p).name} tira el dado…`, '');
        const dur = (tune.dice_time + 0.45) / Math.min(speed, 2.5);
        rollDie(e.n, dur); await wait((tune.dice_time + 0.45) * (speed / Math.min(speed, 2.5)));
        sfx.boing();
        say(`¡${pl(e.p).name} sacó ${e.n}!`, e.wind ? 'El viento a favor suma 1 casilla. \uE6A1' : '');
        floatAt(die.position, `<b>${e.n}</b>`, 'num');
        await wait(0.45); break;
      }
      case 'move': {
        const t = T(e.p); cam.focus = t.pos; t.g.visible = true;
        const target = SPACES[e.path[e.path.length - 1]];
        say(`${pl(e.p).name} va a ${target.name}`, `${e.path.length} ${e.path.length === 1 ? 'casilla' : 'casillas'} de recorrido`);
        for (let k = 0; k < e.path.length; k++) {
          lightStep(V.pos[e.p], pcol(e.p));
          V.pos[e.p] = e.path[k];
          const others = L.G.players.filter(q => q.i !== e.p && V.pos[q.i] === e.path[k]).length;
          tokTo(pl(e.p).c, spot(e.path[k], others, others + 1, v3), tune.hop_time / speed, 0.75); sfx.hop();
          await wait(tune.hop_time);
          if (e.bonus.includes(k)) {
            V.coins[e.p] += e.amt; renderHUD(); bumpChip(e.p); sfx.coin(); hit(0);
            say('¡Pasó por el Horno!', `${nm(e.p)} cobra ${coin(e.amt)} de bono.`); floatAt(lotP(0, v3), `+${e.amt}`, 'up'); flyCoins(toScreen(lotP(0, v3)), chipPt(e.p));
            await wait(0.5);
          }
        }
        if (!reducedMotion.matches) burst(lotP(V.pos[e.p], v3), [pcol(e.p), '#fff3aa'], 7, 1.8);
        arrange(true); hit(V.pos[e.p]); await wait(0.18); break;
      }
      case 'info':
        if (e.kind === 'start') say('Horno de salida', '¡Huele a pizza recién hecha!'); else say('Plaza del Parque', `${nm(e.p)} descansa un ratito. No pasa nada.`);
        await wait(0.9); break;
      case 'jam':
        V.skip[e.p] = Math.max(V.skip[e.p], e.turns); renderHUD();
        if (e.card) say('Calle cortada', `${nm(e.p)} pierde su próximo turno.`);
        else if (e.clear) say('¡Atasco despejado!', 'Hoy las calles están libres: no pierde turno.');
        else say('¡Atasco de delivery!', e.turns ? `${nm(e.p)} pierde ${e.turns === 1 ? 'el próximo turno' : e.turns + ' turnos'}.` : 'Por suerte se despeja rápido.');
        if (e.turns) { floatAt(T(e.p).pos, '\uE66B', 'ev'); sfx.jam(); vib(40); }
        await wait(1.2); break;
      case 'party':
        say('¡Fiesta de pizza!', `Cada jugador le regala ${coin(e.gift)} a ${nm(e.p)}.`); burst(T(e.p).pos, CONF, 22); T(e.p).cheer = 1.2; sfx.buy();
        await wait(0.7); break;
      case 'gain': {
        V.coins[e.p] += e.amt; renderHUD(); bumpChip(e.p); sfx.coin();
        floatAt(T(e.p).pos, `+${e.amt}`, 'up'); flyCoins(tokPt(e.p), chipPt(e.p), 3);
        if (e.why === 'card') E.msgS.innerHTML = `${nm(e.p)} cobra ${coin(e.amt)}.`;
        await wait(e.why === 'tip' ? 0.3 : 0.55); break;
      }
      case 'pay': {
        V.coins[e.p] -= e.amt; if (e.q >= 0) V.coins[e.q] += e.amt; renderHUD(); bumpChip(e.p);
        sfx.pay(); floatAt(T(e.p).pos, `−${e.amt}`, 'dn');
        if (e.q >= 0) { flyCoins(chipPt(e.p), chipPt(e.q), 5); later(() => { if (L.G) { sfx.coin(); bumpChip(e.q); } }, 380); T(e.q).cheer = 0.7; }
        else flyCoins(chipPt(e.p), toScreen(v3.set(0, 2.5, -3.1)), 3);
        if (e.why !== 'rent') E.msgS.innerHTML = e.q >= 0 ? `${nm(e.p)} le da ${coin(e.amt)} a ${nm(e.q)}.` : `${nm(e.p)} paga ${coin(e.amt)}.`;
        if (mine(e.p)) vib(30);
        await wait(0.75); break;
      }
      case 'rent':
        showDeal(e.i, [`De <b>${nm(e.o)}</b>`, `${bldText(V.tops[e.i])}${e.full ? ' · barrio ×' + tune.barrio_rent_mult : ''}${e.day ? ' · evento ×' + tune.event_rent_mult : ''}`]);
        say(`¡Pizzería de ${pl(e.o).name}!`, `${nm(e.p)} paga ${coin(e.amt)} a ${nm(e.o)} por la visita.`); await wait(0.65); break;
      case 'cant':
        showDeal(e.i, [`Precio ${coin(e.cost)}`]); say('Pizzería libre', `A ${nm(e.p)} no le alcanzan las monedas.`); await wait(1.1); break;
      case 'decline': say(`${pl(e.p).name} no la compra`, '¡Sale a subasta!'); await wait(0.7); break;
      case 'aucStart':
        cam.focus = lotP(e.i); hit(e.i); sfx.gavel(); showDeal(e.i, [`Precio normal ${coin(L.price(e.i))}`, `Empieza en ${coin(e.start)}`]);
        say('\uE64B ¡Subasta!', `${SPACES[e.i].name}: ¿quién da más?`); await wait(0.9); break;
      case 'aucBid': say(`${pl(e.p).name} ofrece ${e.bid}`, '¿Alguien da más?'); sfx.bid(); floatAt(T(e.p).pos, `${e.bid}`, 'num'); T(e.p).cheer = 0.4; await wait(0.6); break;
      case 'aucOut': say(`${pl(e.p).name} se retira`, e.broke ? 'No le alcanzan las monedas.' : ''); await wait(e.broke ? 0.3 : 0.45); break;
      case 'aucNone': say('Nadie la quiso', 'Sigue libre para el próximo.'); sfx.no(); await wait(0.9); break;
      case 'buy': case 'aucWin': {
        V.coins[e.p] -= e.cost; V.owner[e.i] = e.p; V.tops[e.i] = 0; renderHUD(); bumpChip(e.p); setLot(e.i, true);
        cam.focus = lotP(e.i); hit(e.i); burst(plotPos(e.i, v3), [pcol(e.p), '#ffe15a'], 18); sfx.buy(); if (e.t === 'aucWin') sfx.gavel();
        floatAt(lotP(e.i, v3), `−${e.cost}`, 'dn'); T(e.p).cheer = 1; clearDeal();
        say(e.t === 'aucWin' ? `¡Vendida a ${pl(e.p).name} por ${e.cost}!` : `¡${SPACES[e.i].name} es de ${pl(e.p).name}!`, `Hoy gana ${coin(L.rent(e.i))} por visita. Le quedan ${coin(V.coins[e.p])}.`);
        banner(`<b>¡Pizzería abierta!</b><span>${SPACES[e.i].name} · \uE674 ${BARRIOS[SPACES[e.i].g].dish}</span>`, 1100, 'opening');
        if (mine(e.p)) vib(35);
        await wait(0.9);
        if (e.full) { celebrateBarrio(SPACES[e.i].g, pl(e.p).name); await wait(1.5); }
        break;
      }
      case 'build': {
        V.coins[e.p] -= e.cost; V.tops[e.i] = e.tops; renderHUD(); setLot(e.i, true); cam.focus = lotP(e.i); hit(e.i);
        if (e.cost) { floatAt(lotP(e.i, v3), `−${e.cost}`, 'dn'); bumpChip(e.p); }
        clearDeal();
        if (e.emblem) {
          burst(plotPos(e.i, v3), ['#ffcf2e', '#e3173e', '#fff6b0'], 34, 4); sfx.win(); vib([40, 30, 80]); T(e.p).cheer = 1.6;
          banner(`<img src="${HOME}emblem.webp" alt=""><b>¡Símbolo PUMO!</b><span>${SPACES[e.i].name} ahora cobra ${e.rent}</span>`, 2000, 'gold');
          say('¡Símbolo PUMO!', `${SPACES[e.i].name} es una pizzería PUMO: cobra ${coin(e.rent)}.`); await wait(1.8);
        } else {
          burst(plotPos(e.i, v3), [pcol(e.p), '#ffe15a'], 14); sfx.top(); T(e.p).cheer = 0.7;
          say(e.free ? '¡Casita gratis!' : '¡Casita construida!', `${SPACES[e.i].name} ahora cobra ${coin(e.rent)}.`); await wait(1.15);
        }
        break;
      }
      case 'unbuild': V.tops[e.i] = e.tops; setLot(e.i, true); cam.focus = lotP(e.i); hit(e.i); burst(plotPos(e.i, v3), ['#8a8a99', '#c9c9d6'], 12, 2); sfx.crumble(); say('Se rompió un horno', `${SPACES[e.i].name} pierde una casita.`); await wait(1.2); break;
      case 'mine':
        showDeal(e.i, e.max ? ['¡Tiene el símbolo PUMO!', `Cobra ${coin(L.rent(e.i))}`] : [`Tiene ${bldText(V.tops[e.i])}`, `Otra casita: ${coin(e.cost)}`]);
        say(e.max ? '¡Tu pizzería PUMO!' : '¡Tu pizzería!', e.max ? 'Ya está al máximo.' : `A ${nm(e.p)} no le alcanza para otra casita.`); await wait(1.1); break;
      case 'card': {
        const c = CARDS[e.c], html = `<div class="chefcard"><small>SORPRESA DEL CHEF</small><div class="hat">${c.hat}</div><h3>${c.t}</h3><p>${c.d(n => coin(L.cardAmt(n)))}</p></div>`;
        say('Sorpresa del chef', `${nm(e.p)} saca una carta…`); sfx.card(); cam.focus = null; clearDeal();
        cardA = { t0: nowS(), dur: 0.5 / speed }; flyCard.visible = true;
        await wait(0.5);
        flyCard.visible = false; cardA = null;
        const pr = modal(html, [{ k: 'ok', label: mine(e.p) ? '¡Vale!' : 'Seguir', cls: 'go' }], 'cardbox');
        if (mine(e.p)) await pr; else { const w = wait(2); w.catch(() => {}); await Promise.race([pr, w]); }
        closeModal();
        say(c.t, c.d(n => coin(L.cardAmt(n)))); await wait(0.3); break;
      }
      case 'note': say(e.a, e.b); await wait(1.2); break;
      case 'sell':
        V.coins[e.p] += e.gain; if (e.lot) V.owner[e.i] = -1; else V.tops[e.i] = e.tops;
        renderHUD(); setLot(e.i, true); hit(e.i); burst(plotPos(e.i, v3), ['#c9c9d6', '#ffe15a'], 10, 2); sfx.coin(); bumpChip(e.p); floatAt(lotP(e.i, v3), `+${e.gain}`, 'up');
        say(`${pl(e.p).name} vende ${e.lot ? 'la pizzería' : 'una casita'}`, `${SPACES[e.i].name}: recupera ${coin(e.gain)}.`); await wait(0.7); break;
      case 'liquidate':
        V.coins[e.p] += e.gain; e.lots.forEach(j => { V.owner[j] = -1; V.tops[j] = 0; setLot(j, true); burst(plotPos(j, v3), ['#c9c9d6'], 6, 2); });
        renderHUD(); sfx.crumble(); say(`${pl(e.p).name} lo vende todo`, 'Y aun así no le alcanza…'); await wait(1.2); break;
      case 'trade': {
        e.give.forEach(j => { V.owner[j] = e.to; }); e.get.forEach(j => { V.owner[j] = e.from; });
        V.coins[e.from] -= e.coins; V.coins[e.to] += e.coins; renderHUD(); bumpChip(e.from); bumpChip(e.to);
        [...e.give, ...e.get].forEach(j => { setLot(j, false); const n = SHOPS.indexOf(j); for (let k = 0; k < SLOTS; k++) { const h = houses[n * SLOTS + k]; if (h.to) { h.s = 0.4; h.v = 0; } } hit(j); burst(plotPos(j, v3), [pcol(V.owner[j]), '#ffe15a'], 12); });
        if (e.coins) flyCoins(chipPt(e.coins > 0 ? e.from : e.to), chipPt(e.coins > 0 ? e.to : e.from), 5);
        sfx.deal(); T(e.from).cheer = T(e.to).cheer = 1; cam.focus = null;
        banner(`<i>\uE653</i><b>¡Trato hecho!</b><span>${nm(e.from)} y ${nm(e.to)} hacen un cambio</span>`, 1700);
        say('¡Trato hecho!', `${nm(e.from)} y ${nm(e.to)} hacen un cambio.`); await wait(1.5);
        for (const g of e.full) { celebrateBarrio(g, pl(L.G.owner[LOTS_OF[g][0]]).name); await wait(1.4); }
        break;
      }
      case 'tradeNo': sfx.no(); say(`${pl(e.to).name} dice que no`, e.extra ? `Con ${coin(e.extra)} más aceptaría.` : 'Quizá con otra oferta…'); await wait(1.2); break;
      case 'again': say('¡Turno extra!', `${nm(e.p)} vuelve a tirar.`); sfx.day(); await wait(0.8); break;
      case 'over': await endGame(); break;
    }
  }

  /** Plays a batch of events, then shows the next decision. Never lets a display error stall the game. */
  async function pump(evs) {
    const my = RUN;
    try {
      for (const e of evs) {
        if (my !== RUN) return;
        try { await play(e); } catch (x) { if (x === STOP) throw x; console.error('[pumopolis3d] evento', e && e.t, x); }
      }
      if (my !== RUN || !L.G) return;
      if (L.G.over) return;
      syncView(true);
      await present();
    } catch (x) { if (x !== STOP) console.error('[pumopolis3d]', x); }
  }
  function saveGame() { if (NET) return; const G = L.G; SAVE.game = !G || G.over ? null : JSON.parse(JSON.stringify(G)); persist(); }
  /** Sends an answer to the rules, saves, and plays what happened. remote: it came from the other tablet. */
  function submit(a, remote = false) {
    if (!L.G || L.G.over || !a) return;
    E.acts.innerHTML = ''; pending = null; E.tip.textContent = '';
    const before = L.G.ask;
    const evs = L.input(a);
    if (!evs.length && L.G.ask === before) return remote ? resyncNet() : present();     // the rules refused it: ask again
    if (NET) { if (remote) NET.n++; else netSend(a); }
    saveGame();
    return pump(evs);
  }

  /** Shows the pending decision: buttons for a human, a short think for a CPU. */
  // Preview the rent including today's bonus and a newly completed neighbourhood.
  function visitIncome(i, pi) {
    const g = SPACES[i].g;
    return L.rentWith(i, 0, LOTS_OF[g].every(j => j === i || L.G.owner[j] === pi), L.isDayBarrio(g));
  }
  function explainTurn() {
    const k = L.G?.ask;
    if (!pending || !k || modalOpen()) return;
    const player = pl(k.p);
    let title = '¿Cómo avanzo?', steps = [
      'Toca <b>Tirar dado</b>. Si sale un 3, tu ficha avanza 3 casillas.',
      'Si caes en una pizzería libre, puedes comprarla. Si tiene dueño, le pagas por la visita.',
      `Al pasar por el horno recibes ${coin(L.startBonus())}. Toca tu personaje para ver cuánto tienes en total.`
    ];
    if (k.k === 'roll') {
      if (L.buildable(k.p).length) steps.push('<b>Construir</b> mejora una pizzería tuya para cobrar más por visita.');
      if (E.acts.querySelector('[data-ch="trade"]')) steps.push('<b>Intercambiar</b> te permite ofrecer monedas o pizzerías a otro jugador. Los dos deben aceptar.');
    } else if (k.k === 'buy') {
      title = '¿Me conviene comprar?';
      steps = [`Tienes ${coin(player.coins)}. Si compras <b>${SPACES[k.i].name}</b> por ${coin(k.cost)}, te quedan ${coin(player.coins - k.cost)}.`,
        `Si un rival cae aquí hoy, te paga ${coin(visitIncome(k.i, k.p))}. Guarda monedas por si tú caes en su pizzería.`,
        'Si eliges <b>Subasta</b>, todos pueden ofrecer monedas. Gana la oferta más alta.'];
    } else if (k.k === 'build') {
      title = '¿Para qué construir?';
      steps = [`Hoy cobras ${coin(L.rent(k.i))} por visita. Si mejoras tu pizzería, cobrarás ${coin(L.rentWith(k.i, L.G.tops[k.i] + 1, L.ownsBarrio(k.p, SPACES[k.i].g), L.isDayBarrio(SPACES[k.i].g)))}.`,
        `La mejora cuesta ${coin(k.cost)}. Te quedarían ${coin(player.coins - k.cost)}.`, 'Con <b>Ahora no</b> conservas la pizzería y tus monedas.'];
    } else if (k.k === 'bid') {
      title = '¿Cómo funciona la subasta?';
      steps = [`Si ofreces ${coin(k.next)}, otro jugador puede ofrecer más.`, `Solo pagas si ganas. En ese caso te quedas con la pizzería y ${coin(player.coins - k.next)}.`, 'Si sales de esta subasta, no pagas y ya no puedes volver a ofrecer por ella en este turno.'];
    }
    modal(`<h3>${title}</h3><ol class="steps">${steps.map(step => `<li>${step}</li>`).join('')}</ol>`,
      [{ k: 'ok', label: 'Volver a mi turno', cls: 'go' }], 'info');
  }
  async function present() {
    const G = L.G, k = G && G.ask, my = RUN; if (!k || G.over) return;
    const p = pl(k.p), nm = i => esc(pl(i).name);
    setWho(k.p); renderHUD();
    if (k.k === 'roll' || k.k === 'buy' || k.k === 'build') cam.focus = toks[p.c].pos;
    if (!p.human) {
      await wait(tune.cpu_think * (k.k === 'bid' || k.k === 'apuro' ? 0.6 : 1));
      if (my !== RUN) return;
      return submit(L.cpu());
    }
    if (NET && k.p !== NET.seat) {
      E.acts.innerHTML = ''; E.tip.textContent = '';
      say(`Turno de ${p.name}`, k.k === 'tradeReply' ? `${nm(k.p)} está pensando tu propuesta…` : 'Está decidiendo en la otra tableta…');
      const a = await nextRemote();
      if (my !== RUN) { if (NET) NET.inbox.unshift(a); return; }
      return submit(a, true);
    }
    const sug = G.kids ? L.suggest() : null, H = key => sug === key;
    const tip = t => { E.tip.textContent = G.kids ? '\uE661 Pumo dice: ' + t : ''; };
    let r;
    if (k.k === 'roll') {
      const many = G.players.filter(q => q.human).length > 1;
      if (announceTurn) {
        announceTurn = false;
        sfx.turn();
        if (!reducedMotion.matches) {
          const token = toks[p.c];
          token.cheer = 1.15;
          burst(token.pos, ['#ffe156', '#ffffff', CHARS[p.c].col], 26, 2.8);
          E.who.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.03)', offset: 0.55 }, { transform: 'scale(1)' }],
            { duration: 480, easing: 'ease-out' });
        }
      }
      say(k.p === me() ? '¡Es tu turno!' : `¡Turno de ${p.name}!`, many && !NET && k.p !== 0 ? `Pásale el dispositivo a quien juega con ${nm(k.p)}.` : 'Toca el dado para avanzar por la ciudad.');
      const canTrade = tune.trades_per_turn - G.trades > 0 && SHOPS.some(i => G.owner[i] >= 0);
      const can = L.buildable(k.p), wise = G.kids && can.some(i => p.coins - L.buildCost(i) >= 150);
      if (wise) tip('puedes construir para cobrar más por visita.');
      else if (G.round === 1) tip('si sale un 3, avanzas 3 casillas. ¡Busca una pizzería libre!');
      r = await choose([{ k: 'roll', label: '\uE62A Tirar dado', cls: 'go big', hint: G.kids && !wise }, ...(can.length ? [{ k: 'build', label: '\uE659 Construir', cls: 'ghost', hint: wise }] : []), ...(canTrade ? [{ k: 'trade', label: '\uE653 Intercambiar', cls: 'ghost' }] : [])]);
      if (my !== RUN) return;
      if (r === 'build') {
        const pick = await modal(`<h3>\uE659 ¿Dónde construyes?</h3><p>Una mejora por turno. Tienes ${coin(p.coins)}.</p>
          <div class="lots">${can.map(i => { const full = L.ownsBarrio(k.p, SPACES[i].g), day = L.isDayBarrio(SPACES[i].g), up = G.tops[i] + 1 >= tune.max_toppings; return `<button class="lot" data-m="${i}" style="--gc:${BARRIOS[SPACES[i].g].col}"><img src="${ingImg(SPACES[i].g)}" alt=""><span>${SPACES[i].name}<small>${up ? '\uE68C Símbolo PUMO' : 'Otra casita'} · cobrará ${L.rentWith(i, G.tops[i] + 1, full, day)}</small></span><b>${coin(L.buildCost(i))}</b></button>`; }).join('')}</div>`,
          [{ k: 'cancel', label: 'Ahora no', cls: 'ghost' }], 'apuro');
        if (my !== RUN) return; closeModal();
        return pick === 'cancel' ? present() : submit({ a: 'build', i: +pick });
      }
      if (r === 'trade') {
        const o = await openTrade(k.p); if (my !== RUN) return; closeModal();
        return o ? submit({ a: 'trade', ...o }) : present();
      }
      return submit({ a: 'roll' });
    }
    if (k.k === 'buy') {
      showDeal(k.i, [`Precio ${coin(k.cost)}`, `Hoy ganas ${coin(visitIncome(k.i, k.p))} por visita`]);
      say('¡Pizzería en venta!', `Tienes ${coin(p.coins)}. Si compras, te quedan <b>${coin(p.coins - k.cost)}</b>.`);
      tip(H('buy') ? '¡cómprala, te alcanza bien!' : 'mejor guarda monedas esta vez.');
      r = await choose([{ k: 'buy', label: `Comprar · ${coin(k.cost)}`, cls: 'go', hint: H('buy') }, { k: 'pass', label: 'Subasta', cls: 'ghost', hint: H('pass') }]);
    } else if (k.k === 'build') {
      const up = G.tops[k.i] + 1 >= tune.max_toppings, full = L.ownsBarrio(k.p, SPACES[k.i].g), day = L.isDayBarrio(SPACES[k.i].g);
      showDeal(k.i, [`Tiene ${bldText(G.tops[k.i])}`, `Por visita ${coin(L.rent(k.i))} → <b>${L.rentWith(k.i, G.tops[k.i] + 1, full, day)}</b>`]);
      say('¿Quieres cobrar más?', `Si construyes, te quedan <b>${coin(p.coins - k.cost)}</b>.`);
      tip(H('build') ? '¡construye, cobrarás más!' : 'guarda monedas por si acaso.');
      r = await choose([{ k: 'build', label: up ? `\uE68C Poner PUMO · ${coin(k.cost)}` : `\uE659 Casita · ${coin(k.cost)}`, cls: up ? 'gold' : 'go', hint: H('build') }, { k: 'pass', label: 'Ahora no', cls: 'ghost', hint: H('pass') }]);
    } else if (k.k === 'bid') {
      showDeal(k.i, [`Precio normal ${coin(L.price(k.i))}`, k.high >= 0 ? `Va ganando <b>${nm(k.high)}</b>: ${coin(k.bid)}` : 'Sin ofertas']);
      say(`\uE64B Subasta · ${p.name}`, `Gana quien ofrece más. Si ganas, te quedan <b>${coin(p.coins - k.next)}</b>.`);
      tip(H('bid') ? 'puedes ofrecer más y aún guardar monedas.' : 'ya está cara, mejor pasa.');
      r = await choose([{ k: 'bid', label: `Ofrecer ${coin(k.next)}`, cls: 'go', hint: H('bid') }, { k: 'out', label: 'Salir de la subasta', cls: 'ghost', hint: H('out') }]);
    } else if (k.k === 'apuro') {
      say('\uE638 ¡Apuro de monedas!', `${nm(k.p)} debe ${coin(k.need)} y tiene ${coin(p.coins)}.`);
      r = await modal(`<h3>\uE638 ¡Apuro de monedas!</h3><p>${nm(k.p)} tiene que pagar ${coin(k.need)} y solo tiene ${coin(p.coins)}. Vende algo a mitad de precio para juntar <b>${k.need - p.coins}</b> más.</p>
        <div class="lots">${L.sellables(k.p).map(s => `<button class="lot" data-m="${s.i}" style="--gc:${BARRIOS[SPACES[s.i].g].col}"><img src="${ingImg(SPACES[s.i].g)}" alt=""><span>${SPACES[s.i].name}<small>${s.lot ? 'Vender la pizzería' : G.tops[s.i] >= tune.max_toppings ? 'Vender el símbolo PUMO' : 'Vender una casita'}</small></span><b>+${s.gain}</b></button>`).join('')}</div>`, null, 'apuro');
      if (my !== RUN) return; closeModal();
      return submit({ a: 'sell', i: +r });
    } else if (k.k === 'tradeReply') {
      const o = k.offer;
      say(`\uE653 ${pl(o.from).name} propone un cambio`, `${nm(k.p)}, ¿aceptas?`);
      r = await modal(`<h3>\uE653 ${nm(o.from)} te propone un cambio</h3><p>${nm(k.p)}, ¿aceptas?${G.kids ? ` <b>\uE661 Pumo dice: ${sug === 'accept' ? '¡es buen trato!' : 'no te conviene.'}</b>` : ''}</p>${offerHtml(o, true)}`,
        [{ k: 'reject', label: 'No, gracias', cls: 'ghost' + (H('reject') ? ' hint' : '') }, { k: 'accept', label: '¡Acepto!', cls: 'go' + (H('accept') ? ' hint' : '') }], 'trade');
      if (my !== RUN) return; closeModal();
      return submit({ a: r === 'accept' ? 'accept' : 'reject' });
    }
    if (my !== RUN) return;
    return submit({ a: r });
  }

  // ---- Screens and game lifecycle ----
  function goTitle() {
    RUN++; pending = null; paused = false; closeModal(); root.dataset.end = ''; E.acts.innerHTML = ''; clearDeal();
    stopNet(); L.drop(); titlePose(); show('title');
    $('[data-a="continue"]').hidden = !SAVE.game;
    $('[data-a="netresume"]').hidden = !netSession();
    const st = SAVE.stats; $('.stats').textContent = st.games ? `Partidas: ${st.games} · Ganadas por ti: ${st.wins}` : '';
    const n = $('.title .note'); n.hidden = !saveNote; n.textContent = saveNote;
    cam.snap = true;
  }
  function openSetup() {
    const s = SAVE.setup, T2 = (a, b) => `${a}<small>${b}</small>`;
    const rivals = Object.keys(CHARS).filter(c => c !== 'pumo');
    const chosen = rivals.filter(c => s.rivals[c]);
    const choices = [['off', 'Fuera'], ['cpu', 'Compu'], ['friend', 'Amigo']];
    $('.rivals').innerHTML = rivals.map(c => `
      <div class="rv${s.rivals[c] ? ' on' : ''}" role="group" aria-label="${CHARS[c].name}" style="--pc:${CHARS[c].col}">
        <img src="${charImg(c)}" alt=""><b>${CHARS[c].name}</b>
        ${choices.map(([key, label]) => `<button data-rv="${c}" data-who="${key}" aria-pressed="${(s.rivals[c] || 'off') === key}">${label}</button>`).join('')}
      </div>`).join('');
    $('.lineup').textContent = 'Tú contra ' + new Intl.ListFormat('es').format(chosen.map(c => CHARS[c].name));
    fillChips('setup');
    show('setup');
  }
  /** Length and help chips of the setup or online screen. */
  function fillChips(scr) {
    const s = SAVE.setup, T2 = (a, b) => `${a}<small>${b}</small>`;
    const lens = [['quick', T2('\uE662 Rápida', `${tune.quick_rounds} rondas · empiezas con ${tune.quick_lots} pizzerías`)], ['short', T2('Corta', `${Math.max(3, tune.rounds - 4)} rondas`)], ['normal', T2('Normal', `${tune.rounds} rondas`)], ['long', T2('Larga', `${tune.rounds + 8} rondas`)]];
    $(`[data-s="${scr}"] [data-g="len"]`).innerHTML = lens.map(([k, n]) => `<button class="chip${s.len === k ? ' on' : ''}" aria-pressed="${s.len === k}" data-chip="len" data-v="${k}">${n}</button>`).join('');
    const modes = [['kids', T2('\uE63B Peques', 'Con consejos de Pumo')], ['normal', T2('\uE62F Normal', 'Sin consejos')]];
    $(`[data-s="${scr}"] [data-g="mode"]`).innerHTML = modes.map(([k, n]) => `<button class="chip${s.mode === k ? ' on' : ''}" aria-pressed="${s.mode === k}" data-chip="mode" data-v="${k}">${n}</button>`).join('');
  }

  // ---- Two tablets: both run the same seeded rules, so only the decisions travel through a room ----
  const NET_KEY = 'pumopolis.net', API = '/api/pumopolis/room';
  let NET = null, netWait = null, netTimer = 0, lobby = null;
  const netSession = () => { try { const s = JSON.parse(localStorage.getItem(NET_KEY)); return s && /^\d{4}$/.test(s.code) && (s.seat === 0 || s.seat === 1) && typeof s.token === 'string' ? s : null; } catch (e) { return null; } };
  const netSave = s => { try { if (s) localStorage.setItem(NET_KEY, JSON.stringify(s)); else localStorage.removeItem(NET_KEY); } catch (e) { /* storage blocked */ } };
  async function netCall(body, query = '') {
    try {
      const res = await fetch(API + query, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' } : { cache: 'no-store' });
      return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
    } catch (e) { return { ok: false, status: 0, data: {} }; }
  }
  const netError = r => r.status === 503 ? 'El juego entre tabletas no está disponible ahora.' : 'Sin conexión. Revisa el wifi e inténtalo otra vez.';
  const netMsg = t => { $('.netmsg').textContent = t; };
  function stopNet() { NET = null; netWait = null; lobby = null; clearTimeout(netTimer); timers.delete(netTimer); }
  function leaveNet() {
    const s = NET || lobby;
    if (s) netCall({ action: 'leave', code: s.code, token: s.token });
    netSave(null); stopNet();
  }

  function openOnline() {
    stopNet(); fillChips('online');
    $('[data-net="pick"]').hidden = false; $('[data-net="wait"]').hidden = true; netMsg('');
    show('online');
  }
  function showLobby(lb) {
    lobby = lb; $('.netcode').textContent = lb.code;
    $('[data-net="pick"]').hidden = true; $('[data-net="wait"]').hidden = false; netMsg('');
    const tick = async () => {
      if (dead || lobby !== lb || screen !== 'online') return;
      const r = await netCall(null, `?code=${lb.code}&from=0`);
      if (dead || lobby !== lb || screen !== 'online') return;
      if (r.ok && r.data.status === 'playing') { lobby = null; return startNet(lb, r.data); }
      if (r.status === 404 || r.data.status === 'closed') { lobby = null; netSave(null); $('[data-net="wait"]').hidden = true; $('[data-net="pick"]').hidden = false; return netMsg('La sala se cerró. Crea otra partida.'); }
      netTimer = later(tick, 1500);
    };
    tick();
  }
  async function hostRoom() {
    netMsg('Creando la partida…');
    const r = await netCall({ action: 'create', len: SAVE.setup.len, mode: SAVE.setup.mode });
    if (dead || screen !== 'online') return;
    if (!r.ok) return netMsg(netError(r));
    const lb = { code: r.data.code, seat: 0, token: r.data.token };
    netSave(lb); showLobby(lb);
  }
  async function joinRoom(code) {
    if (!/^\d{4}$/.test(code)) return netMsg('Escribe los 4 números del código.');
    netMsg('Entrando…');
    const r = await netCall({ action: 'join', code });
    if (dead || screen !== 'online') return;
    if (!r.ok) return netMsg(r.status === 404 ? 'No encontramos esa partida. Revisa el código.' : r.status === 409 ? 'Esa partida ya tiene dos jugadores.' : netError(r));
    const s = { code, seat: 1, token: r.data.token };
    netSave(s); startNet(s, r.data);
  }
  async function resumeNet() {
    const s = netSession(); if (!s) return;
    toast('Conectando…');
    const r = await netCall(null, `?code=${s.code}&from=0`);
    if (dead) return;
    if (!r.ok && r.status !== 404) { toast(netError(r), 2600); return; }
    if (!r.ok || r.data.status === 'closed') { netSave(null); goTitle(); toast('Esa partida ya terminó.', 2200); return; }
    if (r.data.status === 'waiting') { openOnline(); showLobby(s); return; }
    startNet(s, r.data);
  }
  /** Rebuilds the game from the room's seed and every decision so far, then keeps listening. */
  function startNet(s, room) {
    stopNet();
    announceTurn = true;
    RUN++; pending = null; paused = false; closeModal(); root.dataset.end = ''; saveNote = '';
    L.rng.set(room.seed);
    L.newGame({ rivals: { broccoli: 'friend' }, len: room.setup.len, mode: room.setup.mode });
    let evs = L.run();
    for (const m of room.moves) L.input(m.a);
    if (L.G.over) { L.drop(); netSave(null); goTitle(); toast('Esa partida ya terminó.', 2200); return; }
    if (room.moves.length) evs = [];
    NET = { ...s, n: room.total, seen: room.total, inbox: [], out: [], busy: false, closed: false };
    showBoard(room.moves.length ? 'Seguimos la partida' : '¡Bienvenidos a PumoPolis!', `Juegas con ${CHARS[s.seat ? 'broccoli' : 'pumo'].name} · sala ${s.code}`);
    pollNet(NET);
    pump(evs);
  }
  function pollNet(net) {
    const tick = async () => {
      if (dead || NET !== net) return;
      const r = await netCall(null, `?code=${net.code}&from=${net.seen}`);
      if (dead || NET !== net) return;
      if (r.ok) {
        for (const m of r.data.moves) { if (m.n < net.seen) continue; if (m.s !== net.seat) net.inbox.push(m.a); net.seen = m.n + 1; }
        if (netWait && net.inbox.length) { const w = netWait; netWait = null; w(net.inbox.shift()); }
        if (r.data.status === 'closed') return friendLeft(net);
      } else if (r.status === 404) return friendLeft(net);
      netTimer = later(tick, 1000);
    };
    tick();
  }
  function nextRemote() {
    if (NET.inbox.length) return Promise.resolve(NET.inbox.shift());
    return new Promise(res => { netWait = res; });
  }
  function netSend(a) { NET.out.push({ n: NET.n++, a }); flushNet(NET); }
  async function flushNet(net) {
    if (net.busy || !net.out.length || dead || NET !== net) return;
    net.busy = true;
    const m = net.out[0];
    const r = await netCall({ action: 'move', code: net.code, token: net.token, n: m.n, a: m.a });
    net.busy = false;
    if (NET !== net) return;
    if (r.ok) { net.out.shift(); return flushNet(net); }
    if (r.status === 404 || r.status === 401) return friendLeft(net);
    if (r.status === 409) return resyncNet();
    toast('Sin conexión: reintentando…', 1400);
    later(() => flushNet(net), 1500);
  }
  /** The two tablets disagree: start again from what the room says. */
  async function resyncNet() {
    const s = NET && { code: NET.code, seat: NET.seat, token: NET.token };
    if (!s) return;
    stopNet(); toast('Sincronizando con la otra tableta…', 1800);
    const r = await netCall(null, `?code=${s.code}&from=0`);
    if (dead) return;
    if (r.ok && r.data.status === 'playing') startNet(s, r.data); else { netSave(null); goTitle(); }
  }
  function friendLeft(net) {
    if (NET !== net || net.closed) return;
    net.closed = true;
    if (!L.G || L.G.over) return;
    netSave(null);
    RUN++; pending = null; E.acts.innerHTML = '';
    modal('<h3>Tu amigo salió de la partida</h3><p>La otra tableta cerró la sala. Pueden crear una nueva cuando quieran.</p>', [{ k: 'ok', label: 'Menú', cls: 'go' }], 'info')
      .then(() => { closeModal(); stopNet(); goTitle(); });
  }
  function startGame(resume) {
    announceTurn = true;
    RUN++; pending = null; paused = false; closeModal(); root.dataset.end = ''; saveNote = '';
    let ok = false;
    if (resume && SAVE.game) { try { ok = L.load(JSON.parse(JSON.stringify(SAVE.game))); } catch (e) { ok = false; } }
    if (!ok) {
      // Every new game gets its own dice: the seed plus how many games this device has started (?seed= pins it).
      if (!params.has('seed')) L.rng.set((SEED + SAVE.stats.started * 2654435761) >>> 0);
      SAVE.stats.started++; L.newGame(SAVE.setup);
    }
    showBoard(resume && ok ? 'Seguimos la partida' : '¡Bienvenidos a PumoPolis!', L.G.quick && !ok ? `Cada jugador empieza con ${tune.quick_lots} pizzerías.` : '');
    let evs = [];
    try { if (!L.G.ask) evs = L.run(); } catch (e) { console.error('[pumopolis3d]', e); SAVE.game = null; persist(); goTitle(); return; }
    saveGame();
    pump(evs);
  }
  /** Puts the pieces of L.G on a fresh board and shows the game screen. */
  function showBoard(title, sub) {
    const G = L.G;
    podiumOn = false; if (podium) podium.visible = false; fountain.visible = deck.visible = true; die.visible = false; dieA = null; rain = 0;
    for (const c in toks) { toks[c].g.visible = false; toks[c].cheer = 0; toks[c].big = toks[c].bigTo = 1; }
    V = snap(G);
    G.players.forEach(p => { toks[p.c].g.visible = true; });
    for (const i of SHOPS) setLot(i, false);
    arrange(false); E.players.innerHTML = ''; renderHUD(); clearDeal(); E.acts.innerHTML = '';
    setWho(G.ask ? G.ask.p : G.turn); say(title, sub);
    cam.focus = null; cam.yaw = 0; cam.pitch = 0; cam.zoom = 1;
    show('game'); cam.snap = true; measureInsets();
  }
  async function endGame() {
    const G = L.G, my = RUN, order = L.ranking(), win = pl(order[0].i);
    const net = !!NET;
    submitScore(order.find(o=>o.i===me())?.w);
    SAVE.stats.games++; if (win.i === me()) SAVE.stats.wins++; if (net) netSave(null); else SAVE.game = null; persist();
    V = snap(G); for (const i of SHOPS) setLot(i, true); renderHUD();
    E.acts.innerHTML = ''; clearDeal(); closeModal(); pending = null;
    const title = win.i === me() ? (net ? '¡Ganaste!' : '¡Ganaste, Pumo!') : `¡Ganó ${esc(win.name)}!`;
    say(title, esc(G.why)); cam.focus = null;
    await wait(0.9);
    buildPodium().visible = true; fountain.visible = deck.visible = false; die.visible = false; podiumOn = true; activeRing.visible = false;
    order.forEach((o, k) => { const c = pl(o.i).c, t = toks[c]; tokTo(c, v3.set(POD[k][0], 0.15 + POD[k][1], 0.4), 0.8, 2.4); t.bigTo = k === 0 ? 1.9 : 1.5; t.cheer = k === 0 ? 999 : 0; });
    cam.focus = new THREE.Vector3(order.length > 3 ? 0.9 : 0, 1.5, 0.4); cam.mode = 'auto'; cam.yaw = 0; cam.pitch = 0; cam.zoom = 1;
    rain = 7; sfx.win(); vib([60, 40, 120]); root.dataset.end = '1';
    banner(`<i>\uE697</i><b>${title}</b><span>${esc(G.why)}</span>`, 2600, 'gold');
    await wait(2.8);
    const medal = ['\uE667', '\uE668', '\uE680', '4º'];
    const best = p => { const m = Math.max(...p.st.br); return m > 0 ? BARRIOS[p.st.br.indexOf(m)].short : '—'; };
    const r = await modal(`<h3>${title}</h3><p class="sm">${esc(G.why)}</p>
      <div class="pod">${order.map((o, k) => { const p = pl(o.i); return `<div class="pr" style="--pc:${CHARS[p.c].col}"><span class="pos">${medal[k]}</span><img src="${charImg(p.c)}" alt=""><span class="nm">${esc(p.name)}<small>${coin(o.coins)} + \uE674 ${o.lots} · cobró ${p.st.rent} · mejor barrio: ${best(p)}</small></span><span class="w">${o.w}<small>total</small></span></div>`; }).join('')}</div>
      <p class="sm">Partidas jugadas: ${SAVE.stats.games} · Ganadas por ti: ${SAVE.stats.wins}</p>`,
      [{ k: 'menu', label: 'Menú', cls: 'ghost' }, { k: 'again', label: net ? 'Nueva sala' : 'Otra vez', cls: 'go' }], 'end inset');
    if (my !== RUN) return;
    closeModal(); root.dataset.end = '';
    if (net) { stopNet(); if (r === 'again') { goTitle(); openOnline(); } else goTitle(); return; }
    if (r === 'again') startGame(false); else goTitle();
  }
  function setSpeed(fast) { SAVE.fast = fast; speed = fast ? 2.2 : 1; const b = $('[data-a="speed"]'); b.textContent = fast ? '\uE63C' : '\uE675'; b.classList.toggle('on', fast); }

  // =====================================================================================
  // Input
  // =====================================================================================
  on(root, 'click', e => {
    const tg = e.target;
    const nv = tg.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const ch = tg.closest('[data-ch]'); if (ch && pending) { ac(); sfx.click(); const r = pending; pending = null; E.acts.innerHTML = ''; r(ch.dataset.ch); return; }
    if (tg.closest('.modal')) {
      const t = tg.closest('[data-t]'); if (t && modalClick) { ac(); modalClick(t); return; }
      const m = tg.closest('[data-m]'); if (m && !m.disabled) { ac(); sfx.click(); const r = modalRes, key = m.dataset.m; if (E.box.classList.contains('info')) closeModal(); if (r) { modalRes = null; r(key); } }
      return;
    }
    const a = tg.closest('[data-a]'); if (a) {
      ac(); const k = a.dataset.a; sfx.click();
      if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); }
      else if (k === 'explain') explainTurn();
      else if (k === 'new') openSetup();
      else if (k === 'continue') startGame(true);
      else if (k === 'help') { helpBack = 'title'; show('help'); }
      else if (k === 'back') { if (helpBack === 'game' && L.G) { show('game'); paused = false; } else goTitle(); }
      else if (k === 'home') goTitle();
      else if (k === 'start') startGame(false);
      else if (k === 'online') openOnline();
      else if (k === 'host') hostRoom();
      else if (k === 'netresume') resumeNet();
      else if (k === 'nethome') { if (lobby) leaveNet(); goTitle(); }
      else if (k === 'speed') { setSpeed(!SAVE.fast); persist(); toast(SAVE.fast ? 'Velocidad rápida' : 'Velocidad normal'); }
      else if (k === 'view') {
        if (cam.yaw || cam.pitch || cam.zoom !== 1) { cam.yaw = 0; cam.pitch = 0; cam.zoom = 1; cam.mode = 'over'; } else cam.mode = cam.mode === 'auto' ? 'over' : 'auto';
        a.textContent = cam.mode === 'over' ? '\uE66C' : '\uE665'; a.classList.toggle('on', cam.mode === 'over');
        toast(cam.mode === 'over' ? 'Vista: todo el tablero' : 'Vista: sigue a la ficha');
      }
      else if (k === 'day') { if (L.G && V && !modalOpen()) { const d = dayText(V.day, tune); modal(`<div class="daycard"><i>${d.em}</i><h3>${d.t}</h3><p>${d.d}</p><p class="sm">Ronda ${Math.min(V.round, L.G.rounds)} de ${L.G.rounds}. Cada ronda trae un evento distinto.</p></div>`, [{ k: 'ok', label: 'Cerrar', cls: 'ghost' }], 'info'); } }
      else if (k === 'pause') openPause();
      return;
    }
    const plc = tg.closest('.pl'); if (plc) { ac(); openPlayer(+plc.dataset.p); return; }
    const rv = tg.closest('[data-rv]'); if (rv) {
      ac(); sfx.click(); const c = rv.dataset.rv, R = SAVE.setup.rivals, who = tg.closest('[data-who]');
      const count = Object.keys(R).length;
      if (who.dataset.who === 'off') {
        if (!R[c]) return;
        if (count === 1) { $('.lineup').textContent = 'Necesitas un rival. Añade otro antes de quitarlo.'; return; }
        delete R[c];
      } else {
        if (!R[c] && count === 3) { $('.lineup').textContent = 'Ya tienes 3 rivales. Elige «Fuera» en uno para cambiarlo.'; return; }
        R[c] = who.dataset.who;
      }
      persist(); openSetup();
      $(`[data-rv="${c}"][data-who="${who.dataset.who}"]`).focus({ preventScroll: true });
      return;
    }
    const chip = tg.closest('[data-chip]'); if (chip) { ac(); sfx.click(); SAVE.setup[chip.dataset.chip] = chip.dataset.v; persist(); if (screen === 'online') fillChips('online'); else openSetup(); $(`[data-s="${screen}"] [data-chip="${chip.dataset.chip}"][data-v="${chip.dataset.v}"]`).focus({ preventScroll: true }); }
  });
  on(root, 'submit', e => {
    const f = e.target.closest('.join'); if (!f) return;
    e.preventDefault(); ac(); sfx.click(); joinRoom(f.code.value.trim());
  });
  on(root, 'input', e => { if (e.target.id === 'pp3-code') { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); netMsg(''); } });
  function openPause() {
    if (modalOpen() || !L.G || podiumOn) return;
    paused = true;
    const net = NET ? `<p>Sala <b>${NET.code}</b>. Si vas al menú, puedes volver con «Volver a la partida con amigo».</p>` : '<p>La partida se guarda sola en este dispositivo.</p>';
    modal('<h3>Pausa</h3>' + net, [{ k: 'go', label: '\uE675 Seguir', cls: 'go' }, { k: 'help', label: '¿Cómo se juega?', cls: 'ghost' }, { k: 'menu', label: 'Menú', cls: 'ghost' }, ...(NET ? [{ k: 'leave', label: 'Terminar partida con amigo', cls: 'ghost' }] : []), { k: 'games', label: '← Juegos', cls: 'ghost' }], 'pause').then(r => {
      closeModal();
      if (r === 'help') { helpBack = 'game'; show('help'); return; }
      paused = false;
      if (r === 'leave') { leaveNet(); goTitle(); }
      else if (r === 'menu') goTitle(); else if (r === 'games') { persist(); nav.go('/juegos'); }
    });
  }
  on(window, 'keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      const b = modalOpen() ? E.box.querySelector('.row .btn.go:not(:disabled)') || E.box.querySelector('.row .btn') : screen === 'game' ? E.acts.querySelector('.btn.go, .btn.gold') || E.acts.querySelector('.btn') : null;
      if (b) { e.preventDefault(); b.click(); }
    } else if (e.key === 'Escape' && screen === 'game') { if (modalOpen()) { if (E.box.classList.contains('info')) closeModal(); } else openPause(); }
  });

  // Orbit (drag), zoom (pinch / wheel) and tap-a-lot on the canvas.
  const ptrs = new Map(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let drag = null, pinch = null;
  const pdist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  on(canvas, 'pointerdown', e => {
    ac(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ }
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, moved: 0 }; else if (ptrs.size === 2) { drag = null; pinch = { d: pdist(), zoom: cam.zoom }; }
  });
  on(canvas, 'pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pinch && ptrs.size === 2) { cam.zoom = clamp(pinch.zoom * pinch.d / pdist(), 0.4, 1.3); return; }
    if (!drag) return;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 8 && screen === 'game') { cam.yaw = clamp(cam.yaw - dx * 0.007, -1.45, 1.45); cam.pitch = clamp(cam.pitch + dy * 0.25, -24, 26); }
  });
  function endPtr(e, cancel) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (drag && !cancel && drag.moved <= 8 && screen === 'game') {
      const r = canvas.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects(tiles.map(t => t.face), false)[0];
      if (h) openInfo(h.object.userData.i);
    }
    if (!ptrs.size) drag = null;
  }
  on(canvas, 'pointerup', e => endPtr(e, false));
  on(canvas, 'pointercancel', e => endPtr(e, true));
  on(canvas, 'wheel', e => { if (screen !== 'game') return; e.preventDefault(); cam.zoom = clamp(cam.zoom * Math.exp(e.deltaY * 0.0012), 0.4, 1.3); }, { passive: false });

  // =====================================================================================
  // Loop
  // =====================================================================================
  let raf = 0, last = 0, time = 0, frame = 0;
  function ambient(dt, time) {
    for (let k = 0; k < 14; k++) {
      const u = (time * 0.9 + k / 14) % 1, a = k * 2.4, r = 0.12 + u * 0.62;
      dropM.setMatrixAt(k, m4.compose(v3.set(Math.cos(a) * r, 1.3 + u * 1.1 - u * u * 2.0, Math.sin(a) * r), q4.identity(), s3.setScalar(1 - u * 0.4)));
    }
    dropM.instanceMatrix.needsUpdate = true;
    for (const b of balloons) { b.b.rotation.z = Math.sin(time * 1.3 + b.k * 1.7) * 0.09; b.b.rotation.x = Math.cos(time * 1.1 + b.k) * 0.07; }
    chefHats.forEach((h, k) => { h.position.y = TOP + 0.6 + Math.sin(time * 2 + k * 2) * 0.1; h.rotation.y = time * 0.8 + k; });
    bigPizza.rotateY(dt * 0.35);
    for (const f of trail) if (f.ring.visible) {
      f.life = Math.max(0, f.life - dt * 2.4);
      f.ring.material.opacity = f.life * 0.85;
      f.ring.scale.setScalar(1 - f.life * 0.24);
      f.ring.visible = f.life > 0;
    }
    if (hitT > 0) { hitT -= dt * 1.3; hitM.opacity = Math.max(0, hitT) * 0.85; hitMesh.scale.setScalar(1 + (1 - hitT) * 0.12); if (hitT <= 0) hitMesh.visible = false; }
    activeRing.material.opacity = 0.65 + Math.sin(time * 5) * 0.25;
    if (cardA) {
      const u = clamp((nowS() - cardA.t0) / cardA.dur), e = 1 - (1 - u) * (1 - u);
      flyCard.position.set(lerp(3.2, 0.4, e), 0.75 + Math.sin(u * Math.PI * 0.5) * 3.6, lerp(-1.7, 1.2, e));
      flyCard.rotation.set(e * 1.1, -0.35 + e * (TAU + 0.35 + (cam.yawNow || 0)), 0);
    }
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now; time += dt; frame++;
    if (frame % 12 === 1) measureInsets();
    tokensUpdate(dt, time); dieUpdate(); lotsUpdate(dt); partsUpdate(dt); ambient(dt, time);
    cameraUpdate(dt, time);
    renderer.render(scene, camera);
  }
  function start() { if (!raf && !dead && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function resize() {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(r.width, r.height, false); cam.key = ''; measureInsets(); cam.snap = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  on(document, 'visibilitychange', () => {
    if (document.hidden) { persist(); stop(); if (AC && AC.state === 'running') AC.suspend(); }
    else { start(); if (AC && AC.state === 'suspended') AC.resume(); if (V && L.G && !podiumOn) arrange(false); }
  });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); stop(); });
  on(canvas, 'webglcontextrestored', () => start());

  if (params.get('debug')) {
    // Test hooks: headless auto-play, state surgery and a screenshot helper.
    window.__pp3 = {
      L, CONFIG, cam, camera, scene, renderer, canvas, toks, SPACES, SHOPS,
      get G() { return L.G; }, get V() { return V; }, get screen() { return screen; },
      /** Runs whole games with no rendering. See simulate(). */
      sim: o => simulate(tune, o),
      /** Changes the live game through fn(G), then redraws and re-asks the pending decision. */
      set(fn) { fn(L.G); RUN++; pending = null; closeModal(); E.acts.innerHTML = ''; clearDeal(); saveGame(); syncView(false); arrange(false); present(); },
      /** Makes the next die show n by moving the rng to a state that rolls it. */
      nextRoll(n) { for (let s = 1; s < 5000; s++) { const r = makeRng(s); if (1 + Math.floor(r() * tune.dice_sides) === n) { L.rng.set(s); L.G.rs = s; return s; } } return 0; },
      speed(n) { speed = n; }, toScreen, spot, plotPos,
      lotPt: i => toScreen(lotP(i)),
      shot(q = 0.85) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
    };
  }

  setMuted(SAVE.muted); setSpeed(SAVE.fast);
  resize();
  goTitle();
  if (saveNote) persist();
  start();
  if (params.get('scene') === 'game') startGame(!!SAVE.game);

  return () => {
    dead = true; RUN++; stop(); pending = null;
    ro.disconnect();
    clearInterval(musicTimer);
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    for (const k in imgs) { imgs[k].im.onload = null; imgs[k].cbs = []; }
    persist(); // SAVE.game already holds the last decision point
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
      if (o.isInstancedMesh) o.dispose();
    });
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__pp3) delete window.__pp3;
    L.drop(); V = null;
    root.innerHTML = '';
  };
}
