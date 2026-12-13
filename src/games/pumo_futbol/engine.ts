// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Pumo Fútbol: 3 vs 3 (plus keepers) arcade football in Three.js. You are always Pumo: one stick,
// Chutar (hold for power) and Pasar (tackle / call for the ball when you do not have it).
// Every model is built in code; gameplay randomness comes from a seeded rng.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG } from './config';

const HOME = '/games/pumocman/home/';
const STAGES = ['Octavos de final', 'Cuartos de final', 'Semifinal', '¡La gran final!'];
const STAGE_SHORT = ['Octavos', 'Cuartos', 'Semifinal', 'Final'];
import { jerseyGeometry, printKit, stripes } from './shirts';
import { clubs, fixtures } from './clubs';
const FRIEND_CSS = ['', 'hue-rotate(55deg) saturate(.85) brightness(1.2)', 'hue-rotate(-70deg) saturate(1.3)'];

const MARKUP = `
<div class="stage"></div>
<div class="bars"></div>
<div class="vign"></div>

<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <img class="emb" src="${HOME}emblem.webp" alt="PUMO">
    <h1 class="logo">PUMO <b>Fútbol</b></h1>
    <p class="tag">Elige tu club y el primer rival de la Copa o del partido rápido.</p>
    <div class="clubs">
      ${['Tu equipo','Rival · CPU'].map((title,i)=>`<label><span><i class="kit"></i>${title}</span>
        <select data-club="${i}" aria-label="${title}">${clubs.map(c=>`<option value="${c.code}">${c.name}</option>`).join('')}</select>
      </label>`).join('')}
    </div>
    <div class="modes" role="group" aria-label="Modo de juego">
      <button class="chip" data-mode="peques">\uE691 Peques</button>
      <button class="chip" data-mode="normal">\uE686 Normal</button>
    </div>
    <button class="btn go big" data-a="cup">\uE697 Jugar la Copa</button>
    <div class="row2">
      <button class="btn gold" data-a="quick">\uE662 Partido rápido</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="best"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic"><span class="mini-stick"><i></i></span><img src="${HOME}purple_hero.webp" alt=""></div><p><b>Mueve a Pumo</b> con la palanca (o con las flechas). Si tocas el balón, ¡es tuyo!</p></li>
      <li><div class="pic"><span class="mini-btn r">\uE686</span><span class="mini-bar"><i></i></span></div><p><b>Chutar:</b> toca para un tiro rápido o <b>mantén pulsado</b> para tirar con fuerza.</p></li>
      <li><div class="pic"><span class="mini-btn p">\uE653</span><img src="${HOME}purple_hero.webp" style="filter:${FRIEND_CSS[1]}" alt=""></div><p><b>Pasar</b> a un amigo. Sin balón, ese botón sirve para <b>quitarlo</b> o para pedirlo.</p></li>
      <li><div class="pic"><span class="emo">\uE687</span><img src="${HOME}cauliflower.webp" alt=""></div><p>Mete más <b>goles</b> que el rival antes de que acabe el tiempo. Si hay empate… <b>¡gol de oro!</b></p></li>
      <li><div class="pic"><span class="emo">\uE697</span><img src="${HOME}emblem.webp" alt=""></div><p>Gana <b>4 partidos</b> seguidos, cada vez más difíciles, y la <b>Copa PUMO</b> es tuya.</p></li>
    </ol>
    <p class="keys">Teclado: <b>WASD / flechas</b> mover · <b>Espacio</b> chutar · <b>K</b> o <b>Mayús</b> pasar / quitar · <b>Esc</b> pausa</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="cup">¡A jugar!</button>
    </div>
  </div>
</section>

<section class="scr game" data-s="game">
  <div class="pad"></div>
  <header class="hud">
    <button class="hbtn" data-a="pause" aria-label="Pausa">\uE671</button>
    <div class="sb">
      <div class="sbrow"><img src="${HOME}emblem.webp" alt="PUMO"><span class="tn"></span><b class="sc me">0</b><span class="clock">3:00</span><b class="sc them">0</b><span class="tn"></span></div>
      <div class="stage-l"></div>
    </div>
    <button class="hbtn mute" data-a="mute" aria-label="Sonido">\uE699</button>
  </header>
  <div class="replay">REPETICIÓN <small>toca para saltar</small></div>
  <div class="mark"><img src="${HOME}purple_hero.webp" alt=""></div>
  <div class="stick"><div class="base"></div><div class="knob"></div></div>
  <div class="tip"></div>
  <div class="btns">
    <button class="abtn bpass" aria-label="Pasar o quitar"><i>\uE653</i><small>Pasar</small><kbd>K</kbd></button>
    <button class="abtn bshoot" aria-label="Chutar"><i>\uE686</i><small>Chutar</small><kbd>Espacio</kbd></button>
  </div>
  <div class="banner"></div>
</section>

<div class="modal"><div class="card"></div></div>
<div class="fx"></div>
<div class="flash"></div>
`;

