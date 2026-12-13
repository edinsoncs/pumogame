// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Pumo Delivery 3D: Pumo rides a red scooter through a procedural city, picks pizzas up at the PUMO
// pizzería and delivers them hot. Day → sunset → night shift, traffic with lights, rain, garage.
// Everything is modelled in code with Three.js (no external 3D files).
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { addPalma, touristCab } from './palma';
import { bikes, motorcycle, alloyRim } from './motorcycles';
import { CONFIG } from './config';

const HOME = '/games/pumocman/home/';
const CAST = [
  { name: 'Bruno Brócoli', img: HOME + 'broccoli.webp' },
  { name: 'Zoe Zanahoria', img: HOME + 'carrot.webp' },
  { name: 'Berta Berenjena', img: HOME + 'eggplant.webp' },
  { name: 'Coco Coliflor', img: HOME + 'cauliflower.webp' },
  { name: 'Pumi', img: HOME + 'purple_hero.webp', tint: '#ffb0dc', css: 'hue-rotate(70deg) saturate(1.2)' },
];
const PIZZAS = ['Margarita', 'Pepperoni', 'Hawaiana PUMO', '4 quesos', 'Especial PUMO', 'Vegetal'];
/** Garage catalogue. k = price multiplier of the matching *_cost tuning value. */
const COLORS = [
  { id: 'rojo', name: 'Rojo PUMO', c: '#e3173e', k: 0 },
  { id: 'morado', name: 'Morado', c: '#8a4dff', k: 1 },
  { id: 'menta', name: 'Menta', c: '#22c3a0', k: 1 },
  { id: 'dorado', name: 'Dorado', c: '#ffc21a', k: 1.5 },
  { id: 'noche', name: 'Noche', c: '#2b2752', k: 2 },
];
const HORNS = [
  { id: 'clasica', name: 'Clásica', k: 0 },
  { id: 'pato', name: 'Pato', k: 0.8 },
  { id: 'trompeta', name: 'Trompeta', k: 1 },
  { id: 'pumo', name: 'Melodía PUMO', k: 1.6 },
];
const LEVEL_K = [1, 2, 3.5];

const MARKUP = `
<div class="stage"></div>
<div class="lines"></div>
<div class="vign"></div>

<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <img class="emb" src="${HOME}emblem.webp" alt="">
    <h1 class="logo">Pumo <b>Delivery</b> <i>3D</i></h1>
    <p class="tag">¡Reparte pizzas PUMO por Palma de Mallorca!</p>
    <div class="modes" role="group" aria-label="Modo de juego">
      <button class="chip" data-mode="peques">\uE691 Peques</button>
      <button class="chip" data-mode="normal">\uE66B Normal</button>
    </div>
    <button class="btn go big" data-a="play">\uE675 Empezar turno</button>
    <div class="row2">
      <button class="btn gold" data-a="garage">\uE6A2 Garaje</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="best"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic"><span class="ring-ic red"></span><span class="big-emo">\uE674</span></div><p>Entra en el <b>anillo rojo</b> de la pizzería para recoger la pizza.</p></li>
      <li><div class="pic"><span class="big-emo arrow-ic">\uE60A</span><span class="map-ic"></span></div><p>Sigue la <b>flecha</b> y el <b>mapa</b> hasta el <b>anillo verde</b> del cliente.</p></li>
      <li><div class="pic"><span class="heat-ic"><i></i></span><span class="big-emo">\uE63E</span></div><p>¡Corre! La pizza se <b>enfría</b>. Si chocas, la caja se abolla.</p></li>
      <li><div class="pic"><span class="stars-ic">\uE68C\uE68C\uE68C</span><span class="coin big"></span></div><p>Caliente y a tiempo = <b>3 estrellas</b> y más propina.</p></li>
      <li><div class="pic"><span class="big-emo">\uE6A2</span><span class="big-emo">\uE66B</span></div><p>Usa tus monedas en el <b>garaje</b>: motor, caja térmica, colores y bocinas.</p></li>
    </ol>
    <p class="keys">Teclado: <b>← →</b> / <b>A D</b> girar · <b>↑</b> / <b>W</b> acelerar · <b>↓</b> / <b>S</b> / <b>Espacio</b> frenar (en curva, ¡derrapa!) · <b>H</b> bocina · <b>C</b> cámara · <b>Esc</b> pausa</p>
    <p class="keys touch">Móvil: <b>\uE66A \uE675</b> para girar, <b>GAS</b> para acelerar y <b>FRENO</b> para frenar. Frena en una curva para derrapar.</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="play">¡A repartir!</button>
    </div>
  </div>
</section>

<section class="scr game" data-s="game">
  <header class="hud">
    <button class="hbtn" data-a="pause" aria-label="Pausa">\uE671</button>
    <div class="hclock"><span class="skyi">\uE69E</span><b class="time">4:00</b></div>
    <div class="hcoins"><span class="coin"></span><b class="cn">0</b></div>
    <button class="hbtn" data-a="view" aria-label="Vista desde el manillar" aria-pressed="false" title="Cambiar cámara (C)">\uE617</button>
    <button class="hbtn mute" data-a="mute" aria-label="Sonido">\uE699</button>
  </header>
  <div class="orders"></div>
  <div class="mapw"><canvas class="mini"></canvas><span class="mapn">N</span><span class="district"></span></div>
  <div class="spd"><b>0</b><small>km/h</small></div>
  <div class="pad">
    <button class="pb left" data-k="left" aria-label="Girar a la izquierda">\uE66A</button>
    <button class="pb right" data-k="right" aria-label="Girar a la derecha">\uE675</button>
    <button class="pb horn" data-k="horn" aria-label="Bocina">\uE613</button>
    <button class="pb brake" data-k="brake" aria-label="Frenar">FRENO</button>
    <button class="pb gas" data-k="gas" aria-label="Acelerar">GAS</button>
  </div>
  <div class="banner"></div>
</section>

<div class="modal"><div class="card"></div></div>
<div class="fx"></div>
<div class="flash"></div>
`;

