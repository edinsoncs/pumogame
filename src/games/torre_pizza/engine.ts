// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Torre de Pizza: Pumo swings pizza pieces from a crane; one tap drops them. The standing tower is a
// stacking model (centre of mass against the support edge at every joint, plus a damped sway); what
// falls becomes free rigid bodies with a small impulse solver. Every model is built in code.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { cumulus } from './clouds';
import { towerEffects } from './effects';
import { CONFIG, PIECES, TIERS, PEQUES_SKIP, RETOS } from './config';

const ICON = id => `/games/pumocman/pumocman/ingredients/${id}.webp`;
const HOME = '/games/pumocman/home/';

const MARKUP = `
<div class="stage"></div>
<div class="vign"></div>
<div class="danger"></div>

<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <img class="emb" src="${HOME}emblem.webp" alt="PUMO">
    <h1 class="logo">Torre <i>de</i> <b>Pizza</b></h1>
    <p class="tag">Toca para soltar. ¡Haz la torre más alta sin que se caiga!</p>
    <div class="modes" role="group" aria-label="Modo de juego">
      <button class="chip" data-mode="peques">\uE691 Peques</button>
      <button class="chip" data-mode="normal">\uE674 Normal</button>
    </div>
    <button class="btn go big" data-a="play">\uE675 Jugar</button>
    <div class="row2">
      <button class="btn gold" data-a="retos">\uE615 Retos</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="best"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic p-swing"><span class="rope"><img src="${ICON('pepperoni')}" alt=""></span><span class="hand h-tap">\uE648</span></div><p><b>Toca</b> la pantalla para soltar la pieza cuando pase por encima de la torre.</p></li>
      <li><div class="pic p-stack"><img src="${ICON('queso')}" alt=""><img src="${ICON('pepperoni')}" alt=""><img src="${ICON('pina')}" alt=""><span class="star">\uE68C</span></div><p><b>¡Perfecto!</b> El aro se vuelve verde al pasar por el centro. Si aciertas, sumas combo y la torre gana estabilidad.</p></li>
      <li><div class="pic p-lean"><span class="lean"><img src="${ICON('champinon')}" alt=""><img src="${ICON('tomate')}" alt=""><img src="${ICON('queso')}" alt=""></span><span class="warn">\uE602</span></div><p><b>Cuidado:</b> si las pones torcidas la torre se tambalea… ¡y se cae!</p></li>
      <li><div class="pic p-wind"><span class="big-emo">\uE688</span><span class="big-emo">\uE660</span></div><p><b>Normal:</b> más arriba sopla el viento. <b>Peques:</b> piezas anchas y 3 salvavidas.</p></li>
    </ol>
    <p class="keys">Teclado: <b>Espacio</b> soltar · <b>Esc</b> pausa · <b>M</b> sonido</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="play">¡A jugar!</button>
    </div>
  </div>
</section>

<section class="scr retos" data-s="retos">
  <div class="hwrap">
    <h2>\uE615 Retos</h2>
    <p class="rsub"></p>
    <div class="rgrid"></div>
    <div class="row"><button class="btn ghost" data-a="home">← Volver</button></div>
  </div>
</section>

<section class="scr game" data-s="game">
  <header class="hud">
    <button class="hbtn" data-a="pause" aria-label="Pausa">\uE671</button>
    <div class="towerBrand"><img class="hemb" src="${HOME}emblem.webp" alt=""><strong>PUMO</strong></div>
    <div class="hpill"><b class="height">0,0 m</b><small class="floors">0 pisos</small></div>
    <div class="lives"></div>
    <button class="hbtn mute" data-a="mute" aria-label="Sonido">\uE699</button>
  </header>
  <div class="goal"><span class="gname"></span><div class="gbar"><i></i></div><span class="gtxt"></span></div>
  <div class="wind"><span>\uE688</span><b>→</b></div>
  <div class="combo"></div>
  <button class="releasePiece">Soltar</button>
  <div class="taphint"><span class="hand">\uE648</span> Toca para soltar</div>
  <div class="banner"></div>
</section>

<div class="modal"><div class="card"></div></div>
<div class="fx"></div>
<div class="flash"></div>
`;

