// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Pumo Pizzaiolo 3D: a real-time Three.js kitchen. One pizza = 5 stations (masa, salsa,
// ingredientes, horno de leña, servir); a jornada is 5 customers. Every model is built in code.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG } from './config';

const ING = {
  queso: 'Queso', tomate: 'Tomate', pina: 'Piña', pimiento_rojo: 'Pimiento rojo', bacon: 'Bacon',
  aceituna_negra: 'Aceituna negra', champinon: 'Champiñón', jamon: 'Jamón', huevo: 'Huevo',
  pimiento_verde: 'Pimiento verde', pepperoni: 'Pepperoni', cebolla: 'Cebolla', atun: 'Atún',
  chile: 'Chile', roquefort: 'Roquefort', albahaca: 'Albahaca',
};
const ALL_ING = Object.keys(ING);
const ICON = id => `/games/pumocman/pumocman/ingredients/${id}.webp`;
const HOME = '/games/pumocman/home/';
/** The five pizzas of a jornada, in order. Counts are [min, max] units (cheese = handfuls). */
const STYLES = [
  { name: 'Margarita', items: [['queso', 2, 2], ['tomate', 3, 5], ['albahaca', 3, 5]] },
  { name: 'Pepperoni', items: [['queso', 2, 2], ['pepperoni', 6, 9]] },
  { name: 'Hawaiana PUMO', items: [['queso', 2, 2], ['jamon', 4, 6], ['pina', 4, 6]] },
  { name: '4 quesos', items: [['queso', 3, 3], ['roquefort', 2, 3], ['aceituna_negra', 3, 5], ['albahaca', 2, 3]] },
  { name: 'Especial PUMO', items: [['queso', 2, 2], ['pepperoni', 4, 6], ['champinon', 3, 5], ['aceituna_negra', 3, 4], ['pimiento_verde', 2, 4], ['cebolla', 2, 3]] },
];
const CAST = [
  { name: 'Bruno Brócoli', img: HOME + 'broccoli.webp' },
  { name: 'Zoe Zanahoria', img: HOME + 'carrot.webp' },
  { name: 'Berta Berenjena', img: HOME + 'eggplant.webp' },
  { name: 'Coco Coliflor', img: HOME + 'cauliflower.webp' },
  { name: 'Pumi', img: HOME + 'purple_hero.webp', tint: '#ff9ad5', css: 'hue-rotate(70deg) saturate(1.2)' },
];
const STATIONS = ['masa', 'salsa', 'toppings', 'oven', 'serve'];
const ST_LABEL = { masa: 'Masa', salsa: 'Salsa', toppings: 'Ingredientes', oven: 'Horneado', serve: 'Servir', time: 'Tiempo' };
const ST_EMO = { masa: '\uE612', salsa: '\uE641', toppings: '\uE61F', oven: '\uE63E', serve: '\uE681' };

const MARKUP = `
<div class="stage"></div>
<div class="vign"></div>

<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <img class="emb" src="${HOME}emblem.webp" alt="">
    <h1 class="logo">Pumo <b>Pizzaiolo</b> <i>3D</i></h1>
    <p class="tag">Amasa, pinta la salsa, hornea en leña… ¡y busca la pizza perfecta!</p>
    <div class="modes" role="group" aria-label="Modo de juego">
      <button class="chip" data-mode="peques">\uE691 Peques</button>
      <button class="chip" data-mode="chef">\uE620 Chef</button>
    </div>
    <button class="btn go big" data-a="play">\uE675 Jugar jornada</button>
    <div class="row2">
      <button class="btn gold" data-a="free">\uE674 Cocina libre</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="best"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic"><span class="ball"></span><span class="hand h-drag">\uE648</span></div><p><b>Masa:</b> arrastra el dedo sobre la bola para estirarla. ¡Lánzala y atrápala!</p></li>
      <li><div class="pic"><span class="sauce-ic"></span><span class="hand h-spin">\uE682</span></div><p><b>Salsa:</b> pinta con el cucharón dando vueltas. ¡Sin salirte!</p></li>
      <li><div class="pic"><img src="${ICON('pepperoni')}" alt=""><img src="${ICON('queso')}" alt=""><span class="hand h-tap">\uE648</span></div><p><b>Ingredientes:</b> toca un bol o arrástralo a la pizza. Pon lo que pide el cliente.</p></li>
      <li><div class="pic"><span class="big-emo">\uE63E</span><span class="big-emo turn">\uE678</span></div><p><b>Horno:</b> el lado del fuego se dora antes. Gírala y sácala doradita.</p></li>
      <li><div class="pic"><span class="big-emo">\uE65E</span><span class="stars-ic">\uE68C\uE68C\uE68C</span></div><p><b>Servir:</b> desliza el dedo por el centro para cortar. ¡Gana estrellas!</p></li>
    </ol>
    <p class="keys">Teclado: <b>Espacio</b> listo / lanzar / atrapar · <b>← →</b> girar en el horno · <b>Esc</b> pausa</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="play">¡A cocinar!</button>
    </div>
  </div>
</section>

<section class="scr game" data-s="game">
  <header class="hud">
    <button class="hbtn" data-a="pause" aria-label="Pausa">\uE671</button>
    <ol class="steps5"></ol>
    <div class="hpill"><b class="score">0</b><small class="clock">0:00</small></div>
    <button class="hbtn mute" data-a="mute" aria-label="Sonido">\uE699</button>
  </header>
  <div class="order"></div>
  <div class="gauge"></div>
  <div class="hint"><span class="hand">\uE648</span></div>
  <div class="bottom">
    <div class="tip"></div>
    <div class="tray"></div>
    <div class="acts"></div>
  </div>
  <div class="banner"></div>
</section>

<div class="modal"><div class="card"></div></div>
<div class="fx"></div>
<div class="flash"></div>
`;