/**
 * Mounts Pumo Delivery 3D into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, listeners, sound and WebGL and empties root.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels. */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  let dead = false;

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const TAU = Math.PI * 2;
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

  // ---- Randomness: gameplay through rng(); city layout through cityR(); visual effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  let rng = makeRng(SEED);
  const cityR = makeRng(SEED * 31 + 5);
  const fx = makeRng(SEED * 7919 + 13);
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));

  // ---- Save ----
  const KEY = 'pumo.pumo_delivery.save';
  let SAVE = { v: 1, bike: 'scooter', muted: false, mode: 'normal', best: { peques: 0, normal: 0 }, coins: 0, shifts: 0, total: 0, color: 'rojo', horn: 'clasica', motor: 0, thermal: 0, colors: ['rojo'], horns: ['clasica'] };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) SAVE = { ...SAVE, ...s, best: { ...SAVE.best, ...(s.best || {}) } }; } catch (e) { /* no save */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }
  const mode = () => (SAVE.mode === 'peques' ? 'peques' : 'normal');
  const peques = () => (G ? G.mode : mode()) === 'peques';

  // ---- Sound (synthesized; everything goes through one master gain so mute is instant) ----
  let AC = null, master = null, loops = null, noiseBuf = null;
  function ac() {
    if (!AC) {
      try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      master = AC.createGain(); master.gain.value = SAVE.muted ? 0 : tune.volume; master.connect(AC.destination);
    }
    if (AC.state === 'suspended' && !document.hidden) AC.resume();
    return AC;
  }
  function applyVol() { if (AC && master) master.gain.setTargetAtTime(SAVE.muted ? 0 : tune.volume, AC.currentTime, 0.03); }
  function noiseBuffer() {
    if (!noiseBuf) { const a = AC, n = a.sampleRate * 2; noiseBuf = a.createBuffer(1, n, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = fx() * 2 - 1; }
    return noiseBuf;
  }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + d + 0.03);
  }
  function noise(d, v, freq, q = 1, type = 'bandpass', delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuffer(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    s.connect(f).connect(g).connect(master); s.start(t0, fx() * 1.5); s.stop(t0 + d + 0.02);
  }
  // CC0 field recording, split into idle and higher RPM. Keep the synth as a fallback.
  const motorLoad = new AbortController();
  async function loadMotor(a, state) {
    try {
      const buffers = await Promise.all(['idle', 'rev'].map(async name => {
        const response = await fetch('/games/pumo_delivery/' + name + '.wav', { signal: motorLoad.signal });
        if (!response.ok) throw new Error(name);
        return a.decodeAudioData(await response.arrayBuffer());
      }));
      if (dead || loops !== state) return;
      state.samples = buffers.map(buffer => {
        const source = a.createBufferSource(), gain = a.createGain();
        source.buffer = buffer; source.loop = true; gain.gain.value = 0;
        source.connect(gain).connect(master); source.start();
        return { source, gain };
      });
    } catch (error) {
      if (!dead) console.warn('PUMO: motor sintetizado de respaldo', error);
    }
  }
  /** Continuous sounds: engine hum (pitched by speed), tyre skid and rain. */
  function makeLoops() {
    if (loops || !AC) return; const a = AC;
    const eg = a.createGain(); eg.gain.value = 0;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 4;
    const o1 = a.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 50;
    const o2 = a.createOscillator(); o2.type = 'square'; o2.frequency.value = 25;
    const g2 = a.createGain(); g2.gain.value = 0.5;
    const wob = a.createOscillator(); wob.frequency.value = 18; const wg = a.createGain(); wg.gain.value = 3; wob.connect(wg); wg.connect(o1.frequency);
    o1.connect(lp); o2.connect(g2).connect(lp); lp.connect(eg).connect(master);
    const mkNoise = (type, freq, q) => { const s = a.createBufferSource(); s.buffer = noiseBuffer(); s.loop = true; const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = a.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); return { s, g, f }; };
    const skid = mkNoise('bandpass', 1400, 2.5), rain = mkNoise('lowpass', 2600, 0.4);
    [o1, o2, wob].forEach(o => o.start());
    loops = { surf: mkNoise("lowpass", 1150, 0.6), wind: mkNoise("bandpass", 390, 0.8), eg, lp, o1, o2, wob, skid, rain };
    loadMotor(a, loops);
  }
  function loopsUpdate(on, speedF, thr, drift, rainA) {
    if (!loops || !AC) return; const t = AC.currentTime;
    const f = 42 + speedF * 120 + thr * 14;
    loops.o1.frequency.setTargetAtTime(f, t, 0.06); loops.o2.frequency.setTargetAtTime(f / 2, t, 0.06);
    loops.wob.frequency.setTargetAtTime(14 + speedF * 30, t, 0.1);
    loops.lp.frequency.setTargetAtTime(500 + speedF * 1500 + thr * 400, t, 0.08);
    if (loops.samples) {
      const [idle, rev] = loops.samples;
      const load = clamp(speedF * 0.83 + thr * 0.38);
      idle.source.playbackRate.setTargetAtTime(bike.pitch * (1 + 0.52 * load), t, 0.12);
      rev.source.playbackRate.setTargetAtTime(bike.pitch * (0.66 + speedF * 0.52 + thr * 0.11), t, 0.14);
      idle.gain.gain.setTargetAtTime(on ? 0.36 * Math.cos(load * Math.PI / 2) : 0, t, 0.08);
      rev.gain.gain.setTargetAtTime(on ? 0.54 * Math.sin(load * Math.PI / 2) : 0, t, 0.09);
    }
    loops.eg.gain.setTargetAtTime(on && !loops.samples ? 0.05 + thr * 0.05 + speedF * 0.04 : 0, t, 0.08);
    loops.skid.g.gain.setTargetAtTime(on ? drift * 0.12 : 0, t, 0.05);
    const coast = clamp((PL.z - 71) / 38);
    loops.surf.g.gain.setTargetAtTime(on ? coast * (0.18 + 0.09 * Math.sin(simT * 1.2)) : 0, t, 0.24);
    loops.wind.g.gain.setTargetAtTime(on ? speedF * speedF * 0.23 : 0, t, 0.12);
    loops.rain.g.gain.setTargetAtTime(rainA * 0.14, t, 0.4);
  }
  const sfx = {
    click: () => tone(660, 0.06, 'square', 0.08),
    ding: () => { tone(1320, 0.5, 'sine', 0.25); tone(1760, 0.55, 'sine', 0.16, 0, 0.09); },
    pickup: () => { [660, 880, 1320].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, 0, i * 0.07)); tone(1760, 0.5, 'sine', 0.14, 0, 0.22); },
    cheer: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.2, 0, i * 0.08)); noise(1.0, 0.16, 1500, 0.5, 'bandpass', 0.1); },
    coin: (d = 0) => { tone(988, 0.06, 'square', 0.07, 0, d); tone(1319, 0.14, 'square', 0.07, 0, d + 0.05); },
    star: i => tone(880 * Math.pow(1.26, i), 0.25, 'triangle', 0.22, 0, i * 0.16),
    thump: v => { noise(0.25, 0.25 + v * 0.3, 260, 1, 'lowpass'); tone(110, 0.22, 'sine', 0.3, 50); },
    land: () => { noise(0.2, 0.3, 300, 1, 'lowpass'); tone(90, 0.18, 'sine', 0.25, 50); },
    jump: () => noise(0.4, 0.2, 900, 0.7),
    turbo: () => { noise(0.5, 0.25, 1800, 0.8, 'highpass'); tone(300, 0.4, 'sawtooth', 0.08, 900); },
    beep: () => tone(880, 0.12, 'square', 0.1),
    go: () => tone(1320, 0.4, 'square', 0.12),
    tick: () => tone(1200, 0.05, 'square', 0.07),
    uy: () => tone(520 + fx() * 200, 0.12, 'triangle', 0.12, 900),
    carhorn: () => { tone(330, 0.18, 'square', 0.04); tone(415, 0.18, 'square', 0.04); },
    no: () => tone(200, 0.16, 'square', 0.1, 150),
    cold: () => { tone(330, 0.2, 'triangle', 0.16, 0); tone(262, 0.3, 'triangle', 0.16, 0, 0.18); },
  };
  /** The horn bought in the garage. */
  function horn(id = SAVE.horn) {
    if (id === 'pato') { tone(560, 0.11, 'sawtooth', 0.12, 380); tone(560, 0.13, 'sawtooth', 0.12, 360, 0.15); }
    else if (id === 'trompeta') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'square', 0.09, 0, i * 0.08));
    else if (id === 'pumo') [659, 659, 784, 659, 523, 587].forEach((f, i) => tone(f, 0.13, 'triangle', 0.18, 0, i * 0.11));
    else { tone(392, 0.32, 'square', 0.09); tone(494, 0.32, 'square', 0.09); }
  }
  function setMuted(m) {
    SAVE.muted = m; persist(); applyVol();
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), lines: $('.lines'), game: $('.game'), time: $('.time'), skyi: $('.skyi'), hclock: $('.hclock'), cn: $('.cn'),
    orders: $('.orders'), mini: $('.mini'), mapw: $('.mapw'), spd: $('.spd b'), pad: $('.pad'), banner: $('.banner'),
    modal: $('.modal'), card: $('.card'), fxl: $('.fx'), flash: $('.flash'), best: $('.best'),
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
  scene.fog = new THREE.Fog('#cfe4f5', 70, 175);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 480);

  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose(); pmrem.dispose();
  track(envRT);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.3;

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  const loader = new THREE.TextureLoader();
  const imgCache = {};
  /** Brand image as a texture (cached). */
  function imgTex(url) {
    if (imgCache[url]) return imgCache[url];
    const t = track(loader.load(url)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (imgCache[url] = t);
  }
  const std = (color, roughness = 0.6, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const geo = g => track(g);
  /** Mesh with shadows. */
  function mesh(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }
  /** InstancedMesh with count n. */
  function inst(g, m, n, cast = true, recv = true) { const o = new THREE.InstancedMesh(g, m, Math.max(1, n)); o.count = n; o.castShadow = cast; o.receiveShadow = recv; return o; }
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpM = new THREE.Matrix4(), tmpM2 = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0);
  /** Writes instance i of im as a box at (x,y,z) with size (sx,sy,sz) and yaw. */
  function setInst(im, i, x, y, z, sx, sy, sz, yaw = 0) {
    tmpQ.setFromAxisAngle(UP, yaw); tmpM.compose(tmpV.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz)); im.setMatrixAt(i, tmpM);
  }

  /** Material whose map/emissiveMap UVs come from world position: windows keep their size on any box. */
  function worldUvMat(map, emap, tile, extra = {}) {
    const m = std('#ffffff', 0.8, { map, emissiveMap: emap, emissive: '#ffd08a', emissiveIntensity: 0, ...extra });
    const tx = tile[0].toFixed(3), ty = tile[1].toFixed(3);
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      {
        #ifdef USE_INSTANCING
          mat4 bm = modelMatrix * instanceMatrix;
        #else
          mat4 bm = modelMatrix;
        #endif
        vec3 bwp = (bm * vec4(position, 1.0)).xyz;
        vec3 bwn = normalize(mat3(bm) * normal);
        vec2 buv = abs(bwn.x) > 0.5 ? vec2(bwp.z, bwp.y) : vec2(bwp.x, bwp.y);
        buv /= vec2(${tx}, ${ty});
        if (abs(bwn.y) > 0.5) buv = vec2(0.015, 0.015);
        vMapUv = buv;
        vEmissiveMapUv = buv;
      }`);
    };
    m.customProgramCacheKey = () => 'pd-wuv-' + tx + '-' + ty;
    return m;
  }

  // ---- Lights ----
  const hemi = new THREE.HemisphereLight('#dff0ff', '#6a8a5a', 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff2dc', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 5; sun.shadow.camera.far = 200;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  // ---- Sky dome + stars ----
  const skyMat = track(new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color('#4aa3ff') }, horizon: { value: new THREE.Color('#cfe9ff') }, sunColor: { value: new THREE.Color('#fff2dc') }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunK: { value: 1 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunColor; uniform vec3 sunDir; uniform float sunK; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0); vec3 c = mix(horizon, top, pow(h, 0.55));
        // Layered limestone ridges on the inland horizon, open sky to the south.
        float inland = smoothstep(-0.2, 0.75, -d.z - 0.42*d.x);
        for (int i=0; i<2; ++i) {
          float a = d.x*5.2 + d.z*3.4 + float(i)*3.1;
          float ridge = (0.117 + 0.031*sin(a*3.0) + 0.015*sin(a*8.0) + 0.005*sin(a*33.0) - 0.038*float(i))*inland;
          float mask = (1.0-smoothstep(ridge-0.002,ridge+0.002,d.y))*inland;
          c = mix(c,horizon*vec3(0.44,0.57,0.64),mask*(0.62+0.14*float(i)));
        }
        float s = max(dot(d, normalize(sunDir)), 0.0); c += sunColor * (pow(s, 600.0) * 3.0 + pow(s, 10.0) * 0.35) * sunK;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  }));
  const sky = new THREE.Mesh(geo(new THREE.SphereGeometry(440, 32, 16)), skyMat); sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
  const starGeo = geo(new THREE.BufferGeometry()); { const n = 360, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = fx() * TAU, e = 0.12 + fx() * 1.3; p[i * 3] = Math.cos(a) * Math.cos(e) * 420; p[i * 3 + 1] = Math.sin(e) * 420; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 420; } starGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); }
  const starMat = track(new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  const stars = new THREE.Points(starGeo, starMat); stars.frustumCulled = false; stars.renderOrder = -1; scene.add(stars);

  // =====================================================================================
  // City layout (one data structure drives collision, traffic, routing, minimap and the path line)
  // =====================================================================================
  const NB = 6, P = 36, R = 10, HALF = NB * P / 2, LANE = 2.5, EDGE = P / 2 - R / 2, BUILD = EDGE - 2.5, BOUND = HALF + R / 2;
  const roadC = k => -HALF + k * P;           // road centre line k = 0..NB
  const cellC = c => -HALF + (c + 0.5) * P;   // block centre c = 0..NB-1
  // Arcade districts, consistent between rider position and delivery addresses.
  function district(x, z) {
    if (x < -88 && z > 58) return 'Es Jonquet';
    if (x < -88 && z > 18) return 'Bellver';
    if (z > 87) return x < -38 ? 'Port de Palma' : x > 38 ? 'Portixol' : 'La Seu';
    if (x < -40) return z > 0 ? 'Santa Catalina' : 'Son Espanyolet';
    if (x > 40) return z > 0 ? 'Foners' : 'Pere Garau';
    return z < -40 ? 'Bons Aires' : z > 35 ? 'La Llotja' : 'Centre';
  }
  const districtLabel = $('.district');
  const PIZ = { cx: 2, cz: 2 };
  const PARKS = [[3, 3], [0, 4], [4, 1]];
  const cells = [];
  for (let cz = 0; cz < NB; cz++) for (let cx = 0; cx < NB; cx++) {
    const isPark = PARKS.some(p => p[0] === cx && p[1] === cz);
    const town = Math.abs(cx - 2.5) + Math.abs(cz - 2.5) <= 2;
    cells.push({ cx, cz, x: cellC(cx), z: cellC(cz), type: cx === PIZ.cx && cz === PIZ.cz ? 'pizzeria' : isPark ? 'park' : town ? 'town' : 'house', alley: null, cols: [], diag: (cx + cz) % 2 === 0 ? 1 : -1 });
  }
  const cellAt = (cx, cz) => (cx >= 0 && cz >= 0 && cx < NB && cz < NB ? cells[cz * NB + cx] : null);
  // Alleys: a few blocks have a drivable passage through the middle (shortcuts)
  { const cand = cells.filter(c => c.type === 'town' || c.type === 'house'); for (let i = 0; i < 6 && cand.length; i++) { const c = cand.splice(Math.floor(cityR() * cand.length), 1)[0]; c.alley = cityR() < 0.5 ? 'x' : 'z'; } }

  /** Adds an axis-aligned collider (with height) to every block bucket it touches. */
  function addCol(x0, z0, x1, z1, h = 99) {
    const box = { x0, z0, x1, z1, h };
    const c0 = Math.floor((x0 + HALF) / P), c1 = Math.floor((x1 + HALF) / P), r0 = Math.floor((z0 + HALF) / P), r1 = Math.floor((z1 + HALF) / P);
    for (let cz = r0; cz <= r1; cz++) for (let cx = c0; cx <= c1; cx++) { const c = cellAt(cx, cz); if (c) c.cols.push(box); }
  }

  const TOWN_COL = ['#ffe6b8', '#efc189', '#fff2da', '#eca979', '#f3d9af', '#f6e5cb'];
  const HOUSE_COL = ['#fff5de', '#fbe6bf', '#ffd4ae', '#f5e1bd', '#e7c499'];
  const ROOF_COL = ['#ce673f', '#b04b32', '#c66643', '#df8251', '#984934'];
  const towers = [], houses = [], shops = [], spots = [], trees = [], lamps = [], bumps = [], paths = [], plazas = [];
  /** Segment (pair of node keys) of the road beside a block side. n = outward normal of that side. */
  function sideSeg(c, n) {
    if (n[1] !== 0) { const l = c.cz + (n[1] > 0 ? 1 : 0); return [[c.cx, l], [c.cx + 1, l]]; }
    const k = c.cx + (n[0] > 0 ? 1 : 0); return [[k, c.cz], [k, c.cz + 1]];
  }
  for (const c of cells) {
    if (c.type === 'park') {
      // grass, a diagonal path corner to corner with a jump bump in the middle, trees around
      const d = c.diag, ang = Math.atan2(d * 1, 1); // direction (1, d) in x,z
      const len = Math.hypot(EDGE * 2, EDGE * 2) + 2;
      paths.push({ x: c.x, z: c.z, yaw: Math.atan2(1, d), len });
      bumps.push({ x: c.x, z: c.z, yaw: Math.atan2(1, d), len: 7.5, w: 3.6, h: 1.5 });
      for (let i = 0; i < 26; i++) {
        const tx = c.x + (cityR() * 2 - 1) * (BUILD - 1), tz = c.z + (cityR() * 2 - 1) * (BUILD - 1);
        const lx = tx - c.x, lz = tz - c.z; const off = Math.abs(lx * d - lz) / Math.SQRT2;
        if (off < 4.2) continue; if (Math.hypot(lx, lz) < 6) continue;
        trees.push({ x: tx, z: tz, s: 0.8 + cityR() * 0.6, c: cityR() }); addCol(tx - 0.45, tz - 0.45, tx + 0.45, tz + 0.45, 3);
      }
      continue;
    }
    if (c.type === 'town' || c.type === 'pizzeria') plazas.push(c);
    for (let iz = 0; iz < 3; iz++) for (let ix = 0; ix < 3; ix++) {
      if (ix === 1 && iz === 1) continue; // courtyard
      if (c.type === 'pizzeria' && iz === 2) continue;
      if (c.alley === 'x' && iz === 1) continue;
      if (c.alley === 'z' && ix === 1) continue;
      const lx = -7 + ix * 7, lz = -7 + iz * 7;
      // which road does the lot face?
      const opts2 = []; if (iz === 0) opts2.push([0, -1]); if (iz === 2) opts2.push([0, 1]); if (ix === 0) opts2.push([-1, 0]); if (ix === 2) opts2.push([1, 0]);
      const n = opts2[Math.floor(cityR() * opts2.length)];
      const x = c.x + lx, z = c.z + lz;
      if (c.type === 'house') {
        const w = 4.6 + cityR() * 1.2, dd = 4.6 + cityR() * 1.2, h = 3.2 + cityR() * 1.4;
        houses.push({ x, z, w, d: dd, h, col: HOUSE_COL[Math.floor(cityR() * HOUSE_COL.length)], roof: ROOF_COL[Math.floor(cityR() * ROOF_COL.length)], n });
        addCol(x - w / 2, z - dd / 2, x + w / 2, z + dd / 2, h + 1.5);
        if (cityR() < 0.5) { const tx = x - n[0] * 2.6 + (cityR() - 0.5) * 2, tz = z - n[1] * 2.6 + (cityR() - 0.5) * 2; trees.push({ x: tx, z: tz, s: 0.6 + cityR() * 0.3, c: cityR() }); }
        spots.push(mkSpot(c, x, z, n, Math.max(w, dd) / 2));
      } else {
        const ins = 0.2 + cityR() * 0.5, w = 7 - ins * 2, dd = 7 - ins * 2;
        const center = Math.abs(c.cx - 2.5) + Math.abs(c.cz - 2.5) <= 1;
        const h = 6 + cityR() * (center ? 9 : 6);
        towers.push({ x, z, w, d: dd, h, col: TOWN_COL[Math.floor(cityR() * TOWN_COL.length)], n });
        addCol(x - w / 2, z - dd / 2, x + w / 2, z + dd / 2, h);
        if (cityR() < 0.45) shops.push({ x, z, w, d: dd, n, kind: Math.floor(cityR() * 4), col: ROOF_COL[Math.floor(cityR() * ROOF_COL.length)] });
        spots.push(mkSpot(c, x, z, n, w / 2));
      }
    }
    if (c.alley) bumps.push({ x: c.x, z: c.z, yaw: c.alley === 'x' ? Math.PI / 2 : 0, len: 6.5, w: 3.6, h: 1.2 });
    else if (c.type === 'house') { trees.push({ x: c.x + (cityR() - 0.5) * 2, z: c.z + (cityR() - 0.5) * 2, s: 1 + cityR() * 0.4, c: cityR() }); addCol(c.x - 1.5, c.z - 1.5, c.x + 1.5, c.z + 1.5, 4); }
  }
  /** Delivery spot in front of a lot: ring on the near lane, customer at the door. */
  function mkSpot(c, x, z, n, half) {
    const roadZ = c.z + n[1] * P / 2, roadX = c.x + n[0] * P / 2;
    const pos = n[1] !== 0 ? new THREE.Vector3(x, 0, roadZ - n[1] * LANE) : new THREE.Vector3(roadX - n[0] * LANE, 0, z);
    const door = new THREE.Vector3(x + n[0] * (half + 1.0), 0, z + n[1] * (half + 1.0));
    if (n[1] !== 0) door.z = c.z + n[1] * (BUILD + 1.1); else door.x = c.x + n[0] * (BUILD + 1.1);
    return { pos, door, n, seg: sideSeg(c, n), cell: c };
  }
  // The pizzería (faces +z)
  const pizC = cellAt(PIZ.cx, PIZ.cz);
  const PIZ_SPOT = { pos: new THREE.Vector3(pizC.x, 0, pizC.z + P / 2 - LANE), door: new THREE.Vector3(pizC.x, 0, pizC.z + BUILD + 1), n: [0, 1], seg: sideSeg(pizC, [0, 1]), cell: pizC };
  addCol(pizC.x - 9.5, pizC.z + 2.6, pizC.x + 9.5, pizC.z + 10.3, 8);
  // Lamps: four per block, on the sidewalk, heads over the road
  for (const c of cells) {
    for (const [nx, nz, s] of [[0, -1, 1], [0, 1, -1], [-1, 0, -1], [1, 0, 1]]) {
      const along = 3.5 * s, off = EDGE - 1.25;
      const x = c.x + (nz !== 0 ? along : nx * off), z = c.z + (nx !== 0 ? along : nz * off);
      lamps.push({ x, z, nx, nz }); addCol(x - 0.25, z - 0.25, x + 0.25, z + 0.25, 6);
    }
  }
  // Outside the hedge: a ring of trees
  for (let i = 0; i < 90; i++) {
    const side = i % 4, t = (cityR() * 2 - 1) * (BOUND + 20), o = BOUND + 6 + cityR() * 26;
    const x = side < 2 ? t : (side === 2 ? o : -o), z = side < 2 ? (side === 0 ? o : -o) : t;
    const tree = { x, z, s: 1 + cityR() * 0.8, c: cityR() };
    if (z < BOUND && !(x < -BOUND && z > 8)) trees.push(tree);
  }
  // Ground height: 0 except on bumps (smooth up-down ramps)
  function groundAt(x, z) {
    for (const b of bumps) {
      const dx = x - b.x, dz = z - b.z, s = Math.sin(b.yaw), co = Math.cos(b.yaw);
      const u = dx * s + dz * co, v = dx * co - dz * s; // u along the ramp, v across
      if (Math.abs(v) > b.w / 2 || Math.abs(u) > b.len / 2) continue;
      const t = 1 - Math.abs(u) / (b.len / 2);
      return b.h * Math.min(1, t * 1.15);
    }
    return 0;
  }

  // ---- Road graph: 7×7 intersections + park diagonals; Dijkstra toward a target ----
  const NN = NB + 1;
  const nid = (k, l) => l * NN + k;
  const nodePos = id => [roadC(id % NN), roadC(Math.floor(id / NN))];
  const adj = Array.from({ length: NN * NN }, () => []);
  for (let l = 0; l < NN; l++) for (let k = 0; k < NN; k++) {
    if (k < NB) { adj[nid(k, l)].push([nid(k + 1, l), P]); adj[nid(k + 1, l)].push([nid(k, l), P]); }
    if (l < NB) { adj[nid(k, l)].push([nid(k, l + 1), P]); adj[nid(k, l + 1)].push([nid(k, l), P]); }
  }
  for (const [cx, cz] of PARKS) {
    const c = cellAt(cx, cz), a = c.diag > 0 ? nid(cx, cz) : nid(cx + 1, cz), b = c.diag > 0 ? nid(cx + 1, cz + 1) : nid(cx, cz + 1);
    const cost = P * Math.SQRT2 * 0.92; adj[a].push([b, cost]); adj[b].push([a, cost]);
  }
  /** Distances to a spot over the road graph; returns { dist, next }. */
  function dijkstra(spot) {
    const n = NN * NN, dist = new Float32Array(n).fill(1e9), next = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    for (const [k, l] of spot.seg) { const id = nid(k, l), [x, z] = nodePos(id); dist[id] = Math.hypot(x - spot.pos.x, z - spot.pos.z); next[id] = -2; }
    for (;;) {
      let u = -1, best = 1e9; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break; done[u] = 1;
      for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; next[v] = u; }
    }
    return { dist, next };
  }
  /** Nodes the scooter can drive to directly from (x, z). */
  function startNodes(x, z) {
    const fx2 = (x + HALF) / P, fz2 = (z + HALF) / P;
    const kx = Math.round(fx2), kz = Math.round(fz2);
    const onV = Math.abs(x - roadC(kx)) < R / 2 + 1.5, onH = Math.abs(z - roadC(kz)) < R / 2 + 1.5;
    const cl = v => Math.max(0, Math.min(NB, v));
    if (onV && onH) return [nid(cl(kx), cl(kz))];
    if (onV) { const l = Math.floor(fz2); return [nid(cl(kx), cl(l)), nid(cl(kx), cl(l + 1))]; }
    if (onH) { const k = Math.floor(fx2); return [nid(cl(k), cl(kz)), nid(cl(k + 1), cl(kz))]; }
    const cx = Math.floor(fx2), cz = Math.floor(fz2);
    return [nid(cl(cx), cl(cz)), nid(cl(cx + 1), cl(cz)), nid(cl(cx), cl(cz + 1)), nid(cl(cx + 1), cl(cz + 1))];
  }
  /** Route from (x,z) to a spot: list of [x,z] points ending at the spot, plus its length. */
  function route(x, z, spot, dj) {
    const st = startNodes(x, z);
    const segIds = spot.seg.map(([k, l]) => nid(k, l));
    const direct = Math.hypot(spot.pos.x - x, spot.pos.z - z);
    if (direct < 20 || (st.length === 2 && segIds.includes(st[0]) && segIds.includes(st[1]))) return { pts: [[x, z], [spot.pos.x, spot.pos.z]], len: direct };
    let best = -1, bc = 1e9;
    for (const id of st) { const [nx, nz] = nodePos(id); const c = Math.hypot(nx - x, nz - z) + dj.dist[id]; if (c < bc) { bc = c; best = id; } }
    const pts = [[x, z]]; let id = best, guard = 0;
    while (id >= 0 && guard++ < 60) { pts.push(nodePos(id)); id = dj.next[id]; }
    pts.push([spot.pos.x, spot.pos.z]);
    return { pts, len: bc };
  }
  const djCache = new Map();
  const djFor = spot => { if (!djCache.has(spot)) djCache.set(spot, dijkstra(spot)); return djCache.get(spot); };

  // =====================================================================================
  // City meshes
  // =====================================================================================
  // Ground tile: one block cell from road centre to road centre (roads, crossings, sidewalks, lawn)
  const TILE_PX = 1024, PXU = TILE_PX / P;
  const groundTex = canvasTex(TILE_PX, TILE_PX, (g, w) => {
    const u = PXU, vr = makeRng(41);
    g.fillStyle = '#7fc464'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${40 + vr() * 60},${120 + vr() * 70},${40 + vr() * 40},${0.12 + vr() * 0.2})`; g.fillRect(vr() * w, vr() * w, 2 + vr() * 5, 2 + vr() * 5); }
    // sidewalk ring
    const s0 = (R / 2) * u, s1 = (R / 2 + 2.5) * u;
    g.fillStyle = '#d9d2c6'; g.fillRect(s0, s0, w - 2 * s0, w - 2 * s0);
    g.fillStyle = '#7fc464'; g.fillRect(s1, s1, w - 2 * s1, w - 2 * s1);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${40 + vr() * 60},${120 + vr() * 70},${40 + vr() * 40},${0.12 + vr() * 0.2})`; g.fillRect(s1 + vr() * (w - 2 * s1), s1 + vr() * (w - 2 * s1), 2 + vr() * 5, 2 + vr() * 5); }
    g.strokeStyle = 'rgba(120,110,100,.35)'; g.lineWidth = 2;
    for (let k = s0; k < w - s0; k += 1.6 * u) { g.beginPath(); g.moveTo(k, s0); g.lineTo(k, s1); g.moveTo(k, w - s1); g.lineTo(k, w - s0); g.moveTo(s0, k); g.lineTo(s1, k); g.moveTo(w - s1, k); g.lineTo(w - s0, k); g.stroke(); }
    g.fillStyle = '#bcb4a8'; g.fillRect(s0, s0, w - 2 * s0, 0.25 * u); g.fillRect(s0, w - s0 - 0.25 * u, w - 2 * s0, 0.25 * u); g.fillRect(s0, s0, 0.25 * u, w - 2 * s0); g.fillRect(w - s0 - 0.25 * u, s0, 0.25 * u, w - 2 * s0);
    // asphalt (edges = half roads)
    const asphalt = (x, y, ww, hh) => { g.fillStyle = '#555860'; g.fillRect(x, y, ww, hh); for (let i = 0; i < ww * hh / 160; i++) { g.fillStyle = `rgba(255,255,255,${vr() * 0.05})`; g.fillRect(x + vr() * ww, y + vr() * hh, 2, 2); } };
    asphalt(0, 0, w, s0); asphalt(0, w - s0, w, s0); asphalt(0, 0, s0, w); asphalt(w - s0, 0, s0, w);
    // Darker road seams and the narrow stone gutter beside each kerb.
    g.save();
    for (let side = 0; side < 4; side++) {
      g.fillStyle = '#282b374d'; g.fillRect(s0, s0 - 0.28*u, w - 2*s0, 0.28*u);
      for (const x of [s0 + 3*u, w - s0 - 4*u]) {
        g.fillStyle = '#333740'; g.fillRect(x,s0-0.37*u,u,0.37*u);
        g.fillStyle = '#808080';
        for (let i=1;i<10;i++) g.fillRect(x+i*u/10,s0-0.34*u,1.4,0.3*u);
      }
      g.translate(w,0); g.rotate(Math.PI/2);
    }
    g.restore();
    // centre dashes (on the tile edges, half each side)
    g.fillStyle = '#ffcf2e';
    for (let k = s0 + 2.6 * u; k < w - s0 - 2 * u; k += 3 * u) { g.fillRect(k, 0, 1.6 * u, 0.13 * u); g.fillRect(k, w - 0.13 * u, 1.6 * u, 0.13 * u); g.fillRect(0, k, 0.13 * u, 1.6 * u); g.fillRect(w - 0.13 * u, k, 0.13 * u, 1.6 * u); }
    // crosswalks + stop lines next to each corner
    g.fillStyle = 'rgba(255,255,255,.9)';
    for (const [cx0, cy0] of [[0, 0], [w, 0], [0, w], [w, w]]) {
      const sx = cx0 ? -1 : 1, sy = cy0 ? -1 : 1;
      for (let i = 0; i < 4; i++) {
        const a = (0.4 + i * 1.15) * u; // across the half road
        g.fillRect(cx0 + sx * (s0 + 0.3 * u) - (sx < 0 ? 1.8 * u : 0), cy0 + sy * a - (sy < 0 ? 0.6 * u : 0), 1.8 * u, 0.6 * u);
        g.fillRect(cx0 + sx * a - (sx < 0 ? 0.6 * u : 0), cy0 + sy * (s0 + 0.3 * u) - (sy < 0 ? 1.8 * u : 0), 0.6 * u, 1.8 * u);
      }
    }
  });
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
  const GW = BOUND * 2;
  groundTex.repeat.set(GW / P, GW / P); groundTex.offset.set(-(BOUND - HALF) / P, -(BOUND - HALF) / P);
  const groundMat = std('#ffffff', 0.9, { map: groundTex });
  const ground = mesh(geo(new THREE.PlaneGeometry(GW, GW)), groundMat, false, true);
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const outer = mesh(geo(new THREE.PlaneGeometry(900, 900)), std('#79b65e', 1), false, true);
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.04; scene.add(outer);
  // Hedge around the city
  const hedgeMat = std('#3f8f3a', 0.9);
  for (const [x, z, w, d] of [[0, -BOUND - 0.7, GW + 3, 1.4], [-BOUND - 0.7, 0, 1.4, GW], [BOUND + 0.7, 0, 1.4, GW]]) {
    const h = mesh(geo(new RoundedBoxGeometry(w, 1.6, d, 2, 0.5)), hedgeMat); h.position.set(x, 0.8, z); scene.add(h);
  }
  // Paved plazas inside town blocks
  const paveTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#e6dccb'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(150,130,110,.4)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, w); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }, [6, 6]);
  const plazaM = inst(geo(new THREE.PlaneGeometry(BUILD * 2, BUILD * 2).rotateX(-Math.PI / 2)), std('#ffffff', 0.85, { map: paveTex }), plazas.length, false, true);
  plazas.forEach((c, i) => setInst(plazaM, i, c.x, 0.012, c.z, 1, 1, 1)); scene.add(plazaM);
  // Park paths
  const pathTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#e9cf9b'; g.fillRect(0, 0, w, h); const vr = makeRng(9); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(150,110,60,${vr() * 0.25})`; g.fillRect(vr() * w, vr() * h, 3, 3); } g.fillStyle = '#d4b47c'; g.fillRect(0, 0, 4, h); g.fillRect(w - 4, 0, 4, h); }, [1, 8]);
  const pathM = inst(geo(new THREE.PlaneGeometry(4, 1).rotateX(-Math.PI / 2)), std('#ffffff', 0.95, { map: pathTex }), paths.length, false, true);
  paths.forEach((p, i) => setInst(pathM, i, p.x, 0.02, p.z, 1, 1, p.len, p.yaw)); scene.add(pathM);
  // Bumps (jump ramps): a stretched prism, striped like the PUMO box
  const rampTex = canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff8ec' : '#e3173e'; g.fillRect(i * 32, 0, 32, h); } }, [1, 1]);
  const bumpShape = new THREE.Shape(); bumpShape.moveTo(-0.5, 0); bumpShape.lineTo(-0.065, 1); bumpShape.lineTo(0.065, 1); bumpShape.lineTo(0.5, 0); bumpShape.lineTo(-0.5, 0);
  const bumpG = geo(new THREE.ExtrudeGeometry(bumpShape, { depth: 1, bevelEnabled: false }));
  bumpG.translate(0, 0, -0.5); bumpG.rotateY(Math.PI / 2); // length along z, width along x
  const bumpM = inst(bumpG, std('#ffffff', 0.7, { map: rampTex }), bumps.length, true, true);
  bumps.forEach((b, i) => { tmpQ.setFromAxisAngle(UP, b.yaw); tmpM.compose(tmpV.set(b.x, 0, b.z), tmpQ, tmpS.set(b.w, b.h * 1.0, b.len)); bumpM.setMatrixAt(i, tmpM); });
  scene.add(bumpM);

  // Towers (world-UV windows that light up at night)
  function windowsTex(cols, rows, cw, ch, wall, glass, frame, lit, emissive, seed) {
    const vr = makeRng(seed);
    return canvasTex(cols * cw, rows * ch, (g, w, h) => {
      g.fillStyle = emissive ? '#000000' : wall; g.fillRect(0, 0, w, h);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = c * cw + cw * 0.2, y = r * ch + ch * 0.22, ww = cw * 0.6, hh = ch * 0.56, on = vr() < lit;
        if (emissive) { if (on) { g.fillStyle = vr() < 0.3 ? '#ffe2a8' : '#ffc560'; g.fillRect(x + 2, y + 2, ww - 4, hh - 4); } continue; }
        g.fillStyle = frame; g.fillRect(x - 2, y - 2, ww + 4, hh + 4);
        g.fillStyle = '#206451';
        for (const sx of [x - cw * 0.17, x + ww + 2]) g.fillRect(sx, y, cw * 0.14, hh);
        const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, glass[0]); gr.addColorStop(1, glass[1]); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 3, y + 3, ww * 0.25, hh - 6);
      }
      if (!emissive) { g.fillStyle = 'rgba(0,0,0,.07)'; for (let r = 0; r < rows; r++) g.fillRect(0, r * ch + ch - 4, w, 4); }
    });
  }
  const towerTex = windowsTex(4, 4, 64, 68, '#ffffff', ['#6d86b8', '#3b4a74'], '#f4efe6', 0.45, false, 3);
  const towerEm = windowsTex(4, 4, 64, 68, '#ffffff', 0, 0, 0.45, true, 3);
  [towerTex, towerEm].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const towerMat = worldUvMat(towerTex, towerEm, [12, 12.8], { roughness: 0.75 });
  const boxG = geo(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const towerM = inst(boxG, towerMat, towers.length);
  towers.forEach((b, i) => { setInst(towerM, i, b.x, 0, b.z, b.w, b.h, b.d); towerM.setColorAt(i, tmpC.set(b.col)); });
  scene.add(towerM);
  // roof rims on towers
  const rimM = inst(boxG, std('#fff8ec', 0.7), towers.length);
  towers.forEach((b, i) => { setInst(rimM, i, b.x, b.h, b.z, b.w + 0.3, 0.45, b.d + 0.3); rimM.setColorAt(i, tmpC.set(b.col).multiplyScalar(0.82)); });
  scene.add(rimM);
  // Cantilevered stone balconies with iron balusters and terracotta planters.
  const balconies = [];
  towers.forEach((b, i) => {
    const [nx,nz] = b.n;
    const inset = (nx ? b.w : b.d)/2 + 0.41;
    for (let y = shops.some(a => a.x === b.x && a.z === b.z) ? 6.99 : 3.79; y + 1.8 < b.h; y += 3.2) {
      balconies.push({ x:b.x+nx*inset, z:b.z+nz*inset, nx,nz,y, yaw:Math.atan2(nx,nz), width:b.w-0.75 });
    }
  });
  function balconyPart(material, parts) {
    const im = inst(boxG, material, balconies.length*parts.length, false, true);
    balconies.forEach((b,i) => parts.forEach(([u,y,d,w,h,depth],j) => {
      setInst(im,i*parts.length+j,b.x+b.nz*u*b.width+b.nx*d,b.y+y,b.z-b.nx*u*b.width+b.nz*d,w*b.width,h,depth,b.yaw);
    }));
    scene.add(im);
  }
  balconyPart(std('#edd7ae'),[[0,0,0,1,0.18,1.04]]);
  balconyPart(std('#253536',0.42,{metalness:0.45}),[
    [0,1.07,0.44,1,0.075,0.085],[0,0.27,0.44,1,0.05,0.06],
    ...[-0.49,0.49].map(u=>[u,1.07,0,0.014,0.075,0.93]),
    ...Array.from({length:15},(_,j)=>[(j-7)*0.07,0.18,0.44,0.009,0.9,0.05])
  ]);
  balconyPart(std('#aa5338'),[[-0.29,0.76,0.54,0.25,0.32,0.3]]);
  balconyPart(std('#387341'),[[-0.29,1.07,0.55,0.27,0.19,0.35]]);
  balconyPart(std('#da2356'),[[-0.37,1.22,0.54,0.054,0.14,0.21],[-0.25,1.22,0.55,0.068,0.2,0.2]]);
  // Houses + pyramid roofs + doors
  const houseTex = windowsTex(2, 1, 64, 64, '#ffffff', ['#8fb4e0', '#4a6a9c'], '#ffffff', 0.6, false, 8);
  const houseEm = windowsTex(2, 1, 64, 64, '#ffffff', 0, 0, 0.6, true, 8);
  [houseTex, houseEm].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const houseMat = worldUvMat(houseTex, houseEm, [4.4, 3.6], { roughness: 0.85 });
  const houseM = inst(boxG, houseMat, houses.length);
  houses.forEach((b, i) => { setInst(houseM, i, b.x, 0, b.z, b.w, b.h, b.d); houseM.setColorAt(i, tmpC.set(b.col)); });
  scene.add(houseM);
  const roofG = geo(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0));
  const clay = canvasTex(256,256,(g,w,h)=>{
    const rand = makeRng(87);
    for(let y=0;y<h;y+=32) for(let x=0;x<w;x+=8) {
      const tile = g.createLinearGradient(x,0,x+8,0);
      tile.addColorStop(0,'#a67e69'); tile.addColorStop(0.45,'#fff8e6'); tile.addColorStop(1,'#c89b83');
      g.fillStyle=tile; g.fillRect(x,y,8,32);
      g.fillStyle='rgba(75,38,19,'+(0.1+rand()*0.2)+')'; g.fillRect(x,y+30,8,2);
    }
  });
  const roofM = inst(roofG, std('#ffffff', 0.8, {map:clay}), houses.length);
  houses.forEach((b, i) => { setInst(roofM, i, b.x, b.h, b.z, b.w + 0.7, 2.1, b.d + 0.7); roofM.setColorAt(i, tmpC.set(b.roof)); });
  scene.add(roofM);
  const doorM = inst(geo(new THREE.BoxGeometry(1.1, 2, 0.12).translate(0, 1, 0)), std('#7a4524', 0.6), houses.length, false, false);
  houses.forEach((b, i) => { const yaw = Math.atan2(b.n[0], b.n[1]); const off = (b.n[0] ? b.w : b.d) / 2; setInst(doorM, i, b.x + b.n[0] * off, 0, b.z + b.n[1] * off, 1, 1, 1, yaw); });
  scene.add(doorM);
  // Shops: awning + sign (4 kinds: pizza, pan, helados, fruta)
  const awnTex = canvasTex(128, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff8ec' : '#ffffff'; g.fillRect(i * 16, 0, 16, h); } g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 8; i += 2) g.fillRect(i * 16, 0, 16, h); });
  const awnM = inst(geo(new THREE.BoxGeometry(1, 0.14, 1.6)), std('#ffffff', 0.7, { map: awnTex }), shops.length);
  shops.forEach((s, i) => { const yaw = Math.atan2(s.n[0], s.n[1]); const off = (s.n[0] ? s.w : s.d) / 2 + 0.7; tmpQ.setFromEuler(new THREE.Euler(0.28, yaw, 0, 'YXZ')); tmpM.compose(tmpV.set(s.x + s.n[0] * off, 3.1, s.z + s.n[1] * off), tmpQ, tmpS.set(s.w * 0.85, 1, 1)); awnM.setMatrixAt(i, tmpM); awnM.setColorAt(i, tmpC.set(s.col)); });
  scene.add(awnM);
  const SIGNS = [['PIZZA', '#e3173e', '\uE674'], ['FORN', '#ac522d', '\uE60B'], ['GELATS', '#027f91', '\uE65C'], ['FRUITA', '#2e854f', '\uE645']];
  SIGNS.forEach(([word, col, emo], kind) => {
    const list = shops.filter(s => s.kind === kind); if (!list.length) return;
    const t = canvasTex(256, 80, (g, w, h) => { g.fillStyle = col; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 18); g.fill(); g.strokeStyle = '#fff8ec'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 44px Arial Rounded MT Bold, Trebuchet MS, PumoIcons, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emo + ' ' + word, w / 2, h / 2 + 3, w - 24); });
    const m = inst(geo(new THREE.PlaneGeometry(3.4, 1.06)), std('#ffffff', 0.5, { map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.15 }), list.length, false, false);
    list.forEach((s, i) => { const yaw = Math.atan2(s.n[0], s.n[1]); const off = (s.n[0] ? s.w : s.d) / 2 + 0.06; setInst(m, i, s.x + s.n[0] * off, 4.4, s.z + s.n[1] * off, 1, 1, 1, yaw); });
    m.userData.sign = true; scene.add(m);
  });
  const signMats = [];
  scene.traverse(o => { if (o.userData.sign) signMats.push(o.material); });
  // The bay and promenade run along the southern edge, outside the drivable grid.
  const seaTex = canvasTex(512, 512, (g, w, h) => {
    const rand = makeRng(673);
    g.fillStyle = '#129cad'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 2 ? '#c2fff563' : '#00659545';
      g.fillRect(rand() * w, rand() * h, 3 + rand() * 28, 1 + rand() * 2);
    }
  });
  seaTex.wrapS = seaTex.wrapT = THREE.RepeatWrapping; seaTex.repeat.set(28, 13);
  const sea = mesh(geo(new THREE.PlaneGeometry(900, 340)), std('#ffffff', 0.35, { map: seaTex }), false);
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.015, BOUND + 176); scene.add(sea);
  const limestone = canvasTex(512,512,(g,w,h)=>{
    const rand = makeRng(584);
    g.fillStyle='#b5956f'; g.fillRect(0,0,w,h);
    for(let row=0;row<32;row++) for(let col=-1;col<16;col++){
      const x=col*32+(row%2)*16, y=row*16;
      const shade=rand()*18;
      g.fillStyle=`rgb(${242-shade},${207-shade},${157-shade})`;
      g.fillRect(x,y,31.5,15.5);
      g.fillStyle='#fff4c94d'; g.fillRect(x,y,31,1);
    }
  });
  const stone = std('#ffffff', 0.9, {map:limestone});
  const promenade = mesh(geo(new THREE.BoxGeometry(GW, 0.25, 6)), stone, false);
  promenade.position.set(0, 0, BOUND + 3); scene.add(promenade);
  // Mooring pontoons, bollards and iron rails along the Passeig Marítim.
  const quayParts = [];
  for (const x of [-88,-60,-34,32]) {
    quayParts.push([x,0.12,BOUND+14,2.4,0.33,16]);
    for(const side of [-1,1]) for(let i=0;i<4;i++) quayParts.push([x+side*1.14,0,BOUND+7+i*4.8,0.24,1.04,0.24]);
  }
  const decks=inst(boxG,std('#925939'),quayParts.length,false);
  quayParts.forEach(([x,y,z,w,h,d],i)=>setInst(decks,i,x,y,z,w,h,d));
  const rails=inst(boxG,std('#28515a',0.42,{metalness:0.6}),78,false);
  for(let i=0;i<76;i++) setInst(rails,i,-112.5+i*3,0.12,BOUND+4.8,0.095,1.1,0.095);
  for(let i=0;i<2;i++) setInst(rails,76+i,0,0.59+0.57*i,BOUND+4.8,GW,0.075,0.095);
  scene.add(decks,rails);
  const boats = [];
  const mastG=geo(new THREE.CylinderGeometry(0.035,0.085,8.5,6).translate(0,4.25,0));
  const mastMat=std('#594336');
  const sailG = geo(new THREE.BufferGeometry());
  sailG.setAttribute('position', new THREE.Float32BufferAttribute([0,1,0, 0,8,0, 3,1,0, -0.2,1,0, -2,1,0, -0.2,6,0], 3));
  sailG.computeVertexNormals();
  const hullG = geo(new THREE.SphereGeometry(1, 12, 6)), sailM = std('#fff9dc', 0.8, { side: THREE.DoubleSide });
  for (const x of [-99,-76,-48,42,63,88,108]) {
    const boat = new THREE.Group();
    const hull = mesh(hullG, sailM, false); hull.scale.set(4.2, 0.9, 1.6);
    boat.add(hull, mesh(sailG, sailM, false), mesh(mastG,mastMat,false)); boat.position.set(x, 0, BOUND + (x > 40 ? 32 : 18) + Math.abs(x) % 17);
    boat.rotation.y = Math.sin(x); scene.add(boat); boats.push(boat);
  }
  // La Seu: sandstone nave, repeating buttresses, pinnacles and a stained-glass rose.
  const cathedral = new THREE.Group(); cathedral.position.set(0, 0, BOUND + 7); scene.add(cathedral);
  const blocks = [[0, 0, 11, 23, 21, 22], [0, 0, 11, 33, 13, 20]];
  for (const side of [-1, 1]) {
    blocks.push([side * 11, 0, 1, 4, 26, 4]);
    for (let z = 2; z < 22; z += 4) blocks.push([side * 16.5, 0, z, 2, 16, 1.4], [side * 12, 12, z, 2, 11, 1.4]);
  }
  const masonry = inst(boxG, stone, blocks.length);
  blocks.forEach(([x,y,z,w,h,d],i) => setInst(masonry,i,x,y,z,w,h,d)); cathedral.add(masonry);
  const spires = inst(geo(new THREE.ConeGeometry(1.3, 5, 8)), stone, 12);
  for (let i = 0; i < 12; i++) setInst(spires, i, (i % 2 ? -1 : 1) * (i < 2 ? 11 : 16.5), i < 2 ? 28.5 : 18.5, i < 2 ? 1 : 2 + Math.floor((i - 2) / 2) * 4, 1, 1, 1);
  cathedral.add(spires);
  const rose = canvasTex(512, 512, g => {
    g.translate(256,256); g.fillStyle = '#392e50'; g.fillRect(-256,-256,512,512);
    for (let j = 0; j < 16; j++) {
      g.rotate(Math.PI / 8); g.fillStyle = j % 2 ? '#e95148' : '#429bdd';
      g.beginPath(); g.ellipse(0,125,23,88,0,0,TAU); g.fill();
    }
    g.strokeStyle = '#ffdb8d'; g.lineWidth = 19;
    for (const r of [37,225,249]) { g.beginPath(); g.arc(0,0,r,0,TAU); g.stroke(); }
  });
  const windowRose = mesh(geo(new THREE.CircleGeometry(4.7, 48)), std('#ffffff', 0.6, { map: rose, emissive: '#ffffff', emissiveMap: rose, emissiveIntensity: 0.24 }), false);
  windowRose.rotation.y = Math.PI; windowRose.position.set(0,14.7,-0.1); cathedral.add(windowRose);
  const lancet = new THREE.Shape();
  lancet.moveTo(-1,0); lancet.lineTo(-1,5);
  lancet.quadraticCurveTo(-0.94,6.3,0,7.3);
  lancet.quadraticCurveTo(0.94,6.3,1,5); lancet.lineTo(1,0); lancet.closePath();
  const panes = inst(geo(new THREE.ShapeGeometry(lancet)),std('#35445f',0.3,{emissive:'#ffb657',emissiveIntensity:0.08}),12,false);
  let paneIndex=0;
  for (const side of [-1,1]) {
    for(const x of [5.5,7.7]) setInst(panes,paneIndex++,side*x,2.2,-0.09,0.74,1.35,1,Math.PI);
    for(const x of [10.24,11.76]) for(const y of [5,15]) setInst(panes,paneIndex++,side*x,y,-1.03,0.52,1.16,1,Math.PI);
  }
  cathedral.add(panes);
  const surround=mesh(geo(new THREE.TorusGeometry(4.79,0.25,8,48)),std('#d6ad75'),false);
  surround.position.set(0,14.7,-0.19); cathedral.add(surround);
  const gableG=geo(new THREE.ConeGeometry(1,1,4).rotateY(Math.PI/4));
  const gable=mesh(gableG,stone,false); gable.scale.set(15,5.2,15);
  gable.position.set(0,23.5,11); cathedral.add(gable);
  const portal = mesh(geo(new RoundedBoxGeometry(5,12,1,4,0.5)), std('#714632'), false);
  portal.position.set(0,2,-0.2); cathedral.add(portal);

  const updatePalma = addPalma(scene, BOUND);
  // Curved palm fronds share one low-poly mesh across the entire route.
  const palms = trees.filter(t => t.c < 0.4 && Math.abs(t.x) < BOUND && Math.abs(t.z) < BOUND);
  for (let x = -108; x <= 108; x += 12) palms.push({ x, z: BOUND + 2, s: 1.25, c: x });
  for (const x of [-10.2, 10.2]) palms.push({ x: pizC.x + x, z: pizC.z + 10, s: 1.1, c: x });
  const palmTrunks = inst(geo(new THREE.CylinderGeometry(0.17,0.32,5.6,8).translate(0,2.8,0)),std('#976741'),palms.length);
  const blade = geo(new THREE.BufferGeometry());
  blade.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, -0.44,0.7,1.3, 0,0.92,1.3, 0.44,0.7,1.3, 0,-0.25,2.9],3));
  blade.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]); blade.computeVertexNormals();
  const crowns = inst(blade, std('#ffffff', 0.8, { side: THREE.DoubleSide }), palms.length * 10, false);
  palms.forEach(({x,z,s,c},i) => {
    setInst(palmTrunks,i,x,0,z,s,s,s);
    for (let k=0;k<10;k++) {
      setInst(crowns,i*10+k,x,5.5*s,z,s,k%2 ? s : s*1.9,k%2 ? s : s*0.68,c+k*TAU/10);
      crowns.setColorAt(i*10+k,tmpC.set(k%2 ? '#33804c' : '#74ac38'));
    }
  });
  scene.add(palmTrunks,crowns);
  const palmSet = new Set(palms);
  const shadeTrees = trees.filter(t => !palmSet.has(t));
  // Trees
  const trunkM = inst(geo(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 6).translate(0, 0.8, 0)), std('#8a5a34', 0.9), shadeTrees.length, false, true);
  const leafM = inst(geo(new THREE.IcosahedronGeometry(1.3, 0).translate(0, 2.6, 0)), std('#ffffff', 0.8, { flatShading: true }), shadeTrees.length);
  const leafM2 = inst(geo(new THREE.IcosahedronGeometry(0.9, 0).translate(0.3, 3.6, -0.1)), std('#ffffff', 0.8, { flatShading: true }), shadeTrees.length);
  const LEAF = ['#3f9e3a', '#56b847', '#2f8a4a', '#7cc24a', '#ff9fb8'];
  shadeTrees.forEach((t, i) => { setInst(trunkM, i, t.x, 0, t.z, t.s, t.s, t.s, t.c * 6); setInst(leafM, i, t.x, 0, t.z, t.s, t.s, t.s, t.c * 6); setInst(leafM2, i, t.x, 0, t.z, t.s, t.s, t.s, t.c * 6); const col = LEAF[Math.floor(t.c * 4.99) % (t.c > 0.93 ? 5 : 4)]; leafM.setColorAt(i, tmpC.set(col)); leafM2.setColorAt(i, tmpC.set(col).multiplyScalar(1.12)); });
  scene.add(trunkM, leafM, leafM2);
  // Two printed panels wrap around each ribbed envelope. Share the fabric and rigging.
  const fabric = canvasTex(2048,1024,(g,w,h)=>{
    for (let j=0;j<24;j++) {
      const x=j*w/24;
      g.fillStyle = j%3 === 0 ? '#ffb929' : j%3 === 1 ? '#e3133d' : '#b50e32';
      g.fillRect(x,0,w/24+1,h);
    }
    g.fillStyle='#fff9e9'; g.fillRect(0,320,w,396);
    g.fillStyle='#ffce44'; g.fillRect(0,305,w,15); g.fillRect(0,716,w,15);
    g.font='900 124px Arial, PumoIcons, sans-serif'; g.textAlign='center'; g.fillStyle='#cf1037';
    for (const cx of [512,1536]) g.fillText('PUMO',cx,628,520);
  });
  const badgeImage = new Image();
  badgeImage.onload = () => {
    if (dead) return;
    const g = fabric.image.getContext('2d');
    for (const cx of [512,1536]) g.drawImage(badgeImage,cx-97,341,194,180);
    fabric.needsUpdate = true;
  };
  badgeImage.src = HOME+'emblem.webp';
  const shell = geo(new THREE.SphereGeometry(1,96,36));
  const coords = shell.attributes.position;
  for (let j=0;j<coords.count;j++) {
    const x=coords.getX(j), y=coords.getY(j), z=coords.getZ(j);
    const r=(1+0.19*y)*(1-0.014*Math.cos(24*Math.atan2(z,x)));
    coords.setXYZ(j,x*r,1.13*y-0.26*Math.min(y,0)**2,z*r);
  }
  shell.computeVertexNormals();
  const silk = std('#ffffff',0.86,{map:fabric,emissiveMap:fabric,emissive:'#ffffff',emissiveIntensity:0.27});
  const basketG = geo(new RoundedBoxGeometry(0.36,0.24,0.32,2,0.035)), wicker=std('#9b572c');
  const cords = [];
  for(const x of [-1,1]) for(const z of [-1,1]) cords.push(x*0.15,-1.69,z*0.13,x*0.32,-1.03,z*0.29);
  const cordsG=geo(new THREE.BufferGeometry());
  cordsG.setAttribute('position',new THREE.Float32BufferAttribute(cords,3));
  const cordsM=track(new THREE.LineBasicMaterial({color:'#482f2b'}));
  const balloons = [[-100,31,-22,6.4],[4,23,-98,7.2],[104,19,36,6.5],[-40,22,121,7.4],[75,26,-76,6]].map(([x,y,z,size])=>{
    const group = new THREE.Group();
    const basket=mesh(basketG,wicker,false,false); basket.position.y=-1.79;
    group.add(mesh(shell,silk,false,false),basket,new THREE.LineSegments(cordsG,cordsM));
    group.scale.setScalar(size); scene.add(group);
    return {group,x,y,z};
  });
  // Street lamps: pole, head (emissive at night) and a light pool on the road
  const poleMat = std('#3a3657', 0.5, { metalness: 0.4 });
  const lampPoleM = inst(geo(new THREE.CylinderGeometry(0.1, 0.14, 5.4, 6).translate(0, 2.7, 0)), poleMat, lamps.length, false, true);
  const lampArmM = inst(geo(new THREE.BoxGeometry(0.12, 0.12, 1.3).translate(0, 5.3, 0.6)), poleMat, lamps.length, false, false);
  const bulbMat = track(new THREE.MeshStandardMaterial({ color: '#fff4d0', emissive: '#ffd27a', emissiveIntensity: 0.2, roughness: 0.4 }));
  const lampHeadM = inst(geo(new THREE.SphereGeometry(0.34, 8, 4).scale(1, 0.55, 1.2).translate(0, 5.18, 1.2)), bulbMat, lamps.length, false, false);
  const glowTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const poolMat = track(new THREE.MeshBasicMaterial({ map: glowTex, color: '#ffc46a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  const poolM = inst(geo(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2)), poolMat, lamps.length, false, false);
  lamps.forEach((l, i) => { const yaw = Math.atan2(l.nx, l.nz); [lampPoleM, lampArmM, lampHeadM].forEach(m => setInst(m, i, l.x, 0, l.z, 1, 1, 1, yaw)); setInst(poolM, i, l.x + l.nx * 2.2, 0.03 + (i % 5) * 0.002, l.z + l.nz * 2.2, 1, 1, 1); });
  poolM.renderOrder = 1;
  scene.add(lampPoleM, lampArmM, lampHeadM, poolM);

  // Traffic lights at the main crossings (k, l odd): one head per approach
  const TL_NODES = [];
  for (let l = 1; l < NB; l += 2) for (let k = 1; k < NB; k += 2) TL_NODES.push({ k, l, x: roadC(k), z: roadC(l), off: rng() * 20 });
  const tlSet = new Set(TL_NODES.map(n => nid(n.k, n.l)));
  const tlByNode = new Map(TL_NODES.map(n => [nid(n.k, n.l), n]));
  const heads = [];
  for (const n of TL_NODES) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const rx = -dz, rz = dx; // right of the approach direction
    const hx = n.x - dx * (R / 2 + 1.4) + rx * (R / 2 + 1.1), hz = n.z - dz * (R / 2 + 1.4) + rz * (R / 2 + 1.1);
    const pc = cellAt(Math.floor((hx + HALF) / P), Math.floor((hz + HALF) / P));
    if (pc && pc.type === 'park' && Math.abs((hx - pc.x) * pc.diag - (hz - pc.z)) / Math.SQRT2 < 3.5) continue; // keep the park path clear
    heads.push({ n, axis: dx !== 0 ? 'x' : 'z', x: hx, z: hz, yaw: Math.atan2(-dx, -dz) });
  }
  const tlPoleM = inst(geo(new THREE.CylinderGeometry(0.11, 0.13, 4.2, 6).translate(0, 2.1, 0)), poleMat, heads.length, false, true);
  const tlBoxM = inst(geo(new THREE.BoxGeometry(0.62, 1.7, 0.45).translate(0, 4.4, 0)), std('#2a2745', 0.5), heads.length, true, false);
  const tlBulbM = inst(geo(new THREE.CircleGeometry(0.2, 12)), track(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })), heads.length * 3, false, false);
  heads.forEach((h, i) => {
    setInst(tlPoleM, i, h.x, 0, h.z, 1, 1, 1, h.yaw); setInst(tlBoxM, i, h.x, 0, h.z, 1, 1, 1, h.yaw);
    for (let j = 0; j < 3; j++) { const fx2 = Math.sin(h.yaw) * 0.235, fz2 = Math.cos(h.yaw) * 0.235; setInst(tlBulbM, i * 3 + j, h.x + fx2, 4.95 - j * 0.53, h.z + fz2, 1, 1, 1, h.yaw); }
    addCol(h.x - 0.2, h.z - 0.2, h.x + 0.2, h.z + 0.2, 5);
  });
  scene.add(tlPoleM, tlBoxM, tlBulbM);
  /** Light state at a node for cars moving along an axis: 'g', 'y' or 'r' (null where there is no light). */
  function lightAt(id, axis, t) {
    const n = tlByNode.get(id); if (!n) return null;
    const gT = tune.light_green, yT = tune.light_yellow, cyc = 2 * (gT + yT);
    const p = (t + n.off) % cyc;
    const xs = p < gT ? 'g' : p < gT + yT ? 'y' : 'r';
    const zs = p < gT + yT ? 'r' : p < 2 * gT + yT ? 'g' : 'y';
    return axis === 'x' ? xs : zs;
  }
  const TLC = { r: [new THREE.Color('#ff2a2a'), new THREE.Color('#3a1414')], y: [new THREE.Color('#ffc21a'), new THREE.Color('#3a3014')], g: [new THREE.Color('#3cff6e'), new THREE.Color('#143a1e')] };
  let tlLast = '';
  function lightsUpdate(t) {
    let sig = '';
    heads.forEach((h, i) => {
      const st = lightAt(nid(h.n.k, h.n.l), h.axis, t); sig += st;
      ['r', 'y', 'g'].forEach((c, j) => tlBulbM.setColorAt(i * 3 + j, TLC[c][st === c ? 0 : 1]));
    });
    if (sig !== tlLast) { tlLast = sig; tlBulbM.instanceColor.needsUpdate = true; }
  }

  // ---- The PUMO pizzería (hub) ----
  const pizzeria = new THREE.Group(); pizzeria.position.set(pizC.x, 0, pizC.z + 6.45); scene.add(pizzeria);
  const creamM = std('#fff3e0', 0.75);
  const pzBody = mesh(geo(new RoundedBoxGeometry(19, 7, 7.7, 2, 0.25)), creamM); pzBody.position.y = 3.5; pizzeria.add(pzBody);
  const pzBand = mesh(geo(new THREE.BoxGeometry(19.2, 0.6, 7.9)), std('#e3173e', 0.5)); pzBand.position.y = 6.6; pizzeria.add(pzBand);
  const pzBase = mesh(geo(new THREE.BoxGeometry(19.2, 0.9, 7.9)), std('#8a4dff', 0.55)); pzBase.position.y = 0.45; pizzeria.add(pzBase);
  const shopWin = mesh(geo(new THREE.PlaneGeometry(13, 2.6)), std('#ffe0a0', 0.2, { emissive: '#ffb347', emissiveIntensity: 0.35 }), false, false); shopWin.position.set(-1.5, 2.3, 3.87); pizzeria.add(shopWin);
  const pzDoor = mesh(geo(new THREE.PlaneGeometry(2.4, 3.6)), std('#5f1fc2', 0.4), false, false); pzDoor.position.set(7, 1.8, 3.88); pizzeria.add(pzDoor);
  const stripeTex = canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#fff8ec' : '#e3173e'; g.fillRect(i * w / 12, 0, w / 12 + 1, h); } });
  const pzAwn = mesh(geo(new THREE.CylinderGeometry(1.3, 1.3, 18, 24, 1, true, Math.PI, Math.PI / 2)), std('#ffffff', 0.7, { map: stripeTex, side: THREE.DoubleSide }));
  pzAwn.rotation.z = Math.PI / 2; pzAwn.position.set(0, 4.2, 3.9); pizzeria.add(pzAwn);
  const pzSignTex = canvasTex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff4a5c'); gr.addColorStop(1, '#d70f31'); g.fillStyle = gr; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill();
    g.lineWidth = 14; g.strokeStyle = '#fff8ec'; g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 150px Arial Rounded MT Bold, Trebuchet MS, PumoIcons, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PUMO', w / 2 + 90, h / 2 - 6);
    g.font = 'bold 40px Trebuchet MS, PumoIcons, sans-serif'; g.fillStyle = '#ffcf2e'; g.fillText('PALMA · PLAÇA MAJOR', w / 2 + 90, h / 2 + 82);
  });
  const pzSign = mesh(geo(new THREE.PlaneGeometry(12, 3)), std('#ffffff', 0.4, { map: pzSignTex, emissive: '#ffffff', emissiveMap: pzSignTex, emissiveIntensity: 0.25 }), false, false);
  pzSign.position.set(0, 8.9, 3.2); pizzeria.add(pzSign);
  const pzSignBack = mesh(geo(new THREE.BoxGeometry(12.4, 3.4, 0.3)), std('#8a4dff', 0.5)); pzSignBack.position.set(0, 8.9, 3.0); pizzeria.add(pzSignBack);
  const emb = new THREE.Mesh(geo(new THREE.PlaneGeometry(2.6, 2.6)), track(new THREE.MeshStandardMaterial({ map: imgTex(HOME + 'emblem.webp'), transparent: true, alphaTest: 0.3, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.15 })));
  emb.position.set(-3.6, 8.9, 3.22); pizzeria.add(emb);
  const bigPizza = new THREE.Group(); bigPizza.position.set(0, 9.4, -1.2); pizzeria.add(bigPizza);
  const bpTop = new THREE.Mesh(geo(new THREE.CircleGeometry(2.8, 40)), track(new THREE.MeshStandardMaterial({ map: imgTex(HOME + 'pizza_whole_top.webp'), transparent: true, alphaTest: 0.2, roughness: 0.6, side: THREE.DoubleSide })));
  bpTop.rotation.x = -0.5; bigPizza.add(bpTop);
  const bpStand = mesh(geo(new THREE.CylinderGeometry(0.15, 0.15, 2.6, 8)), poleMat); bpStand.position.y = -1.6; bigPizza.add(bpStand);

  // =====================================================================================
  // Pumo (same model as Pumo Pizzaiolo 3D) on his scooter
  // =====================================================================================
  const rig = new THREE.Group(); scene.add(rig);       // position + heading
  const lean = new THREE.Group(); rig.add(lean);       // roll, pitch, squash
  const scootMat = track(new THREE.MeshPhysicalMaterial({ color: '#e3173e', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 }));
  const blackM = std('#25223a', 0.6), chromeM = std('#d9dde3', 0.25, { metalness: 0.85 }), creamS = std('#fff8ec', 0.5);
  const deck = mesh(geo(new RoundedBoxGeometry(0.72, 0.24, 1.9, 2, 0.1)), scootMat); deck.position.set(0, 0.5, 0.05); lean.add(deck);
  const rear = mesh(geo(new RoundedBoxGeometry(0.95, 0.7, 1.15, 3, 0.3)), scootMat); rear.position.set(0, 0.82, -0.55); lean.add(rear);
  const shield = mesh(geo(new RoundedBoxGeometry(0.8, 1.15, 0.28, 3, 0.12)), scootMat); shield.position.set(0, 1.0, 0.82); shield.rotation.x = -0.22; lean.add(shield);
  const stripe = mesh(geo(new THREE.BoxGeometry(0.97, 0.12, 1.0)), creamS); stripe.position.set(0, 0.9, -0.55); lean.add(stripe);
  const stem = mesh(geo(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8)), chromeM); stem.position.set(0, 1.55, 0.92); stem.rotation.x = -0.22; lean.add(stem);
  const bar = mesh(geo(new THREE.CapsuleGeometry(0.06, 1.0, 4, 8)), blackM); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.98, 0.98); lean.add(bar);
  const headlampMat = track(new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff2c0', emissiveIntensity: 0.6 }));
  const headlamp = mesh(geo(new THREE.SphereGeometry(0.17, 14, 10)), headlampMat, false, false); headlamp.position.set(0, 1.45, 1.0); lean.add(headlamp);
  const seat = mesh(geo(new RoundedBoxGeometry(0.62, 0.2, 0.85, 2, 0.08)), blackM); seat.position.set(0, 1.25, -0.42); lean.add(seat);
  const wheelG = geo(new THREE.TorusGeometry(0.3, 0.12, 8, 18).rotateY(Math.PI / 2));
  const hubG = geo(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 10).rotateZ(Math.PI / 2));
  const wheels = [];
  for (const z of [0.95, -0.78]) { const w = new THREE.Group(); w.position.set(0, 0.42, z); w.add(mesh(wheelG, blackM), mesh(hubG, chromeM)); lean.add(w); wheels.push(w); }
  const fleet = new Map();
  for (const spec of bikes.slice(1)) {
    const model = motorcycle(spec.id,scootMat,blackM,chromeM,headlampMat);
    lean.add(model); fleet.set(spec.id,model);
  }
  const rims = wheels.map(w => { const rim=alloyRim(chromeM); w.add(rim); return rim; });
  let bike = bikes[0];
  const brakeMat = std('#9a0012', 0.28, { emissive: '#ff0011' });
  const brakeLens = mesh(geo(new RoundedBoxGeometry(0.52,0.17,0.13,2,0.04)), brakeMat);
  brakeLens.position.set(0,0.96,-1.23); lean.add(brakeLens);
  const signals = [-1,1].map(side => {
    const mat = std('#cd6800',0.32,{emissive:'#ff7900'});
    const lens = mesh(geo(new THREE.SphereGeometry(0.1,10,8)),mat);
    lens.position.set(side*0.43,0.96,-1.17); lean.add(lens);
    return {side,mat};
  });
  let rearReady = false, cockpit = false, signal = 0, signalUntil = 0, compression = 0, springSpeed = 0;
  const rearTarget = track(new THREE.WebGLRenderTarget(384,128));
  const rearCam = new THREE.PerspectiveCamera(40,3,0.3,camera.far);
  const dash = new THREE.Group(); rig.add(dash);
  const glass = track(new THREE.MeshBasicMaterial({map:rearTarget.texture}));
  for (const side of [-1,1]) {
    const stem = mesh(geo(new THREE.CylinderGeometry(0.017,0.017,0.34,8)),chromeM,false);
    stem.rotation.z = -side*0.52; stem.position.set(side*0.43,2.1,1.04);
    const rim = mesh(geo(new RoundedBoxGeometry(0.39,0.21,0.065,3,0.03)),blackM,false);
    rim.position.set(side*0.53,2.24,1.04);
    const plane = geo(new THREE.PlaneGeometry(0.35,0.17));
    const uv = plane.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setX(i,(side>0?1:0.5)-uv.getX(i)*0.5);
    const mirror = mesh(plane,glass,false,false);
    mirror.rotation.y=Math.PI; mirror.position.set(side*0.53,2.24,1);
    dash.add(stem,rim,mirror);
  }
  const badge = mesh(geo(new THREE.PlaneGeometry(0.39,0.14)),track(new THREE.MeshBasicMaterial({
    map:canvasTex(256,96,g=>{
      g.fillStyle='#df1236'; g.fillRect(0,0,256,96);
      g.fillStyle='#fff'; g.font='900 72px Arial'; g.textAlign='center'; g.fillText('PUMO',128,74);
    })
  })),false,false);
  badge.rotation.y=Math.PI; badge.position.set(0,2,0.88); dash.add(badge);
  function setView(active) {
    cockpit=active; cam.snap=true;
    root.querySelector('[data-a="view"]').setAttribute('aria-pressed',String(active));
  }
  // Thermal pizza box (the brand box) on the rack
  const boxTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e3173e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff8ec'; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#fff'; g.font = 'bold 66px Arial Rounded MT Bold, Trebuchet MS, PumoIcons, sans-serif'; g.textAlign = 'center'; g.fillText('PUMO', w / 2, h / 2 + 12); g.font = 'bold 26px Trebuchet MS, PumoIcons, sans-serif'; g.fillStyle = '#ffcf2e'; g.fillText('DELIVERY', w / 2, h / 2 + 52); });
  const boxSide = std('#ffffff', 0.55, { map: boxTex });
  const thermal = mesh(geo(new RoundedBoxGeometry(1.0, 0.85, 1.0, 2, 0.1)), [boxSide, boxSide, std('#c8102e', 0.6), std('#c8102e', 0.6), boxSide, boxSide]);
  thermal.position.set(0, 1.55, -1.25); lean.add(thermal);
  const steamAt = new THREE.Vector3(0, 2.05, -1.25);
  // A small pizza box (for the throw to the customer)
  const cardM = std('#f0e2c8', 0.8);
  const flyBox = mesh(geo(new THREE.BoxGeometry(0.9, 0.16, 0.9)), [cardM, cardM, std('#ffffff', 0.8, { map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f0e2c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3173e'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#e3173e'; g.font = 'bold 30px Arial Rounded MT Bold, PumoIcons, sans-serif'; g.textAlign = 'center'; g.fillText('PUMO', w / 2, h / 2 + 10); }) }), cardM, cardM, cardM]);
  flyBox.visible = false; scene.add(flyBox);
  // Headlight (a spotlight that only matters at night)
  const headLight = new THREE.SpotLight('#fff1cc', 0, 34, 0.55, 0.5, 1.2);
  headLight.position.set(0, 1.5, 1.1); lean.add(headLight); headLight.target.position.set(0, 0, 9); lean.add(headLight.target);

  // --- Pumo himself ---
  const pumo = new THREE.Group(); pumo.position.set(0, 1.95, -0.18); pumo.scale.setScalar(0.72); lean.add(pumo);
  const PR = 0.78;
  const purple = track(new THREE.MeshPhysicalMaterial({ color: '#8a4dff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d6b8ff') }));
  const pBody = new THREE.Group(); pumo.add(pBody);
  const body = mesh(geo(new THREE.SphereGeometry(PR, 48, 32)), purple); pBody.add(body);
  /** Point on Pumo's surface for a direction (x right, y up, z front). */
  const onBody = (x, y, z, k = 1) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(PR * k);
  const white = std('#ffffff', 0.15, { metalness: 0 });
  const ink = std('#1f1d3a', 0.2);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.copy(onBody(sx * 0.36, 0.3, 0.86, 0.9)); e.lookAt(e.position.clone().multiplyScalar(2));
    const ball = mesh(geo(new THREE.SphereGeometry(0.27, 24, 18)), white, false, false); ball.scale.z = 0.62;
    const pupil = new THREE.Group(); pupil.position.z = 0.15;
    const pp = mesh(geo(new THREE.SphereGeometry(0.13, 18, 14)), ink, false, false); pp.scale.z = 0.5;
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
  const pumoState = { mood: 'happy', moodT: 0, cheer: 0, blink: 2, squash: 0 };
  /** Sets Pumo's face for a while: happy, wow, worried, sad. */
  function mood(m, secs = 2.5) { pumoState.mood = m; pumoState.moodT = secs; }
  function cheer(secs = 2) { pumoState.cheer = secs; mood('wow', secs); }

  // =====================================================================================
  // Guidance: rings, beams, the 3D arrow, the Peques path line
  // =====================================================================================
  const ringTex = canvasTex(256, 256, (g) => { const c = 128; g.lineWidth = 18; g.strokeStyle = '#fff'; g.beginPath(); g.arc(c, c, 104, 0, TAU); g.stroke(); g.lineWidth = 8; g.setLineDash([22, 16]); g.beginPath(); g.arc(c, c, 76, 0, TAU); g.stroke(); const gr = g.createRadialGradient(c, c, 0, c, c, 128); gr.addColorStop(0, 'rgba(255,255,255,.28)'); gr.addColorStop(0.75, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const beamTex = canvasTex(32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const ringG = geo(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2));
  const beamG = geo(new THREE.CylinderGeometry(2.6, 2.9, 26, 24, 1, true).translate(0, 13, 0));
  /** A glowing drive-in ring with a tall light beam and a floating icon. */
  function makeRing(color, iconUrl) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const rm = track(new THREE.MeshBasicMaterial({ map: ringTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const r = new THREE.Mesh(ringG, rm); r.position.y = 0.08; r.renderOrder = 2; g.add(r);
    const bm = track(new THREE.MeshBasicMaterial({ map: beamTex, color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    const b = new THREE.Mesh(beamG, bm); b.renderOrder = 3; g.add(b);
    const sm = track(new THREE.SpriteMaterial({ map: iconUrl ? imgTex(iconUrl) : null, transparent: true, depthWrite: false }));
    const icon = new THREE.Sprite(sm); icon.scale.set(2.6, 2.6, 1); icon.position.y = 4.5; icon.visible = !!iconUrl; g.add(icon);
    return { g, r, b, icon, sm };
  }
  const pickRing = makeRing('#ff3355', HOME + 'pizza_whole_top.webp');
  pickRing.g.position.copy(PIZ_SPOT.pos);
  const ORDER_COL = ['#33ff77', '#33ddff'];
  const dropRings = [makeRing(ORDER_COL[0]), makeRing(ORDER_COL[1])];
  // Customers waiting at the door (billboards)
  const custSprites = [0, 1].map(() => { const m = track(new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.2 })); const s = new THREE.Sprite(m); s.scale.set(2.6, 2.6, 1); s.visible = false; scene.add(s); return s; });
  // 3D arrow
  const arrShape = new THREE.Shape(); [[-0.32, -0.7], [0.32, -0.7], [0.32, 0.05], [0.72, 0.05], [0, 0.9], [-0.72, 0.05], [-0.32, 0.05]].forEach(([x, y], i) => (i ? arrShape.lineTo(x, y) : arrShape.moveTo(x, y)));
  const arrG = geo(new THREE.ExtrudeGeometry(arrShape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }));
  arrG.translate(0, 0, -0.11); arrG.rotateX(-Math.PI / 2); arrG.rotateY(Math.PI);
  const arrMat = track(new THREE.MeshStandardMaterial({ color: '#33ff77', emissive: '#33ff77', emissiveIntensity: 0.45, roughness: 0.35 }));
  const arrow = mesh(arrG, arrMat, true, false); arrow.visible = false; arrow.rotation.order = 'YXZ'; arrow.rotation.x = -0.55; scene.add(arrow);
  // Peques path line on the road
  const chevTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = 'rgba(255,207,46,.85)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, 44); g.lineTo(32, 20); g.lineTo(50, 44); g.stroke(); });
  chevTex.wrapS = chevTex.wrapT = THREE.RepeatWrapping;
  const MAXPV = 600;
  const pathGeo = geo(new THREE.BufferGeometry());
  pathGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXPV * 3), 3));
  pathGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(MAXPV * 2), 2));
  pathGeo.setDrawRange(0, 0);
  const pathLine = new THREE.Mesh(pathGeo, track(new THREE.MeshBasicMaterial({ map: chevTex, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false, side: THREE.DoubleSide })));
  pathLine.frustumCulled = false; pathLine.renderOrder = 1; scene.add(pathLine);
  /** Rebuilds the yellow chevron ribbon along a polyline of [x,z] points. */
  function buildPathLine(pts) {
    const pos = pathGeo.attributes.position.array, uv = pathGeo.attributes.uv.array;
    let v = 0, acc = 0; const W2 = 0.9;
    for (let i = 0; i < pts.length - 1 && v + 6 <= MAXPV; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]; const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.01) continue;
      const nx = -(z1 - z0) / L * W2, nz = (x1 - x0) / L * W2;
      const quad = [[x0 - nx, z0 - nz, 0, acc], [x0 + nx, z0 + nz, 1, acc], [x1 + nx, z1 + nz, 1, acc + L / 1.8], [x0 - nx, z0 - nz, 0, acc], [x1 + nx, z1 + nz, 1, acc + L / 1.8], [x1 - nx, z1 - nz, 0, acc + L / 1.8]];
      for (const [x, z, a, b] of quad) { pos[v * 3] = x; pos[v * 3 + 1] = 0.07; pos[v * 3 + 2] = z; uv[v * 2] = a; uv[v * 2 + 1] = b; v++; }
      acc += L / 1.8;
    }
    pathGeo.setDrawRange(0, v); pathGeo.attributes.position.needsUpdate = true; pathGeo.attributes.uv.needsUpdate = true;
  }

  // =====================================================================================
  // Particles (soft puffs + additive sparks), rain
  // =====================================================================================
  const smokeTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  function pool(n, additive) {
    const arr = [];
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: additive ? glowTex : smokeTex, transparent: true, depthWrite: false, opacity: 0, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })));
      s.visible = false; scene.add(s); arr.push({ s, life: 0, max: 1, v: new THREE.Vector3(), grow: 1, g: 0 });
    }
    return arr;
  }
  const puffs = pool(48, false), sparks = pool(36, true);
  /** Spawns a soft puff or spark at a world position. */
  function puff(p, color, size = 0.6, life = 1, vy = 0.8, spread = 0.6, additive = false, grav = 0) {
    const arr = additive ? sparks : puffs; const q = arr.find(q => q.life <= 0) || arr[Math.floor(fx() * arr.length)];
    q.s.position.copy(p); q.s.material.color.set(color); q.s.visible = true; q.life = q.max = life; q.grow = size; q.g = grav;
    q.v.set((fx() - 0.5) * spread, vy * (0.6 + fx() * 0.6), (fx() - 0.5) * spread); q.s.scale.setScalar(size * 0.4);
  }
  function particlesUpdate(dt) {
    for (const arr of [puffs, sparks]) for (const q of arr) {
      if (q.life <= 0) continue; q.life -= dt;
      if (q.life <= 0) { q.s.visible = false; continue; }
      q.v.y -= q.g * dt; q.s.position.addScaledVector(q.v, dt); const k = 1 - q.life / q.max;
      q.s.scale.setScalar(q.grow * (0.4 + k * (arr === sparks ? -0.2 : 1.2))); q.s.material.opacity = (1 - k) * (arr === sparks ? 1 : 0.75);
    }
  }
  const RAIN_N = 700;
  const rainGeo = geo(new THREE.BufferGeometry()); const rainPos = new Float32Array(RAIN_N * 6);
  for (let i = 0; i < RAIN_N; i++) { const x = (fx() - 0.5) * 60, y = fx() * 26, z = (fx() - 0.5) * 60; rainPos.set([x, y, z, x + 0.06, y + 0.9, z + 0.04], i * 6); }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = track(new THREE.LineBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: 0, depthWrite: false }));
  const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  function rainUpdate(dt, amount) {
    rain.visible = amount > 0.02; rainMat.opacity = amount * 0.55; if (!rain.visible) return;
    const cx = camera.position.x, cz = camera.position.z;
    for (let i = 0; i < RAIN_N; i++) {
      const o = i * 6; let y = rainPos[o + 1] - dt * 30;
      let x = rainPos[o], z = rainPos[o + 2];
      if (y < 0) { y += 26; x = cx + (fx() - 0.5) * 60; z = cz + (fx() - 0.5) * 60; }
      if (x - cx > 30) x -= 60; if (x - cx < -30) x += 60; if (z - cz > 30) z -= 60; if (z - cz < -30) z += 60;
      rainPos[o] = x; rainPos[o + 1] = y; rainPos[o + 2] = z; rainPos[o + 3] = x + 0.06; rainPos[o + 4] = y + 0.9; rainPos[o + 5] = z + 0.04;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  // =====================================================================================
  // Traffic: instanced cars that follow lanes, turn at crossings and stop at red lights
  // =====================================================================================
  const CAR_COL = ['#5bc0eb', '#9bc53d', '#fde74c', '#fa7921', '#f4f4f4', '#7d5ba6', '#3d5a80', '#ff8fab', '#2ec4b6'];
  const MAXC = 30;
  const carBodyM = inst(geo(new RoundedBoxGeometry(2.0, 0.9, 4.2, 1, 0.3)), std('#ffffff', 0.35, { metalness: 0.15 }), 0);
  carBodyM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const carCabM = inst(geo(new RoundedBoxGeometry(1.76, 0.8, 2.2, 1, 0.28)), std('#bfe0ff', 0.12, { metalness: 0.4 }), 0);
  const carWheelM = inst(geo(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 10).rotateZ(Math.PI / 2)), blackM, 0, false, false);
  const carHeadMat = track(new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff2c0', emissiveIntensity: 0.3 }));
  const carHeadM = inst(geo(new THREE.BoxGeometry(0.46, 0.22, 0.08)), carHeadMat, 0, false, false);
  const carTailM = inst(geo(new THREE.BoxGeometry(0.42, 0.2, 0.08)), std('#ff3030', 0.4, { emissive: '#ff1a1a', emissiveIntensity: 0.6 }), 0, false, false);
  // InstancedMesh needs its capacity up front: rebuild with MAXC slots
  const carParts = [];
  function carInst(src, per) { const m = new THREE.InstancedMesh(src.geometry, src.material, MAXC * per); m.count = 0; m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); carParts.push(m); return m; }
  const cBody = carInst(carBodyM, 1), cCab = carInst(carCabM, 1), cWheel = carInst(carWheelM, 4), cHead = carInst(carHeadM, 2), cTail = carInst(carTailM, 2);
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const OFF = { body: T(0, 0.88, 0), cab: T(0, 1.6, -0.3), wheels: [T(0.95, 0.42, 1.35), T(-0.95, 0.42, 1.35), T(0.95, 0.42, -1.35), T(-0.95, 0.42, -1.35)], heads: [T(0.58, 0.95, 2.1), T(-0.58, 0.95, 2.1)], tails: [T(0.6, 1.0, -2.1), T(-0.6, 1.0, -2.1)] };
  const buses = [touristCab(false),touristCab(true)];
  scene.add(...buses);
  let cars = [];
  const inB = v => v >= 0 && v <= NB;
  function chooseExit(c) {
    const k = c.node % NN, l = Math.floor(c.node / NN);
    const optsE = [[c.dx, c.dz, 0.5], [c.dz, -c.dx, 0.25], [-c.dz, c.dx, 0.25]].filter(([ex, ez]) => inB(k + ex) && inB(l + ez));
    let tot = optsE.reduce((a, o) => a + o[2], 0), r = rng() * tot;
    for (const o of optsE) { r -= o[2]; if (r <= 0) { c.ex = o[0]; c.ez = o[1]; return; } }
    c.ex = optsE[0][0]; c.ez = optsE[0][1];
  }
  function spawnCars(n) {
    cars = [];
    let guard = 0;
    while (cars.length < n && guard++ < 500) {
      const k = ri(0, NB), l = ri(0, NB), dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][ri(0, 3)];
      const [dx, dz] = dir; if (!inB(k + dx) || !inB(l + dz)) continue;
      const t = 0.25 + rng() * 0.5;
      const x = roadC(k) + dx * P * t + (-dz) * LANE, z = roadC(l) + dz * P * t + dx * LANE;
      if (Math.hypot(x - PIZ_SPOT.pos.x, z - PIZ_SPOT.pos.z) < 28) continue;
      if (cars.some(o => Math.hypot(o.x - x, o.z - z) < 9)) continue;
      const c = { x, z, dx, dz, v: 0, yaw: Math.atan2(dx, dz), node: nid(k + dx, l + dz), sp: 0.85 + rng() * 0.3, col: CAR_COL[cars.length % CAR_COL.length], wait: 0, honk: 0 };
      chooseExit(c); cars.push(c);
    }
    carParts.forEach((m, i) => { m.count = cars.length * [1, 1, 4, 2, 2][i]; });
    cars.forEach((c, i) => cBody.setColorAt(i, tmpC.set(c.col)));
    if (cBody.instanceColor) cBody.instanceColor.needsUpdate = true;
    carsMatrices();
  }
  function carsMatrices() {
    buses.forEach((bus,j)=>{
      const car=cars[j*3];
      bus.visible=!!car;
      if(car){ bus.position.set(car.x,0,car.z); bus.rotation.y=car.yaw; }
    });
    cars.forEach((c, i) => {
      tmpM2.makeRotationY(c.yaw).setPosition(c.x, 0, c.z);
      cBody.setMatrixAt(i, tmpM.multiplyMatrices(tmpM2, OFF.body)); cCab.setMatrixAt(i, tmpM.multiplyMatrices(tmpM2, OFF.cab));
      OFF.wheels.forEach((w, j) => cWheel.setMatrixAt(i * 4 + j, tmpM.multiplyMatrices(tmpM2, w)));
      OFF.heads.forEach((w, j) => cHead.setMatrixAt(i * 2 + j, tmpM.multiplyMatrices(tmpM2, w)));
      OFF.tails.forEach((w, j) => cTail.setMatrixAt(i * 2 + j, tmpM.multiplyMatrices(tmpM2, w)));
    });
    carParts.forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }
  function carsUpdate(dt, t) {
    const stopD = R / 2 + 1.6;
    for (const c of cars) {
      const [nx, nz] = nodePos(c.node);
      const along = (nx - c.x) * c.dx + (nz - c.z) * c.dz;
      let vT = tune.car_speed * c.sp;
      const turning = c.ex !== c.dx || c.ez !== c.dz;
      if (turning) {
        const rex = -c.ez, rez = c.ex, turnAt = -(rex * c.dx + rez * c.dz) * LANE;
        if (along < 14) vT = Math.min(vT, 4.2 + Math.max(0, along - turnAt) * 0.45);
        if (along <= turnAt) {
          c.dx = c.ex; c.dz = c.ez;
          if (c.dz === 0) c.z = nz + c.dx * LANE; else c.x = nx - c.dz * LANE;
          const k = c.node % NN + c.dx, l = Math.floor(c.node / NN) + c.dz; c.node = nid(k, l); chooseExit(c);
        }
      } else if (along <= -R / 2) {
        const k = c.node % NN + c.dx, l = Math.floor(c.node / NN) + c.dz; c.node = nid(k, l); chooseExit(c);
      }
      const along2 = (nx - c.x) * c.dx + (nz - c.z) * c.dz;
      const st = lightAt(c.node, c.dx !== 0 ? 'x' : 'z', t);
      if (st && st !== 'g' && along2 > stopD - 0.6 && !(st === 'y' && along2 - stopD < 2.5)) vT = Math.min(vT, Math.max(0, along2 - stopD) * 1.3);
      // yield at crossings without lights
      if (!st && along2 > stopD - 0.6 && along2 < stopD + 7) {
        for (const o of cars) if (o !== c && (o.dx !== 0) !== (c.dx !== 0) && Math.abs(o.x - nx) < R / 2 + 1 && Math.abs(o.z - nz) < R / 2 + 1) { vT = Math.min(vT, Math.max(0, along2 - stopD) * 1.3); break; }
      }
      const rx = -c.dz, rz = c.dx;
      for (const o of cars) {
        if (o === c) continue; const ox = o.x - c.x, oz = o.z - c.z; const ah = ox * c.dx + oz * c.dz;
        if (ah > 0.5 && ah < 14 && Math.abs(ox * rx + oz * rz) < 2) vT = Math.min(vT, Math.max(0, (ah - 5.6) * 1.4));
      }
      { const ox = PL.x - c.x, oz = PL.z - c.z, ah = ox * c.dx + oz * c.dz;
        if (ah > 0 && ah < 11 && Math.abs(ox * rx + oz * rz) < 2.4) { vT = Math.min(vT, Math.max(0, (ah - 4.2) * 1.4)); c.wait += dt; if (c.wait > 1.6 && c.honk <= 0 && G && screen === 'game' && Math.hypot(ox, oz) < 14) { sfx.carhorn(); c.honk = 4; } } else c.wait = 0; }
      c.honk -= dt;
      c.v += clamp(vT - c.v, -16 * dt, 5 * dt);
      c.x += c.dx * c.v * dt; c.z += c.dz * c.v * dt;
      c.yaw += angDiff(c.yaw, Math.atan2(c.dx, c.dz)) * Math.min(1, dt * 7);
    }
    carsMatrices();
  }

  // ---- Pedestrians: veggies strolling on the sidewalks (they just hop out of the way) ----
  const pedMats = CAST.map(c => track(new THREE.SpriteMaterial({ map: imgTex(c.img), color: c.tint || '#ffffff', transparent: true, alphaTest: 0.25 })));
  const peds = [];
  { const cand = cells.filter(c => c.type !== 'park');
    for (let i = 0; i < 30; i++) { const c = cand[Math.floor(cityR() * cand.length)]; const s = new THREE.Sprite(pedMats[i % pedMats.length]); s.scale.set(1.7, 1.7, 1); s.visible = false; scene.add(s); peds.push({ c, s, p: cityR() * 100, sp: (0.9 + cityR() * 0.7) * (cityR() < 0.5 ? 1 : -1), hop: 0, ph: cityR() * 6, cd: 0 }); } }
  function pedsUpdate(dt, time) {
    const n = Math.min(peds.length, tune.pedestrians), a = EDGE - 0.6, L = 8 * a;
    peds.forEach((q, i) => {
      q.s.visible = i < n; if (i >= n) return;
      q.p = ((q.p + q.sp * dt) % L + L) % L;
      const side = Math.floor(q.p / (2 * a)), t = q.p % (2 * a) - a;
      const lx = side === 0 ? t : side === 1 ? a : side === 2 ? -t : -a, lz = side === 0 ? -a : side === 1 ? t : side === 2 ? a : -t;
      const x = q.c.x + lx, z = q.c.z + lz;
      q.cd -= dt;
      const d = Math.hypot(PL.x - x, PL.z - z);
      if (d < 2.2 && Math.abs(PL.v) > 3 && q.cd <= 0 && G) { q.hop = 1; q.cd = 2; sfx.uy(); floatAt(tmpV.set(x, 2.8, z), '¡Uy!', 'meh'); }
      q.hop = Math.max(0, q.hop - dt * 2);
      q.s.position.set(x, 0.85 + Math.abs(Math.sin(time * 7 + q.ph)) * 0.12 + Math.sin(q.hop * Math.PI) * 1.4, z);
    });
  }

  // =====================================================================================
  // The scooter: arcade physics
  // =====================================================================================
  const PL = { x: 0, z: 0, y: 0, vy: 0, h: 0, vx: 0, vz: 0, v: 0, steer: 0, air: false, airT: 0, drift: 0, driftT: 0, boost: 0, hitCd: 0, squash: 0, wheel: 0, lean: 0, pitch: 0, wet: 0 };
  const RAD = 0.85;
  function parkPlayer() {
    setView(false); compression = springSpeed = signalUntil = 0;
    PL.x = PIZ_SPOT.pos.x + 6; PL.z = PIZ_SPOT.pos.z; PL.h = -Math.PI / 2 + 0.0001; PL.y = 0; PL.vy = 0; PL.vx = PL.vz = PL.v = 0; PL.air = false; PL.steer = 0; PL.boost = 0; PL.drift = 0; PL.driftT = 0;
    cam.yaw = PL.h; cam.snap = true;
  }
  const maxSpeed = () => bike.speed * (peques() ? tune.peques_max_speed : tune.max_speed) * (1 + SAVE.motor * tune.motor_step);
  /** Reads keys and touch buttons into throttle / brake / steer (+1 = right). */
  function readInput() {
    const k = c => keys.has(c);
    let steer = (k('ArrowRight') || k('KeyD') || touch.right ? 1 : 0) - (k('ArrowLeft') || k('KeyA') || touch.left ? 1 : 0);
    let brake = k('ArrowDown') || k('KeyS') || k('Space') || touch.brake ? 1 : 0;
    let thr = k('ArrowUp') || k('KeyW') || touch.gas ? 1 : 0;
    if (G && G.mode === 'peques' && !brake) thr = 1; // Peques: auto-gas
    if (dbgInput) { steer = dbgInput.steer ?? steer; thr = dbgInput.thr ?? thr; brake = dbgInput.brake ?? brake; }
    return { steer, thr, brake };
  }
  /** Pushes the scooter out of a box; returns the impact speed. */
  function pushOut(b) {
    if (PL.y > b.h) return 0;
    const cx = clamp(PL.x, b.x0, b.x1), cz = clamp(PL.z, b.z0, b.z1);
    let dx = PL.x - cx, dz = PL.z - cz, d = Math.hypot(dx, dz);
    if (d >= RAD) return 0;
    if (d < 1e-4) { // centre inside: leave along the shortest axis
      const l = PL.x - b.x0, r = b.x1 - PL.x, t = PL.z - b.z0, bt = b.z1 - PL.z, m = Math.min(l, r, t, bt);
      dx = m === l ? -1 : m === r ? 1 : 0; dz = m === t ? -1 : m === bt ? 1 : 0; d = 0;
      PL.x = m === l ? b.x0 - RAD : m === r ? b.x1 + RAD : PL.x; PL.z = m === t ? b.z0 - RAD : m === bt ? b.z1 + RAD : PL.z;
    } else { dx /= d; dz /= d; PL.x = cx + dx * RAD; PL.z = cz + dz * RAD; }
    const vn = PL.vx * dx + PL.vz * dz;
    if (vn < 0) { PL.vx -= (1 + tune.bounce) * vn * dx; PL.vz -= (1 + tune.bounce) * vn * dz; return -vn; }
    return 0;
  }
  function physics(dt, inp) {
    const fxh = Math.sin(PL.h), fzh = Math.cos(PL.h), rxh = -fzh, rzh = fxh;
    PL.steer += (inp.steer - PL.steer) * Math.min(1, dt * (inp.steer === 0 ? 10 : tune.steer_response));
    let vF = PL.vx * fxh + PL.vz * fzh, vR = PL.vx * rxh + PL.vz * rzh;
    const maxV = maxSpeed() * (PL.boost > 0 ? tune.turbo_mult : 1);
    PL.boost = Math.max(0, PL.boost - dt);
    const wasDrift = PL.drift > 0.5;
    if (!PL.air) {
      const drifting = inp.brake && Math.abs(PL.steer) > 0.45 && vF > tune.drift_min_speed * (PL.drift > 0.3 ? 0.6 : 1);
      PL.drift = drifting ? Math.min(1, PL.drift + dt * 5) : Math.max(0, PL.drift - dt * 4);
      if (inp.thr && vF < maxV) vF += bike.accel * tune.accel * (1 + SAVE.motor * tune.motor_step) * inp.thr * dt * (1 - Math.max(0, vF) / (maxV * 1.25));
      if (inp.brake) { if (vF > 0.5) vF -= tune.brake * (drifting ? (inp.thr ? 0.02 : 0.08) : 1) * dt; else vF = Math.max(-tune.reverse_speed, vF - tune.accel * 0.6 * dt); }
      if (!inp.thr && !inp.brake) vF -= Math.sign(vF) * Math.min(Math.abs(vF), tune.coast * dt);
      vF -= vF * tune.drag * dt;
      if (vF > maxV) vF -= (vF - maxV) * 2.5 * dt;
      const grip = (PL.drift > 0.3 ? lerp(tune.grip, tune.drift_grip, PL.drift) : tune.grip) * lerp(1, tune.wet_grip, PL.wet);
      vR *= Math.exp(-grip * dt);
      const sp = Math.abs(vF);
      const turn = -PL.steer * bike.turn * tune.turn_rate * clamp(sp / 5) * (1 - 0.3 * clamp(sp / maxV)) * Math.sign(vF || 1) * (1 + (tune.drift_turn - 1) * PL.drift);
      PL.h += turn * dt;
      if (drifting) { PL.driftT += dt; } else if (wasDrift || PL.driftT > 0) {
        if (PL.driftT > tune.turbo_after && !drifting) { PL.boost = tune.turbo_time; sfx.turbo(); floatAt(tmpV.set(PL.x, 3, PL.z), '¡Turbo!', 'great'); for (let i = 0; i < 8; i++) puff(tmpV.set(PL.x - fxh * 1.2, 0.6, PL.z - fzh * 1.2), '#ff9a2a', 0.8, 0.4, 1, 2, true, 4); }
        if (!drifting) PL.driftT = 0;
      }
    } else {
      PL.airT += dt; PL.h += -PL.steer * 1.1 * dt; PL.drift = Math.max(0, PL.drift - dt * 4);
    }
    PL.vx = fxh * vF + rxh * vR; PL.vz = fzh * vF + rzh * vR;
    PL.v = vF;
    // move + ground
    const nx = PL.x + PL.vx * dt, nz = PL.z + PL.vz * dt;
    const g1 = groundAt(nx, nz);
    if (!PL.air && g1 > PL.y + 0.45) { // side of a ramp: acts like a low wall
      PL.vx *= -0.3; PL.vz *= -0.3; hit(Math.abs(vF), 'wall');
    } else {
      PL.x = nx; PL.z = nz;
      if (PL.air) {
        PL.vy -= tune.gravity * dt; PL.y += PL.vy * dt;
        if (PL.y <= g1) { const imp = -PL.vy; PL.y = g1; PL.vy = 0; PL.air = false; landed(imp); }
      } else {
        const slopeVy = (g1 - PL.y) / dt;
        if (g1 >= PL.y - 0.001) { PL.vy = Math.max(slopeVy, PL.vy - tune.gravity * dt, 0); PL.y = g1; }
        else {
          const pred = PL.y + PL.vy * dt - 0.5 * tune.gravity * dt * dt;
          if (PL.vy > 1.5 && pred > g1 + 0.02) { PL.air = true; PL.airT = 0; PL.y = pred; PL.vy -= tune.gravity * dt; sfx.jump(); }
          else { PL.y = g1; PL.vy = 0; }
        }
      }
    }
    // city bounds
    const lim = BOUND - RAD;
    if (Math.abs(PL.x) > lim) { PL.x = Math.sign(PL.x) * lim; const imp = Math.abs(PL.vx); PL.vx *= -tune.bounce; if (imp > tune.hit_speed) hit(imp, 'wall'); }
    if (Math.abs(PL.z) > lim) { PL.z = Math.sign(PL.z) * lim; const imp = Math.abs(PL.vz); PL.vz *= -tune.bounce; if (imp > tune.hit_speed) hit(imp, 'wall'); }
    // buildings, trees, lamps
    const ccx = Math.floor((PL.x + HALF) / P), ccz = Math.floor((PL.z + HALF) / P);
    let worst = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const c = cellAt(ccx + dx, ccz + dz); if (!c) continue; for (const b of c.cols) worst = Math.max(worst, pushOut(b)); }
    if (worst > tune.hit_speed) hit(worst, 'wall');
    // cars (oriented boxes)
    for (const c of cars) {
      const ox = PL.x - c.x, oz = PL.z - c.z; if (ox * ox + oz * oz > 16) continue;
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
      const lx = ox * co - oz * s, lz = ox * s + oz * co; // into car space (x right, z forward)
      const qx = clamp(lx, -1.05, 1.05), qz = clamp(lz, -2.15, 2.15);
      let ddx = lx - qx, ddz = lz - qz, d = Math.hypot(ddx, ddz);
      if (d >= RAD) continue;
      if (d < 1e-4) { if (Math.abs(lx) / 1.05 > Math.abs(lz) / 2.15) { ddx = Math.sign(lx) || 1; ddz = 0; } else { ddx = 0; ddz = Math.sign(lz) || 1; } d = 0; } else { ddx /= d; ddz /= d; }
      const wx = ddx * co + ddz * s, wz = -ddx * s + ddz * co; // back to world
      const push = RAD - d; PL.x += wx * push; PL.z += wz * push;
      const cvx = c.dx * c.v, cvz = c.dz * c.v;
      const vn = (PL.vx - cvx) * wx + (PL.vz - cvz) * wz;
      if (vn < 0) { PL.vx -= (1 + tune.bounce) * vn * wx; PL.vz -= (1 + tune.bounce) * vn * wz; c.v *= 0.3; if (-vn > tune.hit_speed * 0.8) { hit(-vn, 'car'); c.honk = 0; sfx.carhorn(); } }
    }
    PL.hitCd = Math.max(0, PL.hitCd - dt);
  }
  function landed(imp) {
    springSpeed = -Math.min(3.2, Math.abs(imp)*0.34);
    if (imp > 3) {
      PL.squash = clamp(imp / 14, 0.15, 0.6); sfx.land(); G && (G.shake = Math.max(G.shake, 0.15 + PL.squash * 0.3));
      for (let i = 0; i < 6; i++) puff(tmpV.set(PL.x + (fx() - 0.5) * 1.5, 0.3, PL.z + (fx() - 0.5) * 1.5), '#e9dcc6', 1.2, 0.8, 0.8, 3);
    }
    if (G && G.state === 'drive' && PL.airT > tune.jump_air) {
      const b = tune.jump_bonus; G.coins += b; SAVE.coins += b; G.jumps++; sfx.coin();
      floatAt(tmpV.set(PL.x, 3.4, PL.z), `¡Salto! +${b} <span class="coin"></span>`, 'great'); mood('wow', 1.2);
    }
    PL.airT = 0;
  }
  /** A crash: shake, sound, Pumo worried; pizzas cool and the box gets dented (not in Peques traffic). */
  function hit(imp, kind) {
    if (PL.hitCd > 0 || imp < tune.hit_speed) return;
    PL.hitCd = 0.6;
    const k = clamp((imp - tune.hit_speed) / 12, 0.15, 1);
    if (G) G.shake = Math.max(G.shake, 0.25 + k * 0.5);
    sfx.thump(k); mood('worried', 1.4);
    for (let i = 0; i < 5; i++) puff(tmpV.set(PL.x, 1.6, PL.z), '#ffcf2e', 0.5, 0.5, 2, 3, true, 4);
    if (!G || G.state !== 'drive' || !G.orders.length) return;
    let mult = 1; if (G.mode === 'peques') mult = kind === 'car' ? 0 : tune.peques_wall_mult;
    if (!mult) return;
    for (const o of G.orders) { o.cond = Math.max(0, o.cond - tune.hit_damage * k * mult); o.heat = Math.max(0, o.heat - tune.hit_cool * k * mult); }
    floatAt(tmpV.set(PL.x, 3, PL.z), '¡Ay, la caja! \uE66F', 'meh'); flash('hit');
  }

  // =====================================================================================
  // Sky: day → sunset → night (lamps, windows and headlights follow)
  // =====================================================================================
  const KF = [
    { u: 0, top: '#3f97f5', hor: '#cfe9ff', fog: '#cde3f3', sun: '#fff2dc', si: 2.7, hs: '#e2f1ff', hg: '#6f8f5a', hi: 1.15, el: 58, night: 0, env: 0.35 },
    { u: 0.42, top: '#5287e0', hor: '#ffd9a8', fog: '#f0d6b8', sun: '#ffd49a', si: 2.3, hs: '#ffe7cc', hg: '#6f7a52', hi: 1.0, el: 30, night: 0, env: 0.3 },
    { u: 0.62, top: '#6a46b0', hor: '#ff8a5c', fog: '#df8d7a', sun: '#ff8a4a', si: 1.5, hs: '#ffb8a0', hg: '#5a4a5a', hi: 0.75, el: 9, night: 0.45, env: 0.22 },
    { u: 0.78, top: '#2b1d6b', hor: '#8a4d9e', fog: '#4b3370', sun: '#a8b8ff', si: 0.4, hs: '#8a86d8', hg: '#3a3050', hi: 0.38, el: 38, night: 0.92, env: 0.09 },
    { u: 1, top: '#120a3a', hor: '#3a2a6e', fog: '#231a48', sun: '#9fb4ff', si: 0.35, hs: '#6f74c8', hg: '#2a2440', hi: 0.3, el: 45, night: 1, env: 0.06 },
  ];
  const cA = new THREE.Color(), cB = new THREE.Color();
  const mixC = (a, b, t, out) => out.copy(cA.set(a)).lerp(cB.set(b), t);
  const SKY = { night: 0, u: -1, wet: -1 };
  const groundBase = new THREE.Color('#ffffff');
  function applySky(u, wet) {
    if (Math.abs(u - SKY.u) < 0.0015 && Math.abs(wet - SKY.wet) < 0.01) return;
    SKY.u = u; SKY.wet = wet;
    let i = 0; while (i < KF.length - 2 && u > KF[i + 1].u) i++;
    const a = KF[i], b = KF[i + 1], t = smooth(0, 1, clamp((u - a.u) / (b.u - a.u)));
    const n = lerp(a.night, b.night, t); SKY.night = n;
    const wetDim = 1 - wet * 0.25;
    mixC(a.top, b.top, t, skyMat.uniforms.top.value).multiplyScalar(wetDim).lerp(cA.set('#8a93a8').multiplyScalar(1 - n * 0.8), wet * 0.5);
    mixC(a.hor, b.hor, t, skyMat.uniforms.horizon.value).lerp(cA.set('#a9b0c0').multiplyScalar(1 - n * 0.8), wet * 0.55);
    mixC(a.fog, b.fog, t, scene.fog.color).lerp(cA.set('#9aa3b5').multiplyScalar(1 - n * 0.8), wet * 0.55);
    scene.fog.near = lerp(70, 40, wet); scene.fog.far = lerp(175, 120, wet);
    mixC(a.sun, b.sun, t, sun.color); sun.intensity = lerp(a.si, b.si, t) * (1 - wet * 0.45);
    skyMat.uniforms.sunColor.value.copy(sun.color); skyMat.uniforms.sunK.value = 1 - wet * 0.9;
    mixC(a.hs, b.hs, t, hemi.color); mixC(a.hg, b.hg, t, hemi.groundColor); hemi.intensity = lerp(a.hi, b.hi, t) * (1 - wet * 0.15);
    scene.environmentIntensity = lerp(a.env, b.env, t) + wet * 0.15;
    // sun until sunset, then the moon from the other side
    const el = THREE.MathUtils.degToRad(lerp(a.el, b.el, t)), az = u < 0.7 ? 0.9 + u * 1.6 : -2.2;
    SKY.dir = (SKY.dir || new THREE.Vector3()).set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize();
    skyMat.uniforms.sunDir.value.copy(SKY.dir);
    starMat.opacity = smooth(0.55, 0.95, n) * (1 - wet);
    // lamps, windows, headlights
    const lit = smooth(0.25, 0.7, n);
    panes.material.emissiveIntensity = 0.025 + lit * 0.85;
    silk.emissiveIntensity = 0.27 + lit * 0.4;
    bulbMat.emissiveIntensity = 0.2 + lit * 3.2; poolMat.opacity = lit * 0.55;
    towerMat.emissiveIntensity = lit * 1.4; houseMat.emissiveIntensity = lit * 1.3;
    carHeadMat.emissiveIntensity = 0.3 + lit * 3; headlampMat.emissiveIntensity = 0.6 + lit * 3;
    headLight.intensity = lit * 70;
    shopWin.material.emissiveIntensity = 0.35 + lit * 1.4; pzSign.material.emissiveIntensity = 0.25 + lit * 0.9; emb.material.emissiveIntensity = 0.15 + lit * 0.6;
    signMats.forEach(m => { m.emissiveIntensity = 0.15 + lit * 0.9; });
    // wet road: darker and shinier
    groundMat.color.copy(groundBase).multiplyScalar(1 - wet * 0.28); groundMat.roughness = lerp(0.9, 0.32, wet);
    renderer.toneMappingExposure = 1.05 + n * 0.15;
  }

  // =====================================================================================
  // Chase camera (framing and FOV adapt to the screen shape; FOV kicks at top speed)
  // =====================================================================================
  const cam = { W: 1, H: 1, yaw: 0, pos: new THREE.Vector3(30, 20, 30), look: new THREE.Vector3(), snap: true, fov: 60, orbit: 0 };
  function camBlocked(x, y, z) {
    const c = cellAt(Math.floor((x + HALF) / P), Math.floor((z + HALF) / P)); if (!c) return false;
    for (const b of c.cols) if (b.h > 6 && y < b.h + 0.5 && x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4) return true;
    return false;
  }
  function cameraUpdate(dt, time) {
    const asp = cam.W / cam.H, s = smooth(0.6, 1.5, asp);
    const base = lerp(tune.fov_portrait, tune.fov_landscape, s);
    const maxV = maxSpeed();
    const sf = clamp(PL.v / maxV);
    let fov, dist, height, look = new THREE.Vector3();
    if (screen === 'game' && G) {
      cam.yaw += angDiff(cam.yaw, PL.h + PL.drift * PL.steer * 0.25) * Math.min(1, dt * tune.cam_lag * (cam.snap ? 99 : 1));
      fov = base + tune.fov_kick * sf * sf + (PL.boost > 0 ? 6 : 0);
      dist = lerp(8.2, 7.4, s) + sf * 1.2; height = lerp(4.6, 3.5, s) + PL.y * 0.35;
      const fx2 = Math.sin(cam.yaw), fz2 = Math.cos(cam.yaw);
      look.set(PL.x + fx2 * lerp(4, 3, s), 2.46 + PL.y * 0.7 + lerp(0.37, 0, s), PL.z + fz2 * lerp(4, 3, s));
      tmpV.set(PL.x - fx2 * dist, PL.y * 0.4 + height, PL.z - fz2 * dist);
      // pull in if a building is behind
      for (let k = 1; k <= 4; k++) { const t = k / 4; if (camBlocked(lerp(PL.x, tmpV.x, t), lerp(1.5, tmpV.y, t), lerp(PL.z, tmpV.z, t))) { const f = (k - 1) / 4 + 0.12; tmpV.set(lerp(PL.x, tmpV.x, f), tmpV.y + (1 - f) * 2.5, lerp(PL.z, tmpV.z, f)); break; } }
    } else {
      // title: slow orbit around Pumo in front of the pizzería
      cam.orbit += dt * 0.12;
      const a = -0.95 + Math.sin(cam.orbit) * 0.5, r = lerp(8, 7.5, s);
      fov = base;
      look.set(PL.x, 1.7, PL.z);
      tmpV.set(PL.x + Math.sin(a) * r, lerp(3.6, 3.2, s), PL.z + Math.cos(a) * r);
    }
    dash.visible = cockpit && screen==='game';
    pumo.visible = !dash.visible;
    if (dash.visible) {
      const dx=Math.sin(PL.h), dz=Math.cos(PL.h);
      const eye=PL.y+2.52+compression*0.6;
      tmpV.set(PL.x-dx*0.32,eye,PL.z-dz*0.32);
      look.set(PL.x+dx*10,eye-1.42-PL.pitch*3,PL.z+dz*10);
      dash.scale.x=Math.min(1,asp*0.97);
      dash.position.y=compression;
      cam.snap=true;
    }
    const k = cam.snap ? 1 : 1 - Math.exp(-9 * dt);
    cam.pos.lerp(tmpV, k); cam.look.lerp(look, cam.snap ? 1 : 1 - Math.exp(-14 * dt)); cam.snap = false;
    cam.fov = lerp(cam.fov, fov, 1 - Math.exp(-5 * dt));
    camera.fov = cam.fov; camera.aspect = asp;
    camera.position.copy(cam.pos);
    if (G && G.shake > 0) { G.shake = Math.max(0, G.shake - dt); const m = G.shake * 0.6; camera.position.x += (fx() - 0.5) * m; camera.position.y += (fx() - 0.5) * m; camera.position.z += (fx() - 0.5) * m; }
    camera.lookAt(cam.look);
    if (screen === 'game') camera.rotateZ(-PL.lean * 0.12);
    const titleUI = screen !== 'game' && !root.classList.contains('pd-clean');
    if (titleUI && asp > 1.05) camera.setViewOffset(cam.W, cam.H, -cam.W * 0.2, 0, cam.W, cam.H);
    else if (titleUI) camera.setViewOffset(cam.W, cam.H, 0, cam.H * 0.2, cam.W, cam.H);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position); stars.position.copy(camera.position);
    // shadow light follows Pumo, snapped to shadow texels so edges don't shimmer
    const ss = tune.shadow_size, tex = (ss * 2) / sun.shadow.mapSize.x;
    const sc = sun.shadow.camera; if (sc.right !== ss) { sc.left = -ss; sc.right = ss; sc.top = ss; sc.bottom = -ss; sc.updateProjectionMatrix(); }
    const tx = Math.round(PL.x / tex) * tex, tz = Math.round(PL.z / tex) * tex;
    const d = SKY.dir || tmpV2.set(0.5, 0.8, 0.3);
    sun.target.position.set(tx, 0, tz); sun.position.set(tx + d.x * 90, d.y * 90, tz + d.z * 90);
  }

  // =====================================================================================
  // Game state, shift flow, deliveries
  // =====================================================================================
  let G = null, paused = false, dbgInput = null, simT = 0;
  const keys = new Set();
  const touch = { left: false, right: false, gas: false, brake: false, horn: false };
  const modeName = m => (m === 'peques' ? 'Peques' : 'Normal');
  const fmtT = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const starStr = n => '\uE68C'.repeat(n) + '<i>' + '\uE68C'.repeat(3 - n) + '</i>';

  function renderTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode()));
    const b = SAVE.best[mode()] || 0;
    E.best.innerHTML = (b ? `\uE697 Récord ${modeName(mode())}: <b>${b}</b> <span class="coin"></span>` : '¡Haz tu primer reparto!') + ` · Turno ${SAVE.shifts + 1}` + (SAVE.coins ? ` · <span class="coin"></span> ${SAVE.coins}` : '');
  }
  function goTitle() {
    closeModal(); paused = false; G = null; show('title'); renderTitle();
    parkPlayer(); setRings(); pathGeo.setDrawRange(0, 0); arrow.visible = false; flyBox.visible = false;
    custSprites.forEach(s => { s.visible = false; });
    E.lines.style.opacity = 0; mood('happy', 99); dbgInput = null;
  }
  /** Starts a shift (turno). */
  function newGame() {
    const m = mode();
    rng = makeRng(SEED + SAVE.shifts * 101 + (m === 'peques' ? 7 : 0));
    G = { mode: m, shiftNo: SAVE.shifts + 1, len: m === 'peques' ? tune.peques_shift_time : tune.shift_time, t: 0, state: 'count', cd: 3.6, cdShown: 4,
      coins: 0, del: 0, stars: 0, jumps: 0, orders: [], oid: 0, shake: 0, rain: null, rainA: 0, last: [], routeT: 0, route: null, hudT: 0, tick: 99, fly: null, back: 0, exhaust: 0, steam: 0 };
    if (m !== 'peques' && rng() < tune.rain_chance) { const a = 0.12 + rng() * 0.4; G.rain = [a, Math.min(0.97, a + tune.rain_len)]; }
    spawnCars(m === 'peques' ? tune.peques_cars : tune.cars);
    parkPlayer(); show('game'); closeModal(); paused = false; makeLoops(); applyGarage();
    renderOrders(); setRings(); updateHud(true);
    E.pad.classList.toggle('peques', m === 'peques');
  }
  function pickSpot() {
    const used = new Set(G.orders.map(o => o.spot));
    let list = spots.filter(s => !used.has(s) && !G.last.includes(s) && s.pos.distanceTo(PIZ_SPOT.pos) >= tune.min_delivery_dist);
    if (G.del < 2 || G.mode === 'peques') { const near = list.filter(s => s.pos.distanceTo(PIZ_SPOT.pos) < 105); if (near.length) list = near; }
    if (!list.length) list = spots.filter(s => !used.has(s));
    return list[Math.floor(rng() * list.length)];
  }
  function pickup() {
    const n = G.shiftNo >= tune.double_from_shift && rng() < tune.double_chance ? 2 : 1;
    const faces = [];
    for (let i = 0; i < n; i++) {
      const spot = pickSpot(); G.last.push(spot); if (G.last.length > 6) G.last.shift();
      let ci = ri(0, CAST.length - 1); if (G.orders.some(o => o.ci === ci)) ci = (ci + 1) % CAST.length;
      const r = route(PIZ_SPOT.pos.x, PIZ_SPOT.pos.z, spot, djFor(spot));
      const o = { id: ++G.oid, slot: i, spot, ci, cust: CAST[ci], pizza: PIZZAS[ri(0, PIZZAS.length - 1)], heat: 1, cond: 1, t: 0, expect: tune.time_base + r.len / (maxSpeed() * tune.time_speed), dist: r.len };
      G.orders.push(o); faces.push(o);
    }
    sfx.pickup(); cheer(1.6); G.routeT = 0;
    for (let i = 0; i < 10; i++) puff(tmpV.set(PL.x, 2.2, PL.z), i % 2 ? '#ff3355' : '#ffcf2e', 0.5, 0.7, 3, 3, true, 5);
    banner(`${faces.map(o => `<img src="${o.cust.img}" alt="" style="${o.cust.css ? 'filter:' + o.cust.css : ''}">`).join('')}<div>${n > 1 ? '<b>¡2 pedidos!</b> Elige tu ruta' : `<b>${faces[0].pizza}</b> para ${faces[0].cust.name}`}<br><small>¡Llévala calentita! \uE63E</small></div>`, 2600);
    renderOrders(); setRings();
  }
  function orderScore(o) {
    const timeS = clamp(1 - (o.t - o.expect) / (o.expect * 1.2));
    const wsum = tune.w_heat + tune.w_cond + tune.w_time || 1;
    const score = (tune.w_heat * o.heat + tune.w_cond * o.cond + tune.w_time * timeS) / wsum;
    let st = score >= tune.star3 ? 3 : score >= tune.star2 ? 2 : 1; if (o.heat < 0.08) st = 1;
    return { st, timeS, score };
  }
  function deliver(o) {
    const { st } = orderScore(o);
    const tip = tune.tip_star * (st - 1) + (o.heat > 0.7 ? 2 : 0), coins = tune.price + tip;
    G.coins += coins; SAVE.coins += coins; SAVE.total++; G.del++; G.stars += st; persist();
    G.orders = G.orders.filter(x => x !== o);
    const cs = custSprites[o.slot]; cs.userData.happy = 1.6; cs.userData.leave = 1.6;
    G.fly = { t: 0, from: new THREE.Vector3(PL.x, PL.y + 2, PL.z), to: o.spot.door.clone().setY(1.4) };
    flyBox.visible = true;
    sfx.cheer(); for (let i = 0; i < st; i++) sfx.star(i); for (let i = 0; i < 3; i++) sfx.coin(0.5 + i * 0.08);
    cheer(2);
    const cold = o.heat < 0.08;
    banner(`<img src="${o.cust.img}" alt="" style="${o.cust.css ? 'filter:' + o.cust.css : ''}"><div><b>${cold ? '¡Uy, está fría!' : st === 3 ? '¡Perfecta! ¡Gracias!' : '¡Gracias!'}</b><br><span class="bst">${starStr(st)}</span> +${coins} <span class="coin"></span></div>`, 2300);
    floatAt(o.spot.door.clone().setY(3.5), `+${coins} <span class="coin"></span>`, 'great');
    if (st === 3) confetti(36);
    if (cold) sfx.cold();
    if (!G.orders.length) later(() => { if (G && G.state === 'drive' && !G.orders.length) banner('\uE674 <div><b>¡Vuelve a la pizzería!</b><br><small>Hay más pedidos esperando</small></div>', 2000); }, 2400);
    G.routeT = 0; renderOrders(); setRings();
  }
  function endShift() {
    if (!G || G.state === 'over') return;
    G.state = 'over'; dbgInput = null;
    const best = SAVE.best[G.mode] || 0, rec = G.coins > best;
    submitScore(G.coins);
    if (rec) SAVE.best[G.mode] = G.coins;
    SAVE.shifts++; persist();
    sfx.cheer(); confetti(80);
    G.summary = { rec, best: Math.max(best, G.coins) };
    showSummary();
  }
  function showSummary() {
    const s = G.summary;
    const next = SAVE.shifts + 1 === tune.double_from_shift ? '<p class="note">\uE674\uE674 ¡En el próximo turno podrás llevar <b>2 pizzas</b> a la vez!</p>' : '';
    openModal(`<h2>¡Fin del turno!</h2><p class="sub">Turno ${G.shiftNo} · ${modeName(G.mode)}</p>
      <div class="bigstars">\uE68C <b>${G.stars}</b></div>
      <ul class="rows2">
        <li><span>\uE674 Entregas</span><b>${G.del}</b></li>
        <li><span>\uE68C Estrellas</span><b>${G.stars}</b></li>
        <li><span>\uE65D Saltos</span><b>${G.jumps}</b></li>
        <li><span><span class="coin"></span> Monedas ganadas</span><b>${G.coins}</b></li>
      </ul>
      <p class="tot">${s.rec ? '<span class="rec">\uE697 ¡Nuevo récord!</span>' : `\uE697 Récord: ${s.best}`} · Tienes <span class="coin"></span> ${SAVE.coins}</p>${next}
      <div class="col"><button class="btn go big" data-a="again">\uE675 Otro turno</button><div class="row2"><button class="btn gold" data-a="garage">\uE6A2 Garaje</button><button class="btn ghost" data-a="menu">Menú</button></div></div>`, 'sum');
  }
  function pause() {
    if (!G || paused || screen !== 'game' || E.modal.classList.contains('on') || G.state === 'over') return;
    paused = true; keys.clear(); Object.keys(touch).forEach(k => { touch[k] = false; }); ptrs.clear(); padUpdate();
    openModal(`<h2>Pausa</h2><p class="sub">Turno ${G.shiftNo} · ${G.del} entregas · <span class="coin"></span> ${G.coins}</p>
      <div class="col"><button class="btn go big" data-a="resume">\uE675 Seguir</button><button class="btn ghost mute" data-a="mute">${SAVE.muted ? '\uE69A' : '\uE699'}</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'pause');
  }
  function resume() { paused = false; closeModal(); }

  // ---- Garage ----
  const costOf = (kind, it) => Math.round((kind === 'color' ? tune.color_cost : tune.horn_cost) * it.k);
  function applyGarage() {
    bike = bikes.find(b=>b.id===SAVE.bike) || bikes[0];
    const scooter = bike.id==='scooter';
    for(const part of [deck,rear,shield,stripe,stem,headlamp,seat]) part.visible=scooter;
    fleet.forEach((model,id)=>model.visible=id===bike.id);
    wheels.forEach((w,i)=>{
      w.position.z = scooter ? (i===0?0.95:-0.78) : (i===0?1.15:-1.02);
      w.children[1].scale.setScalar(scooter?1:0.43);
      rims[i].visible=!scooter;
    });
    scootMat.color.set((COLORS.find(c => c.id === SAVE.color) || COLORS[0]).c); }
  function previewBike() {
    const canvas=E.card.querySelector('.bikePreview');
    const studio=new THREE.Scene();
    studio.background=new THREE.Color('#eee6ff');
    studio.environment=scene.environment;
    const key=new THREE.DirectionalLight(0xfff7ea,2.6);
    key.position.set(4,6,3);
    studio.add(key,new THREE.HemisphereLight(0xffffff,0x927887,1.7));
    for(const child of lean.children){
      if(child.visible && child!==pumo && child!==headLight && child!==headLight.target)
        studio.add(child.clone());
    }
    const source=renderer.domElement;
    const aspect=source.width/source.height;
    const lens=new THREE.PerspectiveCamera(2*Math.atan(0.255*Math.max(1,2/aspect))*180/Math.PI,aspect,0.1,30);
    lens.position.set(-5.3,2.15,2.25); lens.lookAt(0,1.06,0);
    renderer.render(studio,lens);
    const h=Math.min(source.height,source.width/2);
    canvas.getContext('2d').drawImage(source,source.width/2-h,(source.height-h)/2,2*h,h,0,0,600,300);
  }
  function renderGarage() {
    const lvl = (name, val, cost) => `<div class="gup"><span class="gname">${name}</span><span class="pips">${[0, 1, 2].map(i => `<i class="${i < val ? 'on' : ''}"></i>`).join('')}</span>${val >= 3 ? '<em class="max">¡Al máximo!</em>' : `<button class="btn gold sm" data-g="${cost.k}" ${SAVE.coins < cost.p ? 'data-poor="1"' : ''}>Mejorar · <span class="coin"></span> ${cost.p}</button>`}</div>`;
    const mc = { k: 'motor', p: Math.round(tune.motor_cost * LEVEL_K[Math.min(2, SAVE.motor)]) }, tc = { k: 'thermal', p: Math.round(tune.thermal_cost * LEVEL_K[Math.min(2, SAVE.thermal)]) };
    openModal(`<h2>\uE6A2 Garaje</h2><p class="sub">Tienes <span class="coin"></span> <b>${SAVE.coins}</b></p>
      <canvas class="bikePreview" width="600" height="300" aria-label="PUMO ${bike.name}"></canvas>
      <h3>Elige tu moto · Gratis</h3>
      <div class="bikeChoices">${bikes.map(b=>`<button data-g="bike:${b.id}" aria-pressed="${bike===b}">${bike===b?'\uE61D ':''}${b.name}<small>${b.tip}</small></button>`).join('')}</div>
      <button class="btn go sm" data-a="garageClose">Usar ${bike.name}</button>
      <h3>Color de la moto</h3>
      <div class="swatches">${COLORS.map(c => { const own = SAVE.colors.includes(c.id), sel = SAVE.color === c.id; return `<button class="swatch${sel ? ' sel' : ''}" data-g="color:${c.id}" aria-label="${c.name}"><i style="background:${c.c}"></i><small>${sel ? '\uE61D' : own ? 'Usar' : `<span class="coin"></span>${costOf('color', c)}`}</small></button>`; }).join('')}</div>
      <h3>Mejoras</h3>
      ${lvl('\uE662 Motor <small>(más rápido)</small>', SAVE.motor, mc)}
      ${lvl('\uE63E Caja térmica <small>(enfría menos)</small>', SAVE.thermal, tc)}
      <h3>Bocina</h3>
      <div class="horns">${HORNS.map(h => { const own = SAVE.horns.includes(h.id), sel = SAVE.horn === h.id; return `<button class="hornb${sel ? ' sel' : ''}" data-g="horn:${h.id}">\uE613 ${h.name}<small>${sel ? '\uE61D' : own ? 'Usar' : `<span class="coin"></span>${costOf('horn', h)}`}</small></button>`; }).join('')}</div>
      <div class="col"><button class="btn go" data-a="garageClose">¡Listo!</button></div>`, 'garage');
    previewBike();
  }
  function garageAct(g, btn) {
    const [kind, id] = g.split(':');
    const buy = p => { if (SAVE.coins < p) { sfx.no(); btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope'); return false; } SAVE.coins -= p; sfx.coin(); sfx.coin(0.1); return true; };
    if (kind === 'bike') { SAVE.bike=id; applyGarage(); sfx.click(); }
    else if (kind === 'color') { const c = COLORS.find(x => x.id === id); if (!SAVE.colors.includes(id)) { if (!buy(costOf('color', c))) return; SAVE.colors.push(id); } SAVE.color = id; applyGarage(); sfx.click(); }
    else if (kind === 'horn') { const h = HORNS.find(x => x.id === id); if (!SAVE.horns.includes(id)) { if (!buy(costOf('horn', h))) return; SAVE.horns.push(id); } SAVE.horn = id; horn(id); }
    else if (kind === 'motor' && SAVE.motor < 3) { if (!buy(Math.round(tune.motor_cost * LEVEL_K[SAVE.motor]))) return; SAVE.motor++; mood('wow', 1.5); }
    else if (kind === 'thermal' && SAVE.thermal < 3) { if (!buy(Math.round(tune.thermal_cost * LEVEL_K[SAVE.thermal]))) return; SAVE.thermal++; mood('wow', 1.5); }
    persist(); renderGarage(); renderTitle();
  }

  // ---- Rings, customers, HUD ----
  function setRings() {
    const showPick = !G || (G.state !== 'over' && !G.orders.length);
    pickRing.g.visible = showPick;
    dropRings.forEach((r, i) => { const o = G && G.orders.find(o => o.slot === i); r.g.visible = !!o; if (o) r.g.position.copy(o.spot.pos); });
    custSprites.forEach((s, i) => {
      const o = G && G.orders.find(o => o.slot === i);
      if (o) { s.visible = true; s.material.map = imgTex(o.cust.img); s.material.color.set(o.cust.tint || '#ffffff'); s.material.needsUpdate = true; s.position.copy(o.spot.door).setY(1.3); s.userData = { o, happy: 0, leave: 0, base: o.spot.door.clone() }; }
      else if (!s.userData.leave) s.visible = false;
    });
  }
  function renderOrders() {
    if (!G) { E.orders.innerHTML = ''; return; }
    if (!G.orders.length) {
      E.orders.innerHTML = `<div class="ocard go"><span class="oico">\uE674</span><div class="oinfo"><b>¡Ve a la pizzería!</b><small>Entra en el anillo rojo</small></div><em class="dist"></em></div>`;
    } else {
      E.orders.innerHTML = G.orders.map(o => `<div class="ocard" data-slot="${o.slot}" style="--oc:${ORDER_COL[o.slot]}">
        <img class="face" src="${o.cust.img}" alt="" style="${o.cust.css ? 'filter:' + o.cust.css : ''}">
        <div class="oinfo"><b>${o.cust.name}</b><small>${district(o.spot.pos.x, o.spot.pos.z)}</small><div class="heat"><i></i><span class="hemo">\uE63E</span></div><div class="cond" title="Caja"><i></i></div></div>
        <div class="oside"><span class="ostars"></span><em class="dist"></em></div></div>`).join('');
    }
    updateOrders();
  }
  function updateOrders() {
    if (!G) return;
    if (!G.orders.length) { const d = E.orders.querySelector('.dist'); if (d) d.textContent = G.route ? Math.round(G.route.len) + ' m' : ''; return; }
    for (const o of G.orders) {
      const el = E.orders.querySelector(`[data-slot="${o.slot}"]`); if (!el) continue;
      const hb = el.querySelector('.heat i'); hb.style.width = (o.heat * 100).toFixed(1) + '%'; hb.style.background = `hsl(${lerp(205, 2, o.heat).toFixed(0)} 90% 55%)`;
      el.querySelector('.hemo').textContent = o.heat > 0.66 ? '\uE63E' : o.heat > 0.3 ? '\uE657' : '\uE685';
      el.querySelector('.cond i').style.width = (o.cond * 100).toFixed(1) + '%';
      el.querySelector('.ostars').innerHTML = starStr(orderScore(o).st);
      el.querySelector('.dist').textContent = Math.round(o.dist || 0) + ' m';
      el.classList.toggle('cold', o.heat < 0.3);
    }
  }
  function updateHud(force) {
    if (!G) return;
    const left = G.len - G.t, u = G.t / G.len;
    E.time.textContent = fmtT(left);
    const zone = district(PL.x, PL.z);
    if (districtLabel.textContent !== zone) districtLabel.textContent = zone;
    E.skyi.textContent = G.rainA > 0.4 ? '\uE69D' : u < 0.45 ? '\uE69E' : u < 0.72 ? '\uE69F' : '\uE69C';
    E.hclock.classList.toggle('warn', left < 15 && G.state === 'drive');
    E.cn.textContent = G.coins;
    E.spd.textContent = Math.round(Math.abs(PL.v) * 3.6);
    updateOrders();
  }

  // ---- UI helpers ----
  let bannerT = 0;
  function banner(html, ms = 1800) {
    E.banner.innerHTML = html; E.banner.classList.remove('on'); void E.banner.offsetWidth; E.banner.classList.add('on');
    if (bannerT) { clearTimeout(bannerT); timers.delete(bannerT); }
    bannerT = later(() => { E.banner.classList.remove('on'); bannerT = 0; }, ms);
  }
  /** Screen position (px inside root) of a world point. */
  function toScreen(p) { const v = tmpV2.copy(p).project(camera); return { x: (v.x + 1) / 2 * cam.W, y: (1 - v.y) / 2 * cam.H, ok: v.z < 1 }; }
  function floatAt(p, html, cls = '') {
    const s = toScreen(p); if (!s.ok) return; const el = document.createElement('div'); el.className = 'float ' + cls; el.innerHTML = html;
    el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; E.fxl.appendChild(el); later(() => el.remove(), 1400);
  }
  function confetti(n = 60) {
    const cols = ['#e3173e', '#8a4dff', '#ffcf2e', '#3ccf6e', '#fff8ec', '#ff7a2a'];
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'); el.className = 'conf';
      el.style.left = fx() * 100 + '%'; el.style.background = cols[i % cols.length];
      el.style.animationDelay = fx() * 0.5 + 's'; el.style.animationDuration = 1.6 + fx() * 1.4 + 's'; el.style.setProperty('--dx', (fx() - 0.5) * 160 + 'px');
      E.fxl.appendChild(el); later(() => el.remove(), 3600);
    }
  }
  function flash(kind) { E.flash.className = 'flash ' + kind; void E.flash.offsetWidth; E.flash.classList.add('on'); }
  function openModal(html, cls = '') { E.card.className = 'card ' + cls; E.card.innerHTML = html; E.modal.classList.add('on'); }
  function closeModal() { E.modal.classList.remove('on'); }

  // =====================================================================================
  // Per-frame updates
  // =====================================================================================
  function gameUpdate(dt) {
    if (G.state === 'count') {
      G.cd -= dt; const n = Math.ceil(G.cd - 0.6);
      if (n !== G.cdShown) { G.cdShown = n; if (n >= 1 && n <= 3) { banner(`<span class="cdn">${n}</span>`, 700); sfx.beep(); } else if (n <= 0) { banner(`<span class="cdn go">¡Ya!</span>`, 700); sfx.go(); } }
      if (G.cd <= 0) { G.state = 'drive'; later(() => { if (G && !G.orders.length && G.del === 0) banner('\uE674 <div><b>¡Entra en el anillo rojo!</b><br><small>Ahí recoges la pizza</small></div>', 2400); }, 700); }
    }
    const driving = G.state === 'drive';
    if (driving) G.t += dt;
    const u = G.t / G.len;
    const raining = G.rain && u > G.rain[0] && u < G.rain[1];
    if (raining && G.rainA < 0.05 && driving && !G.rainSaid) { G.rainSaid = 1; banner('\uE69D <div><b>¡Llueve!</b><br><small>El suelo resbala: frena antes de las curvas</small></div>', 2400); }
    G.rainA = clamp(G.rainA + (raining ? dt / 4 : -dt / 6));
    PL.wet = clamp(PL.wet + (G.rainA > 0.3 ? dt / 5 : -dt / 25));
    const inp = driving ? readInput() : { steer: 0, thr: 0, brake: G.state === 'over' ? 1 : 0 };
    G.inp = inp;
    const n = Math.max(1, Math.ceil(dt / 0.017)); for (let i = 0; i < n; i++) physics(dt / n, inp);
    // pizzas cool down
    if (driving) {
      const mult = (1 - SAVE.thermal * tune.thermal_step) * (G.mode === 'peques' ? tune.peques_cool_mult : 1) * (G.rainA > 0.5 ? tune.rain_cool_mult : 1);
      for (const o of G.orders) { o.t += dt; const was = o.heat; o.heat = Math.max(0, o.heat - dt / tune.cool_time * mult); if (was >= 0.3 && o.heat < 0.3) { sfx.cold(); floatAt(tmpV.set(PL.x, 3.2, PL.z), '¡Se enfría! \uE685 ¡Corre!', 'meh'); mood('worried', 2); } }
      // rings
      if (!G.orders.length) { if (Math.hypot(PL.x - PIZ_SPOT.pos.x, PL.z - PIZ_SPOT.pos.z) < 3.3 && !PL.air) pickup(); }
      else for (const o of [...G.orders]) if (Math.hypot(PL.x - o.spot.pos.x, PL.z - o.spot.pos.z) < 3.3 && PL.y < 2.5) deliver(o);
      // clock
      const left = G.len - G.t;
      if (left < 10.5 && Math.ceil(left) !== G.tick) { G.tick = Math.ceil(left); if (G.tick <= 5) sfx.tick(); }
      if (left <= 0) endShift();
    }
    // guidance
    G.routeT -= dt;
    if (G.routeT <= 0 && G.state !== 'over') {
      G.routeT = 0.3;
      const targets = G.orders.length ? G.orders.map(o => ({ spot: o.spot, col: ORDER_COL[o.slot], o })) : [{ spot: PIZ_SPOT, col: '#ff3355' }];
      let best = null;
      for (const t of targets) { const r = route(PL.x, PL.z, t.spot, djFor(t.spot)); if (t.o) t.o.dist = r.len; if (!best || r.len < best.r.len) best = { r, t }; }
      G.route = best.r; G.tcol = best.t.col; G.tspot = best.t.spot;
      if (G.mode === 'peques') buildPathLine(best.r.pts); else pathGeo.setDrawRange(0, 0);
      let wp = best.r.pts[best.r.pts.length - 1];
      for (let i = 1; i < best.r.pts.length; i++) { const p = best.r.pts[i]; if (Math.hypot(p[0] - PL.x, p[1] - PL.z) > 7 || i === best.r.pts.length - 1) { wp = p; break; } }
      G.wp = wp;
      arrMat.color.set(G.tcol); arrMat.emissive.set(G.tcol);
    }
    G.hudT -= dt; if (G.hudT <= 0) { G.hudT = 0.12; updateHud(); }
  }
  const lookW = new THREE.Vector3();
  function rigUpdate(dt, time) {
    const maxV = maxSpeed(), sf = clamp(Math.abs(PL.v) / maxV);
    rig.position.set(PL.x, PL.y, PL.z); rig.rotation.y = PL.h;
    const tl = PL.steer * sf * 0.42 + PL.drift * PL.steer * 0.12;
    PL.lean = lerp(PL.lean, tl, 1 - Math.exp(-8 * dt));
    lean.rotation.z = PL.lean;
    const thr = G && G.inp ? G.inp.thr : 0;
    const tp = PL.air ? -clamp(PL.vy * 0.03, -0.3, 0.3) : -thr * 0.03 * (1 - sf) + (G && G.inp && G.inp.brake && PL.v > 1 ? 0.05 : 0);
    PL.pitch = lerp(PL.pitch, tp, 1 - Math.exp(-6 * dt)); lean.rotation.x = PL.pitch;
    PL.squash = Math.max(0, PL.squash - dt * 2.2);
    const sq = Math.sin(Math.min(1, PL.squash / 0.6) * Math.PI) * PL.squash;
    lean.scale.set(1 + sq * 0.5, 1 - sq * 0.8, 1 + sq * 0.5);
    const braking = !!G?.inp?.brake;
    brakeMat.emissiveIntensity = braking ? 4 : 0.24;
    if (Math.abs(PL.steer)>0.34) { signal=-Math.sign(PL.steer); signalUntil=simT+0.52; }
    for (const {side,mat} of signals)
      mat.emissiveIntensity = side===signal && simT<signalUntil && simT%0.64<0.32 ? 3.8 : 0;
    const target = PL.air ? 0.035 : (braking ? -0.07*sf : 0.018*thr) + Math.sin(simT*18)*0.014*sf;
    for(let left=paused?0:dt;left>0;left-=0.01) {
      const step=Math.min(left,0.01);
      springSpeed+=((target-compression)*225-20*springSpeed)*step;
      compression+=springSpeed*step;
    }
    lean.position.y = compression;
    pBody.rotation.x = braking ? 0.13*sf : 0;
    wheels.forEach((w,i)=>{
      w.position.y=PL.air ? 0.42 : ((0.42-compression)/Math.cos(PL.pitch)+w.position.z*Math.tan(PL.pitch))/lean.scale.y;
      w.rotation.order='YXZ'; w.rotation.y=i===0 ? -PL.steer*(0.39-0.26*sf) : 0;
    });
    PL.wheel += PL.v * dt / 0.42; wheels.forEach(w => { w.rotation.x = PL.wheel; });
    // Pumo
    const s = pumoState;
    s.moodT -= dt; if (s.moodT <= 0 && s.mood !== 'happy') s.mood = (G && G.orders.some(o => o.heat < 0.3)) ? 'worried' : 'happy';
    s.cheer = Math.max(0, s.cheer - dt);
    const bob = Math.sin(time * 2.2) * 0.02 + (s.cheer > 0 ? Math.abs(Math.sin(time * 9)) * 0.18 : 0);
    pumo.position.y = 1.95 + bob;
    const sqp = 1 + Math.sin(time * 2.2 + 1) * 0.02 - sq * 0.6;
    pBody.scale.set(1 / Math.sqrt(sqp), sqp, 1 / Math.sqrt(sqp));
    hat.rotation.x = -sf * 0.35 + (PL.air ? -0.2 : 0);
    pBody.rotation.z = -PL.lean * 0.5;
    if (G && G.wp) lookW.set(G.wp[0], 1.5, G.wp[1]); else lookW.copy(camera.position);
    s.blink -= dt; const bl = s.blink < 0 ? 0.12 : 1; if (s.blink < -0.12) s.blink = 2 + fx() * 3;
    const m = PL.air ? 'wow' : s.mood;
    for (const e of eyes) {
      const loc = e.e.worldToLocal(tmpV.copy(lookW)).normalize();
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
      let rz, rx = 0;
      if (s.cheer > 0 || PL.air) rz = a.sx * (2.3 + Math.sin(time * 12 + a.sx) * 0.35);
      else if (!G) { rz = a.sx > 0 ? 1.55 + Math.sin(time * 5) * 0.35 : 0.35; rx = a.sx > 0 ? 0 : -1.1; }
      else { rz = a.sx * 0.35; rx = -1.15; }
      a.piv.rotation.z = lerp(a.piv.rotation.z, rz, 1 - Math.exp(-10 * dt));
      a.piv.rotation.x = lerp(a.piv.rotation.x, rx, 1 - Math.exp(-10 * dt));
    }
    // particles from the scooter
    const fxh = Math.sin(PL.h), fzh = Math.cos(PL.h);
    if (G && G.state !== 'over') {
      if (G.orders.length) { G.steam -= dt; const h = Math.max(...G.orders.map(o => o.heat)); if (G.steam <= 0 && h > 0.05) { G.steam = 0.12 + (1 - h) * 0.6; puff(lean.localToWorld(tmpV.copy(steamAt)), '#ffffff', 0.7, 1.1, 1.3, 0.3); } }
      G.exhaust -= dt; if (G.exhaust <= 0 && thr && !PL.air) { G.exhaust = 0.09 + sf * 0.1; puff(tmpV.set(PL.x - fxh * 1.6 + fzh * 0.3, 0.55, PL.z - fzh * 1.6 - fxh * 0.3), '#cfc8d8', 0.45, 0.6, 0.3, 0.4); }
      if (PL.drift > 0.5 && !PL.air) {
        puff(tmpV.set(PL.x - fxh * 0.9, 0.3, PL.z - fzh * 0.9), '#f2eef8', 1.0, 0.7, 0.4, 1.2);
        const hot = PL.driftT > tune.turbo_after; if (fx() < 0.7) puff(tmpV.set(PL.x - fxh * 0.9, 0.3, PL.z - fzh * 0.9), hot ? '#ff8a1a' : '#ffe9a0', 0.35, 0.35, 1.5, 2.5, true, 6);
      }
      if (PL.boost > 0) puff(tmpV.set(PL.x - fxh * 1.6, 0.7, PL.z - fzh * 1.6), '#ff7a2a', 0.8, 0.3, 0.2, 0.5, true);
    }
    // speed lines (CSS)
    const lines = screen === 'game' ? clamp((sf - 0.72) / 0.28) * 0.75 + (PL.boost > 0 ? 0.35 : 0) : 0;
    E.lines.style.opacity = lines.toFixed(2);
    if (lines > 0) E.lines.style.transform = `rotate(${(fx() * 360).toFixed(0)}deg) scale(${(1.4 + fx() * 0.1).toFixed(2)})`;
  }
  function worldFxUpdate(dt, time) {
    const pulse = 1 + Math.sin(time * 4) * 0.06;
    for (const r of [pickRing, ...dropRings]) if (r.g.visible) { r.r.scale.setScalar(pulse); r.r.rotation.y = time * 0.6; r.icon.position.y = 4.5 + Math.sin(time * 2.5) * 0.3; r.b.material.opacity = (0.4 + Math.sin(time * 3) * 0.12) * (0.25 + 0.75 * smooth(6, 22, Math.hypot(r.g.position.x - PL.x, r.g.position.z - PL.z))); }
    bigPizza.rotation.y = time * 0.8;
    chevTex.offset.y -= dt * 1.4;
    custSprites.forEach(s => {
      if (!s.visible) return; const u = s.userData; const b = u.base || s.position;
      if (u.happy > 0) { u.happy -= dt; s.position.y = 1.3 + Math.abs(Math.sin(u.happy * 9)) * 1.1; }
      else s.position.y = 1.3 + Math.abs(Math.sin(time * 3 + b.x)) * 0.18;
      if (u.leave > 0) { u.leave -= dt; s.material.opacity = clamp(u.leave / 0.6); if (u.leave <= 0) { s.visible = false; s.material.opacity = 1; u.leave = 0; } }
    });
    if (G && G.fly) {
      const f = G.fly; f.t += dt / 0.55; const t = Math.min(1, f.t);
      flyBox.position.lerpVectors(f.from, f.to, t); flyBox.position.y += Math.sin(t * Math.PI) * 3; flyBox.rotation.set(t * 6, t * 4, 0);
      if (t >= 1) { flyBox.visible = false; G.fly = null; puff(f.to, '#ffcf2e', 1, 0.6, 2, 2, true); }
    }
    // arrow
    if (G && G.wp && G.state !== 'over' && screen === 'game') {
      const ts = G.tspot.pos, dT = Math.hypot(ts.x - PL.x, ts.z - PL.z);
      arrow.visible = dT > 8;
      const yaw = Math.atan2(G.wp[0] - PL.x, G.wp[1] - PL.z);
      arrow.rotation.y += angDiff(arrow.rotation.y, yaw) * Math.min(1, dt * 8);
      const ahead = cockpit ? 5 : 0.8;
      arrow.position.set(PL.x + Math.sin(PL.h) * ahead, PL.y + 3.9 + Math.sin(time * 4) * 0.12, PL.z + Math.cos(PL.h) * ahead);
      arrow.scale.setScalar((cockpit ? 0.58 : 1.25) + Math.sin(time * 6) * 0.06);
    } else arrow.visible = false;
  }

  // =====================================================================================
  // Minimap (heading-up, drawn from a pre-rendered city image)
  // =====================================================================================
  const MAP_PX = 512, MS = MAP_PX / (GW + 20);
  const mapXY = (x, z) => [(x + GW / 2 + 10) * MS, (z + GW / 2 + 10) * MS];
  const mapC = document.createElement('canvas'); mapC.width = mapC.height = MAP_PX;
  { const g = mapC.getContext('2d');
    g.fillStyle = '#5f9e4c'; g.fillRect(0, 0, MAP_PX, MAP_PX);
    for (const c of cells) { const [x, z] = mapXY(c.x - EDGE, c.z - EDGE); g.fillStyle = c.type === 'park' ? '#7fd36a' : c.type === 'house' ? '#bfe3a6' : '#efe3cf'; g.fillRect(x, z, EDGE * 2 * MS, EDGE * 2 * MS); }
    g.strokeStyle = '#4a4766'; g.lineWidth = R * MS; g.lineCap = 'square';
    for (let k = 0; k <= NB; k++) { g.beginPath(); g.moveTo(...mapXY(roadC(k), -HALF)); g.lineTo(...mapXY(roadC(k), HALF)); g.moveTo(...mapXY(-HALF, roadC(k))); g.lineTo(...mapXY(HALF, roadC(k))); g.stroke(); }
    g.strokeStyle = '#e9cf9b'; g.lineWidth = 3.5 * MS; for (const p of paths) { const dx = Math.sin(p.yaw) * p.len / 2, dz = Math.cos(p.yaw) * p.len / 2; g.beginPath(); g.moveTo(...mapXY(p.x - dx, p.z - dz)); g.lineTo(...mapXY(p.x + dx, p.z + dz)); g.stroke(); }
    for (const b of towers) { const [x, z] = mapXY(b.x - b.w / 2, b.z - b.d / 2); g.fillStyle = '#c9b6ea'; g.fillRect(x, z, b.w * MS, b.d * MS); }
    for (const b of houses) { const [x, z] = mapXY(b.x - b.w / 2, b.z - b.d / 2); g.fillStyle = '#f0a58f'; g.fillRect(x, z, b.w * MS, b.d * MS); }
    { const [x, z] = mapXY(pizC.x - 9.5, pizC.z + 2.6); g.fillStyle = '#e3173e'; g.fillRect(x, z, 19 * MS, 7.7 * MS); }
  }
  const VIEW_R = 72;
  function miniDraw() {
    const c = E.mini, S = c.width; if (!S) return; const g = c.getContext('2d');
    g.clearRect(0, 0, S, S); g.save();
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, TAU); g.clip();
    g.fillStyle = '#5f9e4c'; g.fillRect(0, 0, S, S);
    const fh = cam.yaw, th = -Math.PI / 2 - Math.atan2(Math.cos(fh), Math.sin(fh));
    const k = S / (2 * VIEW_R) / MS;
    const [px, pz] = mapXY(PL.x, PL.z);
    g.translate(S / 2, S / 2); g.rotate(th); g.scale(k, k); g.translate(-px, -pz);
    g.drawImage(mapC, 0, 0);
    g.fillStyle = '#129cad'; g.fillRect(-MAP_PX, mapXY(0, BOUND)[1], MAP_PX * 3, MAP_PX);
    g.fillStyle = '#ffdf94'; g.fillRect(...mapXY(-16, BOUND), 32 * MS, 8 * MS);
    g.fillRect(...mapXY(40, BOUND), 72 * MS, 12 * MS);
    if (G && G.route) { g.strokeStyle = G.tcol || '#ffcf2e'; g.lineWidth = 3.2 / (k / 2.2); g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]); g.beginPath(); G.route.pts.forEach((p, i) => { const [x, z] = mapXY(p[0], p[1]); i ? g.lineTo(x, z) : g.moveTo(x, z); }); g.stroke(); }
    g.fillStyle = '#ffffff'; for (const car of cars) { const [x, z] = mapXY(car.x, car.z); g.fillRect(x - 1.5, z - 1.5, 3, 3); }
    g.restore();
    // targets (clamped to the rim)
    const tg = [];
    if (G && G.state !== 'over') { if (G.orders.length) G.orders.forEach(o => tg.push([o.spot.pos, ORDER_COL[o.slot], String(o.slot + 1)])); else tg.push([PIZ_SPOT.pos, '#ff3355', '\uE674']); }
    else tg.push([PIZ_SPOT.pos, '#ff3355', '\uE674']);
    for (const [p, col, label] of tg) {
      let dx = p.x - PL.x, dz = p.z - PL.z; const c2 = Math.cos(th), s2 = Math.sin(th);
      let sx = (dx * c2 - dz * s2) * (S / (2 * VIEW_R)), sy = (dx * s2 + dz * c2) * (S / (2 * VIEW_R));
      const lim = S / 2 - S * 0.09, L = Math.hypot(sx, sy); if (L > lim) { sx *= lim / L; sy *= lim / L; }
      g.beginPath(); g.arc(S / 2 + sx, S / 2 + sy, S * 0.075, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = S * 0.02; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#1f1d3a'; g.font = `bold ${Math.round(S * 0.09)}px Arial Rounded MT Bold, Trebuchet MS, PumoIcons, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, S / 2 + sx, S / 2 + sy + S * 0.005);
    }
    // player arrow
    g.save(); g.translate(S / 2, S / 2); g.rotate(angDiff(cam.yaw, PL.h) * -1);
    g.beginPath(); g.moveTo(0, -S * 0.07); g.lineTo(S * 0.05, S * 0.05); g.lineTo(0, S * 0.025); g.lineTo(-S * 0.05, S * 0.05); g.closePath();
    g.fillStyle = '#8a4dff'; g.fill(); g.lineWidth = S * 0.018; g.strokeStyle = '#fff'; g.stroke(); g.restore();
    // north marker
    const nA = th - Math.PI / 2; const nr = 0.5 - 0.09;
    E.mapw.style.setProperty('--nx', (50 + Math.cos(nA) * nr * 100).toFixed(1) + '%'); E.mapw.style.setProperty('--ny', (50 + Math.sin(nA) * nr * 100).toFixed(1) + '%');
  }

  // =====================================================================================
  // Input: multi-touch pad (each pointer is hit-tested against the buttons), keys, clicks
  // =====================================================================================
  const ptrs = new Map();
  let padRects = [];
  function measurePad() { padRects = [...E.pad.querySelectorAll('.pb')].map(b => ({ b, k: b.dataset.k, r: b.getBoundingClientRect() })); }
  function padUpdate() {
    const prevHorn = touch.horn;
    for (const p of padRects) {
      let on2 = false;
      for (const q of ptrs.values()) if (q.x >= p.r.left - 10 && q.x <= p.r.right + 10 && q.y >= p.r.top - 10 && q.y <= p.r.bottom + 10) on2 = true;
      touch[p.k] = on2; p.b.classList.toggle('on', on2);
    }
    if (touch.horn && !prevHorn) honk();
  }
  on(E.pad, 'pointerdown', e => {
    if (!e.target.closest('.pb')) return;
    e.preventDefault(); ac(); measurePad();
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); padUpdate();
  });
  on(window, 'pointermove', e => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); padUpdate(); });
  const ptrEnd = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); padUpdate(); };
  on(window, 'pointerup', ptrEnd); on(window, 'pointercancel', ptrEnd);
  on(E.pad, 'contextmenu', e => e.preventDefault());
  on(window, 'pointerdown', e => { if (e.pointerType === 'touch' && !root.classList.contains('touch')) { root.classList.add('touch'); later(measurePad, 50); } });
  function honk() {
    ac(); horn(); mood('wow', 0.8);
    for (const q of peds) if (q.s.visible && q.s.position.distanceTo(tmpV.set(PL.x, 0.85, PL.z)) < 12) q.hop = 1;
  }
  function act(k) {
    if (k === 'view') { setView(!cockpit); return; }
    if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); return; }
    sfx.click();
    if (k === 'play') newGame();
    else if (k === 'help') show('help');
    else if (k === 'home') goTitle();
    else if (k === 'pause') pause();
    else if (k === 'resume') resume();
    else if (k === 'menu') goTitle();
    else if (k === 'again') newGame();
    else if (k === 'garage') renderGarage();
    else if (k === 'garageClose') { if (G && G.state === 'over') showSummary(); else closeModal(); renderTitle(); }
  }
  on(root, 'click', e => {
    const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const gb = e.target.closest('[data-g]'); if (gb) { ac(); garageAct(gb.dataset.g, gb); return; }
    const a = e.target.closest('[data-a]'); if (a) { if (a.disabled) return; ac(); a.blur(); act(a.dataset.a); return; }
    const m = e.target.closest('[data-mode]'); if (m) { ac(); sfx.click(); SAVE.mode = m.dataset.mode; persist(); renderTitle(); return; }
  });
  const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
  on(window, 'keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (E.modal.classList.contains('on')) {
      if (k === 'enter' || (k === ' ' && !e.repeat)) { const b = E.card.querySelector('.btn.go'); if (b) { e.preventDefault(); ac(); act(b.dataset.a); } }
      else if (k === 'escape' && paused) resume();
      else if (k === 'escape' && E.card.classList.contains('garage')) act('garageClose');
      return;
    }
    if ((screen === 'title' || screen === 'help') && (k === 'enter' || k === ' ')) { e.preventDefault(); ac(); act('play'); return; }
    if (screen === 'help' && k === 'escape') { goTitle(); return; }
    if (screen !== 'game' || !G) return;
    if (GAME_KEYS.has(e.code)) { e.preventDefault(); keys.add(e.code); ac(); }
    if (e.repeat) return;
    if (k === 'escape' || k === 'p') { e.preventDefault(); pause(); }
    else if (k === 'c') act('view');
    else if (k === 'h') honk();
    else if (k === 'm') setMuted(!SAVE.muted);
  });
  on(window, 'keyup', e => { keys.delete(e.code); });
  on(window, 'blur', () => { keys.clear(); ptrs.clear(); padUpdate(); });

  // =====================================================================================
  // Loop, resize, visibility
  // =====================================================================================
  let raf = 0, last = 0, time = 0, frame = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now; time += dt; frame++;
    const modal = E.modal.classList.contains('on');
    if (G && screen === 'game' && !paused && !(modal && G.state !== 'over')) gameUpdate(dt);
    if (!paused) { simT += dt; carsUpdate(dt, simT); lightsUpdate(simT); pedsUpdate(dt, time); }
    balloons.forEach(({group,x,y,z},i)=>{
      const phase=simT*0.09+i*1.7;
      group.position.set(x+4*Math.sin(phase),y+0.85*Math.sin(phase*1.7),z+2.6*Math.cos(phase));
      group.rotation.y=Math.atan2(cam.pos.x-group.position.x,cam.pos.z-group.position.z);
      group.rotation.z=0.035*Math.sin(phase*2);
    });
    updatePalma(simT);
    seaTex.offset.x = simT * 0.014;
    boats.forEach((boat,i) => { boat.rotation.z = Math.sin(simT * 1.4 + i) * 0.055; boat.position.y = 0.24 + Math.sin(simT + i) * 0.15; });
    rigUpdate(dt, time); worldFxUpdate(dt, time); particlesUpdate(dt);
    const u = G ? Math.min(1, G.t / G.len) : 0.5, wet = G ? G.rainA : 0;
    applySky(u, wet); rainUpdate(paused ? 0 : dt, wet);
    cameraUpdate(dt, time);
    if (screen === 'game' && frame % 2 === 0) miniDraw();
    const playing = !!(G && screen === 'game' && !paused && G.state !== 'over');
    loopsUpdate(playing && G.state === 'drive', clamp(Math.abs(PL.v) / maxSpeed()), G && G.inp ? G.inp.thr : 0, PL.drift, paused ? 0 : wet);
    if (dash.visible && (!paused && frame%3===0 || !rearReady)) {
      rearCam.position.set(PL.x,PL.y+2.24,PL.z);
      rearCam.lookAt(PL.x-10*Math.sin(PL.h),PL.y+1.6,PL.z-10*Math.cos(PL.h));
      const shadows=renderer.shadowMap.autoUpdate;
      try {
        rig.visible=false; renderer.shadowMap.autoUpdate=false;
        renderer.setRenderTarget(rearTarget); renderer.render(scene,rearCam);
        rearReady=true;
      } finally {
        renderer.setRenderTarget(null); rig.visible=true; renderer.shadowMap.autoUpdate=shadows;
      }
    } else if (!dash.visible) rearReady=false;
    renderer.render(scene, camera);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function resize() {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    cam.W = r.width; cam.H = r.height; renderer.setSize(r.width, r.height);
    const mr = E.mini.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (mr.width > 0) { E.mini.width = Math.round(mr.width * dpr); E.mini.height = Math.round(mr.height * dpr); }
    measurePad();
  }
  const ro = new ResizeObserver(resize); ro.observe(root); ro.observe(E.mini);
  on(document, 'visibilitychange', () => {
    if (document.hidden) { persist(); pause(); stop(); keys.clear(); ptrs.clear(); padUpdate(); if (AC && AC.state === 'running') AC.suspend(); }
    else { start(); if (AC && AC.state === 'suspended') AC.resume(); }
  });

  if (params.get('debug')) {
    window.__pd = {
      get G() { return G; }, get cars() { return cars; }, PL, spots, PIZ_SPOT, CONFIG, SAVE: () => SAVE, camera, renderer, scene, act,
      teleport(x, z, h) { PL.x = x; PL.z = z; if (h !== undefined) PL.h = h; PL.vx = PL.vz = PL.v = 0; PL.y = groundAt(x, z); PL.air = false; cam.snap = true; },
      toPickup() { this.teleport(PIZ_SPOT.pos.x, PIZ_SPOT.pos.z); },
      toTarget(i = 0) { const o = G && G.orders[i]; if (o) this.teleport(o.spot.pos.x, o.spot.pos.z); },
      nearTarget(i = 0, d = 30) { const o = G && G.orders[i]; if (!o) return; const r = route(PL.x, PL.z, o.spot, djFor(o.spot)); const pts = r.pts; const p = pts[Math.max(0, pts.length - 2)]; const q = pts[pts.length - 1]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; const t = Math.max(0, 1 - d / L); this.teleport(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(q[0] - p[0], q[1] - p[1])); },
      drive(o) { dbgInput = o; },
      endShift() { if (G) { G.t = G.len; } },
      addCoins(n) { SAVE.coins += n; persist(); renderTitle(); },
      setShift(n) { SAVE.shifts = n - 1; persist(); renderTitle(); },
      setTime(u) { if (G) G.t = u * G.len; },
      setRain(a) { if (G) { G.rain = a ? [0, 1] : null; G.rainA = a; PL.wet = a; } },
      info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures }; },
      hideUI(h) { root.classList.toggle('pd-clean', !!h); },
    };
  }

  setMuted(SAVE.muted);
  applyGarage();
  spawnCars(tune.cars);
  lightsUpdate(0);
  goTitle(); cam.snap = true;
  resize();
  start();
  if (params.get('scene') === 'game') newGame();

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    badgeImage.onload = null;
    motorLoad.abort();
    loops?.samples?.forEach(({ source }) => source.stop());
    if (loops) { try { [loops.o1, loops.o2, loops.wob, loops.skid.s, loops.rain.s, loops.wind.s, loops.surf.s].forEach(o => o.stop()); } catch (e) { /* stopped */ } loops = null; }
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
      if (o.isInstancedMesh) o.dispose();
    });
    [carBodyM, carCabM, carWheelM, carHeadM, carTailM].forEach(m => m.dispose());
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__pd) delete window.__pd;
    G = null; ptrs.clear(); keys.clear();
    root.innerHTML = '';
  };
}