/**
 * Mounts Torre de Pizza into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, listeners, sound and WebGL and empties root.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels (effects only; the game itself runs on simulated time). */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  let dead = false;

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  const fmt = h => h.toFixed(1).replace('.', ',') + ' m';

  // ---- Randomness: gameplay through rng(); effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  let rng = makeRng(SEED);
  const fx = makeRng(SEED * 7919 + 13);
  let runs = 0;

  // ---- Save ----
  const KEY = 'pumo.torre_pizza.save';
  let SAVE = { v: 1, muted: false, mode: 'normal', best: { peques: 0, normal: 0 }, retos: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) SAVE = { ...SAVE, ...s, best: { ...SAVE.best, ...(s.best || {}) }, retos: Array.isArray(s.retos) ? s.retos : [] }; } catch (e) { /* no save */ }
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
    drop: () => { tone(520, 0.16, 'sine', 0.14, 240); noise(0.12, 0.08, 1200, 0.8); },
    thud: m => { noise(0.16, 0.4, 240, 1, 'lowpass'); tone(150 - m * 14, 0.16, 'sine', 0.32, 70); },
    perfect: c => { const b = 523 * Math.pow(1.122, Math.min(c, 10)); [1, 1.26, 1.5].forEach((k, i) => tone(b * k, 0.2, 'triangle', 0.2, 0, i * 0.055)); },
    creak: () => { tone(160 + fx() * 60, 0.18, 'sawtooth', 0.05, 110); },
    whoosh: () => noise(0.9, 0.16, 700, 0.6),
    slip: () => { tone(420, 0.35, 'triangle', 0.16, 130); },
    crash: () => { noise(0.9, 0.5, 300, 0.7, 'lowpass'); noise(0.5, 0.3, 1800, 0.7, 'bandpass', 0.05); tone(90, 0.5, 'sine', 0.3, 40); },
    clack: v => { noise(0.07, 0.1 + v * 0.3, 500 + fx() * 900, 1.2); },
    save: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, 0, i * 0.06)); },
    cheer: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.2, 0, i * 0.08)); noise(1.0, 0.14, 1500, 0.5, 'bandpass', 0.1); },
    meh: () => { tone(330, 0.2, 'triangle', 0.16); tone(262, 0.3, 'triangle', 0.16, 0, 0.18); tone(196, 0.45, 'triangle', 0.16, 0, 0.4); },
    star: i => tone(880 * Math.pow(1.26, i), 0.25, 'triangle', 0.22),
  };
  function setMuted(m) {
    SAVE.muted = m; persist();
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), height: $('.height'), floors: $('.floors'), lives: $('.lives'), goal: $('.goal'), wind: $('.wind'), combo: $('.combo'),
    taphint: $('.taphint'), banner: $('.banner'), modal: $('.modal'), card: $('.card'), fxl: $('.fx'), flash: $('.flash'), best: $('.best'),
    danger: $('.danger'), rgrid: $('.rgrid'), rsub: $('.rsub'),
  };
  let screen = 'title';
  function show(name) { screen = name; root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name)); root.dataset.scr = name; }

  // =====================================================================================
  // Three.js: renderer, scene, resources
  // =====================================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: !!params.get('debug') });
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
  const bg = new THREE.Color('#ffd9a8');
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 70, 230);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.2, 420);

  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose(); pmrem.dispose();
  track(envRT);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.35;

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  const loader = new THREE.TextureLoader();
  const emblemTex = track(loader.load(HOME + 'emblem.webp')); emblemTex.colorSpace = THREE.SRGBColorSpace; emblemTex.anisotropy = 4;
  const std = (color, roughness = 0.6, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const geo = g => track(g);
  /** Mesh with shadows. */
  function mesh(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }

  // ---- Lights (one shadow light) ----
  const hemi = new THREE.HemisphereLight('#fff1d6', '#c9774a', 1.25);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff3df', 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1; key.shadow.camera.far = 40;
  key.shadow.camera.left = -7; key.shadow.camera.right = 7; key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
  key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; key.shadow.radius = 4;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#c9b8ff', 0.5);
  fill.position.set(-6, 4, 6); scene.add(fill);

  // =====================================================================================
  // World: terrace, table, plate, sky
  // =====================================================================================
  const FLOOR_Y = -3, TABLE_Y = -0.2, TABLE_R = 3.3, PLATE_R0 = 1.7;
  const floorTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e9a86f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f2bb85' : '#e19a5e'; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  }, [30, 30]);
  const floor = mesh(geo(new THREE.CircleGeometry(130, 48)), std('#ffffff', 0.9, { map: floorTex }), false, true);
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR_Y; scene.add(floor);
  const clothTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff8ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(227,23,62,.55)'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, h); g.fillRect(0, i * 32, w, 32); }
  }, [2, 2]);
  const woodMat = std('#a8683a', 0.75);
  const table = new THREE.Group(); scene.add(table);
  const tableTop = mesh(geo(new THREE.CylinderGeometry(TABLE_R, TABLE_R, 0.22, 40)), [std('#e3173e', 0.7), std('#ffffff', 0.8, { map: clothTex }), woodMat]);
  tableTop.position.y = TABLE_Y - 0.11; table.add(tableTop);
  const skirt = mesh(geo(new THREE.CylinderGeometry(TABLE_R + 0.02, TABLE_R + 0.12, 0.7, 40, 1, true)), std('#ffffff', 0.85, { map: clothTex, side: THREE.DoubleSide }), true, false);
  skirt.position.y = TABLE_Y - 0.4; table.add(skirt);
  const leg = mesh(geo(new THREE.CylinderGeometry(0.35, 0.5, 2.6, 14)), woodMat); leg.position.y = FLOOR_Y + 1.3; table.add(leg);
  const foot = mesh(geo(new THREE.CylinderGeometry(1.5, 1.7, 0.16, 20)), woodMat); foot.position.y = FLOOR_Y + 0.08; table.add(foot);

  const plate = new THREE.Group(); scene.add(plate);
  const plateMat = std('#fffdf7', 0.25);
  const plateBody = mesh(geo(new THREE.CylinderGeometry(PLATE_R0, PLATE_R0 * 0.82, 0.2, 40)), plateMat); plateBody.position.y = -0.1; plate.add(plateBody);
  const plateRim = mesh(geo(new THREE.TorusGeometry(PLATE_R0, 0.07, 8, 44)), std('#e3173e', 0.4)); plateRim.rotation.x = Math.PI / 2; plateRim.position.y = -0.02; plate.add(plateRim);
  const emblemMat = track(new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true, depthWrite: false, toneMapped: false }));
  const plateLogo = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.5, 1.4)), emblemMat); plateLogo.rotation.x = -Math.PI / 2; plateLogo.position.y = 0.006; plateLogo.renderOrder = 1; plate.add(plateLogo);
  // PUMO signs on the table edge (visible when the plate is covered)
  for (const a of [-0.55, 0.55]) {
    const s = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.95, 0.88)), emblemMat);
    s.position.set(Math.sin(a) * 2.55, TABLE_Y + 0.008, Math.cos(a) * 2.55); s.rotation.x = -Math.PI / 2; s.rotation.z = -a; s.renderOrder = 1; table.add(s);
  }

  // Sky: sun, clouds, stars
  const softTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const sun = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: softTex, color: '#ffe27a', transparent: true, depthWrite: false, fog: false, opacity: 0.95 })));
  sun.scale.setScalar(11); sun.position.set(-11, 13, -40); scene.add(sun);
  function drawCloud(c,w,h,variant) {
    const pixels=c.createImageData(w,h);
    pixels.data.set(cumulus(w,h,variant));
    c.putImageData(pixels,0,0);
  }
  const cloudLayers=[1,2,3].map(variant=>track(new THREE.SpriteMaterial({
    map:canvasTex(320,154,(c,w,h)=>drawCloud(c,w,h,variant)),
    transparent:true, depthWrite:false, fog:false, toneMapped:false
  })));
  const clouds = [];
  for(let i=0;i<22;i++){
    const layer=i%3, g=new THREE.Sprite(cloudLayers[layer]);
    const width=7+fx()*4+layer;
    g.scale.set(width,width*.46,1);
    g.position.set((fx()-.5)*34,4+i*4.2+fx()*2,-10-layer*6);
    scene.add(g); clouds.push({g,v:(.38+fx()*.16)/(1+layer*.6)});
  }
  const signatureTex = canvasTex(768, 368, (c,w,h) => {
    drawCloud(c,w,h,0);
    c.save(); c.translate(384,210); c.rotate(-0.055);
    c.textAlign='center'; c.textBaseline='middle';
    c.font='900 158px "Arial Rounded MT Bold", "Arial Black", Arial, sans-serif';
    c.lineJoin='round'; c.strokeStyle='#ffffff'; c.lineWidth=13; c.strokeText('PUMO',0,0,512);
    c.fillStyle='#881539'; c.fillText('PUMO',0,9,512);
    c.fillStyle='#e3173e'; c.fillText('PUMO',0,0,512);
    c.restore();
  });
  const signature = new THREE.Sprite(track(new THREE.SpriteMaterial({
    map:signatureTex, transparent:true, depthWrite:false, fog:false, toneMapped:false
  })));
  scene.add(signature);
  let cloudTime=0;
  function placeSignature(dt, tv) {
    if (!motion.matches && !paused) cloudTime+=dt;
    const depth=cam.dist+5, units=2*depth*tv/cam.H;
    const width=Math.min(cam.W*0.34, Math.max(117,Math.min(cam.H*0.31,310)));
    const height=width*368/768;
    const onLeft=cam.view==='over' && cam.W>cam.H*1.05;
    const inset=width*(0.62+0.045*Math.sin(cloudTime*0.36));
    const x=onLeft?inset:cam.W-inset;
    const top=cam.view==='title'?Math.max(72,(cam.H-cam.panelBot)*0.12):Math.min(153,cam.H*0.41);
    const y=Math.min(cam.H*0.56,top+height/2+Math.sin(cloudTime*0.64)*5);
    // Compensate for the title and results panels' off-axis camera projection.
    const m=camera.projectionMatrix.elements;
    signature.position.set((2*x/cam.W-1+m[8])*depth/m[0],
      (1-2*y/cam.H+m[9])*depth/m[5],-depth).applyQuaternion(camera.quaternion).add(camera.position);
    signature.scale.set(width*units,height*units,1);
  }
  const starGeo = geo(new THREE.BufferGeometry());
  { const a = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { a[i * 3] = (fx() - 0.5) * 150; a[i * 3 + 1] = 30 + fx() * 170; a[i * 3 + 2] = -45 - fx() * 30; } starGeo.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
  const starMat = track(new THREE.PointsMaterial({ color: '#fff8d8', size: 0.5, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  scene.add(new THREE.Points(starGeo, starMat));
  const SKY = [[0, new THREE.Color('#ffd9a8')], [9, new THREE.Color('#aee0ff')], [26, new THREE.Color('#6f9cf0')], [48, new THREE.Color('#3b2a9c')], [75, new THREE.Color('#1b0848')]];
  const eveningCloud=new THREE.Color('#968bcc'), dawnCloud=new THREE.Color('#ffe1ce'), daylightCloud=new THREE.Color('#ffffff');
  function skyAt(y) {
    const dusk=clamp((y-24)/38);
    cloudLayers.forEach((mat,i)=>{
      mat.color.copy(dawnCloud).lerp(daylightCloud,clamp(y/10)).lerp(eveningCloud,dusk);
      mat.opacity=(.95-i*.15)*(1-.56*dusk);
    });
    signature.material.color.copy(daylightCloud).lerp(eveningCloud,dusk*.21);
    let i = 0; while (i < SKY.length - 2 && y > SKY[i + 1][0]) i++;
    bg.copy(SKY[i][1]).lerp(SKY[i + 1][1], clamp((y - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])));
    starMat.opacity = clamp((y - 30) / 30);
  }

  // Record line
  const recLine = new THREE.Group(); recLine.visible = false; scene.add(recLine);
  const recRing = new THREE.Mesh(geo(new THREE.TorusGeometry(2.6, 0.035, 6, 48)), track(new THREE.MeshBasicMaterial({ color: '#ffcf2e', transparent: true, opacity: 0.85 }))); recRing.rotation.x = Math.PI / 2; recLine.add(recRing);
  const recTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#ffcf2e'; g.beginPath(); g.roundRect(4, 6, w - 8, h - 12, 24); g.fill(); g.fillStyle = '#1f1d3a'; g.font = 'bold 34px Arial Rounded MT Bold, Trebuchet MS, PumoIcons, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\uE68C RÉCORD', w / 2, h / 2 + 2); });
  const recTag = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: recTex, transparent: true, depthWrite: false }))); recTag.scale.set(1.5, 0.375, 1); recTag.position.set(-2.1, 0.3, 0.6); recLine.add(recTag);

  // Effects pools: dust puffs, perfect rings, wind streaks
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const effects = towerEffects(scene);
  function burst(...args) { if (!motion.matches) effects.burst(...args); }
  function celebrateTower() {
    const top = T[T.length-1];
    if (top) burst('record',top.x+dAt(top.y),towerTop(),top.wt,38);
  }
  const puffs = [];
  for (let i = 0; i < 28; i++) {
    const s = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false, opacity: 0 })));
    s.visible = false; scene.add(s); puffs.push({ s, life: 0, max: 1, v: new THREE.Vector3(), grow: 1 });
  }
  /** Spawns a soft dust puff at a world position. */
  function puff(x, y, z, color, size = 0.5, life = 0.7, vx = 0, vy = 0.5) {
    const q = puffs.find(q => q.life <= 0); if (!q) return;
    q.s.position.set(x, y, z); q.s.material.color.set(color); q.s.visible = true; q.life = q.max = life; q.grow = size;
    q.v.set(vx + (fx() - 0.5) * 0.5, vy * (0.5 + fx() * 0.8), (fx() - 0.5) * 0.8); q.s.scale.setScalar(size * 0.4);
  }
  const ringGeo = geo(new THREE.RingGeometry(0.86, 1, 40));
  const rings = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(ringGeo, track(new THREE.MeshBasicMaterial({ color: '#fff4b0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); rings.push({ m, t: 0, r: 1 }); }
  function ring(x, y, r) { const q = rings.find(q => q.t <= 0) || rings[0]; q.t = 0.5; q.r = r; q.m.position.set(x, y, 0); q.m.visible = true; }
  const streakGeo = geo(new THREE.PlaneGeometry(1.6, 0.03));
  const streakMat = track(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }));
  const streaks = [];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(streakGeo, streakMat); m.visible = false; scene.add(m); streaks.push({ m, life: 0 }); }

  // =====================================================================================
  // Pieces (models built in code, one template per kind, clones share geometry and materials)
  // =====================================================================================
  const tpl = {};
  function topTex(draw) { return canvasTex(256, 256, draw); }
  function buildPiece(id) {
    const d = PIECES[id], g = new THREE.Group();
    if (id === 'pizza') {
      const t = topTex((c, w) => {
        c.fillStyle = '#e2a85a'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2);
        c.fillStyle = '#c8261a'; c.beginPath(); c.arc(0, 0, 112, 0, TAU); c.fill();
        c.fillStyle = '#ffd866'; c.beginPath(); c.arc(0, 0, 104, 0, TAU); c.fill();
        for (let i = 0; i < 30; i++) { c.fillStyle = i % 2 ? '#ffe9a0' : '#ffc94a'; const a = fx() * TAU, r = fx() * 92; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 8 + fx() * 12, 0, TAU); c.fill(); }
        for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, r = i % 3 === 0 ? 30 : 74; c.fillStyle = '#b3261e'; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 17, 0, TAU); c.fill(); c.fillStyle = '#d2463a'; c.beginPath(); c.arc(Math.cos(a) * r - 4, Math.sin(a) * r - 4, 6, 0, TAU); c.fill(); }
        for (let i = 0; i < 12; i++) { const a = fx() * TAU, r = fx() * 95; c.fillStyle = '#3c9b3a'; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 7, 3.5, fx() * 3, 0, TAU); c.fill(); }
      });
      const baked = canvasTex(768,64,(c,w,h)=>{
        const grad=c.createLinearGradient(0,0,0,h);
        for(const [at,color] of [[0,'#a43d18'],[0.24,'#df8232'],[0.56,'#ffcb71'],[0.84,'#db873f'],[1,'#89421c']]) grad.addColorStop(at,color);
        c.fillStyle=grad; c.fillRect(0,0,w,h);
        for(let i=0;i<320;i++){
          c.fillStyle=i%3?'#8f3a1855':'#fff3b97a';
          c.beginPath(); c.ellipse((i*137)%w,5+(i*29)%53,1+i%6,1+i%3,Math.sin(i)*0.4,0,TAU); c.fill();
        }
        c.fillStyle='#ffce46'; c.beginPath(); c.moveTo(0,0);
        for(let x=0;x<=w;x++) c.lineTo(x,7+2*Math.cos(TAU*x/48)+25*Math.pow(Math.sin(Math.PI*x/96),26));
        c.lineTo(w,0); c.fill();
      });
      const crust = std('#ffffff', 0.75,{map:baked,bumpMap:baked,bumpScale:0.018});
      const rim=mesh(geo(new THREE.TorusGeometry(d.wt*0.93,0.077,8,48)),crust);
      rim.rotation.x=Math.PI/2; rim.position.y=d.h/2-0.058; g.add(rim);
      g.add(mesh(geo(new THREE.CylinderGeometry(d.wt, d.wt * 0.96, d.h, 36)), [crust, std('#ffffff', 0.6, { map: t }), crust]));
    } else if (id === 'caja') {
      const t = topTex((c, w) => { c.fillStyle = '#f0e2c8'; c.fillRect(0, 0, w, w); c.strokeStyle = '#e3173e'; c.lineWidth = 12; c.strokeRect(14, 14, w - 28, w - 28); c.fillStyle = '#5f1fc2'; c.font = 'bold 26px Trebuchet MS, PumoIcons, sans-serif'; c.textAlign = 'center'; c.fillText('PIZZA', w / 2, w - 34); });
      const band=canvasTex(512,80,(c,w,h)=>{
        c.fillStyle='#cc1131'; c.fillRect(0,0,w,h);
        c.fillStyle='#7c1324'; c.fillRect(0,17,w,5);
        c.fillStyle='#fff5df'; c.font='900 48px Arial'; c.textAlign='center'; c.fillText('PUMO',256,65);
        for(let x=0;x<w;x+=16) if(x<160||x>=352) c.fillRect(x,32+(x/16%2)*16,16,16);
      });
      const card = std('#e6d2ad', 0.85), side = std('#ffffff', 0.7,{map:band});
      g.add(mesh(geo(new THREE.BoxGeometry(d.wt * 2, d.h, d.col.hz * 2)), [side, side, std('#ffffff', 0.8, { map: t }), card, side, side]));
      const logo = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.05, 0.98)), emblemMat); logo.rotation.x = -Math.PI / 2; logo.position.y = d.h / 2 + 0.004; g.add(logo);
    } else if (id === 'queso') {
      const m = std('#ffc934', 0.45), hole = std('#e59a10', 0.6);
      g.add(mesh(geo(new RoundedBoxGeometry(d.wt * 2, d.h, d.col.hz * 2, 3, 0.07)), m));
      const hg = geo(new THREE.CircleGeometry(1, 14));
      [[-0.45, 0.05, 0.11], [0.1, -0.08, 0.15], [0.5, 0.1, 0.08], [-0.1, 0.13, 0.06]].forEach(([x, y, r]) => { const h = new THREE.Mesh(hg, hole); h.scale.setScalar(r); h.position.set(x, y, d.col.hz + 0.002); g.add(h); });
      [[-0.4, -0.2, 0.13], [0.3, 0.2, 0.1], [0.35, -0.25, 0.07], [-0.1, 0.25, 0.08]].forEach(([x, z, r]) => { const h = new THREE.Mesh(hg, hole); h.scale.setScalar(r); h.rotation.x = -Math.PI / 2; h.position.set(x, d.h / 2 + 0.002, z); g.add(h); });
    } else if (id === 'pepperoni') {
      const t = topTex((c, w) => { c.fillStyle = '#c6332a'; c.fillRect(0, 0, w, w); for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? '#a8211b' : '#e2685c'; c.beginPath(); c.arc(fx() * w, fx() * w, 5 + fx() * 10, 0, TAU); c.fill(); } c.strokeStyle = '#8f1a15'; c.lineWidth = 12; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 6, 0, TAU); c.stroke(); });
      const side = std('#a8211b', 0.5);
      g.add(mesh(geo(new THREE.CylinderGeometry(d.wt, d.wt, d.h, 32)), [side, std('#ffffff', 0.5, { map: t }), side]));
    } else if (id === 'pina') {
      const h = d.h / 2, R = d.wt, pts = [[0.3, -h], [R - 0.06, -h], [R, -h + 0.06], [R, h - 0.06], [R - 0.06, h], [0.3, h], [0.26, 0], [0.3, -h]].map(p => new THREE.Vector2(p[0], p[1]));
      g.add(mesh(geo(new THREE.LatheGeometry(pts, 28)), std('#ffd43b', 0.45, { side: THREE.DoubleSide })));
      const lineM = std('#e8a81c', 0.6), lg = geo(new THREE.BoxGeometry(0.5, 0.012, 0.04));
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, l = new THREE.Mesh(lg, lineM); l.position.set(Math.cos(a) * 0.57, h + 0.004, Math.sin(a) * 0.57); l.rotation.y = -a; g.add(l); }
    } else if (id === 'bacon') {
      const t = canvasTex(256, 64, (c, w, hh) => { c.fillStyle = '#b5352b'; c.fillRect(0, 0, w, hh); for (const [y, col, lw] of [[14, '#f6d9b8', 9], [34, '#e0584a', 7], [50, '#f6d9b8', 8]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / 18) * 5); c.stroke(); } });
      const side = std('#9c2a22', 0.55);
      g.add(mesh(geo(new RoundedBoxGeometry(d.wt * 2, d.h, d.col.hz * 2, 2, 0.05)), [side, side, std('#ffffff', 0.5, { map: t }), side, side, side]));
    } else if (id === 'champinon') {
      const capH = 0.36, stemH = d.h - capH;
      const stem = mesh(geo(new THREE.CylinderGeometry(0.3, d.wb, stemH, 18)), std('#f6e8cf', 0.7)); stem.position.y = -d.h / 2 + stemH / 2; g.add(stem);
      const cap = mesh(geo(new THREE.CylinderGeometry(d.wt, 0.84, capH, 24)), [std('#c98f5a', 0.55), std('#d9a674', 0.55), std('#8a5a3a', 0.8)]); cap.position.y = d.h / 2 - capH / 2; g.add(cap);
      const dot = std('#f0d2a8', 0.6), dg = geo(new THREE.CircleGeometry(0.09, 10));
      [[0.3, 0.2], [-0.35, 0.1], [0.05, -0.4], [-0.15, 0.42], [0.45, -0.2]].forEach(([x, z]) => { const s = new THREE.Mesh(dg, dot); s.rotation.x = -Math.PI / 2; s.position.set(x, d.h / 2 + 0.003, z); g.add(s); });
    } else if (id === 'pimiento') {
      g.add(mesh(geo(new RoundedBoxGeometry(d.wt * 2, d.h, d.wt * 2, 4, 0.17)), std('#3fb54a', 0.3)));
      const st = mesh(geo(new THREE.CylinderGeometry(0.06, 0.1, 0.1, 8)), std('#2a7a2e', 0.6)); st.position.y = d.h / 2 + 0.03; g.add(st);
    } else if (id === 'tomate') {
      const b = mesh(geo(new THREE.SphereGeometry(0.56, 24, 16)), std('#e8392b', 0.28)); b.scale.y = d.h / 1.12; g.add(b);
      const leafM = std('#2f9a3a', 0.6), lg = geo(new THREE.ConeGeometry(0.07, 0.3, 5));
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, l = mesh(lg, leafM, false, false); l.position.set(Math.cos(a) * 0.13, d.h / 2 - 0.015, Math.sin(a) * 0.13); l.rotation.set(Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35); g.add(l); }
    } else if (id === 'aceituna') {
      const b = mesh(geo(new THREE.SphereGeometry(d.wt + 0.04, 20, 14)), std('#2b2438', 0.22)); b.scale.y = d.h / ((d.wt + 0.04) * 2); g.add(b);
      const c = new THREE.Mesh(geo(new THREE.CircleGeometry(0.15, 14)), std('#e3173e', 0.4)); c.rotation.x = -Math.PI / 2; c.position.y = d.h / 2 + 0.002; g.add(c);
    }
    return g;
  }
  /** A new piece object (not yet in the scene). wm: width multiplier (Peques). */
  function makePiece(id, wm = 1) {
    if (!tpl[id]) tpl[id] = buildPiece(id);
    const d = PIECES[id], m = tpl[id].clone();
    m.scale.set(wm, 1, wm);
    const col = d.col.t === 'box' ? { t: 'box', hx: d.col.hx * wm, hz: d.col.hz * wm } : { t: 'cyl', r: d.col.r * wm };
    return { id, def: d, wb: d.wb * wm, wt: d.wt * wm, h: d.h, m: d.m * wm * wm, wm, col, mesh: m, x: 0, tx: 0, y: 0, yaw: 0, sq: 0 };
  }

  // =====================================================================================
  // Pumo on his cloud, with the crane
  // =====================================================================================
  const rig = new THREE.Group(); scene.add(rig); // origin = the pendulum pivot
  const pumo = new THREE.Group(); pumo.scale.setScalar(0.8); pumo.position.set(0, 0.5, -1.2); rig.add(pumo);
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
  const scarfMat = std('#e3173e', 0.55);
  const scarf = mesh(geo(new THREE.TorusGeometry(0.6, 0.075, 10, 32)), scarfMat); scarf.rotation.x = Math.PI / 2 + 0.12; scarf.position.y = -0.47; pBody.add(scarf);
  const knot = mesh(geo(new THREE.SphereGeometry(0.1, 12, 10)), scarfMat); knot.position.set(0.28, -0.5, 0.55); pBody.add(knot);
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
  const pumoState = { mood: 'happy', moodT: 0, hop: 0, hopPh: 0, cheer: 0, blink: 2 };
  /** Sets Pumo's face for a while: happy, wow, worried, sad. */
  function mood(m, secs = 2.5) { pumoState.mood = m; pumoState.moodT = secs; }
  function cheer(secs = 1.2) { pumoState.cheer = secs; mood('wow', secs); pumoState.hop = 1; }

  // Cloud under Pumo, crane arm, flag with the PUMO emblem
  const cloudM = std('#ffffff', 0.9, { emissive: '#8f9fd0', emissiveIntensity: 0.25 });
  const cg = geo(new THREE.SphereGeometry(0.5, 14, 10));
  [[-0.75, -0.2, 0, 1.0], [0, -0.28, 0.1, 1.25], [0.75, -0.2, 0, 1.0], [-0.35, -0.3, -0.45, 0.9], [0.4, -0.32, -0.4, 0.95], [0.35, -0.3, 0.45, 0.85], [-0.4, -0.3, 0.42, 0.8]].forEach(([x, y, z, s]) => { const c = mesh(cg, cloudM, true, false); c.position.set(x, y - 0.1, z - 1.2); c.scale.set(s, s * 0.7, s); rig.add(c); });
  const craneM = std('#e3173e', 0.45), goldM = std('#ffcf2e', 0.35, { metalness: 0.3 });
  const arm = mesh(geo(new RoundedBoxGeometry(0.16, 0.16, 1.5, 2, 0.04)), craneM); arm.position.set(0, 0.06, -0.45); arm.rotation.x = 0.06; rig.add(arm);
  const pulley = mesh(geo(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 16)), goldM); pulley.rotation.z = Math.PI / 2; pulley.position.set(0, 0, 0.1); rig.add(pulley);
  const flagPole = mesh(geo(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 8)), woodMat); flagPole.position.set(1.05, 0.55, -1.25); rig.add(flagPole);
  const flag = new THREE.Group(); flag.position.set(1.08, 1.05, -1.25); rig.add(flag);
  const flagCloth = mesh(geo(new THREE.PlaneGeometry(1.0, 0.8)), std('#fff8ec', 0.8, { side: THREE.DoubleSide }), true, false); flagCloth.position.x = 0.5; flag.add(flagCloth);
  const flagLogo = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.74, 0.69)), emblemMat); flagLogo.position.set(0.5, 0, 0.006); flag.add(flagLogo);
  const ropeMat = std('#5a3b22', 0.9);
  const rope = mesh(geo(new THREE.CylinderGeometry(0.025, 0.025, 1, 6)), ropeMat, true, false); scene.add(rope);
  const hook = mesh(geo(new THREE.TorusGeometry(0.09, 0.03, 6, 14)), goldM, true, false); scene.add(hook);
  // Aim shadow: a soft dark blob on the tower top under the hanging piece
  const aim = new THREE.Mesh(geo(new THREE.CircleGeometry(1, 24)), track(new THREE.MeshBasicMaterial({ color: '#1f1d3a', transparent: true, opacity: 0.16, depthWrite: false })));
  const targetRing = new THREE.Mesh(geo(new THREE.RingGeometry(0.9,1,48)),track(new THREE.MeshBasicMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false
  })));
  targetRing.rotation.x=-Math.PI/2; targetRing.renderOrder=3; scene.add(targetRing);
  aim.rotation.x = -Math.PI / 2; aim.renderOrder = 2; scene.add(aim);

  // =====================================================================================
  // Simulation state
  // =====================================================================================
  const STEP = 1 / 120;
  /** The standing tower, bottom to top. */
  const T = [];
  /** Free rigid bodies (fallen pieces). */
  const bodies = [];
  /** World: sway (top displacement D, Dz), wind, plate. */
  const W = { D: 0, Dv: 0, Dz: 0, Dzv: 0, wind: 0, windGoal: 0, windT: 0, windOn: 0, plateR: PLATE_R0, margin: 9, toppleT: 0, immune: 0, shake: 0, t: 0, creakT: 0 };
  /** Crane: pivot height, swing phase, hanging piece, falling piece. */
  const C = { pivotY: 6, phase: 0, ang: 0, len: 0.5, piece: null, fall: null, reel: 0, px: 0, py: 0, force: null, next: null };
  let G = null, paused = false, slow = 0, timeScale = 1;
  const mode = () => SAVE.mode === 'peques' ? 'peques' : 'normal';

  const towerTop = () => T.length ? T[T.length - 1].y + T[T.length - 1].h / 2 : 0;
  /** Sideways displacement of the swaying tower at height y. */
  function dAt(y, D = W.D) { const u = y / Math.max(towerTop(), 1); return D * u * (0.4 + 0.6 * u); }
  function slopeAt(y, D = W.D) { const H = Math.max(towerTop(), 1), u = y / H; return D / H * (0.4 + 1.2 * u); }

  /** Smallest support margin of the tower: at every joint, the centre of mass of everything above against the contact edges. */
  function stability() {
    let M = 0, MX = 0, MY = 0, best = 9, idx = -1, side = 1;
    for (let i = T.length - 1; i >= 0; i--) {
      const p = T[i]; M += p.m; MX += p.m * p.x; MY += p.m * p.y;
      const bx = i ? T[i - 1].x : 0, bw = i ? T[i - 1].wt : W.plateR;
      const lo = Math.max(p.x - p.wb, bx - bw), hi = Math.min(p.x + p.wb, bx + bw);
      const yi = p.y - p.h / 2;
      const cx = MX / M + (dAt(MY / M) - dAt(yi)) * tune.lean_topple;
      const a = cx - lo, b = hi - cx, m = Math.min(a, b);
      if (m < best) { best = m; idx = i; side = a < b ? -1 : 1; }
    }
    return { m: best, idx, side, comX: M ? MX / M : 0, mass: M };
  }

  function clearWorld() {
    effects.clear();
    for(const q of puffs){ q.life=0; q.s.visible=false; }
    for(const q of rings){ q.t=0; q.m.visible=false; }
    for(const q of streaks){ q.life=0; q.m.visible=false; }
    for (const p of T) scene.remove(p.mesh); T.length = 0;
    for (const b of bodies) scene.remove(b.P.mesh); bodies.length = 0;
    if (C.piece) scene.remove(C.piece.mesh); if (C.fall) scene.remove(C.fall.P.mesh);
    C.piece = null; C.fall = null; C.force = null; C.len = 0.5; C.reel = 0;
    W.D = W.Dv = W.Dz = W.Dzv = 0; W.wind = W.windGoal = 0; W.windT = 3; W.windOn = 0; W.margin = 9; W.toppleT = 0; W.immune = 0; W.shake = 0;
    slow = 0; timeScale = 1;
  }
  function setPlate(r) { W.plateR = r; const k = r / PLATE_R0; plate.scale.set(k, 1, k); }
  /** Puts a piece on the tower without a drop (title scene and tests). */
  function addStatic(id, x, wm = 1) {
    const p = makePiece(id, wm); p.x = p.tx = x; p.y = towerTop() + p.h / 2; p.yaw = id === 'pizza' || id === 'pepperoni' ? fx() * TAU : 0;
    scene.add(p.mesh); T.push(p); return p;
  }

  // ---- Piece choice ----
  function pickId() {
    if (!G) return ['tomate', 'pepperoni', 'queso'][Math.floor(fx() * 3)];
    if (G.reto) { const pool = G.reto.pool; return pool[Math.floor(rng() * pool.length)]; }
    let tier = TIERS[0]; for (const t of TIERS) if (G.count >= t.from) tier = t;
    const ids = Object.keys(tier.pool).filter(id => !(G.peques && PEQUES_SKIP.includes(id)) && !(id === G.last && id === G.last2));
    let sum = 0; for (const id of ids) sum += tier.pool[id];
    let r = rng() * sum; for (const id of ids) { r -= tier.pool[id]; if (r <= 0) return id; }
    return ids[0];
  }
  function swingPeriod() {
    if (!G) return 3.2;
    let p = G.reto ? tune.swing_period / (G.reto.speed || 1) : lerp(tune.swing_period, tune.swing_period_min, clamp(G.count / tune.swing_ramp));
    if (G.peques) p *= tune.peques_period_mult;
    return p;
  }
  const swingAmp = () => tune.swing_amp * (G && G.peques ? tune.peques_amp_mult : 1);

  /** Hangs the next piece on the crane. */
  function spawnNext() {
    const id = pickId();
    const p = makePiece(id, G && G.peques ? tune.peques_width : 1);
    if (G) { G.last2 = G.last; G.last = id; G.count++; G.phase = 'swing'; }
    p.yaw = id === 'pizza' || id === 'pepperoni' ? fx() * TAU : 0;
    scene.add(p.mesh); p.mesh.scale.set(0.01, 0.01, 0.01);
    C.piece = p; C.reel = 0; C.phase = (G ? rng() : fx()) < 0.5 ? Math.PI / 2 : -Math.PI / 2;
  }

  /** Lets go of the hanging piece. */
  function drop() {
    if (!G || G.phase !== 'swing' || !C.piece || C.reel < 1 || paused) return false;
    const p = C.piece; C.piece = null;
    const w = TAU / swingPeriod(), L = tune.rope_length;
    let x = C.px, vx = Math.cos(C.phase) * w * C.amax * L * Math.cos(C.ang) * tune.drop_inherit;
    if (C.force != null) { x = (T.length ? T[T.length - 1].x : 0) + dAt(towerTop()) + C.force; vx = 0; C.force = null; }
    C.fall = { P: p, x, y: C.py, vy: 0, vx, rot: C.ang };
    G.phase = 'fall'; G.drops++;
    E.taphint.classList.remove('on');
    sfx.drop();
    return true;
  }

  /** Turns a piece into a free rigid body. */
  function toBody(P, x, y, z, rotZ = 0) {
    const c = P.col, hy = P.h / 2;
    const b = { P, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, P.yaw, rotZ, 'ZYX')), w: new THREE.Vector3(), qi: new THREE.Quaternion(),
      t: c.t, hx: c.hx || c.r, hy, hz: c.hz || c.r, r: c.r || 0, dyn: true, asleep: false, sleepT: 0, touch: false, hit: 0, age: 0, pts: [] };
    b.invM = 1 / P.m;
    const k2 = c.t === 'box' ? (c.hx * c.hx + hy * hy + c.hz * c.hz) / 3 : (c.r * c.r * 0.5 + hy * hy / 3);
    b.invI = 1 / (P.m * Math.max(k2, 0.04));
    b.R = Math.hypot(b.hx, hy, b.hz) + 0.02;
    if (c.t === 'box') { for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) b.pts.push(new THREE.Vector3(sx * c.hx, sy * hy, sz * c.hz)); }
    else { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (const sy of [-1, 1]) b.pts.push(new THREE.Vector3(Math.cos(a) * c.r, sy * hy, Math.sin(a) * c.r)); } }
    P.mesh.scale.set(P.wm, 1, P.wm);
    bodies.push(b); return b;
  }

  // ---- Landing ----
  function land(F, lx) {
    const P = F.P, top = T.length ? T[T.length - 1] : null, tx = top ? top.x : 0, yTop = towerTop();
    const err = Math.abs(lx - tx), win = G.peques ? tune.peques_perfect_window : tune.perfect_window;
    const perfect = err <= win;
    if (perfect) lx = tx; else if (G.peques) lx = lerp(lx, tx, tune.peques_magnet);
    const before = stability();
    P.x = P.tx = lx; P.y = yTop + P.h / 2; P.sq = 1; P.mesh.scale.set(P.wm, 1, P.wm);
    T.push(P); C.fall = null;
    const H = towerTop(), wx = lx + dAt(yTop);
    // sway kick from the off-centre weight
    const dx = lx - (T.length > 1 ? before.comX : 0), ratio = P.m / (P.m + before.mass * 0.3);
    W.Dv += tune.impact_gain * dx * ratio * Math.min(2, 0.5 + H / 8);
    W.Dzv += (fx() - 0.5) * 0.25 * Math.min(1.5, H / 8);
    W.shake = Math.max(W.shake, 0.12 + P.m * 0.05);
    for (let i = 0; i < 6; i++) puff(wx + (fx() - 0.5) * P.wb * 2, yTop + 0.05, (fx() - 0.5) * 0.8, '#fff3da', 0.5 + fx() * 0.3, 0.6, (fx() - 0.5) * 2.4, 0.4);
    burst('crumb',wx,yTop,P.wb,P.id==='pizza'?16:7);
    sfx.thud(P.m);
    G.pieces++;
    if (perfect) {
      G.combo++; G.perfects++; G.bestCombo = Math.max(G.bestCombo, G.combo);
      const k = tune.perfect_straighten * Math.min(G.combo, 3);
      for (const p of T) p.tx *= 1 - k;
      ring(wx, yTop + 0.04, Math.max(P.wb, 0.6)); flash('#fff6c2', 0.35);
      burst('perfect',wx,yTop+P.h,P.wt,8+Math.min(16,G.combo*3));
      sfx.perfect(G.combo); cheer(0.9);
      floatAt(wx, yTop + 0.6, G.combo > 1 ? `¡Perfecto! <b>×${G.combo}</b>` : '¡Perfecto!', 'gold');
      for (let i = 0; i < 6; i++) puff(wx + (fx() - 0.5) * 1.6, yTop + 0.2, 0.3, '#ffe37a', 0.35, 0.7, (fx() - 0.5) * 3, 1.6);
    } else {
      if (G.combo >= 2) floatAt(wx, yTop + 0.5, 'Combo perdido', 'dim');
      G.combo = 0;
      if (err > P.wb * 0.6 || err > 0.5) mood('worried', 1.2);
    }
    G.phase = 'settle'; G.wait = G.reto && H >= G.reto.goal ? 0.9 : 0.32;
    hudUpdate();
  }
  /** The dropped piece did not stay on the tower. */
  function miss(F, tipSide) {
    const P = F.P; C.fall = null;
    const b = toBody(P, F.x, F.y, 0, F.rot);
    b.v.set(F.vx + tipSide * 1.3, Math.max(F.vy * 0.25, -3), 0.4 * (fx() - 0.5));
    b.w.set((fx() - 0.5) * 1.5, (fx() - 0.5), -tipSide * 3.2);
    G.combo = 0; mood('worried', 2); sfx.slip();
    W.shake = Math.max(W.shake, 0.15);
    if (G.lives > 0) { G.lives--; G.phase = 'missed'; G.wait = 0.9; banner('\uE660 ¡Salvavidas! Te quedan ' + G.lives, 1500); sfx.save(); }
    else { G.phase = 'falling'; G.wait = 0; endRun(false, 'Se te cayó la pieza'); }
    hudUpdate();
  }
  /** Peques: Pumo straightens the tower instead of letting it fall. */
  function rescue() {
    burst('rescue',dAt(towerTop()),towerTop(),1.1,23);
    G.lives--; const k = 1 - tune.rescue_straighten;
    for (const p of T) p.tx *= k;
    W.Dv = 0; W.immune = 1.6; W.toppleT = 0;
    banner('\uE660 ¡Salvavidas! Pumo endereza la torre', 1800); sfx.save(); flash('#c9f3ff', 0.4); cheer(1);
    hudUpdate();
  }
  /** Everything from piece idx up falls over towards side. */
  function collapse(idx, side) {
    const base = T[idx], py = base.y - base.h / 2;
    const bx = idx ? T[idx - 1].x : 0, bw = idx ? T[idx - 1].wt : W.plateR;
    const edge = (side > 0 ? Math.min(base.x + base.wb, bx + bw) : Math.max(base.x - base.wb, bx - bw)) + dAt(py);
    burst('crash',edge,py,0.24,32);
    const om = -side * tune.topple_spin;
    for (let i = idx; i < T.length; i++) {
      const p = T[i], x = p.x + dAt(p.y), z = dAt(p.y, W.Dz);
      const b = toBody(p, x, p.y, z, -slopeAt(p.y));
      // v = omega × r around the support edge, plus a little scatter
      b.w.set((fx() - 0.5) * 0.5, (fx() - 0.5) * 0.4, om);
      b.v.set(-om * (p.y - py), om * (x - edge), (fx() - 0.5) * 0.5);
      b.v.x += W.Dv * 0.3;
    }
    T.length = idx;
    if (C.fall) { const F = C.fall; C.fall = null; const b = toBody(F.P, F.x, F.y, 0, F.rot); b.v.y = F.vy; }
    slow = tune.slowmo_time; W.shake = 0.6; sfx.crash(); mood('sad', 9);
    flash('#ffffff', 0.25);
    G.combo = 0; G.phase = 'falling';
    endRun(false, 'La torre se cayó');
  }
  /** Starts the end of a run; the card opens after over_delay real seconds. */
  function endRun(win, why) {
    G.ending = { win, why, t: win ? 1.1 : tune.over_delay };
    if (!win) { later(() => sfx.meh(), 700); }
    E.taphint.classList.remove('on');
  }

  // =====================================================================================
  // Simulation step (fixed)
  // =====================================================================================
  const _ra = new THREE.Vector3(), _rb = new THREE.Vector3(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3();
  const _c1 = new THREE.Vector3(), _c2 = new THREE.Vector3(), _c3 = new THREE.Vector3(), _c4 = new THREE.Vector3(), _pw = new THREE.Vector3(), _loc = new THREE.Vector3(), _dq = new THREE.Quaternion(), _best = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  /** Velocity impulse at world point pw; n pushes A away from B (B null or not moving = immovable). */
  function impulse(A, B, pw, n) {
    const bd = !!(B && B.dyn && !B.asleep);
    _ra.subVectors(pw, A.p); _va.copy(A.w).cross(_ra).add(A.v);
    if (bd) { _rb.subVectors(pw, B.p); _vb.copy(B.w).cross(_rb).add(B.v); _va.sub(_vb); }
    const vn = _va.dot(n);
    if (vn >= 0) return;
    _c1.crossVectors(_ra, n); let k = A.invM + _c1.lengthSq() * A.invI;
    if (bd) { _c2.crossVectors(_rb, n); k += B.invM + _c2.lengthSq() * B.invI; }
    const j = -(1 + (vn < -2 ? tune.bounce : 0)) * vn / k;
    A.v.addScaledVector(n, j * A.invM); A.w.addScaledVector(_c1, j * A.invI);
    if (bd) { B.v.addScaledVector(n, -j * B.invM); B.w.addScaledVector(_c2, -j * B.invI); }
    _t.copy(_va).addScaledVector(n, -vn); const tl = _t.length();
    if (tl > 1e-4) {
      _t.multiplyScalar(1 / tl); _c3.crossVectors(_ra, _t); let kt = A.invM + _c3.lengthSq() * A.invI;
      if (bd) { _c4.crossVectors(_rb, _t); kt += B.invM + _c4.lengthSq() * B.invI; }
      const jt = Math.min(tune.friction * j, tl / kt);
      A.v.addScaledVector(_t, -jt * A.invM); A.w.addScaledVector(_c3, -jt * A.invI);
      if (bd) { B.v.addScaledVector(_t, jt * B.invM); B.w.addScaledVector(_c4, jt * B.invI); }
    }
    if (-vn > A.hit) A.hit = -vn;
  }
  /** Is world point pw inside shape S? Returns the penetration depth and sets _n (world normal out of S). */
  function inside(pw, S) {
    _loc.subVectors(pw, S.p); if (S.dyn) _loc.applyQuaternion(S.qi);
    const ay = S.hy - Math.abs(_loc.y); if (ay <= 0) return 0;
    let pen;
    if (S.t === 'box') {
      const ax = S.hx - Math.abs(_loc.x), az = S.hz - Math.abs(_loc.z); if (ax <= 0 || az <= 0) return 0;
      if (ay <= ax && ay <= az) { _n.set(0, Math.sign(_loc.y) || 1, 0); pen = ay; }
      else if (ax <= az) { _n.set(Math.sign(_loc.x) || 1, 0, 0); pen = ax; }
      else { _n.set(0, 0, Math.sign(_loc.z) || 1); pen = az; }
    } else {
      const rr = Math.hypot(_loc.x, _loc.z), ar = S.r - rr; if (ar <= 0) return 0;
      if (ay <= ar) { _n.set(0, Math.sign(_loc.y) || 1, 0); pen = ay; }
      else { if (rr > 1e-5) _n.set(_loc.x / rr, 0, _loc.z / rr); else _n.set(1, 0, 0); pen = ar; }
    }
    if (S.dyn) _n.applyQuaternion(S.q);
    return pen;
  }
  const statics = [];
  function refreshStatics() {
    while (statics.length < T.length) statics.push({ p: new THREE.Vector3(), dyn: false });
    statics.length = T.length;
    for (let i = 0; i < T.length; i++) { const p = T[i], s = statics[i], c = p.col; s.p.set(p.x + dAt(p.y), p.y, 0); s.t = c.t; s.hx = c.hx || c.r; s.hz = c.hz || c.r; s.r = c.r || 0; s.hy = p.h / 2; s.R = Math.hypot(s.hx, s.hy, s.hz); }
  }
  function floorAt(x, z) { const r = Math.hypot(x, z); return r < W.plateR ? 0 : r < TABLE_R ? TABLE_Y : FLOOR_Y; }
  function bodiesStep(h) {
    let awake = 0; for (const b of bodies) if (!b.asleep) awake++;
    if (!awake) return;
    refreshStatics();
    const g = tune.gravity;
    for (const b of bodies) {
      if (b.asleep) continue;
      b.age += h; b.touch = false;
      b.v.y -= g * h; b.v.multiplyScalar(1 - 0.08 * h); b.w.multiplyScalar(1 - 0.5 * h);
      b.p.addScaledVector(b.v, h);
      const wl = b.w.length();
      if (wl > 1e-6) { _dq.setFromAxisAngle(_t.copy(b.w).multiplyScalar(1 / wl), wl * h); b.q.premultiply(_dq).normalize(); }
      b.qi.copy(b.q).invert();
    }
    for (const b of bodies) {
      if (b.asleep) continue;
      // floor (plate, table, terrace)
      let deep = 0;
      for (const lp of b.pts) {
        _pw.copy(lp).applyQuaternion(b.q).add(b.p);
        const pen = floorAt(_pw.x, _pw.z) - _pw.y;
        if (pen > 0 && pen < 0.6) { impulse(b, null, _pw, UP); b.touch = true; if (pen > deep) deep = pen; }
      }
      if (deep > 0) b.p.y += deep * 0.6;
      // other shapes: this body's points inside them
      for (let pass = 0; pass < 2; pass++) {
        const list = pass ? bodies : statics;
        for (const S of list) {
          if (S === b) continue;
          const dx = S.p.x - b.p.x, dy = S.p.y - b.p.y, dz = S.p.z - b.p.z, rr = S.R + b.R;
          if (dx * dx + dy * dy + dz * dz > rr * rr) continue;
          let dp = 0;
          for (const lp of b.pts) {
            _pw.copy(lp).applyQuaternion(b.q).add(b.p);
            const pen = inside(_pw, S);
            if (pen > 0) { impulse(b, S, _pw, _n); b.touch = true; if (pen > dp) { dp = pen; _best.copy(_n); } }
          }
          if (dp > 0) {
            const c = Math.min(dp, 0.25) * 0.5, both = S.dyn && !S.asleep;
            b.p.addScaledVector(_best, both ? c * 0.5 : c); if (both) S.p.addScaledVector(_best, -c * 0.5);
          }
        }
      }
    }
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i]; if (b.asleep) continue;
      if (b.hit > 2.5 && b.age > 0.1) { if (W.clackT <= 0) { sfx.clack(Math.min(1, b.hit / 12)); W.clackT = 0.05; } if (b.hit > 5) puff(b.p.x, b.p.y - b.hy, b.p.z, '#f1dcc0', 0.6, 0.6, 0, 0.5); }
      b.hit = 0;
      if (b.touch && b.v.lengthSq() < 0.12 && b.w.lengthSq() < 0.25) { b.sleepT += h; if (b.sleepT > 0.5) { b.asleep = true; b.v.set(0, 0, 0); b.w.set(0, 0, 0); } } else b.sleepT = 0;
      if (b.p.y < FLOOR_Y - 8 || b.p.lengthSq() > 14000) { scene.remove(b.P.mesh); bodies.splice(i, 1); }
    }
  }

  function windStep(h) {
    let level = 0;
    if (G && !G.peques && !G.ending) level = G.reto ? (G.reto.wind || 0) : (G.pieces >= tune.wind_from ? clamp(0.35 + (G.pieces - tune.wind_from) / 30) : 0);
    if (level <= 0) { W.windGoal = 0; }
    else {
      W.windT -= h;
      if (W.windT <= 0) {
        if (W.windOn) { W.windOn = 0; W.windGoal = 0; W.windT = tune.wind_gap * (1 + rng()); }
        else { W.windOn = 1; W.windGoal = (rng() < 0.5 ? -1 : 1) * level * (0.6 + rng() * 0.4); W.windT = tune.wind_len * (0.7 + rng() * 0.6); sfx.whoosh(); }
      }
    }
    W.wind += (W.windGoal - W.wind) * (1 - Math.exp(-1.6 * h));
    if (Math.abs(W.wind) < 0.002 && !W.windGoal) W.wind = 0;
  }

  function simStep(h) {
    W.t += h; W.clackT = (W.clackT || 0) - h;
    windStep(h);
    const H = towerTop(), L = tune.rope_length;
    // crane
    const wantPivot = H + tune.clearance + L + (C.piece ? C.piece.h / 2 : 0.2);
    C.pivotY += (wantPivot - C.pivotY) * (1 - Math.exp(-5 * h));
    C.amax = Math.asin(clamp(swingAmp() / L, 0, 0.95));
    if (C.piece) {
      if (C.reel < 1) C.reel = Math.min(1, C.reel + h / tune.reel_time);
      C.phase += TAU / swingPeriod() * h;
      C.len = lerp(0.7, L, 1 - Math.pow(1 - C.reel, 3));
    } else C.len += (0.6 - C.len) * (1 - Math.exp(-10 * h));
    C.ang = C.piece ? C.amax * Math.sin(C.phase) * (0.3 + 0.7 * C.reel) : C.ang * Math.exp(-4 * h);
    const pivX = W.wind * tune.wind_swing;
    C.px = pivX + Math.sin(C.ang) * C.len; C.py = C.pivotY - Math.cos(C.ang) * C.len;

    // falling piece
    if (C.fall) {
      const F = C.fall, P = F.P;
      F.vy -= tune.gravity * h; F.y += F.vy * h; F.x += F.vx * h; F.rot *= Math.exp(-14 * h);
      const yTop = towerTop();
      if (F.y - P.h / 2 <= yTop) {
        const top = T.length ? T[T.length - 1] : null, tx = top ? top.x : 0, tw = top ? top.wt : W.plateR;
        const lx = F.x - dAt(yTop), off = lx - tx;
        if (Math.abs(off) <= tw + tune.edge_forgive) { F.y = yTop + P.h / 2; land(F, lx); }
        else miss(F, Math.abs(off) < tw + P.wb ? Math.sign(off) : 0);
      }
    }

    // straighten easing
    for (const p of T) { if (p.x !== p.tx) { p.x += (p.tx - p.x) * (1 - Math.exp(-9 * h)); if (Math.abs(p.tx - p.x) < 1e-4) p.x = p.tx; } if (p.sq > 0) p.sq = Math.max(0, p.sq - h * 5); }

    // sway: a damped spring on the top displacement
    const st = stability();
    const f = tune.lean_freq / Math.sqrt(1 + H / 8), om = TAU * f, z = tune.lean_damping;
    const hk = Math.min(1.5, H / 10);
    const goal = tune.lean_gain * st.comX * Math.min(1.5, H / 8) + W.wind * tune.wind_push * hk;
    W.Dv += (-om * om * (W.D - goal) - 2 * z * om * W.Dv) * h; W.D += W.Dv * h;
    W.Dzv += (-om * om * W.Dz - 2 * z * om * W.Dzv) * h; W.Dz += W.Dzv * h;
    if (Math.abs(W.D - goal) < 1e-5 && Math.abs(W.Dv) < 1e-5) { W.D = goal; W.Dv = 0; }
    if (Math.abs(W.Dz) < 1e-5 && Math.abs(W.Dzv) < 1e-5) { W.Dz = 0; W.Dzv = 0; }

    // topple test
    W.margin = st.m; W.immune = Math.max(0, W.immune - h);
    if (G && !G.ending && T.length && W.immune <= 0) {
      if (st.m < 0) {
        W.toppleT += h;
        if (W.toppleT >= tune.topple_time) { W.toppleT = 0; if (G.lives > 0) rescue(); else collapse(st.idx, st.side); }
      } else W.toppleT = 0;
      if (st.m < tune.warn_margin && st.m >= 0) { W.creakT -= h; if (W.creakT <= 0) { W.creakT = 0.5; sfx.creak(); mood('worried', 0.8); } }
    }

    bodiesStep(h);

    // phases that wait
    if (G && !G.ending) {
      if (G.phase === 'settle' || G.phase === 'missed') {
        G.wait -= h;
        if (G.wait <= 0) {
          if (G.phase === 'settle') { // the piece stayed: now the height counts
            G.height = Math.max(G.height, towerTop());
            if (!G.reto && !G.recordShown && G.startBest > 0.5 && G.height > G.startBest) { G.recordShown = true; celebrateTower(); banner('\uE68C ¡Nuevo récord!', 1800); confetti(50); sfx.cheer(); }
          }
          if (G.reto && G.phase === 'settle' && towerTop() >= G.reto.goal) { G.phase = 'won'; celebrateTower(); endRun(true, ''); cheer(3); confetti(90); sfx.cheer(); }
          else spawnNext();
        }
      }
    }
  }

  // =====================================================================================
  // Camera
  // =====================================================================================
  const cam = { y: 3, yGoal: 3, dist: 14, W: 1, H: 1, snap: true, view: 'title', panelBot: 0, side: 0 };
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
  function measure() {
    const r = root.getBoundingClientRect(); cam.W = Math.max(1, r.width); cam.H = Math.max(1, r.height);
    cam.panelBot = 0;
    cam.side = 0;
    const portrait = cam.W < cam.H * 1.05;
    if (screen === 'title') { if (portrait) { const p = $('.tpanel').getBoundingClientRect(); cam.panelBot = clamp(r.bottom - p.top, 0, cam.H * 0.6); } else cam.side = -0.22; }
    else if (E.modal.classList.contains('end')) { if (portrait) cam.panelBot = clamp(r.bottom - E.card.getBoundingClientRect().top + 8, 0, cam.H * 0.6); else cam.side = 0.24; }
  }
  function cameraUpdate(dt, time) {
    const asp = cam.W / cam.H, portrait = asp < 1;
    camera.fov = portrait ? 50 : 40; camera.aspect = asp;
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const H = towerTop();
    let cy, halfH, halfW = portrait ? 2.75 : 3.4, orbit = 0; const sideShift = cam.side;
    if (cam.view === 'over') { const top = Math.max(H, 2); cy = top / 2 + 1.2; halfH = top / 2 + 3.4; }
    else if (cam.view === 'title') { cy = H / 2 + 2.6; halfH = H / 2 + 4.9; orbit = Math.sin(time * 0.25) * 0.35; }
    else { cy = C.pivotY - tune.rope_length - tune.clearance + 1.75; halfH = 5.7; }
    const safeH = Math.max(120, cam.H - cam.panelBot);
    const dist = Math.max(halfH / (tv * safeH / cam.H), halfW / (tv * asp * (1 - Math.abs(sideShift) * 1.5)));
    const k = cam.snap ? 1 : 1 - Math.exp(-tune.camera_speed * dt);
    cam.y = lerp(cam.y, cy, k); cam.dist = lerp(cam.dist, dist, k); cam.snap = false;
    const d = tmpV.set(Math.sin(orbit) * 0.98, 0.2, Math.cos(orbit) * 0.98).normalize();
    camera.position.set(0, cam.y, 0).addScaledVector(d, cam.dist);
    camera.lookAt(0, cam.y - 0.3, 0);
    if (!motion.matches && W.shake > 0) { const s = W.shake * 0.22 * tune.shake; camera.position.x += (fx() - 0.5) * s; camera.position.y += (fx() - 0.5) * s; }
    camera.setViewOffset(cam.W, cam.H, sideShift * cam.W * 0.5, cam.panelBot / 2, cam.W, cam.H);
    camera.updateProjectionMatrix();
    const ly = cam.view === 'over' ? cam.y : cam.y;
    key.position.set(5, ly + 10, 7); key.target.position.set(0, ly - 1, 0);
    const reach = cam.view === 'over' ? Math.max(9, halfH + 2) : 9;
    if (key.shadow.camera.top !== reach) { key.shadow.camera.top = reach; key.shadow.camera.bottom = -reach; key.shadow.camera.updateProjectionMatrix(); }
    skyAt(cam.y);
    placeSignature(dt,tv);
  }
  /** Screen position (px inside root) of a world point. */
  function toScreen(x, y, z = 0) { const v = tmpV2.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * cam.W, y: (1 - v.y) / 2 * cam.H }; }

  // =====================================================================================
  // HUD, banners, effects in the DOM
  // =====================================================================================
  let bannerT = 0;
  function banner(html, ms = 1600) {
    E.banner.innerHTML = html; E.banner.classList.remove('on'); void E.banner.offsetWidth; E.banner.classList.add('on');
    if (bannerT) { clearTimeout(bannerT); timers.delete(bannerT); }
    bannerT = later(() => { E.banner.classList.remove('on'); bannerT = 0; }, ms);
  }
  function floatAt(x, y, html, cls = '') {
    const s = toScreen(x, y); const el = document.createElement('div'); el.className = 'float ' + cls; el.innerHTML = html;
    el.style.left = clamp(s.x, 70, cam.W - 70) + 'px'; el.style.top = clamp(s.y, 90, cam.H - 60) + 'px'; E.fxl.appendChild(el); later(() => el.remove(), 1200);
  }
  function flash(color, op) { if (motion.matches) return; E.flash.style.background = color; E.flash.style.opacity = op; E.flash.classList.remove('go'); void E.flash.offsetWidth; E.flash.classList.add('go'); }
  function confetti(n = 60) { if (motion.matches) return;
    const cols = ['#e3173e', '#8a4dff', '#ffcf2e', '#3ccf6e', '#fff8ec', '#ff7a2a'];
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'); el.className = 'conf';
      el.style.left = fx() * 100 + '%'; el.style.background = cols[i % cols.length];
      el.style.animationDelay = fx() * 0.5 + 's'; el.style.animationDuration = 1.6 + fx() * 1.4 + 's'; el.style.setProperty('--dx', (fx() - 0.5) * 160 + 'px');
      E.fxl.appendChild(el); later(() => el.remove(), 3600);
    }
  }
  let hudKey = '';
  function hudUpdate() {
    if (!G || (G.ending && hudKey)) return;
    const h = towerTop();
    const k = [h.toFixed(1), G.pieces, G.lives, G.combo].join('|'); if (k === hudKey) return; hudKey = k;
    E.height.textContent = fmt(h); E.floors.textContent = G.pieces + (G.pieces === 1 ? ' piso' : ' pisos');
    E.lives.innerHTML = G.maxLives ? Array.from({ length: G.maxLives }, (_, i) => `<span class="${i < G.lives ? '' : 'off'}">\uE660</span>`).join('') : '';
    E.lives.setAttribute('aria-label', G.maxLives ? `Salvavidas: ${G.lives}` : '');
    if (G.combo >= 2) { E.combo.innerHTML = `&#xE68C; Combo <b>×${G.combo}</b>`; E.combo.classList.remove('pop'); void E.combo.offsetWidth; E.combo.classList.add('on', 'pop'); } else E.combo.classList.remove('on');
    if (G.reto) { E.goal.querySelector('i').style.width = clamp(h / G.reto.goal) * 100 + '%'; E.goal.querySelector('.gtxt').textContent = `${fmt(Math.min(h, G.reto.goal)).replace(' m', '')} / ${fmt(G.reto.goal)}`; }
  }

  // =====================================================================================
  // Screens and game flow
  // =====================================================================================
  function renderTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode()));
    const b = SAVE.best[mode()] || 0, done = SAVE.retos.filter(s => s > 0).length;
    E.best.innerHTML = (b > 0 ? `\uE68C Récord: <b>${fmt(b)}</b>` : 'Sin récord todavía') + (done ? ` · Retos ${done}/${RETOS.length}` : '');
  }
  /** Title scene: a small demo tower, Pumo swinging a piece. */
  function goTitle() {
    G = null; paused = false; closeModal(); clearWorld(); setPlate(PLATE_R0);
    [['pizza', 0], ['queso', 0.06], ['pepperoni', -0.05], ['pina', 0.04], ['champinon', -0.02], ['pizza', 0.05], ['queso', -0.04]].forEach(([id, x]) => addStatic(id, x));
    spawnNext(); C.pivotY = towerTop() + tune.clearance + tune.rope_length;
    cam.view = 'title'; cam.snap = true; recLine.visible = false; mood('happy', 0);
    show('title'); renderTitle(); measure();
    E.danger.style.opacity = 0;
  }
  function renderRetos() {
    E.rsub.textContent = `Llega a la altura que pide cada reto. Modo: ${mode() === 'peques' ? 'Peques \uE691' : 'Normal \uE674'}`;
    E.rgrid.innerHTML = RETOS.map((r, i) => {
      const st = SAVE.retos[i] || 0, locked = i > 0 && !SAVE.retos[i - 1] && !st && !params.get('unlock');
      return `<button class="reto${st ? ' done' : ''}${locked ? ' lock' : ''}" data-reto="${i}" ${locked ? 'disabled' : ''} aria-label="Reto ${i + 1}: ${r.name}${locked ? ' (bloqueado)' : ''}">
        <b>${locked ? '\uE663' : i + 1}</b><small>${r.name}</small><em>${fmt(r.goal)}${r.wind ? ' \uE688' : ''}</em><span class="st">${'\uE68C'.repeat(st)}<i>${'\uE68C'.repeat(3 - st)}</i></span></button>`;
    }).join('');
  }
  /** Starts a run: kind 'inf' (Infinito) or 'reto' with its index. */
  function newGame(kind, idx = 0) {
    ac(); closeModal(); clearWorld(); paused = false;
    rng = makeRng(SEED + (kind === 'reto' ? 1000 + idx * 31 : 0) + (runs++) * 7);
    const peques = mode() === 'peques', reto = kind === 'reto' ? RETOS[idx] : null;
    const lives = peques ? tune.peques_lives : tune.normal_lives;
    G = { kind, idx, reto, peques, phase: 'settle', wait: 0.25, count: 0, pieces: 0, drops: 0, combo: 0, bestCombo: 0, perfects: 0, lives, maxLives: lives, height: 0, startBest: SAVE.best[mode()] || 0, recordShown: false, ending: null, last: '', last2: '' };
    setPlate(tune.plate_radius * (reto && reto.plate ? reto.plate : 1));
    C.pivotY = tune.clearance + tune.rope_length + 0.2;
    cam.view = 'game'; cam.snap = true;
    recLine.visible = !reto && G.startBest > 1; recLine.position.y = G.startBest;
    E.goal.classList.toggle('on', !!reto); if (reto) E.goal.querySelector('.gname').textContent = `Reto ${idx + 1}`;
    E.taphint.classList.add('on'); E.combo.classList.remove('on');
    hudKey = ''; hudUpdate(); mood('happy', 0);
    show('game');
    banner(reto ? `\uE615 ${reto.name}<small>Llega a ${fmt(reto.goal)}</small>` : (peques ? '\uE691 ¡A apilar!' : '\uE674 ¡A apilar!'), 1700);
  }
  function openModal(html, cls = '') { E.card.className = 'card ' + cls; E.card.innerHTML = html; E.modal.classList.add('on'); E.modal.classList.toggle('end', cls !== 'pause'); measure(); }
  function closeModal() { E.modal.classList.remove('on', 'end'); measure(); }
  function pause() {
    if (!G || paused || screen !== 'game' || G.ending || E.modal.classList.contains('on')) return;
    paused = true;
    openModal(`<h2>Pausa</h2><p class="sub">${G.reto ? `Reto ${G.idx + 1}: ${G.reto.name}` : 'Infinito'} · ${fmt(towerTop())}</p>
      <div class="col"><button class="btn go big" data-a="resume">\uE675 Seguir</button><button class="btn ghost" data-a="again">\uE678 Empezar de nuevo</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'pause');
  }
  function resume() { paused = false; closeModal(); }
  /** Opens the result card. */
  function finish() {
    const e = G.ending, h = e.win ? Math.max(G.height, towerTop()) : G.height;
    submitScore(h);
    cam.view = 'over';
    G.phase = 'over';
    if (G.reto) {
      if (e.win) {
        const ratio = G.perfects / Math.max(1, G.pieces), stars = 1 + (ratio >= 1 / 3 ? 1 : 0) + (ratio >= 2 / 3 ? 1 : 0);
        SAVE.retos[G.idx] = Math.max(SAVE.retos[G.idx] || 0, stars); for (let i = 0; i < G.idx; i++) if (!SAVE.retos[i]) SAVE.retos[i] = SAVE.retos[i] || 0;
        persist();
        const last = G.idx >= RETOS.length - 1;
        openModal(`<h2>¡Reto superado!</h2><p class="sub">Reto ${G.idx + 1}: ${G.reto.name}</p>
          <div class="stars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${i * 0.18}s">\uE68C</span>`).join('')}</div>
          <p class="stat">Altura <b>${fmt(h)}</b> · Perfectos <b>${G.perfects}</b> de ${G.pieces}</p>
          <div class="col">${last ? '' : '<button class="btn go big" data-a="next">Siguiente reto \uE675</button>'}<button class="btn ghost" data-a="again">\uE678 Otra vez</button><button class="btn ghost" data-a="retos">\uE615 Retos</button></div>`, 'win');
        for (let i = 0; i < stars; i++) later(() => sfx.star(i), 250 + i * 180);
      } else {
        openModal(`<h2>¡Casi!</h2><p class="sub">${e.why}</p>
          <p class="big">${fmt(h)} <small>de ${fmt(G.reto.goal)}</small></p>
          <div class="col"><button class="btn go big" data-a="again">\uE678 Otra vez</button><button class="btn ghost" data-a="retos">\uE615 Retos</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'lose');
      }
      return;
    }
    const m = mode(), old = SAVE.best[m] || 0, rec = h > old + 0.001 && h > 0;
    if (rec) { SAVE.best[m] = Math.round(h * 100) / 100; persist(); confetti(90); sfx.cheer(); cheer(3); }
    openModal(`<h2>${rec ? '\uE68C ¡Nuevo récord!' : '¡Se cayó!'}</h2><p class="sub">${e.why}</p>
      <p class="big">${fmt(h)}</p>
      <p class="stat"><b>${G.pieces}</b> ${G.pieces === 1 ? 'piso' : 'pisos'} · Mejor combo <b>×${G.bestCombo}</b></p>
      <p class="stat rec">\uE68C Récord ${m === 'peques' ? 'Peques' : 'Normal'}: <b>${fmt(Math.max(old, h))}</b></p>
      <div class="col"><button class="btn go big" data-a="again">\uE678 Otra vez</button><button class="btn ghost" data-a="menu">Menú</button></div>`, rec ? 'win' : 'lose');
  }

  /** Button actions. */
  function act(k, el) {
    ac();
    if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); return; }
    sfx.click();
    if (k === 'play') newGame('inf');
    else if (k === 'help') show('help');
    else if (k === 'retos') { if (G) goTitle(); renderRetos(); show('retos'); }
    else if (k === 'home') { show('title'); renderTitle(); measure(); }
    else if (k === 'pause') pause();
    else if (k === 'resume') resume();
    else if (k === 'again') { if (G) newGame(G.kind, G.idx); }
    else if (k === 'next') { if (G) newGame('reto', Math.min(RETOS.length - 1, G.idx + 1)); }
    else if (k === 'menu') goTitle();
  }
  on(root, 'click', e => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.dataset.nav) { sfx.click(); persist(); nav.go(t.dataset.nav); return; }
    if (t.dataset.mode) { ac(); SAVE.mode = t.dataset.mode; persist(); sfx.click(); renderTitle(); if (screen === 'retos') renderRetos(); return; }
    if (t.dataset.reto != null) { newGame('reto', +t.dataset.reto); return; }
    if (t.dataset.a) act(t.dataset.a, t);
  });
  on($('.releasePiece'), 'click', () => { if (screen === 'game') { ac(); drop(); } });
  on(E.stage, 'pointerdown', e => { if (screen !== 'game') return; e.preventDefault(); ac(); drop(); });
  on(window, 'keydown', e => {
    if (e.repeat) return;
    const k = e.key;
    if (k === ' ' || k === 'Enter') {
      if (e.target && e.target.closest && e.target.closest('button')) return;
      e.preventDefault(); ac();
      if (E.modal.classList.contains('on')) { const b = E.card.querySelector('.btn.go'); if (b) b.click(); }
      else if (screen === 'game') drop();
      else if (screen === 'title' || screen === 'help') act('play');
    } else if (k === 'Escape' || k === 'p' || k === 'P') { if (paused) resume(); else if (screen === 'game') pause(); else if (screen !== 'title') act('home'); }
    else if (k === 'm' || k === 'M') act('mute');
  });

  // =====================================================================================
  // Per-frame visuals
  // =====================================================================================
  const lookW = new THREE.Vector3();
  function pumoUpdate(dt, time) {
    const s = pumoState;
    s.moodT -= dt; if (s.moodT <= 0 && s.mood !== 'happy') s.mood = 'happy';
    s.cheer = Math.max(0, s.cheer - dt);
    let y = 0.5 + Math.sin(time * 2.2) * 0.03;
    if (s.hop > 0) { s.hopPh += dt * 9; y += Math.abs(Math.sin(s.hopPh)) * 0.3; s.hop -= dt * 1.8; if (s.hop <= 0) s.hopPh = 0; }
    pumo.position.y = y;
    const sq = 1 + Math.sin(time * 2.2 + 1) * 0.025 + (s.hop > 0 ? Math.cos(s.hopPh * 2) * 0.05 : 0);
    pBody.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    pumo.rotation.x = 0.2; pumo.rotation.y = lerp(pumo.rotation.y, clamp(C.ang * 0.5, -0.4, 0.4), 0.1);
    if (C.fall) lookW.set(C.fall.x, C.fall.y, 0); else if (C.piece) lookW.set(C.px, C.py, 0.6); else lookW.set(0, towerTop(), 2);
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
      else if (m === 'worried') rz = -a.sx * 0.6;
      else if (m === 'sad') rz = a.sx * -0.5;
      else rz = a.sx * (0.5 + Math.sin(time * 2 + a.sx) * 0.08);
      a.piv.rotation.z = lerp(a.piv.rotation.z, rz, 1 - Math.exp(-10 * dt));
    }
  }
  const QY = new THREE.Quaternion();
  function visuals(dt, time) {
    effects.tick(dt,W.wind);
    // tower
    for (const p of T) {
      const s = p.sq, sy = 1 - 0.22 * s * (1 - s) * 4 * 0.6 - 0.1 * s;
      p.mesh.position.set(p.x + dAt(p.y), p.y - p.h * (1 - sy) / 2, dAt(p.y, W.Dz));
      p.mesh.rotation.set(slopeAt(p.y, W.Dz), p.yaw, -slopeAt(p.y), 'ZXY');
      p.mesh.scale.set(p.wm * (1 + (1 - sy) * 0.5), sy, p.wm * (1 + (1 - sy) * 0.5));
    }
    for (const b of bodies) { b.P.mesh.position.copy(b.p); b.P.mesh.quaternion.copy(b.q); }
    // crane rig
    const pivX = W.wind * tune.wind_swing;
    rig.position.set(pivX * 0.3, C.pivotY, 0); rig.position.y += Math.sin(time * 1.3) * 0.04;
    pulley.position.x = pivX * 0.7;
    const py = rig.position.y, ropeLen = Math.max(0.2, C.len - (C.piece ? C.piece.h / 2 : 0));
    rope.position.set(pivX + Math.sin(C.ang) * ropeLen / 2, py - Math.cos(C.ang) * ropeLen / 2, 0.1);
    rope.scale.set(1, ropeLen, 1); rope.rotation.z = C.ang;
    hook.position.set(pivX + Math.sin(C.ang) * ropeLen, py - Math.cos(C.ang) * ropeLen, 0.1);
    if (C.piece) {
      const p = C.piece, k = Math.min(1, C.reel * 2.5), pop = k < 1 ? k : 1;
      p.mesh.position.set(pivX + Math.sin(C.ang) * C.len, py - Math.cos(C.ang) * C.len, 0);
      p.mesh.rotation.set(0, p.yaw, C.ang, 'ZXY'); p.mesh.scale.set(p.wm * pop, pop, p.wm * pop);
    }
    if (C.fall) { const F = C.fall; F.P.mesh.position.set(F.x, F.y, 0); F.P.mesh.rotation.set(0, F.P.yaw, F.rot, 'ZXY'); F.P.mesh.scale.set(F.P.wm, 1.06, F.P.wm); }
    targetRing.visible=false;
    // aim shadow
    const act = C.fall ? C.fall.P : C.piece, ax = C.fall ? C.fall.x : C.px;
    if (act && G && !G.ending && (C.fall || C.reel >= 1)) {
      const yTop = towerTop(), top = T.length ? T[T.length - 1] : null, cx = (top ? top.x : 0) + dAt(yTop), tw = top ? top.wt : W.plateR;
      const aligned = Math.abs(ax-cx) <= (G.peques?tune.peques_perfect_window:tune.perfect_window);
      targetRing.visible = !C.fall;
      targetRing.position.set(cx,yTop+0.036,dAt(yTop,W.Dz));
      targetRing.material.color.setHex(aligned?0x18e694:0xfff8ec);
      targetRing.material.opacity=aligned?1:0.68;
      const radius=Math.min(tw*0.85,act.wb)*(aligned&&!motion.matches?1+0.05*Math.sin(time*10):1);
      targetRing.scale.setScalar(radius);
      aim.material.color.setHex(aligned?0x069f70:0x1f1d3a);
      aim.material.opacity=aligned?0.35:0.16;
      aim.visible = Math.abs(ax - cx) < tw + act.wb * 0.6;
      aim.position.set(ax, yTop + 0.012, 0); aim.scale.set(act.wb, Math.min(act.wb, 0.7), 1);
    } else aim.visible = false;
    // flag
    flag.rotation.y = -0.25 + Math.sin(time * 3) * 0.12 - W.wind * 0.9;
    // puffs, rings, streaks, clouds
    for (const q of puffs) if (q.life > 0) {
      q.life -= dt; const k = 1 - q.life / q.max;
      q.s.position.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - 2.5 * dt);
      q.s.scale.setScalar(q.grow * (0.4 + k * 0.9)); q.s.material.opacity = 0.75 * (1 - k);
      if (q.life <= 0) q.s.visible = false;
    }
    for (const q of rings) if (q.t > 0) { q.t -= dt; const k = 1 - q.t / 0.5; q.m.scale.setScalar(q.r * (1 + k * 1.6)); q.m.material.opacity = 0.9 * (1 - k); if (q.t <= 0) q.m.visible = false; }
    const wv = W.wind;
    for (const q of streaks) {
      if (q.life > 0) { q.life -= dt; q.m.position.x += wv * 16 * dt; q.m.visible = q.life > 0; }
      else if (Math.abs(wv) > 0.12 && fx() < dt * 14 * Math.abs(wv)) { q.life = 0.6; q.m.visible = true; q.m.position.set(-Math.sign(wv) * (3 + fx() * 3), towerTop() - 2 + fx() * 7, 0.6 + fx() * 2.5); }
    }
    if (!motion.matches) for (const c of clouds) { c.g.position.x += c.v * dt * (1 + wv * 3); if (c.g.position.x > 22) c.g.position.x = -22; if (c.g.position.x < -22) c.g.position.x = 22; }
    // HUD bits
    if (G) {
      const show = Math.abs(wv) > 0.1;
      if (E.wind.classList.contains('on') !== show) E.wind.classList.toggle('on', show);
      if (show) E.wind.classList.toggle('left', wv < 0);
      const d = !G.ending && T.length ? clamp(1 - W.margin / tune.warn_margin) : 0;
      E.danger.style.opacity = (d * (0.55 + Math.sin(time * 14) * 0.2)).toFixed(2);
    }
    W.shake = Math.max(0, W.shake - dt * 1.6);
  }

  // =====================================================================================
  // Loop
  // =====================================================================================
  let raf = 0, last = 0, time = 0, frame = 0, acc = 0, manual = false, fast = false;
  /** One displayed frame: dt real seconds. */
  function tick(dt) {
    time += dt; frame++;
    if (frame % 30 === 1) measure();
    const run = !paused && (screen === 'game' ? !!G : true);
    if (run) {
      if (slow > 0) { slow -= dt; timeScale = tune.slowmo; } else timeScale = lerp(timeScale, 1, 1 - Math.exp(-4 * dt));
      acc += dt * timeScale;
      let n = 0; while (acc >= STEP && n < 12) { simStep(STEP); acc -= STEP; n++; }
      if (n === 12) acc = 0;
      if (G && G.ending) { G.ending.t -= dt; if (G.ending.t <= 0 && G.phase !== 'over') finish(); }
      if (G) hudUpdate();
    }
    if (fast) return;
    pumoUpdate(dt, time); visuals(run ? dt : 0, time);
    cameraUpdate(dt, time);
    renderer.render(scene, camera);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    tick(dt);
  }
  function start() { if (!raf && !dead && !manual) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function resize() {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(r.width, r.height, false); measure();
  }
  const ro = new ResizeObserver(() => { resize(); cam.snap = cam.snap || frame < 2; });
  ro.observe(root);
  on(document, 'visibilitychange', () => { if (manual) return; if (document.hidden) { persist(); pause(); stop(); } else start(); });
  on(window, 'blur', () => { if (!manual) pause(); });

  if (params.get('debug')) {
    // Test hook: step the simulation without requestAnimationFrame (hidden tabs do not get frames).
    window.__tp = {
      get G() { return G; }, T, bodies, W, C, cam, CONFIG, camera, scene, renderer,
      /** manual(true) stops the frame loop; then step(seconds) drives everything. */
      manual(m) { manual = !!m; if (manual) stop(); else start(); },
      /** fast(true): steps skip drawing (bulk tests). */
      fast(f) { fast = !!f; },
      step(sec = 1 / 60) { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) tick(1 / 60); },
      start: (kind = 'inf', idx = 0) => newGame(kind, idx), title: goTitle, act, drop, pause, resume,
      /** Drops the hanging piece so it lands off centre by off metres from the piece below (0 = perfect). */
      dropAt(off = 0) { let g = 0; while (G && G.phase !== 'swing' && !G.ending && g++ < 600) tick(1 / 60); g = 0; while (G && G.phase === 'swing' && C.reel < 1 && g++ < 200) tick(1 / 60); C.force = off; const ok = drop(); g = 0; while (ok && G && G.phase === 'fall' && g++ < 300) tick(1 / 60); return ok; },
      setMode(m) { SAVE.mode = m; renderTitle(); },
      state() { const s = stability(); return { screen, phase: G && G.phase, n: T.length, height: +towerTop().toFixed(3), margin: +s.m.toFixed(3), D: +W.D.toFixed(4), Dv: +W.Dv.toFixed(4), wind: +W.wind.toFixed(2), lives: G && G.lives, combo: G && G.combo, bodies: bodies.length, awake: bodies.filter(b => !b.asleep).length, ending: G && G.ending && { ...G.ending }, modal: E.modal.classList.contains('on'), paused, raf: !!raf }; },
      shot(q = 0.85) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
    };
  }

  setMuted(SAVE.muted);
  goTitle();
  resize();
  start();

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    for (const id in tpl) scene.add(tpl[id]);
    effects.dispose();
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear(); T.length = 0; bodies.length = 0;
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__tp) delete window.__tp;
    G = null;
    root.innerHTML = '';
  };
}
