// Ported from prototypes/pumocman/pumopolis by tools/port/port_pumopolis.py; edit here, not there.
// @ts-nocheck -- the engine came from a plain-JS prototype; it is not typed yet.
import { CONFIG } from './config';

const MARKUP = `
<section id="title" class="scr on">
  <div class="bg"></div>
  <a class="corner games" href="/juegos" data-nav="/juegos" aria-label="Volver a PUMO GAMES">←</a>
  <button class="corner" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="wrap">
    <div class="head">
      <div class="cover" role="img" aria-label="Pumo en la ciudad de las pizzas"></div>
    </div>
    <div class="head">
      <h1 class="logo">Pumo<b>Polis</b></h1>
      <p class="tag">Recorre la ciudad, compra pizzerías y cobra cuando caigan en ellas.</p>
      <div class="stack" style="margin:12px auto 0">
        <button class="btn go" data-a="continue" hidden>\uE675 Continuar partida</button>
        <button class="btn go" data-a="new">\uE62A Nueva partida</button>
        <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
        <a class="btn ghost" href="/juegos" data-nav="/juegos">\uE646 Más juegos PUMO GAMES</a>
      </div>
      <p class="stats" id="stats"></p>
    </div>
  </div>
</section>

<section id="setup" class="scr">
  <div class="bg"></div>
  <div class="wrap">
    <h2>¿Contra quién juegas?</h2>
    <p class="lbl">Tú eres Pumo. Elige de 1 a 3 rivales. Toca <b>Compu</b> o <b>Amigo</b>.</p>
    <div class="rivals" id="rivals"></div>
    <p class="lbl">¿Cuánto dura?</p>
    <div class="chips" id="len"></div>
    <div class="row" style="margin-top:8px">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="start">¡A jugar!</button>
    </div>
  </div>
</section>

<section id="help" class="scr">
  <div class="bg"></div>
  <div class="wrap">
    <h2>¿Cómo se juega?</h2>
    <ul class="rules">
      <li><i>\uE62A</i><span>Tira el dado y avanza por la ciudad.</span></li>
      <li><i><img src="/games/pumopolis/ing/queso.webp" alt=""></i><span>¿Caes en una pizzería libre? <b>¡Cómprala!</b></span></li>
      <li><i><span class="coin"></span></i><span>Si otro cae en tu pizzería, <b>te paga</b>.</span></li>
      <li><i id="helpHouse"></i><span>Al comprar aparece <b>tu casita</b>. Cae otra vez en ella para construir más: cobra más.</span></li>
      <li><i><img src="/games/pumopolis/art/emblem.webp" alt=""></i><span>La última mejora pone el <b>símbolo PUMO</b>: ¡la pizzería que más cobra!</span></li>
      <li><i>\uE65A</i><span>Junta las 3 pizzerías del mismo barrio (mismo color): <b>¡cobras el doble!</b></span></li>
      <li><i>\uE658</i><span><b>Sorpresa del chef</b>: una carta con premio… o con un lío.</span></li>
      <li><i><img src="/games/pumopolis/art/pizza_entera.webp" alt=""></i><span>Cada vez que pasas por el <b>Horno de salida</b> cobras un bono.</span></li>
      <li><i>\uE697</i><span>Al final de las rondas gana quien tenga más: monedas + pizzerías.</span></li>
    </ul>
    <button class="btn go" data-a="back">¡Entendido!</button>
  </div>
</section>

<section id="game" class="scr">
  <div class="bg"></div>
  <div class="lay">
    <div class="players" id="players"></div>
    <div class="board" id="board">
      <div class="center">
        <div class="ctop">
          <button class="mini" data-a="pause" aria-label="Menú">\uE669</button>
          <span class="round" id="round"></span>
          <button class="mini" data-a="mute" aria-label="Sonido">\uE699</button>
        </div>
        <div class="msg"><b id="msgT"></b><span id="msgS"></span></div>
        <div class="mid" id="mid"></div>
        <div class="acts" id="acts"></div>
      </div>
    </div>
  </div>
</section>

<div class="modal" id="modal"><div class="box" id="box"></div></div>

`;

/**
 * Mounts PumoPolis into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the turn loop, sound and every listener.
 */