/**
 * Mounts Pumo Pizzaiolo 3D into root. nav.go(path) leaves for another route.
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
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const TAU = Math.PI * 2;

  // ---- Randomness: gameplay through rng(); visual scatter and effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  let rng = makeRng(SEED);
  const fx = makeRng(SEED * 7919 + 13);
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));

  // ---- Save ----
  const KEY = 'pumo.pumo_pizzaiolo.save';
  let SAVE = { v: 1, muted: false, mode: 'chef', best: { peques: 0, chef: 0 }, coins: 0, perfects: 0 };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) SAVE = { ...SAVE, ...s, best: { ...SAVE.best, ...(s.best || {}) } }; } catch (e) { /* no save */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }

  // ---- Sound (synthesized) ----
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v * tune.volume, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  let noiseBuf = null;
  function noise(d, v, freq, q = 1, type = 'bandpass', delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    if (!noiseBuf) { const n = a.sampleRate * 2; noiseBuf = a.createBuffer(1, n, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = fx() * 2 - 1; }
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(v * tune.volume, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d);
    s.connect(f).connect(g).connect(a.destination); s.start(t0, fx() * 1.5); s.stop(t0 + d + 0.02);
  }
  const sfx = {
    click: () => tone(660, 0.06, 'square', 0.08),
    squish: () => { noise(0.12, 0.12, 380, 2, 'lowpass'); tone(140 + fx() * 60, 0.1, 'sine', 0.12, 90); },
    whoosh: () => noise(0.45, 0.3, 900, 0.7),
    catch: () => { noise(0.1, 0.3, 500, 1, 'lowpass'); [660, 880, 1320].forEach((f, i) => tone(f, 0.14, 'triangle', 0.2, 0, i * 0.06)); },
    plop: () => { noise(0.25, 0.45, 260, 1, 'lowpass'); tone(110, 0.25, 'sine', 0.3, 60); },
    sauce: () => noise(0.09, 0.05, 700 + fx() * 300, 3),
    pop: () => tone(420 + fx() * 380, 0.09, 'triangle', 0.26, 1000 + fx() * 400),
    tap: () => tone(300 + fx() * 80, 0.05, 'sine', 0.2, 200),
    no: () => tone(200, 0.16, 'square', 0.1, 150),
    crackle: () => { noise(0.03 + fx() * 0.05, 0.12 + fx() * 0.25, 1800 + fx() * 2500, 4, 'bandpass'); },
    sizzle: () => noise(0.6, 0.05, 5200, 0.8, 'highpass'),
    slide: () => { noise(0.5, 0.25, 600, 0.8, 'lowpass'); },
    turn: () => { noise(0.2, 0.18, 900, 1.2); tone(220, 0.12, 'triangle', 0.1, 330); },
    slash: () => { noise(0.18, 0.35, 3000, 0.9, 'highpass'); tone(1400, 0.1, 'sine', 0.06, 700); },
    ding: () => { tone(1320, 0.5, 'sine', 0.25); tone(1760, 0.55, 'sine', 0.16, 0, 0.09); },
    warn: () => { tone(880, 0.12, 'square', 0.08); tone(660, 0.16, 'square', 0.08, 0, 0.13); },
    star: i => tone(880 * Math.pow(1.26, i), 0.25, 'triangle', 0.22),
    coin: () => { tone(988, 0.06, 'square', 0.08); tone(1319, 0.14, 'square', 0.08, 0, 0.05); },
    cheer: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.2, 0, i * 0.08)); noise(1.0, 0.16, 1500, 0.5, 'bandpass', 0.1); },
    meh: () => { tone(330, 0.2, 'triangle', 0.16, 0); tone(262, 0.3, 'triangle', 0.16, 0, 0.18); },
    shutter: () => { noise(0.05, 0.4, 4000, 1, 'highpass'); noise(0.07, 0.3, 2000, 1, 'highpass', 0.08); },
    box: () => { noise(0.12, 0.35, 300, 1, 'lowpass'); tone(160, 0.12, 'sine', 0.2, 90); },
  };
  function setMuted(m) {
    SAVE.muted = m; persist();
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), game: $('.game'), steps5: $('.steps5'), score: $('.score'), clock: $('.clock'), order: $('.order'),
    gauge: $('.gauge'), hint: $('.hint'), tip: $('.tip'), tray: $('.tray'), acts: $('.acts'), banner: $('.banner'),
    modal: $('.modal'), card: $('.card'), fxl: $('.fx'), flash: $('.flash'), best: $('.best'), bottom: $('.bottom'), hud: $('.hud'),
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
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'cv';
  E.stage.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a1630');
  scene.fog = new THREE.Fog('#3a2030', 16, 34);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);

  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose(); pmrem.dispose();
  track(envRT);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.32;

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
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

  // ---- Lights ----
  const hemi = new THREE.HemisphereLight('#ffe6c4', '#4a2c2a', 1.15);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0db', 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 22;
  key.shadow.camera.left = -4.2; key.shadow.camera.right = 4.2; key.shadow.camera.top = 4.2; key.shadow.camera.bottom = -4.2;
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#c9b8ff', 0.45);
  fill.position.set(-6, 4, 6); scene.add(fill);

  // =====================================================================================
  // Kitchen
  // =====================================================================================
  const W = new THREE.Vector3(0, 0, 0);       // work spot (masa, salsa, ingredientes)
  const OV = new THREE.Vector3(7, 0, -1.0);   // oven centre on the counter
  const SV = new THREE.Vector3(-5, 0, 0.1);   // serve board
  const kitchen = new THREE.Group(); scene.add(kitchen);

  // Marble counter, floured
  const marbleTex = canvasTex(2048, 420, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f3efe9'); gr.addColorStop(1, '#e6e0d8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const vr = makeRng(91);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${150 + vr() * 60},${140 + vr() * 50},${140 + vr() * 50},${vr() * 0.08})`; g.fillRect(vr() * w, vr() * h, 2 + vr() * 6, 2 + vr() * 6); }
    for (let k = 0; k < 16; k++) {
      let x = vr() * w, y = vr() * h, dir = (vr() - 0.5) * 0.9; g.beginPath(); g.moveTo(x, y);
      g.lineWidth = 0.8 + vr() * 1.6; g.strokeStyle = `rgba(${120 + vr() * 40},${115 + vr() * 30},${125 + vr() * 30},${0.1 + vr() * 0.16})`;
      for (let s = 0; s < 14; s++) { dir += (vr() - 0.5) * 0.5; const nx = x + Math.cos(dir) * 60, ny = y + Math.sin(dir) * 30; g.quadraticCurveTo((x + nx) / 2 + (vr() - 0.5) * 14, (y + ny) / 2 + (vr() - 0.5) * 14, nx, ny); x = nx; y = ny; }
      g.stroke();
    }
  });
  const counterMat = std('#ffffff', 0.32, { map: marbleTex, metalness: 0.02 });
  const counter = mesh(geo(new RoundedBoxGeometry(24, 0.34, 4.6, 2, 0.06)), counterMat, false, true);
  counter.position.set(2, -0.17, -0.1); kitchen.add(counter);
  const woodTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#7a4524'; g.fillRect(0, 0, w, h); const vr = makeRng(5);
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${40 + vr() * 40},${20 + vr() * 20},10,${0.15 + vr() * 0.25})`; g.lineWidth = 1 + vr() * 3; g.beginPath(); const y = vr() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (vr() - 0.5) * 20, w * 0.7, y + (vr() - 0.5) * 20, w, y + (vr() - 0.5) * 10); g.stroke(); }
  });
  const woodMat = std('#ffffff', 0.62, { map: woodTex });
  const cab = mesh(geo(new THREE.BoxGeometry(24, 3.2, 4.2)), std('#ffffff', 0.7, { map: canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#6a3a1f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#74421f' : '#6f3e1e'; g.fillRect(i * w / 12 + 4, 6, w / 12 - 8, h - 12); g.fillStyle = '#d9b06a'; g.fillRect(i * w / 12 + w / 24 - 10, 16, 20, 5); }
  }) }), false, true);
  cab.position.set(2, -1.95, -0.3); kitchen.add(cab);

  // Back wall with cream tiles, a PUMO-red band and the emblem
  const tileTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d6c6ae'; g.fillRect(0, 0, w, h);
    const vr = makeRng(3);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
      const x = c * 128 + (r % 2 ? 64 : 0), y = r * 64;
      for (const dx of [0, -512]) {
        const gr = g.createLinearGradient(0, y, 0, y + 60); const l = 238 + vr() * 12;
        gr.addColorStop(0, `rgb(${l},${l - 8},${l - 22})`); gr.addColorStop(1, `rgb(${l - 12},${l - 20},${l - 34})`);
        g.fillStyle = gr; g.beginPath(); g.roundRect(x + dx + 3, y + 3, 122, 58, 6); g.fill();
      }
    }
  }, [9, 4]);
  const wall = mesh(geo(new THREE.PlaneGeometry(36, 10)), std('#ffffff', 0.35, { map: tileTex }), false, true);
  wall.position.set(2, 3.6, -3.7); kitchen.add(wall);
  const band = mesh(geo(new THREE.BoxGeometry(36, 0.22, 0.08)), std('#e3173e', 0.45), false, true);
  band.position.set(2, 0.9, -3.62); kitchen.add(band);
  const emb = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.5, 1.5)), track(new THREE.MeshStandardMaterial({ map: imgTex(HOME + 'emblem.webp'), transparent: true, alphaTest: 0.3, roughness: 0.5 })));
  emb.position.set(2.6, 2.6, -3.64); kitchen.add(emb);
  const plank = mesh(geo(new THREE.BoxGeometry(5.2, 0.12, 0.5)), woodMat);
  plank.position.set(-1.2, 2.95, -3.45); kitchen.add(plank);
  // Jars on the shelf
  const glassMat = track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.08, transparent: true, opacity: 0.28, clearcoat: 1 }));
  const jarG = geo(new THREE.CylinderGeometry(0.26, 0.26, 0.7, 20)), fillG = geo(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 18)), lidG = geo(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20));
  ['#e8d9a8', '#c8321e', '#5a8f2e', '#f2e3c4', '#8a4dff'].forEach((c, i) => {
    const j = new THREE.Group(); j.position.set(-3.3 + i * 1.05, 3.36, -3.42);
    const fl = mesh(fillG, std(c, 0.8)); fl.position.y = -0.08;
    const lid = mesh(lidG, std(i % 2 ? '#e3173e' : '#ffcf2e', 0.4)); lid.position.y = 0.38;
    j.add(fl, new THREE.Mesh(jarG, glassMat), lid); kitchen.add(j);
  });
  // String lights
  const bulbMat = track(new THREE.MeshStandardMaterial({ color: '#fff2c0', emissive: '#ffcf6a', emissiveIntensity: 2.2 }));
  const bulbG = geo(new THREE.SphereGeometry(0.07, 10, 8));
  for (let i = 0; i < 22; i++) { const x = -9 + i * 1.05, b = new THREE.Mesh(bulbG, bulbMat); b.position.set(x, 4.55 - Math.abs(Math.sin(i * 0.6)) * 0.35, -3.5); kitchen.add(b); }

  // Flour dusting decal around the work spot
  const flourTex = canvasTex(256, 256, (g, w, h) => {
    const vr = makeRng(17);
    for (let i = 0; i < 2600; i++) { const a = vr() * TAU, r = Math.pow(vr(), 0.7) * 120; g.fillStyle = `rgba(255,255,255,${0.15 + vr() * 0.45})`; const s = 1 + vr() * 3; g.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, s, s); }
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 125); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const flourMat = track(new THREE.MeshStandardMaterial({ map: flourTex, transparent: true, depthWrite: false, roughness: 1 }));
  const flour = new THREE.Mesh(geo(new THREE.PlaneGeometry(3.6, 3.6)), flourMat);
  flour.rotation.x = -Math.PI / 2; flour.position.set(0, 0.004, 0); flour.receiveShadow = true; kitchen.add(flour);

  // Props: rolling pin, sauce bowl + ladle, basil pot, flour sack
  const pin = new THREE.Group();
  const pinBody = mesh(geo(new THREE.CylinderGeometry(0.13, 0.13, 1.5, 20)), std('#d8a86a', 0.55));
  const pinHG = geo(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 12));
  const ph1 = mesh(pinHG, woodMat), ph2 = mesh(pinHG, woodMat); ph1.position.y = 0.95; ph2.position.y = -0.95;
  pin.add(pinBody, ph1, ph2); pin.rotation.set(0, 0.5, Math.PI / 2); pin.position.set(-2.2, 0.13, 1.0); kitchen.add(pin);

  const bowlG = geo(new THREE.LatheGeometry([[0.0, 0.0], [0.4, 0.0], [0.5, 0.06], [0.62, 0.3], [0.66, 0.42], [0.62, 0.42], [0.56, 0.3], [0.46, 0.1], [0, 0.08]].map(p => new THREE.Vector2(p[0], p[1])), 28));
  const ceramic = std('#fff8ec', 0.25, { metalness: 0 });
  const sauceBowl = new THREE.Group(); sauceBowl.position.set(2.1, 0, 0.75);
  const sbw = mesh(bowlG, ceramic); const sauceTop = mesh(geo(new THREE.CircleGeometry(0.56, 24)), std('#b81f12', 0.25)); sauceTop.rotation.x = -Math.PI / 2; sauceTop.position.y = 0.32;
  sauceBowl.add(sbw, sauceTop); kitchen.add(sauceBowl);
  const steelMat = std('#d9dde3', 0.22, { metalness: 0.9 });
  const ladle = new THREE.Group();
  const ladleCup = mesh(geo(new THREE.SphereGeometry(0.17, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2)), steelMat);
  ladleCup.material.side = THREE.DoubleSide;
  const ladleSauce = mesh(geo(new THREE.CircleGeometry(0.15, 18)), std('#b81f12', 0.3)); ladleSauce.rotation.x = -Math.PI / 2; ladleSauce.position.y = -0.04;
  const ladleH = mesh(geo(new THREE.CylinderGeometry(0.022, 0.022, 1.4, 8)), steelMat); ladleH.position.set(0, 0.55, 0.42); ladleH.rotation.x = 0.7;
  ladle.add(ladleCup, ladleSauce, ladleH); ladle.position.set(2.1, 0.5, 0.75); ladle.rotation.y = -0.6; kitchen.add(ladle);

  const pot = new THREE.Group(); pot.position.set(1.9, 0, -1.75);
  const potM = mesh(geo(new THREE.CylinderGeometry(0.34, 0.26, 0.5, 18)), std('#c2562e', 0.8)); potM.position.y = 0.25; pot.add(potM);
  const leafG = geo(new THREE.SphereGeometry(0.16, 10, 8)); const leafM = std('#2f8a2f', 0.45);
  for (let i = 0; i < 9; i++) { const l = mesh(leafG, leafM); const a = i * 2.4; l.position.set(Math.cos(a) * 0.18, 0.6 + (i % 3) * 0.12, Math.sin(a) * 0.18); l.scale.set(1, 0.55, 0.7); l.rotation.set(fx(), a, 0.4); pot.add(l); }
  kitchen.add(pot);
  const sack = mesh(geo(new THREE.SphereGeometry(0.55, 18, 14)), std('#efe4cf', 0.95)); sack.scale.set(1, 1.2, 0.8); sack.position.set(-8.8, 0.55, -1.9); kitchen.add(sack);

  // Serve board + window with the customer
  const board = new THREE.Group(); board.position.copy(SV);
  const boardM = mesh(geo(new THREE.CylinderGeometry(1.32, 1.32, 0.09, 48)), woodMat); boardM.position.y = 0.045;
  const boardH = mesh(geo(new RoundedBoxGeometry(0.42, 0.09, 0.7, 2, 0.04)), woodMat); boardH.position.set(1.45, 0.045, 0.3); boardH.rotation.y = 0.35;
  board.add(boardM, boardH); kitchen.add(board);
  const skyTex = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5aa8ff'); gr.addColorStop(0.7, '#ffd9a8'); gr.addColorStop(1, '#ffb36b');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const vr = makeRng(8);
    for (let i = 0; i < 9; i++) { const bw = 40 + vr() * 50, bh = 60 + vr() * 110, x = i * 58 - 10; g.fillStyle = ['#8f6fd8', '#ff8a7a', '#f5b04a', '#7ec8a5'][i % 4]; g.fillRect(x, h - bh, bw, bh); g.fillStyle = 'rgba(255,248,236,.7)'; for (let y = h - bh + 10; y < h - 10; y += 22) for (let xx = x + 8; xx < x + bw - 10; xx += 16) g.fillRect(xx, y, 8, 10); }
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(60 + i * 130, 40 + (i % 2) * 20, 40, 14, 0, 0, TAU); g.fill(); }
  });
  const sky = new THREE.Mesh(geo(new THREE.PlaneGeometry(3.1, 2.3)), track(new THREE.MeshBasicMaterial({ map: skyTex })));
  sky.position.set(SV.x, 2.15, -3.66); kitchen.add(sky);
  const custMat = track(new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.25, roughness: 0.6, side: THREE.DoubleSide }));
  const cust = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.5, 1.5)), custMat);
  cust.position.set(SV.x, 1.7, -3.6); cust.visible = false; kitchen.add(cust);
  const frameM = std('#fff8ec', 0.5);
  [[3.4, 0.18, 0, 3.35], [3.4, 0.28, 0, 0.95], [0.2, 2.6, -1.62, 2.15], [0.2, 2.6, 1.62, 2.15]].forEach(([w, h, x, y]) => {
    const f = mesh(geo(new THREE.BoxGeometry(w, h, 0.35)), frameM); f.position.set(SV.x + x, y, -3.5); kitchen.add(f);
  });
  const awnTex = canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff8ec' : '#e3173e'; g.fillRect(i * 32, 0, 32, h); } });
  const awn = mesh(geo(new THREE.CylinderGeometry(0.6, 0.6, 3.8, 24, 1, true, Math.PI, Math.PI / 2)), std('#ffffff', 0.7, { map: awnTex, side: THREE.DoubleSide }));
  awn.rotation.z = Math.PI / 2; awn.position.set(SV.x, 3.45, -3.45); kitchen.add(awn);

  // =====================================================================================
  // Wood-fired oven
  // =====================================================================================
  const oven = new THREE.Group(); oven.position.copy(OV); scene.add(oven);
  const brickDraw = (g, w, h) => {
    g.fillStyle = '#c9b49a'; g.fillRect(0, 0, w, h); const vr = makeRng(21);
    const bh = h / 8, bw = w / 4;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0), y = r * bh;
      const R = 150 + vr() * 50, G2 = 62 + vr() * 30, B = 40 + vr() * 20;
      g.fillStyle = `rgb(${R},${G2},${B})`; g.beginPath(); g.roundRect(x + 3, y + 3, bw - 6, bh - 6, 4); g.fill();
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 3, y + bh - 9, bw - 6, 5);
      g.fillStyle = 'rgba(255,220,180,.12)'; g.fillRect(x + 5, y + 4, bw - 12, 4);
    }
  };
  const brickTex = canvasTex(256, 256, brickDraw, [6, 2]);
  const brickTex2 = canvasTex(256, 256, brickDraw, [0.55, 0.7]);
  const brickMat = std('#ffffff', 0.85, { map: brickTex });
  const brickMat2 = std('#ffffff', 0.85, { map: brickTex2 });
  const sootMat = track(new THREE.MeshStandardMaterial({ color: '#2b1a14', roughness: 1, emissive: '#ff5a1a', emissiveIntensity: 0.12, side: THREE.BackSide }));
  // Dome cut by a vertical plane at the front: a wide mouth you can look into from above
  const BASE = 0.26, DR = 2.5, DSY = 0.72, CZ = 0.75;
  renderer.localClippingEnabled = true;
  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), OV.z + CZ);
  brickMat.clippingPlanes = [cut]; sootMat.clippingPlanes = [cut]; brickMat.clipShadows = true;
  const ovBase = mesh(geo(new RoundedBoxGeometry(5.5, BASE, 5.3, 2, 0.05)), brickMat2); ovBase.position.y = BASE / 2; oven.add(ovBase);
  const domeG = geo(new THREE.SphereGeometry(DR, 48, 16, 0, TAU, 0, Math.PI / 2));
  const dome = mesh(domeG, brickMat); dome.scale.y = DSY; dome.position.y = BASE; oven.add(dome);
  const domeIn = new THREE.Mesh(domeG, sootMat); domeIn.scale.set(0.98, DSY * 0.98, 0.98); domeIn.position.y = BASE; oven.add(domeIn);
  const ovFloor = mesh(geo(new THREE.CylinderGeometry(DR - 0.05, DR - 0.05, 0.04, 48)), std('#6b4b3a', 0.95, { map: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7a5a46'; g.fillRect(0, 0, w, h); const vr = makeRng(44);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${30 + vr() * 40},${20 + vr() * 20},${15},${vr() * 0.18})`; g.beginPath(); g.arc(vr() * w, vr() * h, 0.5 + vr() * 2.5, 0, TAU); g.fill(); }
  }), emissive: '#ff6a20', emissiveIntensity: 0.08 }), false, false);
  ovFloor.position.y = BASE + 0.02; oven.add(ovFloor);
  const HW = Math.sqrt(DR * DR - CZ * CZ);
  const arch = mesh(geo(new THREE.TorusGeometry(HW, 0.2, 10, 40, Math.PI)), brickMat2);
  arch.scale.y = DSY; arch.position.set(0, BASE, CZ); oven.add(arch);
  // Enamel plate on the crown of the arch.
  const plateMap = canvasTex(512, 144, (g, w, h) => {
    const enamel = g.createLinearGradient(0, 0, 0, h);
    enamel.addColorStop(0, '#ff5360'); enamel.addColorStop(0.48, '#cc1231'); enamel.addColorStop(1, '#850e20');
    g.fillStyle = enamel; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffdc98'; g.lineWidth = 6; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = '#fff7df'; g.font = '900 118px Arial, PumoIcons, sans-serif'; g.textAlign = 'center';
    g.fillText('PUMO', w / 2, 114);
    for (const x of [34, w - 34]) {
      g.fillStyle = '#e4bc79'; g.beginPath(); g.arc(x, h / 2, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#664227'; g.fillRect(x - 7, h / 2 - 2, 14, 4);
    }
  });
  const plate = mesh(geo(new RoundedBoxGeometry(1.52, 0.43, 0.09, 3, 0.04)),
    std('#ffffff', 0.38, { map: plateMap, emissiveMap: plateMap, emissive: '#ffffff', emissiveIntensity: 0.24 }));
  plate.position.set(0, BASE + HW * DSY + 0.04, CZ + 0.24);
  plate.rotation.x = -0.38;
  oven.add(plate);
  const chim = mesh(geo(new THREE.CylinderGeometry(0.26, 0.3, 1.5, 16)), std('#3b302c', 0.5, { metalness: 0.4 })); chim.position.set(0, BASE + 2.05, -0.6); oven.add(chim);
  // Fire: logs, flames, embers, light
  const FIRE = new THREE.Vector3(-1.72, BASE + 0.04, -0.3); // local: left side, visible from the mouth
  const logM = track(new THREE.MeshStandardMaterial({ color: '#3a2216', roughness: 0.9, emissive: '#ff4a10', emissiveIntensity: 0.6 }));
  const logG = geo(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 10));
  [[0, 0.1, 0, Math.PI / 2 + 0.3], [0.12, 0.1, 0.05, Math.PI / 2 - 0.35], [-0.05, 0.25, 0.0, Math.PI / 2 + 1.2]].forEach(([x, y, z, r]) => { const l = mesh(logG, logM); l.rotation.set(0, r, Math.PI / 2); l.position.set(FIRE.x + x, FIRE.y + y, FIRE.z + z); oven.add(l); });
  const flameTex = canvasTex(64, 128, (g, w, h) => {
    const gr = g.createRadialGradient(32, 96, 2, 32, 84, 60); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,200,80,.95)'); gr.addColorStop(0.55, 'rgba(255,100,20,.6)'); gr.addColorStop(1, 'rgba(255,40,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(58, 50, 64, 90, 32, 126); g.bezierCurveTo(0, 90, 6, 50, 32, 2); g.fill();
  });
  const flames = [];
  for (let i = 0; i < 6; i++) {
    const sm = track(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: i % 2 ? '#ffb347' : '#ff7a2a' }));
    const s = new THREE.Sprite(sm); s.userData = { x: FIRE.x + (i % 3 - 1) * 0.13, z: FIRE.z + (i - 2.5) * 0.16, ph: i * 1.7, s: 0.75 + (i % 3) * 0.2 };
    oven.add(s); flames.push(s);
  }
  const fireLight = new THREE.PointLight('#ff7f30', 30, 9, 2);
  fireLight.position.set(FIRE.x + 0.3, FIRE.y + 0.75, FIRE.z + 0.2); oven.add(fireLight);
  const dotTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const EMB_N = 50;
  const embGeo = geo(new THREE.BufferGeometry()); const embPos = new Float32Array(EMB_N * 3); const embLife = new Float32Array(EMB_N);
  embGeo.setAttribute('position', new THREE.BufferAttribute(embPos, 3));
  for (let i = 0; i < EMB_N; i++) embLife[i] = fx();
  const embers = new THREE.Points(embGeo, track(new THREE.PointsMaterial({ map: dotTex, color: '#ffae4a', size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  embers.frustumCulled = false; oven.add(embers);

  // Puffs (flour, smoke) — one sprite pool
  const smokeTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const puffs = [];
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })));
    s.visible = false; scene.add(s); puffs.push({ s, life: 0, max: 1, v: new THREE.Vector3(), grow: 1 });
  }
  /** Spawns a soft puff (flour or smoke) at a world position. */
  function puff(p, color, size = 0.4, life = 1.2, vy = 0.6, spread = 0.4) {
    const q = puffs.find(q => q.life <= 0); if (!q) return;
    q.s.position.copy(p); q.s.material.color.set(color); q.s.visible = true; q.life = q.max = life; q.grow = size;
    q.v.set((fx() - 0.5) * spread, vy * (0.6 + fx() * 0.6), (fx() - 0.5) * spread); q.s.scale.setScalar(size * 0.5);
  }

  // Peel (pizza shovel)
  const peel = new THREE.Group();
  const peelBlade = mesh(geo(new THREE.CylinderGeometry(1.18, 1.18, 0.03, 40)), std('#e0b77e', 0.7, { map: woodTex }));
  const peelHandle = mesh(geo(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 10)), woodMat);
  peelHandle.rotation.x = Math.PI / 2; peelHandle.position.set(0, 0.02, 2.7);
  peel.add(peelBlade, peelHandle); peel.visible = false; scene.add(peel);

  // Pizza box
  const boxTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f0e2c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3173e'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#e3173e'; g.font = 'bold 54px Arial Rounded MT Bold, Trebuchet MS, PumoIcons, sans-serif'; g.textAlign = 'center'; g.fillText('PUMO', w / 2, h / 2 + 18); g.font = 'bold 22px Trebuchet MS, PumoIcons, sans-serif'; g.fillStyle = '#5f1fc2'; g.fillText('PIZZA', w / 2, h / 2 + 50); });
  const cardMat = std('#e9d7b6', 0.85);
  const pbox = new THREE.Group(); pbox.visible = false; scene.add(pbox);
  const boxBase = mesh(geo(new THREE.BoxGeometry(2.5, 0.06, 2.5)), cardMat); boxBase.position.y = 0.03; pbox.add(boxBase);
  [[0, 1.25, 2.5, 0.06], [0, -1.25, 2.5, 0.06], [1.25, 0, 0.06, 2.5], [-1.25, 0, 0.06, 2.5]].forEach(([x, z, w, d]) => { const s = mesh(geo(new THREE.BoxGeometry(w, 0.3, d)), cardMat); s.position.set(x, 0.15, z); pbox.add(s); });
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.3, -1.25); pbox.add(lidPivot);
  const lid = mesh(geo(new THREE.BoxGeometry(2.52, 0.05, 2.52)), [cardMat, cardMat, std('#ffffff', 0.8, { map: boxTex }), cardMat, cardMat, cardMat]);
  lid.position.set(0, 0, 1.26); lidPivot.add(lid);

  // =====================================================================================
  // Pumo, the chef
  // =====================================================================================
  const pumo = new THREE.Group(); scene.add(pumo);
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
  const pumoState = { mood: 'happy', moodT: 0, hop: 0, cheer: 0, x: 0, z: -2.55, tx: 0, look: new THREE.Vector3(0, 0, 0), blink: 2, worry: 0, talk: 0 };
  pumo.position.set(0, 0.55, -2.55);
  /** Sets Pumo's face for a while: happy, wow, worried, sad. */
  function mood(m, secs = 2.5) { pumoState.mood = m; pumoState.moodT = secs; }
  function hop(n = 1) { pumoState.hop = Math.max(pumoState.hop, n); }
  function cheer(secs = 2) { pumoState.cheer = secs; mood('wow', secs); hop(1); }

  // =====================================================================================
  // The pizza: deforming dough mesh + painted surface texture + toppings
  // =====================================================================================
  const SECT = 64, RINGS = 16, K = 16, UVR = 1.45, SC = 512, GN = 58;
  const pizza = new THREE.Group(); scene.add(pizza);
  const D = { R: new Float32Array(SECT), holes: [], bake: new Float32Array(K), spring: 0, meanR: 0.36, flat: 0, dirty: true, cuts: [] };
  const NV = 1 + RINGS * SECT + SECT;
  const dPos = new Float32Array(NV * 3), dUv = new Float32Array(NV * 2), dCol = new Float32Array(NV * 3), dNoise = new Float32Array(NV);
  for (let i = 0; i < NV; i++) dNoise[i] = fx() * 2 - 1;
  const dIdx = [];
  const vi = (i, j) => 1 + (i - 1) * SECT + (j % SECT); // ring i (1..RINGS), sector j
  for (let j = 0; j < SECT; j++) dIdx.push(0, vi(1, j), vi(1, j + 1));
  for (let i = 1; i < RINGS; i++) for (let j = 0; j < SECT; j++) { const a = vi(i, j), b = vi(i, j + 1), c = vi(i + 1, j), d = vi(i + 1, j + 1); dIdx.push(a, c, b, b, c, d); }
  const sk = j => 1 + RINGS * SECT + (j % SECT);
  for (let j = 0; j < SECT; j++) { const e = vi(RINGS, j), e1 = vi(RINGS, j + 1); dIdx.push(e, sk(j), e1, e1, sk(j), sk(j + 1)); }
  const doughGeo = geo(new THREE.BufferGeometry());
  doughGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  doughGeo.setAttribute('uv', new THREE.BufferAttribute(dUv, 2));
  doughGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  doughGeo.setIndex(dIdx);
  // Surface layers
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = SC; return c; };
  const baseC = mk(), sauceC = mk(), cheeseC = mk(), surfC = mk();
  const bctx = baseC.getContext('2d'), sctx = sauceC.getContext('2d'), cctx = cheeseC.getContext('2d'), uctx = surfC.getContext('2d');
  {
    bctx.fillStyle = '#f2dfb6'; bctx.fillRect(0, 0, SC, SC); const vr = makeRng(77);
    for (let i = 0; i < 2400; i++) { const l = vr(); bctx.fillStyle = l < 0.5 ? `rgba(255,255,255,${0.2 + vr() * 0.4})` : `rgba(${190 + vr() * 30},${150 + vr() * 30},${100},${0.08 + vr() * 0.12})`; const s = 1 + vr() * 3.5; bctx.fillRect(vr() * SC, vr() * SC, s, s); }
    for (let i = 0; i < 40; i++) { bctx.fillStyle = 'rgba(214,176,120,.12)'; bctx.beginPath(); bctx.ellipse(vr() * SC, vr() * SC, 6 + vr() * 20, 4 + vr() * 12, vr() * 3, 0, TAU); bctx.fill(); }
  }
  const surfTex = track(new THREE.CanvasTexture(surfC)); surfTex.colorSpace = THREE.SRGBColorSpace; surfTex.anisotropy = 4;
  const doughMat = track(new THREE.MeshStandardMaterial({ map: surfTex, vertexColors: true, roughness: 0.78, alphaTest: 0.5, side: THREE.DoubleSide }));
  const dough = mesh(doughGeo, doughMat); dough.frustumCulled = false; pizza.add(dough);
  const tops = new THREE.Group(); pizza.add(tops);
  const toPx = v => (v / (2 * UVR) + 0.5) * SC;
  let surfDirty = true;
  /** Composites the surface layers into the dough texture. */
  function compose() {
    uctx.globalCompositeOperation = 'source-over';
    uctx.drawImage(baseC, 0, 0); uctx.drawImage(sauceC, 0, 0); uctx.drawImage(cheeseC, 0, 0);
    uctx.strokeStyle = 'rgba(70,35,15,.8)'; uctx.lineWidth = 4; uctx.lineCap = 'round';
    for (const c of D.cuts) { uctx.beginPath(); uctx.moveTo(toPx(c.x1), toPx(c.z1)); uctx.lineTo(toPx(c.x2), toPx(c.z2)); uctx.stroke(); }
    for (const h of D.holes) { uctx.fillStyle = 'rgba(150,100,50,.8)'; uctx.beginPath(); uctx.arc(toPx(h.x), toPx(h.z), h.r / (2 * UVR) * SC * 1.35, 0, TAU); uctx.fill(); }
    uctx.globalCompositeOperation = 'destination-out';
    for (const h of D.holes) { uctx.beginPath(); uctx.arc(toPx(h.x), toPx(h.z), h.r / (2 * UVR) * SC, 0, TAU); uctx.fill(); }
    uctx.globalCompositeOperation = 'source-over';
    surfTex.needsUpdate = true; surfDirty = false;
  }
  const angOf = (x, z) => { let a = Math.atan2(-z, x); if (a < 0) a += TAU; return a; };
  /** Dough radius in the direction of local angle a. */
  function radAt(a) { const f = ((a % TAU + TAU) % TAU) / TAU * SECT, i = Math.floor(f), t = f - i; return lerp(D.R[i % SECT], D.R[(i + 1) % SECT], t); }
  function bakeAt(a) { const f = ((a % TAU + TAU) % TAU) / TAU * K - 0.5, i = Math.floor(f), t = f - i; return lerp(D.bake[(i + K) % K], D.bake[(i + 1 + K) % K], t); }
  /** Dough height at radial fraction t (0 centre, 1 edge). */
  function hAt(t) {
    const ball = 0.3 * Math.sqrt(Math.max(0, 1 - t * t));
    const thin = 0.034 / Math.max(0.7, D.meanR);
    const crust = (0.062 + 0.04 * D.spring) * Math.exp(-Math.pow((t - 0.915) / 0.075, 2));
    return lerp(ball, thin + crust, D.flat);
  }
  /** Height of the dough top under local point (x, z); -1 when off the dough. */
  function surfH(x, z) { const r = Math.hypot(x, z), R = radAt(angOf(x, z)); if (r > R) return -1; return hAt(r / R); }
  const cRaw = new THREE.Color('#ffffff'), cGold = new THREE.Color('#f0b25e'), cBrown = new THREE.Color('#a8622c'), cBurnt = new THREE.Color('#3a2418'), tmpC = new THREE.Color();
  /** Raw → golden → brown → burnt colour multiplier. */
  function bakeColor(d, out) {
    const lo = tune.golden_lo, hi = tune.golden_hi, bu = tune.burnt_at;
    if (d < lo) out.copy(cRaw).lerp(cGold, smooth(0.05, lo, d));
    else if (d < hi) out.copy(cGold).lerp(cBrown, (d - lo) / (hi - lo) * 0.35);
    else out.copy(cGold).lerp(cBrown, 0.35).lerp(cBurnt, smooth(hi, bu + 0.05, d));
    return out;
  }
  /** Rebuilds dough vertices (shape) and vertex colours (bake). */
  function doughUpdate() {
    let s = 0; for (let j = 0; j < SECT; j++) s += D.R[j]; D.meanR = s / SECT;
    D.flat = smooth(tune.dough_start * 1.02, tune.dough_target * 0.72, D.meanR);
    let avg = 0; for (let k = 0; k < K; k++) avg += D.bake[k]; avg /= K;
    // centre
    const hc = hAt(0); dPos[0] = 0; dPos[1] = hc; dPos[2] = 0; dUv[0] = 0.5; dUv[1] = 0.5;
    bakeColor(avg * 0.55, tmpC); dCol[0] = tmpC.r; dCol[1] = tmpC.g; dCol[2] = tmpC.b;
    for (let j = 0; j < SECT; j++) {
      const a = j / SECT * TAU, ca = Math.cos(a), sa = Math.sin(a), R = D.R[j], bk = bakeAt(a);
      for (let i = 1; i <= RINGS; i++) {
        const t = i / RINGS, r = t * R, v = vi(i, j), x = r * ca, z = -r * sa;
        dPos[v * 3] = x; dPos[v * 3 + 1] = hAt(t) + dNoise[v] * 0.005 * D.flat * smooth(0.2, 0.55, t) * (t < 0.97 ? 1 : 0.3); dPos[v * 3 + 2] = z;
        dUv[v * 2] = x / (2 * UVR) + 0.5; dUv[v * 2 + 1] = 0.5 - z / (2 * UVR);
        bakeColor(bk * (0.5 + 0.5 * smooth(0.62, 0.95, t)) + dNoise[v] * 0.025 * bk, tmpC);
        dCol[v * 3] = tmpC.r; dCol[v * 3 + 1] = tmpC.g; dCol[v * 3 + 2] = tmpC.b;
      }
      const e = vi(RINGS, j), b = sk(j);
      dPos[b * 3] = dPos[e * 3] * 1.005; dPos[b * 3 + 1] = 0.002; dPos[b * 3 + 2] = dPos[e * 3 + 2] * 1.005;
      dUv[b * 2] = dUv[e * 2]; dUv[b * 2 + 1] = dUv[e * 2 + 1];
      bakeColor(bk * 1.05, tmpC); dCol[b * 3] = tmpC.r; dCol[b * 3 + 1] = tmpC.g; dCol[b * 3 + 2] = tmpC.b;
    }
    doughGeo.attributes.position.needsUpdate = true; doughGeo.attributes.uv.needsUpdate = true; doughGeo.attributes.color.needsUpdate = true;
    doughGeo.computeVertexNormals();
    D.dirty = false;
  }

  // ---- Sauce painting (canvas + coverage grid) ----
  const sGrid = new Float32Array(GN * GN);
  const sauce = { inCells: 0, covered: 0, spill: 0, spilled: new Uint8Array(GN * GN) };
  /** Fraction of the inner dough covered with sauce. */
  function sauceStats() {
    let inC = 0, cov = 0; const edge = tune.sauce_edge * 0.97;
    for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
      const x = (gx + 0.5) / GN * 2 * UVR - UVR, z = (gy + 0.5) / GN * 2 * UVR - UVR, r = Math.hypot(x, z);
      if (r < radAt(angOf(x, z)) * edge) { inC++; if (sGrid[gy * GN + gx] >= 0.55) cov++; }
    }
    sauce.inCells = inC; sauce.covered = cov;
    return inC ? cov / inC : 0;
  }
  /** One ladle dab of sauce at local (x, z). */
  function sauceDab(x, z, rad) {
    const cx = toPx(x), cy = toPx(z), pr = rad / (2 * UVR) * SC;
    const gr = sctx.createRadialGradient(cx, cy, 0, cx, cy, pr);
    const rr = 168 + fx() * 40, gg = 18 + fx() * 22;
    gr.addColorStop(0, `rgba(${rr},${gg},14,.5)`); gr.addColorStop(0.6, `rgba(${rr - 14},${gg - 4},12,.4)`); gr.addColorStop(1, 'rgba(150,20,10,0)');
    sctx.fillStyle = gr; sctx.beginPath(); sctx.arc(cx, cy, pr, 0, TAU); sctx.fill();
    if (fx() < 0.5) { sctx.fillStyle = fx() < 0.5 ? `rgba(${110 + fx() * 40},14,8,.35)` : 'rgba(255,140,110,.25)'; sctx.beginPath(); sctx.arc(cx + (fx() - 0.5) * pr, cy + (fx() - 0.5) * pr, 1 + fx() * 2.5, 0, TAU); sctx.fill(); }
    if (fx() < 0.2) { sctx.fillStyle = 'rgba(70,120,40,.6)'; sctx.fillRect(cx + (fx() - 0.5) * pr, cy + (fx() - 0.5) * pr, 2, 1.5); } // oregano
    const g0 = Math.floor((x - rad + UVR) / (2 * UVR) * GN), g1 = Math.ceil((x + rad + UVR) / (2 * UVR) * GN);
    const h0 = Math.floor((z - rad + UVR) / (2 * UVR) * GN), h1 = Math.ceil((z + rad + UVR) / (2 * UVR) * GN);
    let spillNew = 0;
    for (let gy = Math.max(0, h0); gy < Math.min(GN, h1); gy++) for (let gx = Math.max(0, g0); gx < Math.min(GN, g1); gx++) {
      const px = (gx + 0.5) / GN * 2 * UVR - UVR, pz = (gy + 0.5) / GN * 2 * UVR - UVR, d = Math.hypot(px - x, pz - z);
      if (d > rad) continue;
      const k = gy * GN + gx; sGrid[k] += 0.28 * (1 - d / rad * 0.6);
      const r = Math.hypot(px, pz), R = radAt(angOf(px, pz));
      if (r > R * (tune.sauce_edge + 0.06) && sGrid[k] > 0.3 && !sauce.spilled[k]) { sauce.spilled[k] = 1; sauce.spill++; spillNew++; }
    }
    surfDirty = true;
    return spillNew;
  }

  // ---- Toppings: shared geometry & materials, one factory per ingredient ----
  function discTex(draw) { return canvasTex(128, 128, draw); }
  const TM = {
    pepperoni: std('#ffffff', 0.42, { map: discTex((g) => { g.fillStyle = '#a8201a'; g.fillRect(0, 0, 128, 128); const vr = makeRng(2); for (let i = 0; i < 40; i++) { g.fillStyle = vr() < 0.5 ? 'rgba(240,150,130,.6)' : 'rgba(90,10,8,.5)'; g.beginPath(); g.arc(vr() * 128, vr() * 128, 2 + vr() * 5, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(70,8,6,.7)'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 59, 0, TAU); g.stroke(); }) }),
    tomate: std('#ffffff', 0.3, { map: discTex((g) => { g.fillStyle = '#c91e16'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e8473a'; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.fill(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; g.fillStyle = '#f58a6a'; g.beginPath(); g.ellipse(64 + Math.cos(a) * 26, 64 + Math.sin(a) * 26, 18, 12, a, 0, TAU); g.fill(); g.fillStyle = '#ffe27a'; for (let s = 0; s < 3; s++) { g.beginPath(); g.ellipse(64 + Math.cos(a) * (20 + s * 6), 64 + Math.sin(a) * (20 + s * 6), 3, 2, a, 0, TAU); g.fill(); } } g.fillStyle = '#d83a2e'; g.beginPath(); g.arc(64, 64, 10, 0, TAU); g.fill(); }) }),
    champinon: std('#e2cdb0', 0.7), albahaca: std('#2e8b2e', 0.38), aceituna_negra: std('#1d1a22', 0.25), jamon: std('#f29aa2', 0.55),
    pina: std('#f6cf3e', 0.45), pimiento_verde: std('#2f9a35', 0.25), pimiento_rojo: std('#d42c22', 0.25), cebolla: std('#ead0ef', 0.4),
    bacon: std('#ffffff', 0.5, { map: canvasTex(128, 32, (g) => { const c = ['#b5392f', '#f3c9b7', '#9c2c24', '#f0b6a2', '#b5392f']; c.forEach((k, i) => { g.fillStyle = k; g.fillRect(0, i * 6.4, 128, 6.4); }); }) }),
    huevo: std('#fbfaf6', 0.3), yolk: std('#ffb21a', 0.2), atun: std('#c9a084', 0.7), chile: std('#e01d1d', 0.22), stem: std('#3d7a1d', 0.5),
    roquefort: std('#ffffff', 0.75, { map: discTex((g) => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 128, 128); const vr = makeRng(6); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${60 + vr() * 40},${110 + vr() * 40},${120 + vr() * 40},.7)`; g.beginPath(); g.arc(vr() * 128, vr() * 128, 1 + vr() * 4, 0, TAU); g.fill(); } }) }),
    queso: std('#fff0b0', 0.55),
  };
  const mushShape = new THREE.Shape(); mushShape.moveTo(-0.04, -0.1); mushShape.lineTo(0.04, -0.1); mushShape.lineTo(0.045, 0); mushShape.absarc(0, 0.01, 0.13, 0, Math.PI, false); mushShape.lineTo(-0.045, 0); mushShape.lineTo(-0.04, -0.1);
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, -0.12); leafShape.quadraticCurveTo(0.11, -0.02, 0, 0.13); leafShape.quadraticCurveTo(-0.11, -0.02, 0, -0.12);
  const pinaShape = new THREE.Shape(); pinaShape.moveTo(-0.09, -0.05); pinaShape.lineTo(0.09, -0.05); pinaShape.lineTo(0.05, 0.06); pinaShape.lineTo(-0.05, 0.06); pinaShape.lineTo(-0.09, -0.05);
  const ex = (sh, d) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return geo(g); };
  const baconGeo = (() => { const g = new THREE.BoxGeometry(0.3, 0.018, 0.08, 10, 1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 32) * 0.014); g.computeVertexNormals(); return geo(g); })();
  const TG = {
    pepperoni: geo(new THREE.CylinderGeometry(0.125, 0.125, 0.026, 22)), tomate: geo(new THREE.CylinderGeometry(0.135, 0.135, 0.024, 22)),
    champinon: ex(mushShape, 0.018), albahaca: ex(leafShape, 0.006), aceituna_negra: geo(new THREE.TorusGeometry(0.052, 0.026, 8, 16)),
    jamon: geo(new RoundedBoxGeometry(0.2, 0.022, 0.16, 2, 0.01)), pina: ex(pinaShape, 0.045),
    pim: geo(new THREE.TorusGeometry(0.085, 0.022, 6, 14, Math.PI * 1.25)), cebolla: geo(new THREE.TorusGeometry(0.095, 0.012, 6, 20, Math.PI * 1.5)),
    bacon: baconGeo, huevo: geo(new THREE.CylinderGeometry(0.16, 0.17, 0.02, 20)), yolk: geo(new THREE.SphereGeometry(0.07, 14, 8, 0, TAU, 0, Math.PI / 2)),
    atun: geo(new THREE.DodecahedronGeometry(0.05)), chile: geo(new THREE.CapsuleGeometry(0.028, 0.13, 4, 8)), stem: geo(new THREE.CylinderGeometry(0.01, 0.012, 0.05, 6)),
    roquefort: geo(new RoundedBoxGeometry(0.075, 0.06, 0.075, 1, 0.012)), shred: geo(new THREE.BoxGeometry(0.15, 0.018, 0.03)),
  };
  /** One 3D piece of an ingredient (lying flat, origin at its bottom). */
  function makePiece(id) {
    let o, h = 0.013;
    const m = (g, mat) => mesh(g, mat, true, false);
    switch (id) {
      case 'pepperoni': o = m(TG.pepperoni, TM.pepperoni); break;
      case 'tomate': o = m(TG.tomate, TM.tomate); break;
      case 'champinon': o = m(TG.champinon, TM.champinon); h = 0; break;
      case 'albahaca': o = m(TG.albahaca, TM.albahaca); h = 0; break;
      case 'aceituna_negra': o = m(TG.aceituna_negra, TM.aceituna_negra); o.rotation.x = Math.PI / 2; h = 0.026; break;
      case 'jamon': o = m(TG.jamon, TM.jamon); h = 0.011; break;
      case 'pina': o = m(TG.pina, TM.pina); h = 0; break;
      case 'pimiento_verde': case 'pimiento_rojo': o = m(TG.pim, TM[id]); o.rotation.x = Math.PI / 2; h = 0.022; break;
      case 'cebolla': o = m(TG.cebolla, TM.cebolla); o.rotation.x = Math.PI / 2; h = 0.012; break;
      case 'bacon': o = m(TG.bacon, TM.bacon); h = 0.02; break;
      case 'huevo': { o = new THREE.Group(); const w = m(TG.huevo, TM.huevo); const y = m(TG.yolk, TM.yolk); y.position.y = 0.01; o.add(w, y); h = 0.01; break; }
      case 'atun': o = m(TG.atun, TM.atun); o.scale.set(1, 0.55, 1.2); h = 0.025; break;
      case 'chile': { o = new THREE.Group(); const c = m(TG.chile, TM.chile); c.rotation.z = Math.PI / 2; const s = m(TG.stem, TM.stem); s.rotation.z = Math.PI / 2; s.position.x = 0.11; o.add(c, s); h = 0.028; break; }
      case 'roquefort': o = m(TG.roquefort, TM.roquefort); h = 0.03; break;
      default: o = m(TG.shred, TM.queso); h = 0.008;
    }
    const g = new THREE.Group(); o.position.y += h; g.add(o); return g;
  }

  // ---- Pieces on the pizza (with a tiny drop / bounce / settle simulation) ----
  let pieces = [];
  const isCheese = id => id === 'queso' || id === 'roquefort';
  /** Drops one unit of an ingredient at local (x, z). Returns false when refused. */
  let unitSeq = 0;
  function dropUnit(id, x, z, outside) {
    const list = [], unit = ++unitSeq;
    if (isCheese(id)) {
      const n = tune.shreds_per_handful;
      for (let i = 0; i < n; i++) {
        const a = fx() * TAU, r = Math.sqrt(fx()) * 0.42;
        let px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        const R = radAt(angOf(px, pz)) * 0.86, rr = Math.hypot(px, pz); if (!outside && rr > R) { px *= R / rr; pz *= R / rr; }
        list.push(spawnPiece(id === 'queso' ? 'shred' : 'roquefort', px, pz, i * 0.025, id));
      }
    } else list.push(spawnPiece(id, x, z, 0, id));
    for (const p of list) p.unit = unit;
    return list;
  }
  function spawnPiece(kind, x, z, delay, unitId, unit = ++unitSeq) {
    const o = makePiece(kind === 'shred' ? 'queso' : kind);
    const p = { o, kind, id: unitId, unit, x, z, y: tune.drop_height + fx() * 0.2, vy: 0, delay, landed: false, tx: (fx() - 0.5) * 2.4, tz: (fx() - 0.5) * 2.4, yaw: fx() * TAU, out: surfH(x, z) < 0, life: 1, melt: 0, painted: false };
    o.position.set(x, p.y, z); o.rotation.set(p.tx, p.yaw, p.tz); o.visible = delay <= 0; tops.add(o);
    pieces.push(p); return p;
  }
  /** Removes a piece mesh (shared geometry, nothing to dispose). */
  function killPiece(p) { tops.remove(p.o); }
  function piecesUpdate(dt) {
    const g = tune.gravity, bo = tune.bounce;
    for (const p of pieces) {
      if (p.delay > 0) { p.delay -= dt; if (p.delay <= 0) p.o.visible = true; else continue; }
      if (p.landed && !p.out) continue;
      if (p.landed && p.out) { p.life -= dt * 0.8; p.o.scale.setScalar(Math.max(0.01, p.life)); continue; }
      const floor = p.out ? 0.005 : Math.max(0, surfH(p.x, p.z));
      p.vy -= g * dt; p.y += p.vy * dt;
      if (p.y <= floor) {
        p.y = floor;
        if (Math.abs(p.vy) > 1.1) { p.vy = -p.vy * bo; if (p.kind !== 'shred' || fx() < 0.2) sfx.tap(); }
        else { p.vy = 0; p.landed = true; p.y = floor; }
      }
      const k = p.landed ? 1 : clamp(1 - (p.y - floor) / tune.drop_height);
      p.o.position.set(p.x, p.y, p.z);
      p.o.rotation.set(p.tx * (1 - k), p.yaw + (1 - k) * 3, p.tz * (1 - k));
      if (p.landed && p.kind !== 'shred') { p.o.scale.set(1.12, 0.8, 1.12); later(() => p.o.scale.set(1, 1, 1), 90); }
    }
    pieces = pieces.filter(p => { if (p.out && p.landed && p.life <= 0) { killPiece(p); return false; } return true; });
  }
  /** Units of each ingredient on the pizza. */
  function counts() { const c = {}; const seen = new Set(); for (const p of pieces) { if (p.out) continue; if (isCheese(p.id)) { if (seen.has(p.unit)) continue; seen.add(p.unit); } c[p.id] = (c[p.id] || 0) + 1; } return c; }
  /** Cheese melting into the surface texture during the bake. */
  function meltUpdate(avg) {
    const melt = smooth(0.1, 0.5, avg);
    for (const p of pieces) {
      if (p.out || (p.kind !== 'shred' && p.kind !== 'roquefort')) {
        if (!p.out && p.kind === 'pepperoni') { const c = 1 + smooth(0.3, 0.8, avg) * 0.18; p.o.scale.set(1 - (c - 1) * 0.3, c, 1 - (c - 1) * 0.3); }
        continue;
      }
      p.o.scale.set(1 + melt * 0.8, Math.max(0.25, 1 - melt), 1 + melt * 1.4);
      if (melt > 0.55 && !p.painted) {
        p.painted = true; p.o.visible = false;
        const cx = toPx(p.x), cy = toPx(p.z), r = (p.kind === 'shred' ? 0.13 : 0.1) / (2 * UVR) * SC;
        const gr = cctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.6);
        if (p.kind === 'shred') { gr.addColorStop(0, 'rgba(255,240,180,.98)'); gr.addColorStop(0.6, 'rgba(255,228,150,.9)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); }
        else { gr.addColorStop(0, 'rgba(240,244,236,.95)'); gr.addColorStop(0.5, 'rgba(150,190,190,.8)'); gr.addColorStop(1, 'rgba(220,230,220,0)'); }
        cctx.fillStyle = gr; cctx.beginPath(); cctx.arc(cx, cy, r * 1.6, 0, TAU); cctx.fill();
        surfDirty = true;
      }
    }
  }
  let bubbleT = 0;
  /** Golden-brown cheese blisters appear as the bake goes on. */
  function blister(avg, dt) {
    if (avg < 0.4) return; bubbleT -= dt; if (bubbleT > 0) return; bubbleT = 0.07;
    const melted = pieces.filter(p => p.painted); if (!melted.length) return;
    const p = melted[Math.floor(fx() * melted.length)];
    const cx = toPx(p.x + (fx() - 0.5) * 0.15), cy = toPx(p.z + (fx() - 0.5) * 0.15), r = 2 + fx() * 5 * avg;
    const gr = cctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const dark = clamp((avg - 0.45) * 2.2);
    gr.addColorStop(0, `rgba(${200 - dark * 110},${130 - dark * 80},${50 - dark * 30},.85)`); gr.addColorStop(1, 'rgba(200,130,50,0)');
    cctx.fillStyle = gr; cctx.beginPath(); cctx.arc(cx, cy, r, 0, TAU); cctx.fill(); surfDirty = true;
  }

  /** Clears the pizza back to a fresh dough ball. */
  function resetPizza() {
    for (const p of pieces) killPiece(p); pieces = [];
    D.R.fill(tune.dough_start); D.holes = []; D.bake.fill(0); D.spring = 0; D.cuts = []; D.dirty = true;
    sGrid.fill(0); sauce.spilled.fill(0); sauce.spill = 0; sauce.covered = 0;
    sctx.clearRect(0, 0, SC, SC); cctx.clearRect(0, 0, SC, SC); surfDirty = true;
    for (const p of [TM.pepperoni, TM.queso]) p.color.set(p === TM.queso ? '#fff0b0' : '#ffffff');
    if (pizza.parent !== scene) scene.attach(pizza);
    pizza.rotation.set(0, 0, 0); pizza.position.copy(W); pizza.scale.setScalar(1); pizza.visible = true;
    pbox.visible = false; lidPivot.rotation.x = 0;
    doughUpdate(); compose();
  }
  /** A finished Margarita for the title screen. */
  function demoPizza() {
    resetPizza();
    for (let j = 0; j < SECT; j++) D.R[j] = 1 + Math.sin(j * 0.7) * 0.015;
    D.bake.fill(0.66); D.spring = 1; doughUpdate();
    for (let i = 0; i < 520; i++) { const a = fx() * TAU, r = Math.sqrt(fx()) * 0.84; sauceDab(Math.cos(a) * r, Math.sin(a) * r, 0.16); }
    for (let h = 0; h < 3; h++) { const a = h * 2.1, r = 0.35; for (const p of dropUnit('queso', Math.cos(a) * r, Math.sin(a) * r)) { p.y = surfH(p.x, p.z); p.delay = 0; p.o.visible = true; } }
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; spawnPiece('tomate', Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0, 'tomate'); }
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.9; spawnPiece('albahaca', Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0, 'albahaca'); }
    spawnPiece('albahaca', 0.02, 0.05, 0, 'albahaca');
    for (const p of pieces) { p.y = Math.max(0, surfH(p.x, p.z)); p.landed = true; p.o.position.set(p.x, p.y, p.z); p.o.rotation.set(0, p.yaw, 0); p.o.visible = true; }
    meltUpdate(0.66); for (let i = 0; i < 60; i++) { bubbleT = 0; blister(0.62, 0.2); }
    compose();
  }

  // =====================================================================================
  // Camera framing per station (fits a sphere into the part of the screen the UI leaves free)
  // =====================================================================================
  const VIEWS = {
    title: { t: [0.2, 0.55, -0.9], d: [0.5, 0.5, 1], r: 2.3 },
    masa: { t: [0, 0.45, -0.85], d: [0, 0.6, 1], r: 1.75 },
    salsa: { t: [0, 0.05, -0.2], d: [0, 1.45, 0.8], r: 1.38 },
    toppings: { t: [0, 0.05, -0.25], d: [0, 1.35, 0.85], r: 1.42 },
    oven: { t: [OV.x - 0.4, 0.35, OV.z - 0.05], d: [0, 1.0, 1], r: 1.75 },
    serve: { t: [SV.x, 0.85, -1.25], d: [0, 0.62, 1], r: 2.3 },
  };
  const cam = { view: 'title', pos: new THREE.Vector3(3, 3, 7), look: new THREE.Vector3(0, 0.4, 0), dPos: new THREE.Vector3(), dLook: new THREE.Vector3(), top: 0, bot: 0, W: 1, H: 1, snap: true, orbit: 0 };
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
  function measureInsets() {
    const r = root.getBoundingClientRect(); cam.W = Math.max(1, r.width); cam.H = Math.max(1, r.height);
    let top = 0, bot = 0;
    if (screen === 'game') {
      const h = E.hud.getBoundingClientRect(); top = h.bottom - r.top;
      if (E.order.classList.contains('on')) top = Math.max(top, E.order.getBoundingClientRect().bottom - r.top);
      bot = r.bottom - E.bottom.getBoundingClientRect().top;
      if (cam.W > cam.H * 1.15) top = Math.min(top, 70); // landscape: order card sits at the side
    } else if (screen === 'title' || screen === 'help') {
      const p = $('.tpanel').getBoundingClientRect();
      if (cam.W < cam.H * 1.05) bot = r.bottom - p.top + 6; // portrait: panel below
    }
    if (root.classList.contains('pz-clean')) top = bot = 0;
    cam.top = clamp(top, 0, cam.H * 0.4); cam.bot = clamp(bot, 0, cam.H * 0.6);
  }
  function cameraUpdate(dt, time) {
    const V = VIEWS[cam.view], asp = cam.W / cam.H, portrait = asp < 1;
    camera.fov = portrait ? 50 : 40; camera.aspect = asp;
    const safeH = Math.max(80, cam.H - cam.top - cam.bot);
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let sideShift = 0;
    if (cam.view === 'title' && !portrait && !root.classList.contains('pz-clean')) sideShift = -0.24; // landscape title: panel on the left, scene to the right
    const tV = tv * safeH / cam.H, tH = tv * asp * (1 - Math.abs(sideShift) * 1.4);
    const half = Math.atan(Math.min(tV, tH));
    const dist = V.r / Math.sin(half);
    const d = tmpV.set(V.d[0], V.d[1], V.d[2]).normalize();
    if (cam.view === 'title') d.applyAxisAngle(THREE.Object3D.DEFAULT_UP, Math.sin(time * 0.12) * 0.32 - 0.1);
    cam.dLook.set(V.t[0], V.t[1], V.t[2]);
    cam.dPos.copy(cam.dLook).addScaledVector(d, dist);
    const k = cam.snap ? 1 : 1 - Math.exp(-tune.camera_speed * dt);
    cam.pos.lerp(cam.dPos, k); cam.look.lerp(cam.dLook, k); cam.snap = false;
    camera.position.copy(cam.pos); camera.lookAt(cam.look);
    if (G && G.shake > 0) { G.shake -= dt; camera.position.x += (fx() - 0.5) * G.shake * 0.12; camera.position.y += (fx() - 0.5) * G.shake * 0.12; }
    const offY = (cam.bot - cam.top) / 2, offX = sideShift * cam.W * 0.5;
    camera.setViewOffset(cam.W, cam.H, offX, offY, cam.W, cam.H);
    camera.updateProjectionMatrix();
    key.position.copy(cam.look).add(tmpV2.set(3.2, 7.5, 4.2)); key.target.position.copy(cam.look);
  }
  /** Screen position (px inside root) of a world point. */
  function toScreen(p) { const v = tmpV.copy(p).project(camera); return { x: (v.x + 1) / 2 * cam.W, y: (1 - v.y) / 2 * cam.H, ok: v.z < 1 }; }

  // =====================================================================================
  // Game state
  // =====================================================================================
  let G = null, paused = false;
  const mode = () => SAVE.mode === 'peques' ? 'peques' : 'chef';
  const peq = () => G ? G.peques : mode() === 'peques';

  function renderTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode()));
    const b = SAVE.best[mode()] || 0;
    E.best.innerHTML = (b ? `\uE697 Récord ${mode() === 'peques' ? 'Peques' : 'Chef'}: <b>${b}</b>` : '¡Haz tu primera pizza!') + (SAVE.coins ? ` · <span class="coin"></span> ${SAVE.coins}` : '');
  }
  function goTitle() {
    closeModal(); paused = false; G = null; show('title'); renderTitle();
    cam.view = 'title'; demoPizza(); pizza.position.copy(W); peel.visible = false;
    ladle.position.set(2.1, 0.5, 0.75); ladle.rotation.set(0, -0.6, 0);
    cust.visible = false; pumoState.tx = -1.7; mood('happy', 99);
    E.hint.classList.remove('on'); E.gauge.classList.remove('on');
  }
  /** Starts a jornada (5 customers) or free cooking. */
  function newGame(kind) {
    closeModal(); paused = false;
    rng = makeRng(SEED + (kind === 'free' ? 99 : 0));
    G = { mode: kind, peques: mode() === 'peques', idx: 0, total: 0, coins: 0, stars: 0, results: [], shake: 0 };
    show('game'); startPizza();
  }
  function makeOrder(i) {
    const st = STYLES[i % STYLES.length], items = [];
    for (const [id, a, b] of st.items) { let n = ri(a, b); if (G.peques) n = Math.max(1, Math.min(isCheese(id) ? 2 : 4, Math.ceil(n * 0.6))); items.push({ id, n }); }
    return { name: st.name, items };
  }
  function startPizza() {
    resetPizza();
    const free = G.mode === 'free';
    G.order = free ? null : makeOrder(G.idx);
    G.cast = free ? null : CAST[(G.idx + Math.floor(SEED)) % CAST.length];
    G.pt = 0; G.sc = {}; G.boxed = false; G.sauceDone = false; cust.userData.happy = 0; G.toss = null; G.catches = 0; G.tosses = 0; G.sel = null; G.anim = null; G.cutsDone = 0; G.served = false;
    G.tray = free ? ALL_ING.slice() : trayFor(G.order);
    E.order.classList.toggle('on', !free); renderOrder();
    if (!free) {
      custMat.map = imgTex(G.cast.img); custMat.color.set(G.cast.tint || '#ffffff'); custMat.needsUpdate = true;
      cust.visible = true; cust.userData.t = 0;
      banner(`<img src="${G.cast.img}" style="${G.cast.css ? 'filter:' + G.cast.css : ''}" alt=""><span>¡Llega <b>${G.cast.name}</b>!<br>Quiere una <b>${G.order.name}</b></span>`, 2400);
    } else { cust.visible = false; banner('<span>\uE674 <b>Cocina libre</b><br>¡Haz la pizza que quieras!</span>', 1900); }
    enter('masa');
  }
  function trayFor(order) {
    const ids = order.items.map(o => o.id);
    const pool = ALL_ING.filter(id => !ids.includes(id));
    const extra = G.peques ? 1 : 2;
    for (let i = 0; i < extra; i++) ids.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    return ids;
  }

  // ---- UI helpers ----
  function setTip(html) { E.tip.innerHTML = html; }
  function setActs(list) {
    E.acts.innerHTML = list.map(b => `<button class="btn ${b.cls || 'ghost'}" data-a="${b.a}" ${b.dis ? 'disabled' : ''}>${b.label}</button>`).join('');
  }
  function enable(a, ok) { const b = E.acts.querySelector(`[data-a="${a}"]`); if (b && b.disabled === !!ok) { b.disabled = !ok; if (ok) { b.classList.add('ready'); sfx.click(); } } }
  function renderSteps() {
    const i = STATIONS.indexOf(G.st);
    E.steps5.innerHTML = STATIONS.map((s, k) => `<li class="${k < i ? 'done' : k === i ? 'now' : ''}" title="${ST_LABEL[s]}"><span>${k < i ? '\uE61D' : ST_EMO[s]}</span><small>${ST_LABEL[s]}</small></li>`).join('');
  }
  function renderOrder() {
    if (!G || !G.order) { E.order.innerHTML = ''; return; }
    const c = counts();
    E.order.innerHTML = `<img class="face" src="${G.cast.img}" style="${G.cast.css ? 'filter:' + G.cast.css : ''}" alt=""><div class="oinfo"><b>${G.order.name}</b><div class="oitems">${G.order.items.map(o => {
      const have = c[o.id] || 0, cls = have === o.n ? 'ok' : have > o.n ? 'over' : '';
      return `<span class="oi ${cls}"><img src="${ICON(o.id)}" alt="${ING[o.id]}"><em>${have ? have + '/' : '×'}${o.n}</em></span>`;
    }).join('')}</div></div><div class="ojor">${G.idx + 1}/${tune.customers}</div>`;
  }
  function renderTray() {
    const c = counts();
    E.tray.innerHTML = G.tray.map(id => `<button class="bowl ${G.sel === id ? 'sel' : ''}" data-ing="${id}" aria-label="${ING[id]}"><img src="${ICON(id)}" alt=""><small>${ING[id]}</small>${c[id] ? `<em>${c[id]}</em>` : ''}</button>`).join('');
  }
  let bannerT = 0;
  function banner(html, ms = 1800) {
    E.banner.innerHTML = html; E.banner.classList.remove('on'); void E.banner.offsetWidth; E.banner.classList.add('on');
    if (bannerT) { clearTimeout(bannerT); timers.delete(bannerT); }
    bannerT = later(() => { E.banner.classList.remove('on'); bannerT = 0; }, ms);
  }
  function floatAt(p, html, cls = '') {
    const s = toScreen(p); const el = document.createElement('div'); el.className = 'float ' + cls; el.innerHTML = html;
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
  let hintKind = null, hintAt = null;
  function hint(kind, at) { hintKind = kind; hintAt = at; E.hint.className = 'hint' + (kind ? ' on hk-' + kind : ''); }

  // =====================================================================================
  // Stations
  // =====================================================================================
  const PUMO_X = { masa: 0, salsa: 0, toppings: 0, oven: 3.55, serve: -3.15 };
  function enter(st) {
    G.st = st; G.stT = 0; G.hinted = false; renderSteps(); hint(null);
    E.tray.classList.toggle('on', st === 'toppings'); E.gauge.classList.toggle('on', st === 'oven');
    root.dataset.st = st;
    pumoState.tx = PUMO_X[st];
    if (st === 'masa') {
      cam.view = 'masa';
      setTip('\uE612 <b>Arrastra el dedo</b> sobre la masa para estirarla');
      setActs([{ a: 'toss', label: '\uE67D Lanzar', dis: true }, { a: 'next', label: 'Listo \uE61D', cls: 'go', dis: true }]);
      hint('drag', pizza.position.clone().add(new THREE.Vector3(0, 0.2, 0)));
    } else if (st === 'salsa') {
      cam.view = 'salsa';
      setTip('\uE682 <b>Pinta la salsa</b> dando vueltas. ¡No te salgas! <span class="pct">0%</span>');
      setActs([{ a: 'next', label: 'Listo \uE61D', cls: 'go', dis: true }]);
      hint('spin', pizza.position.clone());
      G.ladle = { x: 0.3, z: 0.3, down: false, last: null, snd: 0 };
    } else if (st === 'toppings') {
      cam.view = 'toppings';
      setTip(G.order ? `\uE61F Pon lo que pide <b>${G.cast.name}</b>: <b>toca un bol</b> o arrástralo a la pizza` : '\uE61F <b>Toca un bol</b> o arrástralo a la pizza');
      setActs([{ a: 'undo', label: '\uE698 Quitar' }, { a: 'next', label: '\uE63E Al horno', cls: 'go', dis: true }]);
      G.sel = null; renderTray();
      later(() => { if (G && G.st === 'toppings' && !G.hinted) { const b = E.tray.querySelector('.bowl'); if (b) hint('tap', b); } }, 400);
    } else if (st === 'oven') {
      cam.view = 'oven'; E.gauge.innerHTML = gaugeSvg(); 
      setTip('\uE63E Metiendo la pizza al horno…');
      setActs([{ a: 'left', label: '\uE679', dis: true }, { a: 'out', label: '\uE64C ¡Sacar!', cls: 'go', dis: true }, { a: 'right', label: '\uE678', dis: true }]);
      G.anim = { kind: 'in', t: 0, dur: 2.0 }; peel.visible = true; sfx.slide(); G.warned = new Set(); G.bakeT = 0;
    } else if (st === 'serve') {
      cam.view = 'serve';
      setTip('\uE65E Sacando la pizza…');
      setActs([{ a: 'autocut', label: '\uE65E Cortar', dis: true }]);
      G.anim = { kind: 'outv', t: 0, dur: 2.0 }; sfx.slide();
    }
  }
  /** Score (0..1) of the station that is ending, with a little float. */
  function stationScore(st) {
    let s = 0;
    if (st === 'masa') {
      let m = 0, v = 0; for (let j = 0; j < SECT; j++) m += D.R[j]; m /= SECT; for (let j = 0; j < SECT; j++) v += (D.R[j] - m) ** 2;
      const cv = Math.sqrt(v / SECT) / m, size = clamp(1 - Math.abs(m / tune.dough_target - 1) * 2.5), even = clamp(1 - cv * 7);
      s = clamp(0.5 * size + 0.5 * even - D.holes.length * 0.1 + G.catches * tune.toss_bonus / 100);
    } else if (st === 'salsa') {
      const cov = sauceStats(), spill = G.peques ? 0 : sauce.spill / Math.max(1, sauce.inCells);
      s = clamp(clamp(cov / 0.9) - spill * tune.spill_penalty);
    } else if (st === 'toppings') {
      const sp = spreadScore();
      if (!G.order) s = clamp(0.4 + sp * 0.6);
      else {
        const c = counts(); let diff = 0, tot = 0;
        for (const o of G.order.items) { tot += o.n; diff += Math.abs((c[o.id] || 0) - o.n); }
        for (const id in c) if (!G.order.items.some(o => o.id === id)) diff += c[id];
        s = clamp(0.7 * clamp(1 - diff / Math.max(1, tot)) + 0.3 * sp);
      }
    } else if (st === 'oven') {
      const lo = tune.golden_lo, hi = tune.golden_hi, bu = tune.burnt_at; let tot = 0, m = 0, v = 0;
      for (let k = 0; k < K; k++) { const d = D.bake[k]; m += d; tot += d < lo ? clamp(1 - (lo - d) / lo * 1.7) : d > hi ? clamp(1 - (d - hi) / (bu - hi + 0.06)) : 1; }
      m /= K; for (let k = 0; k < K; k++) v += (D.bake[k] - m) ** 2;
      s = clamp(0.72 * tot / K + 0.28 * clamp(1 - Math.sqrt(v / K) * 5));
    } else if (st === 'time') {
      const tg = tune.target_time * (G.peques ? tune.peques_time_mult : 1);
      s = G.pt <= tg ? 1 : clamp(1 - (G.pt - tg) / (tg * (tune.time_zero - 1)));
    }
    G.sc[st] = s;
    if (st !== 'time') {
      const pts = Math.round(s * tune.station_points);
      floatAt(pizza.position.clone().add(new THREE.Vector3(0, 0.6, 0)), `+${pts} <small>${ST_LABEL[st]}</small>`, s > 0.85 ? 'great' : s > 0.55 ? '' : 'meh');
      if (s > 0.85) { mood('wow', 1.6); hop(1); sfx.ding(); } else if (s > 0.55) { mood('happy', 1.5); hop(1); } else { mood('worried', 1.8); sfx.meh(); }
    }
    return s;
  }
  function spreadScore() {
    const pts = pieces.filter(p => !p.out && p.kind !== 'shred' && p.kind !== 'roquefort');
    const outN = pieces.filter(p => p.out).length;
    if (pts.length < 2) return pts.length ? 0.8 : 0.4;
    let cx = 0, cz = 0, inside = 0; const q = [0, 0, 0, 0];
    for (const p of pts) { const r = Math.hypot(p.x, p.z) / D.meanR; cx += p.x / D.meanR; cz += p.z / D.meanR; if (r < 0.88) inside++; q[(p.x >= 0 ? 1 : 0) + (p.z >= 0 ? 2 : 0)]++; }
    cx /= pts.length; cz /= pts.length;
    const cent = clamp(1 - Math.hypot(cx, cz) / 0.45), quad = q.filter(n => n > 0).length / Math.min(4, pts.length);
    return clamp(0.35 * cent + 0.4 * quad + 0.25 * inside / pts.length - outN * 0.04);
  }
  function nextStation() {
    if (!G || G.anim) return;
    const st = G.st;
    if (st === 'masa') { if (G.toss || D.meanR / tune.dough_target < tune.dough_ready) return; stationScore('masa'); sfx.click(); enter('salsa'); }
    else if (st === 'salsa') { if (sauceStats() < tune.sauce_ready) return; stationScore('salsa'); ladleHome(); enter('toppings'); }
    else if (st === 'toppings') { if (pieces.some(p => !p.landed) || !pieces.some(p => !p.out)) return; stationScore('toppings'); G.sel = null; enter('oven'); }
  }
  function ladleHome() { G.ladle = null; ladle.position.set(2.1, 0.5, 0.75); ladle.rotation.set(0, -0.6, 0); }

  // ---- Masa ----
  function stretchAt(lx, lz, amount) {
    const r = Math.hypot(lx, lz), a = angOf(lx, lz), cap = G.peques ? tune.dough_target * 1.04 : tune.max_radius;
    const uni = r < D.meanR * 0.25 ? 1 : 0.3;
    for (let j = 0; j < SECT; j++) {
      const w = Math.pow(Math.max(0, Math.cos(j / SECT * TAU - a)), 3);
      D.R[j] = Math.min(cap, D.R[j] + amount * tune.stretch_gain * (uni * 0.6 + w * (1 - uni)));
    }
    D.dirty = true;
    // Holes when it gets too thin
    if (!G.peques) {
      const over = D.meanR / tune.dough_target - tune.hole_from;
      const want = over > 0 ? 1 + Math.floor(over / tune.hole_every) : 0;
      while (D.holes.length < Math.min(want, 8)) {
        const ha = rng() * TAU, hr = (0.3 + rng() * 0.5) * D.meanR;
        D.holes.push({ x: Math.cos(ha) * hr, z: -Math.sin(ha) * hr, r: 0.04 + rng() * 0.05 });
        surfDirty = true; sfx.no(); mood('worried', 1.5);
        floatAt(pizza.localToWorld(new THREE.Vector3(Math.cos(ha) * hr, 0.1, -Math.sin(ha) * hr)), '¡Un agujero!', 'meh');
        G.shake = 0.25;
      }
    }
  }
  function masaUpdate(dt) {
    // edge relaxes toward the mean (Peques: fast) + neighbour smoothing
    const k = 1 - Math.exp(-(G.peques ? tune.peques_smooth : tune.stretch_smooth) * dt * (G.dragging ? 0.3 : 1));
    let m = 0; for (let j = 0; j < SECT; j++) m += D.R[j]; m /= SECT;
    const tmp = new Float32Array(SECT);
    for (let j = 0; j < SECT; j++) tmp[j] = (D.R[(j + SECT - 1) % SECT] + 2 * D.R[j] + D.R[(j + 1) % SECT]) / 4;
    for (let j = 0; j < SECT; j++) { const nv = lerp(lerp(D.R[j], tmp[j], 0.25), m, k); if (Math.abs(nv - D.R[j]) > 1e-5) { D.R[j] = nv; D.dirty = true; } }
    const prog = D.meanR / tune.dough_target;
    enable('next', prog >= tune.dough_ready && !G.toss);
    enable('toss', prog >= tune.toss_min && !G.toss && G.tosses < 3);
    if (G.toss) tossUpdate(dt);
  }
  function startToss() {
    if (!G || G.st !== 'masa' || G.toss || G.tosses >= 3 || D.meanR / tune.dough_target < tune.toss_min) return;
    G.toss = { t: 0, T: tune.toss_time, caught: false, land: 0 }; G.tosses++;
    sfx.whoosh(); mood('wow', tune.toss_time); hint(null);
    setTip('\uE648 ¡<b>Toca</b> la masa cuando baje para <b>atraparla</b>!');
    setActs([{ a: 'catch', label: '\uE652 ¡Atrapar!', cls: 'go' }]);
  }
  function tryCatch() {
    const t = G.toss; if (!t || t.caught || t.land) return;
    const win = G.peques ? tune.peques_catch_window : tune.catch_window;
    if (t.t < t.T - win) { floatAt(pizza.position.clone(), '¡Aún no!', 'meh'); return; }
    t.caught = true; G.catches++; sfx.catch(); cheer(1.4);
    let m = 0; for (let j = 0; j < SECT; j++) m += D.R[j]; m /= SECT;
    const cap = G.peques ? tune.dough_target * 1.04 : tune.max_radius;
    for (let j = 0; j < SECT; j++) D.R[j] = Math.min(cap, lerp(D.R[j], m, tune.toss_even) + tune.toss_grow);
    D.dirty = true;
    floatAt(pizza.position.clone().add(new THREE.Vector3(0, 0.3, 0)), '¡Atrapada! \uE628', 'great');
  }
  function tossUpdate(dt) {
    const t = G.toss; t.t += dt;
    const s = clamp(t.t / t.T), Hh = 2.2;
    if (t.caught) { // glide down onto the hands → counter
      t.land += dt; const k = clamp(t.land / 0.35);
      pizza.position.y = lerp(pizza.position.y, 0, k); pizza.rotation.x *= 0.8; pizza.rotation.y += dt * 6 * (1 - k);
      if (k >= 1) endToss(false);
      return;
    }
    pizza.position.y = 4 * Hh * s * (1 - s); pizza.rotation.y += dt * 9; pizza.rotation.x = Math.sin(t.t * 6) * 0.2;
    pizza.scale.setScalar(1);
    if (s >= 1) endToss(true);
  }
  function endToss(missed) {
    pizza.position.y = 0; pizza.rotation.x = 0; G.toss = null;
    if (missed) {
      sfx.plop(); G.shake = 0.35; mood('worried', 1.5);
      for (let j = 0; j < SECT; j++) D.R[j] = Math.max(tune.dough_start, D.R[j] + (fx() - 0.5) * 0.12 * (G.peques ? 0.3 : 1));
      D.dirty = true;
      for (let i = 0; i < 8; i++) puff(pizza.position.clone().add(new THREE.Vector3((fx() - 0.5) * 2, 0.05, (fx() - 0.5) * 2)), '#ffffff', 0.7, 0.9, 0.4, 1.2);
      floatAt(pizza.position.clone(), '¡Plof! Se cayó', 'meh');
    } else for (let i = 0; i < 5; i++) puff(pizza.position.clone().add(new THREE.Vector3((fx() - 0.5) * 2, 0.05, (fx() - 0.5) * 2)), '#ffffff', 0.5, 0.7, 0.3, 0.8);
    setTip('\uE612 ¡Bien! Sigue estirando, <b>lanza</b> otra vez o toca <b>Listo</b>');
    setActs([{ a: 'toss', label: `\uE67D Lanzar (${3 - G.tosses})`, dis: G.tosses >= 3 }, { a: 'next', label: 'Listo \uE61D', cls: 'go', dis: true }]);
  }

  // ---- Salsa ----
  function salsaUpdate(dt) {
    const L = G.ladle; if (!L) return;
    const wp = pizza.localToWorld(tmpV.set(L.x, 0, L.z));
    const tgtY = L.down ? 0.28 : 0.6;
    ladle.position.x = lerp(ladle.position.x, wp.x, 1 - Math.exp(-25 * dt));
    ladle.position.z = lerp(ladle.position.z, wp.z, 1 - Math.exp(-25 * dt));
    ladle.position.y = lerp(ladle.position.y, tgtY, 1 - Math.exp(-14 * dt));
    ladle.rotation.set(0, -0.6, L.down ? Math.sin(G.stT * 14) * 0.12 : 0);
    G.covT = (G.covT || 0) - dt;
    if (G.covT <= 0) {
      G.covT = 0.2; const cov = sauceStats(); const pc = E.tip.querySelector('.pct'); if (pc) pc.textContent = Math.round(cov * 100) + '%';
      enable('next', cov >= tune.sauce_ready);
      if (cov >= 0.9 && !G.sauceDone) { G.sauceDone = true; mood('wow', 1.4); hop(1); sfx.ding(); }
    }
  }
  function sauceStroke(x, z) {
    const L = G.ladle; const rad = G.peques ? tune.peques_ladle_radius : tune.ladle_radius;
    if (G.peques) { const R = radAt(angOf(x, z)) * (tune.sauce_edge + 0.05) - rad * 0.85, r = Math.hypot(x, z); if (r > R) { x *= R / r; z *= R / r; } }
    const from = L.last || { x, z }; const dist = Math.hypot(x - from.x, z - from.z), n = Math.max(1, Math.ceil(dist / (rad * 0.35)));
    let spill = 0;
    for (let i = 1; i <= n; i++) spill += sauceDab(lerp(from.x, x, i / n), lerp(from.z, z, i / n), rad);
    L.last = { x, z }; L.x = x; L.z = z;
    L.snd -= dist; if (L.snd <= 0) { sfx.sauce(); L.snd = 0.25; }
    if (spill > 2 && !G.spillWarn) { G.spillWarn = true; floatAt(pizza.localToWorld(new THREE.Vector3(x, 0.1, z)), '¡Ups, fuera del borde!', 'meh'); mood('worried', 1); later(() => { if (G) G.spillWarn = false; }, 1500); }
  }

  // ---- Ingredientes ----
  function addIng(id, lx, lz, dragged) {
    if (!G || G.st !== 'toppings' || G.anim) return;
    const c = counts();
    if ((c[id] || 0) >= tune.max_per_topping || pieces.length >= tune.max_pieces) { sfx.no(); floatAt(pizza.position.clone(), '¡Ya no cabe más!', 'meh'); return; }
    let x = lx, z = lz, outside = false;
    if (x == null) {
      // tap on the bowl: Peques picks the emptiest spot, Chef a random spot
      const cand = []; const n = G.peques ? 10 : 1;
      for (let i = 0; i < n; i++) { const a = rng() * TAU, r = Math.sqrt(rng()) * D.meanR * (isCheese(id) ? 0.55 : 0.76); cand.push([Math.cos(a) * r, Math.sin(a) * r]); }
      let best = cand[0], bd = -1;
      for (const [cx, cz] of cand) { let md = 9; for (const p of pieces) if (!p.out && p.kind !== 'shred') md = Math.min(md, Math.hypot(p.x - cx, p.z - cz)); md -= Math.hypot(cx, cz) * 0.05; if (md > bd) { bd = md; best = [cx, cz]; } }
      [x, z] = best;
    } else {
      const R = radAt(angOf(x, z)), r = Math.hypot(x, z);
      if (r > R * 0.97) { if (G.peques || r < R * 1.08) { const k = R * 0.9 / r; x *= k; z *= k; } else outside = true; }
    }
    G.sel = id; dropUnit(id, x, z, outside); G.hinted = true; hint(null);
    if (outside) { later(() => { sfx.no(); floatAt(pizza.localToWorld(new THREE.Vector3(x, 0.1, z)), '¡Se cayó fuera!', 'meh'); }, 250); }
    sfx.pop(); renderOrder(); renderTray();
    enable('next', pieces.some(p => !p.out));
    // Pumo reacts to the order
    if (G.order) {
      const cc = counts(), o = G.order.items.find(o => o.id === id);
      if (!o) { mood('worried', 1.2); }
      else if (cc[id] === o.n) { hop(1); mood('happy', 1.2); sfx.ding(); }
      else if (cc[id] > o.n) mood('worried', 1.2);
      if (G.order.items.every(o => (cc[o.id] || 0) === o.n) && !Object.keys(cc).some(k => !G.order.items.some(o => o.id === k))) { cheer(1.5); setTip('\uE61E ¡Pedido completo! Toca <b>Al horno</b>'); }
    }
  }
  function undoIng() {
    if (!G || G.st !== 'toppings' || !pieces.length) return;
    const u = pieces[pieces.length - 1].unit;
    pieces = pieces.filter(p => { if (p.unit === u) { killPiece(p); return false; } return true; });
    sfx.click(); renderOrder(); renderTray(); enable('next', pieces.some(p => !p.out));
  }

  // ---- Horno ----
  const OVP = new THREE.Vector3(OV.x, BASE + 0.06, OV.z + 0.1);
  const MOUTH = new THREE.Vector3(OV.x, 0.75, OV.z + 3.1);
  const SVP = new THREE.Vector3(SV.x, 0.1, SV.z);
  function animUpdate(dt) {
    const A = G.anim; A.t += dt; const s = clamp(A.t / A.dur), e = ease(s);
    if (A.kind === 'in') {
      if (s < 0.6) { const u = ease(s / 0.6); pizza.position.lerpVectors(W, MOUTH, u); pizza.position.y += Math.sin(u * Math.PI) * 1.0; }
      else { const u = ease((s - 0.6) / 0.4); pizza.position.lerpVectors(MOUTH, OVP, u); }
      if (s >= 1) { G.anim = null; ovenReady(); }
    } else if (A.kind === 'outv') {
      if (s < 0.35) { const u = ease(s / 0.35); pizza.position.lerpVectors(OVP, MOUTH, u); }
      else { const u = ease((s - 0.35) / 0.65); pizza.position.lerpVectors(MOUTH, SVP, u); pizza.position.y += Math.sin(u * Math.PI) * 1.2; }
      if (s >= 0.35 && !A.half) { A.half = true; }
      if (s >= 1) { G.anim = null; peel.visible = false; serveReady(); }
    } else if (A.kind === 'turn') {
      pizza.rotation.y = lerp(A.from, A.to, e);
      if (s >= 1) G.anim = null;
    } else if (A.kind === 'box') {
      lidPivot.rotation.x = lerp(-1.95, 0, e);
      if (s >= 1) { G.anim = null; sfx.box(); deliver(); }
    } else if (A.kind === 'deliver') {
      const from = A.from, to = tmpV2.set(SV.x, 0.25, -2.4);
      const obj = A.obj; obj.position.lerpVectors(from, to, e); obj.position.y += Math.sin(e * Math.PI) * 0.6;
      if (s >= 1) { G.anim = null; finishPizza(); }
    }
    peelFollow();
  }
  function peelFollow() {
    if (!peel.visible) return;
    peel.position.set(pizza.position.x, pizza.position.y - 0.035, pizza.position.z);
  }
  function ovenReady() {
    setTip('\uE63E El lado del <b>fuego</b> se dora antes. <b>Gira</b> la pizza y sácala <b>doradita</b>');
    setActs([{ a: 'left', label: '\uE679' }, { a: 'out', label: '\uE64C ¡Sacar!', cls: 'go', dis: true }, { a: 'right', label: '\uE678' }]);
    sfx.sizzle(); mood('happy', 1);
    if (!G.peques) hint('swipe', pizza.position.clone());
  }
  function turn(dir) {
    if (!G || G.st !== 'oven' || G.anim || G.st !== 'oven') return;
    G.anim = { kind: 'turn', t: 0, dur: tune.turn_time, from: pizza.rotation.y, to: pizza.rotation.y + dir * Math.PI / 2 };
    sfx.turn(); G.hinted = true; hint(null);
  }
  function fireAngle() {
    const fxw = OV.x + FIRE.x - pizza.position.x, fzw = OV.z + FIRE.z - pizza.position.z;
    return Math.atan2(-fzw, fxw);
  }
  function ovenUpdate(dt) {
    if (G.anim && G.anim.kind === 'in') return;
    G.bakeT += dt;
    if (G.peques && !G.anim) pizza.rotation.y += tune.peques_spin * dt;
    const phi = fireAngle(), mult = G.peques ? tune.peques_bake_mult : 1;
    let avg = 0, mx = 0, mxK = 0;
    for (let k = 0; k < K; k++) {
      const a = (k + 0.5) / K * TAU + pizza.rotation.y;
      const rate = tune.bake_rate + tune.fire_rate * Math.pow(Math.max(0, Math.cos(a - phi)), 1.6);
      D.bake[k] = Math.min(1.05, D.bake[k] + rate * mult * dt);
      if (G.peques) D.bake[k] = Math.min(D.bake[k], tune.golden_hi - 0.02);
      avg += D.bake[k]; if (D.bake[k] > mx) { mx = D.bake[k]; mxK = k; }
    }
    avg /= K;
    D.spring = smooth(0.05, 0.5, avg); D.dirty = true;
    meltUpdate(avg); blister(avg, dt);
    TM.queso.color.set('#fff0b0').lerp(tmpC.set('#f0b54a'), smooth(0.2, 0.9, avg));
    TM.pepperoni.color.set('#ffffff').lerp(tmpC.set('#7a3a30'), smooth(0.5, 1, avg) * 0.7);
    // sounds & warnings
    if (fx() < dt * 3) sfx.sizzle();
    if (fx() < dt * 7) sfx.crackle();
    if (mx > tune.golden_hi + 0.02 && !G.peques) {
      pumoState.worry = 1; mood('worried', 0.5);
      if (!G.warned.has(mxK)) { G.warned.add(mxK); sfx.warn(); banner('<span>\uE63E ¡Se está <b>quemando</b> un lado! Gira o saca</span>', 1300); }
    }
    if (mx >= tune.burnt_at && fx() < dt * 6) {
      const a = (mxK + 0.5) / K * TAU; puff(pizza.localToWorld(new THREE.Vector3(Math.cos(a) * 0.8, 0.15, -Math.sin(a) * 0.8)), '#3a3434', 0.6, 1.6, 0.9, 0.3);
    }
    enable('out', G.bakeT > 1.2);
    G.gT = (G.gT || 0) - dt; if (G.gT <= 0) { G.gT = 0.1; E.gauge.innerHTML = gaugeSvg(); }
  }
  function gaugeSvg() {
    const rot = pizza.rotation.y, phi = fireAngle(); let paths = '', avg = 0;
    const col = d => { bakeColor(d, tmpC); const r = Math.round(242 * tmpC.r), g = Math.round(214 * tmpC.g), b = Math.round(168 * tmpC.b); return `rgb(${r},${g},${b})`; };
    for (let k = 0; k < K; k++) {
      const a0 = k / K * TAU + rot, a1 = (k + 1) / K * TAU + rot, R = 44;
      const p = (a, r) => `${(50 + Math.cos(a) * r).toFixed(1)},${(50 - Math.sin(a) * r).toFixed(1)}`;
      const d = D.bake[k]; avg += d;
      const ok = d >= tune.golden_lo && d <= tune.golden_hi;
      paths += `<path d="M50,50 L${p(a0, R)} A${R},${R} 0 0 0 ${p(a1, R)} Z" fill="${col(d)}" stroke="${ok ? '#3ccf6e' : 'rgba(31,29,58,.25)'}" stroke-width="${ok ? 1.6 : 0.6}"/>`;
    }
    avg /= K;
    const fxp = 50 + Math.cos(phi) * 50, fyp = 50 - Math.sin(phi) * 50;
    const label = avg < tune.golden_lo - 0.08 ? 'Cruda' : Math.max(...D.bake) >= tune.burnt_at ? '¡Quemada!' : avg < tune.golden_lo ? 'Casi…' : avg <= tune.golden_hi ? '¡Dorada!' : 'Muy hecha';
    return `<svg viewBox="-8 -8 116 116" aria-hidden="true">${paths}<circle cx="50" cy="50" r="17" fill="#fff8ec" opacity=".9"/><text x="50" y="55" text-anchor="middle" font-size="14" font-weight="bold" fill="#1f1d3a">${Math.round(avg * 100)}</text><text x="${fxp}" y="${fyp + 6}" text-anchor="middle" font-size="16">\uE63E</text></svg><b>${label}</b>`;
  }
  function takeOut() {
    if (!G || G.st !== 'oven' || G.anim || G.bakeT < 1.2) return;
    const s = stationScore('oven'); E.gauge.classList.remove('on');
    if (s > 0.85) cheer(1.6);
    enter('serve');
  }

  // ---- Servir ----
  function serveReady() {
    pizza.position.copy(SVP);
    setTip(`\uE65E <b>Desliza el dedo</b> por el centro para cortar <b>(0/${tune.cuts})</b>`);
    setActs([{ a: 'autocut', label: '\uE65E Cortar' }]);
    hint('swipe', pizza.position.clone());
    if (G.order) { cust.userData.t = 0; }
  }
  function addCut(ang, off = 0) {
    if (G.cutsDone >= tune.cuts) return;
    const R = D.meanR * 1.02, dx = Math.cos(ang), dz = Math.sin(ang), nx = -dz, nz = dx;
    const h = Math.sqrt(Math.max(0.01, R * R - off * off));
    D.cuts.push({ x1: nx * off - dx * h, z1: nz * off - dz * h, x2: nx * off + dx * h, z2: nz * off + dz * h, ang, off });
    G.cutsDone++; surfDirty = true; sfx.slash(); G.hinted = true; hint(null);
    const tipEl = E.tip.querySelector('b:last-child'); if (tipEl) tipEl.textContent = `(${G.cutsDone}/${tune.cuts})`;
    if (G.cutsDone >= tune.cuts) {
      enable('autocut', false); hop(1); mood('happy', 1.2);
      later(() => {
        if (!G || G.st !== 'serve') return;
        setTip(G.order ? '\uE674 ¿Cómo la sirves?' : '\uE674 ¡Lista! Hazle una <b>foto</b>');
        setActs(G.order ? [{ a: 'plate', label: '\uE681 En tabla', cls: 'ghost' }, { a: 'box', label: '\uE66F En caja', cls: 'go' }]
          : [{ a: 'photo', label: '\uE618 Foto', cls: 'gold' }, { a: 'box', label: '\uE66F Caja' }, { a: 'again1', label: '\uE674 Otra', cls: 'go' }]);
      }, 350);
    }
  }
  function autoCut() {
    if (!G || G.st !== 'serve' || G.anim) return;
    const n = tune.cuts, base = 0.3;
    let i = G.cutsDone; const step = () => { if (!G || G.st !== 'serve' || G.cutsDone >= n) return; addCut(base + i * Math.PI / n + (G.peques ? 0 : (fx() - 0.5) * 0.25), 0); i++; later(step, 220); };
    step();
  }
  function cutScore() {
    if (!D.cuts.length) return 0;
    const a = D.cuts.map(c => ((c.ang % Math.PI) + Math.PI) % Math.PI).sort((x, y) => x - y), n = a.length, ideal = Math.PI / n;
    let err = 0; for (let i = 0; i < n; i++) { const g = (i + 1 < n ? a[i + 1] : a[0] + Math.PI) - a[i]; err += Math.abs(g - ideal) / ideal; }
    const off = D.cuts.reduce((s, c) => s + Math.abs(c.off), 0) / n / D.meanR;
    return clamp(1 - err / n * 0.8 - off * 1.5);
  }
  function serveAs(kind) {
    if (!G || G.st !== 'serve' || G.anim || G.served) return;
    G.served = true; E.acts.innerHTML = ''; setTip(G.order ? `\uE60F ¡Para ${G.cast.name}!` : '');
    if (kind === 'box') {
      pbox.visible = true; pbox.position.set(SV.x, 0.09, SV.z); pbox.rotation.y = 0; lidPivot.rotation.x = -1.95;
      pizza.position.set(SV.x, 0.15, SV.z); pizza.scale.setScalar(0.98);
      G.anim = { kind: 'box', t: 0, dur: 0.7 }; G.boxed = true;
      if (!G.order) { G.served = false; }
    } else deliver();
  }
  function deliver() {
    if (!G.order) { // free mode box closed: just celebrate
      G.served = false; cheer(1.2); setActs([{ a: 'photo', label: '\uE618 Foto', cls: 'gold' }, { a: 'again1', label: '\uE674 Otra', cls: 'go' }]); return;
    }
    const obj = G.boxed ? pbox : pizza;
    if (G.boxed) { pbox.attach(pizza); }
    G.anim = { kind: 'deliver', t: 0, dur: 1.1, from: obj.position.clone(), obj };
    sfx.slide();
  }
  function finishPizza() {
    stationScore('time');
    const sc = G.sc, keys = ['masa', 'salsa', 'toppings', 'oven', 'time'];
    const avg = keys.reduce((s, k) => s + (sc[k] || 0), 0) / keys.length;
    const stars = 1 + (avg >= tune.star2 ? 1 : 0) + (avg >= tune.star3 ? 1 : 0);
    const perfect = keys.every(k => (sc[k] || 0) >= 0.9);
    const pts = Math.round(keys.reduce((s, k) => s + (sc[k] || 0), 0) * tune.station_points + (perfect ? tune.perfect_bonus : 0));
    const coins = stars * tune.coins_per_star + (perfect ? tune.coins_per_star : 0);
    G.total += pts; G.coins += coins; G.stars += stars; G.results.push({ stars, pts, perfect });
    E.score.textContent = G.total;
    const face = avg < 0.35 ? '\uE62E' : stars === 3 ? '\uE634' : stars === 2 ? '\uE639' : '\uE633';
    floatAt(cust.position.clone().add(new THREE.Vector3(0, 0.9, 0)), face, 'emo');
    cust.userData.happy = stars;
    if (stars === 3) { cheer(2.5); sfx.cheer(); confetti(perfect ? 110 : 60); } else if (stars === 2) { mood('happy', 2); hop(2); sfx.cheer(); } else { mood('worried', 2); sfx.meh(); }
    later(() => resultCard(sc, stars, pts, coins, perfect, avg), 1100);
  }
  const SAYS = { 3: ['¡La mejor pizza del mundo!', '¡Perfecta! ¡Vuelvo mañana!', '¡Mamma mía, qué rica!'], 2: ['¡Muy rica, gracias!', '¡Qué buena pinta!', '¡Mmm, deliciosa!'], 1: ['Bueno… se puede mejorar.', 'Gracias… creo.', 'Hmm, ¿la próxima mejor?'] };
  function resultCard(sc, stars, pts, coins, perfect, avg) {
    if (!G) return;
    const keys = G.order ? ['masa', 'salsa', 'toppings', 'oven', 'time'] : ['masa', 'salsa', 'toppings', 'oven'];
    const rows = keys.map(k => { const v = sc[k] || 0; return `<li><span>${k === 'time' ? '\uE693' : ST_EMO[k]} ${ST_LABEL[k]}</span><i><b style="width:${Math.round(v * 100)}%" class="${v > 0.85 ? 'g' : v > 0.55 ? 'y' : 'r'}"></b></i><em>${Math.round(v * tune.station_points)}</em></li>`; }).join('');
    const say = SAYS[stars][Math.floor(fx() * 3)];
    const last = G.mode === 'jornada' && G.idx + 1 >= tune.customers;
    const title = perfect ? '¡Pizza perfecta!' : stars === 3 ? '¡Riquísima!' : stars === 2 ? '¡Muy bien!' : '¡Se puede mejorar!';
    const btns = G.mode === 'free'
      ? `<button class="btn gold" data-a="photo">\uE618 Foto</button><button class="btn go" data-a="again1">\uE674 Otra pizza</button><button class="btn ghost" data-a="menu">Menú</button>`
      : `<button class="btn go big" data-a="${last ? 'end' : 'nextc'}">${last ? 'Ver jornada \uE675' : 'Siguiente cliente \uE675'}</button>`;
    openModal(`<div class="stars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.25}s">\uE68C</span>`).join('')}</div>
      <h2>${title}</h2>
      ${G.order ? `<p class="say"><img src="${G.cast.img}" style="${G.cast.css ? 'filter:' + G.cast.css : ''}" alt=""><span><b>${G.cast.name}:</b> “${say}”</span></p>` : ''}
      <ul class="rows">${rows}</ul>
      ${G.order ? `<p class="tot">+${pts} puntos ${perfect ? `<small>(+${tune.perfect_bonus} perfecta)</small>` : ''} · <span class="coin"></span> +${coins}</p>` : `<p class="tot">Cortes: ${Math.round(cutScore() * 100)}% parejos</p>`}
      <div class="row">${btns}</div>`, 'result');
    for (let i = 0; i < stars; i++) later(() => sfx.star(i), 150 + i * 250);
    if (G.order) later(() => sfx.coin(), 900);
  }
  function nextCustomer() { if (!G) return; closeModal(); G.idx++; startPizza(); }
  function endJornada() {
    const m = G.peques ? 'peques' : 'chef', rec = G.total > (SAVE.best[m] || 0);
    submitScore(G.total);
    if (rec) SAVE.best[m] = G.total;
    SAVE.coins += G.coins; SAVE.perfects += G.results.filter(r => r.perfect).length; persist();
    const max = tune.customers * 3;
    openModal(`<h2>¡Jornada terminada!</h2>
      <div class="stars big">${'\uE68C'.repeat(Math.round(G.stars / max * 3))}${'<i>\uE68C</i>'.repeat(3 - Math.round(G.stars / max * 3))}<small> ${G.stars}/${max}</small></div>
      <p class="tot">${G.total} puntos${rec ? ' · <b class="rec">¡Nuevo récord!</b>' : ''}</p>
      <p class="sub">Récord ${m === 'peques' ? 'Peques' : 'Chef'}: <b>${SAVE.best[m]}</b> · <span class="coin"></span> ${G.coins} monedas ganadas</p>
      <div class="row"><button class="btn ghost" data-a="menu">Menú</button><button class="btn go" data-a="again">Otra vez</button></div>`, 'end');
    if (rec || G.stars >= max - 2) { confetti(120); sfx.cheer(); cheer(3); }
  }
  /** Downloads a PNG of the 3D view. */
  function photo() {
    sfx.shutter(); E.flash.classList.remove('on'); void E.flash.offsetWidth; E.flash.classList.add('on');
    renderer.render(scene, camera);
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a'); a.href = url; a.download = 'pizza-pumo.png'; a.className = 'dl';
      root.appendChild(a); if (!params.has('nodl')) a.click(); later(() => a.remove(), 500);
      lastPhoto = url.length;
    } catch (e) { /* tainted or blocked: ignore */ }
    cheer(1);
  }
  let lastPhoto = 0;

  // ---- Modal / pause ----
  function openModal(html, cls = '') { E.card.className = 'card ' + cls; E.card.innerHTML = html; E.modal.classList.add('on'); }
  function closeModal() { E.modal.classList.remove('on'); }
  function pause() {
    if (!G || paused || screen !== 'game' || E.modal.classList.contains('on')) return;
    paused = true;
    openModal(`<h2>Pausa</h2><p class="sub">${G.order ? `Cliente ${G.idx + 1} de ${tune.customers} · ${G.total} puntos` : 'Cocina libre'}</p>
      <div class="col"><button class="btn go big" data-a="resume">\uE675 Seguir</button><button class="btn ghost mute" data-a="mute">${SAVE.muted ? '\uE69A' : '\uE699'}</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'pause');
  }
  function resume() { paused = false; closeModal(); }

  // =====================================================================================
  // Pumo, customer, fire and puffs animation
  // =====================================================================================
  const lookW = new THREE.Vector3();
  function pumoUpdate(dt, time) {
    const s = pumoState;
    const moving = Math.abs(s.tx - s.x) > 0.05;
    s.x = lerp(s.x, s.tx, 1 - Math.exp(-2.2 * dt));
    if (moving) s.hop = Math.max(s.hop, 0.4);
    s.moodT -= dt; if (s.moodT <= 0 && s.mood !== 'happy') s.mood = 'happy';
    s.cheer = Math.max(0, s.cheer - dt);
    let y = 0.55 + Math.sin(time * 2.2) * 0.03;
    if (s.hop > 0) { s.hopPh = (s.hopPh || 0) + dt * 9; y += Math.abs(Math.sin(s.hopPh)) * 0.38; s.hop -= dt * 1.6; if (s.hop <= 0) s.hopPh = 0; }
    pumo.position.set(s.x, y, s.z);
    const sq = 1 + Math.sin(time * 2.2 + 1) * 0.025 + (s.hop > 0 ? Math.cos(s.hopPh * 2) * 0.05 : 0);
    pBody.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    const ty = Math.atan2(camera.position.x - s.x, camera.position.z - s.z) * 0.75;
    pumo.rotation.y = lerp(pumo.rotation.y, clamp(ty, -0.9, 0.9), 1 - Math.exp(-3 * dt));
    pBody.rotation.z = moving ? Math.sin(time * 9) * 0.08 : lerp(pBody.rotation.z, 0, 0.1);
    // eyes follow what matters
    if (G && G.st) lookW.copy(pizza.getWorldPosition(tmpV2)); else lookW.copy(camera.position);
    s.blink -= dt; const bl = s.blink < 0 ? 0.12 : 1; if (s.blink < -0.12) s.blink = 2 + fx() * 3;
    const m = s.mood;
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
      let rz;
      if (s.cheer > 0) rz = a.sx * (2.3 + Math.sin(time * 12 + a.sx) * 0.35);
      else if (!G) rz = a.sx > 0 ? 1.55 + Math.sin(time * 5) * 0.35 : 0.35 + Math.sin(time * 2) * 0.06;
      else if (G && G.st === 'masa' && G.dragging) rz = a.sx * (0.1 + Math.sin(time * 14 + a.sx * 2) * 0.4);
      else if (G && G.toss) rz = a.sx * 2.1;
      else if (m === 'worried') rz = -a.sx * 0.6;
      else rz = a.sx * (-0.35 + Math.sin(time * 2 + a.sx) * 0.08);
      a.piv.rotation.z = lerp(a.piv.rotation.z, rz, 1 - Math.exp(-10 * dt));
    }
  }
  function custUpdate(dt, time) {
    if (!cust.visible) return;
    const u = cust.userData; u.t = (u.t || 0) + dt;
    let y = lerp(0.4, 1.95, ease(clamp(u.t / 0.9)));
    if (u.happy) y += Math.abs(Math.sin(time * 8)) * 0.18 * (u.happy >= 2 ? 1 : 0.3);
    cust.position.y = y; cust.rotation.z = Math.sin(time * 2) * 0.04;
  }
  let smokeT = 0;
  function fireUpdate(dt, time) {
    for (const s of flames) {
      const u = s.userData, f = 0.85 + Math.sin(time * 9 + u.ph) * 0.15 + Math.sin(time * 23 + u.ph * 3) * 0.08;
      s.position.set(u.x + Math.sin(time * 5 + u.ph) * 0.04, FIRE.y + 0.28 * u.s * f + 0.12, u.z);
      s.scale.set(0.5 * u.s * (2 - f), 0.85 * u.s * f, 1);
    }
    const fl = 0.82 + Math.sin(time * 13) * 0.1 + Math.sin(time * 27.3) * 0.06 + fx() * 0.08;
    fireLight.intensity = tune.fire_light * fl; sootMat.emissiveIntensity = 0.1 * fl; logM.emissiveIntensity = 0.5 + fl * 0.4;
    for (let i = 0; i < EMB_N; i++) {
      embLife[i] += dt * (0.35 + (i % 5) * 0.08);
      if (embLife[i] > 1) embLife[i] -= 1;
      const l = embLife[i], sd = i * 12.9898;
      embPos[i * 3] = FIRE.x + Math.sin(sd) * 0.25 + Math.sin(time * 3 + sd) * 0.08 * l + l * 0.25;
      embPos[i * 3 + 1] = FIRE.y + 0.1 + l * 1.25;
      embPos[i * 3 + 2] = FIRE.z + Math.cos(sd * 1.7) * 0.5;
    }
    embGeo.attributes.position.needsUpdate = true;
    smokeT -= dt; if (smokeT <= 0) { smokeT = 0.55; puff(tmpV.set(OV.x, BASE + 2.9, OV.z - 0.6), '#8d8590', 0.7, 2.6, 0.5, 0.2); }
    for (const q of puffs) {
      if (q.life <= 0) continue; q.life -= dt;
      if (q.life <= 0) { q.s.visible = false; continue; }
      const k = 1 - q.life / q.max;
      q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(q.grow * (0.5 + k)); q.s.material.opacity = Math.sin(k * Math.PI) * 0.55;
    }
  }
  function hintUpdate() {
    if (!hintKind || !hintAt) return;
    let x, y;
    if (hintAt.isVector3) { const s = toScreen(hintAt); x = s.x; y = s.y; }
    else { const r = hintAt.getBoundingClientRect(), o = root.getBoundingClientRect(); x = r.left - o.left + r.width / 2; y = r.top - o.top + r.height / 2; }
    E.hint.style.transform = `translate(${x}px, ${y}px)`;
  }

  // =====================================================================================
  // Input
  // =====================================================================================
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  /** Pizza-local point under the pointer (on a horizontal plane at the pizza's top). */
  function hitLocal(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const wp = pizza.getWorldPosition(tmpV2); plane.constant = -(wp.y + 0.06);
    if (!ray.ray.intersectPlane(plane, hitP)) return null;
    return pizza.worldToLocal(hitP.clone());
  }
  let ptr = null;
  on(canvas, 'pointerdown', e => {
    ac(); if (!G || paused || screen !== 'game' || E.modal.classList.contains('on')) return;
    e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
    const p = hitLocal(e.clientX, e.clientY);
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), lp: p, start: p, hist: [] };
    if (G.anim && G.st !== 'masa') return;
    if (G.st === 'masa') {
      if (G.toss) { tryCatch(); ptr = null; return; }
      if (p && Math.hypot(p.x, p.z) < Math.max(0.7, D.meanR * 1.5)) G.dragging = true;
    } else if (G.st === 'salsa' && G.ladle && p) {
      G.ladle.down = true; G.ladle.last = null; sauceStroke(p.x, p.z); G.hinted = true; hint(null);
    } else if (G.st === 'toppings' && p) {
      if (surfH(p.x, p.z) >= 0 || Math.hypot(p.x, p.z) < D.meanR * 1.1) {
        if (G.sel) addIng(G.sel, p.x, p.z, true);
        else { floatAt(pizza.position.clone(), 'Primero toca un bol \uE64E', 'meh'); const b = E.tray.querySelector('.bowl'); if (b) hint('tap', b); }
      }
    }
  });
  on(window, 'pointermove', e => {
    if (drag && e.pointerId === drag.pid) { moveDrag(e); return; }
    if (!G || paused || screen !== 'game') return;
    const p = hitLocal(e.clientX, e.clientY);
    if (G.st === 'salsa' && G.ladle && p) {
      if (ptr && G.ladle.down) sauceStroke(p.x, p.z); else if (e.pointerType === 'mouse') { G.ladle.x = p.x; G.ladle.z = p.z; }
      return;
    }
    if (!ptr || e.pointerId !== ptr.id) return;
    const now = performance.now();
    ptr.hist.push({ y: e.clientY, t: now }); while (ptr.hist.length && now - ptr.hist[0].t > 120) ptr.hist.shift();
    if (G.st === 'masa' && G.dragging && p && ptr.lp && !G.toss) {
      const d = Math.hypot(p.x - ptr.lp.x, p.z - ptr.lp.z);
      if (d > 0.002) {
        stretchAt(p.x, p.z, Math.min(d, 0.25));
        G.sq = (G.sq || 0) - d; if (G.sq <= 0) { sfx.squish(); G.sq = 0.35; }
        if (!G.hinted && D.meanR > tune.dough_start * 1.15) { G.hinted = true; hint(null); }
        const h = ptr.hist; // upward flick → toss
        if (h.length > 2) { const v = (h[0].y - e.clientY) / Math.max(16, now - h[0].t) * 1000; if (v > 2400 && D.meanR / tune.dough_target >= tune.toss_min) { G.dragging = false; startToss(); ptr = null; return; } }
      }
      ptr.lp = p;
    } else if (G.st === 'oven' && !G.anim && !G.peques) {
      const dx = e.clientX - ptr.x; ptr.x = e.clientX;
      if (Math.abs(dx) > 0) { pizza.rotation.y += dx * 0.012; G.rotAcc = (G.rotAcc || 0) + Math.abs(dx); if (G.rotAcc > 60) { G.rotAcc = 0; sfx.turn(); } if (!G.hinted) { G.hinted = true; hint(null); } }
    }
  });
  function endPtr(e, cancel) {
    if (drag && e.pointerId === drag.pid) { endDrag(e, cancel); return; }
    if (!ptr || e.pointerId !== ptr.id) return;
    const P0 = ptr; ptr = null;
    if (!G) return;
    G.dragging = false;
    if (G.ladle) G.ladle.down = false;
    if (G.st === 'serve' && !cancel && !G.anim && G.cutsDone < tune.cuts && !G.served) {
      const p = hitLocal(e.clientX, e.clientY), a = P0.start;
      if (!p || !a) return;
      const dx = p.x - a.x, dz = p.z - a.z, len = Math.hypot(dx, dz);
      if (len < 0.25) return;
      const ux = dx / len, uz = dz / len, off = -a.x * uz + a.z * ux;
      if (len > D.meanR * 1.0 && Math.abs(off) < D.meanR * 0.4) addCut(Math.atan2(uz, ux), off);
      else floatAt(pizza.position.clone(), '¡Corta de lado a lado por el centro!', 'meh');
    }
  }
  on(window, 'pointerup', e => endPtr(e, false));
  on(window, 'pointercancel', e => endPtr(e, true));

  // Tray bowls: tap = drop on a spot, drag = drop where you let go
  let drag = null;
  on(E.tray, 'pointerdown', e => {
    const b = e.target.closest('.bowl'); if (!b || !G || G.st !== 'toppings' || paused) return;
    e.preventDefault(); ac();
    drag = { id: b.dataset.ing, x0: e.clientX, y0: e.clientY, ghost: null, pid: e.pointerId, btn: b };
    b.classList.add('press');
  });
  function moveDrag(e) {
    if (!drag.ghost && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 12) {
      drag.ghost = document.createElement('div'); drag.ghost.className = 'dragi'; drag.ghost.innerHTML = `<img src="${ICON(drag.id)}" alt="">`; E.fxl.appendChild(drag.ghost);
    }
    if (drag.ghost) { const o = root.getBoundingClientRect(); drag.ghost.style.transform = `translate(${e.clientX - o.left}px, ${e.clientY - o.top}px)`; }
  }
  function endDrag(e, cancel) {
    const d = drag; drag = null; d.btn.classList.remove('press');
    if (d.ghost) {
      d.ghost.remove();
      if (!cancel && e.clientY < E.bottom.getBoundingClientRect().top) { const p = hitLocal(e.clientX, e.clientY); if (p && Math.hypot(p.x, p.z) < D.meanR * 1.6) addIng(d.id, p.x, p.z, true); }
    } else if (!cancel) addIng(d.id);
  }

  // Buttons
  function act(k) {
    if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); return; }
    if (!['toss', 'catch', 'out', 'left', 'right', 'autocut', 'photo'].includes(k)) sfx.click();
    if (k === 'play') newGame('jornada');
    else if (k === 'free') newGame('free');
    else if (k === 'help') show('help');
    else if (k === 'home') goTitle();
    else if (k === 'pause') pause();
    else if (k === 'resume') resume();
    else if (k === 'menu') goTitle();
    else if (k === 'again') newGame(G ? G.mode : 'jornada');
    else if (k === 'nextc') nextCustomer();
    else if (k === 'end') { closeModal(); endJornada(); }
    else if (k === 'again1') { closeModal(); if (G) startPizza(); }
    else if (k === 'photo') photo();
    else if (paused || !G) return;
    else if (k === 'next') nextStation();
    else if (k === 'toss') startToss();
    else if (k === 'catch') tryCatch();
    else if (k === 'undo') undoIng();
    else if (k === 'left') turn(1);
    else if (k === 'right') turn(-1);
    else if (k === 'out') takeOut();
    else if (k === 'autocut') autoCut();
    else if (k === 'plate') serveAs('plate');
    else if (k === 'box') serveAs('box');
  }
  on(root, 'click', e => {
    const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const a = e.target.closest('[data-a]'); if (a) { if (a.disabled) return; ac(); a.blur(); act(a.dataset.a); return; }
    const m = e.target.closest('[data-mode]'); if (m) { ac(); sfx.click(); SAVE.mode = m.dataset.mode; persist(); renderTitle(); return; }
    const b = e.target.closest('.bowl'); if (b && e.detail === 0 && G) { ac(); addIng(b.dataset.ing); }
  });
  on(window, 'keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (E.modal.classList.contains('on')) {
      if (k === 'enter' || k === ' ') { const b = E.card.querySelector('.btn.go'); if (b) { e.preventDefault(); ac(); act(b.dataset.a); } }
      else if (k === 'escape' && paused) resume();
      return;
    }
    if ((screen === 'title' || screen === 'help') && (k === 'enter' || k === ' ')) { e.preventDefault(); ac(); act('play'); return; }
    if (screen === 'help' && k === 'escape') { goTitle(); return; }
    if (screen !== 'game' || !G) return;
    if (k === 'escape' || k === 'p') { e.preventDefault(); pause(); return; }
    if (k === ' ' || k === 'enter') {
      e.preventDefault(); ac();
      if (G.toss) { tryCatch(); return; }
      const b = [...E.acts.querySelectorAll('.btn.go')].find(b => !b.disabled); if (b) act(b.dataset.a);
      return;
    }
    if (k === 'l' && G.st === 'masa') startToss();
    if (G.st === 'oven' && (k === 'arrowleft' || k === 'a')) turn(1);
    if (G.st === 'oven' && (k === 'arrowright' || k === 'd')) turn(-1);
    if (G.st === 'toppings' && (k === 'backspace' || k === 'z')) { e.preventDefault(); undoIng(); }
    if (G.st === 'serve' && k === 'c') autoCut();
  });

  // =====================================================================================
  // Loop, resize, visibility
  // =====================================================================================
  let raf = 0, last = 0, time = 0, frame = 0, composeT = 0;
  function gameUpdate(dt) {
    if (E.modal.classList.contains('on')) return;
    G.pt += dt; G.stT += dt;
    if (G.order) { const t = Math.floor(G.pt); E.clock.textContent = `\uE693 ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; } else E.clock.textContent = '\uE674 libre';
    if (G.anim) animUpdate(dt);
    if (G.st === 'masa') masaUpdate(dt);
    else if (G.st === 'salsa') salsaUpdate(dt);
    else if (G.st === 'oven') ovenUpdate(dt);
    piecesUpdate(dt);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now; time += dt; frame++;
    if (frame % 20 === 1) measureInsets();
    if (G && !paused && screen === 'game') gameUpdate(dt);
    pumoUpdate(dt, time); custUpdate(dt, time); fireUpdate(dt, time);
    if (D.dirty) doughUpdate();
    composeT -= dt; if (surfDirty && composeT <= 0) { compose(); composeT = 1 / 30; }
    cameraUpdate(dt, time); hintUpdate();
    renderer.render(scene, camera);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  const ro = new ResizeObserver(() => {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setSize(r.width, r.height); measureInsets(); cam.snap = cam.snap || frame < 2;
  });
  ro.observe(root);
  on(document, 'visibilitychange', () => { if (document.hidden) { persist(); pause(); stop(); } else start(); });

  if (params.get('debug')) {
    window.__pz = {
      get G() { return G; }, D, sauce, cam, camera, canvas, scene, renderer, CONFIG, act, hitLocal, toScreen, pizza,
      pieces: () => pieces, counts, stretchAt, sauceStroke, sauceStats, addIng, addCut, tryCatch, stationScore,
      shot(q = 0.9) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
      hideUI(h) { root.classList.toggle('pz-clean', !!h); },
    };
  }

  setMuted(SAVE.muted);
  goTitle(); cam.snap = true;
  { const r = root.getBoundingClientRect(); renderer.setSize(Math.max(1, r.width), Math.max(1, r.height)); measureInsets(); }
  start();
  if (params.get('scene') === 'game') newGame('jornada');
  if (params.get('scene') === 'free') newGame('free');

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
    for (const p of pieces) killPiece(p);
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__pz) delete window.__pz;
    G = null; drag = null; ptr = null;
    root.innerHTML = '';
  };
}