/**
 * Mounts Pumo Fútbol into root. nav.go(path) leaves for another route.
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

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hyp = Math.hypot, sign = v => (v < 0 ? -1 : 1);
  const TAU = Math.PI * 2;

  // ---- Randomness: gameplay through rng(); visual scatter and effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  let rng = makeRng(SEED);
  const fx = makeRng(SEED * 7919 + 13);

  // ---- Save ----
  const KEY = 'pumo.pumo_futbol.save';
  const blankBest = () => ({ points: 0, cups: 0, stage: 0, quick: 0 });
  let SAVE = { v: 1, muted: false, mode: 'normal', tips: 0, best: { peques: blankBest(), normal: blankBest() } };
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) SAVE = { ...SAVE, ...s, best: { peques: { ...blankBest(), ...(s.best && s.best.peques) }, normal: { ...blankBest(), ...(s.best && s.best.normal) } } };
  } catch (e) { /* no save */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }

  // ---- Sound (synthesized) ----
  let AC = null, crowdGain = null;
  function ac() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v * tune.volume, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  let noiseBuf = null;
  function getNoise() {
    if (!noiseBuf) { const n = AC.sampleRate * 2; noiseBuf = AC.createBuffer(1, n, AC.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = fx() * 2 - 1; }
    return noiseBuf;
  }
  function noise(d, v, freq, q = 1, type = 'bandpass', delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = getNoise(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(v * tune.volume, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    s.connect(f).connect(g).connect(a.destination); s.start(t0, fx() * 1.5); s.stop(t0 + d + 0.02);
  }
  /** Soft stadium murmur that swells on goals. */
  function crowdStart() {
    if (!AC || crowdGain) return;
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(); crowdGain = AC.createGain();
    s.buffer = getNoise(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.5;
    crowdGain.gain.value = 0; s.connect(f).connect(crowdGain).connect(AC.destination); s.start();
  }
  function crowdLevel(v, secs = 0.4) {
    if (!AC || !crowdGain) return;
    const g = crowdGain.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(SAVE.muted ? 0 : v * tune.volume, t + secs);
  }
  const sfx = {
    click: () => tone(660, 0.06, 'square', 0.08),
    kick: p => { noise(0.09, 0.5 + p * 0.4, 240, 1, 'lowpass'); tone(170 - p * 40, 0.12, 'sine', 0.4, 60); },
    pass: () => { noise(0.06, 0.3, 500, 1, 'lowpass'); tone(260, 0.07, 'sine', 0.22, 140); },
    bounce: v => { tone(150, 0.07, 'sine', clamp(v * 0.03, 0.04, 0.2), 90); },
    wall: () => { noise(0.08, 0.3, 320, 1.2, 'lowpass'); tone(110, 0.08, 'sine', 0.2, 70); },
    post: () => { tone(880, 0.35, 'triangle', 0.3, 820); tone(1320, 0.25, 'sine', 0.15); },
    steal: () => { noise(0.12, 0.4, 1400, 0.9); tone(520, 0.08, 'triangle', 0.2, 880); },
    miss: () => noise(0.14, 0.14, 2200, 0.8, 'highpass'),
    trap: () => tone(330, 0.05, 'sine', 0.16, 260),
    save: () => { noise(0.14, 0.45, 420, 1, 'lowpass'); tone(300, 0.14, 'triangle', 0.16, 200); },
    whistle: (n = 1) => { for (let i = 0; i < n; i++) { tone(2100, 0.2 + (i === n - 1 ? 0.25 : 0), 'square', 0.07, 2300, i * 0.32); tone(2500, 0.2 + (i === n - 1 ? 0.25 : 0), 'sine', 0.1, 2650, i * 0.32); } },
    goal: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.22, 0, i * 0.09)); noise(1.8, 0.3, 1100, 0.5, 'bandpass'); },
    sad: () => { tone(330, 0.22, 'triangle', 0.16); tone(262, 0.34, 'triangle', 0.16, 0, 0.2); noise(0.9, 0.1, 500, 0.5, 'bandpass'); },
    ooh: () => noise(0.7, 0.16, 800, 0.6, 'bandpass'),
    win: () => { [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, 0, i * 0.13)); },
    charge: p => tone(300 + p * 500, 0.05, 'sine', 0.05),
    star: i => tone(880 * Math.pow(1.26, i), 0.25, 'triangle', 0.22),
  };
  function setMuted(m) {
    SAVE.muted = m; persist();
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
    crowdLevel(M && screen === 'game' && !paused ? 0.035 : 0);
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), hud: $('.hud'), pad: $('.pad'), stick: $('.stick'), knob: $('.knob'), bshoot: $('.bshoot'), bpass: $('.bpass'),
    scMe: $('.sc.me'), scThem: $('.sc.them'), clock: $('.clock'), stageL: $('.stage-l'), banner: $('.banner'), tip: $('.tip'), mark: $('.mark'),
    modal: $('.modal'), card: $('.card'), fxl: $('.fx'), flash: $('.flash'), best: $('.best'), tpanel: $('.tpanel'),
  };
  let screen = 'title';
  function show(name) { screen = name; root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name)); root.dataset.scr = name; }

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
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 220);
  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose(); pmrem.dispose();
  track(envRT);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.26;

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  const loader = new THREE.TextureLoader();
  /** Brand image as a texture. */
  function imgTex(url) { const t = track(loader.load(url)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const std = (color, roughness = 0.6, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const basic = (color, extra = {}) => track(new THREE.MeshBasicMaterial({ color, ...extra }));
  const geo = g => track(g);
  /** Mesh with shadows. */
  function mesh(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }

  scene.background = canvasTex(8, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4aa3f5'); gr.addColorStop(0.5, '#9fd4ff'); gr.addColorStop(0.8, '#ffe9c2'); gr.addColorStop(1, '#ffd49a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.Fog('#ffe2b4', 70, 170);

  // ---- Lights (one shadow light) ----
  scene.add(new THREE.HemisphereLight('#fff1d6', '#4f7a3a', 0.95));
  const key = new THREE.DirectionalLight('#fff0d8', 3.0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1; key.shadow.camera.far = 60;
  key.shadow.camera.left = -18; key.shadow.camera.right = 18; key.shadow.camera.top = 18; key.shadow.camera.bottom = -18;
  key.shadow.bias = -0.0008; key.shadow.normalBias = 0.04; key.shadow.radius = 3; key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#c9b8ff', 0.4);
  fill.position.set(8, 8, 12); scene.add(fill);

  // =====================================================================================
  // Stadium
  // =====================================================================================
  const HL = tune.field_half_len, HW = tune.field_half_wid, GH = tune.goal_height, GD = tune.goal_depth, BH = tune.board_height;
  const PRAD = tune.player_radius, BR = tune.ball_radius;
  /** Goal widths: [0] = the goal Pumo defends (x = -HL), [1] = the goal Pumo attacks (x = +HL). */
  const GW = [tune.goal_width, tune.goal_width];
  const PIZZA_R = 2.6;
  const stadium = new THREE.Group(); scene.add(stadium);

  const far = mesh(geo(new THREE.PlaneGeometry(400, 400)), std('#6fb04a', 1), false, false);
  far.rotation.x = -Math.PI / 2; far.position.y = -0.06; stadium.add(far);
  const apron = mesh(geo(new RoundedBoxGeometry(HL * 2 + 9, 0.1, HW * 2 + 9, 2, 0.05)), std('#d2764a', 0.9), false, true);
  apron.position.y = -0.055; stadium.add(apron);

  const PPU = 40; // texture pixels per pitch unit
  const pitchTex = canvasTex(HL * 2 * PPU, HW * 2 * PPU, (g, w, h) => {
    const vr = makeRng(41), cx = w / 2, cy = h / 2;
    const stripes = Math.round(HL); // one stripe every 2 units
    for (let i = 0; i < stripes; i++) { g.fillStyle = i % 2 ? '#5fc24d' : '#54b644'; g.fillRect(i * w / stripes, 0, w / stripes + 1, h); }
    // Worn turf in front of each goal.
    for (const x of [w * 0.045, w * 0.955]) {
      const wear = g.createRadialGradient(x, h / 2, 0, x, h / 2, h * 0.14);
      wear.addColorStop(0, 'rgba(163,116,53,.55)'); wear.addColorStop(1, 'rgba(190,158,84,0)');
      g.fillStyle = wear; g.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = vr() < 0.5 ? 'rgba(255,255,200,.05)' : 'rgba(0,60,0,.05)'; g.fillRect(vr() * w, vr() * h, 2 + vr() * 5, 2); }
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 5; g.lineJoin = 'round';
    g.strokeRect(6, 6, w - 12, h - 12);
    g.beginPath(); g.moveTo(cx, 6); g.lineTo(cx, h - 6); g.stroke();
    for (const s of [0, 1]) { // areas
      const bw = (tune.goal_width + 3.4) * PPU, bd = 3.6 * PPU, x = s ? w - 6 - bd : 6;
      g.strokeRect(x, cy - bw / 2, bd, bw);
      g.beginPath(); g.arc(s ? w - 6 - bd : 6 + bd, cy, 1.5 * PPU, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2); g.stroke();
    }
    // The centre circle is a pizza
    const R = PIZZA_R * PPU;
    g.save(); g.translate(cx, cy);
    g.fillStyle = '#e2a04e'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    g.fillStyle = '#c3532a'; g.beginPath(); g.arc(0, 0, R * 0.86, 0, TAU); g.fill();
    g.fillStyle = '#ffd56e'; g.beginPath(); g.arc(0, 0, R * 0.8, 0, TAU); g.fill();
    for (let i = 0; i < 26; i++) { const a = vr() * TAU, r = Math.sqrt(vr()) * R * 0.72; g.fillStyle = `rgba(255,${180 + vr() * 50},90,.6)`; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 6 + vr() * 9, 4 + vr() * 6, vr() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + 0.4, r = i === 0 ? 0 : R * (0.3 + (i % 3) * 0.17), x = Math.cos(a) * r, y = Math.sin(a) * r;
      g.fillStyle = '#c8261a'; g.beginPath(); g.arc(x, y, R * 0.12, 0, TAU); g.fill();
      g.fillStyle = '#e04a34'; g.beginPath(); g.arc(x - 2, y - 2, R * 0.085, 0, TAU); g.fill();
    }
    for (let i = 0; i < 8; i++) { const a = i * 0.83 + 0.2, r = R * (0.25 + (i % 4) * 0.14); g.fillStyle = '#3f9b3a'; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 9, 4.5, a, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(160,80,30,.45)'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + Math.PI / 8; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84); g.lineTo(-Math.cos(a) * R * 0.84, -Math.sin(a) * R * 0.84); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R + 3, 0, TAU); g.stroke();
    g.restore();
  });
  const pitch = mesh(geo(new THREE.PlaneGeometry(HL * 2, HW * 2)), std('#ffffff', 0.95, { map: pitchTex }), false, true);
  pitch.rotation.x = -Math.PI / 2; stadium.add(pitch);

  // Boards (cream, red rail) — the end boards are laid out around each goal by layoutGoals()
  const boardMat = std('#fff8ec', 0.6), railMat = std('#e3173e', 0.45), unitBox = geo(new THREE.BoxGeometry(1, 1, 1));
  function board(x, z, lx, lz) {
    const b = mesh(unitBox, boardMat); b.scale.set(lx, BH, lz); b.position.set(x, BH / 2, z);
    const r = mesh(unitBox, railMat, false, false); r.scale.set(lx + 0.04, 0.1, lz + 0.04); r.position.set(x, BH + 0.05, z);
    stadium.add(b, r); return [b, r];
  }
  board(0, -(HW + 0.2), HL * 2 + 0.8, 0.4); board(0, HW + 0.2, HL * 2 + 0.8, 0.4);
  const endBoards = [[], []];
  for (const e of [0, 1]) for (const s of [-1, 1]) endBoards[e].push({ s, parts: board(0, 0, 0.4, 1) });

  // PUMO emblems and wordmarks on the boards (instanced)
  const embTex = imgTex(HOME + 'emblem.webp'), wordTex = imgTex(HOME + 'wordmark.webp');
  const embMat = track(new THREE.MeshStandardMaterial({ map: embTex, transparent: true, alphaTest: 0.35, roughness: 0.6 }));
  const wordMat = track(new THREE.MeshStandardMaterial({ map: wordTex, transparent: true, alphaTest: 0.35, roughness: 0.6 }));
  const dummy = new THREE.Object3D();
  {
    const spots = []; // [x, z, rotY, kind]
    const nx = Math.floor(HL * 2 / 3.5);
    for (let i = 0; i < nx; i++) { const x = -HL + (i + 0.5) * (HL * 2 / nx); spots.push([x, -HW + 0.01, 0, i % 2], [x, HW - 0.01, Math.PI, i % 2]); }
    for (const s of [-1, 1]) for (const z of [-(HW - 0.8), HW - 0.8]) spots.push([s * (HL - 0.01), z, -s * Math.PI / 2, 0]);
    for (const kind of [0, 1]) {
      const list = spots.filter(s => s[3] === kind);
      const g = kind ? geo(new THREE.PlaneGeometry(1.9, 0.67)) : geo(new THREE.PlaneGeometry(0.78, 0.72));
      const im = new THREE.InstancedMesh(g, kind ? wordMat : embMat, list.length);
      list.forEach((s, i) => { dummy.position.set(s[0], BH * 0.5, s[1]); dummy.rotation.set(0, s[2], 0); dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.instanceMatrix.needsUpdate = true; stadium.add(im);
    }
  }

  // Goals
  const postMat = std('#ffffff', 0.35), netTex = canvasTex(64, 64, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); }, [1, 1]);
  const netMat = track(new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
  const postG = geo(new THREE.CylinderGeometry(0.11, 0.11, 1, 12));
  const goals = [0, 1].map(e => { const g = new THREE.Group(); g.position.x = e ? HL : -HL; g.userData = { e, nets: [] }; stadium.add(g); return g; });
  /** A net panel whose texture cells stay ~0.4 units whatever its size. */
  function netPlane(w, h) { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 0.4, uv.getY(i) * h / 0.4); return g; }
  /** Rebuilds posts, nets and end boards for the current goal widths. */
  function layoutGoals() {
    for (const g of goals) {
      const e = g.userData.e, w = GW[e], out = e ? 1 : -1;
      g.userData.nets.forEach(n => n.geometry.dispose());
      g.clear(); g.userData.nets = [];
      for (const s of [-1, 1]) { const p = mesh(postG, postMat); p.scale.y = GH; p.position.set(0, GH / 2, s * w / 2); g.add(p); const bp = mesh(postG, postMat, false, false); bp.scale.set(0.6, GH, 0.6); bp.position.set(out * GD, GH / 2, s * w / 2); g.add(bp); }
      const bar = mesh(postG, postMat); bar.scale.y = w + 0.22; bar.rotation.x = Math.PI / 2; bar.position.y = GH; g.add(bar);
      const back = new THREE.Mesh(netPlane(w, GH), netMat); back.rotation.y = Math.PI / 2; back.position.set(out * GD, GH / 2, 0);
      const top = new THREE.Mesh(netPlane(GD, w), netMat); top.rotation.x = Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.set(out * GD / 2, GH, 0);
      const nets = [back, top];
      for (const s of [-1, 1]) { const sd = new THREE.Mesh(netPlane(GD, GH), netMat); sd.position.set(out * GD / 2, GH / 2, s * w / 2); nets.push(sd); }
      nets.forEach(n => { g.add(n); g.userData.nets.push(n); });
      for (const eb of endBoards[e]) {
        const len = HW + 0.4 - (w / 2 + 0.16), zc = eb.s * (w / 2 + 0.16 + len / 2), x = out * (HL + 0.2);
        eb.parts[0].scale.set(0.4, BH, len); eb.parts[0].position.set(x, BH / 2, zc);
        eb.parts[1].scale.set(0.44, 0.1, len + 0.04); eb.parts[1].position.set(x, BH + 0.05, zc);
      }
    }
  }
  layoutGoals();

  // Stands with an instanced crowd, a big PUMO sign and flags
  const standMat = [std('#7a4ad8', 0.8), std('#8a5ae8', 0.8), std('#9a6af5', 0.8)];
  const crowdSpots = [];
  function stand(cx, cz, len, rotY) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY; stadium.add(g);
    for (let r = 0; r < 3; r++) {
      const s = mesh(unitBox, standMat[r], false, true); s.scale.set(len, 0.8 + r * 0.75, 1.3); s.position.set(0, (0.8 + r * 0.75) / 2, -r * 1.3); g.add(s);
      const n = Math.floor(len / 0.82);
      for (let i = 0; i < n; i++) { const v = new THREE.Vector3((i - (n - 1) / 2) * 0.82 + (r % 2) * 0.3, 0.8 + r * 0.75 + 0.3, -r * 1.3); v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, rotY); crowdSpots.push([cx + v.x, v.y, cz + v.z]); }
    }
    const backW = mesh(unitBox, std('#5f1fc2', 0.8), false, true); backW.scale.set(len, 3.6, 0.3); backW.position.set(0, 1.8, -3.3); g.add(backW);
    return g;
  }
  const standN = stand(0, -(HW + 2.6), HL * 2 + 2, 0);
  stand(HL + 2.6 + GD, 0, HW * 2 - 1, -Math.PI / 2);
  stand(-(HL + 2.6 + GD), 0, HW * 2 - 1, Math.PI / 2);
  {
    const sign = mesh(geo(new RoundedBoxGeometry(8.6, 2.5, 0.3, 2, 0.12)), std('#fff8ec', 0.5), true, false); sign.position.set(0, 5.1, -3.2); standN.add(sign);
    const rim = mesh(geo(new RoundedBoxGeometry(9, 2.9, 0.2, 2, 0.12)), railMat, false, false); rim.position.set(0, 5.1, -3.3); standN.add(rim);
    const e = new THREE.Mesh(geo(new THREE.PlaneGeometry(2.15, 2)), embMat); e.position.set(-2.9, 5.1, -3.03); standN.add(e);
    const w = new THREE.Mesh(geo(new THREE.PlaneGeometry(4.9, 1.74)), wordMat); w.position.set(1.3, 5.1, -3.03); standN.add(w);
    for (const sx of [-1, 1]) { const leg = mesh(unitBox, std('#5f1fc2', 0.7), false, false); leg.scale.set(0.3, 1.6, 0.3); leg.position.set(sx * 3.4, 3.4, -3.3); standN.add(leg); }
  }
  const crowdG = geo(new THREE.SphereGeometry(0.3, 10, 8));
  const crowd = new THREE.InstancedMesh(crowdG, std('#ffffff', 0.7), crowdSpots.length);
  {
    const cols = ['#8a4dff', '#e3173e', '#ffcf2e', '#fff8ec', '#ff8fc7', '#3cc8ff', '#ff8a2a', '#b995ff'], c = new THREE.Color();
    crowdSpots.forEach((s, i) => { s[3] = fx() * TAU; s[4] = 0.85 + fx() * 0.35; crowd.setColorAt(i, c.set(cols[Math.floor(fx() * cols.length)])); });
    crowd.instanceColor.needsUpdate = true; crowd.castShadow = false; crowd.frustumCulled = false; stadium.add(crowd);
  }
  // Corner flags with the PUMO red, and a few clouds and trees for depth
  {
    const poleG = geo(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6)), flagG = geo(new THREE.PlaneGeometry(0.5, 0.34)), flagM = std('#e3173e', 0.6, { side: THREE.DoubleSide });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = mesh(poleG, postMat, true, false); p.position.set(sx * (HL - 0.12), 0.75, sz * (HW - 0.12)); stadium.add(p);
      const f = mesh(flagG, flagM, false, false); f.position.set(sx * (HL - 0.12) - sx * 0.27, 1.3, sz * (HW - 0.12)); stadium.add(f);
    }
    const cloudG = geo(new THREE.SphereGeometry(1, 10, 8)), cloudM = basic('#ffffff', { fog: false, transparent: true, opacity: 0.9 });
    const clouds = new THREE.InstancedMesh(cloudG, cloudM, 18);
    for (let i = 0; i < 18; i++) { const a = fx() * TAU, r = 60 + fx() * 50; dummy.position.set(Math.cos(a) * r, 16 + fx() * 16, Math.sin(a) * r); dummy.rotation.set(0, 0, 0); dummy.scale.set(6 + fx() * 7, 2 + fx() * 1.6, 4 + fx() * 3); dummy.updateMatrix(); clouds.setMatrixAt(i, dummy.matrix); }
    stadium.add(clouds);
    const treeG = geo(new THREE.ConeGeometry(1.5, 4.2, 7)), treeM = std('#3f9b3a', 0.9);
    const trees = new THREE.InstancedMesh(treeG, treeM, 40);
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + fx() * 0.1, r = 34 + fx() * 14; dummy.position.set(Math.cos(a) * r * 1.3, 2.1, Math.sin(a) * r); const s = 0.8 + fx() * 0.9; dummy.scale.set(s, s, s); dummy.updateMatrix(); trees.setMatrixAt(i, dummy.matrix); }
    stadium.add(trees);
  }

  // =====================================================================================
  // Characters: the shared 3D Pumo (same model as Pumo Pizzaiolo) and the grumpy veggies
  // =====================================================================================
  const PR = 0.78, CS = PRAD / PR * 1.02; // model radius, scale from model units to pitch units
  const white = std('#ffffff', 0.15), ink = std('#1f1d3a', 0.2), hlMat = basic('#ffffff');
  const SG = {
    body: geo(new THREE.SphereGeometry(PR, 40, 28)), eye: geo(new THREE.SphereGeometry(0.27, 20, 14)), pupil: geo(new THREE.SphereGeometry(0.13, 14, 10)),
    hl: geo(new THREE.SphereGeometry(0.035, 8, 6)), brow: geo(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8)), tongue: geo(new THREE.CircleGeometry(0.12, 16)),
    teeth: geo(new THREE.PlaneGeometry(0.3, 0.05)), cheek: geo(new THREE.CircleGeometry(0.11, 16)), scarf: geo(new THREE.TorusGeometry(0.6, 0.075, 10, 32)),
    knot: geo(new THREE.SphereGeometry(0.1, 12, 10)), hatBand: geo(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 24)), puff: geo(new THREE.SphereGeometry(0.27, 18, 14)),
    arm: geo(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12)), foot: geo(new THREE.SphereGeometry(0.2, 14, 10)), band: geo(new THREE.TorusGeometry(0.66, 0.06, 8, 28)),
    glove: geo(new THREE.SphereGeometry(0.2, 12, 10)), ball8: geo(new THREE.SphereGeometry(1, 12, 9)), cone: geo(new THREE.ConeGeometry(1, 1, 8)),
    frown: geo(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI)),
  };
  { const s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.absellipse(0, 0, 0.24, 0.22, 0, Math.PI, true); SG.mouth = geo(new THREE.ShapeGeometry(s, 16)); }
  const mouthMat = std('#5a0f2a', 0.5), tongueMat = std('#ff6f8f', 0.5);
  const cheekM = basic('#ff7bb0', { transparent: true, opacity: 0.45, depthWrite: false });
  const hatMat = track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#fff4e0') }));
  const bootMat = std('#fff8ec', 0.4), bootDark = std('#2b2540', 0.5), gloveMat = std('#ff8a2a', 0.5);
  /** Point on Pumo's surface for a direction (x right, y up, z front). */
  const onBody = (x, y, z, k = 1) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(PR * k);

  function addFeet(g, mat, spread = 0.3) {
    const feet = [];
    for (const sx of [-1, 1]) { const f = mesh(SG.foot, mat); f.scale.set(1, 0.62, 1.4); f.position.set(sx * spread, 0.125, 0.06); f.userData.b = f.position.clone(); g.add(f); feet.push(f); }
    return feet;
  }
  /** The 3D Pumo. opts: hat (chef hat, only the star wears it), band (headband colour), gloves. */
  function makePumo(color, sheen, opts = {}) {
    const g = new THREE.Group(), pBody = new THREE.Group(); g.scale.setScalar(CS); g.add(pBody);
    const purple = track(new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color(sheen) }));
    pBody.add(mesh(SG.body, purple));
    const eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.copy(onBody(sx * 0.36, 0.3, 0.86, 0.9)); e.lookAt(e.position.clone().multiplyScalar(2));
      const ball = mesh(SG.eye, white, false, false); ball.scale.z = 0.62;
      const pupil = new THREE.Group(); pupil.position.z = 0.15;
      const pp = mesh(SG.pupil, ink, false, false); pp.scale.z = 0.5;
      const hl = new THREE.Mesh(SG.hl, hlMat); hl.position.set(0.04, 0.045, 0.055);
      pupil.add(pp, hl); e.add(ball, pupil);
      const brow = mesh(SG.brow, ink, false, false); brow.rotation.z = Math.PI / 2; brow.position.set(0, 0.33, 0.06); e.add(brow);
      pBody.add(e); eyes.push(e);
    }
    const mouth = new THREE.Group(); mouth.position.copy(onBody(0, -0.2, 1, 0.985)); mouth.lookAt(mouth.position.clone().multiplyScalar(2)); mouth.rotateX(-0.12);
    const tongue = new THREE.Mesh(SG.tongue, tongueMat); tongue.position.set(0, -0.15, 0.005); tongue.scale.y = 0.55;
    const teeth = new THREE.Mesh(SG.teeth, white); teeth.position.set(0, -0.02, 0.006);
    mouth.add(new THREE.Mesh(SG.mouth, mouthMat), tongue, teeth); pBody.add(mouth);
    for (const sx of [-1, 1]) { const c = new THREE.Mesh(SG.cheek, cheekM); c.position.copy(onBody(sx * 0.62, -0.05, 0.72, 1.005)); c.lookAt(c.position.clone().multiplyScalar(2)); pBody.add(c); }
    if (opts.hat) {
      const hat = new THREE.Group(); hat.position.y = PR * 0.78; hat.rotation.z = -0.12; pBody.add(hat);
      const hb = mesh(SG.hatBand, hatMat); hb.position.y = 0.12; hat.add(hb);
      [[0, 0.5, 0], [0.22, 0.42, 0.1], [-0.22, 0.42, 0.08], [0.06, 0.44, -0.22], [-0.1, 0.62, -0.05], [0.12, 0.6, 0.12]].forEach(([x, y, z]) => { const p = mesh(SG.puff, hatMat); p.position.set(x, y, z); hat.add(p); });
    } else if (opts.band) {
      const b = mesh(SG.band, std(opts.band, 0.5), false, false); b.rotation.x = Math.PI / 2 - 0.25; b.position.y = 0.42; pBody.add(b);
    }
    const arms = [];
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * PR * 0.9, -0.1, 0.1);
      const a = mesh(SG.arm, purple); a.position.set(sx * 0.16, -0.12, 0); a.rotation.z = sx * 0.9; piv.add(a);
      if (opts.gloves) { const gl = mesh(SG.glove, bootMat); gl.position.set(sx * 0.32, -0.3, 0); piv.add(gl); }
      pBody.add(piv); arms.push({ piv, sx });
    }
    return { g, body: pBody, eyes, arms, feet: addFeet(g, bootMat), baseY: PR + 0.16 };
  }
  /** Angry eyes + frown for a veggie, placed on parent at (0, y, z). */
  function addFace(parent, y, z, spread = 0.26, s = 1) {
    const eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * spread, y, z); e.scale.setScalar(s * 0.8);
      const ball = mesh(SG.eye, white, false, false); ball.scale.z = 0.6;
      const pp = mesh(SG.pupil, ink, false, false); pp.scale.z = 0.5; pp.position.set(-sx * 0.04, -0.02, 0.15);
      const brow = mesh(SG.brow, ink, false, false); brow.scale.set(1.8, 1.5, 1.8); brow.rotation.z = Math.PI / 2 + sx * 0.5; brow.position.set(0, 0.27, 0.14);
      e.add(ball, pp, brow); parent.add(e); eyes.push(e);
    }
    const m = new THREE.Mesh(SG.frown, ink); m.position.set(0, y - 0.36 * s, z + 0.05); m.scale.setScalar(s); parent.add(m);
    return eyes;
  }
  function vegArms(body, mat, y, x, glove) {
    const arms = [];
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * x, y, 0.05);
      const a = mesh(SG.arm, mat); a.position.set(sx * 0.16, -0.12, 0); a.rotation.z = sx * 0.9; piv.add(a);
      if (glove) { const gl = mesh(SG.glove, gloveMat); gl.position.set(sx * 0.32, -0.3, 0); piv.add(gl); }
      body.add(piv); arms.push({ piv, sx });
    }
    return arms;
  }
  const blob = (parent, mat, x, y, z, sx, sy = sx, sz = sx) => { const m = mesh(SG.ball8, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m; };
  /** A grumpy veggie in the same footprint as Pumo: broccoli, carrot, eggplant or cauliflower. */
  function makeVeg(kind) {
    const g = new THREE.Group(), body = new THREE.Group(); g.scale.setScalar(CS); g.add(body);
    let eyes, arms;
    const leaf = std('#3f9b3a', 0.7);
    if (kind === 'broccoli') {
      const stalk = std('#a9d968', 0.6), head = std('#2f8a35', 0.8);
      const s = mesh(geo(new THREE.CylinderGeometry(0.5, 0.62, 1.0, 14)), stalk); s.position.y = -0.3; body.add(s);
      blob(body, head, 0, 0.62, 0, 0.66);
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; blob(body, head, Math.cos(a) * 0.52, 0.36 + (i % 2) * 0.12, Math.sin(a) * 0.52, 0.42); }
      eyes = addFace(body, -0.12, 0.5, 0.24, 0.95); arms = vegArms(body, stalk, -0.3, 0.5);
    } else if (kind === 'carrot') {
      const or = std('#ff8a2a', 0.5);
      const c = mesh(geo(new THREE.CylinderGeometry(0.66, 0.3, 1.5, 14)), or); c.position.y = -0.05; body.add(c);
      blob(body, or, 0, 0.7, 0, 0.66, 0.34, 0.66);
      for (let i = 0; i < 4; i++) { const l = mesh(SG.cone, leaf); const a = i * 1.7; l.scale.set(0.16, 0.7, 0.16); l.position.set(Math.cos(a) * 0.16, 1.2, Math.sin(a) * 0.16); l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); body.add(l); }
      eyes = addFace(body, 0.36, 0.56, 0.25, 0.95); arms = vegArms(body, or, -0.05, 0.52);
    } else if (kind === 'eggplant') {
      const eg = track(new THREE.MeshPhysicalMaterial({ color: '#6b2f9c', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 }));
      blob(body, eg, 0, 0, 0, 0.76, 0.98, 0.76);
      const cap = mesh(SG.cone, leaf); cap.scale.set(0.5, 0.36, 0.5); cap.position.y = 0.96; body.add(cap);
      const stem = mesh(geo(new THREE.CylinderGeometry(0.08, 0.11, 0.4, 8)), leaf); stem.position.set(0.04, 1.24, 0); stem.rotation.z = -0.25; body.add(stem);
      eyes = addFace(body, 0.16, 0.66, 0.27, 1); arms = vegArms(body, eg, -0.1, 0.68);
    } else {
      const wh = std('#fff3dc', 0.85);
      blob(body, wh, 0, 0.1, 0, 0.7);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; blob(body, wh, Math.cos(a) * 0.46, 0.46 + (i % 2) * 0.16, Math.sin(a) * 0.46 - 0.08, 0.38); }
      blob(body, wh, 0, 0.8, -0.05, 0.44);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; if (Math.sin(a) > 0.75) continue; const l = blob(body, leaf, Math.cos(a) * 0.58, -0.36, Math.sin(a) * 0.58, 0.42, 0.5, 0.16); l.rotation.y = -a + Math.PI / 2; l.rotation.x = 0.2; }
      eyes = addFace(body, 0.12, 0.62, 0.25, 0.95); arms = vegArms(body, wh, -0.2, 0.6, true);
    }
    return { g, body, eyes, arms, feet: addFeet(g, bootDark), baseY: PR + 0.16, veg: true };
  }

  // ---- Markers: team discs, the "this is you" ring and arrow, the aim arrow ----
  const discG = geo(new THREE.RingGeometry(0.5, 0.72, 28)), discMe = basic('#ffffff', { transparent: true, opacity: 0.55, depthWrite: false }), discThem = basic('#1f5a26', { transparent: true, opacity: 0.5, depthWrite: false });
  const youRing = new THREE.Mesh(geo(new THREE.RingGeometry(0.66, 0.9, 32)), basic('#ffcf2e', { transparent: true, opacity: 0.95, depthWrite: false }));
  youRing.rotation.x = -Math.PI / 2; youRing.position.y = 0.03; scene.add(youRing);
  const youArrow = new THREE.Mesh(SG.cone, basic('#ffcf2e')); youArrow.scale.set(0.22, 0.36, 0.22); youArrow.rotation.x = Math.PI; scene.add(youArrow);
  const aim = new THREE.Group(); scene.add(aim); aim.visible = false;
  const aimMat = basic('#ffcf2e', { transparent: true, opacity: 0.9, depthWrite: false });
  { const sh = new THREE.Shape(); sh.moveTo(0, -0.16); sh.lineTo(0.72, -0.16); sh.lineTo(0.72, -0.36); sh.lineTo(1, 0); sh.lineTo(0.72, 0.36); sh.lineTo(0.72, 0.16); sh.lineTo(0, 0.16); sh.closePath();
    const m = new THREE.Mesh(geo(new THREE.ShapeGeometry(sh)), aimMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; aim.add(m); aim.userData.m = m; }
  const recvRing = new THREE.Mesh(discG, basic('#ffcf2e', { transparent: true, opacity: 0.9, depthWrite: false })); recvRing.rotation.x = -Math.PI / 2; recvRing.position.y = 0.035; recvRing.visible = false; scene.add(recvRing);

  // ---- The cast ----
  const players = [];
  function addPlayer(team, role, slot, name, rig, face, trait = {}) {
    const d = new THREE.Mesh(discG, team ? discThem : discMe); d.rotation.x = -Math.PI / 2; d.position.y = 0.02 / CS; rig.g.add(d); d.scale.setScalar(1 / CS * 0.95);
    scene.add(rig.g);
    const p = { team, role, slot, name, rig, face, human: slot === 'H', trait: { spd: 1, tk: 1, acc: 1, ...trait },
      x: 0, z: 0, vx: 0, vz: 0, fx: team ? -1 : 1, fz: 0, tx: 0, tz: 0, maxSp: 0, stun: 0, noBall: 0, tackleCd: 0, protect: 0, lunge: 0, lx: 0, lz: 0, slow: 0,
      charge: 0, charging: false, fullT: 0, kickA: 0, cele: 0, sad: 0, dive: 0, recv: 0, holdT: 0, actT: 0, call: false, seeT: 0, runPh: fx() * 6, ph: fx() * 6, blink: 1 + fx() * 3, vis: { x: 0, z: 0, fx: 1, fz: 0, spd: 0, dive: 0, lunge: 0, kick: 0 } };
    if (p.human) d.visible = false;
    players.push(p); return p;
  }
  const HUM = addPlayer(0, 'f', 'H', 'Pumo', makePumo('#8a4dff', '#d6b8ff', { hat: true }), HOME + 'purple_hero.webp');
  addPlayer(0, 'f', 'A', 'Pumi', makePumo('#ff7fc0', '#ffd6ec', { band: '#ffffff' }), HOME + 'purple_hero.webp');
  addPlayer(0, 'f', 'B', 'Pumito', makePumo('#35b8f5', '#c9efff', { band: '#ffcf2e' }), HOME + 'purple_hero.webp');
  addPlayer(0, 'k', 'K', 'Pumón', makePumo('#ffb020', '#fff0c0', { band: '#8a4dff', gloves: true }), HOME + 'purple_hero.webp');
  addPlayer(1, 'f', 'A', 'Zoe Zanahoria', makeVeg('carrot'), HOME + 'carrot.webp', { spd: 1.07, tk: 0.85 });
  addPlayer(1, 'f', 'C', 'Berta Berenjena', makeVeg('eggplant'), HOME + 'eggplant.webp', { acc: 1.5, spd: 0.97 });
  addPlayer(1, 'f', 'B', 'Bruno Brócoli', makeVeg('broccoli'), HOME + 'broccoli.webp', { tk: 1.2, spd: 0.95 });
  addPlayer(1, 'k', 'K', 'Coco Coliflor', makeVeg('cauliflower'), HOME + 'cauliflower.webp');
  // Keep the head, boots and animated arms on the existing replay rig.
  const jersey = geo(jerseyGeometry());
  const sleeve = geo(new THREE.CylinderGeometry(.195,.245,.37,16));
  const cuff = geo(new THREE.CylinderGeometry(.198,.208,.072,16));
  const collar = geo(new THREE.CylinderGeometry(.37,.45,.19,24));
  const shorts = geo(new THREE.CylinderGeometry(.55,.49,.21,24));
  const uniforms=players.map((player,index)=>{
    const {body,arms}=player.rig;
    const head=new THREE.Group();
    for(const child of [...body.children]) if(!arms.some(a=>a.piv===child)) head.add(child);
    head.scale.setScalar(.78);
    head.position.y=player.slot==='B' && player.team ? .75 : .68;
    body.add(head);
    const map=canvasTex(1024,256,()=>{});
    const cloth=std('#ffffff',.86,{map,side:THREE.DoubleSide});
    const fabric=std('#ffffff',.82), piping=std('#ffffff',.78);
    body.add(mesh(jersey,cloth));
    const neck=mesh(collar,piping); neck.position.y=.27; body.add(neck);
    const pants=mesh(shorts,piping); pants.position.y=-.63; pants.scale.z=.86; body.add(pants);
    for(const {piv,sx} of arms){
      piv.position.set(sx*.51,.02,0);
      const arm=piv.children[0]; arm.position.set(sx*.33,-.32,0);arm.rotation.z=sx*.78;
      const tube=mesh(sleeve,fabric), edge=mesh(cuff,piping);
      tube.position.set(sx*.12,-.1,0); edge.position.set(sx*.235,-.216,0);
      tube.rotation.z=edge.rotation.z=sx*.78;
      if(piv.children[1]) piv.children[1].position.set(sx*.44,-.45,0);
      piv.add(tube,edge);
    }
    const number=[10,7,9,1,11,8,9,1][index];
    return {map,number,fabric,piping,team:player.team,code:''};
  });
  const keeperOf = t => players[t ? 7 : 3];
  const dirOf = t => (t ? -1 : 1); // attacking direction along x

  // ---- Ball ----
  const ballTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const spots = [[32, 40, '#e3173e'], [96, 88, '#8a4dff'], [160, 40, '#e3173e'], [224, 88, '#8a4dff'], [96, 16, '#1f1d3a'], [224, 16, '#1f1d3a'], [32, 112, '#1f1d3a'], [160, 112, '#1f1d3a']];
    for (const [x, y, c] of spots) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; g.lineTo(x + Math.cos(a) * 20, y + Math.sin(a) * 17); } g.closePath(); g.fill(); }
  });
  const ballM = mesh(geo(new THREE.SphereGeometry(BR, 24, 16)), std('#ffffff', 0.35, { map: ballTex }));
  scene.add(ballM);
  const ball = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 0, lastKicker: null, inNet: false, sx: 0, sz: 0, st: 0, vis: new THREE.Vector3(0, BR, 0) };

  // ---- Particles (one instanced mesh: confetti, grass, dust) ----
  const PN = 220;
  const parts = new THREE.InstancedMesh(geo(new THREE.PlaneGeometry(0.2, 0.14)), basic('#ffffff', { side: THREE.DoubleSide }), PN);
  parts.frustumCulled = false; scene.add(parts);
  const plist = []; for (let i = 0; i < PN; i++) plist.push({ life: 0 });
  { const c = new THREE.Color('#ffffff'); dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = 0; i < PN; i++) { parts.setMatrixAt(i, dummy.matrix); parts.setColorAt(i, c); } }
  let pNext = 0;
  const tmpC = new THREE.Color();
  /** Burst of n tumbling bits at (x, y, z). */
  function burst(x, y, z, n, cols, speed = 5, up = 5, life = 1.2, size = 1) {
    for (let i = 0; i < n; i++) {
      const p = plist[pNext]; const a = fx() * TAU, s = speed * (0.3 + fx() * 0.7);
      p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = up * (0.4 + fx() * 0.8); p.life = p.max = life * (0.6 + fx() * 0.6); p.rx = fx() * 6; p.ry = fx() * 6; p.sp = 4 + fx() * 10; p.s = size * (0.7 + fx() * 0.7);
      parts.setColorAt(pNext, tmpC.set(cols[Math.floor(fx() * cols.length)])); pNext = (pNext + 1) % PN;
    }
    parts.instanceColor.needsUpdate = true;
  }
  const CONF = ['#e3173e', '#8a4dff', '#ffcf2e', '#3ccf6e', '#fff8ec', '#ff7a2a'], GRASS = ['#7ad45e', '#4fa53f', '#b6e58f'], DUST = ['#fff8ec', '#f2e3c4'];
  function partsUpdate(dt) {
    let any = false;
    for (let i = 0; i < PN; i++) {
      const p = plist[i]; if (p.life <= 0) continue; any = true;
      p.life -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 1.2 * dt; p.vz *= 1 - 1.2 * dt;
      if (p.y < 0.03) { p.y = 0.03; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; p.sp = 0; }
      p.rx += p.sp * dt; p.ry += p.sp * 0.7 * dt;
      const s = p.life <= 0 ? 0 : p.s * Math.min(1, p.life / p.max * 3);
      dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.rx, p.ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); parts.setMatrixAt(i, dummy.matrix);
    }
    if (any) parts.instanceMatrix.needsUpdate = true;
  }

  // =====================================================================================
  // Camera (side-on in landscape, behind Pumo's goal in portrait)
  // =====================================================================================
  const cam = { W: 1, H: 1, top: 0, bot: 0, fx: 1, fz: 0, pos: new THREE.Vector3(0, 20, 20), look: new THREE.Vector3(), dPos: new THREE.Vector3(), dLook: new THREE.Vector3(), snap: true, zoom: 1 };
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
  function measure() {
    const r = root.getBoundingClientRect(); cam.W = Math.max(1, r.width); cam.H = Math.max(1, r.height);
    let top = 0, bot = 0; const portrait = cam.W < cam.H;
    if (screen === 'game') { top = 58; bot = portrait ? 96 : 0; }
    else if (portrait && screen === 'title') bot = r.bottom - E.tpanel.getBoundingClientRect().top + 6;
    if (root.classList.contains('pf-clean')) top = bot = 0;
    cam.top = clamp(top, 0, cam.H * 0.3); cam.bot = clamp(bot, 0, cam.H * 0.62);
  }
  function cameraUpdate(dt, time) {
    const asp = cam.W / cam.H, portrait = asp < 1;
    camera.fov = portrait ? 46 : 32; camera.aspect = asp;
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), safe = Math.max(0.4, (cam.H - cam.top - cam.bot) / cam.H);
    let sideShift = 0;
    if (screen !== 'game') {
      // Title: slow orbit around Pumo on the pizza
      const a = time * 0.14 + 0.5, dist = (portrait ? 7.4 : 8.2) / Math.min(1, asp * (portrait ? 1.9 : 0.8)) ;
      if (!portrait && !root.classList.contains('pf-clean')) sideShift = -0.24;
      cam.fx = 1; cam.fz = 0;
      cam.dLook.set(-0.6, 0.9, 0); cam.dPos.set(-0.6 + Math.sin(a) * dist * 0.5 + dist * 0.75, 2.6 + dist * 0.16, Math.cos(a) * dist * 0.45 + dist * 0.55);
    } else {
      // Focus: mostly the ball, a little Pumo
      const b = ball.vis, k = M && M.phase === 'replay' ? 0 : 0.28;
      let tx = lerp(b.x, HUM.vis.x, k), tz = lerp(b.z, HUM.vis.z, k);
      const zoom = cam.zoom;
      if (portrait) {
        const el = 0.98, dist = clamp(tune.port_half / (tv * asp), 19, 38) * zoom, halfZ = dist * tv * asp, halfX = dist * tv * safe / Math.sin(el);
        cam.fx = 1; cam.fz = 0;
        tx = clamp(tx + 1.2, -Math.max(0, HL + 3.5 - halfX), Math.max(0, HL + 4.5 - halfX)); tz = clamp(tz, -Math.max(0, HW + 1 - halfZ), Math.max(0, HW + 1 - halfZ));
        cam.dLook.set(tx, 0.4, tz); cam.dPos.set(tx - Math.cos(el) * dist, Math.sin(el) * dist, tz);
      } else {
        const el = 0.86, dist = clamp(Math.max(tune.land_half / (tv * asp), HW * 0.86 * Math.sin(el) / (tv * safe)), 14, 46) * zoom, halfX = dist * tv * asp, halfZ = dist * tv * safe / Math.sin(el);
        cam.fx = 0; cam.fz = -1;
        tx = clamp(tx, -Math.max(0, HL + 2.2 - halfX), Math.max(0, HL + 2.2 - halfX)); { const mz = Math.max(0, HW + 2.2 - halfZ); tz = clamp(tz * 0.6, -mz, mz * 0.8) + 0.3; }
        cam.dLook.set(tx, 0.3, tz); cam.dPos.set(tx, Math.sin(el) * dist, tz + Math.cos(el) * dist);
      }
    }
    const k = cam.snap ? 1 : 1 - Math.exp(-tune.camera_speed * dt);
    cam.pos.lerp(cam.dPos, k); cam.look.lerp(cam.dLook, k); cam.snap = false;
    camera.position.copy(cam.pos); camera.lookAt(cam.look);
    if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); const s = shake * shake * 0.9; camera.position.x += (fx() - 0.5) * s; camera.position.y += (fx() - 0.5) * s; camera.position.z += (fx() - 0.5) * s; }
    camera.setViewOffset(cam.W, cam.H, sideShift * cam.W * 0.5, (cam.bot - cam.top) / 2, cam.W, cam.H);
    camera.updateProjectionMatrix();
    // The sun sits beyond the play so shadows fall towards the viewer (never hidden behind the players)
    if (asp < 1 && screen === 'game') tmpV2.set(7, 17, -5); else tmpV2.set(-6, 17, -8);
    key.position.copy(cam.look).add(tmpV2); key.target.position.copy(cam.look);
  }
  /** Screen position (px inside root) of a world point. */
  function toScreen(x, y, z) { const v = tmpV.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * cam.W, y: (1 - v.y) / 2 * cam.H, ok: v.z < 1 }; }

  // =====================================================================================
  // UI helpers
  // =====================================================================================
  let bannerT = 0;
  function banner(html, ms = 1700, cls = '') {
    E.banner.innerHTML = html; E.banner.className = 'banner ' + cls; void E.banner.offsetWidth; E.banner.classList.add('on');
    if (bannerT) { clearTimeout(bannerT); timers.delete(bannerT); }
    bannerT = later(() => { E.banner.classList.remove('on'); bannerT = 0; }, ms);
  }
  function floatAt(x, y, z, html, cls = '') {
    const s = toScreen(x, y, z); const el = document.createElement('div'); el.className = 'float ' + cls; el.innerHTML = html;
    el.style.left = clamp(s.x, 50, cam.W - 50) + 'px'; el.style.top = clamp(s.y, 90, cam.H - 60) + 'px'; E.fxl.appendChild(el); later(() => el.remove(), 1300);
  }
  function confetti(n = 60) {
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'); el.className = 'conf';
      el.style.left = fx() * 100 + '%'; el.style.background = CONF[i % CONF.length];
      el.style.animationDelay = fx() * 0.5 + 's'; el.style.animationDuration = 1.6 + fx() * 1.4 + 's'; el.style.setProperty('--dx', (fx() - 0.5) * 160 + 'px');
      E.fxl.appendChild(el); later(() => el.remove(), 3600);
    }
  }
  function flash() { E.flash.classList.remove('on'); void E.flash.offsetWidth; E.flash.classList.add('on'); }
  function openModal(html, cls = '') { E.card.className = 'card ' + cls; E.card.innerHTML = html; E.modal.classList.add('on'); }
  function closeModal() { E.modal.classList.remove('on'); }
  const modalOn = () => E.modal.classList.contains('on');
  const fmt = t => { const s = Math.max(0, Math.ceil(t)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  let hudKey = '';
  function hudUpdate() {
    if (!M) return;
    const k = M.score[0] + '|' + M.score[1] + '|' + (M.golden ? 'g' : Math.ceil(M.time));
    if (k === hudKey) return; hudKey = k;
    E.scMe.textContent = M.score[0]; E.scThem.textContent = M.score[1];
    E.clock.textContent = M.golden ? 'GOL DE ORO' : fmt(M.time);
    E.clock.classList.toggle('gold', M.golden); E.clock.classList.toggle('low', !M.golden && M.time <= 10 && M.phase === 'play');
  }
  let passKey = '';
  function passLabel() {
    const o = ball.owner, k = o === HUM ? 'pass' : o && o.team === 0 && o.role === 'f' ? 'call' : 'tackle';
    if (k === passKey) return; passKey = k;
    E.bpass.classList.toggle('call', k === 'call');
    E.bpass.querySelector('i').textContent = k === 'pass' ? '\uE653' : k === 'call' ? '\uE650' : '\uE68D';
    E.bpass.querySelector('small').textContent = k === 'pass' ? 'Pasar' : k === 'call' ? '¡Pásala!' : 'Quitar';
  }
  let tipKey = '';
  function tipUpdate() {
    let k = '';
    if (M && M.coach && M.phase === 'play' && M.playT < 40) {
      const o = ball.owner;
      k = o === HUM ? (HUM.x > 2 ? 'Mantén <b>Chutar</b> y suelta para tirar fuerte a la portería →' : '¡Tienes el balón! Corre hacia la portería rival') :
        o && o.team === 0 && o.role === 'f' ? 'Tu amigo tiene el balón: pulsa <b>¡Pásala!</b>' :
        o && o.team === 1 ? 'Acércate al rival y pulsa <b>Quitar</b>' : '¡Corre a por el balón!';
      if (cam.W < cam.H) k = k.replace('→', '↑');
    }
    if (k === tipKey) return; tipKey = k;
    if (k) E.tip.innerHTML = k; E.tip.classList.toggle('on', !!k);
  }

  // =====================================================================================
  // Input: one stick + Chutar + Pasar (touch, mouse, keyboard)
  // =====================================================================================
  const inp = { sx: 0, sy: 0, kx: 0, ky: 0, wx: 0, wz: 0, mag: 0, dx: 1, dz: 0, shootHeld: false, qShootDown: false, qShootUp: false, qPass: false };
  const keys = new Set();
  let stick = null;
  function stickHome() { const portrait = cam.W < cam.H; E.stick.style.transform = `translate(${portrait ? 88 : 110}px, ${cam.H - (portrait ? 104 : 110)}px)`; E.knob.style.transform = ''; E.stick.classList.remove('on'); }
  function shootDown() { if (!inp.shootHeld) { inp.shootHeld = true; inp.qShootDown = true; E.bshoot.classList.add('down'); } }
  function shootUp() { if (inp.shootHeld) { inp.shootHeld = false; inp.qShootUp = true; E.bshoot.classList.remove('down'); } }
  function passDown() { inp.qPass = true; E.bpass.classList.add('down'); later(() => E.bpass.classList.remove('down'), 120); }
  function clearInput() { inp.sx = inp.sy = inp.kx = inp.ky = 0; inp.shootHeld = inp.qShootDown = inp.qShootUp = inp.qPass = false; keys.clear(); stick = null; stickHome(); E.bshoot.classList.remove('down'); E.bshoot.style.setProperty('--p', 0); }
  const SR = 52;
  on(E.pad, 'pointerdown', e => {
    ac();
    if (M && M.phase === 'replay') { skipReplay(); return; }
    if (stick) return;
    const r = root.getBoundingClientRect(); stick = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top };
    try { E.pad.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
    E.stick.style.transform = `translate(${stick.ox}px, ${stick.oy}px)`; E.stick.classList.add('on'); e.preventDefault();
  });
  on(E.pad, 'pointermove', e => {
    if (!stick || e.pointerId !== stick.id) return;
    const r = root.getBoundingClientRect(); let dx = e.clientX - r.left - stick.ox, dy = e.clientY - r.top - stick.oy; const l = hyp(dx, dy);
    if (l > SR) { stick.ox += dx * (1 - SR / l); stick.oy += dy * (1 - SR / l); dx *= SR / l; dy *= SR / l; E.stick.style.transform = `translate(${stick.ox}px, ${stick.oy}px)`; }
    inp.sx = dx / SR; inp.sy = -dy / SR; E.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const padUp = e => { if (stick && e.pointerId === stick.id) { stick = null; inp.sx = inp.sy = 0; stickHome(); } };
  on(E.pad, 'pointerup', padUp); on(E.pad, 'pointercancel', padUp);
  on(E.bshoot, 'pointerdown', e => { ac(); e.preventDefault(); try { E.bshoot.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } shootDown(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) on(E.bshoot, t, shootUp);
  on(E.bpass, 'pointerdown', e => { ac(); e.preventDefault(); passDown(); });
  on(root, 'contextmenu', e => e.preventDefault());
  const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const SHOOT = ['Space', 'KeyJ', 'KeyX'], PASS = ['KeyK', 'KeyZ', 'ShiftLeft', 'ShiftRight', 'KeyE'];
  function keyVec() { let x = 0, y = 0; for (const k of keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; } const l = hyp(x, y) || 1; inp.kx = x / l; inp.ky = y / l; }
  on(window, 'keydown', e => {
    if (e.target?.tagName==='SELECT') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (paused) resume(); else pause(); e.preventDefault(); return; }
    if (e.code === 'Enter' && (modalOn() || screen !== 'game')) { const b = modalOn() ? E.card.querySelector('.btn.go') : screen === 'title' ? $('[data-a="cup"]') : null; if (b) { b.click(); e.preventDefault(); } return; }
    if (screen !== 'game' || modalOn()) return;
    if (MOVE[e.code] || SHOOT.includes(e.code) || PASS.includes(e.code)) { e.preventDefault(); ac(); }
    if (e.repeat) return;
    if (M && M.phase === 'replay') { skipReplay(); return; }
    if (MOVE[e.code]) { keys.add(e.code); keyVec(); }
    else if (SHOOT.includes(e.code)) shootDown();
    else if (PASS.includes(e.code)) passDown();
  });
  on(window, 'keyup', e => { if (MOVE[e.code]) { keys.delete(e.code); keyVec(); } else if (SHOOT.includes(e.code)) shootUp(); });
  on(window, 'blur', () => { keys.clear(); keyVec(); shootUp(); });
  /** Turns the screen-space stick into a pitch direction using the camera's heading. */
  function readStick() {
    let sx = inp.kx || inp.sx, sy = inp.ky || inp.sy; if (inp.kx || inp.ky) { sx = inp.kx; sy = inp.ky; }
    let m = hyp(sx, sy); if (m < 0.16) { sx = sy = m = 0; } else if (m > 1) { sx /= m; sy /= m; m = 1; }
    const rx = -cam.fz, rz = cam.fx;
    inp.wx = rx * sx + cam.fx * sy; inp.wz = rz * sx + cam.fz * sy; inp.mag = m;
    if (m > 0) { inp.dx = inp.wx / m; inp.dz = inp.wz / m; }
  }

  // =====================================================================================
  // Match state
  // =====================================================================================
  let M = null, CUP = null, paused = false, shake = 0, cheer = 0, auto = false;
  const mode = () => (SAVE.mode === 'peques' ? 'peques' : 'normal');
  const REC = []; // replay frames
  const RN = 8 * 6 + 3;

  const selectors = [...root.querySelectorAll('[data-club]')];
  let homeClub = clubs.find(c=>c.code===SAVE.club) || clubs[0];
  let opponent = fixtures(homeClub.code,SAVE.rival || 'BAR')[0];
  function dressTeams(away) {
    const teams=[homeClub,away];
    const markers=[discMe,discThem];

    const labels=root.querySelectorAll('.sbrow .tn');
    teams.forEach((club,i)=>{
      const other=teams[1-i];
      const base = new THREE.Color(other.main).toArray();
      const clashes = hex => new THREE.Color(hex).toArray().every((v,k)=>Math.abs(v-base[k])<0.24);
      const color = i && clashes(club.main)
        ? (clashes(club.accent) ? '#231642' : club.accent) : club.main;
      const family = c => ['ATH','ATM','GIR'].includes(c.code)?'stripesRed':
        ['RSO','ESP'].includes(c.code)?'stripesBlue':c.main;
      const change = i && family(club)===family(other);
      const shirt = change ? {...club,main:family(club)==='stripesRed'?'#17254d':family(club)==='stripesBlue'?'#ef7533':color, alternate:true} : club;
      for(const kit of uniforms){
        if(kit.team!==i || kit.code===club.code+shirt.main) continue;
        kit.code=club.code+shirt.main;
        const keeper=i?'#ff9933':'#55ffcc';
        printKit(kit.map.image.getContext('2d'),shirt,kit.number,keeper);
        kit.map.needsUpdate=true;
        kit.fabric.color.set(kit.number===1?keeper:shirt.main);
        kit.piping.color.set(kit.number===1?'#17233b':club.accent);
      }
      const shiftColor=change?shirt.main:color;
      markers[i].color.set(shiftColor); markers[i].opacity=0.72;
      if(i) bootDark.color.set(color);
      labels[i].textContent=club.code;
      labels[i].title=club.name;
      labels[i].style.borderColor=shiftColor;
    });
    bootMat.color.set(homeClub.accent);
  }
  function syncClubs(){
    [homeClub,opponent].forEach((club,i)=>{
      const select=selectors[i];
      select.value=club.code;
      for(const option of select.options) option.disabled=i===1 && option.value===homeClub.code;
      const icon=select.parentElement.querySelector('.kit');
      icon.style.background=stripes[club.code] ? '' : 'linear-gradient(90deg,'+club.accent+' 22%,'+club.main+' 22% 78%,'+club.accent+' 78%)';
      icon.style.setProperty('--main',club.main);
      icon.style.setProperty('--accent',club.accent);
    });
    dressTeams(opponent);
  }
  selectors.forEach((select,i)=>on(select,'change',()=>{
    const chosen=clubs.find(c=>c.code===select.value);
    if(!chosen) return;
    if(i===0){
      if(chosen===opponent) opponent=homeClub;
      homeClub=chosen;
    } else if(chosen!==homeClub) opponent=chosen;
    SAVE.club=homeClub.code; SAVE.rival=opponent.code;
    persist(); syncClubs(); sfx.click();
  }));
  function renderTitle() {
    syncClubs();
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode()));
    const b = SAVE.best[mode()];
    E.best.innerHTML = b.points || b.quick ? `\uE697 Copas: <b>${b.cups}</b> · Récord: <b>${b.points}</b>` : '¡Gana 4 partidos y llévate la Copa PUMO!';
  }
  function setGoals(peq) {
    const w1 = peq ? tune.peques_goal_width : tune.goal_width;
    if (GW[1] !== w1 || GW[0] !== tune.goal_width) { GW[0] = tune.goal_width; GW[1] = w1; layoutGoals(); }
  }
  /** Everyone back to their kick-off spots; team t starts next to the ball. */
  function placeKickoff(t) {
    const spots = [[t === 0 ? -0.95 : -3.5, 0], [-3.3, -4.2], [-7.2, 3.2], [-HL + 0.9, 0], [t === 1 ? 0.95 : 3.5, 0.2], [4.2, 4.2], [7.2, -3.2], [HL - 0.9, 0]];
    players.forEach((p, i) => {
      p.x = spots[i][0]; p.z = spots[i][1]; p.vx = p.vz = 0; p.fx = dirOf(p.team); p.fz = 0; p.tx = p.x; p.tz = p.z;
      p.stun = p.noBall = p.tackleCd = p.protect = p.lunge = p.slow = p.charge = p.fullT = p.kickA = p.cele = p.sad = p.dive = p.recv = p.holdT = p.seeT = 0; p.charging = false; p.call = false; p.actT = 0.2 + rng() * 0.2;
    });
    Object.assign(ball, { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, owner: null, inNet: false, lastTouch: t, lastKicker: null, sx: 0, sz: 0, st: 0 });
    REC.length = 0;
  }
  function goTitle() {
    closeModal(); paused = false; M = null; CUP = null; show('title'); renderTitle(); root.dataset.ph = '';
    setGoals(mode() === 'peques'); placeKickoff(0); clearInput(); cam.snap = true; crowdLevel(0); measure();
    // Title pose: Pumo on the pizza, friends behind him, the grumpy veggies watching from the back
    [[-0.6, 0], [-3.4, -2.6], [-3.9, 1.6], [-HL + 0.9, 0], [-1.6, -5.6], [-4.2, -5.2], [-6.4, -4.4], [HL - 0.9, 0]].forEach((s, i) => { const p = players[i]; p.x = s[0]; p.z = s[1]; p.fx = 0.75; p.fz = 0.66; });
  }
  /** Difficulty 0..1 for cup match i (or the quick match). */
  function levelFor(kind, i, peq) {
    const n = tune.cup_matches; let l = kind === 'quick' ? tune.quick_level : n > 1 ? i / (n - 1) : 0.5;
    return peq ? l * tune.peques_level_mult : l;
  }
  function newCup() { CUP = { opponents: fixtures(homeClub.code,opponent.code), idx: 0, n: tune.cup_matches, points: 0, res: [], peques: mode() === 'peques' }; rng = makeRng(SEED); introMatch(); }
  function stageName(i, n) { return STAGES[4 - n + i] || STAGES[3]; }
  function facesHtml(t) {
    return t === 0 ? FRIEND_CSS.map(c => `<img src="${HOME}purple_hero.webp" style="${c ? 'filter:' + c : ''}" alt="">`).join('') : ['broccoli', 'carrot', 'eggplant'].map(v => `<img src="${HOME}${v}.webp" alt="">`).join('');
  }
  function dotsHtml() {
    return `<ol class="dots">${Array.from({ length: CUP.n }, (_, i) => { const r = CUP.res[i]; return `<li class="${r ? (r.win ? 'won' : 'lost') : i === CUP.idx ? 'now' : ''}">${r ? (r.win ? '\uE61D' : '✗') : i === CUP.n - 1 ? '\uE697' : i + 1}</li>`; }).join('')}</ol>`;
  }
  /** Card before each cup match. */
  function introMatch() {
    M = null; show('game'); root.dataset.ph = ''; setGoals(CUP.peques); placeKickoff(0); cam.snap = true; clearInput(); hudReset('cup');
    const mins = Math.round((CUP.peques ? tune.peques_match_time : tune.match_time) / 60 * 10) / 10;
    openModal(`<h2>Copa PUMO</h2><p class="sub">Partido ${CUP.idx + 1} de ${CUP.n} · <b>${stageName(CUP.idx, CUP.n)}</b></p>${dotsHtml()}
      <div class="vs"><div class="side me"><div class="faces">${facesHtml(0)}</div>${homeClub.name}</div><div class="mid">VS</div><div class="side them"><div class="faces">${facesHtml(1)}</div>${CUP.opponents[CUP.idx].name}</div></div>
      <p class="tot"><small>${String(mins).replace('.', ',')} minutos · si hay empate, ¡gol de oro!</small></p>
      <div class="col"><button class="btn go big" data-a="start">\uE686 ¡A jugar!</button><button class="btn ghost" data-a="menu">Menú</button></div>`);
  }
  function hudReset(kind) {
    dressTeams(kind==='cup'?CUP.opponents[CUP.idx]:opponent);
    hudKey = ''; E.scMe.textContent = '0'; E.scThem.textContent = '0';
    E.clock.textContent = fmt(mode() === 'peques' ? tune.peques_match_time : tune.match_time); E.clock.className = 'clock';
    E.stageL.textContent = kind === 'cup' ? `Copa · ${STAGE_SHORT[4 - CUP.n + CUP.idx] || 'Final'}` : 'Partido rápido';
  }
  /** Starts a match: kind 'cup' (uses CUP) or 'quick'. */
  function newMatch(kind) {
    closeModal(); paused = false;
    const peq = kind === 'cup' ? CUP.peques : mode() === 'peques';
    if (kind === 'quick') { CUP = null; rng = makeRng(SEED + 101); }
    M = { kind, peques: peq, level: levelFor(kind, CUP ? CUP.idx : 0, peq), score: [0, 0], time: peq ? tune.peques_match_time : tune.match_time, golden: false, goldenT: 0,
      phase: 'kickoff', phT: 0, realT: 0, playT: 0, scorer: null, lastScorer: 0, rp: 0, recHold: 0, shots: 0, saves: 0, thinkT: 0, shown: false, coach: SAVE.tips < 2, rival: (kind === 'cup' ? CUP.opponents[CUP.idx] : opponent).name };
    if (M.coach) { SAVE.tips++; persist(); }
    show('game'); setGoals(peq); hudReset(kind); clearInput(); measure();
    placeKickoff(0); setPhase('kickoff'); cam.snap = true; cheer = 0.3;
    banner(`<img src="${HOME}emblem.webp" alt=""><span><b>${kind === 'cup' ? stageName(CUP.idx, CUP.n) : 'Partido rápido'}</b><br>${homeClub.name} vs ${M.rival}</span>`, 1500);
    ac(); crowdStart(); crowdLevel(0.035, 1); sfx.whistle(1);
  }
  function setPhase(ph) { M.phase = ph; M.phT = 0; M.realT = 0; root.dataset.ph = ph; }
  function kickoff(t) { placeKickoff(t); setPhase('kickoff'); cam.zoom = 1; }

  // =====================================================================================
  // Simulation
  // =====================================================================================
  const dist = (a, b) => hyp(a.x - b.x, a.z - b.z);
  const fieldOf = t => players.filter(p => p.team === t && p.role === 'f');
  /** p takes control of the ball. */
  function giveBall(p) {
    ball.owner = p; ball.lastTouch = p.team; ball.lastKicker = p; ball.vy = 0; p.holdT = 0; p.protect = p.human ? tune.protect_time : 0.3;
    for (const q of players) q.recv = 0;
  }
  /** p kicks the ball along (dx, dz). */
  function kick(p, dx, dz, speed, vy, power = 0.3) {
    const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
    if (ball.owner === p) { ball.x = clamp(p.x + dx * (PRAD + BR * 0.7), -(HL - BR), HL - BR); ball.z = clamp(p.z + dz * (PRAD + BR * 0.7), -(HW - BR), HW - BR); if (p.role === 'k') ball.y = 0.7; }
    ball.owner = null; ball.vx = dx * speed; ball.vz = dz * speed; ball.vy = vy;
    ball.lastTouch = p.team; ball.lastKicker = p; p.noBall = 0.32; p.kickA = 0.28; p.fx = dx; p.fz = dz; p.charging = false; p.charge = 0;
    sfx.kick(power); burst(ball.x, 0.1, ball.z, 3 + Math.round(power * 6), GRASS, 2 + power * 3, 2.5, 0.6);
  }
  function passTo(p, m) {
    const d = dist(p, m), sp = Math.min(tune.pass_speed_max, tune.pass_speed + d * tune.pass_speed_dist), t = d / sp;
    kick(p, m.x + m.vx * t * 0.8 - p.x, m.z + m.vz * t * 0.8 - p.z, sp, p.role === 'k' ? 2.5 : 0.6, 0.15);
    m.recv = 1.8; sfx.pass();
  }
  /** Distance from point q to the segment a→b. */
  function segDist(q, a, b) { const ux = b.x - a.x, uz = b.z - a.z, l2 = ux * ux + uz * uz || 1, t = clamp(((q.x - a.x) * ux + (q.z - a.z) * uz) / l2); return hyp(q.x - a.x - ux * t, q.z - a.z - uz * t); }
  /** Best team-mate for a pass from p (null when nobody is worth it, unless force). */
  function bestMate(p, force) {
    const d = dirOf(p.team), opps = fieldOf(1 - p.team); let best = null, bs = -99;
    for (const m of fieldOf(p.team)) {
      if (m === p) continue;
      const dd = dist(p, m); let open = 5, lane = 9;
      for (const o of opps) { open = Math.min(open, dist(o, m)); lane = Math.min(lane, segDist(o, p, m)); }
      const s = (m.x - p.x) * d * 0.12 + open * 0.35 + (m.human ? 1.0 : 0) - (lane < 1.1 ? 3 : 0) - (dd < 2.5 ? 3 : 0) - (dd > 15 ? 2 : 0) - (m.stun > 0 ? 2 : 0);
      if (s > bs) { bs = s; best = m; }
    }
    return force || bs > 0.9 ? best : null;
  }
  function steal(d, o) {
    o.stun = 0.38; o.noBall = 0.8; o.charging = false; o.charge = 0; giveBall(d); d.kickA = 0.2; sfx.steal();
    burst(ball.x, 0.2, ball.z, 8, GRASS.concat(DUST), 3.5, 3, 0.6);
    if (d.human) floatAt(d.x, 1.6, d.z, '¡Quite!', 'great'); else if (o.human) { shake = Math.max(shake, 0.35); floatAt(o.x, 1.6, o.z, '¡Te la quitan!', 'meh'); }
  }

  // ---- Pumo (the human) ----
  function humanShoot(p, pow) {
    const has = ball.owner === p;
    if (!has && (ball.owner || dist(p, ball) > tune.volley_radius || ball.y > 1.5 || ball.inNet)) { p.kickA = 0.28; sfx.miss(); return; }
    let ax = inp.mag > 0.25 ? inp.dx : p.fx, az = inp.mag > 0.25 ? inp.dz : p.fz;
    const assist = M.peques ? tune.peques_aim_assist : tune.aim_assist, lim = GW[1] / 2 - 0.55, tgx = HL - ball.x;
    if (M.peques && inp.mag <= 0.25 && tgx < 15) { ax = tgx; az = -ball.z * 0.8; const l = hyp(ax, az) || 1; ax /= l; az /= l; }
    if (ax > 0.2 && tgx > 0.4) {
      let zHit = ball.z + az / ax * tgx;
      if (Math.abs(zHit) < lim + 6) { zHit = lerp(zHit, clamp(zHit, -lim, lim), assist); const l = hyp(tgx, zHit - ball.z); ax = tgx / l; az = (zHit - ball.z) / l; }
    }
    kick(p, ax, az, lerp(tune.shot_speed_min, tune.shot_speed_max, pow), 0.8 + pow * pow * tune.shot_lift, pow);
    M.shots++; shake = Math.max(shake, 0.15 + pow * 0.3);
    if (pow > 0.85) floatAt(p.x, 1.8, p.z, '¡Cañonazo!', 'great');
  }
  function humanPass(p) {
    const ax = inp.mag > 0.25 ? inp.dx : p.fx, az = inp.mag > 0.25 ? inp.dz : p.fz; let best = null, bs = -99;
    for (const m of fieldOf(0)) { if (m === p) continue; const dd = dist(p, m) || 1, dot = ((m.x - p.x) * ax + (m.z - p.z) * az) / dd, s = dot * 3 - Math.abs(dd - 7) * 0.08; if (s > bs) { bs = s; best = m; } }
    if (best) passTo(p, best);
  }
  function humanStep(p, h) {
    const has = ball.owner === p, playing = M.phase === 'play';
    if (auto) autoPilot(p);
    readStick();
    let sp = tune.player_speed * (has ? tune.dribble_mult : 1) * (p.charging ? tune.charge_mult : 1) * (p.slow > 0 ? 0.55 : 1);
    if (!playing || p.stun > 0) sp = M.phase === 'goal' && p.stun <= 0 ? sp * 0.6 : 0;
    p.dvx = inp.wx * sp; p.dvz = inp.wz * sp; p.acc = tune.player_accel;
    if (p.lunge > 0) { p.lunge -= h; p.dvx = p.lx * tune.player_speed * tune.lunge_mult; p.dvz = p.lz * tune.player_speed * tune.lunge_mult; p.acc = 40; if (p.lunge <= 0 && ball.owner !== p) p.slow = 0.3; }
    if (inp.mag > 0.2 && p.stun <= 0 && p.lunge <= 0) { const a = 1 - Math.exp(-16 * h); p.fx = lerp(p.fx, inp.dx, a); p.fz = lerp(p.fz, inp.dz, a); const l = hyp(p.fx, p.fz) || 1; p.fx /= l; p.fz /= l; p.faceLock = true; } else p.faceLock = false;
    const down = inp.qShootDown, up = inp.qShootUp, pass = inp.qPass; inp.qShootDown = inp.qShootUp = inp.qPass = false;
    if (!playing || p.stun > 0) { p.charging = false; p.charge = 0; return; }
    if (down) { p.charging = true; p.charge = 0; p.fullT = 0; }
    if (p.charging) {
      const was = p.charge; p.charge = Math.min(1, p.charge + h / tune.charge_time);
      if (Math.floor(was * 6) !== Math.floor(p.charge * 6)) sfx.charge(p.charge);
      if (p.charge >= 1) { p.fullT += h; if (p.fullT > 0.7) { humanShoot(p, 1); return; } }
      if (up || !inp.shootHeld) { humanShoot(p, p.charge); p.charging = false; p.charge = 0; return; }
    }
    const o = ball.owner;
    if (pass) {
      if (has) humanPass(p);
      else if (o && o.team === 0 && o.role === 'f') { o.call = true; floatAt(p.x, 1.7, p.z, '¡Pásala!'); sfx.trap(); }
      else if (p.tackleCd <= 0) {
        let lx = inp.mag > 0.25 ? inp.dx : ball.x - p.x, lz = inp.mag > 0.25 ? inp.dz : ball.z - p.z; const l = hyp(lx, lz) || 1;
        p.lx = lx / l; p.lz = lz / l; p.fx = p.lx; p.fz = p.lz; p.lunge = tune.lunge_time; p.tackleCd = tune.tackle_cd; sfx.miss(); burst(p.x, 0.1, p.z, 5, GRASS, 2.5, 2, 0.5);
      }
    }
    // Stealing: a lunge that reaches the ball, or (Peques) simply bumping into the carrier
    if (o && o.team === 1 && o.role === 'f' && o.protect <= 0) {
      const d = dist(p, ball);
      if ((p.lunge > 0 && d < tune.tackle_radius) || (M.peques && d < 1.05 && p.autoCd <= 0)) { steal(p, o); p.lunge = 0; p.autoCd = 0.8; }
    }
    p.autoCd = Math.max(0, (p.autoCd || 0) - h);
  }
  /** Debug / attract autopilot for Pumo: chase, dribble at goal, shoot. */
  function autoPilot(p) {
    const has = ball.owner === p; let tx, tz;
    if (has) { tx = HL; tz = -p.z * 0.2; inp.shootHeld = HL - p.x < 7.5; if (HL - p.x < 6 && p.charge > 0.5) inp.shootHeld = false; if (inp.shootHeld && !p.charging) inp.qShootDown = true; if (!inp.shootHeld && p.charging) inp.qShootUp = true; }
    else { tx = ball.x + ball.vx * 0.2; tz = ball.z + ball.vz * 0.2; inp.shootHeld = false; if (ball.owner && ball.owner.team === 1 && dist(p, ball) < 1.6 && p.tackleCd <= 0) inp.qPass = true; }
    const dx = tx - p.x, dz = tz - p.z, l = hyp(dx, dz) || 1;
    // world → screen stick (inverse of readStick)
    const wx = dx / l, wz = dz / l; inp.kx = 0; inp.ky = 0; inp.sx = wx * -cam.fz + wz * cam.fx; inp.sy = wx * cam.fx + wz * cam.fz;
  }

  // ---- AI ----
  const rivalSpeed = p => lerp(tune.rival_speed_easy, tune.rival_speed_hard, M.level) * p.trait.spd * (M.peques ? tune.peques_rival_speed_mult : 1);
  const baseSpeed = p => (p.team ? rivalSpeed(p) : tune.friend_speed);
  function intercept(p) {
    const t = Math.min(1, dist(p, ball) / (baseSpeed(p) + 2));
    return { x: clamp(ball.x + ball.vx * t * 0.7, -(HL - 0.5), HL - 0.5), z: clamp(ball.z + ball.vz * t * 0.7, -(HW - 0.5), HW - 0.5) };
  }
  function aiShoot(p) {
    const d = dirOf(p.team), gx = d * HL, gw = GW[gx > 0 ? 1 : 0] / 2, k = keeperOf(1 - p.team), rival = p.team === 1;
    let tz = (k.z > 0 ? -1 : 1) * (gw - 0.6) * (0.4 + 0.6 * rng());
    tz += (rng() * 2 - 1) * (rival ? lerp(tune.rival_shot_err_easy, tune.rival_shot_err_hard, M.level) / p.trait.acc : tune.friend_shot_err);
    kick(p, gx - ball.x, tz - ball.z, rival ? lerp(tune.rival_shot_speed_easy, tune.rival_shot_speed_hard, M.level) : 19, 0.8 + rng() * 3.2, 0.6);
  }
  function carrierThink(p) {
    const d = dirOf(p.team), gx = d * HL, gw = GW[gx > 0 ? 1 : 0] / 2, rival = p.team === 1, dg = hyp(gx - p.x, p.z), opps = fieldOf(1 - p.team);
    let near = 99; for (const o of opps) if (o.stun <= 0) near = Math.min(near, dist(o, p));
    if (p.call) { p.call = false; if (dist(p, HUM) > 1.8) { passTo(p, HUM); return; } }
    const range = rival ? tune.rival_shoot_range : tune.friend_shoot_range, angleOk = Math.abs(p.z) < gw + (HL - Math.abs(p.x)) * 0.9 + 0.4;
    if (dg < 3.4 || (dg < range && angleOk && rng() < 0.45)) { aiShoot(p); return; }
    if (p.holdT > 0.4 && rng() < (near < 2.4 ? 0.5 : 0.05) + (rival ? 0 : 0.1)) { const m = bestMate(p); if (m) { passTo(p, m); return; } }
    if (p.holdT > 6) { aiShoot(p); return; } // never sit on the ball
    let vx = gx - d * 1.5 - p.x, vz = -p.z * 0.6; const l = hyp(vx, vz) || 1; vx /= l; vz /= l;
    for (const o of opps) { const dd = dist(o, p); if ((o.x - p.x) * d > -0.6 && dd < 3.4) vz += ((p.z - o.z) >= 0 ? 1 : -1) * (3.4 - dd) * 0.75; }
    if (Math.abs(p.z) > HW - 1.6) vz -= sign(p.z) * 0.9;
    p.tx = p.x + vx * 4; p.tz = p.z + vz * 4; p.maxSp = baseSpeed(p) * tune.dribble_mult;
  }
  function teamThink(t) {
    const d = dirOf(t), ai = players.filter(p => p.team === t && p.role === 'f' && !p.human), o = ball.owner, gx = -d * HL; // own goal x
    const cl = (p, x, z, k = 0.88) => { p.tx = clamp(x, -(HL - 1.2), HL - 1.2); p.tz = clamp(z, -(HW - 1), HW - 1); p.maxSp = baseSpeed(p) * k; };
    if (o && o.team === t) {
      const flank = o.z >= 0 ? -1 : 1;
      for (const p of ai) {
        if (p === o) continue;
        if (p.slot === 'A') cl(p, o.x + d * 5.5, flank * 3.7);
        else if (p.slot === 'B') cl(p, o.x - d * 4.5, o.z * 0.3 + flank * 1.5);
        else cl(p, o.x + d * 2.5, -flank * 2.2);
      }
      return;
    }
    // Loose ball or the other team has it: one chases, one covers, one waits for the counter
    const tgt = o ? { x: o.x + o.vx * 0.25 - d * 0.35, z: o.z + o.vz * 0.25 } : null;
    let ch = ai.find(p => p.recv > 0) || null, bd = 1e9;
    if (!ch) for (const p of ai) { if (p.stun > 0) continue; const dd = dist(p, ball); if (dd < bd) { bd = dd; ch = p; } }
    if (ch && t === 0 && !ch.recv && HUM.stun <= 0 && dist(HUM, ball) < bd * 0.55 && ball.x * d > -2) ch = null; // Pumo is clearly first: do not crowd him
    if (o && o.role === 'k') ch = null; // nobody pesters a keeper holding the ball
    const rest = ai.filter(p => p !== ch), cover = rest.find(p => p.slot === 'B') || rest.find(p => p.slot === 'C') || rest[0];
    for (const p of ai) {
      if (p === ch) { const q = tgt || intercept(p); cl(p, q.x, q.z, 1); }
      else if (p === cover) cl(p, gx + (ball.x - gx) * 0.45, ball.z * 0.45);
      else if (p.slot === 'A') cl(p, ball.x * 0.35 + d * 3.5, -ball.z * 0.5);
      else cl(p, gx + (ball.x - gx) * 0.7, ball.z + (ball.z > 0 ? -2.6 : 2.6));
    }
  }
  function keeperThink(p, h) {
    const d = dirOf(p.team), gx = -d * HL, gw = GW[gx > 0 ? 1 : 0] / 2, rival = p.team === 1;
    let spd = rival ? lerp(tune.rival_keeper_speed_easy, tune.rival_keeper_speed_hard, M.level) * (M.peques ? 0.85 : 1) : M.peques ? tune.peques_keeper_speed : tune.my_keeper_speed;
    if (M.golden) spd *= Math.max(0.35, 1 - tune.golden_tire * M.goldenT);
    const react = rival ? lerp(tune.rival_keeper_react_easy, tune.rival_keeper_react_hard, M.level) : tune.my_keeper_react;
    let tx = gx + d * 0.9, tz = clamp(ball.z * 0.5, -(gw - 0.5), gw - 0.5), sp = spd * 0.75, dive = 0;
    if (ball.owner === p) {
      p.holdT += h; tx = gx + d * 1.7; tz = p.z; sp = 2.5;
      if (p.holdT > tune.keeper_hold && M.phase === 'play') { const m = bestMate(p, true); if (m && dist(p, m) > 2.5) passTo(p, m); else kick(p, d, (rng() - 0.5) * 0.7, 16, 6, 0.6); }
    } else {
      const toGoal = -ball.vx * d; let shot = false;
      if (!ball.owner && toGoal > 5) {
        const t = (tx - ball.x) / ball.vx;
        if (t > 0 && t < 1.6) { const zp = ball.z + ball.vz * t; if (Math.abs(zp) < gw + 1.2) { shot = true; p.seeT += h; if (p.seeT > react) { tz = clamp(zp, -(gw + 0.3), gw + 0.3); sp = spd * tune.keeper_dive_mult; if (Math.abs(tz - p.z) > 0.9) dive = sign(tz - p.z); } else { tz = p.z; tx = p.x; } } }
      }
      if (!shot) {
        p.seeT = 0;
        const bd = hyp(ball.x - gx, ball.z), o = ball.owner;
        if (!o && bd < 4.4 && hyp(ball.vx, ball.vz) < 7 && !ball.inNet) {
          let first = true; const me = dist(p, ball); for (const q of fieldOf(1 - p.team)) if (dist(q, ball) < me - 0.3) first = false;
          if (first) { tx = ball.x; tz = ball.z; sp = spd; }
        } else if (o && o.team !== p.team && bd < 6) { tx = gx + d * Math.min(2.2, bd * 0.4); tz = clamp(ball.z * 0.8, -gw, gw); sp = spd; }
      }
    }
    p.tx = tx; p.tz = tz; p.maxSp = sp; p.diveT = dive;
  }

  // ---- Out of play ----
  function note(x, z, text) { floatAt(x, 1.4, z, text, 'meh'); }
  function throwIn() {
    const s = sign(ball.z); ball.z = s * (HW - 1.4); ball.x = clamp(ball.x, -(HL - 1.5), HL - 1.5); ball.y = BR; ball.vx = ball.vy = ball.vz = 0;
    for (const p of players) if (p.team === ball.lastTouch) p.noBall = Math.max(p.noBall, 1.3);
    note(ball.x, ball.z, 'Saque de banda'); sfx.whistle(1);
  }
  function goalKick(end) {
    const k = keeperOf(end); ball.x = k.x; ball.z = k.z; ball.y = 0.7; ball.vx = ball.vy = ball.vz = 0; giveBall(k);
    note(k.x, k.z, 'Saque de puerta'); sfx.whistle(1);
  }
  function neutralDrop() {
    ball.owner = null; ball.vx = -ball.x * 0.5 + (rng() - 0.5) * 3; ball.vz = -ball.z * 0.6 + (rng() - 0.5) * 3; ball.vy = 7; ball.y = Math.max(ball.y, BR);
    for (const p of players) p.noBall = Math.max(p.noBall, 0.5);
    note(ball.x, ball.z, 'Bote neutral');
  }

  function ballStep(h) {
    const o = ball.owner;
    if (o) {
      const k = o.role === 'k', dd = PRAD + BR * 0.6;
      let tx = o.x + o.fx * dd, tz = o.z + o.fz * dd;
      const e = tx > 0 ? 1 : 0, inMouth = !k && Math.abs(tz) < GW[e] / 2 - BR;
      tx = clamp(tx, -(inMouth ? HL + GD - BR : HL - BR), inMouth ? HL + GD - BR : HL - BR); tz = clamp(tz, -(HW - BR), HW - BR);
      const a = 1 - Math.exp(-22 * h);
      ball.x += (tx - ball.x) * a; ball.z += (tz - ball.z) * a; ball.y += ((k ? 0.75 : BR) - ball.y) * a; ball.vx = o.vx; ball.vz = o.vz; ball.vy = 0;
      if (!k && Math.abs(ball.x) > HL + BR * 0.4 && Math.abs(ball.z) < GW[e] / 2 && M.phase === 'play') { ball.owner = null; ball.inNet = true; ball.vx = sign(ball.x) * 5; goal(ball.x > 0 ? 0 : 1); }
      return;
    }
    ball.vy -= tune.gravity * h;
    ball.x += ball.vx * h; ball.y += ball.vy * h; ball.z += ball.vz * h;
    if (ball.y <= BR) {
      ball.y = BR;
      if (ball.vy < -1.6) { if (ball.vy < -4) sfx.bounce(-ball.vy); ball.vy = -ball.vy * tune.bounce; } else ball.vy = 0;
      const sp = hyp(ball.vx, ball.vz);
      if (sp > 0) { const ns = Math.max(0, sp * Math.exp(-tune.roll_drag * h) - tune.roll_decel * h); ball.vx *= ns / sp; ball.vz *= ns / sp; }
    } else { const k = Math.exp(-tune.air_drag * h); ball.vx *= k; ball.vz *= k; }
    const wb = tune.wall_bounce;
    // Side boards: bounce, or a throw-in when the ball flies over them
    if (Math.abs(ball.z) > HW - BR && !ball.inNet) {
      if (ball.y < BH + 0.3) { ball.z = sign(ball.z) * (HW - BR); if (Math.abs(ball.vz) > 3) sfx.wall(); ball.vz = -ball.vz * wb; ball.vx *= 0.92; }
      else if (Math.abs(ball.z) > HW + 0.8) return throwIn();
    }
    // Ends: goal mouth, frame, boards, or a goal kick when it flies over
    const ax = Math.abs(ball.x), sx = sign(ball.x), end = sx > 0 ? 1 : 0, gw = GW[end] / 2;
    if (ax > HL - BR) {
      const inMouth = Math.abs(ball.z) < gw - BR * 0.4 && ball.y < GH - BR * 0.5;
      if (inMouth || ball.inNet) {
        if (!ball.inNet && ax > HL + BR * 0.5) { ball.inNet = true; if (M.phase === 'play') goal(end === 1 ? 0 : 1); }
        if (ball.inNet) {
          if (ax > HL + GD - BR) { ball.x = sx * (HL + GD - BR); ball.vx *= -0.15; ball.vz *= 0.5; }
          if (ax < HL + BR && ball.vx * sx < 0) { ball.x = sx * (HL + BR); ball.vx *= -0.2; }
          if (Math.abs(ball.z) > gw - BR) { ball.z = sign(ball.z) * (gw - BR); ball.vz *= -0.2; }
          if (ball.y > GH - BR) { ball.y = GH - BR; ball.vy = -Math.abs(ball.vy) * 0.2; }
          const k = Math.exp(-4 * h); ball.vx *= k; ball.vz *= k;
        }
      } else {
        const frame = Math.abs(ball.z) < gw + 0.35 && ball.y < GH + 0.35;
        if (ball.y < BH + 0.3 || frame) {
          ball.x = sx * (HL - BR);
          if (frame && Math.abs(ball.vx) > 5) { sfx.post(); sfx.ooh(); cheer = Math.max(cheer, 0.5); floatAt(ball.x, ball.y + 0.8, ball.z, ball.y > GH - 0.5 ? '¡Al larguero!' : '¡Al palo!', 'great'); shake = Math.max(shake, 0.3); }
          else if (Math.abs(ball.vx) > 3) sfx.wall();
          ball.vx = -ball.vx * wb; if (frame && ball.y > GH - 0.5) ball.vy = -Math.abs(ball.vy) - 1;
        } else if (ax > HL + 0.8) return goalKick(end);
      }
    }
    if (!isFinite(ball.x + ball.y + ball.z + ball.vx + ball.vy + ball.vz)) { Object.assign(ball, { x: 0, y: 2, z: 0, vx: 0, vy: 0, vz: 0, inNet: false }); }
  }
  /** Who gets a loose ball this step: traps, blocks, keeper saves. */
  function pickup() {
    if (ball.owner || ball.inNet) return;
    let best = null, bd = 1e9;
    for (const p of players) {
      if (p.noBall > 0 || p.stun > 0) continue;
      const k = p.role === 'k', d = dist(p, ball);
      if (d < (k ? tune.keeper_reach : tune.pick_radius) && ball.y < (k ? tune.keeper_reach_y : 1.2) && d < bd) { bd = d; best = p; }
    }
    if (!best) return;
    const p = best, sp = hyp(ball.vx - p.vx, ball.vz - p.vz);
    if (p.role === 'k') {
      if (ball.lastTouch !== p.team && sp > 8) {
        M.saves++; sfx.save(); cheer = Math.max(cheer, 0.45);
        if (rng() < (sp < 17 ? 0.85 : 0.4)) { giveBall(p); floatAt(p.x, 1.9, p.z, p.team ? '¡La atrapa!' : '¡Paradón!', p.team ? 'meh' : 'great'); }
        else { const d = dirOf(p.team); ball.vx = d * (4 + rng() * 4); ball.vz = (rng() - 0.5) * 12; ball.vy = 3 + rng() * 3; ball.lastTouch = p.team; p.noBall = 0.6; floatAt(p.x, 1.9, p.z, p.team ? '¡Despeja!' : '¡Paradón!', p.team ? 'meh' : 'great'); burst(ball.x, ball.y, ball.z, 6, DUST, 3, 2, 0.5); }
      } else giveBall(p);
      return;
    }
    const lim = p.human || ball.lastTouch === p.team ? tune.catch_speed_mate : tune.catch_speed;
    if (sp <= lim) { giveBall(p); if (sp > 4) sfx.trap(); }
    else { // too fast: it bounces off the player
      const nx = (ball.x - p.x) / (bd || 1), nz = (ball.z - p.z) / (bd || 1), vn = ball.vx * nx + ball.vz * nz;
      if (vn < 0) { ball.vx -= 1.6 * vn * nx; ball.vz -= 1.6 * vn * nz; }
      ball.vx *= 0.55; ball.vz *= 0.55; ball.vy = 2 + rng() * 2; ball.lastTouch = p.team; p.noBall = 0.25; p.stun = Math.max(p.stun, 0.12); sfx.wall();
    }
  }
  function record() {
    const f = new Float32Array(RN);
    players.forEach((p, i) => { const k = i * 6; f[k] = p.x; f[k + 1] = p.z; f[k + 2] = p.fx; f[k + 3] = p.fz; f[k + 4] = p.dive; f[k + 5] = (p.lunge > 0 ? 1 : 0) + (p.kickA > 0 ? 2 : 0); });
    f[48] = ball.x; f[49] = ball.y; f[50] = ball.z; REC.push(f);
    const max = Math.round(tune.replay_seconds * 60) + 26; while (REC.length > max) REC.shift();
  }

  /** One fixed step of the match. */
  function step(h) {
    M.phT += h;
    if (M.phase === 'kickoff') { if (M.phT >= tune.kickoff_time) { setPhase('play'); sfx.whistle(1); } for (const p of players) { p.dvx = p.dvz = 0; } inp.qShootDown = inp.qShootUp = inp.qPass = false; return; }
    const playing = M.phase === 'play';
    if (playing) {
      M.playT += h;
      if (M.golden) M.goldenT += h; else { M.time -= h; if (M.time <= 0) { M.time = 0; return timeUp(); } }
    }
    // Thinking
    for (const p of players) {
      p.stun = Math.max(0, p.stun - h); p.noBall = Math.max(0, p.noBall - h); p.tackleCd = Math.max(0, p.tackleCd - h); p.protect = Math.max(0, p.protect - h); p.slow = Math.max(0, p.slow - h); p.kickA = Math.max(0, p.kickA - h); p.recv = Math.max(0, p.recv - h);
      if (ball.owner === p) p.holdT += p.role === 'k' ? 0 : h;
    }
    if (playing) {
      M.thinkT -= h; if (M.thinkT <= 0) { M.thinkT = 0.1; teamThink(0); teamThink(1); }
      for (const p of players) {
        if (p.human) continue;
        if (p.role === 'k') keeperThink(p, h);
        else if (ball.owner === p) { p.actT -= h; if (p.actT <= 0) { p.actT = 0.14 + rng() * 0.1; carrierThink(p); } }
        else if (p.recv > 0 && !ball.owner) { const q = intercept(p); p.tx = q.x; p.tz = q.z; p.maxSp = baseSpeed(p); }
      }
    } else for (const p of players) { p.tx = p.x; p.tz = p.z; p.maxSp = 0; p.diveT = 0; }
    humanStep(HUM, h);
    // Moving
    for (const p of players) {
      if (!p.human) {
        const dx = p.tx - p.x, dz = p.tz - p.z, l = hyp(dx, dz), sp = p.stun > 0 || l < 0.12 ? 0 : p.maxSp * Math.min(1, l / 1.1 + 0.15);
        p.dvx = l ? dx / l * sp : 0; p.dvz = l ? dz / l * sp : 0; p.acc = p.role === 'k' ? 18 : 9;
      }
      const a = 1 - Math.exp(-p.acc * h); p.vx += (p.dvx - p.vx) * a; p.vz += (p.dvz - p.vz) * a;
      p.x += p.vx * h; p.z += p.vz * h;
      const sp = hyp(p.vx, p.vz);
      if (!p.faceLock && p.lunge <= 0) {
        let fxx = p.fx, fzz = p.fz;
        if (sp > 0.8 && p.role !== 'k') { fxx = p.vx / sp; fzz = p.vz / sp; } else if (!p.human || sp < 0.3) { const bx = ball.x - p.x, bz = ball.z - p.z, bl = hyp(bx, bz); if (bl > 0.9 && ball.owner !== p) { fxx = bx / bl; fzz = bz / bl; } else if (p.role === 'k') { fxx = dirOf(p.team); fzz = 0; } }
        const t = 1 - Math.exp(-11 * h); p.fx = lerp(p.fx, fxx, t); p.fz = lerp(p.fz, fzz, t); const l = hyp(p.fx, p.fz); if (l > 0.001) { p.fx /= l; p.fz /= l; } else { p.fx = fxx; p.fz = fzz; }
      }
      p.dive = lerp(p.dive, p.role === 'k' ? p.diveT || 0 : 0, 1 - Math.exp(-14 * h));
    }
    // Bodies push each other apart
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
      const a = players[i], b = players[j], dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz), min = PRAD * 1.85;
      if (d < min && d > 0.0001) { const k = (min - d) / d * 0.5; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
    }
    for (const p of players) { p.x = clamp(p.x, -(HL - 0.35), HL - 0.35); p.z = clamp(p.z, -(HW - 0.35), HW - 0.35); }
    // Tackles by the AI and keepers smothering a dribbler
    const o = ball.owner;
    if (playing && o && o.role === 'f' && o.protect <= 0) {
      for (const d of players) {
        if (d.team === o.team || d.human || d.stun > 0) continue;
        const dd = dist(d, ball);
        if (d.role === 'k') {
          if (dd < tune.keeper_reach * 0.95 && rng() < (d.team ? lerp(1.2, 5, M.level) : 4) * h) { o.stun = 0.4; o.noBall = 0.8; giveBall(d); sfx.save(); floatAt(d.x, 1.9, d.z, d.team ? '¡La atrapa!' : '¡Paradón!', d.team ? 'meh' : 'great'); break; }
          continue;
        }
        if (d.tackleCd > 0 || dd > 1.25) continue;
        d.tackleCd = d.team ? tune.rival_tackle_cd * (M.peques ? 1.4 : 1) : 1;
        let pr = d.team ? (o.human ? lerp(tune.rival_tackle_easy, tune.rival_tackle_hard, M.level) * d.trait.tk : 0.5) : tune.friend_tackle;
        if (o.fx * (d.x - o.x) + o.fz * (d.z - o.z) < -0.2 * dist(d, o)) pr *= 0.55; // shielding the ball with your back
        if (rng() < pr) steal(d, o); else { d.stun = 0.5; burst(d.x, 0.1, d.z, 4, GRASS, 2, 2, 0.5); if (o.human) floatAt(o.x, 1.7, o.z, '¡Regate!'); }
        break;
      }
    }
    ballStep(h);
    if (M.phase === 'play') pickup();
    // Safety net: a ball that has not moved for a long while is bounced back into play
    if (M.phase === 'play') {
      if (hyp(ball.x - ball.sx, ball.z - ball.sz) > 2.2) { ball.sx = ball.x; ball.sz = ball.z; ball.st = 0; }
      else { ball.st += h; if (ball.st > tune.stuck_time && ball.owner !== HUM) { ball.st = 0; if (ball.owner && ball.owner.role === 'f') aiShoot(ball.owner); else if (!ball.owner) neutralDrop(); } }
    }
    if (M.phase === 'play' || (M.phase === 'goal' && (M.recHold += h) < 0.45)) record();
  }

  // ---- Match flow ----
  function goal(t) {
    M.score[t]++; M.lastScorer = t; M.scorer = ball.lastKicker; setPhase('goal'); M.recHold = 0; hudUpdate();
    const el = t === 0 ? E.scMe : E.scThem; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    for (const p of players) { p.charging = false; p.charge = 0; if (p.team === t) p.cele = 4; else p.sad = 4; }
    const gx = ball.x > 0 ? HL : -HL;
    if (t === 0) {
      shake = 0.9; cheer = 1; flash(); sfx.goal(); crowdLevel(0.3, 0.15); later(() => crowdLevel(0.035, 2), 1600);
      burst(gx, 1.4, ball.z, 70, CONF, 8, 9, 2.4, 1.2); burst(gx, 1, -3, 25, CONF, 6, 10, 2.2, 1.2); burst(gx, 1, 3, 25, CONF, 6, 10, 2.2, 1.2);
      banner(`¡GOOOL${M.golden ? ' <b>DE ORO</b>' : ''}!`, 2000, 'goal');
      const who = M.scorer && M.scorer.team === 0 ? M.scorer.name : 'Pumo'; later(() => { if (M && M.phase === 'goal') floatAt(gx - 3, 2.2, 0, `\uE686 ${who}`, 'great'); }, 500);
    } else {
      shake = 0.4; cheer = 0.2; sfx.sad(); burst(gx, 1, ball.z, 14, ['#3f9b3a', '#ff8a2a', '#6b2f9c'], 5, 6, 1.4);
      banner(`<img src="${(M.scorer && M.scorer.team === 1 ? M.scorer : players[4]).face}" alt=""><span>Gol de <b>${M.rival}</b>…<br>${M.golden ? '' : '¡A remontar!'}</span>`, 1800, 'sad');
    }
  }
  function afterGoal() {
    if (M.lastScorer === 0 && REC.length > 30) { setPhase('replay'); M.rp = Math.max(0, REC.length - Math.round(tune.replay_seconds * 60) - 24); cam.zoom = 0.72; E.banner.classList.remove('on'); }
    else next();
  }
  function skipReplay() { if (M && M.phase === 'replay') { sfx.click(); next(); } }
  function next() { cam.zoom = 1; if (M.golden) endMatch(); else kickoff(1 - M.lastScorer); }
  function timeUp() {
    hudUpdate();
    if (M.score[0] === M.score[1]) {
      M.golden = true; sfx.whistle(2); kickoff(rng() < 0.5 ? 0 : 1); hudKey = ''; hudUpdate();
      banner('\uE68C ¡GOL DE ORO! \uE68C<br><small>El próximo gol gana</small>', 2200, 'gold'); cheer = 0.8;
    } else endMatch();
  }
  function endMatch() {
    setPhase('end'); sfx.whistle(3); cam.zoom = 1; clearInput();
    const win = M.score[0] > M.score[1]; M.win = win;
    submitScore(matchPoints());
    for (const p of players) { p.cele = p.team === (win ? 0 : 1) ? 9 : 0; p.sad = p.team === (win ? 0 : 1) ? 0 : 9; p.charging = false; }
    ball.owner = null; cheer = win ? 1 : 0.2;
    banner(win ? '¡Final del partido!<br><b>¡Victoria!</b>' : '¡Final del partido!', 1800);
    if (win) { later(() => { sfx.win(); crowdLevel(0.25, 0.2); }, 500); burst(HUM.x, 1.5, HUM.z, 60, CONF, 7, 9, 2.4, 1.2); }
  }
  function matchPoints() { return Math.max(0, Math.round((M.win ? tune.win_points : 0) + M.score[0] * tune.goal_points - M.score[1] * tune.conceded_points)); }
  /** Result card: next cup match, eliminated, champion, or the quick-match result. */
  function showResult() {
    M.shown = true; crowdLevel(0, 1.5);
    const win = M.win, pts = matchPoints(), b = SAVE.best[M.peques ? 'peques' : 'normal'], sc = `${M.score[0]} – ${M.score[1]}`;
    const vs = `<div class="vs"><div class="side me"><div class="faces">${facesHtml(0)}</div>${homeClub.name}</div><div class="mid score">${sc}</div><div class="side them"><div class="faces">${facesHtml(1)}</div>${M.rival}</div></div>`;
    const gold = M.golden ? ' con gol de oro' : '';
    if (M.kind === 'quick') {
      const rec = pts > b.quick; if (rec) { b.quick = pts; } persist();
      if (win) { confetti(70); }
      openModal(`<h2>${win ? '¡Victoria!' : `Gana ${M.rival}`}</h2><p class="sub">${win ? `¡Bien jugado${gold}!` : `Casi… ¡otra vez será${gold ? ' (gol de oro)' : ''}!`}</p>${vs}
        <p class="tot">${pts} puntos ${rec && pts ? '<span class="rec">¡Nuevo récord!</span>' : ''}<small>Mejor partido: ${b.quick}</small></p>
        <div class="col"><button class="btn go big" data-a="quick">\uE678 Otra vez</button><button class="btn ghost" data-a="menu">Menú</button></div>`);
      return;
    }
    CUP.res[CUP.idx] = { win, sc }; CUP.points += pts;
    const last = CUP.idx === CUP.n - 1, champion = win && last;
    if (champion) CUP.points += tune.champion_points;
    const done = champion || !win;
    let rec = false;
    if (done) { rec = CUP.points > b.points; if (rec) b.points = CUP.points; b.stage = Math.max(b.stage, CUP.idx + 1); if (champion) b.cups++; persist(); }
    if (champion) {
      confetti(120); later(() => confetti(80), 900); [0, 1, 2].forEach(i => later(() => sfx.star(i), 300 + i * 220));
      openModal(`<div class="trophy">\uE697</div><h2>¡Campeón de la Copa PUMO!</h2><p class="sub">Final: ${sc}${gold} contra ${M.rival}</p>${dotsHtml()}
        <p class="tot">${CUP.points} puntos ${rec ? '<span class="rec">¡Nuevo récord!</span>' : ''}<small>Récord: ${b.points} · Copas ganadas: ${b.cups}</small></p>
        <div class="col"><button class="btn go big" data-a="cup">\uE678 Otra Copa</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'champ');
    } else if (win) {
      confetti(70);
      openModal(`<h2>¡Victoria!</h2><p class="sub">${stageName(CUP.idx, CUP.n)} superada${gold}</p>${vs}${dotsHtml()}
        <p class="tot">+${pts} puntos<small>Llevas ${CUP.points} · Siguiente: ${stageName(CUP.idx + 1, CUP.n)}</small></p>
        <div class="col"><button class="btn go big" data-a="next">Siguiente partido \uE675</button><button class="btn ghost" data-a="menu">Menú</button></div>`);
    } else {
      openModal(`<h2>¡Eliminados!</h2><p class="sub">${M.rival} gana ${stageName(CUP.idx, CUP.n).replace(/[¡!]/g, '').toLowerCase()}${gold}</p>${vs}${dotsHtml()}
        <p class="tot">${CUP.points} puntos ${rec && CUP.points ? '<span class="rec">¡Nuevo récord!</span>' : ''}<small>Récord: ${b.points}</small></p>
        <div class="col"><button class="btn go big" data-a="cup">\uE678 Otra vez</button><button class="btn ghost" data-a="menu">Menú</button></div>`);
    }
  }
  function pause() {
    if (!M || paused || screen !== 'game' || modalOn() || M.phase === 'end') return;
    paused = true; clearInput(); crowdLevel(0, 0.2);
    openModal(`<h2>Pausa</h2><p class="sub">${homeClub.name} ${M.score[0]} – ${M.score[1]} ${M.rival} · ${M.golden ? 'gol de oro' : fmt(M.time)}</p>
      <div class="col"><button class="btn go big" data-a="resume">\uE675 Seguir</button><button class="btn ghost mute" data-a="mute">${SAVE.muted ? '\uE69A' : '\uE699'}</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'pause');
  }
  function resume() { if (!paused) return; paused = false; closeModal(); crowdLevel(0.035, 0.5); }

  function act(a) {
    if (a === 'cup') newCup();
    else if (a === 'quick') newMatch('quick');
    else if (a === 'start') newMatch('cup');
    else if (a === 'next') { CUP.idx++; introMatch(); }
    else if (a === 'help') { show('help'); measure(); }
    else if (a === 'home' || a === 'menu') goTitle();
    else if (a === 'mute') setMuted(!SAVE.muted);
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
  }
  on(root, 'click', e => {
    const b = e.target.closest && e.target.closest('[data-a],[data-nav],[data-mode]'); if (!b || !root.contains(b)) return;
    ac(); sfx.click(); if (b.blur) b.blur();
    if (b.dataset.nav) { persist(); nav.go(b.dataset.nav); return; }
    if (b.dataset.mode) { SAVE.mode = b.dataset.mode; persist(); renderTitle(); setGoals(mode() === 'peques'); return; }
    act(b.dataset.a);
  });

  // =====================================================================================
  // Per-frame visuals
  // =====================================================================================
  const qRoll = new THREE.Quaternion(), axis = new THREE.Vector3();
  function animate(p, dt, time, live) {
    const r = p.rig, v = p.vis, g = r.g;
    g.position.set(v.x, 0, v.z); g.rotation.y = Math.atan2(v.fx, v.fz);
    const k = clamp(v.spd / 6);
    if (k > 0.04) p.runPh += dt * (5 + v.spd * 1.7);
    const s = Math.sin(p.runPh), c = Math.cos(p.runPh);
    r.feet.forEach((f, i) => { const sg = i ? 1 : -1, b = f.userData.b; f.position.z = b.z + sg * s * 0.34 * k + (i && v.kick ? 0.55 : 0) + (v.lunge ? 0.45 : 0); f.position.y = b.y + Math.max(0, sg * c) * 0.2 * k + (i && v.kick ? 0.18 : 0); });
    let by = r.baseY + Math.abs(s) * 0.08 * k, rx = k * 0.16, rz = 0, armUp = 0;
    if (v.lunge) { rx = -0.5; by -= 0.22; }
    if (Math.abs(v.dive) > 0.05) { const ry = g.rotation.y, lx = -Math.sin(ry) * v.dive; rz = -lx * 1.05; by += 0.12 * Math.abs(v.dive); armUp = Math.abs(v.dive); }
    if (live) {
      if (p.stun > 0) rz += Math.sin(time * 34) * 0.2;
      if (p.cele > 0) { p.cele -= dt; by += Math.abs(Math.sin(time * 8 + p.ph)) * 0.6; armUp = 1; rx = -0.1; }
      else if (p.sad > 0) { p.sad -= dt; rx = 0.38; by -= 0.05; }
      if (p.human && p.charging) { rx = -0.12 - p.charge * 0.16; }
    }
    r.body.position.y = by; r.body.rotation.set(rx, 0, rz);
    for (const a of r.arms) { a.piv.rotation.z = a.sx * (armUp * 1.9 + Math.abs(s) * 0.25 * k); a.piv.rotation.x = -a.sx * s * 0.7 * k; }
    p.blink -= dt; if (p.blink < -0.12) p.blink = 1.5 + fx() * 3.5;
    const ey = p.blink < 0 ? 0.12 : 1; for (const e of r.eyes) e.scale.y = (r.veg ? e.scale.x : 1) * ey;
  }
  function visuals(dt, time) {
    const live = !(M && M.phase === 'replay');
    if (live) {
      for (const p of players) { const v = p.vis; v.x = p.x; v.z = p.z; v.fx = p.fx; v.fz = p.fz; v.spd = hyp(p.vx, p.vz); v.dive = p.dive; v.lunge = p.lunge > 0 ? 1 : 0; v.kick = p.kickA > 0 ? 1 : 0; }
      tmpV.set(ball.x, ball.y, ball.z);
      if (!M) { // title: Pumo plays keepie-uppie on the pizza
        const t = (time * 1.25) % 1; tmpV.set(HUM.x + 1.0, BR + 4 * t * (1 - t) * 1.05, HUM.z - 0.1); HUM.vis.kick = t < 0.12 || t > 0.94 ? 1 : 0; HUM.vis.fx = 0.75; HUM.vis.fz = 0.66;
        for (const p of players) if (!p.human && p.team === 0) { const w = Math.sin(time * 2 + p.ph); p.cele = w > 0.75 ? 0.1 : 0; }
      }
    } else {
      const i = Math.min(REC.length - 2, Math.floor(M.rp)), t = clamp(M.rp - i), a = REC[i], b = REC[i + 1];
      players.forEach((p, n) => { const k = n * 6, v = p.vis, x = lerp(a[k], b[k], t), z = lerp(a[k + 1], b[k + 1], t); v.spd = hyp(b[k] - a[k], b[k + 1] - a[k + 1]) * 60; v.x = x; v.z = z; v.fx = b[k + 2]; v.fz = b[k + 3]; v.dive = b[k + 4]; v.lunge = b[k + 5] & 1; v.kick = b[k + 5] & 2 ? 1 : 0; });
      tmpV.set(lerp(a[48], b[48], t), lerp(a[49], b[49], t), lerp(a[50], b[50], t));
    }
    // Ball: position + rolling
    const bv = ball.vis, dx = tmpV.x - bv.x, dz = tmpV.z - bv.z, dl = hyp(dx, dz);
    if (dl > 0.0005 && dl < 3) { axis.set(dz, 0, -dx).normalize(); qRoll.setFromAxisAngle(axis, dl / BR); ballM.quaternion.premultiply(qRoll); }
    bv.copy(tmpV); ballM.position.copy(bv);
    for (const p of players) animate(p, dt, time, live);
    // "This is you" markers and the aim arrow
    const hv = HUM.vis, pulse = 1 + Math.sin(time * 6) * 0.07;
    youRing.position.set(hv.x, 0.03, hv.z); youRing.scale.setScalar(pulse * CS / 0.78);
    youArrow.position.set(hv.x, 2.25 + Math.abs(Math.sin(time * 4)) * 0.18 + (HUM.cele > 0 ? 0.5 : 0), hv.z); youArrow.visible = !!M && live;
    const ch = live && M && HUM.charging;
    aim.visible = !!ch;
    if (ch) {
      const ax = inp.mag > 0.25 ? inp.dx : HUM.fx, az = inp.mag > 0.25 ? inp.dz : HUM.fz;
      aim.position.set(HUM.x + ax * 0.9, 0, HUM.z + az * 0.9); aim.rotation.y = Math.atan2(-az, ax); aim.userData.m.scale.set(1.4 + HUM.charge * 3.2, 1, 1);
      aimMat.color.setHSL(lerp(0.14, 0, HUM.charge), 1, 0.55);
    }
    E.bshoot.style.setProperty('--p', ch ? HUM.charge.toFixed(2) : 0);
    const rc = live && M ? players.find(p => p.recv > 0 && p.team === 0) : null;
    recvRing.visible = !!rc; if (rc) { recvRing.position.set(rc.x, 0.035, rc.z); recvRing.scale.setScalar(1.15 + Math.sin(time * 10) * 0.1); }
    // Crowd
    cheer = Math.max(0.06, cheer - dt * 0.28);
    for (let i = 0; i < crowdSpots.length; i++) { const s = crowdSpots[i]; dummy.position.set(s[0], s[1] + Math.abs(Math.sin(time * (3 + cheer * 6) * s[4] + s[3])) * (0.06 + cheer * 0.5), s[2]); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1.25, 1); dummy.updateMatrix(); crowd.setMatrixAt(i, dummy.matrix); }
    crowd.instanceMatrix.needsUpdate = true;
    partsUpdate(dt);
  }
  /** Off-screen pointer to Pumo. */
  function markUpdate() {
    let onm = false;
    if (M && screen === 'game' && M.phase !== 'replay') {
      const s = toScreen(HUM.vis.x, 0.8, HUM.vis.z), m = 26, top = 76;
      if (!s.ok || s.x < -10 || s.x > cam.W + 10 || s.y < top - 30 || s.y > cam.H + 10) { onm = true; E.mark.style.transform = `translate(${clamp(s.x, m, cam.W - m)}px, ${clamp(s.y, top, cam.H - m)}px)`; }
    }
    E.mark.classList.toggle('on', onm);
  }

  // =====================================================================================
  // Loop, resize, visibility
  // =====================================================================================
  let raf = 0, last = 0, time = 0, frame = 0;
  const H = 1 / 60;
  function simulate(dt) { const n = Math.max(1, Math.ceil(dt / H - 0.001)), h = dt / n; for (let i = 0; i < n && M; i++) step(h); }
  /** One frame of everything except the draw call. */
  function tick(dt) {
    time += dt; frame++;
    if (frame % 30 === 1) measure();
    if (M && !paused && !modalOn()) {
      M.realT += dt;
      if (M.phase === 'goal') { simulate(dt * (M.realT < tune.slowmo_time ? tune.slowmo : 1)); if (M && M.phase === 'goal' && M.realT > tune.goal_time) afterGoal(); }
      else if (M.phase === 'replay') { M.rp += dt * 60 * tune.replay_speed; if (M.rp >= REC.length - 1.01) next(); }
      else if (M.phase === 'end') { simulate(dt); if (!M.shown && M.realT > 2.3) showResult(); }
      else simulate(dt);
      if (M) { hudUpdate(); passLabel(); }
    }
    tipUpdate();
    if (!paused) visuals(dt, time);
    cameraUpdate(dt, time); markUpdate();
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    if (manual) return;
    tick(dt); renderer.render(scene, camera);
  }
  let manual = false;
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  const ro = new ResizeObserver(() => {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setSize(r.width, r.height); measure(); cam.snap = cam.snap || frame < 2; if (!stick) stickHome();
  });
  ro.observe(root);
  on(document, 'visibilitychange', () => { if (document.hidden) { persist(); if (!manual) pause(); stop(); } else start(); });

  if (params.get('debug')) {
    // Deterministic driver for tests: __pf.manual(true) stops the rAF-driven updates, __pf.step(n) advances n fixed frames.
    window.__pf = {
      get M() { return M; }, get CUP() { return CUP; }, get SAVE() { return SAVE; }, players, ball, cam, camera, scene, renderer, canvas, CONFIG, inp, act, REC, HUM,
      manual(v) { manual = !!v; }, auto(v) { auto = !!v; if (!v) clearInput(); },
      step(n = 1, render = true) { for (let i = 0; i < n; i++) tick(H); if (render) renderer.render(scene, camera); return this.state(); },
      state() { return M ? { phase: M.phase, score: M.score.slice(), time: +M.time.toFixed(2), golden: M.golden, owner: ball.owner ? ball.owner.name : null, ball: [+ball.x.toFixed(2), +ball.y.toFixed(2), +ball.z.toFixed(2)], hum: [+HUM.x.toFixed(2), +HUM.z.toFixed(2)], modal: modalOn(), paused } : { screen, modal: modalOn() }; },
      input(o) { if ('x' in o) { inp.kx = 0; inp.ky = 0; inp.sx = o.x; inp.sy = o.y || 0; } if (o.shoot === true) shootDown(); if (o.shoot === false) shootUp(); if (o.pass) passDown(); },
      shot(q = 0.9) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
      hideUI(h) { root.classList.toggle('pf-clean', !!h); measure(); },
      info() { return { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
    };
  }

  setMuted(SAVE.muted);
  goTitle();
  { const r = root.getBoundingClientRect(); renderer.setSize(Math.max(1, r.width), Math.max(1, r.height)); measure(); stickHome(); }
  start();
  if (params.get('scene') === 'game') newMatch('quick');

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; crowdGain = null; }
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
      if (o.isInstancedMesh) o.dispose();
    });
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    if (scene.background && scene.background.dispose) scene.background.dispose();
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__pf) delete window.__pf;
    M = null; CUP = null; REC.length = 0;
    root.innerHTML = '';
  };
}