export function mount(root, nav) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); offs.push(() => el.removeEventListener(type, fn, opts)); };

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);

  // ---- Randomness: gameplay (dice, cards, deck) through the seeded rng(); effects through fxRand() ----
  function makeRng(s) { let a = s >>> 0 || 1; const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.get = () => a; f.set = v => { a = v >>> 0; }; return f; }
  const rng = makeRng(+(params.get('seed') ?? CONFIG.seed));
  const fxRand = makeRng(97531);
  const ri = n => Math.floor(rng() * n);

  // ---- Save: one versioned key, kept apart from PumocMan's ----
  const KEY = 'pumopolis.save';
  function loadSave() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* bad save */ }
    if (!s || s.v !== 1) s = { v: 1 };
    s.muted = !!s.muted; s.stats = s.stats || { games: 0, wins: 0 }; s.game = s.game || null;
    s.setup = s.setup || { rivals: { broccoli: 'cpu', carrot: 'cpu' }, len: 'normal' };
    return s;
  }
  const SAVE = loadSave();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage full or blocked: play on */ } }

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
  const sfx = {
    click: () => tone(700, 0.07, 'square', 0.12),
    hop: () => tone(380 + fxRand() * 120, 0.09, 'triangle', 0.3, 760),
    tick: () => tone(180 + fxRand() * 260, 0.035, 'square', 0.08),
    coin: () => { tone(988, 0.08, 'square', 0.16); tone(1319, 0.16, 'square', 0.16, 0, 0.07); },
    pay: () => { tone(420, 0.12, 'sawtooth', 0.13); tone(300, 0.25, 'sawtooth', 0.13, 160, 0.1); },
    buy: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.13, 'triangle', 0.28, 0, i * 0.07)),
    top: () => [784, 988, 1175].forEach((f, i) => tone(f, 0.1, 'square', 0.14, 0, i * 0.06)),
    card: () => { tone(400, 0.35, 'sine', 0.25, 1100); tone(1200, 0.2, 'triangle', 0.12, 0, 0.3); },
    boing: () => tone(140, 0.35, 'sine', 0.35, 480),
    win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.15, 'triangle', 0.3, 0, i * 0.13)),
  };
  function setMuted(m) { SAVE.muted = m; persist(); root.querySelectorAll('[data-a="mute"]').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; }); }

  // ---- The city ----
  const CHARS = {
    pumo: { name: 'Pumo', img: 'purple_hero', col: '#8a4dff' },
    broccoli: { name: 'Brócoli', img: 'broccoli', col: '#36b24f' },
    carrot: { name: 'Zanahoria', img: 'carrot', col: '#ff8a1c' },
    eggplant: { name: 'Berenjena', img: 'eggplant', col: '#b04ad8' },
    cauliflower: { name: 'Coliflor', img: 'cauliflower', col: '#5fb8e8' },
  };
  const charImg = c => `/games/pumopolis/chars/${CHARS[c].img}.webp`;
  const BARRIOS = [
    { id: 'queso', name: 'Barrio Queso', col: '#f2b705', shops: ['Calle Mozzarella', 'Plaza Gouda', 'Pasaje Cheddar'] },
    { id: 'tomate', name: 'Barrio Tomate', col: '#ff4b3e', shops: ['Avenida Salsa', 'Calle Tomatito', 'Rincón Pomodoro'] },
    { id: 'champinon', name: 'Barrio Champiñón', col: '#a8744a', shops: ['Bosque Hongo', 'Calle Seta', 'Plaza Portobello'] },
    { id: 'albahaca', name: 'Barrio Albahaca', col: '#2fa84a', shops: ['Jardín Pesto', 'Huerta Verde', 'Calle Orégano'] },
    { id: 'pina', name: 'Barrio Piña', col: '#ff8f1a', shops: ['Playa Piña', 'Isla Tropical', 'Muelle Coco'] },
    { id: 'pepperoni', name: 'Barrio Pepperoni', col: '#d92a7a', shops: ['Torre Pepperoni', 'Mirador Picante', 'Cima Salami'] },
  ];
  const SPECIAL = {
    start: { name: 'Horno de salida', lb: 'Salida', img: '/games/pumopolis/art/pizza_entera.webp' },
    park: { name: 'Plaza del Parque', lb: 'Parque', em: '\uE696' },
    party: { name: 'Fiesta de pizza', lb: 'Fiesta', em: '\uE670' },
    jam: { name: 'Atasco de delivery', lb: 'Atasco', em: '\uE66B' },
    chef: { name: 'Sorpresa del chef', lb: 'Sorpresa', em: '?' },
  };
  // 24 spaces round a 7×7 ring, clockwise from the top-left corner. Letters: barrio + its shop number.
  const RING = ['start', 'q0', 'q1', 'q2', 't0', 't1', 'park', 't2', 'chef', 'c0', 'c1', 'c2', 'party', 'a0', 'a1', 'a2', 'p0', 'p1', 'jam', 'p2', 'chef', 'r0', 'r1', 'r2'];
  const GL = { q: 0, t: 1, c: 2, a: 3, p: 4, r: 5 };
  const SPACES = RING.map(k => SPECIAL[k] ? { kind: k, ...SPECIAL[k] } : { kind: 'shop', g: GL[k[0]], k: +k[1], name: BARRIOS[GL[k[0]]].shops[+k[1]] });
  const N = SPACES.length;
  /** Grid cell (row, col) of ring space i. */
  function rc(i) { if (i <= 6) return [0, i]; if (i <= 12) return [i - 6, 6]; if (i <= 18) return [6, 18 - i]; return [24 - i, 0]; }

  // ---- Money rules (all from config) ----
  const price = sp => tune.price_first + sp.g * tune.price_step + sp.k * 5;
  const toppingCost = sp => Math.round(price(sp) * tune.topping_cost_pct / 5) * 5;
  const ownsBarrio = (pi, g) => SPACES.every((s, i) => s.kind !== 'shop' || s.g !== g || G.owner[i] === pi);
  function rent(i) {
    const sp = SPACES[i], o = G.owner[i]; if (o < 0) return 0;
    const base = price(sp) * tune.rent_pct * (1 + G.tops[i] * tune.topping_rent_add) * (ownsBarrio(o, sp.g) ? tune.barrio_rent_mult : 1);
    return Math.max(5, Math.round(base / 5) * 5);
  }
  /** A little pizzería in colour col: pizza roof, coloured walls, white door. */
  const house = (col, cls = '') => `<svg class="${cls}" viewBox="0 0 20 22" aria-hidden="true"><path d="M1.5 10.5 10 2.2l8.5 8.3z" fill="#ffcf2e" stroke="#c77a00" stroke-width="1.2" stroke-linejoin="round"/><circle cx="8" cy="7.6" r="1.3" fill="#d92a2a"/><circle cx="12.2" cy="8.6" r="1.1" fill="#d92a2a"/><rect x="3.8" y="10.5" width="12.4" height="10" rx="1.6" fill="${col}" stroke="#fff" stroke-width="1.2"/><rect x="8.2" y="14" width="3.6" height="6.5" rx="1" fill="#fff"/></svg>`;
  /** What stands on a pizzería: 'casitas' below the top level, the PUMO emblem at it. */
  const isPumo = i => G.tops[i] >= tune.max_toppings;
  // Buying puts up the first casita; each upgrade adds one more, and the last one turns them into the emblem.
  const bldText = n => n >= tune.max_toppings ? 'símbolo PUMO' : n === 0 ? '1 casita' : `${n + 1} casitas`;
  const nextText = i => G.tops[i] + 1 >= tune.max_toppings ? 'el símbolo PUMO' : 'otra casita';
  const shopsOf = pi => G.owner.reduce((n, o) => n + (o === pi), 0);
  const worth = pi => G.players[pi].coins + SPACES.reduce((w, s, i) => w + (G.owner[i] === pi ? price(s) + G.tops[i] * toppingCost(s) : 0), 0);
  const cardAmt = n => Math.max(5, Math.round(n * tune.card_scale / 5) * 5);

  // ---- Sorpresa del chef cards ----
  const CARDS = [
    { hat: '\uE697', t: '¡Concurso de pizza!', d: a => `Ganaste el primer premio: cobras ${a(50)}.`, run: async p => gain(p, cardAmt(50)) },
    { hat: '\uE63E', t: 'Se quemó la masa', d: a => `Pagas ${a(30)} al horno.`, run: async p => pay(p, null, cardAmt(30)) },
    { hat: '\uE674', t: '¡Al horno!', d: () => 'Vuelas al Horno de salida y cobras el bono.', run: async p => { await moveSteps(p, (N - p.pos) % N || N); return land(p); } },
    { hat: '\uE66B', t: 'Delivery en moto', d: () => 'Avanzas 3 casillas.', run: async p => { await moveSteps(p, 3); return land(p); } },
    { hat: '\uE61F', t: 'Olvidaste el queso', d: () => 'Vuelves 2 casillas atrás.', run: async p => { await moveSteps(p, -2); return land(p); } },
    { hat: '\uE616', t: '¡Es tu cumpleaños!', d: a => `Cada jugador te regala ${a(15)}.`, run: async p => { for (const q of others(p)) { await pay(q, p, cardAmt(15)); if (G.over) return; } } },
    { hat: '\uE66F', t: 'Reparto a domicilio', d: a => `Cobras ${a(10)} por cada pizzería tuya.`, run: async p => gain(p, cardAmt(10) * shopsOf(p.i)) },
    { hat: '\uE689', t: 'Limpieza de hornos', d: a => `Pagas ${a(10)} por cada casita (o símbolo PUMO) que tengas.`, run: async p => { const n = G.tops.reduce((s, t, i) => s + (G.owner[i] === p.i ? t : 0), 0); if (n) await pay(p, null, cardAmt(10) * n); else say('¡Sin casitas, sin limpieza!', 'No pagas nada.'); } },
    { hat: '\uE655', t: 'Propina generosa', d: a => `Un cliente feliz te deja ${a(25)}.`, run: async p => gain(p, cardAmt(25)) },
    { hat: '\uE647', t: 'Calle cortada', d: () => 'Pierdes tu próximo turno.', run: async p => { p.skip = Math.max(p.skip, 1); } },
    { hat: '\uE659', t: '¡Casita gratis!', d: () => 'Una de tus pizzerías sube un nivel.', run: async p => freeTopping(p) },
    { hat: '\uE649', t: 'Pizza para todos', d: a => `Le regalas ${a(10)} a cada jugador.`, run: async p => { for (const q of others(p)) { await pay(p, q, cardAmt(10)); if (G.over) return; } } },
  ];

  // ---- Game state ----
  let G = null;      // the game in play (saved at every turn boundary)
  let RUN = 0;       // bumps when a game is left, so its pending waits stop
  const STOP = { stop: true };
  let pending = null;
  const wait = s => { const my = RUN; return new Promise((res, rej) => setTimeout(() => (my === RUN ? res() : rej(STOP)), s * 1000)); };
  const cur = () => G.players[G.turn];
  const others = p => G.players.filter(q => q !== p);

  function newGame(setup) {
    const players = [{ c: 'pumo', human: true }];
    for (const c of Object.keys(CHARS)) if (c !== 'pumo' && setup.rivals[c]) players.push({ c, human: setup.rivals[c] === 'friend' });
    const lens = { short: Math.max(3, tune.rounds - 4), normal: tune.rounds, long: tune.rounds + 8 };
    G = {
      players: players.map((p, i) => ({ i, c: p.c, human: p.human, name: CHARS[p.c].name, coins: tune.start_coins, pos: 0, skip: 0 })),
      owner: Array(N).fill(-1), tops: Array(N).fill(0), turn: 0, round: 1, rounds: lens[setup.len] || tune.rounds, deck: [], over: false,
    };
  }
  function saveGame() { if (!G || G.over) { SAVE.game = null; } else { G.rs = rng.get(); SAVE.game = JSON.parse(JSON.stringify(G)); } persist(); }

  // ---- Screens ----
  function show(id) { root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); }
  function goTitle() {
    RUN++; if (pending) { pending.rej(STOP); pending = null; }
    closeModal(); show('title');
    $('[data-a="continue"]').hidden = !SAVE.game;
    const st = SAVE.stats; $('#stats').textContent = st.games ? `Partidas: ${st.games} · Ganadas por ti: ${st.wins}` : '';
  }
  function openSetup() {
    const s = SAVE.setup;
    $('#rivals').innerHTML = Object.keys(CHARS).filter(c => c !== 'pumo').map(c => `
      <button class="rv${s.rivals[c] ? ' on' : ''}" data-rv="${c}" style="--pc:${CHARS[c].col}">
        <img src="${charImg(c)}" alt=""><div class="nm">${CHARS[c].name}</div>
        <div class="who"><span data-who="cpu" class="${s.rivals[c] !== 'friend' ? 'on' : ''}">\uE67A Compu</span><span data-who="friend" class="${s.rivals[c] === 'friend' ? 'on' : ''}">\uE633 Amigo</span></div>
      </button>`).join('');
    const lens = [['short', `Corta · ${Math.max(3, tune.rounds - 4)} rondas`], ['normal', `Normal · ${tune.rounds}`], ['long', `Larga · ${tune.rounds + 8}`]];
    $('#len').innerHTML = lens.map(([k, n]) => `<button class="chip${s.len === k ? ' on' : ''}" data-len="${k}">${n}</button>`).join('');
    show('setup');
  }

  // ---- Board ----
  const board = $('#board');
  function buildBoard() {
    board.querySelectorAll('.cell, .tok').forEach(e => e.remove());
    SPACES.forEach((sp, i) => {
      const [r, c] = rc(i), el = document.createElement('div');
      el.className = 'cell'; el.dataset.i = i; el.style.gridArea = `${r + 1} / ${c + 1}`;
      if (sp.kind === 'shop') {
        const b = BARRIOS[sp.g]; el.style.setProperty('--gc', b.col);
        el.innerHTML = `<i class="band"></i><img class="ic" src="/games/pumopolis/ing/${b.id}.webp" alt=""><span class="pr"><span class="coin"></span>${price(sp)}</span><span class="tp"></span><span class="ob"><img alt=""></span>`;
      } else {
        el.classList.add('sp'); if (sp.kind === 'chef') el.classList.add('chef');
        el.innerHTML = (sp.img ? `<img class="em" src="${sp.img}" alt="">` : `<span class="em">${sp.em}</span>`) + `<span class="lb">${sp.lb}</span>`;
      }
      board.appendChild(el);
    });
    G.players.forEach(p => {
      const t = document.createElement('div'); t.className = 'tok'; t.id = 'tok' + p.i;
      t.innerHTML = `<img src="${charImg(p.c)}" alt="${p.name}">`; board.appendChild(t);
    });
  }
  const cellEl = i => board.querySelector(`.cell[data-i="${i}"]`);
  function renderCells() {
    SPACES.forEach((sp, i) => {
      if (sp.kind !== 'shop') return;
      const el = cellEl(i), o = G.owner[i];
      el.classList.toggle('own', o >= 0);
      if (o >= 0) { const p = G.players[o]; el.style.setProperty('--oc', CHARS[p.c].col); const im = el.querySelector('.ob img'); if (!im.src.endsWith(charImg(p.c))) im.src = charImg(p.c); }
      const tp = el.querySelector('.tp'), n = o >= 0 ? G.tops[i] : 0, key = n + ':' + o;
      if (tp.dataset.k !== key) {
        const grew = tp.dataset.k && n > +tp.dataset.k.split(':')[0], col = o >= 0 ? CHARS[G.players[o].c].col : '#fff';
        const fresh = grew || (o >= 0 && tp.dataset.k && tp.dataset.k.split(':')[1] !== String(o)), hs = o < 0 ? 0 : n + 1;
        tp.className = 'tp n' + hs;
        tp.innerHTML = n >= tune.max_toppings ? `<img class="${fresh ? 'new' : ''}" src="/games/pumopolis/art/emblem.webp" alt="PUMO">` : Array.from({ length: hs }, (_, k) => house(col, fresh && k === hs - 1 ? 'new' : '')).join('');
        tp.dataset.k = key;
      }
      el.classList.toggle('pumo', n >= tune.max_toppings);
    });
  }
  /** Board-relative centre of space i, in px, with a per-token offset when several share it. */
  function spot(i, k = 0, n = 1) {
    const [r, c] = rc(i), cs = board.clientWidth / 7;
    const off = n === 1 ? [[0, 0]] : n === 2 ? [[-0.2, 0], [0.2, 0]] : n === 3 ? [[-0.22, 0.08], [0.22, 0.08], [0, -0.16]] : [[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.16], [0.2, 0.16]];
    return { x: (c + 0.5 + off[k][0]) * cs, y: (r + 0.62 + off[k][1]) * cs, cs, n };
  }
  function renderTokens() {
    board.style.setProperty('--hop', tune.hop_time + 's');
    const groups = {};
    G.players.forEach(p => (groups[p.pos] = groups[p.pos] || []).push(p));
    for (const [pos, ps] of Object.entries(groups)) ps.forEach((p, k) => {
      const s = spot(+pos, k, ps.length), t = $('#tok' + p.i), sz = s.cs * (ps.length > 1 ? 0.58 : 0.8);
      t.style.left = s.x + 'px'; t.style.top = s.y + 'px'; t.style.width = sz + 'px'; t.style.height = sz + 'px';
      t.classList.toggle('cur', p === cur() && !G.over); t.style.zIndex = p === cur() ? 5 : 4;
    });
  }
  function renderPlayers() {
    const box = $('#players');
    box.classList.toggle('four', G.players.length > 3);
    if (box.children.length !== G.players.length) box.innerHTML = G.players.map(p => `
      <div class="pl" id="pl${p.i}" style="--pc:${CHARS[p.c].col}"><img src="${charImg(p.c)}" alt="">
        <div class="t"><div class="n">${p.i === 0 && G.players.length > 3 ? 'Tú' : p.name + (p.i === 0 ? ' (tú)' : '')}${p.i === 0 ? '' : p.human ? ' \uE633' : ' \uE67A'}</div><div class="m"><span class="coin"></span><span class="v"></span></div><div class="s"></div></div></div>`).join('');
    G.players.forEach(p => {
      const el = $('#pl' + p.i), v = el.querySelector('.v');
      if (v.textContent !== String(p.coins)) { if (v.textContent) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } v.textContent = p.coins; }
      const n = shopsOf(p.i); el.querySelector('.s').textContent = `\uE674 ${n}` + (p.skip ? ' · \uE66B' : ''); el.title = `${n} pizzerías`;
      el.classList.toggle('cur', p === cur() && !G.over);
    });
  }
  function renderAll() { renderCells(); renderTokens(); renderPlayers(); $('#round').textContent = `Ronda ${Math.min(G.round, G.rounds)} de ${G.rounds}`; }
  on(window, 'resize', () => { if (G && $('#game').classList.contains('on')) { renderTokens(); } });

  // ---- Centre panel ----
  function say(t, s = '') { $('#msgT').textContent = t; $('#msgS').textContent = s; }
  function showDie(n) {
    const d = document.createElement('div'); d.className = 'die'; d.id = 'die'; $('#mid').replaceChildren(d); setDie(n); return d;
  }
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function setDie(n) {
    const d = $('#die'); if (!d) return;
    d.innerHTML = PIPS[n] ? Array.from({ length: 9 }, (_, k) => `<i class="${PIPS[n].includes(k) ? 'v' : ''}"></i>`).join('') : `<span class="num">${n}</span>`;
  }
  function showDeal(i, lines) {
    const sp = SPACES[i], b = BARRIOS[sp.g];
    $('#mid').innerHTML = `<div class="deal" style="--gc:${b.col}"><div class="hd">${b.name}</div><div class="bd"><img src="/games/pumopolis/ing/${b.id}.webp" alt="">
      <div><div class="nm">${sp.name}</div>${lines.map(l => `<div class="ln">${l}</div>`).join('')}</div></div></div>`;
  }
  /** Shows buttons and waits for the human to pick one. Resolves with the button's key. */
  function choose(opts) {
    return new Promise((res, rej) => {
      pending = { res, rej };
      $('#acts').innerHTML = opts.map(o => `<button class="btn ${o.cls || ''}" data-ch="${o.k}">${o.label}</button>`).join('');
    });
  }
  $('#acts').addEventListener('click', e => {
    const b = e.target.closest('[data-ch]'); if (!b || !pending) return;
    ac(); sfx.click(); const p = pending; pending = null; $('#acts').innerHTML = ''; p.res(b.dataset.ch);
  });

  // ---- Effects ----
  function floatAt(i, text, cls) {
    const p = spot(i), f = document.createElement('div');
    f.className = 'float ' + cls; f.textContent = text; f.style.left = p.x + 'px'; f.style.top = (p.y - p.cs * 0.3) + 'px';
    board.appendChild(f); setTimeout(() => f.remove(), 1500);
  }
  function sparks(i, col, n = 12) {
    const p = spot(i);
    for (let k = 0; k < n; k++) {
      const s = document.createElement('i'), a = fxRand() * Math.PI * 2, r = p.cs * (0.6 + fxRand() * 0.8);
      s.className = 'spark'; s.style.left = p.x + 'px'; s.style.top = (p.y - p.cs * 0.1) + 'px'; s.style.background = k % 2 ? col : '#ffe15a';
      s.style.setProperty('--dx', Math.cos(a) * r + 'px'); s.style.setProperty('--dy', Math.sin(a) * r + 'px');
      board.appendChild(s); setTimeout(() => s.remove(), 800);
    }
  }
  function hit(i) { const el = cellEl(i); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  function confetti(n = 90) {
    const cols = ['#ffcf2e', '#ff4b3e', '#36b24f', '#8a4dff', '#5fb8e8', '#ff8a1c', '#fff'];
    for (let k = 0; k < n; k++) {
      const c = document.createElement('i'); c.className = 'conf';
      c.style.left = fxRand() * 100 + 'vw'; c.style.background = cols[k % cols.length];
      c.style.animationDuration = 1.8 + fxRand() * 1.8 + 's'; c.style.animationDelay = fxRand() * 0.6 + 's';
      c.style.setProperty('--dx', (fxRand() - 0.5) * 200 + 'px'); c.style.setProperty('--r', fxRand() * 900 + 'deg');
      root.appendChild(c); setTimeout(() => c.remove(), 4500);
    }
  }

  // ---- Money moves ----
  async function gain(p, amt) {
    if (amt <= 0) return; p.coins += amt; sfx.coin(); floatAt(p.pos, `+${amt}`, 'up'); renderPlayers(); await wait(0.5);
  }
  /** p pays amt to q (or to the city when q is null). Running out of coins ends the game. */
  async function pay(p, q, amt) {
    const paid = Math.min(amt, p.coins);
    p.coins -= paid; if (q) q.coins += paid;
    sfx.pay(); floatAt(p.pos, `-${paid}`, 'dn'); if (q) setTimeout(() => { sfx.coin(); floatAt(q.pos, `+${paid}`, 'up'); }, 350);
    renderPlayers(); await wait(0.7);
    if (paid < amt) { G.over = true; G.why = `¡${p.name} se quedó sin monedas!`; }
  }
  async function freeTopping(p) {
    const mine = SPACES.map((s, i) => i).filter(i => G.owner[i] === p.i && G.tops[i] < tune.max_toppings);
    if (!mine.length) { say('No tienes dónde ponerlo', 'Compra pizzerías para usar esta carta.'); await wait(1); return; }
    const i = mine[ri(mine.length)]; G.tops[i]++; renderCells(); hit(i); sparks(i, '#ff4b3e'); sfx.top();
    say(isPumo(i) ? `¡Símbolo PUMO en ${SPACES[i].name}!` : `¡Casita en ${SPACES[i].name}!`, `Ahora cobra ${rent(i)}.`); await wait(1.2);
  }

  // ---- Turn flow ----
  async function rollDice() {
    const d = showDie(1 + Math.floor(fxRand() * 6)); d.classList.add('roll');
    const end = performance.now() + tune.dice_time * 1000;
    while (performance.now() < end) { setDie(1 + Math.floor(fxRand() * Math.min(6, tune.dice_sides))); sfx.tick(); await wait(0.07); }
    const n = 1 + ri(tune.dice_sides);
    d.classList.remove('roll'); setDie(n); d.classList.add('land'); sfx.boing();
    return n;
  }
  /** Moves p one space at a time (negative goes back). Passing or landing on the Horno pays the bonus. */
  async function moveSteps(p, n) {
    const dir = Math.sign(n);
    for (let k = 0; k < Math.abs(n); k++) {
      p.pos = (p.pos + dir + N) % N; renderTokens();
      const t = $('#tok' + p.i); t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); sfx.hop();
      await wait(tune.hop_time);
      if (dir > 0 && p.pos === 0 && tune.start_bonus > 0) { say('¡Pasaste por el Horno!', `Cobras ${tune.start_bonus} de bono.`); await gain(p, tune.start_bonus); }
    }
  }
  /** Resolves the space p stands on. Returns 'again' when p rolls once more. */
  async function land(p) {
    const i = p.pos, sp = SPACES[i]; hit(i);
    if (sp.kind === 'start') { say('Horno de salida', '¡Huele a pizza recién hecha!'); await wait(0.8); return; }
    if (sp.kind === 'park') { say('Plaza del Parque', `${p.name} descansa un ratito. No pasa nada.`); await wait(1.1); return; }
    if (sp.kind === 'jam') {
      p.skip = tune.jam_turns; renderPlayers(); say('¡Atasco de delivery!', tune.jam_turns ? `${p.name} pierde ${tune.jam_turns === 1 ? 'el próximo turno' : tune.jam_turns + ' turnos'}.` : 'Por suerte se despeja rápido.');
      floatAt(i, '\uE66B', 'ev'); await wait(1.3); return;
    }
    if (sp.kind === 'party') {
      say('¡Fiesta de pizza!', `Cada jugador le regala ${tune.party_gift} a ${p.name}.`); sparks(i, '#ff4b3e', 16); await wait(0.6);
      for (const q of others(p)) { await pay(q, p, tune.party_gift); if (G.over) return; }
      return;
    }
    if (sp.kind === 'chef') return drawCard(p);
    // A pizzería
    const o = G.owner[i];
    if (o < 0) {
      const cost = price(sp);
      showDeal(i, [`Precio: <span class="coin"></span><b>${cost}</b>`, `Cobra: <span class="coin"></span>${Math.max(5, Math.round(cost * tune.rent_pct / 5) * 5)} por visita`]);
      if (p.coins < cost) { say('Pizzería libre', `${p.name} no tiene monedas suficientes.`); await wait(1.3); return; }
      say('¡Pizzería libre!', `¿${p.human ? 'La compras' : 'La comprará'}?`);
      let yes;
      if (p.human) yes = (await choose([{ k: 'buy', label: `Comprar · ${cost}`, cls: 'go' }, { k: 'no', label: 'No, gracias', cls: 'ghost' }])) === 'buy';
      else { await wait(tune.cpu_think); yes = p.coins - cost >= tune.cpu_reserve; }
      if (!yes) { say('No la compra', 'Sigue libre para el próximo.'); await wait(0.8); return; }
      p.coins -= cost; G.owner[i] = p.i; floatAt(i, `-${cost}`, 'dn');
      renderAll(); hit(i); sparks(i, CHARS[p.c].col, 16); sfx.buy();
      const full = ownsBarrio(p.i, sp.g);
      say(full ? '¡Barrio completo!' : `¡${sp.name} es de ${p.name}!`, full ? `${p.name} cobra el doble en el ${BARRIOS[sp.g].name}.` : 'Ahora cobra a quien caiga aquí.');
      if (full) { await wait(0.3); SPACES.forEach((s, j) => { if (s.kind === 'shop' && s.g === sp.g) { hit(j); sparks(j, BARRIOS[sp.g].col, 8); } }); sfx.win(); }
      await wait(full ? 1.6 : 1.1); return;
    }
    if (o === p.i) {
      if (G.tops[i] >= tune.max_toppings) { showDeal(i, ['¡Tiene el símbolo PUMO!', `Cobra: <span class="coin"></span>${rent(i)}`]); say('¡Tu pizzería PUMO!', 'Ya está al máximo.'); await wait(1.1); return; }
      const cost = toppingCost(sp);
      G.tops[i]++; const after = rent(i); G.tops[i]--;
      showDeal(i, [`Tiene: ${bldText(G.tops[i])}`, `Cobra ahora: <span class="coin"></span>${rent(i)}`, `Con ${nextText(i)}: <span class="coin"></span><b>${after}</b>`]);
      if (p.coins < cost) { say('¡Tu pizzería!', `No alcanza para ${nextText(i)}.`); await wait(1.1); return; }
      say('¡Tu pizzería!', `¿Construir ${nextText(i)} por ${cost}?`);
      let yes;
      if (p.human) yes = (await choose([{ k: 'top', label: G.tops[i] + 1 >= tune.max_toppings ? `Poner PUMO · ${cost}` : `\uE659 Casita · ${cost}`, cls: 'go' }, { k: 'no', label: 'Ahora no', cls: 'ghost' }])) === 'top';
      else { await wait(tune.cpu_think); yes = p.coins - cost >= tune.cpu_reserve; }
      if (!yes) return;
      p.coins -= cost; G.tops[i]++; floatAt(i, `-${cost}`, 'dn'); renderAll(); hit(i);
      if (isPumo(i)) { sparks(i, '#ff2b2b', 22); sparks(i, '#ffe15a', 14); sfx.win(); say('¡Símbolo PUMO!', `${sp.name} es una pizzería PUMO: cobra ${rent(i)}.`); await wait(1.6); return; }
      sparks(i, CHARS[p.c].col, 14); sfx.top();
      say('¡Casita construida!', `${sp.name} ahora cobra ${rent(i)}.`); await wait(1.1); return;
    }
    const owner = G.players[o], amt = rent(i);
    showDeal(i, [`Dueño: <b>${owner.name}</b>`, `${bldText(G.tops[i])}${ownsBarrio(o, sp.g) ? ' · barrio x2' : ''}`]);
    say(`¡Pizzería de ${owner.name}!`, `${p.name} paga ${amt}.`); await wait(0.6);
    await pay(p, owner, amt);
  }
  async function drawCard(p) {
    if (!G.deck.length) { G.deck = CARDS.map((_, k) => k); for (let k = G.deck.length - 1; k > 0; k--) { const j = ri(k + 1); [G.deck[k], G.deck[j]] = [G.deck[j], G.deck[k]]; } }
    const c = CARDS[G.deck.pop()], amt = n => `<span class="coin"></span>${cardAmt(n)}`;
    say('Sorpresa del chef', `${p.name} saca una carta…`); sfx.card();
    const html = `<div class="card"><small>SORPRESA DEL CHEF</small><div class="hat">${c.hat}</div><h3>${c.t}</h3><p>${c.d(amt)}</p></div>`;
    if (p.human) await modal(html, [{ k: 'ok', label: '¡Vale!', cls: 'go' }]);
    else { modal(html, []); await wait(1.8); closeModal(); }
    say(c.t, c.d(n => cardAmt(n)).replace(/<[^>]+>/g, ''));
    return c.run(p);
  }
  async function turnLoop(my) {
    try {
      while (G && !G.over && my === RUN) {
        const p = cur(); renderAll(); showDie(1); $('#acts').innerHTML = '';
        if (p.skip > 0) {
          p.skip--; say(`${p.name} sigue en el atasco`, 'Pierde este turno. \uE66B'); floatAt(p.pos, '\uE683', 'ev'); renderPlayers(); await wait(1.4);
        } else {
          let again = true;
          while (again && !G.over) {
            again = false;
            say(`Turno de ${p.name}`, p.human ? (G.players.filter(q => q.human).length > 1 ? `Pásale el dispositivo a ${p.name}.` : 'Toca el botón para tirar el dado.') : 'Pensando…');
            if (p.human) await choose([{ k: 'roll', label: '\uE62A Tirar dado', cls: 'go' }]); else await wait(tune.cpu_think);
            const n = await rollDice(); say(`¡Sacó ${n}!`, '');
            await wait(0.3); await moveSteps(p, n); await wait(0.15);
            again = (await land(p)) === 'again';
          }
        }
        if (G.over) break;
        G.turn = (G.turn + 1) % G.players.length;
        if (G.turn === 0) { G.round++; if (G.round > G.rounds) { G.over = true; G.why = '¡Se acabaron las rondas!'; break; } }
        saveGame();
      }
      if (G && G.over && my === RUN) endGame();
    } catch (e) { if (e !== STOP) throw e; }
  }
  function endGame() {
    renderAll(); $('#acts').innerHTML = '';
    const order = G.players.map(p => ({ p, w: worth(p.i) })).sort((a, b) => b.w - a.w);
    const win = order[0].p, tie = order.length > 1 && order[1].w === order[0].w;
    SAVE.stats.games++; if (win.i === 0 && !tie) SAVE.stats.wins++; SAVE.game = null; persist();
    say(tie ? '¡Empate!' : `¡Ganó ${win.name}!`, G.why);
    sfx.win(); confetti();
    const medal = ['\uE667', '\uE668', '\uE680', '4º'];
    modal(`<div style="font-size:15px;opacity:.85">${G.why}</div>
      <img class="winner" src="${charImg(win.c)}" alt="">
      <h3>${tie ? '¡Empate!' : win.i === 0 ? '¡Ganaste, Pumo!' : `¡Ganó ${win.name}!`}</h3>
      <div class="pod">${order.map((o, k) => `<div><span class="pos">${medal[k]}</span><img src="${charImg(o.p.c)}" alt=""><span>${o.p.name}<small><span class="coin"></span>${o.p.coins} + ${shopsOf(o.p.i)} pizzerías</small></span><span class="w">${o.w}<small>total</small></span></div>`).join('')}</div>
      <div class="row"><button class="btn ghost" data-m="menu">Menú</button><button class="btn go" data-m="again">Otra vez</button></div>`, null).then(k => {
      if (k === 'again') startGame(); else goTitle();
    });
  }
  function startGame(resume) {
    RUN++; const my = RUN; if (pending) { pending.rej(STOP); pending = null; }
    closeModal();
    if (resume && SAVE.game) { G = SAVE.game; rng.set(G.rs); } else { newGame(SAVE.setup); saveGame(); }
    show('game'); $('#players').innerHTML = ''; buildBoard(); renderAll();
    requestAnimationFrame(() => { renderTokens(); turnLoop(my); });
  }

  // ---- Modal ----
  let modalRes = null;
  /** Opens the modal; buttons may be passed or written with data-m. Resolves with the key tapped. */
  function modal(html, btns) {
    $('#box').innerHTML = html + (btns && btns.length ? `<div class="row">${btns.map(b => `<button class="btn ${b.cls || ''}" data-m="${b.k}">${b.label}</button>`).join('')}</div>` : '');
    $('#modal').classList.add('on');
    return new Promise(res => { modalRes = res; });
  }
  function closeModal() { $('#modal').classList.remove('on'); modalRes = null; }
  $('#modal').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    ac(); sfx.click(); const r = modalRes; closeModal(); if (r) r(b.dataset.m);
  });

  // ---- Info: tap a space to read it ----
  board.addEventListener('click', e => {
    const el = e.target.closest('.cell'); if (!el || !G || $('#modal').classList.contains('on')) return;
    const i = +el.dataset.i, sp = SPACES[i]; sfx.click();
    if (sp.kind !== 'shop') {
      const tx = { start: `Cada vez que pasas cobras ${tune.start_bonus}.`, park: 'Un descanso: no pasa nada.', party: `Cada jugador te regala ${tune.party_gift}.`, jam: `Pierdes ${tune.jam_turns} turno${tune.jam_turns === 1 ? '' : 's'}.`, chef: 'Sacas una carta con premio… o con un lío.' }[sp.kind];
      modal(`<h3>${sp.name}</h3><p>${tx}</p>`, [{ k: 'ok', label: 'Cerrar', cls: 'ghost' }]); return;
    }
    const b = BARRIOS[sp.g], o = G.owner[i];
    modal(`<div class="deal" style="--gc:${b.col};width:100%;margin-bottom:14px"><div class="hd">${b.name}</div><div class="bd"><img src="/games/pumopolis/ing/${b.id}.webp" alt="">
      <div><div class="nm" style="font-size:22px">${sp.name}</div>
      <div class="ln" style="font-size:15px">${o < 0 ? `Libre · precio <span class="coin"></span>${price(sp)}` : `Dueño: <b>${G.players[o].name}</b>`}</div>
      <div class="ln" style="font-size:15px">${o < 0 ? `Cobrará <span class="coin"></span>${Math.max(5, Math.round(price(sp) * tune.rent_pct / 5) * 5)}` : `Cobra <span class="coin"></span>${rent(i)} · ${bldText(G.tops[i])}`}</div>
      <div class="ln" style="font-size:13px;opacity:.75">Con las 3 del barrio cobras x${tune.barrio_rent_mult}</div></div></div></div>`, [{ k: 'ok', label: 'Cerrar', cls: 'ghost' }]);
  });

  // ---- Buttons ----
  on(root, 'click', e => {
    const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const a = e.target.closest('[data-a]'); if (a) {
      ac(); const k = a.dataset.a; if (k !== 'mute') sfx.click();
      if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); }
      else if (k === 'new') openSetup();
      else if (k === 'continue') startGame(true);
      else if (k === 'help') show('help');
      else if (k === 'back' || k === 'home') goTitle();
      else if (k === 'start') startGame(false);
      else if (k === 'pause') modal('<h3>Pausa</h3><p>La partida se guarda sola en este dispositivo.</p>', [{ k: 'games', label: 'Más juegos', cls: 'ghost' }, { k: 'menu', label: 'Menú', cls: 'ghost' }, { k: 'go', label: 'Seguir', cls: 'go' }]).then(r => { if (r === 'menu') { saveGame(); goTitle(); } else if (r === 'games') { saveGame(); nav.go('/juegos'); } });
      return;
    }
    const rv = e.target.closest('[data-rv]'); if (rv) {
      ac(); sfx.click(); const c = rv.dataset.rv, R = SAVE.setup.rivals, who = e.target.closest('[data-who]');
      if (who && R[c]) R[c] = who.dataset.who;
      else if (R[c] && Object.keys(R).length > 1) delete R[c];
      else if (!R[c] && Object.keys(R).length < 3) R[c] = 'cpu';
      else if (!R[c]) { const first = Object.keys(R)[0]; delete R[first]; R[c] = 'cpu'; }
      persist(); openSetup(); return;
    }
    const ln = e.target.closest('[data-len]'); if (ln) { ac(); sfx.click(); SAVE.setup.len = ln.dataset.len; persist(); openSetup(); }
  });
  on(window, 'keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { const b = $('#modal.on [data-m]:last-child') || $('#acts .btn.go'); if (b) { e.preventDefault(); b.click(); } }
  });
  // Leaving the page mid-turn: keep the last turn boundary in the save.
  on(document, 'visibilitychange', () => { if (document.hidden) persist(); });

  $('#helpHouse').innerHTML = house('#8a4dff').replace('<svg', '<svg width="30" height="33"');
  setMuted(SAVE.muted);
  goTitle();
  if (params.get('scene') === 'game') startGame(!!SAVE.game);

  return () => {
    RUN++; if (pending) { try { pending.rej(STOP); } catch (e) { /* already settled */ } pending = null; }
    persist(); // SAVE.game already holds the last turn-boundary snapshot
    offs.forEach(f => f());
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    root.innerHTML = '';
  };
}
