// Ported from prototypes/pumocman by tools/port/port_pumocman.py; edit here, not there.
// @ts-nocheck -- the engine came from a plain-JS prototype; it is not typed yet.
import { CONFIG } from './config';

/**
 * Mounts PumocMan into root: its title screen, the game, and the ranking-with-photo overlay.
 * nav.go(path) leaves for another route (the catalog is /juegos). opts.start 'intro' shows only the
 * PUMO GAMES home animation (the / route), whose button leads to /juegos; 'ranking' shows only the
 * ranking (the /ranking route). Returns a cleanup that stops
 * the loop, the timer, sound, the camera and every listener.
 */
export function mount(root, nav, opts = {}) {
  root.innerHTML = `<canvas id="game"></canvas>
<div id="rk" aria-label="Ranking PumocMan"></div>
<input id="rk-file" type="file" accept="image/*" capture="user" hidden>`;
  const offs = [];
  let dead = false, rafId = 0, timerId = 0, leaving = false;
  /** Leaves for another route once, however many frames ask. */
  const leaveTo = path => { if (leaving) return; leaving = true; nav.go(path); };
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); offs.push(() => el.removeEventListener(type, fn, opts)); };

  // PumocMan: Pumo the chef eats every pizza slice in the pizzeria maze while grumpy veggies
  // chase him; a giant pizza turns the chase around. All art drawn here, all sound synthesized.

  // ---- Built to be checked ----------------------------------------------------------------
  const params = new URLSearchParams(location.search);
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value }); // live: tune.speed is CONFIG.speed.value
  const STEP = 1 / 60;            // simulation step in seconds; motion is per second, never per frame
  let W = 1280, H = 720;          // logical size: 1280x720 landscape, 820x1320 portrait (phones)
  const COLS = 25, ROWS = 21, TS = 32;
  let OX = 0, OY = 0;             // maze drawing origin (the maze is placed with MAZE's transform)
  let MAZE = { x: 287, y: 118, s: 0.884 }; // where the maze sits on screen and how big, set by layout()
  let PORTRAIT = false;           // tall screens get the portrait layout (iPad upright)
  let ROTATE = false;             // a phone held upright: ask the player to turn it sideways
  let touchUI = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); // show touch controls
  let UI = {};
  let BW = 1280, BH = 720;        // the game's frame inside the canvas (the home uses the whole canvas)
  let VIEW_OX = 0, VIEW_OY = 0;    // where that frame starts
  // PUMO GAMES palette
  const NAVY = '#1f1d3a', RED = '#e3173e', RED_D = '#b80d30', INK2 = '#6b5a78', GREEN = '#14a35a';                    // on-screen buttons, in logical pixels, set by layout()
  const PIXEL = false;
  const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Verdana", PumoIcons, sans-serif';
  const TITLE = 'PumocMan';
  const CONTROLS = ['Flechas o WASD: mover', 'P: pausa', 'M: sonido']; // shown on the title screen (keyboard)
  const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 }; // a check may inject one
  const CHEAP = params.get('render') === 'cheap';
  let seed;
  function rng() { // mulberry32; every gameplay random call reads this, never Math.random
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** A separate seeded generator, so a maze is the same every time its level comes round. */
  function makeRng(s) {
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const events = [];

  // ---- Screen ---------------------------------------------------------------------------
  const canvas = root.querySelector('#game');
  const ctx = canvas.getContext('2d');
  let viewScale = 1;
  /** Picks the layout for the screen's shape: phone portrait, or landscape for iPad and computers. */
  function layout() {
    PORTRAIT = innerHeight > innerWidth * 1.05;
    const touchCapable = navigator.maxTouchPoints > 0 || touchUI;
    ROTATE = PORTRAIT && innerWidth < 600 && touchCapable && params.get('rotate') !== '0'; // phones only; tablets play upright
    if (PORTRAIT) {
      BW = 820; BH = 1120;
      MAZE = { x: 10, y: 140, s: 1 };
      UI = { kids: { x: 60, y: 770, w: 330, h: 110 }, normal: { x: 430, y: 770, w: 330, h: 110 },
        top: 64, pause: { x: 12, y: 76, w: 56, h: 52 }, hearts: { x: 78, y: 78, h: 48 }, mute: { x: 0, y: 79, w: 44, h: 44 },
        level: { x: 345, y: 78, w: 130, h: 48 }, score: { x: 484, y: 78, w: 208, h: 48 }, count: { x: 700, y: 78, w: 110, h: 48 },
        dpad: { x: 170, y: 1000, r: 110 }, turbo: { x: 660, y: 1000, r: 92 }, nav: [],
        again: { x: 60, y: 700, w: 330, h: 110 }, menu: { x: 430, y: 700, w: 330, h: 110 }, back: { x: 16, y: 18, w: 140, h: 50 },
        play: { x: 200, y: 1003, w: 420, h: 112 }, record: { x: 600, y: 18, w: 204, h: 50 } };
      UI.kids = { x: 30, y: 866, w: 370, h: 99 }; UI.normal = { x: 420, y: 866, w: 370, h: 99 };
    } else {
      BW = 1280; BH = 720;
      const ms = (712 - 70) / (ROWS * TS);
      MAZE = { x: 640 - COLS * TS * ms / 2, y: 70, s: ms };
      UI = { kids: { x: 360, y: 520, w: 270, h: 86 }, normal: { x: 650, y: 520, w: 270, h: 86 },
        top: 64, pause: { x: 14, y: 9, w: 50, h: 46 }, hearts: { x: 74, y: 9, h: 46 }, mute: { x: 0, y: 10, w: 44, h: 44 }, coins: { x: 0, y: 10, w: 118, h: 44 },
        level: { x: 560, y: 9, w: 160, h: 46 }, score: { x: 800, y: 9, w: 230, h: 46 }, count: { x: 1040, y: 9, w: 140, h: 46 },
        dpad: { x: 130, y: 590, r: 104 }, turbo: { x: 1152, y: 596, r: 90 }, rankBox: { x: 1036, y: 80, w: 232, h: 120 },
        nav: [{ k: 'rank', x: 1036, y: 80, w: 232, h: 120 }],
        again: { x: 350, y: 470, w: 280, h: 86 }, menu: { x: 650, y: 470, w: 280, h: 86 } };
      const f = 1280 / 1648, d = (x, y, w, h) => ({ x: x * f, y: y * f, w: w * f, h: h * f }); // the intro follows the 1648 x 928 design
      UI.back = d(60, 20, 180, 62); UI.record = d(1300, 20, 318, 62);
      UI.kids = d(397, 574, 362, 112); UI.normal = d(782, 574, 362, 112); UI.play = d(592, 764, 460, 123);
    }
    // the canvas takes the window's own shape: the extra width or height is background
    const ar = innerWidth / innerHeight;
    W = BW; H = BH;
    if (ar > BW / BH) W = Math.round(BH * ar); else H = Math.round(BW / ar);
    VIEW_OX = (W - BW) / 2; VIEW_OY = (H - BH) / 2;
  }
  function fit() {
    layout();
    const k = Math.min(innerWidth / W, innerHeight / H);
    const s = k, r = s * (devicePixelRatio || 1);
    viewScale = s;
    canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
    canvas.style.width = Math.round(W * s) + 'px'; canvas.style.height = Math.round(H * s) + 'px';
    canvas.style.marginTop = Math.max(0, Math.floor((innerHeight - H * s) / 2)) + 'px';
    ctx.setTransform(r, 0, 0, r, 0, 0); ctx.imageSmoothingEnabled = true;
  }
  on(window, 'resize', fit); on(window, 'orientationchange', () => setTimeout(fit, 200)); fit();
  function clear(c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
  function text(s, x, y, size, c, align = 'center', outline = null) {
    ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (outline) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = outline; ctx.strokeText(s, x, y); }
    ctx.fillStyle = c; ctx.fillText(s, x, y);
  }

  // ---- Input: keys by position (event.code), OS key repeat ignored ------------------------
  const down = new Set(), hit = new Set();
  const pressed = code => hit.has(code);
  on(window, 'keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return; // typing in the catalog search
    startAudio();
    if (!e.repeat) { down.add(e.code); hit.add(e.code); }
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  on(window, 'keyup', e => down.delete(e.code));
  on(window, 'blur', () => down.clear());

  // Touch and mouse: the on-screen cross or a swipe steers; a tap presses the button under it.
  let swipe = null, taps = [], dpadId = null, dpadDir = -1;
  const DIRCODE = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
  const inBtn = (b, p) => !!b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  function toLogical(e) { // canvas pixels for the home, the game frame's pixels for everything else
    const b = canvas.getBoundingClientRect(), p = { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H };
    if (scene !== 'intro') { p.x -= VIEW_OX; p.y -= VIEW_OY; }
    return p;
  }
  const dpadVisible = () => scene === 'play' && (touchUI || PORTRAIT); // keyboard players get a key list instead // the big pad is part of the game screen
  /** Which arm of the cross a point is on: 0 up, 1 left, 2 down, 3 right; -1 the centre, -2 outside. */
  function dpadAt(p) {
    const d = UI.dpad, dx = p.x - d.x, dy = p.y - d.y, r = Math.hypot(dx, dy);
    if (r > d.r * 1.3) return -2;
    if (r < d.r * 0.12) return -1;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 2 : 0);
  }
  on(canvas, 'pointerdown', e => {
    startAudio(); e.preventDefault();
    if (e.pointerType === 'touch' || e.pointerType === 'pen') touchUI = true;
    const p = toLogical(e);
    if (scene === 'play' || scene === 'pause') {
      if (inBtn(UI.pause, p)) { hit.add('KeyP'); return; }
      if (inBtn(UI.mute, p)) { hit.add('KeyM'); return; }
    }
    if (scene === 'play') {
      const tb = UI.turbo; if (tb && Math.hypot(p.x - tb.x, p.y - tb.y) < tb.r * 1.1) { hit.add('KeyX'); return; }
      for (const n of UI.nav) if (inBtn(n, p)) { hit.add('Nav_' + n.k); return; }
      if (UI.avatar && Math.hypot(p.x - UI.avatar.x, p.y - UI.avatar.y) < 28) { hit.add('Nav_me'); return; }
    }
    if (dpadVisible()) {
      const d = dpadAt(p);
      if (d !== -2) {
        dpadId = e.pointerId; if (d >= 0) { dpadDir = d; hit.add(DIRCODE[d]); }
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or finished pointer */ }
        return;
      }
    }
    swipe = { id: e.pointerId, x: p.x, y: p.y, moved: false };
  });
  on(canvas, 'pointermove', e => {
    const p = toLogical(e);
    if (e.pointerId === dpadId) { const d = dpadAt(p); if (d >= 0 && d !== dpadDir) { dpadDir = d; hit.add(DIRCODE[d]); } return; }
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = p.x - swipe.x, dy = p.y - swipe.y;
    if (Math.hypot(dx, dy) > 24) {
      const code = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp');
      hit.add(code); swipe = { id: e.pointerId, x: p.x, y: p.y, moved: true };
    }
  });
  function pointerEnd(e) {
    if (e.pointerId === dpadId) { dpadId = null; dpadDir = -1; return; }
    if (swipe && swipe.id === e.pointerId && !swipe.moved) taps.push(toLogical(e));
    swipe = null;
  }
  on(canvas, 'pointerup', pointerEnd);
  on(canvas, 'pointercancel', e => { if (e.pointerId === dpadId) { dpadId = null; dpadDir = -1; } swipe = null; });
  on(canvas, 'contextmenu', e => e.preventDefault());
  on(document, 'gesturestart', e => e.preventDefault()); // no pinch zoom on iPad
  on(window, 'touchend', () => startAudio(), { passive: true }); // iOS unlocks sound on a touch end
  on(window, 'click', () => startAudio());

  // ---- Audio: started on first input, mute on M --------------------------------------------
  let audio = null, muted = false;
  function startAudio() {
    if (!audio) {
      const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)();
      const out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume;
      out.connect(ac.destination);
      const music = ac.createGain(); music.gain.value = tune.music_volume; music.connect(out);
      const len = ac.sampleRate * 0.5, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      let n = 12345; // fixed noise, not gameplay
      for (let i = 0; i < len; i++) { n = (n * 1103515245 + 12345) & 0x7fffffff; d[i] = n / 0x3fffffff - 1; }
      audio = { ac, out, music, noise: buf };
    }
    if (audio.ac.state === 'suspended') audio.ac.resume();
  }
  function setMuted(m) { muted = m; if (typeof SAVE !== 'undefined') persist(); if (audio) { audio.out.gain.value = m ? 0 : tune.volume; audio.music.gain.value = tune.music_volume; } }
  on(window, 'tune', () => setMuted(muted));
  /**
   * One synthesized voice: an oscillator gliding from f0 to f1 with an envelope, an optional
   * vibrato (vib: [rate Hz, depth Hz]), tremolo (trem: [rate Hz, depth 0..1]) and lowpass.
   */
  function voice({ type = 'square', f0 = 440, f1 = null, dur = 0.15, vol = 0.25, delay = 0, vib = null, trem = null, lp = null, bus = 'out', attack = 0.005 }) {
    if (!audio || muted) return;
    const ac = audio.ac, t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== null) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; node.connect(f); node = f; }
    if (trem) {
      const tg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      tg.gain.value = 1 - trem[1]; lfo.type = 'square'; lfo.frequency.value = trem[0]; lg.gain.value = trem[1];
      lfo.connect(lg).connect(tg.gain); node.connect(tg); node = tg; lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    if (vib) {
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = vib[0]; lg.gain.value = vib[1]; lfo.connect(lg).connect(o.frequency);
      lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    node.connect(g).connect(bus === 'music' ? audio.music : audio.out);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noiseBurst({ dur = 0.1, vol = 0.2, delay = 0, lp = 2000, hp = 200 }) {
    if (!audio || muted) return;
    const ac = audio.ac, t = ac.currentTime + delay, s = ac.createBufferSource(), g = ac.createGain();
    const f = ac.createBiquadFilter(), h = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lp; h.type = 'highpass'; h.frequency.value = hp;
    s.buffer = audio.noise; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(h).connect(f).connect(g).connect(audio.out); s.start(t); s.stop(t + dur + 0.02);
  }
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // major pentatonic steps
  const hz = semis => 261.63 * Math.pow(2, semis / 12);
  const sfx = {
    /** "Ñam": a mouthy two-part chomp whose pitch climbs while you keep eating. */
    turbo() { noiseBurst({ dur: 0.35, vol: 0.16, lp: 3200, hp: 500 }); voice({ type: 'sawtooth', f0: 220, f1: 900, dur: 0.28, vol: 0.1, lp: 2400 }); },
    nam(combo) {
      const base = hz(SCALE[combo % SCALE.length] + 5);
      voice({ type: 'triangle', f0: base * 1.25, f1: base * 0.8, dur: 0.07, vol: 0.22, lp: 2200 });
      voice({ type: 'square', f0: base * 0.6, f1: base * 0.45, dur: 0.06, vol: 0.06, delay: 0.05, lp: 900 });
    },
    /** A long, wobbly cartoon burp for the giant pizza. */
    burp() {
      voice({ type: 'sawtooth', f0: 120, f1: 68, dur: 0.6, vol: 0.32, vib: [23, 18], lp: 700, attack: 0.03 });
      voice({ type: 'square', f0: 90, f1: 55, dur: 0.55, vol: 0.12, trem: [31, 0.7], lp: 500, attack: 0.03 });
      noiseBurst({ dur: 0.25, vol: 0.06, lp: 600, hp: 80 });
    },
    /** Springy boing for eating a scared veggie; higher for each in a row. */
    boing(chain) {
      const k = 1 + chain * 0.25;
      voice({ type: 'sine', f0: 160 * k, f1: 760 * k, dur: 0.32, vol: 0.35, vib: [14, 45] });
      voice({ type: 'triangle', f0: 320 * k, f1: 1500 * k, dur: 0.22, vol: 0.12, delay: 0.04 });
    },
    /** Raspberry plus a slide whistle down: silly, never scary. */
    oops() {
      voice({ type: 'sawtooth', f0: 170, f1: 85, dur: 0.75, vol: 0.28, trem: [27, 0.85], lp: 1100, attack: 0.02 });
      voice({ type: 'sine', f0: 1100, f1: 260, dur: 0.9, vol: 0.22, vib: [7, 20], delay: 0.75 });
      voice({ type: 'sine', f0: 200, f1: 120, dur: 0.12, vol: 0.3, delay: 1.7 });
    },
    /** Little giggle "ji ji ji ji". */
    giggle(delay = 0) {
      for (let i = 0; i < 5; i++) {
        voice({ type: 'sine', f0: 1050 - i * 60, f1: 1450 - i * 60, dur: 0.07, vol: 0.18, delay: delay + i * 0.11, vib: [40, 30] });
        voice({ type: 'triangle', f0: 2100 - i * 120, dur: 0.05, vol: 0.04, delay: delay + i * 0.11 });
      }
    },
    /** Opening tune: original, eight notes and a hop. */
    jingle() {
      const m = [0, 4, 7, 12, 9, 7, 9, 16], d = [0.14, 0.14, 0.14, 0.28, 0.14, 0.14, 0.14, 0.42];
      let t = 0;
      m.forEach((s, i) => { voice({ type: 'square', f0: hz(s + 12), dur: d[i] * 0.95, vol: 0.13, delay: t, lp: 3000 });
        voice({ type: 'triangle', f0: hz(s - 12 + (i % 2 ? 7 : 0)), dur: d[i] * 0.9, vol: 0.18, delay: t }); t += d[i]; });
    },
    fanfare() {
      [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => voice({ type: 'square', f0: hz(s + 12), dur: 0.16, vol: 0.12, delay: i * 0.09, lp: 3500 }));
      sfx.giggle(0.75);
    },
    extraLife() { [12, 16, 19, 24, 28].forEach((s, i) => voice({ type: 'triangle', f0: hz(s + 12), dur: 0.12, vol: 0.2, delay: i * 0.07 })); },
    grr() { voice({ type: 'sawtooth', f0: 95, f1: 75, dur: 0.22, vol: 0.12, trem: [40, 0.8], lp: 600 }); },
    homePop() { voice({ type: 'sine', f0: 400, f1: 900, dur: 0.1, vol: 0.12 }); },
    /** A soft bell chord and a breath of air: the doors of the pizzeria open. */
    intro() {
      [0, 4, 7, 12].forEach((st, i) => { const f = hz(st + 12);
        voice({ type: 'sine', f0: f, dur: 1.4, vol: 0.14, delay: i * 0.07, attack: 0.01 });
        voice({ type: 'sine', f0: f * 2.01, dur: 0.7, vol: 0.04, delay: i * 0.07 }); });
      noiseBurst({ dur: 0.5, vol: 0.05, lp: 3000, hp: 600 });
    },
    select() { voice({ type: 'triangle', f0: 660, f1: 990, dur: 0.08, vol: 0.18 }); },
  };

  // Music: an original bouncy loop on the game's own clock, a faster one under the giant pizza.
  const TUNE_A = { mel: [7, null, 9, 7, 4, null, 2, 4, 7, null, 12, 9, 7, null, null, null, 4, null, 7, 4, 2, null, 0, 2, 4, null, 2, null, 0, null, null, null],
    bass: [0, 7, 0, 7, 5, 12, 5, 12, 9, 16, 9, 16, 7, 14, 7, 14] };
  const TUNE_B = { mel: [12, 16, 19, 16, 12, 16, 19, 24], bass: [0, 0, 7, 7] };
  let musicBeat = 0, musicTimer = 0;
  function musicStep(dt, powered) {
    if (!audio || muted) return;
    const len = powered ? 0.11 : 0.16;
    musicTimer -= dt;
    if (musicTimer > 0) return;
    musicTimer += len;
    const tn = powered ? TUNE_B : TUNE_A;
    const m = tn.mel[musicBeat % tn.mel.length];
    if (m !== null) voice({ type: powered ? 'square' : 'triangle', f0: hz(m + 12), dur: len * 0.9, vol: powered ? 0.1 : 0.16, bus: 'music', lp: 2600 });
    if (musicBeat % 2 === 0) voice({ type: 'triangle', f0: hz(tn.bass[(musicBeat / 2) % tn.bass.length] - 24), dur: len * 1.6, vol: 0.28, bus: 'music' });
    if (powered && musicBeat % 2 === 1) voice({ type: 'sine', f0: 1600, f1: 900, dur: 0.04, vol: 0.05, bus: 'music' });
    musicBeat++;
  }

  // ---- The maze ----------------------------------------------------------------------------
  // 25 x 21 tiles. '#' dough wall, '.' slice, 'o' giant pizza, ' ' floor, 'K' kitchen, '-' kitchen door.
  // COLS, ROWS and TS are declared near the top so layout() can size the maze
  const DOOR = { x: 12, y: 8 }, EXIT = { x: 12, y: 7 }, HOME = { x: 12, y: 10 }, START = { x: 12, y: 15 };
  const DIRS = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }]; // up, left, down, right
  const KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowLeft: 1, KeyA: 1, ArrowDown: 2, KeyS: 2, ArrowRight: 3, KeyD: 3 };

  /**
   * Builds one of the three pizzeria mazes: a mirrored braided labyrinth (every corridor loops)
   * around the veggies' kitchen, with a side tunnel row. Same index, same maze.
   */
  function buildMaze(index) {
    const r = makeRng((CONFIG.seed * 7919 + index * 104729) | 0);
    const g = Array.from({ length: ROWS }, () => Array(COLS).fill('#'));
    const reserved = (x, y) => x >= 8 && x <= 16 && y >= 7 && y <= 13;
    const cells = [];
    for (let y = 1; y < ROWS; y += 2) for (let x = 1; x <= 11; x += 2) if (!reserved(x, y)) cells.push({ x, y });
    const isCell = (x, y) => x >= 1 && x <= 13 && y >= 1 && y < ROWS - 1 && x % 2 === 1 && y % 2 === 1 && !reserved(x, y);
    // Depth-first carve on the left half (x 1..11; x 13 is the mirror of 11 through the centre).
    const seen = new Set(), key = (x, y) => x + ',' + y;
    const stack = [cells[0]]; seen.add(key(cells[0].x, cells[0].y)); g[cells[0].y][cells[0].x] = ' ';
    while (stack.length) {
      const c = stack[stack.length - 1];
      const nb = DIRS.map(d => ({ x: c.x + d.x * 2, y: c.y + d.y * 2, d })).filter(n => n.x <= 11 && isCell(n.x, n.y) && !seen.has(key(n.x, n.y)));
      if (!nb.length) { stack.pop(); continue; }
      const n = nb[Math.floor(r() * nb.length)];
      g[c.y + n.d.y][c.x + n.d.x] = ' '; g[n.y][n.x] = ' '; seen.add(key(n.x, n.y)); stack.push(n);
    }
    for (const c of cells) g[c.y][c.x] = ' ';
    // Braid: no dead ends, plus a few extra loops. Openings may cross the centre column.
    const openCount = (x, y) => DIRS.filter(d => g[y + d.y][x + d.x] !== '#').length;
    for (const c of cells) {
      const walls = DIRS.filter(d => g[c.y + d.y][c.x + d.x] === '#' && (isCell(c.x + d.x * 2, c.y + d.y * 2) || (c.x + d.x * 2 === 13 && c.x === 11 && !reserved(13, c.y))));
      if (!walls.length) continue;
      if (openCount(c.x, c.y) <= 1 || r() < tune.maze_loops) {
        const d = walls[Math.floor(r() * walls.length)]; g[c.y + d.y][c.x + d.x] = ' ';
      }
    }
    // Mirror the left half onto the right.
    for (let y = 0; y < ROWS; y++) for (let x = 13; x < COLS; x++) g[y][x] = g[y][COLS - 1 - x];
    // Ring corridor and kitchen.
    for (let x = 8; x <= 16; x++) { g[7][x] = ' '; g[13][x] = ' '; }
    for (let y = 7; y <= 13; y++) { g[y][8] = ' '; g[y][16] = ' '; }
    for (let y = 8; y <= 12; y++) for (let x = 9; x <= 15; x++) g[y][x] = (x > 9 && x < 15 && y > 8 && y < 12) ? 'K' : '#';
    g[DOOR.y][DOOR.x] = '-';
    g[START.y][11] = g[START.y][12] = g[START.y][13] = ' ';
    g[9][0] = g[9][COLS - 1] = ' '; // the side tunnel
    // Slices on every floor tile Pumo can reach; giant pizzas near the corners.
    const reach = distMap(g, START.x, START.y, false);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (g[y][x] !== ' ') continue;
      if (reach[y * COLS + x] < 0) continue;
      if ((x === START.x && y === START.y) || x === 0 || x === COLS - 1) continue;
      g[y][x] = '.';
    }
    for (const [x, y] of [[1, 1], [COLS - 2, 1], [1, ROWS - 2], [COLS - 2, ROWS - 2], [1, 9], [COLS - 2, 9]].slice(0, index === 2 ? 6 : 4)) if (g[y][x] === '.') g[y][x] = 'o';
    return g;
  }
  function tileAt(g, x, y) { if (y < 0 || y >= ROWS) return '#'; return g[y][((x % COLS) + COLS) % COLS]; }
  function open(g, x, y, door) { const t = tileAt(g, x, y); return t !== '#' && (door || (t !== '-' && t !== 'K')); }
  /** Breadth-first step counts from (tx, ty) to every tile; -1 where it cannot reach. */
  function distMap(g, tx, ty, door) {
    const d = new Int16Array(COLS * ROWS).fill(-1), q = [tx, ty]; d[ty * COLS + tx] = 0;
    for (let i = 0; i < q.length; i += 2) {
      const x = q[i], y = q[i + 1];
      for (const dir of DIRS) {
        const nx = ((x + dir.x) % COLS + COLS) % COLS, ny = y + dir.y;
        if (ny < 0 || ny >= ROWS || d[ny * COLS + nx] >= 0 || !open(g, nx, ny, door)) continue;
        d[ny * COLS + nx] = d[y * COLS + x] + 1; q.push(nx, ny);
      }
    }
    return d;
  }

  // Static maze art, drawn once per level into its own canvas.
  let mazeArt = null;
  function paintMaze(g) {
    const c = document.createElement('canvas'), k = 2, pad = 12;
    c.width = (COLS * TS + pad * 2) * k; c.height = (ROWS * TS + pad * 2) * k;
    const m = c.getContext('2d'); m.scale(k, k); m.translate(pad, pad);
    // floor: deep night blue with a faint tile grid
    const fl = m.createLinearGradient(0, 0, 0, ROWS * TS); fl.addColorStop(0, '#16103f'); fl.addColorStop(1, '#0e0b30');
    m.fillStyle = fl; m.fillRect(0, 0, COLS * TS, ROWS * TS);
    m.strokeStyle = 'rgba(120,110,255,0.07)'; m.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) { m.beginPath(); m.moveTo(x * TS, 0); m.lineTo(x * TS, ROWS * TS); m.stroke(); }
    for (let y = 0; y <= ROWS; y++) { m.beginPath(); m.moveTo(0, y * TS); m.lineTo(COLS * TS, y * TS); m.stroke(); }
    // walls: glowing tubes joining the centres of neighbouring wall tiles
    const isW = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS && g[y][x] === '#';
    const pass = (col, w, dy, blur = 0, glow = null) => {
      m.save(); m.translate(0, dy); m.strokeStyle = col; m.fillStyle = col; m.lineWidth = w; m.lineCap = 'round'; m.lineJoin = 'round';
      if (blur) { m.shadowBlur = blur; m.shadowColor = glow; }
      m.beginPath();
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (!isW(x, y)) continue;
        const cx = (x + 0.5) * TS, cy = (y + 0.5) * TS;
        m.moveTo(cx, cy); m.lineTo(cx, cy);
        if (isW(x + 1, y)) { m.moveTo(cx, cy); m.lineTo(cx + TS, cy); }
        if (isW(x, y + 1)) { m.moveTo(cx, cy); m.lineTo(cx, cy + TS); }
      }
      m.stroke();
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
        if (isW(x, y) && isW(x + 1, y) && isW(x, y + 1) && isW(x + 1, y + 1)) m.fillRect((x + 0.5) * TS, (y + 0.5) * TS, TS, TS);
      m.restore();
    };
    const w = TS * 0.74;
    pass('#2f6bff', w + 8, 0, 22, '#2b8cff');   // outer glow
    pass('#62c4ff', w + 3, 0);                   // bright neon rim
    pass('#2a30c8', w - 1, 0);                   // tube body
    pass('#4558ff', w * 0.5, -w * 0.14);         // rounded top light
    pass('rgba(190,220,255,0.55)', 2, -w * 0.3); // shine line
    // Kitchen door: a glowing pink bar.
    const dx = DOOR.x * TS, dy = DOOR.y * TS;
    m.save(); m.shadowBlur = 14; m.shadowColor = '#ff4fd8'; m.fillStyle = '#ff6fe0'; m.fillRect(dx + 2, dy + 13, TS - 4, 6); m.restore();
    m.fillStyle = 'rgba(200,180,255,0.75)'; m.font = `bold 11px ${FONT}`; m.textAlign = 'center'; m.fillText('COCINA', (HOME.x + 0.5) * TS, (HOME.y + 1.75) * TS);
    c.pad = pad;
    return c;
  }
  /** A glowing gold dot, drawn once. */
  const dotArt = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 48; const m = c.getContext('2d');
    const g = m.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(255,244,180,1)'); g.addColorStop(0.27, 'rgba(255,212,60,1)'); g.addColorStop(0.36, 'rgba(255,190,40,0.5)'); g.addColorStop(1, 'rgba(255,170,30,0)');
    m.fillStyle = g; m.fillRect(0, 0, 48, 48);
    m.fillStyle = 'rgba(255,255,255,0.9)'; m.beginPath(); m.arc(21, 21, 2.2, 0, Math.PI * 2); m.fill();
    return c;
  })();


  // ---- Ingredients in 3D and the eating effects ----------------------------------------------
  const ING_COL = { queso: '#ffcc22', tomate: '#ff3b3b', pina: '#ffd23a', pimiento_rojo: '#ff2a2a', bacon: '#ff4d6a', aceituna_negra: '#8a8aa0',
    champinon: '#f3d2b8', jamon: '#ff9db0', huevo: '#ffd000', pimiento_verde: '#3ec43e', pepperoni: '#e02a2a', cebolla: '#ff7ae0',
    atun: '#ffb36b', chile: '#ff2020', roquefort: '#f4f0c0', albahaca: '#45c445' };
  const ING3D = {};
  /** The golden halo under an ingredient the pizza needs. */
  const needGlow = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const m = c.getContext('2d');
    const g = m.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,224,90,0.75)'); g.addColorStop(0.45, 'rgba(255,190,40,0.35)'); g.addColorStop(1, 'rgba(255,170,30,0)');
    m.fillStyle = g; m.fillRect(0, 0, 64, 64); return c;
  })();
  /** An ingredient as a little 3D token: a thick darker edge, a sheen on top and its shadow on the floor. Built once per ingredient. */
  function ing3d(id) {
    if (ING3D[id]) return ING3D[id];
    const a = PM['ing_' + id]; if (!a || !a.ready) return null;
    const n = 96, mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
    const icon = mk(), q = icon.getContext('2d'); q.drawImage(a.img, n * 0.14, n * 0.06, n * 0.72, n * 0.72);
    const edge = mk(), d = edge.getContext('2d'); d.drawImage(icon, 0, 0); d.globalCompositeOperation = 'source-atop'; d.fillStyle = 'rgba(40,10,70,0.6)'; d.fillRect(0, 0, n, n);
    q.globalCompositeOperation = 'source-atop';
    const g = q.createLinearGradient(0, n * 0.06, 0, n * 0.78); g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(0.3, 'rgba(255,255,255,0.08)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    q.fillStyle = g; q.fillRect(0, 0, n, n);
    const sp = q.createRadialGradient(n * 0.36, n * 0.22, 0, n * 0.36, n * 0.22, n * 0.14); sp.addColorStop(0, 'rgba(255,255,255,0.85)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = sp; q.fillRect(0, 0, n, n);
    const c = mk(), m = c.getContext('2d');
    m.fillStyle = 'rgba(0,0,20,0.5)'; m.beginPath(); m.ellipse(n / 2, n * 0.86, n * 0.28, n * 0.07, 0, 0, Math.PI * 2); m.fill();
    for (let k = 5; k >= 1; k--) m.drawImage(edge, 0, k * 1.3);
    m.drawImage(icon, 0, 0);
    return (ING3D[id] = c);
  }
  /** Which ingredient sits on a dot tile: fixed per tile and level, so the maze reads as a pizza-topping trail. */
  const dotIng = (x, y) => ING[(x * 7 + y * 13 + state.level * 5) % ING.length].id;
  const fxRand = makeRng(97531); // effects only: never touches the gameplay generator
  const fxPx = v => (v + 0.5) * TS;
  function fxBurst(x, y, col, n, speed, life = 0.6, r = 3) {
    for (let i = 0; i < n; i++) {
      const a = fxRand() * Math.PI * 2, v = speed * (0.4 + fxRand() * 0.8);
      state.fx.push({ k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, t: 0, life: life * (0.7 + fxRand() * 0.6), c: col, r: r * (0.6 + fxRand() * 0.8) });
    }
  }
  function fxRing(x, y, col, r1, life = 0.45, w = 4) { state.fx.push({ k: 'ring', x, y, t: 0, life, r1, c: col, w }); }
  function fxStars(x, y, n, dist) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + fxRand(); state.fx.push({ k: 'star', x, y, vx: Math.cos(a) * dist, vy: Math.sin(a) * dist, t: 0, life: 0.7, r: 3 + fxRand() * 3 }); } }
  function fxConfetti(n) {
    const cols = ['#ffd54a', '#ff5fe0', '#5dff9e', '#4fc3ff', '#ff7a1a', '#ffffff'];
    for (let i = 0; i < n; i++) state.fx.push({ k: 'conf', x: fxRand() * COLS * TS, y: -20 - fxRand() * 120, vx: (fxRand() - 0.5) * 120, vy: 140 + fxRand() * 200,
      t: 0, life: 2.4, c: cols[i % cols.length], rot: fxRand() * 6, vr: (fxRand() - 0.5) * 14, w: 6 + fxRand() * 6 });
  }
  /** Screen point (logical) to maze space, so a piece can fly out of the maze into "Tu pizza". */
  const toMaze = (x, y) => ({ x: (x - MAZE.x) / MAZE.s, y: (y - MAZE.y) / MAZE.s });
  function fxShake(a) { state.shake = Math.max(state.shake || 0, a); }
  function updateFx(dt) {
    state.shake = Math.max(0, (state.shake || 0) - dt * 1.6); if (state.orderFlash) state.orderFlash.t += dt; state.flash = Math.max(0, (state.flash || 0) - dt * 1.8);
    for (const f of state.fx) {
      f.t += dt;
      if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 420 * dt; f.vx *= 0.97; }
      else if (f.k === 'star') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.9; f.vy *= 0.9; }
      else if (f.k === 'conf') { f.x += f.vx * dt + Math.sin(f.t * 6 + f.rot) * 40 * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
    }
    state.fx = state.fx.filter(f => f.t < f.life);
    if (state.fx.length > 420) state.fx.splice(0, state.fx.length - 420);
  }
  function drawFx() {
    for (const f of state.fx) {
      const k = f.t / f.life;
      if (f.k === 'p') { ctx.globalAlpha = 1 - k; circ(f.x, f.y, f.r * (1 - k * 0.5), f.c); }
      else if (f.k === 'ring') { ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.c; ctx.lineWidth = f.w * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r1 * (0.2 + k), f.r1 * (0.2 + k) * 0.75, 0, 0, Math.PI * 2); ctx.stroke(); }
      else if (f.k === 'star') { ctx.globalAlpha = 1 - k; sparkleStar(f.x, f.y, f.r * (1 - k * 0.6)); }
      else if (f.k === 'conf') { ctx.globalAlpha = Math.min(1, (1 - k) * 2); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.scale(1, Math.cos(f.rot * 1.7)); ctx.fillStyle = f.c; ctx.fillRect(-f.w / 2, -f.w / 4, f.w, f.w / 2); ctx.restore(); }
      else if (f.k === 'fly') { // an ingredient swallowed, or flying off to "Tu pizza", spinning in 3D
        const e = 1 - Math.pow(1 - k, 3), x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(k * Math.PI) * f.arc;
        const spr = ing3d(f.id); if (!spr) continue;
        const sz = f.s0 + (f.s1 - f.s0) * e; ctx.globalAlpha = f.fade ? 1 - k * k : 1;
        ctx.save(); ctx.translate(x, y); ctx.rotate(k * f.spin); ctx.scale(Math.cos(k * Math.PI * f.flips), 1); ctx.drawImage(spr, -sz / 2, -sz * 0.45, sz, sz); ctx.restore();
      }
      else if (f.k === 'big') { // the finished pizza pops up big and spins
        const sc = k < 0.25 ? easeBack(k / 0.25) : 1, a = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        ctx.globalAlpha = a; ctx.save(); ctx.translate(f.x, f.y); ctx.scale(Math.cos(f.t * 5) * 0.25 + 0.75, 1); ctx.shadowColor = 'rgba(255,190,40,0.9)'; ctx.shadowBlur = 40;
        pm('pizza_entera', 0, 0, 220 * sc); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---- Figures ---------------------------------------------------------------------------
  const VEGGIES = [
    { name: 'Bruno el Brócoli', short: 'Bruno', kind: 'broccoli', corner: { x: COLS + 2, y: -3 } },
    { name: 'Zana la Zanahoria', short: 'Zana', kind: 'carrot', corner: { x: -3, y: -3 } },
    { name: 'Bere la Berenjena', short: 'Bere', kind: 'eggplant', corner: { x: COLS + 2, y: ROWS + 2 } },
    { name: 'Coli la Coliflor', short: 'Coli', kind: 'cauliflower', corner: { x: -3, y: ROWS + 2 } },
  ];
  function ell(x, y, rx, ry, c, rot = 0) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); }
  function circ(x, y, r, c) { ell(x, y, r, r, c); }

  /** Pumo: a round purple chef with a puffy hat, moustache and a chomping mouth. */
  function drawPumo(x, y, s, dir, t, chomp, spin = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(spin); ctx.scale(s, s);
    const d = DIRS[dir] || DIRS[3], bob = Math.sin(t * 18) * 1.2;
    // feet
    ell(-6, 12 + Math.max(0, bob), 5, 3, '#3b1f4f'); ell(6, 12 + Math.max(0, -bob), 5, 3, '#3b1f4f');
    // body
    ell(0, 2, 14, 13, '#2a1340'); ell(0, 1.5, 13, 12, '#9b5cf6'); ell(-4, -3, 5, 4, '#b98cff');
    ell(0, 7, 8, 5, '#f3e9ff'); // apron
    // face looks where he goes
    const fx = d.x * 3, fy = d.y * 2;
    ell(-4.5 + fx, -2 + fy, 3.4, 4, '#fff'); ell(4.5 + fx, -2 + fy, 3.4, 4, '#fff');
    circ(-4.5 + fx + d.x * 1.3, -1.6 + fy + d.y * 1.4, 1.8, '#1c0d2b'); circ(4.5 + fx + d.x * 1.3, -1.6 + fy + d.y * 1.4, 1.8, '#1c0d2b');
    const open = 0.6 + 4 * chomp;
    ell(fx, 5 + fy, 4.5, open, '#5a0f1e'); if (open > 2) ell(fx, 5.5 + fy + open * 0.4, 2.5, open * 0.4, '#ff6b81');
    ell(-3.2 + fx, 2.6 + fy, 3.6, 1.6, '#4a2a12', -0.3); ell(3.2 + fx, 2.6 + fy, 3.6, 1.6, '#4a2a12', 0.3); // moustache
    // chef hat
    ctx.fillStyle = '#e8e2f0'; ctx.fillRect(-7, -15, 14, 5);
    circ(-6, -18, 5, '#fff'); circ(6, -18, 5, '#fff'); circ(0, -21, 6.5, '#fff');
    ctx.fillStyle = '#fff'; ctx.fillRect(-7.5, -16, 15, 4);
    ctx.restore();
  }
  function angryEyes(x, y, dir, gap, r, scared, look = true) {
    const d = DIRS[dir] || DIRS[2], lx = look ? d.x * 1.3 : 0, ly = look ? d.y * 1.3 : 0;
    circ(x - gap, y, r, '#fff'); circ(x + gap, y, r, '#fff');
    if (scared) { circ(x - gap, y, r * 0.35, '#223'); circ(x + gap, y, r * 0.35, '#223'); return; }
    circ(x - gap + lx, y + ly + 0.5, r * 0.55, '#160a0a'); circ(x + gap + lx, y + ly + 0.5, r * 0.55, '#160a0a');
    ctx.strokeStyle = '#160a0a'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - gap - r, y - r - 1.5); ctx.lineTo(x - gap + r * 0.8, y - r + 0.8);
    ctx.moveTo(x + gap + r, y - r - 1.5); ctx.lineTo(x + gap - r * 0.8, y - r + 0.8); ctx.stroke();
  }
  function legs(t, c) {
    const k = Math.sin(t * 20) * 2.5; ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, 9); ctx.lineTo(-5 + k, 15); ctx.moveTo(4, 9); ctx.lineTo(5 - k, 15); ctx.stroke();
  }
  /** Chattering teeth for a scared veggie, plus a sweat drop. */
  function wobblyMouth(y, c) {
    const open = 1 + Math.abs(Math.sin(clock.now() * 25)) * 1.5;
    ctx.fillStyle = c; ctx.fillRect(-5, y - open, 10, open * 2);
    ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.fillRect(-4.5 + i * 2.5, y - open, 2, open * 0.8); ctx.fillRect(-4.5 + i * 2.5, y + open * 0.2, 2, open * 0.8); }
    ell(8, y - 8, 1.6, 2.4, '#8fd3ff');
  }
  /** Each veggie has its own silhouette; scared ones go pale blue and wobble, eaten ones are just eyes. */
  function drawVeggie(kind, x, y, s, dir, t, mode = 'normal', flash = false) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (mode === 'eyes') { // eaten: a little steam puff with a bandage, hopping back to the kitchen
      ctx.translate(0, -Math.abs(Math.sin(t * 9)) * 4);
      for (const [bx, by, br] of [[-6, 2, 6], [6, 2, 6], [0, -3, 7.5], [-9, -3, 4], [9, -3, 4]]) circ(bx, by, br, 'rgba(255,255,255,0.85)');
      ctx.save(); ctx.rotate(-0.5); ctx.fillStyle = '#f2c38b'; ctx.fillRect(-2.5, -9, 5, 10); ctx.fillRect(-5, -6.5, 10, 5); ctx.restore();
      ctx.strokeStyle = '#3a2a3a'; ctx.lineWidth = 1.6; ctx.beginPath(); // dizzy X eyes
      for (const ex of [-4, 4]) { ctx.moveTo(ex - 2, 0); ctx.lineTo(ex + 2, 4); ctx.moveTo(ex + 2, 0); ctx.lineTo(ex - 2, 4); }
      ctx.stroke();
      ctx.restore(); return;
    }
    const scared = mode === 'scared';
    if (scared) ctx.translate(Math.sin(t * 50) * 0.9, 0);
    // scared: queasy grey-green with chattering teeth; flashes chili red when the power is ending
    const P = scared ? (flash ? { a: '#ff7a5a', b: '#e0402a', c: '#ffb199' } : { a: '#c9d8a8', b: '#9fb07e', c: '#dfe8c4' }) : null;
    const mouthC = scared ? '#3c4a2a' : '#160a0a';
    if (kind === 'broccoli') {
      legs(t, scared ? P.b : '#2c6b2e');
      ctx.fillStyle = scared ? P.c : '#a8d66b'; ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(5, 10); ctx.lineTo(7, -2); ctx.lineTo(-7, -2); ctx.fill();
      for (const [bx, by, br] of [[-8, -5, 6], [8, -5, 6], [-4, -11, 6.5], [4, -11, 6.5], [0, -6, 7]]) circ(bx, by, br, scared ? P.b : '#2f8f3a');
      for (const [bx, by] of [[-9, -7], [7, -9], [-2, -13], [3, -4]]) circ(bx, by, 1.6, scared ? P.a : '#4fb84f');
      angryEyes(0, -3, dir, 3.6, 3, scared);
      if (scared) wobblyMouth(5, mouthC); else { ctx.fillStyle = mouthC; ctx.fillRect(-3.5, 4, 7, 2); }
    } else if (kind === 'carrot') {
      legs(t, scared ? P.b : '#a64b0c');
      for (const [lx, a] of [[-3, -0.5], [0, 0], [3, 0.5]]) ell(lx + Math.sin(t * 6 + lx) * 0.6, -14, 2.2, 6, scared ? P.a : '#3fa34d', a);
      ctx.fillStyle = scared ? P.a : '#f28c28'; ctx.beginPath(); ctx.moveTo(-10, -9); ctx.quadraticCurveTo(0, -13, 10, -9); ctx.lineTo(1.5, 13); ctx.lineTo(-1.5, 13); ctx.fill();
      ctx.strokeStyle = scared ? P.b : '#c9661a'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-2, 0); ctx.moveTo(3, 4); ctx.lineTo(6, 3.5); ctx.moveTo(-3, 8); ctx.lineTo(0, 8); ctx.stroke();
      angryEyes(0, -5, dir, 3.8, 2.8, scared);
      if (scared) wobblyMouth(1.5, mouthC); else ell(0, 1.5, 2.5, 1.4, mouthC);
    } else if (kind === 'eggplant') {
      legs(t, scared ? P.b : '#2d1240');
      ctx.fillStyle = scared ? P.b : '#5b2a86'; ctx.beginPath();
      ctx.moveTo(0, -10); ctx.bezierCurveTo(9, -10, 6, -2, 11, 4); ctx.bezierCurveTo(14, 12, -14, 12, -11, 4); ctx.bezierCurveTo(-6, -2, -9, -10, 0, -10); ctx.fill();
      ell(-5, 2, 2.5, 5, scared ? P.a : '#7f48b0', 0.3);
      ctx.fillStyle = scared ? P.a : '#4f9a3c'; ctx.beginPath();
      for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; ctx.lineTo(Math.cos(a) * 8, -9 + Math.sin(a) * -4 + 2); ctx.lineTo(Math.cos(a + 0.4) * 3, -8); }
      ctx.fill(); ctx.fillRect(-1.5, -16, 3, 6);
      angryEyes(0, -1, dir, 4, 3, scared);
      if (scared) wobblyMouth(6, mouthC); else { ctx.strokeStyle = mouthC; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 9, 3.5, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
    } else {
      legs(t, scared ? P.b : '#3f7f35');
      for (const [lx, a] of [[-9, -0.6], [9, 0.6], [-5, -0.2], [5, 0.2]]) ell(lx, 5, 5, 8, scared ? P.b : '#5aa64a', a);
      for (const [bx, by, br] of [[-7, -4, 5.5], [7, -4, 5.5], [-3.5, -9, 5.5], [3.5, -9, 5.5], [0, -3, 6.5], [-8, 1, 4], [8, 1, 4]]) circ(bx, by, br, scared ? P.c : '#f3ead2');
      for (const [bx, by] of [[-6, -7], [5, -10], [8, -2]]) circ(bx, by, 1.4, scared ? P.a : '#d9cfae');
      angryEyes(0, -4, dir, 3.8, 3, scared);
      if (scared) wobblyMouth(4, mouthC); else ell(0, 4, 3, 2, mouthC);
    }
    ctx.restore();
  }
  /** A slice: cheesy wedge with a crust and a pepperoni. */
  function drawSlice(x, y, t, i) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3); ctx.rotate((i % 4) * Math.PI / 2 + 0.4 + Math.sin(t * 3 + i) * 0.08);
    ctx.fillStyle = '#ffcf3f'; ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(-5, -4); ctx.lineTo(5, -4); ctx.fill();
    ctx.fillStyle = '#b86a24'; ctx.fillRect(-5.5, -5.5, 11, 2.6);
    circ(0.5, -0.8, 1.6, '#d6332b');
    ctx.restore();
  }
  /** The giant pizza: a whole pie with toppings, pulsing. */
  function drawGiant(x, y, t, s = 1) {
    const p = s * (1 + Math.sin(t * 8) * 0.08);
    ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.rotate(t * 0.8);
    circ(0, 0, 12, '#b86a24'); circ(0, 0, 10, '#ffd34d'); circ(0, 0, 8.5, '#f6b93b');
    ctx.strokeStyle = '#d99a2a'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.moveTo(Math.cos(a) * -10, Math.sin(a) * -10); ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); }
    ctx.stroke();
    for (const [px, py] of [[4, 2], [-4, 3], [0, -5], [-5, -3], [5, -4]]) circ(px, py, 2, '#d6332b');
    for (const [px, py] of [[1, 5], [-2, -1], [6, 0]]) circ(px, py, 1, '#2f8f3a');
    ctx.restore();
  }

  // ---- Scenes ---------------------------------------------------------------------------
  // Everything the game keeps lives in one localStorage entry: record, coins, mode, sound, the player and the ranking.
  const SAVE_KEY = 'pumocman.save';
  /** Reads the save, or starts one (bringing over the record and coins kept before it existed). */
  function loadSave() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { s = null; }
    if (!s || s.v !== 1) {
      s = { v: 1, best: 0, coins: 0, difficulty: 'normal', muted: false, profile: { name: '', group: '' }, ranking: [], stats: { games: 0, pizzas: 0, slices: 0 } };
      try { s.best = Number(localStorage.getItem('pumocman.best')) || 0; s.coins = Number(localStorage.getItem('pumocman.coins')) || 0; } catch (e) { /* no storage */ }
    }
    s.ranking = Array.isArray(s.ranking) ? s.ranking : []; s.profile = s.profile || { name: '', group: '' }; s.stats = s.stats || { games: 0, pizzas: 0, slices: 0 };
    return s;
  }
  const SAVE = loadSave();
  let scene, state, difficulty = SAVE.difficulty === 'kids' ? 'kids' : 'normal', best = SAVE.best || 0;
  let coins = SAVE.coins || 0; // pizza coins: one per slice eaten, kept between games
  muted = !!SAVE.muted;
  /** Writes the save. If the device is full, the lowest scores (and their photos) go first. */
  function persist() {
    SAVE.best = best; SAVE.coins = coins; SAVE.difficulty = difficulty; SAVE.muted = muted;
    for (let tries = 0; tries < 200; tries++) {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); return true; } catch (e) {
        if (!SAVE.ranking.length) return false;
        let lo = 0; SAVE.ranking.forEach((r, j) => { if (r.score < SAVE.ranking[lo].score) lo = j; });
        SAVE.ranking.splice(lo, 1);
      }
    }
    return false;
  }
  const kids = () => difficulty === 'kids';
  function reset() {
    seed = Number(params.get('seed')) || CONFIG.seed;
    state = { t: 0, score: 0, gained: '', level: 1, lives: kids() ? tune.kids_lives : tune.normal_lives, nextLife: tune.extra_life_score,
      slicesEaten: 0, vegEaten: 0, pizzasDone: 0 };
    newOrder();
    startLevel();
  }
  function startLevel() {
    state.grid = buildMaze((state.level - 1) % 3);
    mazeArt = paintMaze(state.grid);
    state.toExit = distMap(state.grid, EXIT.x, EXIT.y, true);
    state.toHome = distMap(state.grid, HOME.x, HOME.y, true);
    state.left = 0;
    for (const row of state.grid) for (const c of row) if (c === '.' || c === 'o') state.left++;
    state.total = state.left;
    startLife();
    banner(`Nivel ${state.level}`, state.level === 1 ? (touchUI || PORTRAIT ? 'Come los ingredientes de tu pizza · la pizza grande da turbo' : 'Come los ingredientes de tu pizza · Espacio: turbo') : '¡Las verduras corren más rápido!');
  }
  /** A big message over the maze for a couple of seconds. */
  function banner(s, sub = '', dur = 2.6, c = RED) { state.banner = { s, sub, t: 0, dur, c }; }
  function startLife() {
    state.pumo = { x: START.x, y: START.y, px: START.x, py: START.y, dir: 1, want: 1, moving: false, chomp: 0, chompT: 0 };
    const spots = [{ x: EXIT.x, y: EXIT.y }, { x: 11, y: 10 }, { x: 12, y: 10 }, { x: 13, y: 10 }];
    state.veg = VEGGIES.map((v, i) => ({ ...v, i, x: spots[i].x, y: spots[i].y, px: spots[i].x, py: spots[i].y, dir: i === 0 ? 1 : 0,
      st: i === 0 ? 'active' : 'home', release: i * (kids() ? tune.kids_release_gap : tune.release_gap), scared: false, target: null }));
    state.phase = 'ready'; state.phaseT = 0; state.power = 0; state.chain = 0; state.combo = 0; state.comboT = 0;
    state.mode = 'calm'; state.modeT = 0; state.lifeT = 0; state.popups = []; state.crumbs = []; state.fx = state.fx || []; state.shake = 0; state.flash = 0; state.gulp = 0; state.turbo = 0; state.turboCd = 0; state.trail = []; state.item = null; state.itemWait = tune.ingredient_gap;
    sfx.jingle();
  }
  const lvl = () => state.level - 1;
  function pumoSpeed() { return tune.pumo_speed + tune.pumo_speed_per_level * Math.min(lvl(), 8); }
  function vegSpeed(v) {
    if (v.st === 'eyes') return tune.eaten_speed;
    let s = (tune.veg_speed + tune.veg_speed_per_level * Math.min(lvl(), 8)) * (kids() ? tune.kids_speed_factor : 1);
    s = Math.min(s, pumoSpeed() * (kids() ? 0.85 : 1.0));
    if (v.scared) s *= tune.scared_speed_factor;
    if (v.st === 'home' || v.st === 'leaving') s *= 0.6;
    if ((Math.round(v.x) <= 1 || Math.round(v.x) >= COLS - 2) && Math.round(v.y) === 9) s *= 0.5; // slow in the tunnel
    return s;
  }
  function powerTime() { return Math.max(tune.power_time_min, tune.power_time - tune.power_time_per_level * lvl()) + (kids() ? tune.kids_power_bonus : 0); }

  /**
   * Moves an entity dist tiles along its direction, stopping at each tile centre to ask choose()
   * for the next direction. Positions are in tiles; centres are whole numbers.
   */
  function travel(e, dist, choose, door) {
    let guard = 8;
    while (dist > 1e-6 && guard-- > 0) {
      const atCentre = Math.abs(e.x - Math.round(e.x)) < 1e-6 && Math.abs(e.y - Math.round(e.y)) < 1e-6;
      if (atCentre) {
        e.x = Math.round(e.x); e.y = Math.round(e.y);
        if (e.x < 0) e.x += COLS; if (e.x >= COLS) e.x -= COLS;
        const nd = choose(e);
        if (nd < 0) { e.moving = false; return; }
        e.dir = nd; e.moving = true;
        const d = DIRS[nd];
        if (!open(state.grid, e.x + d.x, e.y + d.y, door(e))) { e.moving = false; return; }
      }
      const d = DIRS[e.dir];
      const tx = d.x > 0 ? Math.floor(e.x + 1e-6) + 1 : d.x < 0 ? Math.ceil(e.x - 1e-6) - 1 : e.x;
      const ty = d.y > 0 ? Math.floor(e.y + 1e-6) + 1 : d.y < 0 ? Math.ceil(e.y - 1e-6) - 1 : e.y;
      const left = Math.abs(tx - e.x) + Math.abs(ty - e.y);
      if (left <= dist) { e.x = tx; e.y = ty; dist -= left; }
      else { e.x += d.x * dist; e.y += d.y * dist; dist = 0; }
    }
    if (e.x < -0.5) e.x += COLS; if (e.x > COLS - 0.5) e.x -= COLS;
  }
  function pumoChoose(p) {
    const g = state.grid;
    if (open(g, p.x + DIRS[p.want].x, p.y + DIRS[p.want].y, false)) return p.want;
    if (open(g, p.x + DIRS[p.dir].x, p.y + DIRS[p.dir].y, false)) return p.dir;
    return -1;
  }
  function vegTarget(v) {
    const p = state.pumo;
    if (state.mode === 'calm') return v.corner;
    if (v.kind === 'broccoli') return { x: p.x, y: p.y };
    if (v.kind === 'carrot') { const d = DIRS[p.dir]; return { x: p.x + d.x * 4, y: p.y + d.y * 4 }; }
    if (v.kind === 'eggplant') {
      if (!v.target || (Math.round(v.x) === v.target.x && Math.round(v.y) === v.target.y) || rng() < 0.08) v.target = { x: Math.floor(rng() * COLS), y: Math.floor(rng() * ROWS) };
      return v.target;
    }
    const far = Math.hypot(p.x - v.x, p.y - v.y) > 7;
    return far ? { x: p.x, y: p.y } : v.corner;
  }
  function vegChoose(v) {
    const g = state.grid, idx = (x, y) => y * COLS + (((x % COLS) + COLS) % COLS);
    if (v.st === 'leaving' && v.x === EXIT.x && v.y === EXIT.y) v.st = 'active';
    if (v.st === 'eyes' && v.x === HOME.x && v.y === HOME.y) { v.st = 'leaving'; sfx.homePop(); }
    const back = (v.dir + 2) % 4;
    const opts = [0, 1, 2, 3].filter(d => open(g, v.x + DIRS[d].x, v.y + DIRS[d].y, v.st !== 'active'));
    if (!opts.length) return -1;
    if (v.st === 'eyes' || v.st === 'leaving') { // follow the step counts home or out
      const map = v.st === 'eyes' ? state.toHome : state.toExit;
      let bestD = opts[0], bestV = 1e9;
      for (const d of opts) { const m = map[idx(v.x + DIRS[d].x, v.y + DIRS[d].y)]; if (m >= 0 && m < bestV) { bestV = m; bestD = d; } }
      return bestD;
    }
    const fwd = opts.filter(d => d !== back && tileAt(g, v.x + DIRS[d].x, v.y + DIRS[d].y) !== '-');
    const choices = fwd.length ? fwd : opts;
    if (v.scared || rng() < tune.wander_chance) return choices[Math.floor(rng() * choices.length)];
    const t = vegTarget(v);
    let bestD = choices[0], bestV = 1e9;
    for (const d of choices) { const nx = v.x + DIRS[d].x, ny = v.y + DIRS[d].y, dd = (nx - t.x) ** 2 + (ny - t.y) ** 2; if (dd < bestV) { bestV = dd; bestD = d; } }
    return bestD;
  }
  /** A new pizza to build: pizza_size different ingredients, picked with the seeded rng. */
  /** How many of one ingredient are still lying in the maze. */
  function leftInMaze(id) {
    if (!state.grid) return 99;
    let n = 0; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (state.grid[y][x] === '.' && dotIng(x, y) === id) n++;
    return n;
  }
  /** A new pizza: a few ingredients, each needed several times, picked among those still in the maze. */
  function newOrder() {
    const need = Math.round(tune.ingredient_count);
    let pool = ING.map(g => g.id);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const plenty = pool.filter(id => leftInMaze(id) >= need);
    if (plenty.length >= Math.round(tune.pizza_size)) pool = plenty.concat(pool.filter(id => !plenty.includes(id)));
    state.order = pool.slice(0, Math.round(tune.pizza_size)); state.got = state.order.map(() => false); state.have = state.order.map(() => 0); state.need = need; state.orderT = 0;
  }
  /** Where an ingredient of the order lands in "Tu pizza", in maze space. */
  function orderSpot(i) { return PORTRAIT ? toMaze(230 + i * Math.min(92, 420 / state.order.length), 856) : toMaze(130, 184); }
  /**
   * Pumo ate an ingredient: if the pizza needs it, it counts (all at once when `whole`, the big one).
   * Returns true when it counted.
   */
  function collect(id, tx, ty, whole) {
    const i = state.order.findIndex((o, k) => o === id && !state.got[k]);
    if (i < 0) return false;
    const name = ING.find(g => g.id === id).name;
    state.have[i] = whole ? state.need : state.have[i] + 1;
    const tgt = orderSpot(i);
    state.fx.push({ k: 'fly', id, x0: fxPx(tx), y0: fxPx(ty), x1: tgt.x, y1: tgt.y, t: 0, life: whole ? 0.75 : 0.6, s0: TS * (whole ? 1.8 : 1.1), s1: TS * 1.1, spin: 0, flips: whole ? 3 : 2, arc: whole ? 120 : 70, fade: false });
    fxRing(fxPx(tx), fxPx(ty), '#ffd54a', 50, 0.45, 4);
    if (state.have[i] >= state.need) {
      state.got[i] = true; addScore(tune.score_ingredient); popup(tx, ty, `¡${name} listo!`, '#5dff9e'); sfx.select(); sfx.giggle(0.05);
      fxStars(fxPx(tx), fxPx(ty), 10, 200); state.orderFlash = { i, t: 0 };
    } else popup(tx, ty, `${name} ${state.have[i]}/${state.need}`, '#ffd54a');
    if (state.got.every(Boolean)) {
      const pts = tune.score_pizza * state.level; addScore(pts); state.pizzasDone++; coins += 10;
      persist();
      banner('¡Pizza completa!', `+${fmt(pts)} puntos · ¡a por otra!`, 2.2, '#ffd54a'); sfx.jingle(); newOrder();
      fxConfetti(120); fxShake(0.4); state.flash = 0.6; state.fx.push({ k: 'big', x: COLS * TS / 2, y: ROWS * TS / 2, t: 0, life: 1.6 });
    }
    return true;
  }
  /** Puts one ingredient on an open tile away from Pumo; most of the time one the pizza still needs. */
  function spawnIngredient() {
    const p = state.pumo, spots = [];
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      const c = state.grid[y][x];
      if (c === '#' || c === 'K' || c === '-') continue;
      if (Math.abs(x - p.x) + Math.abs(y - p.y) < 7) continue;
      if (Math.abs(x - HOME.x) <= 3 && Math.abs(y - HOME.y) <= 2) continue;
      spots.push({ x, y });
    }
    if (!spots.length) return;
    const spot = spots[Math.floor(rng() * spots.length)];
    const missing = state.order.filter((id, i) => !state.got[i]);
    const id = missing.length && rng() < tune.ingredient_needed_chance ? missing[Math.floor(rng() * missing.length)] : ING[Math.floor(rng() * ING.length)].id;
    state.item = { id, x: spot.x, y: spot.y, t: 0 };
  }
  function updateIngredients(dt) {
    const p = state.pumo, it = state.item;
    state.orderT += dt;
    if (!it) { state.itemWait -= dt; if (state.itemWait <= 0) spawnIngredient(); return; }
    it.t += dt;
    if (Math.round(p.x) === it.x && Math.round(p.y) === it.y) {
      const name = ING.find(g => g.id === it.id).name;
      state.item = null; state.itemWait = tune.ingredient_gap;
      const ipx = fxPx(it.x), ipy = fxPx(it.y), col = ING_COL[it.id];
      fxRing(ipx, ipy, col, 90, 0.55, 6); fxBurst(ipx, ipy, col, 22, 300, 0.8, 4); fxStars(ipx, ipy, 8, 200); fxShake(0.15); state.gulp = 1;
      if (collect(it.id, it.x, it.y, true)) { /* counted, flying to the pizza */
      } else { state.fx.push({ k: 'fly', id: it.id, x0: ipx, y0: ipy, x1: fxPx(p.x), y1: fxPx(p.y), t: 0, life: 0.3, s0: TS * 1.6, s1: TS * 0.4, spin: 3, flips: 2, arc: 20, fade: true }); addScore(tune.score_ingredient_extra); popup(it.x, it.y, `${name} +${tune.score_ingredient_extra}`, '#c9a8ff'); sfx.select(); }
      return;
    }
    if (it.t >= tune.ingredient_life) { state.item = null; state.itemWait = tune.ingredient_gap; }
  }
  /** "Tu pizza": the order, with each ingredient lit once Pumo has it. */
  function drawOrder() {
    const P = PORTRAIT, n = state.order.length, need = state.need || 1, of = state.orderFlash;
    const lit = i => of && of.i === i && of.t < 0.8 ? 1 - of.t / 0.8 : 0;
    if (P) {
      const b = { x: 10, y: 826, w: 800, h: 60 }; neonPill(b, '#ffb400', 'rgba(40,14,100,0.92)', 22);
      pm('pizza_entera', b.x + 34, b.y + 30, 46); text('TU PIZZA', b.x + 66, b.y + 31, 19, '#ffd54a', 'left');
      const x0 = b.x + 220, gap = Math.min(92, 420 / n);
      state.order.forEach((id, i) => {
        const x = x0 + i * gap; if (lit(i)) { ctx.save(); ctx.globalAlpha = lit(i); ctx.drawImage(needGlow, x - 34, b.y - 4, 68, 68); ctx.restore(); }
        slot(id, state.got[i], x, b.y + 24, 38);
        text(state.got[i] ? 'listo' : `${state.have[i]}/${need}`, x, b.y + 50, 13, state.got[i] ? '#5dff9e' : '#ffd54a');
      });
      text(`Pizzas: ${state.pizzasDone}`, b.x + b.w - 20, b.y + 31, 20, '#fff', 'right');
      return;
    }
    const b = { x: 14, y: 80, w: 232, h: 400 }; neonPill(b, '#ffb400', 'rgba(40,14,100,0.92)', 24);
    text('TU PIZZA', b.x + b.w / 2, b.y + 26, 22, '#ffd54a');
    const pcx = b.x + b.w / 2, pcy = b.y + 104;
    ctx.save(); ctx.shadowColor = 'rgba(255,170,40,0.5)'; ctx.shadowBlur = 18; pm('pizza_entera', pcx, pcy, 128); ctx.restore();
    // each piece collected sits on the pizza
    state.order.forEach((id, i) => { for (let k = 0; k < state.have[i]; k++) { const a = (i * need + k) / (n * need) * Math.PI * 2 - Math.PI / 2, r = 26 + (k % 2) * 12; pm('ing_' + id, pcx + Math.cos(a) * r, pcy + Math.sin(a) * r, 26); } });
    text('Come los que brillan', b.x + b.w / 2, b.y + 184, 15, '#ffe58a');
    state.order.forEach((id, i) => {
      const step = Math.min(38, 150 / n), y = b.y + 222 + i * step + (4 - Math.min(4, n)) * step / 2, got = state.got[i];
      if (lit(i)) roundBox({ x: b.x + 8, y: y - 16, w: b.w - 16, h: 32 }, 16, `rgba(93,255,158,${0.35 * lit(i)})`);
      ctx.save(); ctx.globalAlpha = got ? 1 : 0.9; pm('ing_' + id, b.x + 32, y, 30); ctx.restore();
      text(ING.find(g => g.id === id).name, b.x + 54, y, 16, got ? '#5dff9e' : '#fff', 'left');
      // a bar of pips: one per piece needed
      const pg = Math.min(15, 70 / need); for (let k = 0; k < need; k++) circ(b.x + b.w - 20 - (need - 1 - k) * pg, y, Math.min(6, pg * 0.4), k < state.have[i] ? (got ? '#5dff9e' : '#ffd54a') : 'rgba(255,255,255,0.2)');
    });
    text(`Pizzas hechas: ${state.pizzasDone}`, b.x + b.w / 2, b.y + b.h - 22, 17, '#fff');
  }
  function slot(id, got, x, y, sz) {
    ctx.save(); ctx.globalAlpha = got ? 1 : 0.5; pm('ing_' + id, x, y, sz); ctx.restore();
    if (got) { circ(x + sz * 0.38, y + sz * 0.34, sz * 0.2, '#14c060'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(x + sz * 0.29, y + sz * 0.34); ctx.lineTo(x + sz * 0.36, y + sz * 0.41); ctx.lineTo(x + sz * 0.48, y + sz * 0.27); ctx.stroke(); }
  }
  function popup(x, y, s, c = '#fff') { const near = state.popups.filter(u => u.t < 0.6 && Math.abs(u.x - x) < 3 && Math.abs(u.y - y) < 2).length; state.popups.push({ x, y: y - near * 0.9, s, c, t: 0 }); }
  function addScore(n) {
    state.score += n;
    if (state.score >= state.nextLife) { state.lives++; state.nextLife += tune.extra_life_score; sfx.extraLife(); popup(START.x, START.y - 1, '¡Vida extra!', GREEN); }
    if (state.score > best) { best = state.score; persist(); }
  }
  function eatTile() {
    const p = state.pumo, x = Math.round(p.x), y = Math.round(p.y);
    if (Math.abs(p.x - x) > 0.35 || Math.abs(p.y - y) > 0.35) return;
    const t = tileAt(state.grid, x, y);
    if (t !== '.' && t !== 'o') return;
    state.grid[y][x] = ' '; state.left--;
    p.chompT = 0.18;
    if (t === '.') {
      addScore(tune.score_slice); state.slicesEaten++; coins++; persist();
      sfx.nam(state.combo); state.combo++; state.comboT = tune.combo_reset;
      const id = dotIng(x, y), px = fxPx(x), py = fxPx(y);
      if (!collect(id, x, y, false)) state.fx.push({ k: 'fly', id, x0: px, y0: py - 4, x1: fxPx(p.x), y1: fxPx(p.y), t: 0, life: 0.22, s0: TS * 0.95, s1: TS * 0.3, spin: 2, flips: 1, arc: 10, fade: true });
      fxBurst(px, py, ING_COL[id], 6, 140, 0.45, 2.6); fxRing(px, py, ING_COL[id], 26, 0.3, 3); state.gulp = 1;
      if (state.combo % 10 === 0) { popup(x, y - 1, `¡Combo x${state.combo}!`, '#5dff9e'); fxStars(px, py, 8, 160); }
    } else {
      addScore(tune.score_giant); sfx.burp(); state.power = powerTime(); state.chain = 0;
      banner('¡PIZZA PICANTE!', '¡Ahora tú atrapas a las verduras!', 2.2, '#ff7a1a');
      for (let i = 0; i < 14; i++) state.crumbs.push({ x, y, vx: (rng() - 0.5) * 8, vy: (rng() - 0.5) * 8 - 2, t: 0 });
      fxRing(fxPx(x), fxPx(y), '#ff9a1a', 140, 0.6, 8); fxRing(fxPx(x), fxPx(y), '#ffd54a', 90, 0.45, 5); fxBurst(fxPx(x), fxPx(y), '#ffb02a', 26, 320, 0.8, 4); fxShake(0.35); state.flash = 0.35;
      for (const v of state.veg) if (v.st === 'active' || v.st === 'leaving' || v.st === 'home') { if (v.st === 'active' && !v.scared) v.dir = (v.dir + 2) % 4; v.scared = true; }
      events.push({ type: 'power', t: state.t });
    }
    if (state.left <= 0) { state.phase = 'cleared'; state.phaseT = 0; sfx.fanfare(); fxConfetti(140); fxShake(0.3); events.push({ type: 'cleared', level: state.level }); }
  }
  function centreSnapReverse(p) { // Pumo may turn around at any moment
    if (p.want === (p.dir + 2) % 4 && p.moving) p.dir = p.want;
  }
  function collide() {
    const p = state.pumo, R = tune.hit_radius;
    for (const v of state.veg) {
      if (v.st !== 'active' && v.st !== 'leaving') continue;
      const near = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by) < R;
      if (!(near(p.x, p.y, v.x, v.y) || near(p.px, p.py, v.x, v.y) || near(p.x, p.y, v.px, v.py))) continue;
      if (v.scared) {
        v.scared = false; v.st = 'eyes'; state.chain++; state.vegEaten++;
        const pts = tune.score_veg * Math.pow(2, state.chain - 1); addScore(pts);
        popup(v.x, v.y, String(pts), '#ff9df0'); sfx.boing(state.chain - 1);
        fxStars(fxPx(v.x), fxPx(v.y), 10, 220); fxRing(fxPx(v.x), fxPx(v.y), '#ff9df0', 70, 0.5, 6); fxBurst(fxPx(v.x), fxPx(v.y), '#5dff9e', 14, 260, 0.6, 3.5); fxShake(0.2);
        events.push({ type: 'veg', kind: v.kind });
      } else {
        state.phase = 'dying'; state.phaseT = 0; sfx.oops(); fxShake(0.5); fxBurst(fxPx(p.x), fxPx(p.y), '#c06bff', 20, 260, 0.7, 4); events.push({ type: 'death', by: v.kind });
        return;
      }
    }
  }
  function updateGame(dt) {
    const p = state.pumo;
    for (const code in KEYDIR) if (pressed(code) || down.has(code)) p.want = KEYDIR[code];
    centreSnapReverse(p);
    p.px = p.x; p.py = p.y;
    state.turbo = Math.max(0, (state.turbo || 0) - dt); state.turboCd = Math.max(0, (state.turboCd || 0) - dt);
    travel(p, pumoSpeed() * (state.turbo > 0 ? tune.turbo_mult : 1) * dt, pumoChoose, () => false);
    state.trailT = (state.trailT || 0) + dt; if (state.trailT > 0.035) { state.trailT = 0; state.trail = (state.trail || []).concat({ x: p.x, y: p.y }).slice(-6); }
    if (state.turbo > 0 && fxRand() < 0.5) state.fx.push({ k: 'star', x: fxPx(p.x) + (fxRand() - 0.5) * 20, y: fxPx(p.y) + (fxRand() - 0.5) * 20, vx: 0, vy: -30, t: 0, life: 0.45, r: 2.5 });
    p.chompT = Math.max(0, p.chompT - dt); state.gulp = Math.max(0, (state.gulp || 0) - dt * 4);
    p.chomp = p.chompT > 0 ? Math.abs(Math.sin(p.chompT * 35)) : (p.moving ? 0.25 + 0.25 * Math.sin(state.t * 14) : 0.1);
    eatTile();
    if (state.phase !== 'go') return;
    updateIngredients(dt);
    state.comboT -= dt; if (state.comboT <= 0) state.combo = 0;
    if (state.power > 0) { state.power -= dt; if (state.power <= 0) { state.power = 0; for (const v of state.veg) v.scared = false; } }
    else {
      state.modeT += dt;
      const len = state.mode === 'calm' ? tune.calm_time : tune.chase_time;
      if (state.modeT >= len) { state.modeT = 0; state.mode = state.mode === 'calm' ? 'chase' : 'calm'; for (const v of state.veg) if (v.st === 'active') v.dir = (v.dir + 2) % 4; }
    }
    for (const v of state.veg) {
      v.px = v.x; v.py = v.y;
      if (v.st === 'home') {
        v.y = HOME.y + Math.sin(state.t * 5 + v.i) * 0.25;
        if (state.lifeT >= v.release) { v.st = 'leaving'; v.y = HOME.y; v.x = Math.round(v.x); sfx.grr(); }
        continue;
      }
      travel(v, vegSpeed(v) * dt, vegChoose, e => e.st !== 'active');
    }
    collide();
  }
  function updateBits(dt) {
    if (state.banner) { state.banner.t += dt; if (state.banner.t > state.banner.dur) state.banner = null; }
    for (const u of state.popups) u.t += dt;
    state.popups = state.popups.filter(u => u.t < 1);
    for (const c of state.crumbs) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 14 * dt; }
    state.crumbs = state.crumbs.filter(c => c.t < 0.8);
  }

  function roundBox(b, r, fill, stroke, lw = 4) {
    ctx.fillStyle = fill; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, r); else ctx.rect(b.x, b.y, b.w, b.h);
    ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }
  /** A soft white card with a pink shadow. */
  function card(b, r = 24, a = 0.94) {
    ctx.save(); ctx.shadowColor = 'rgba(40,34,70,0.22)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
    roundBox(b, r, `rgba(255,255,255,${a})`); ctx.restore();
  }
  /** Brand buttons: the chosen one glossy red, the other white with a red rim. */
  function button(b, label, sub, on) {
    ctx.save(); ctx.shadowColor = on ? 'rgba(227,23,62,0.4)' : 'rgba(40,34,70,0.18)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
    if (on) { const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, '#ff4a5c'); g.addColorStop(1, '#cc0c2c'); roundBox(b, b.h / 2, g); }
    else roundBox(b, b.h / 2, 'rgba(40,14,100,0.92)');
    ctx.restore();
    if (on) { ctx.save(); ctx.globalAlpha = 0.35; roundBox({ x: b.x + b.h * 0.3, y: b.y + 5, w: b.w - b.h * 0.6, h: b.h * 0.36 }, b.h * 0.18, '#ffffff'); ctx.restore(); }
    else { ctx.save(); ctx.shadowColor = '#b04bff'; ctx.shadowBlur = 12; roundBox(b, b.h / 2, 'rgba(0,0,0,0)', '#a86bff', 2.5); ctx.restore(); }
    text(label, b.x + b.w / 2, b.y + b.h * (sub ? 0.38 : 0.5), Math.round(b.h * 0.34), '#fff');
    if (sub) text(sub, b.x + b.w / 2, b.y + b.h * 0.74, Math.round(b.h * 0.19), on ? 'rgba(255,255,255,0.9)' : 'rgba(230,215,255,0.85)');
  }
  /** Round icon buttons for pause and sound, drawn (no font symbols). */
  function iconButton(b, kind) {
    ctx.save(); ctx.shadowColor = 'rgba(40,34,70,0.22)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    roundBox(b, b.w / 2, '#ffffff'); ctx.restore();
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, k = b.w / 92;
    ctx.fillStyle = RED;
    if (kind === 'pause') { roundBox({ x: cx - 13 * k, y: cy - 16 * k, w: 9 * k, h: 32 * k }, 3 * k, RED); roundBox({ x: cx + 4 * k, y: cy - 16 * k, w: 9 * k, h: 32 * k }, 3 * k, RED); return; }
    ctx.beginPath(); ctx.moveTo(cx - 19 * k, cy - 7 * k); ctx.lineTo(cx - 10 * k, cy - 7 * k); ctx.lineTo(cx + 1 * k, cy - 17 * k);
    ctx.lineTo(cx + 1 * k, cy + 17 * k); ctx.lineTo(cx - 10 * k, cy + 7 * k); ctx.lineTo(cx - 19 * k, cy + 7 * k); ctx.fill();
    ctx.strokeStyle = muted ? INK2 : RED; ctx.lineWidth = 4 * k; ctx.lineCap = 'round'; ctx.beginPath();
    if (muted) { ctx.moveTo(cx + 8 * k, cy - 8 * k); ctx.lineTo(cx + 21 * k, cy + 8 * k); ctx.moveTo(cx + 21 * k, cy - 8 * k); ctx.lineTo(cx + 8 * k, cy + 8 * k); }
    else { ctx.arc(cx + 3 * k, cy, 9 * k, -0.9, 0.9); ctx.moveTo(cx + 3 * k + 16 * k * Math.cos(-0.9), cy + 16 * k * Math.sin(-0.9)); ctx.arc(cx + 3 * k, cy, 16 * k, -0.9, 0.9); }
    ctx.stroke();
  }
  // ---- The asset pack's characters inside the game (drawn figures stay as a fallback) ----
  const SPRITE = { pumo: 'purple_hero', broccoli: 'broccoli', carrot: 'carrot', eggplant: 'eggplant', cauliflower: 'cauliflower', slice: 'pizza_slice_small', giant: 'pizza_whole_top' };
  const art = k => HOME_ART[SPRITE[k] || k];
  const tints = {};
  /** The sprite washed with a colour (scared veggies), made once per colour. */
  function tinted(k, col) {
    const key = k + col; if (tints[key]) return tints[key];
    const a = art(k); if (!a || !a.ready) return null;
    const c = document.createElement('canvas'); c.width = a.img.width; c.height = a.img.height;
    const g = c.getContext('2d'); g.drawImage(a.img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
    return (tints[key] = c);
  }
  function blit(img, x, y, w, flip = false, rot = 0, sy = 1) {
    const h = w * img.height / img.width;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(flip ? -1 : 1, sy); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
  }
  /** Pumo, the purple hero: bounces as he runs, squashes as he chomps, faces where he goes. */
  function heroAt(x, y, w, dir, t, chomp, spin = 0) {
    const a = art('pumo'); if (!a || !a.ready) { drawPumo(x, y, w / 40, dir, t, chomp, spin); return; }
    const bob = Math.abs(Math.sin(t * 14)) * w * 0.05;
    blit(a.img, x, y - bob, w * (1 + chomp * 0.08), dir === 1, spin + (dir === 0 ? -0.15 : dir === 2 ? 0.15 : 0), 1 - chomp * 0.08);
  }
  /** A veggie: its sprite waddling, washed queasy green when scared (chili red as the power ends), a steam puff when eaten. */
  function veggieAt(kind, x, y, w, dir, t, mode = 'normal', flash = false) {
    const a = art(kind);
    if (mode === 'eyes' || !a || !a.ready) { drawVeggie(kind, x, y, w / 30, dir, t, mode, flash); return; }
    const wad = Math.sin(t * 12) * 0.08;
    if (mode === 'scared') {
      const img = tinted(kind, flash ? 'rgba(255,70,70,0.55)' : 'rgba(190,230,170,0.62)') || a.img;
      blit(img, x + Math.sin(t * 50) * 1.2, y, w * 0.92, dir === 1, wad);
      ell(x + w * 0.38, y - w * 0.3, w * 0.06, w * 0.09, '#8fd3ff');
      return;
    }
    blit(a.img, x, y, w, dir === 1, wad);
  }
  function sliceAt(x, y, t, i, w = 18) {
    const a = art('slice'); if (!a || !a.ready) { drawSlice(x, y, t, i); return; }
    blit(a.img, x, y, w, i % 2 === 1, (i % 4) * 0.5 - 0.7 + Math.sin(t * 3 + i) * 0.08);
  }
  function giantAt(x, y, t, w = 30) {
    const a = art('giant'); if (!a || !a.ready) { drawGiant(x, y, t, w / 26); return; }
    blit(a.img, x, y, w * (1 + Math.sin(t * 8) * 0.08), false, Math.sin(t * 2) * 0.15);
  }
  /** A rounded pill with a glowing rim, the game screen's basic shape. */
  function neonPill(b, rim = '#b04bff', fill = null, r = null) {
    r = r == null ? b.h / 2 : r;
    ctx.save(); ctx.shadowColor = rim; ctx.shadowBlur = 14;
    let f = fill; if (!f) { f = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); f.addColorStop(0, 'rgba(58,22,130,0.92)'); f.addColorStop(1, 'rgba(32,10,86,0.92)'); }
    roundBox(b, r, f, rim, 2.5); ctx.restore();
  }
  function iconAt(k, x, y, size, col) {
    ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24); ctx.fillStyle = col; ctx.fill(new Path2D(ICON[k])); ctx.restore();
  }
  function heart(x, y, s, on = true) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 32, s / 32);
    ctx.beginPath(); ctx.moveTo(0, 13); ctx.bezierCurveTo(-5, 9, -16, 3, -16, -5); ctx.bezierCurveTo(-16, -12, -10, -15, -6, -15);
    ctx.bezierCurveTo(-3, -15, -1, -13, 0, -10); ctx.bezierCurveTo(1, -13, 3, -15, 6, -15); ctx.bezierCurveTo(10, -15, 16, -12, 16, -5); ctx.bezierCurveTo(16, 3, 5, 9, 0, 13);
    if (on) { const g = ctx.createLinearGradient(0, -15, 0, 13); g.addColorStop(0, '#ff6a7c'); g.addColorStop(1, '#d40c2c'); ctx.shadowColor = 'rgba(255,40,80,0.6)'; ctx.shadowBlur = 8; ctx.fillStyle = g; }
    else ctx.fillStyle = 'rgba(140,110,200,0.35)';
    ctx.fill(); ctx.shadowBlur = 0;
    if (on) ell(-7, -8, 4, 2.6, 'rgba(255,255,255,0.65)', -0.6);
    ctx.restore();
  }
  const fmt = n => Math.round(n).toLocaleString('en-US');
  /** Night-sky purple behind the game, over the whole window, with the top bar's strip. */
  function drawNeonBg(strip = true) {
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.hypot(W, H) * 0.6);
    g.addColorStop(0, '#2b1275'); g.addColorStop(0.6, '#170b4a'); g.addColorStop(1, '#0b0726');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.06; ctx.fillStyle = '#9f7bff';
    for (let i = -2; i < 8; i++) { ctx.beginPath(); const x = i * W / 5; ctx.moveTo(x, H); ctx.lineTo(x + 60, H); ctx.lineTo(x + 260, 0); ctx.lineTo(x + 200, 0); ctx.fill(); }
    ctx.restore();
    if (!strip) return;
    const top = VIEW_OY + (UI.top || 58), tg = ctx.createLinearGradient(0, 0, 0, top);
    tg.addColorStop(0, '#3a1488'); tg.addColorStop(1, '#260c66');
    ctx.fillStyle = tg; ctx.fillRect(0, 0, W, top);
    ctx.save(); ctx.shadowColor = '#9b5cff'; ctx.shadowBlur = 12; ctx.fillStyle = '#7a45ff'; ctx.fillRect(0, top - 2, W, 2); ctx.restore();
    const bot = ctx.createLinearGradient(0, H - 26, 0, H); bot.addColorStop(0, 'rgba(160,90,255,0)'); bot.addColorStop(1, 'rgba(160,90,255,0.35)');
    ctx.fillStyle = bot; ctx.fillRect(0, H - 26, W, 26);
  }
  /** The PUMOCMAN title: white letters, purple outline, a pink-rimmed pill behind. */
  function drawGameTitle(cx, cy, size) {
    ctx.font = `900 ${size}px ${FONT}`; const tw = ctx.measureText('PUMOCMAN').width;
    neonPill({ x: cx - tw / 2 - 26, y: cy - size * 0.78, w: tw + 52, h: size * 1.56 }, '#ff5fe0', null);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.26; ctx.strokeStyle = '#4a0fa8'; ctx.strokeText('PUMOCMAN', cx, cy + 2);
    const g = ctx.createLinearGradient(0, cy - size / 2, 0, cy + size / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f0c8ff');
    ctx.fillStyle = g; ctx.fillText('PUMOCMAN', cx, cy + 2);
  }
  function drawTopBar() {
    const P = PORTRAIT, h = UI.top, cy = h / 2;
    if (!P) { drawSideBar(); return; }
    const em = HOME_ART.emblem; if (em.ready) blit(em.img, 38, cy, P ? 40 : 44);
    text('PUMO', P ? 66 : 70, cy - 8, P ? 24 : 27, '#fff', 'left');
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(P ? 66 : 70, cy + 13, 8, 2); ctx.fillRect(P ? 128 : 136, cy + 13, 8, 2);
    text('GAMES', P ? 101 : 103, cy + 14, 11, '#fff');
    if (!P) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(184, 12, 1.5, h - 24);
      for (const n of UI.nav) { iconAt(n.icon, n.x + n.w / 2, n.y + 18, 24, '#fff'); text(n.label, n.x + n.w / 2, n.y + 42, 14, '#fff'); }
    }
    drawGameTitle(P ? 410 : 640, cy, P ? 30 : 34);
    // level and progress (landscape), pizza coins, the player
    const done = state.total ? 1 - state.left / state.total : 0;
    if (!P) {
      const lb = { x: 806, y: 10, w: 200, h: 38 }; neonPill(lb, '#8f5bff');
      iconAt('star', lb.x + 22, lb.y + 19, 22, '#ffd54a'); text(`Nivel ${state.level}`, lb.x + 40, lb.y + 13, 15, '#fff', 'left');
      roundBox({ x: lb.x + 40, y: lb.y + 24, w: 144, h: 7 }, 3.5, 'rgba(255,255,255,0.18)');
      roundBox({ x: lb.x + 40, y: lb.y + 24, w: Math.max(7, 144 * done), h: 7 }, 3.5, '#ffd54a');
    }
    const cb = P ? { x: 568, y: 12, w: 170, h: 40 } : { x: 1018, y: 10, w: 190, h: 38 };
    neonPill(cb, '#8f5bff');
    const sl = HOME_ART.pizza_slice_left; if (sl.ready) blit(sl.img, cb.x + 30, cb.y + cb.h / 2, 40);
    text(fmt(coins), cb.x + 58, cb.y + cb.h / 2, 19, '#fff', 'left');
    const av = { x: P ? 780 : 1244, y: cy }; UI.avatar = av;
    ctx.save(); ctx.shadowColor = '#b06bff'; ctx.shadowBlur = 12;
    const ag = ctx.createLinearGradient(0, av.y - 22, 0, av.y + 22); ag.addColorStop(0, '#9b4dff'); ag.addColorStop(1, '#5f1fc2');
    circ(av.x, av.y, 22, ag); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(av.x, av.y, 22, 0, Math.PI * 2); ctx.stroke();
    iconAt('trophy', av.x, av.y, 24, '#ffd54a');
  }
  /** Landscape: the coins sit with the hearts; the right side shows the record and opens the ranking. */
  function drawSideBar() {
    const cb = UI.coins; neonPill(cb, '#8f5bff');
    const sl = HOME_ART.pizza_slice_left; if (sl.ready) blit(sl.img, cb.x + 26, cb.y + cb.h / 2, 36);
    text(fmt(coins), cb.x + 50, cb.y + cb.h / 2 + 1, 19, '#fff', 'left');
    const rb = UI.rankBox; neonPill(rb, '#ffb400', 'rgba(40,14,100,0.92)', 24);
    iconAt('trophy', rb.x + 40, rb.y + 44, 40, '#ffc61a');
    text('RÉCORD', rb.x + 70, rb.y + 30, 15, '#ffd54a', 'left'); text(fmt(Math.max(best, state.score)), rb.x + 70, rb.y + 56, 28, '#fff', 'left');
    roundBox({ x: rb.x + 16, y: rb.y + 80, w: rb.w - 32, h: 28 }, 14, 'rgba(255,255,255,0.12)');
    text('Ver ranking', rb.x + rb.w / 2, rb.y + 95, 15, '#fff');
    UI.avatar = null;
  }
  /** Keyboard players see the keys where the pad would be. */
  function drawKeyHelp() {
    const b = { x: 14, y: 494, w: 232, h: 196 }; neonPill(b, '#7d4dff', 'rgba(40,14,100,0.85)', 22);
    text('CONTROLES', b.x + b.w / 2, b.y + 24, 15, '#c9a8ff');
    [['\u2190\u2191\u2192\u2193', 'Mover'], ['Espacio', 'Turbo'], ['P', 'Pausa'], ['M', 'Sonido']].forEach(([k, l], i) => {
      const y = b.y + 60 + i * 36; keycap(b.x + 66, y, k.length > 2 ? 92 : 34, k, k === 'Espacio' ? 13 : 18); text(l, b.x + 126, y, 17, '#fff', 'left');
    });
  }
  function drawHud() {
    const P = PORTRAIT;
    // pause
    const pb = UI.pause;
    ctx.save(); ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 14;
    const pg = ctx.createLinearGradient(0, pb.y, 0, pb.y + pb.h); pg.addColorStop(0, '#a04dff'); pg.addColorStop(1, '#5d16c8');
    roundBox(pb, 16, pg, '#ff8af0', 2.5); ctx.restore();
    roundBox({ x: pb.x + pb.w / 2 - 11, y: pb.y + 14, w: 8, h: pb.h - 28 }, 3, '#fff'); roundBox({ x: pb.x + pb.w / 2 + 3, y: pb.y + 14, w: 8, h: pb.h - 28 }, 3, '#fff');
    // hearts
    const n = Math.max(state.lives, kids() ? tune.kids_lives : tune.normal_lives), hs = P ? 34 : 36, gap = P ? 38 : 44;
    const hb = { x: UI.hearts.x, y: UI.hearts.y, w: 24 + n * gap, h: UI.hearts.h }; neonPill(hb, '#7d4dff');
    for (let i = 0; i < n; i++) heart(hb.x + 12 + gap / 2 + i * gap, hb.y + hb.h / 2 + 1, hs, i < state.lives);
    // sound, just after the hearts
    const mb = UI.mute; mb.x = hb.x + hb.w + 10; if (UI.coins) UI.coins.x = mb.x + mb.w + 10;
    neonPill(mb, '#7d4dff'); const k = mb.w / 92, cx = mb.x + mb.w / 2 - 3, cy = mb.y + mb.h / 2;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx - 19 * k, cy - 7 * k); ctx.lineTo(cx - 10 * k, cy - 7 * k); ctx.lineTo(cx + 1 * k, cy - 17 * k);
    ctx.lineTo(cx + 1 * k, cy + 17 * k); ctx.lineTo(cx - 10 * k, cy + 7 * k); ctx.lineTo(cx - 19 * k, cy + 7 * k); ctx.fill();
    ctx.strokeStyle = muted ? '#ff7a9a' : '#fff'; ctx.lineWidth = 3.5 * k; ctx.lineCap = 'round'; ctx.beginPath();
    if (muted) { ctx.moveTo(cx + 8 * k, cy - 8 * k); ctx.lineTo(cx + 21 * k, cy + 8 * k); ctx.moveTo(cx + 21 * k, cy - 8 * k); ctx.lineTo(cx + 8 * k, cy + 8 * k); }
    else { ctx.arc(cx + 3 * k, cy, 9 * k, -0.9, 0.9); ctx.moveTo(cx + 3 * k + 16 * k * Math.cos(-0.9), cy + 16 * k * Math.sin(-0.9)); ctx.arc(cx + 3 * k, cy, 16 * k, -0.9, 0.9); }
    ctx.stroke();
    // level
    const lv = UI.level; neonPill(lv, '#ff5fe0'); text(`NIVEL ${state.level}`, lv.x + lv.w / 2, lv.y + lv.h / 2 + 1, P ? 22 : 26, '#fff');
    // score
    const sc = UI.score; neonPill(sc, '#7d4dff');
    text('PUNTAJE', sc.x + 18, sc.y + sc.h / 2 + 1, P ? 15 : 18, '#fff', 'left');
    text(fmt(state.score), sc.x + sc.w - 18, sc.y + sc.h / 2 + 1, P ? 26 : 32, '#ffd54a', 'right');
    // pizzas eaten out of the maze's total
    const ct = UI.count; neonPill(ct, '#7d4dff');
    const eaten = (state.total || 0) - state.left, rcx = ct.x + 24, rcy = ct.y + ct.h / 2, rr = ct.h * 0.3;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(rcx, rcy, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#5dff9e'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(rcx, rcy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (state.total ? eaten / state.total : 0)); ctx.stroke();
    text(`${eaten}/${state.total || 0}`, ct.x + ct.w - 12, ct.y + ct.h / 2 + 1, P ? 17 : 21, '#fff', 'right');
  }
  /** The big pad: a glass disc with four white arrows; the one Pumo is heading glows pink. */
  function drawDpad() {
    const d = UI.dpad, lit = dpadDir >= 0 ? dpadDir : (state.pumo ? state.pumo.want : -1);
    ctx.save(); ctx.shadowColor = 'rgba(190,140,255,0.8)'; ctx.shadowBlur = 20;
    const g = ctx.createRadialGradient(d.x, d.y - d.r * 0.3, d.r * 0.1, d.x, d.y, d.r);
    g.addColorStop(0, 'rgba(150,110,240,0.55)'); g.addColorStop(1, 'rgba(70,30,160,0.6)');
    circ(d.x, d.y, d.r, g); ctx.restore();
    ctx.strokeStyle = 'rgba(235,220,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82, 0, Math.PI * 2); ctx.stroke();
    DIRS.forEach((dir, i) => {
      const on = i === lit, bx = d.x + dir.x * d.r * 0.6, by = d.y + dir.y * d.r * 0.6, br = d.r * (on ? 0.2 : 0.17);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(dir.y, dir.x));
      if (on) { ctx.shadowColor = '#ff6fe8'; ctx.shadowBlur = 16; }
      ctx.fillStyle = on ? '#ffd0f6' : 'rgba(255,255,255,0.92)'; ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = br * 0.35;
      ctx.beginPath(); ctx.moveTo(br, 0); ctx.lineTo(-br * 0.6, -br * 0.95); ctx.lineTo(-br * 0.6, br * 0.95); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    });
  }
  /** The pizza button: turbo. A ring empties while it recharges; it pulses while Pumo zooms. */
  function drawTurbo() {
    const b = UI.turbo, t = state.t, on = state.turbo > 0, cd = state.turboCd > 0 ? state.turboCd / tune.turbo_cooldown : 0;
    const pulse = on ? 1 + Math.sin(t * 20) * 0.04 : 1;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(pulse, pulse);
    ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = on ? 34 : 22;
    const g = ctx.createRadialGradient(0, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
    g.addColorStop(0, '#c05bff'); g.addColorStop(1, '#5a10c0'); circ(0, 0, b.r, g);
    ctx.shadowBlur = 0; ctx.strokeStyle = '#ff8af0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 4; i++) { // speed streaks
      ctx.strokeStyle = `rgba(255,${190 - i * 20},60,${0.9 - i * 0.12})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const y = -b.r * 0.18 + i * b.r * 0.13, x0 = -b.r * 0.72 + i * 6; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + b.r * 0.42, y); ctx.stroke();
    }
    const sl = HOME_ART.pizza_slice_right; if (sl.ready) blit(sl.img, b.r * 0.14, 0, b.r * 1.15, false, -0.15);
    if (cd > 0) {
      ctx.fillStyle = 'rgba(20,8,50,0.55)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, b.r, -Math.PI / 2, -Math.PI / 2 + cd * Math.PI * 2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    text(state.turboCd > 0 && !on ? `${Math.ceil(state.turboCd)}` : 'TURBO', b.x, b.y + b.r + 18, 16, '#ffd0f6', 'center', '#2a0c6b');
  }
  function drawPowerBar(cx, y, w) {
    if (state.power <= 0) return false;
    const k = Math.min(1, state.power / powerTime());
    neonPill({ x: cx - w / 2 - 6, y: y - 6, w: w + 12, h: 32 }, '#ff7a1a');
    const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, '#ffb01a'); g.addColorStop(1, '#ff3b5c');
    roundBox({ x: cx - w / 2, y, w: Math.max(20, w * k), h: 20 }, 10, g);
    text('¡PICANTE! Atrapa verduras', cx, y + 46, 19, '#ffd54a', 'center', '#2a0c6b');
    return true;
  }
  /** A slim notice that slides in at the top of the maze, or at the bottom when Pumo is up there, so it never hides him. */
  function drawBanner() {
    const b = state.banner; if (!b) return;
    const inK = Math.min(1, b.t / 0.35), outK = clamp01((b.dur - b.t) / 0.3), p = state.pumo, low = !!p && p.y < ROWS / 2;
    ctx.font = `bold 17px ${FONT}`; const sw = b.sub ? ctx.measureText(b.sub).width : 0;
    ctx.font = `bold 26px ${FONT}`; const tw = ctx.measureText(b.s).width;
    const w = Math.min(COLS * TS - 40, Math.max(tw, sw) + 70), h = b.sub ? 68 : 46, cx = COLS * TS / 2, y0 = low ? ROWS * TS - h - 12 : 12;
    ctx.save(); ctx.globalAlpha = outK; ctx.translate(0, (1 - easeBack(inK)) * (low ? 70 : -70));
    neonPill({ x: cx - w / 2, y: y0, w, h }, b.c, 'rgba(26,10,72,0.9)', h / 2);
    text(b.s, cx, y0 + (b.sub ? 23 : h / 2 + 1), 26, b.c, 'center', '#1a0a48');
    if (b.sub) text(b.sub, cx, y0 + 50, 17, '#fff');
    ctx.restore();
  }
  /** Pumo's speed lines, longer and brighter in turbo. */
  function speedLines(x, y, dir, len, a) {
    const d = DIRS[dir]; if (!d) return;
    ctx.save(); ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const ox = -d.y * i * 9, oy = d.x * i * 9, sx = x - d.x * 14 + ox, sy = y - d.y * 14 + oy, ex = sx - d.x * len * (1 - Math.abs(i) * 0.3), ey = sy - d.y * len * (1 - Math.abs(i) * 0.3);
      const g = ctx.createLinearGradient(sx, sy, ex, ey); g.addColorStop(0, `rgba(255,220,250,${a})`); g.addColorStop(1, 'rgba(255,120,220,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 5 - Math.abs(i) * 1.5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    }
    ctx.restore();
  }
  function drawWorld() {
    const shk = (state.shake || 0) * 9, shx = Math.sin(state.t * 91) * shk, shy = Math.cos(state.t * 73) * shk;
    ctx.save(); ctx.translate(MAZE.x + shx, MAZE.y + shy); ctx.scale(MAZE.s, MAZE.s);
    // neon frame and the maze
    ctx.save(); ctx.shadowColor = '#3d7bff'; ctx.shadowBlur = 26; roundBox({ x: -10, y: -10, w: COLS * TS + 20, h: ROWS * TS + 20 }, 22, '#0e0b30', '#4f7dff', 3); ctx.restore();
    if (mazeArt) { const pd = mazeArt.pad || 0; ctx.drawImage(mazeArt, -pd, -pd, COLS * TS + pd * 2, ROWS * TS + pd * 2); }
    const g = state.grid, flashWalls = state.phase === 'cleared' && Math.floor(state.phaseT * 6) % 2;
    if (flashWalls) { ctx.fillStyle = 'rgba(160,200,255,0.25)'; ctx.fillRect(0, 0, COLS * TS, ROWS * TS); }
    const needSet = new Set(state.order.filter((id, k) => !state.got[k]));
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const t = g[y][x], cx = (x + 0.5) * TS, cy = (y + 0.5) * TS;
      if (t === '.') {
        const id = dotIng(x, y), spr = ing3d(id), want = needSet.has(id);
        if (spr) {
          const ph = x * 0.7 + y * 1.3, b = Math.sin(state.t * (want ? 5 : 3) + ph) * (want ? 2.6 : 1.4), s = TS * (want ? 1.12 : 0.85);
          if (want) ctx.drawImage(needGlow, cx - TS, cy - TS, TS * 2, TS * 2);
          else ctx.globalAlpha = 0.62;
          ctx.drawImage(spr, cx - s / 2, cy - s * 0.52 + b, s, s); ctx.globalAlpha = 1;
        }
        else ctx.drawImage(dotArt, cx - 15, cy - 15, 30, 30);
      }
      else if (t === 'o') { // a glowing pizza slice: the power-up
        const sl = HOME_ART.pizza_slice_left, k = 1 + Math.sin(state.t * 6 + x) * 0.08;
        ctx.save(); ctx.shadowColor = 'rgba(255,170,40,0.95)'; ctx.shadowBlur = 22;
        if (sl.ready) blit(sl.img, cx, cy, 40 * k, false, Math.sin(state.t * 2 + y) * 0.15); else giantAt(cx, cy, state.t);
        ctx.restore();
        for (let i = 0; i < 2; i++) { const a = state.t * 2 + i * 3, r = 20; sparkleStar(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 4 + Math.sin(state.t * 8 + i) * 1.5); }
      }
    }
    const it = state.item;
    if (it && !(it.t > tune.ingredient_life - 2 && Math.floor(it.t * 8) % 2)) {
      const cx = (it.x + 0.5) * TS, cy = (it.y + 0.5) * TS + Math.sin(state.t * 4) * 3, pop = easeBack(it.t / 0.4);
      const need = state.order.some((id, k) => id === it.id && !state.got[k]), glow = need ? '255,214,74' : '190,140,255';
      // a beam of light, a ring on the floor, the piece spinning like a coin
      const bm = ctx.createLinearGradient(0, cy - TS * 3, 0, cy + TS * 0.4); bm.addColorStop(0, `rgba(${glow},0)`); bm.addColorStop(1, `rgba(${glow},0.45)`);
      ctx.fillStyle = bm; ctx.beginPath(); ctx.moveTo(cx - TS * 0.35, cy - TS * 3); ctx.lineTo(cx + TS * 0.35, cy - TS * 3); ctx.lineTo(cx + TS * 0.75, cy + TS * 0.4); ctx.lineTo(cx - TS * 0.75, cy + TS * 0.4); ctx.fill();
      const rr = TS * (0.75 + Math.sin(state.t * 5) * 0.08);
      ctx.save(); ctx.strokeStyle = `rgba(${glow},0.9)`; ctx.lineWidth = 3; ctx.shadowColor = `rgb(${glow})`; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(cx, cy + TS * 0.42, rr, rr * 0.32, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      const spr = ing3d(it.id), sz = TS * 1.7 * pop;
      ctx.save(); ctx.translate(cx, cy - 6); ctx.scale(0.3 + 0.7 * Math.abs(Math.cos(state.t * 2.6)), 1); ctx.shadowColor = `rgb(${glow})`; ctx.shadowBlur = 18;
      if (spr) ctx.drawImage(spr, -sz / 2, -sz * 0.5, sz, sz); else pm('ing_' + it.id, 0, 0, TS * 1.2 * pop);
      ctx.restore();
      for (let i = 0; i < 3; i++) { const a = state.t * 2.4 + i * 2.1; sparkleStar(cx + Math.cos(a) * TS * 0.95, cy - 4 + Math.sin(a) * TS * 0.5, 3 + Math.sin(state.t * 9 + i) * 1.2); }
      if (need) text('¡Tu pizza!', cx, cy - TS * 1.55 + Math.sin(state.t * 4) * 2, 13, '#ffd54a', 'center', '#2a0c6b');
    }
    ctx.save(); ctx.beginPath(); ctx.rect(-6, -6, COLS * TS + 12, ROWS * TS + 12); ctx.clip();
    const sx = x => (x + 0.5) * TS, sy = y => (y + 0.5) * TS;
    if (state.phase !== 'dying' || state.phaseT < 0.4) for (const v of state.veg) {
      const mode = v.st === 'eyes' ? 'eyes' : v.scared ? 'scared' : 'normal';
      const flash = v.scared && state.power < 2 && Math.floor(state.power * 6) % 2 === 0;
      for (const wrap of [0, -COLS, COLS]) veggieAt(v.kind, sx(v.x + wrap), sy(v.y), TS * 1.45, v.dir, state.t + v.i, mode, flash);
    }
    const p = state.pumo;
    // turbo: afterimages of Pumo
    if (state.trail && state.turbo > 0) state.trail.forEach((q, i) => { ctx.save(); ctx.globalAlpha = 0.12 + i * 0.05; heroAt(sx(q.x), sy(q.y), TS * 1.4, p.dir, state.t, 0.2); ctx.restore(); });
    // giant-pizza power: a fiery aura
    if (state.power > 0 && state.phase !== 'dying') { const ar = TS * (1.25 + Math.sin(state.t * 12) * 0.1), ag = ctx.createRadialGradient(sx(p.x), sy(p.y), 0, sx(p.x), sy(p.y), ar);
      ag.addColorStop(0, 'rgba(255,150,30,0.55)'); ag.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = ag; ctx.fillRect(sx(p.x) - ar, sy(p.y) - ar, ar * 2, ar * 2); }
    if (state.phase === 'dying') {
      const k = Math.min(1, state.phaseT / tune.death_time);
      heroAt(sx(p.x), sy(p.y) - Math.sin(k * Math.PI) * 30, TS * 1.5 * (1 - k * 0.6), p.dir, state.t, 0.5, k * Math.PI * 4);
    } else {
      if (p.moving) speedLines(sx(p.x), sy(p.y), p.dir, state.turbo > 0 ? 70 : 34, state.turbo > 0 ? 0.95 : 0.55);
      const gs = 1 + Math.sin((1 - (state.gulp || 0)) * Math.PI) * 0.12 * (state.gulp > 0 ? 1 : 0);
      for (const wrap of [0, -COLS, COLS]) heroAt(sx(p.x + wrap), sy(p.y), TS * 1.5 * gs, p.dir, state.t, p.chomp);
    }
    for (const c of state.crumbs) circ(sx(c.x), sy(c.y), 2.5, c.t < 0.4 ? '#ffd34d' : '#e08a2a');
    ctx.restore();
    drawFx();
    // a veggie close by: the frame pulses red and Pumo gets a "!"
    if (state.phase === 'go' && !(state.power > 0)) {
      let dmin = 99; for (const v of state.veg) if (v.st === 'active' && !v.scared) dmin = Math.min(dmin, Math.hypot(v.x - p.x, v.y - p.y));
      if (dmin < 4) { const a = (1 - dmin / 4) * (0.55 + 0.45 * Math.sin(state.t * 14));
        ctx.save(); ctx.strokeStyle = `rgba(255,60,90,${a})`; ctx.lineWidth = 10; ctx.shadowColor = '#ff2a5a'; ctx.shadowBlur = 30; roundBox({ x: -12, y: -12, w: COLS * TS + 24, h: ROWS * TS + 24 }, 24, 'rgba(0,0,0,0)', `rgba(255,60,90,${a})`, 10); ctx.restore();
        const vg = ctx.createRadialGradient(COLS * TS / 2, ROWS * TS / 2, ROWS * TS * 0.35, COLS * TS / 2, ROWS * TS / 2, COLS * TS * 0.62);
        vg.addColorStop(0, 'rgba(255,40,80,0)'); vg.addColorStop(1, `rgba(255,40,80,${a * 0.45})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, COLS * TS, ROWS * TS);
        if (dmin < 2.6) { const bx = sx(p.x), by = sy(p.y) - TS * 1.25 + Math.sin(state.t * 20) * 2;
          ctx.save(); ctx.shadowColor = '#ff2a5a'; ctx.shadowBlur = 14; circ(bx, by, 15, '#ff2a5a'); ctx.restore(); text('!', bx, by + 1, 24, '#fff'); } }
    }
    if (state.power > 0) { ctx.save(); ctx.strokeStyle = `rgba(255,150,30,${0.5 + 0.3 * Math.sin(state.t * 8)})`; ctx.shadowColor = '#ff8a1a'; ctx.shadowBlur = 30;
      roundBox({ x: -12, y: -12, w: COLS * TS + 24, h: ROWS * TS + 24 }, 24, 'rgba(0,0,0,0)', ctx.strokeStyle, 8); ctx.restore(); }
    if (state.flash > 0) { ctx.fillStyle = `rgba(255,236,170,${state.flash * 0.35})`; ctx.fillRect(-10, -10, COLS * TS + 20, ROWS * TS + 20); }
    for (const u of state.popups) text(u.s, sx(u.x), sy(u.y) - u.t * 30, 24, u.c, 'center', '#2a0c6b');
    if (state.phase === 'ready') {
      const part = tune.ready_time / 3, n = 3 - Math.floor(state.phaseT / part), k = (state.phaseT % part) / part;
      ctx.save(); ctx.translate(sx(START.x), sy(START.y - 3)); ctx.scale(1.8 - easeBack(Math.min(1, k * 2.5)) * 0.8, 1.8 - easeBack(Math.min(1, k * 2.5)) * 0.8); ctx.globalAlpha = 1 - Math.max(0, k - 0.75) * 4;
      text(String(Math.max(1, n)), 0, 0, 80, '#ffd54a', 'center', '#4a0fa8'); ctx.restore();
      text('¡Listos!', sx(START.x), sy(START.y - 1), 24, '#fff', 'center', '#4a0fa8');
    }
    if (state.phase === 'go' && state.lifeT < 0.7) { const k = state.lifeT / 0.7; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(sx(START.x), sy(START.y - 3)); ctx.scale(1 + k * 0.8, 1 + k * 0.8); text('¡YA!', 0, 0, 72, '#5dff9e', 'center', '#123d2a'); ctx.restore(); }
    if (state.phase === 'cleared') text('¡Pizzería limpia!', COLS * TS / 2, sy(START.y - 2), 42, '#fff', 'center', '#4a0fa8');
    drawBanner();
    ctx.restore();
    drawHud(); drawTopBar(); drawOrder(); if (dpadVisible()) drawDpad(); else if (!PORTRAIT) drawKeyHelp(); drawTurbo();
    if (PORTRAIT) drawPowerBar(BW / 2 + 10, 960, 180); else drawPowerBar(UI.turbo.x, 430, 190);
  }
  function sparkleStar(x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#fff6c8'; ctx.shadowColor = '#ffd54a'; ctx.shadowBlur = 8; ctx.beginPath();
    ctx.moveTo(0, -r * 2); ctx.quadraticCurveTo(0, 0, r * 2, 0); ctx.quadraticCurveTo(0, 0, 0, r * 2); ctx.quadraticCurveTo(0, 0, -r * 2, 0); ctx.quadraticCurveTo(0, 0, 0, -r * 2);
    ctx.fill(); ctx.restore();
  }
  /** Dims everything, the margins too. */
  function dim(a = 0.45) { ctx.fillStyle = `rgba(25,22,45,${a})`; ctx.fillRect(-VIEW_OX - 4, -VIEW_OY - 4, BW + VIEW_OX * 2 + 8, BH + VIEW_OY * 2 + 8); }
  /** The three rules, each with its picture: what to eat, what to avoid, what flips the chase. */
  function drawHowTo(x0, y0, gap, size) {
    const k = size / 27;
    const rows = [
      [() => sliceAt(x0, y0, state.t, 0, 46 * k), 'Come TODAS las porciones de pizza'],
      [() => { veggieAt('broccoli', x0 - 22 * k, y0 + gap, 50 * k, 3, state.t); veggieAt('carrot', x0 + 24 * k, y0 + gap, 46 * k, 3, state.t + 1); }, '¡Que no te toquen las verduras!'],
      [() => { giantAt(x0 - 22 * k, y0 + gap * 2, state.t, 44 * k); veggieAt('broccoli', x0 + 26 * k, y0 + gap * 2, 46 * k, 3, state.t, 'scared'); }, 'Pizza gigante = ¡ahora tú las atrapas!'],
    ];
    rows.forEach(([draw, s], i) => {
      ctx.save(); ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 10; circ(x0 - 80 * k, y0 + gap * i, size * 0.66, '#d42a8f'); ctx.restore(); text(String(i + 1), x0 - 80 * k, y0 + gap * i, size * 0.8, '#fff');
      draw(); text(s, x0 + 62 * k, y0 + gap * i, size, '#fff', 'left');
    });
  }
  // ---- Home: the PUMO GAMES screen, built from the person's asset pack (public/games/pumocman/home/) ---------
  const HOME_ART = {};
  for (const k of ['background', 'emblem', 'wordmark', 'play_button', 'carrot', 'broccoli', 'eggplant', 'cauliflower', 'purple_hero',
    'pizza_whole_top', 'pizza_whole_bottom', 'pizza_slice_left', 'pizza_slice_bottom_left', 'pizza_slice_center', 'pizza_slice_right', 'pizza_slice_small']) {
    const im = new Image(); HOME_ART[k] = { img: im, ready: false, done: false };
    im.onload = () => { HOME_ART[k].ready = HOME_ART[k].done = true; };
    let tries = 0; // a dropped connection gets two more tries before the home goes on without it
    im.onerror = () => { if (tries++ < 2) setTimeout(() => { im.src = `/games/pumocman/home/${k}.webp?r=${tries}`; }, 400); else HOME_ART[k].done = true; };
    im.src = `/games/pumocman/home/${k}.webp`;
  }
  // The PumocMan pack: the explanatory intro's art and the 16 pizza ingredients.
  const ING = [['queso', 'Queso'], ['tomate', 'Tomate'], ['pina', 'Piña'], ['pimiento_rojo', 'Pimiento rojo'], ['bacon', 'Bacon'], ['aceituna_negra', 'Aceituna negra'],
    ['champinon', 'Champiñón'], ['jamon', 'Jamón'], ['huevo', 'Huevo'], ['pimiento_verde', 'Pimiento verde'], ['pepperoni', 'Pepperoni'], ['cebolla', 'Cebolla'],
    ['atun', 'Atún'], ['chile', 'Chile'], ['roquefort', 'Roquefort'], ['albahaca', 'Albahaca']].map(([id, name]) => ({ id, name }));
  const PM = {};
  function loadArt(key, src) {
    const im = new Image(); PM[key] = { img: im, ready: false }; let tries = 0;
    im.onload = () => { PM[key].ready = true; };
    im.onerror = () => { if (tries++ < 2) setTimeout(() => { im.src = `${src}?r=${tries}`; }, 400); };
    im.src = src;
  }
  for (const k of ['background', 'porcion', 'pizza_entera']) loadArt(k, `/games/pumocman/pumocman/${k}.webp`);
  for (const g of ING) loadArt('ing_' + g.id, `/games/pumocman/pumocman/ingredients/${g.id}.webp`);
  /** Draws a PumocMan pack image centred at (x, y), w wide; false while it is still loading. */
  function pm(k, x, y, w, rot = 0, alpha = 1) { const a = PM[k]; if (!a || !a.ready) return false; ctx.save(); ctx.globalAlpha *= alpha; blit(a.img, x, y, w, false, rot); ctx.restore(); return true; }
  const homeLoaded = () => { let n = 0, d = 0; for (const k in HOME_ART) { n++; if (HOME_ART[k].done) d++; } return d / n; };
  // Where each piece sits: landscape in the reference design's 1673 x 940 pixels, portrait in this
  // game's 820 x 1120 logical pixels. [x, y] is the centre, w the width, ph the float phase.
  const HOME_LAND = {
    emblem: [835, 250, 270], wordmark: [836, 470, 500], button: [830, 828, 690],
    cast: [
      ['pizza_whole_top', 530, 118, 166, 0.0], ['carrot', 395, 275, 235, 0.7], ['pizza_slice_left', 175, 300, 138, 1.4],
      ['pizza_slice_bottom_left', 255, 545, 118, 2.1], ['broccoli', 440, 605, 243, 2.8], ['pizza_slice_center', 680, 662, 77, 3.5],
      ['pizza_whole_bottom', 910, 672, 186, 4.2], ['purple_hero', 1230, 632, 222, 4.9], ['pizza_slice_small', 1495, 455, 71, 5.6],
      ['cauliflower', 1312, 392, 263, 6.3], ['pizza_slice_right', 1412, 198, 140, 7.0], ['eggplant', 1112, 152, 217, 7.7],
    ],
    sparks: [[640, 312, 0.9, 2.5], [700, 95, 0.9, 3.6], [992, 80, 1, 5.6], [1032, 318, 0.9, 0.7], [1235, 230, 0.6, 5.2], [410, 828, 1, 3.14], [1240, 828, 1, 0]],
    ring: [800, 450, 640, 290],
  };
  // Portrait follows the phone design, in its 941 x 1672 pixels: x scales with the width, y with the height.
  const HOME_PORT = {
    emblem: [472, 205, 262], wordmark: [472, 390, 490], button: [470, 1452, 700],
    cast: [
      ['pizza_whole_top', 150, 248, 145, 0.0], ['pizza_slice_right', 765, 240, 128, 7.0], ['pizza_slice_left', 92, 425, 118, 1.4],
      ['pizza_slice_bottom_left', 822, 495, 122, 5.6], ['carrot', 272, 625, 290, 0.7], ['eggplant', 645, 628, 268, 7.7],
      ['pizza_slice_center', 232, 1140, 104, 3.5], ['pizza_slice_left', 765, 1135, 172, 2.1], ['broccoli', 152, 890, 248, 2.8],
      ['cauliflower', 775, 875, 290, 6.3], ['pizza_whole_bottom', 470, 1268, 262, 4.2], ['purple_hero', 472, 958, 400, 4.9],
    ],
    sparks: [[268, 140, 1.05, -2.3], [655, 125, 1.05, -0.85], [78, 1418, 0.9, 3.4], [866, 1418, 0.9, -0.25]],
    ring: [470, 905, 450, 330],
  };
  let introT = 0, introLeave = -1, introFrom = null, homeWait = 0, homeHover = false, btnShine = null;
  const clamp01 = k => Math.min(1, Math.max(0, k));
  const easeOut = k => 1 - Math.pow(1 - clamp01(k), 3);
  const easeBack = k => { const c = 1.7; k = clamp01(k); return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  /** Draws a home sprite centred at (x, y), w wide, keeping its proportions. */
  function homeSprite(k, x, y, w, rot = 0, alpha = 1, sy = 1) {
    const a = HOME_ART[k]; if (!a || !a.ready || alpha <= 0) return 0;
    const h = w * a.img.height / a.img.width;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, sy);
    ctx.drawImage(a.img, -w / 2, -h / 2, w, h); ctx.restore();
    return h;
  }
  /** Yellow burst lines, like a little "pop!". */
  function sparkle(x, y, sc, ang, t, ph) {
    const pulse = 0.75 + 0.25 * Math.sin(t * 4 + ph);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.strokeStyle = '#ffcc1f'; ctx.lineCap = 'round'; ctx.lineWidth = 7;
    [[-0.45, 34], [0, 42], [0.45, 34]].forEach(([a, len]) => {
      ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(18 + len * pulse, 0); ctx.stroke(); ctx.restore();
    });
    ctx.restore();
  }
  /** The glowing orbit the cast dances on, with a bright streak running along it. */
  function homeRing(cx, cy, rx, ry, t, grow) {
    if (grow <= 0) return;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.06);
    ctx.shadowColor = 'rgba(255,190,110,0.9)'; ctx.shadowBlur = 22; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5;
    const span = grow * Math.PI * 2;
    for (const [a0, len] of [[-2.6, 2.2], [0.1, 2.5]]) { ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, a0, a0 + Math.min(len, span / 2)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.94, ry * 0.9, 0, 0, span); ctx.stroke();
    const s = t * 0.9; ctx.strokeStyle = 'rgba(255,236,190,1)'; ctx.lineWidth = 7; ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, s, s + 0.35); ctx.stroke();
    ctx.restore();
  }
  /** The play button, breathing, with a shine passing over it every few seconds. */
  function homeButton(x, y, w, t, show) {
    const a = HOME_ART.play_button; if (!a.ready || show <= 0) return;
    const h = w * a.img.height / a.img.width, sc = (homeHover ? 1.04 : 1) * (1 + Math.sin(t * 3) * 0.012) * (0.9 + 0.1 * easeBack(show));
    if (!btnShine) btnShine = document.createElement('canvas');
    const cw = Math.ceil(w), ch = Math.ceil(h);
    if (btnShine.width !== cw || btnShine.height !== ch) { btnShine.width = cw; btnShine.height = ch; }
    const g = btnShine.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch);
    g.drawImage(a.img, 0, 0, cw, ch);
    const k = ((t - 3) % 3.2) / 1.1;
    if (k > 0 && k < 1) {
      g.globalCompositeOperation = 'source-atop';
      const bx = -cw * 0.3 + k * cw * 1.6, gr = g.createLinearGradient(bx - 60, 0, bx + 60, ch);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    }
    ctx.save(); ctx.globalAlpha = clamp01(show * 1.5); ctx.translate(x, y + (1 - easeOut(show)) * 30); ctx.scale(sc, sc);
    const glow = 0.35 + 0.2 * Math.sin(t * 3);
    ctx.shadowColor = `rgba(255,40,70,${glow})`; ctx.shadowBlur = 40; ctx.shadowOffsetY = 10;
    ctx.drawImage(btnShine, -w / 2, -h / 2, w, h); ctx.restore();
  }
  /** Maps the design's pixels to the screen: landscape keeps the 1673 x 940 design centred, portrait spreads the phone design to fill. */
  function homeMap() {
    if (PORTRAIT) { const sx = W / 941, sy = H / 1672; return { x: v => v * sx, y: v => v * sy, s: v => v * sx, k: sx }; }
    const f = 1280 / 1673, ox = (W - 1280) / 2, oy = (H - 720) / 2;
    return { x: v => ox + v * f, y: v => oy + v * f, s: v => v * f, k: f };
  }
  /** The button's box on screen, for the mouse pointer. */
  function homeButtonBox() {
    const L = PORTRAIT ? HOME_PORT : HOME_LAND, m = homeMap(), a = HOME_ART.play_button;
    const w = m.s(L.button[2]), h = PORTRAIT ? w * 0.22 : (a.ready ? w * a.img.height / a.img.width : w * 0.15);
    return { x: m.x(L.button[0]) - w / 2, y: m.y(L.button[1]) - h / 2, w, h };
  }
  /** The phone design's button: a glossy red pill, a play mark and two lines of text. */
  function homeButtonTall(x, y, w, t, show) {
    if (show <= 0) return;
    const h = w * 0.22, r = h / 2, sc = (1 + Math.sin(t * 3) * 0.012) * (0.9 + 0.1 * easeBack(show));
    ctx.save(); ctx.globalAlpha = clamp01(show * 1.5); ctx.translate(x, y + (1 - easeOut(show)) * 40); ctx.scale(sc, sc);
    const glow = 0.45 + 0.2 * Math.sin(t * 3);
    ctx.shadowColor = `rgba(255,120,60,${glow})`; ctx.shadowBlur = 46; ctx.shadowOffsetY = 12;
    roundBox({ x: -w / 2, y: -h / 2 + 8, w, h }, r, '#a8081f');
    ctx.shadowColor = 'transparent';
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, '#ff4a5c'); g.addColorStop(0.55, '#ec1736'); g.addColorStop(1, '#c90b28');
    roundBox({ x: -w / 2, y: -h / 2, w, h }, r, g, 'rgba(255,255,255,0.55)', 3);
    ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, r); else ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
    const hl = ctx.createLinearGradient(0, -h / 2, 0, 0); hl.addColorStop(0, 'rgba(255,255,255,0.45)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.fillRect(-w / 2 + r * 0.5, -h / 2 + 6, w - r, h * 0.42);
    const k = ((t - 3) % 3.2) / 1.1; // the shine
    if (k > 0 && k < 1) { const bx = -w * 0.8 + k * w * 1.6, sg = ctx.createLinearGradient(bx - 70, 0, bx + 70, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(-w / 2, -h / 2, w, h); }
    ctx.restore();
    const px = -w / 2 + h * 0.62, ps = h * 0.24;
    ctx.fillStyle = '#fff'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = ps * 0.3;
    ctx.beginPath(); ctx.moveTo(px - ps * 0.7, -ps); ctx.lineTo(px + ps, 0); ctx.lineTo(px - ps * 0.7, ps); ctx.closePath(); ctx.fill(); ctx.stroke();
    const fs = Math.round(h * 0.29), tx = h * 0.42;
    ctx.shadowColor = 'rgba(120,0,20,0.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    text('Toca o pulsa Enter', tx, -fs * 0.55, fs, '#fff');
    text('para jugar', tx, fs * 0.6, fs, '#fff');
    ctx.restore();
  }
  /** The PUMO GAMES background over the whole canvas: a light neutral grey, the red corner waves and soft dots. */
  function drawBrandBg(alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f8f8fa'); g.addColorStop(0.55, '#f1f0f4'); g.addColorStop(1, '#e6e4eb');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const c = PORTRAIT ? W / 1050 : Math.max(W / 1673, H / 940) * 0.92;
    const wave = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    ctx.save(); ctx.scale(c, c); wave(0, -302, 540, '#ec1340'); wave(-40, -182, 338, '#b10d35'); ctx.restore();
    ctx.save(); ctx.translate(W - 1673 * c, H - 940 * c); ctx.scale(c, c); wave(1673, 1240, 551, '#ff2349'); wave(1713, 1120, 340, '#cf0b34'); ctx.restore();
    const dots = (x0, y0) => { ctx.fillStyle = 'rgba(60,56,90,0.13)'; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(x0 + i * 30, y0 + j * 28, 5, 0, Math.PI * 2); ctx.fill(); } };
    dots(W - 175, 34); dots(26, H - 130);
    ctx.restore();
  }
  /** The pack's purple background with its wave, covering the whole canvas. */
  function drawPackBg() {
    const b = PM.background;
    ctx.fillStyle = '#1d0a4a'; ctx.fillRect(0, 0, W, H);
    if (b && b.ready) { const k = Math.max(W / b.img.width, H / b.img.height), bw = b.img.width * k, bh = b.img.height * k; ctx.drawImage(b.img, (W - bw) / 2, (H - bh) / 2, bw, bh); }
  }
  function keycap(x, y, w, label, size) {
    roundBox({ x: x - w / 2, y: y - size * 0.75, w, h: size * 1.5 }, 7, 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.85)', 2);
    text(label, x, y + 1, size, '#fff');
  }
  function twoLines(s, x, y, size, col, gap) {
    const i = s.indexOf(' ');
    if (i < 0 || s.length <= 9) { text(s, x, y + gap / 2, size, col); return; }
    text(s.slice(0, i), x, y, size, col); text(s.slice(i + 1), x, y + gap, size, col);
  }
  /** A mode button from the pack: the chosen one glows and breathes, the other waits a little dimmer. */
  function modeButton(k, b, on, t) {
    const sc = on ? 1.02 + Math.sin(t * 3) * 0.015 : 0.97;
    ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(sc, sc);
    if (on) { ctx.save(); ctx.shadowColor = k === 'normal' ? '#ff4f7a' : '#b06bff'; ctx.shadowBlur = 30; roundBox({ x: -b.w / 2 + 4, y: -b.h / 2 + 4, w: b.w - 8, h: b.h - 8 }, b.h / 2, 'rgba(0,0,0,0)', '#ffd54a', 4); ctx.restore(); }
    const g = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2);
    if (k === 'normal') { g.addColorStop(0, '#ff4a6a'); g.addColorStop(1, '#d10f3a'); } else { g.addColorStop(0, '#7b2fe0'); g.addColorStop(1, '#4a14a8'); }
    ctx.save(); ctx.globalAlpha = on ? 1 : 0.8; roundBox({ x: -b.w / 2, y: -b.h / 2, w: b.w, h: b.h }, b.h / 2, g, k === 'normal' ? '#ff8aa0' : '#9b6bff', 2.5);
    ctx.globalAlpha *= 0.3; roundBox({ x: -b.w / 2 + b.h * 0.35, y: -b.h / 2 + 5, w: b.w - b.h * 0.7, h: b.h * 0.3 }, b.h * 0.15, '#fff'); ctx.restore();
    text(k === 'normal' ? 'Normal' : 'Peques', 0, -b.h * 0.14, Math.round(b.h * 0.36), on ? '#fff' : 'rgba(255,255,255,0.85)');
    text(k === 'normal' ? '3 vidas · más reto' : '5 vidas · más fácil', 0, b.h * 0.24, Math.round(b.h * 0.21), on ? '#fff' : 'rgba(255,255,255,0.75)');
    if (on) roundBox({ x: -b.w / 2 + 3, y: -b.h / 2 + 3, w: b.w - 6, h: b.h - 6 }, b.h / 2, 'rgba(0,0,0,0)', '#ffd54a', 3);
    ctx.restore();
  }
  /** PumocMan's explanatory intro: how to play, the ingredients, the mode and the big JUGAR button. */
  /** PUMOCMAN drawn in code: lilac PUM, a pizza for the O, golden CMAN, in a pink neon pill. */
  function drawPumocTitle(cx, cy, size) {
    ctx.font = `900 ${size}px ${FONT}`;
    const wa = ctx.measureText('PUM').width, wb = ctx.measureText('CMAN').width, o = size * 0.86, gap = size * 0.04, tw = wa + o + wb + gap * 2;
    neonPill({ x: cx - tw / 2 - size * 0.42, y: cy - size * 0.78, w: tw + size * 0.84, h: size * 1.56 }, '#ff5fe0', 'rgba(52,16,120,0.9)');
    const x0 = cx - tw / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const word = (s, x, c1, c2) => {
      ctx.lineWidth = size * 0.2; ctx.strokeStyle = '#3a0c8a'; ctx.strokeText(s, x, cy + size * 0.04);
      const g = ctx.createLinearGradient(0, cy - size / 2, 0, cy + size / 2); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillText(s, x, cy + size * 0.04);
    };
    word('PUM', x0, '#ffffff', '#d9b8ff');
    const pcx = x0 + wa + gap + o / 2, r = o / 2;
    circ(pcx, cy, r + size * 0.06, '#3a0c8a'); circ(pcx, cy, r, '#f0a020'); circ(pcx, cy, r * 0.8, '#ffd23a');
    for (const [a, d] of [[0.3, 0.42], [2.2, 0.45], [4.1, 0.4], [1.2, 0.05]]) circ(pcx + Math.cos(a) * r * d, cy + Math.sin(a) * r * d, r * 0.17, '#e0322f');
    for (const [a, d] of [[1.1, 0.55], [3.2, 0.55], [5.2, 0.5]]) circ(pcx + Math.cos(a) * r * d, cy + Math.sin(a) * r * d, r * 0.07, '#5a2a10');
    word('CMAN', pcx + r + gap, '#fff27a', '#ffb000');
  }
  /** The explanatory intro upright: one column whose sections spread over any screen height (and shrink if it is short). */
  function drawPumocIntroTall() {
    const t = state.t, top = -VIEW_OY, avail = BH + VIEW_OY * 2;
    const big = avail >= 1620;                     // tall phones: ingredients in 4 columns, bigger text
    const cols = big ? 4 : 8, rows = 16 / cols, rowH = big ? 150 : 128;
    const blocks = [64, 200, 262, 30 + rows * rowH + 30, 158, 40, 108];
    const need = blocks.reduce((a, b) => a + b, 0) + 40;
    const S = Math.min(1, avail / need), slack = Math.max(0, avail - need * S);
    const g = Math.min(90 * S, slack / 7), rest = slack - g * 6;
    const ys = []; let y = top + 16 * S;
    blocks.forEach((h, i) => { ys.push(y); y += h * S + g + (i === 0 || i === 5 ? rest / 2 : 0); });
    const X = v => BW / 2 + (v - 410) * S, L = v => v * S;
    const bob = (ph, a = 6) => Math.sin(t * 2 + ph) * a * S;
    const fs = v => Math.round(v * S);
    // 1. back and record
    UI.back = { x: X(14), y: ys[0], w: L(160), h: L(58) }; UI.record = { x: X(806) - L(250), y: ys[0], w: L(250), h: L(58) };
    { const b = UI.back; neonPill(b, '#a86bff'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 * S; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const ax = b.x + b.h * 0.55, ay = b.y + b.h / 2, r = b.h * 0.17; ctx.beginPath(); ctx.moveTo(ax + r * 0.6, ay - r); ctx.lineTo(ax - r * 0.4, ay); ctx.lineTo(ax + r * 0.6, ay + r); ctx.stroke();
      text('Juegos', b.x + b.w * 0.6, ay + 1, fs(25), '#fff'); }
    { const b = UI.record; neonPill(b, '#a86bff'); iconAt('trophy', b.x + b.h * 0.6, b.y + b.h / 2, b.h * 0.6, '#ffc61a');
      ctx.font = `bold ${fs(24)}px ${FONT}`; const lw = ctx.measureText('Récord: ').width, tx = b.x + b.h * 1.05;
      text('Récord: ', tx, b.y + b.h / 2 + 1, fs(24), '#fff', 'left'); text(fmt(best), tx + lw, b.y + b.h / 2 + 1, fs(24), '#ffd54a', 'left'); }
    // 2. brand: presenta, the title, the line under it; Pumo and a slice on the sides
    { const y0 = ys[1], sz = fs(22); ctx.font = `bold ${sz}px ${FONT}`;
      const w1 = ctx.measureText('PUMO GAMES ').width, w2 = ctx.measureText('presenta').width, x0 = BW / 2 - (w1 + w2) / 2 + sz * 0.7;
      const em = HOME_ART.emblem; if (em.ready) blit(em.img, x0 - sz * 0.95, y0 + L(14), sz * 1.4);
      text('PUMO GAMES ', x0, y0 + L(14), sz, '#fff', 'left'); text('presenta', x0 + w1, y0 + L(14), sz, '#c9a8ff', 'left');
      drawPumocTitle(BW / 2, y0 + L(92), fs(72));
      heroAt(X(62), y0 + L(92) + bob(0), L(96), 3, t, 0.2); pm('porcion', X(760), y0 + L(92) + bob(2), L(88), 0.2);
      text('¡Come ingredientes y completa las pizzas!', BW / 2, y0 + L(176), fs(big ? 31 : 28), '#fff', 'center', '#2a0c6b'); }
    // 3. how to play
    { const hb = { x: X(24), y: ys[2] + L(26), w: L(772), h: L(232) };
      neonPill(hb, '#8f6bff', 'rgba(40,14,100,0.6)', 26 * S);
      const tw = L(270), th = L(52), tb = { x: BW / 2 - tw / 2, y: hb.y - th / 2, w: tw, h: th };
      ctx.save(); ctx.shadowColor = 'rgba(255,200,40,0.6)'; ctx.shadowBlur = 16; const gg = ctx.createLinearGradient(0, tb.y, 0, tb.y + th); gg.addColorStop(0, '#ffe066'); gg.addColorStop(1, '#ffb400'); roundBox(tb, th / 2, gg); ctx.restore();
      text('CÓMO JUGAR', BW / 2, tb.y + th / 2 + 1, fs(28), '#3a1078');
      const cxs = [X(152), X(410), X(668)], iy = hb.y + L(88), isz = L(98), steps = [['Come', 'ingredientes'], ['Evita las', 'verduras'], ['Completa', 'pizzas y gana']];
      cxs.forEach((cx, i) => {
        if (i === 0) pm('ing_queso', cx, iy + bob(i, 4), isz);
        if (i === 1) { veggieAt('broccoli', cx - isz * 0.22, iy + bob(i, 4), isz * 0.82, 3, t); veggieAt('carrot', cx + isz * 0.3, iy + bob(i + 1, 4), isz * 0.7, 1, t + 1); }
        if (i === 2) pm('pizza_entera', cx, iy + bob(i, 4), isz * 1.15, Math.sin(t) * 0.05);
        const ny = hb.y + L(182), ts = fs(big ? 25 : 23);
        ctx.save(); ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 10; circ(cx - L(92), ny, L(19), '#e0218a'); ctx.restore();
        text(String(i + 1), cx - L(92), ny + 1, fs(22), '#fff');
        text(steps[i][0], cx + L(14), ny - ts * 0.62, ts, '#fff'); text(steps[i][1], cx + L(14), ny + ts * 0.62, ts, '#fff');
        if (i) { ctx.fillStyle = 'rgba(170,140,255,0.35)'; ctx.fillRect((cxs[i - 1] + cx) / 2, hb.y + L(40), 1.5, L(170)); }
      }); }
    // 4. ingredients
    { const ib = { x: X(24), y: ys[3] + L(26), w: L(772), h: L(30 + rows * rowH) };
      neonPill(ib, '#a86bff', 'rgba(40,14,100,0.6)', 26 * S);
      const tw = L(280), th = L(52), tb = { x: BW / 2 - tw / 2, y: ib.y - th / 2, w: tw, h: th };
      neonPill(tb, '#c58bff', 'rgba(70,26,160,0.96)'); pm('porcion', tb.x + th * 0.55, tb.y + th * 0.45, th * 1.3, -0.2);
      text('INGREDIENTES', tb.x + tw / 2 + th * 0.35, tb.y + th / 2 + 1, fs(25), '#fff');
      const cw = 772 / cols, isz = big ? 92 : 64, ns = big ? 21 : 14;
      ING.forEach((gi, i) => {
        const c = i % cols, r = Math.floor(i / cols), x = X(24 + cw * (c + 0.5)), y = ib.y + L(30 + r * rowH + (big ? 56 : 44));
        pm('ing_' + gi.id, x, y + Math.sin(t * 2 + i) * 2 * S, L(isz));
        twoLines(gi.name.toUpperCase(), x, y + L(isz / 2 + (big ? 22 : 16)), fs(ns), '#fff', L(ns + 3));
      }); }
    // 5. mode
    { const y0 = ys[4], sz = fs(30); text('Elige modo', BW / 2, y0 + L(18), sz, '#fff');
      roundBox({ x: X(60), y: y0 + L(16), w: L(200), h: L(4) }, 2, '#7d4dff'); roundBox({ x: X(560), y: y0 + L(16), w: L(200), h: L(4) }, 2, '#7d4dff');
      UI.kids = { x: X(24), y: y0 + L(52), w: L(378), h: L(102) }; UI.normal = { x: X(418), y: y0 + L(52), w: L(378), h: L(102) };
      modeButton('peques', UI.kids, kids(), t); modeButton('normal', UI.normal, !kids(), t); }
    // 6. controls
    text('Desliza o usa el control · la pizza grande da turbo', BW / 2, ys[5] + L(20), fs(big ? 25 : 23), '#e6d7ff');
    // 7. JUGAR, with ingredients at its sides
    UI.play = { x: BW / 2 - L(220), y: ys[6], w: L(440), h: L(106) };
    pm('ing_tomate', X(60), ys[6] + L(54) + bob(1, 3), L(100), 0.3); pm('ing_albahaca', X(760), ys[6] + L(54) + bob(2, 3), L(100), -0.3);
    drawJugar(UI.play, t);
  }
  /** The big yellow JUGAR button, drawn (the pack's image had a broken play symbol). */
  function drawJugar(b, t) {
    const sc = 1 + Math.sin(t * 3.2) * 0.025;
    ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(sc, sc); ctx.shadowColor = 'rgba(255,200,40,0.75)'; ctx.shadowBlur = 30;
    const g = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2); g.addColorStop(0, '#ffe45c'); g.addColorStop(0.6, '#ffc61a'); g.addColorStop(1, '#ffa800');
    roundBox({ x: -b.w / 2, y: -b.h / 2, w: b.w, h: b.h }, b.h / 2, g, '#fff3a6', 3); ctx.shadowBlur = 0;
    ctx.save(); ctx.globalAlpha = 0.45; roundBox({ x: -b.w / 2 + b.h * 0.4, y: -b.h / 2 + 6, w: b.w - b.h * 0.8, h: b.h * 0.3 }, b.h * 0.15, '#fff'); ctx.restore();
    ctx.font = `900 ${Math.round(b.h * 0.46)}px ${FONT}`; const tw = ctx.measureText('JUGAR').width, tri = b.h * 0.2, x0 = -(tw + tri * 2.6) / 2;
    ctx.fillStyle = '#3a1078'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#3a1078'; ctx.lineWidth = tri * 0.35;
    ctx.beginPath(); ctx.moveTo(x0, -tri); ctx.lineTo(x0 + tri * 1.6, 0); ctx.lineTo(x0, tri); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('JUGAR', x0 + tri * 2.6, 2);
    ctx.restore();
  }
  /** The explanatory intro sideways, on a clean grid: header, title, three columns (Pumo · how to play and mode · ingredients), JUGAR. */
  function drawPumocIntroWide() {
    const t = state.t, bob = (ph, a = 5) => Math.sin(t * 2 + ph) * a;
    // header: back, "PUMO GAMES presenta", record
    UI.back = { x: 24, y: 16, w: 140, h: 48 }; UI.record = { x: 1056, y: 16, w: 200, h: 48 };
    { const b = UI.back; neonPill(b, '#a86bff'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const ax = b.x + 26, ay = b.y + b.h / 2; ctx.beginPath(); ctx.moveTo(ax + 5, ay - 8); ctx.lineTo(ax - 3, ay); ctx.lineTo(ax + 5, ay + 8); ctx.stroke();
      text('Juegos', b.x + 86, ay + 1, 21, '#fff'); }
    { const b = UI.record; neonPill(b, '#a86bff'); iconAt('trophy', b.x + 28, b.y + b.h / 2, 26, '#ffc61a');
      ctx.font = `bold 20px ${FONT}`; const lw = ctx.measureText('Récord: ').width;
      text('Récord: ', b.x + 48, b.y + b.h / 2 + 1, 20, '#fff', 'left'); text(fmt(best), b.x + 48 + lw, b.y + b.h / 2 + 1, 20, '#ffd54a', 'left'); }
    { ctx.font = `bold 17px ${FONT}`; const w1 = ctx.measureText('PUMO GAMES ').width, w2 = ctx.measureText('presenta').width, x0 = 640 - (w1 + w2) / 2 + 12;
      const em = HOME_ART.emblem; if (em.ready) blit(em.img, x0 - 16, 30, 24);
      text('PUMO GAMES ', x0, 30, 17, '#fff', 'left'); text('presenta', x0 + w1, 30, 17, '#c9a8ff', 'left'); }
    // title and the one-line goal
    drawPumocTitle(640, 92, 50);
    text('¡Come ingredientes y completa las pizzas!', 640, 160, 24, '#fff', 'center', '#2a0c6b');
    // left column: Pumo running, a slice floating
    pm('porcion', 92, 236 + bob(1, 6), 96, -0.25);
    speedLines(130, 410 + bob(0, 8), 3, 110, 0.7);
    ctx.save(); ctx.shadowColor = 'rgba(200,120,255,0.7)'; ctx.shadowBlur = 36; heroAt(160, 410 + bob(0, 8), 200, 3, t * 0.4, 0.15); ctx.restore();
    // centre column: how to play
    const cx0 = 590, hb = { x: 310, y: 206, w: 560, h: 196 };
    neonPill(hb, '#8f6bff', 'rgba(40,14,100,0.6)', 22);
    { const tw = 210, th = 40, tb = { x: cx0 - tw / 2, y: hb.y - th / 2, w: tw, h: th };
      ctx.save(); ctx.shadowColor = 'rgba(255,200,40,0.6)'; ctx.shadowBlur = 14; const g = ctx.createLinearGradient(0, tb.y, 0, tb.y + th); g.addColorStop(0, '#ffe066'); g.addColorStop(1, '#ffb400'); roundBox(tb, th / 2, g); ctx.restore();
      text('CÓMO JUGAR', cx0, tb.y + th / 2 + 1, 21, '#3a1078'); }
    const steps = [['Come', 'ingredientes'], ['Evita las', 'verduras'], ['Completa', 'pizzas y gana']], colW = hb.w / 3;
    steps.forEach((st, i) => {
      const cx = hb.x + colW * (i + 0.5), iy = hb.y + 74, isz = 74;
      if (i === 0) pm('ing_queso', cx, iy + bob(i, 3), isz);
      if (i === 1) { veggieAt('broccoli', cx - 16, iy + bob(i, 3), isz * 0.82, 3, t); veggieAt('carrot', cx + 22, iy + bob(i + 1, 3), isz * 0.7, 1, t + 1); }
      if (i === 2) pm('pizza_entera', cx, iy + bob(i, 3), isz * 1.1, Math.sin(t) * 0.05);
      ctx.save(); ctx.shadowColor = '#ff5fe0'; ctx.shadowBlur = 8; circ(cx - 44, iy - 28, 15, '#e0218a'); ctx.restore();
      text(String(i + 1), cx - 44, iy - 27, 17, '#fff');
      text(st[0], cx, hb.y + 144, 19, '#fff'); text(st[1], cx, hb.y + 168, 19, '#fff');
      if (i) { ctx.fillStyle = 'rgba(170,140,255,0.3)'; ctx.fillRect(hb.x + colW * i, hb.y + 34, 1.5, hb.h - 56); }
    });
    // centre column: mode
    text('Elige modo', cx0, 432, 22, '#fff');
    roundBox({ x: cx0 - 250, y: 430, w: 160, h: 3 }, 1.5, '#7d4dff'); roundBox({ x: cx0 + 90, y: 430, w: 160, h: 3 }, 1.5, '#7d4dff');
    UI.kids = { x: 310, y: 452, w: 270, h: 80 }; UI.normal = { x: 600, y: 452, w: 270, h: 80 };
    modeButton('peques', UI.kids, kids(), t); modeButton('normal', UI.normal, !kids(), t);
    // centre column: controls, measured so the row stays centred
    { const y = 566;
      if (touchUI) text('Desliza o usa el control · la pizza grande da turbo', cx0, y, 18, '#e6d7ff');
      else {
        ctx.font = `bold 15px ${FONT}`;
        const parts = [[['←', '↓', '→', '↑'], 'Mover'], [['P'], 'Pausa'], [['M'], 'Sonido'], [['Espacio'], 'Turbo']];
        const capW = k => (k.length > 1 ? ctx.measureText(k).width + 14 : 24), gapIn = 6, gapLabel = 8, sepGap = 11;
        const widths = parts.map(([keys, label]) => keys.reduce((a, k) => a + capW(k) + gapIn, -gapIn) + gapLabel + ctx.measureText(label).width);
        let x = cx0 - (widths.reduce((a, b) => a + b, 0) + sepGap * 2 * (parts.length - 1)) / 2;
        parts.forEach(([keys, label], i) => {
          if (i) { ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x + sepGap - 1, y - 11, 2, 22); x += sepGap * 2; }
          keys.forEach(k => { const w = capW(k); keycap(x + w / 2, y, w, k, k.length > 1 ? 13 : 15); x += w + gapIn; });
          x += gapLabel - gapIn; ctx.font = `bold 15px ${FONT}`; text(label, x, y, 15, '#fff', 'left'); x += ctx.measureText(label).width;
        });
      } }
    // right column: the ingredients
    const ib = { x: 896, y: 206, w: 360, h: 400 };
    neonPill(ib, '#a86bff', 'rgba(40,14,100,0.6)', 22);
    { const tw = 240, th = 40, tb = { x: ib.x + ib.w / 2 - tw / 2, y: ib.y - th / 2, w: tw, h: th };
      neonPill(tb, '#c58bff', 'rgba(70,26,160,0.96)'); pm('porcion', tb.x + 22, tb.y + 18, 50, -0.2);
      text('INGREDIENTES', tb.x + tw / 2 + 14, tb.y + th / 2 + 1, 18, '#fff'); }
    ING.forEach((g, i) => {
      const c = i % 4, r = Math.floor(i / 4), x = ib.x + 16 + (ib.w - 32) / 4 * (c + 0.5), y = ib.y + 62 + r * 92;
      pm('ing_' + g.id, x, y + Math.sin(t * 2 + i) * 1.5, 56);
      { const nm = g.name.toUpperCase(), cell = (ib.w - 32) / 4 - 6; ctx.font = `bold 13px ${FONT}`;
        const lw = Math.max(...nm.split(' ').map(w => ctx.measureText(w).width)), fz = Math.min(13, Math.floor(13 * cell / lw));
        twoLines(nm, x, y + 40, fz, '#fff', fz + 2); }
    });
    // JUGAR
    UI.play = { x: cx0 - 170, y: 616, w: 340, h: 84 };
    drawJugar(UI.play, t);
    pm('ing_tomate', cx0 - 245, 658 + bob(1, 3), 64, 0.3); pm('ing_albahaca', cx0 + 245, 658 + bob(2, 3), 64, -0.3);
  }
  function drawPumocIntro() {
    if (PORTRAIT) { drawPumocIntroTall(); return; }
    drawPumocIntroWide();
  }
  function drawIntro() {
    const P = PORTRAIT, L = P ? HOME_PORT : HOME_LAND, m = homeMap(), t = introT;
    drawBrandBg(clamp01(homeWait * 3));
    // loading: a slim bar until the art is in
    if (t <= 0) {
      const loaded = homeLoaded();
      roundBox({ x: W / 2 - 120, y: H / 2 - 3, w: 240, h: 6 }, 3, 'rgba(216,35,42,0.18)');
      roundBox({ x: W / 2 - 120, y: H / 2 - 3, w: Math.max(6, 240 * loaded), h: 6 }, 3, '#e3173e');
      return;
    }
    const ring = L.ring;
    homeRing(m.x(ring[0]), m.y(ring[1]), m.s(ring[2]), m.s(ring[3]) * (P ? H / 1672 / (W / 941) : 1), t, easeOut((t - 0.2) / 1.2));
    // the cast flies in from outside, then floats and bobs
    const cx = W / 2, cy = H / 2, bobAmp = P ? 9 : 8;
    L.cast.forEach(([k, x0, y0, w0, ph], i) => {
      const x1 = m.x(x0), y1 = m.y(y0), w = m.s(w0), enter = easeBack((t - 0.7 - i * 0.07) / 0.8);
      if (enter <= 0) return;
      const dx = x1 - cx, dy = y1 - cy, d = Math.hypot(dx, dy) || 1, far = (1 - enter) * 800;
      const bob = Math.sin(t * 2 + ph) * bobAmp, x = x1 + dx / d * far, y = y1 + dy / d * far + bob;
      const isChar = !k.startsWith('pizza');
      if (isChar && enter > 0.9) ell(x1, y1 + w * 0.52, w * 0.32 * (1 - bob / 80), w * 0.05, 'rgba(120,60,140,0.16)');
      const rot = (1 - enter) * (i % 2 ? 1.2 : -1.2) + Math.sin(t * 1.5 + ph) * (isChar ? 0.05 : 0.12);
      homeSprite(k, x, y, w, rot, clamp01(enter * 2), isChar ? 1 + Math.sin(t * 4 + ph) * 0.02 : 1);
    });
    // the logo: emblem pops, then the wordmark rises in
    const e = easeBack((t - 0.15) / 0.8), ew = m.s(L.emblem[2]);
    if (e > 0) {
      const ex = m.x(L.emblem[0]), ey = m.y(L.emblem[1]) + Math.sin(t * 1.6) * 3 * clamp01(t - 1);
      const halo = ctx.createRadialGradient(ex, ey, 0, ex, ey, ew * 0.9);
      halo.addColorStop(0, `rgba(255,255,255,${0.8 * clamp01(e)})`); halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo; ctx.fillRect(ex - ew, ey - ew, ew * 2, ew * 2);
      homeSprite('emblem', ex, ey, ew * (0.6 + 0.4 * e), 0, clamp01(e * 2));
    }
    const wm = easeOut((t - 0.75) / 0.7);
    if (wm > 0) homeSprite('wordmark', m.x(L.wordmark[0]), m.y(L.wordmark[1]) + (1 - wm) * 24, m.s(L.wordmark[2]), 0, wm);
    // pops of light
    L.sparks.forEach(([x, y, sc, ang], i) => {
      const s = easeBack((t - 1.3 - i * 0.08) / 0.5); if (s > 0) sparkle(m.x(x), m.y(y), sc * s * m.k * (P ? 1.25 : 1), ang, t, i);
    });
    if (P) homeButtonTall(m.x(L.button[0]), m.y(L.button[1]), m.s(L.button[2]), t, (t - 1.9) / 0.6);
    else homeButton(m.x(L.button[0]), m.y(L.button[1]), m.s(L.button[2]), t, (t - 1.9) / 0.6);
    // leaving: a circle of the game's colour opens from the tap
    if (introLeave >= 0) {
      const from = introFrom || { x: m.x(L.button[0]), y: m.y(L.button[1]) }, r = easeOut(introLeave / 0.6) * Math.hypot(W, H) * 1.1;
      ctx.fillStyle = '#3a1610'; ctx.beginPath(); ctx.arc(from.x, from.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  on(canvas, 'pointermove', e => { // hover state for the mouse on the home button
    if (scene !== 'intro' || e.pointerType !== 'mouse') { if (homeHover) { homeHover = false; canvas.style.cursor = ''; } return; }
    homeHover = inBtn(homeButtonBox(), toLogical(e)); canvas.style.cursor = homeHover ? 'pointer' : '';
  });

  const scenes = {
    intro: {
      update(dt) {
        homeWait += dt; state.t += dt;
        if (introT <= 0 && homeLoaded() < 1 && homeWait < 4) return; // wait for the art (at most 4 s)
        introT += dt;
        if (introLeave >= 0) { introLeave += dt; if (introLeave >= 0.6) { leaveTo('/juegos'); canvas.style.cursor = ''; } return; }
        const go = pressed('Enter') || pressed('Space') || taps.length;
        if (go && introT < 2.6) { introT = 2.6; return; } // the first tap finishes the entrance
        if (go) { introFrom = taps.length ? taps[0] : null; introLeave = 0; sfx.intro(); }
      },
      draw() { drawIntro(); },
    },
    catalog: {
      update() { if (pressed('Enter') && document.activeElement.tagName !== 'INPUT') void 0; },
      draw() {},
    },
    figures: {
      update(dt) { state.t += dt; },
      draw() {
        text('Personajes de PumocMan', W / 2, 70, 40, NAVY, 'center', '#fff');
        const items = [
          ['Pumo', x => heroAt(x, 250, 170, 3, state.t, 0.3)],
          ['Bruno el Brócoli', x => veggieAt('broccoli', x, 250, 170, 3, state.t)],
          ['Zana la Zanahoria', x => veggieAt('carrot', x, 250, 170, 3, state.t)],
          ['Bere la Berenjena', x => veggieAt('eggplant', x, 250, 170, 3, state.t)],
          ['Coli la Coliflor', x => veggieAt('cauliflower', x, 250, 170, 3, state.t)],
        ];
        items.forEach(([n, f], i) => { const x = 150 + i * 245; f(x); text(n, x, 360, 22, NAVY); });
        const row2 = [
          ['Verdura asustada', x => veggieAt('broccoli', x, 520, 150, 3, state.t, 'scared')],
          ['Vaporcito a la cocina', x => veggieAt('carrot', x, 520, 96, 3, state.t, 'eyes')],
          ['Porción de pizza', x => sliceAt(x, 520, 0, 0, 110)],
          ['Pizza gigante', x => giantAt(x, 520, state.t, 130)],
        ];
        row2.forEach(([n, f], i) => { const x = 270 + i * 245; f(x); text(n, x, 620, 22, NAVY); });
      },
    },
    title: {
      update(dt) {
        state.t += dt;
        if (pressed('Digit1') || pressed('ArrowLeft')) { difficulty = 'kids'; sfx.select(); }
        if (pressed('Digit2') || pressed('ArrowRight')) { difficulty = 'normal'; sfx.select(); }
        let go = pressed('Enter') || pressed('Space');
        for (const tp of taps) {
          if (inBtn(UI.kids, tp)) { difficulty = 'kids'; sfx.select(); }
          else if (inBtn(UI.normal, tp)) { difficulty = 'normal'; sfx.select(); }
          else if (inBtn(UI.play, tp)) go = true;
        }
        if (pressed('Escape') || taps.some(tp => inBtn(UI.back, tp))) { sfx.select(); leaveTo('/juegos'); return; }
        if (taps.some(tp => inBtn(UI.record, tp))) { sfx.select(); openRanking('title'); return; }
        if (go) { sfx.jingle(); lockLandscape(); persist(); reset(); scene = 'play'; }
      },
      draw() { drawPumocIntro(); },
    },
    play: {
      update(dt) {
        if (pressed('KeyP') || pressed('Escape')) { scene = 'pause'; return; }
        if (pressed('Nav_home') || pressed('Nav_games')) { sfx.select(); leaveTo('/juegos'); return; }
        if (pressed('Nav_rank') || pressed('Nav_me')) { sfx.select(); openRanking('pause'); return; }
        state.t += dt; state.phaseT += dt;
        updateBits(dt); updateFx(dt);
        if (state.phase === 'ready') {
          for (const code in KEYDIR) if (pressed(code) || down.has(code)) state.pumo.want = KEYDIR[code];
          const cd = 3 - Math.floor(state.phaseT / (tune.ready_time / 3));
          if (cd !== state.cd && cd > 0) { state.cd = cd; try { voice({ type: 'triangle', f0: 520, dur: 0.12, vol: 0.2 }); } catch (e) { /* no sound yet */ } }
          if (state.phaseT >= tune.ready_time) { state.phase = 'go'; state.phaseT = 0; state.cd = 0; try { voice({ type: 'triangle', f0: 880, f1: 1320, dur: 0.25, vol: 0.25 }); } catch (e) { /* no sound */ } fxRing(fxPx(state.pumo.x), fxPx(state.pumo.y), '#5dff9e', 120, 0.6, 6); }
          return;
        }
        if (state.phase === 'go' && (pressed('KeyX') || pressed('Space') || pressed('ShiftLeft') || pressed('ShiftRight')) && !(state.turboCd > 0)) {
          state.turbo = tune.turbo_time; state.turboCd = tune.turbo_cooldown; sfx.turbo();
        }
        if (state.phase === 'go') { state.lifeT += dt; musicStep(dt, state.power > 0); updateGame(dt); return; }
        if (state.phase === 'dying') {
          if (state.phaseT >= tune.death_time) {
            state.lives--;
            if (state.lives <= 0) {
              state.gained = `Comiste ${state.slicesEaten} porciones y ${state.vegEaten} ${state.vegEaten === 1 ? "verdura" : "verduras"}`;
              events.push({ type: 'over', score: state.score }); endGame();
            } else { startLife(); banner('¡Ay! Te atrapó una verdura', state.lives === 1 ? '¡Te queda 1 vida!' : `Te quedan ${state.lives} vidas`, 2.4, RED_D); }
          }
          return;
        }
        if (state.phase === 'cleared' && state.phaseT >= tune.clear_time) {
          if (state.level % 3 === 0) { state.gained = `¡Limpiaste ${state.level} pizzerías!`; scene = 'results'; }
          else { state.level++; startLevel(); }
        }
      },
      draw() { drawWorld(); },
    },
    save: { update() {}, draw() {} },
    ranking: { update() {}, draw() {} },
    pause: {
      update() { if (pressed('KeyP') || pressed('Escape') || taps.length) scene = 'play'; },
      draw() {
        scenes.play.draw(); dim(0.35);
        const b = PORTRAIT ? { x: 110, y: 420, w: 600, h: 260 } : { x: 390, y: 230, w: 500, h: 230 };
        neonPill(b, '#ff5fe0', 'rgba(30,12,80,0.96)', 32);
        text('Pausa', W / 2, b.y + b.h * 0.38, 64, '#ffd54a', 'center', '#4a0fa8');
        text(touchUI || PORTRAIT ? 'Toca la pantalla para seguir' : 'P para seguir', W / 2, b.y + b.h * 0.72, 26, '#fff');
        iconButton(UI.mute, 'mute');
      },
    },
    over: {
      update() {
        if (pressed('KeyR') || pressed('Enter')) { reset(); scene = 'play'; }
        if (pressed('Escape')) scene = 'title';
        for (const tp of taps) {
          if (inBtn(UI.menu, tp)) scene = 'title';
          else if (inBtn(UI.again, tp)) { reset(); scene = 'play'; }
        }
      },
      draw() {
        scenes.play.draw(); dim();
        const y = UI.again.y, b = { x: UI.again.x - 40, y: y - 300, w: UI.menu.x + UI.menu.w - UI.again.x + 80, h: 300 + UI.again.h + 40 };
        neonPill(b, '#ff5fe0', 'rgba(30,12,80,0.96)', 36);
        veggieAt('broccoli', b.x + 70, b.y + 70, 80, 3, state.t); veggieAt('carrot', b.x + b.w - 70, b.y + 70, 72, 1, state.t + 1);
        text('¡Se acabó!', W / 2, y - 220, PORTRAIT ? 76 : 66, '#ff6b8f', 'center', '#3a0c6b');
        text(state.gained, W / 2, y - 140, 27, '#fff');
        text(`Puntos: ${fmt(state.score)}   ·   Récord: ${fmt(best)}`, W / 2, y - 88, 27, '#ffd54a');
        button(UI.again, 'Otra vez', touchUI || PORTRAIT ? '' : 'Enter', true);
        button(UI.menu, 'Menú', touchUI || PORTRAIT ? '' : 'Esc', false);
      },
    },
    results: {
      update() {
        const more = () => { state.level++; startLevel(); scene = 'play'; };
        if (pressed('Enter')) more();
        if (pressed('KeyR') || pressed('Escape')) { endGame(); return; }
        for (const tp of taps) {
          if (inBtn(UI.again, tp)) more();
          else if (inBtn(UI.menu, tp)) endGame();
        }
      },
      draw() {
        scenes.play.draw(); dim();
        const y = UI.again.y, b = { x: UI.again.x - 40, y: y - 300, w: UI.menu.x + UI.menu.w - UI.again.x + 80, h: 300 + UI.again.h + 40 };
        neonPill(b, '#5dff9e', 'rgba(30,12,80,0.96)', 36);
        heroAt(b.x + 80, b.y + 80, 90, 3, state.t, 0.3); giantAt(b.x + b.w - 80, b.y + 80, state.t, 80);
        text('¡GANASTE!', W / 2, y - 220, PORTRAIT ? 80 : 72, '#5dff9e', 'center', '#123d2a');
        text(state.gained, W / 2, y - 140, 29, '#fff');
        text(`Puntos: ${fmt(state.score)}`, W / 2, y - 88, 27, '#ffd54a');
        button(UI.again, 'Seguir', touchUI || PORTRAIT ? 'más rápido' : 'Enter: más rápido', true);
        button(UI.menu, 'Terminar', touchUI || PORTRAIT ? 'y guardar' : 'Esc: guardar', false);
      },
    },
  };


  // ---- PUMO GAMES catalog: between the home and the game, built in HTML from the catalog pack ----
  const ICON = {
    pad: 'M7 7h10a5 5 0 0 1 4.9 6l-.8 4a3 3 0 0 1-5.2 1.3L14 16h-4l-1.9 2.3A3 3 0 0 1 2.9 17l-.8-4A5 5 0 0 1 7 7zm0 3v1.5H5.5v2H7V15h2v-1.5h1.5v-2H9V10zm9 .2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm2.5 2.3a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z',
    home: 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z',
    lib: 'M4 4h3v16H4zm5 0h3v16H9zm5.2 1.2l2.9-.8 4.1 15.4-2.9.8z',
    upd: 'M12 4a8 8 0 0 1 7.4 5H22l-3.5 4L15 9h2.2A5.5 5.5 0 0 0 6.6 10.4L4.2 9.6A8 8 0 0 1 12 4zm7.8 10.4A8 8 0 0 1 4.6 15H2l3.5-4L9 15H6.8a5.5 5.5 0 0 0 10.6-1.4z',
    find: 'M10.5 3a7.5 7.5 0 0 1 6 12l4.2 4.2-1.8 1.8-4.2-4.2A7.5 7.5 0 1 1 10.5 3zm0 2.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    bell: 'M12 3a6 6 0 0 1 6 6v4l2 3v1H4v-1l2-3V9a6 6 0 0 1 6-6zm-2.5 15h5a2.5 2.5 0 0 1-5 0z',
    user: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 9.5c4 0 7 2 7 4.5V20H5v-2c0-2.5 3-4.5 7-4.5z',
    menu: 'M4 6h16v2.4H4zm0 4.8h16v2.4H4zm0 4.8h16V18H4z',
    play: 'M7 4.5v15l12.5-7.5z',
    inst: 'M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3zM4 17h2v2h12v-2h2v4H4z',
    grid: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
    gift: 'M12 6.5C11 3 6.5 3.5 7.6 6H3v5h1v9h16v-9h1V6h-4.6C17.5 3.5 13 3 12 6.5zM11 9v3H5V9zm2 0h6v3h-6zm-7 5h5v4H6zm7 0h5v4h-5z',
    rook: 'M5 3h3v2h2V3h4v2h2V3h3v6l-2 2v6h2v4H5v-4h2v-6L5 9z',
    flag: 'M5 3h2v18H5zm3 1h11l-2 4 2 4H8zm2 2v2h2V6zm2 2v2h2V8zm-2 2v2h2v-2zm4-4v2h2V6z',
    puzzle: 'M10 3a2.5 2.5 0 0 1 2.5 2.5V6H17v4.5h.5a2.5 2.5 0 0 1 0 5H17V20H4v-4.5h1.5a2 2 0 0 0 0-4H4V6h3.5v-.5A2.5 2.5 0 0 1 10 3z',
    swords: 'M4 3l7 7-1.5 1.5L3 5V3zm16 0v2l-9.5 9.5 2 2-1.5 1.5-1.6-1.6L6 19.8 4.2 18l3.4-3.4L6 13l1.5-1.5 2 2L19 3zm-5 11.5l1.5-1.5 2 2 .5-.5 1.5 1.5-1 1 2.5 2.5-1.8 1.8-2.5-2.5-1 1-1.5-1.5.5-.5z',
    trophy: 'M7 3h10v2h3v3a4 4 0 0 1-4 4h-.5A5 5 0 0 1 13 14.9V17h3v3H8v-3h3v-2.1A5 5 0 0 1 8.5 12H8a4 4 0 0 1-4-4V5h3zM6 7v1a2 2 0 0 0 2 2V7zm12 0v3a2 2 0 0 0 2-2V7z',
    star: 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z',
  };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
  // ---- Ranking with photos: saved only on this device (localStorage), downloadable as a picture ----
  const RK_GROUPS = [{ id: 'ninos', name: 'Niños', sub: 'hasta 12' }, { id: 'jovenes', name: 'Jóvenes', sub: '13 a 17' }, { id: 'adultos', name: 'Adultos', sub: '18 o más' }];
  const rk = root.querySelector('#rk'), rkFile = root.querySelector('#rk-file');
  const RK_HERO = '/games/pumocman/home/purple_hero.webp';
  let rkBack = 'title', rkTab = 'todos', rkMine = null, rkStream = null, rkPhoto = null, rkGroup = '', rkShown = '', rkRun = null;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const groupName = id => (RK_GROUPS.find(g => g.id === id) || { name: '' }).name;
  /** The game ended: count it, then offer the ranking if there are points to save. */
  function endGame() {
    SAVE.stats.games++; SAVE.stats.pizzas += state.pizzasDone || 0; SAVE.stats.slices += state.slicesEaten || 0; persist();
    if (!state.gained) state.gained = `Comiste ${state.slicesEaten} porciones y ${state.pizzasDone} ${state.pizzasDone === 1 ? 'pizza' : 'pizzas'}`;
    rkRun = { score: state.score, level: state.level, pizzas: state.pizzasDone || 0, mode: difficulty };
    if (state.score > 0) { rkPhoto = null; rkGroup = SAVE.profile.group || (kids() ? 'ninos' : ''); rkBack = 'over'; scene = 'save'; }
    else scene = 'over';
  }
  /** Opens the list; Volver returns to `back`. */
  function openRanking(back) { rkBack = back; rkMine = null; scene = 'ranking'; }
  function rkToast(msg) {
    let t = rk.querySelector('.rk-toast'); if (!t) { t = document.createElement('div'); t.className = 'rk-toast'; rk.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(rkToast.h); rkToast.h = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function rkStopCamera() { if (rkStream) { rkStream.getTracks().forEach(tr => tr.stop()); rkStream = null; } }
  /** A square crop of any picture, small enough that many fit in localStorage. */
  function rkSquare(src, w, h, mirror) {
    const n = tune.photo_size, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), side = Math.min(w, h);
    if (mirror) { g.translate(n, 0); g.scale(-1, 1); }
    g.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, n, n);
    return c.toDataURL('image/jpeg', 0.72);
  }
  function rkPhotoHTML() {
    if (rkStream) return '<video autoplay playsinline muted></video>';
    if (rkPhoto) return `<img src="${rkPhoto}" alt="Tu foto">`;
    return `<img class="def" src="${RK_HERO}" alt="Pumo">`;
  }
  const rkCanCamera = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext);
  function rkSaveView() {
    const r = rkRun || { score: 0, level: 1, pizzas: 0 };
    const cam = rkStream ? '<button class="rk-btn y" data-a="snap">Tomar foto</button><button class="rk-btn s" data-a="nocam">Cancelar</button>'
      : `<button class="rk-btn" data-a="cam">${rkPhoto ? 'Otra foto' : 'Tomar una foto'}</button>${rkPhoto ? '<button class="rk-btn s" data-a="nophoto">Sin foto</button>' : ''}`;
    return `<div class="rk-wrap"><div class="rk-card">
      <div class="rk-h">¡Entra al ranking!</div>
      <p class="rk-sub"><b>${fmt(r.score)}</b> puntos · nivel ${r.level} · ${r.pizzas} ${r.pizzas === 1 ? 'pizza' : 'pizzas'}</p>
      <div class="rk-photo">${rkPhotoHTML()}</div>
      <div class="rk-row">${cam}</div>
      <p class="rk-note">La foto es opcional y se guarda solo en este dispositivo.</p>
      <label class="rk-lbl" for="rk-name">Tu nombre</label>
      <input id="rk-name" class="rk-name" maxlength="14" autocomplete="off" placeholder="Escribe tu nombre" value="${esc(SAVE.profile.name)}">
      <span class="rk-lbl">¿En qué grupo juegas?</span>
      <div class="rk-row">${RK_GROUPS.map(g => `<button class="rk-chip${rkGroup === g.id ? ' on' : ''}" data-g="${g.id}">${g.name}<small>${g.sub}</small></button>`).join('')}</div>
      <div class="rk-row" style="margin-top:16px"><button class="rk-btn y" data-a="save">Guardar en el ranking</button><button class="rk-btn s" data-a="skip">Ahora no</button></div>
    </div></div>`;
  }
  /** Entries of one tab, best first. */
  function rkList(tab) { return SAVE.ranking.filter(e => tab === 'todos' || e.group === tab).sort((a, b) => b.score - a.score || a.date.localeCompare(b.date)); }
  function rkListView() {
    const list = rkList(rkTab);
    const tabs = [{ id: 'todos', name: 'Todos' }, ...RK_GROUPS].map(g => `<button class="rk-chip${rkTab === g.id ? ' on' : ''}" data-t="${g.id}">${g.name}</button>`).join('');
    const rows = list.map((e, i) => {
      const d = new Date(e.date), when = isNaN(d) ? '' : d.toLocaleDateString('es', { day: 'numeric', month: 'short' });
      return `<li class="rk-item${e.id === rkMine ? ' me' : ''}"><span class="rk-pos${i < 3 ? ' g' + (i + 1) : ''}">${i + 1}</span>
        <img class="rk-av${e.photo ? '' : ' def'}" src="${e.photo || RK_HERO}" alt="">
        <span class="rk-who"><b>${esc(e.name)}</b><span>${groupName(e.group)} · nivel ${e.level} · ${e.pizzas} ${e.pizzas === 1 ? 'pizza' : 'pizzas'} · ${when}</span></span>
        <span class="rk-pts">${fmt(e.score)}<small>puntos</small></span></li>`;
    }).join('');
    return `<div class="rk-wrap"><div class="rk-card">
      <div class="rk-h">Ranking PumocMan</div>
      <p class="rk-sub">Todos los que jugaron en este dispositivo · ${SAVE.stats.games} ${SAVE.stats.games === 1 ? 'partida' : 'partidas'} · ${SAVE.stats.pizzas} pizzas armadas</p>
      <div class="rk-tabs">${tabs}</div>
      ${list.length ? `<ol class="rk-list">${rows}</ol>` : '<div class="rk-empty">Todavía no hay puntajes aquí.<br>¡Juega y entra al ranking con tu foto!</div>'}
      <div class="rk-row" style="margin-top:18px">${list.length ? '<button class="rk-btn y" data-a="dl">Descargar ranking</button>' : ''}<button class="rk-btn p" data-a="again">Jugar otra vez</button><button class="rk-btn" data-a="back">Volver</button></div>
      <div class="rk-shot"><p class="rk-note">Si no se descargó, mantén presionada la imagen para guardarla.</p><img alt="Ranking PumocMan"></div>
      ${SAVE.ranking.length ? '<div class="rk-row" style="margin-top:22px"><button class="rk-btn s" data-a="wipe">Borrar el ranking</button></div>' : ''}
    </div></div>`;
  }
  function rkRender() {
    rkShown = scene;
    rk.innerHTML = scene === 'save' ? rkSaveView() : rkListView();
    const v = rk.querySelector('video'); if (v && rkStream) { v.srcObject = rkStream; v.play().catch(() => {}); }
  }
  /** Shows or hides the ranking screens to match the scene; the canvas sleeps while they are up. */
  function rkSync() {
    const on = scene === 'save' || scene === 'ranking';
    if (!on) { if (rk.classList.contains('on')) { rk.classList.remove('on'); rkStopCamera(); canvas.style.visibility = ''; rkShown = ''; } return; }
    if (rkShown !== scene) { rk.classList.add('on'); canvas.style.visibility = 'hidden'; rkRender(); rk.scrollTop = 0; }
  }
  async function rkCamera() {
    if (!rkCanCamera()) { rkFile.value = ''; rkFile.click(); return; } // phones open their camera from here
    try {
      rkStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: false });
      if (scene !== 'save') { rkStopCamera(); return; }
      rkKeepName(); rkRender();
    } catch (e) { rkToast('No se pudo abrir la cámara: elige una foto'); rkFile.value = ''; rkFile.click(); }
  }
  function rkKeepName() { const n = rk.querySelector('#rk-name'); if (n) SAVE.profile.name = n.value.trim(); }
  rkFile.addEventListener('change', () => {
    const f = rkFile.files && rkFile.files[0]; if (!f) return;
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { try { rkPhoto = rkSquare(im, im.naturalWidth, im.naturalHeight, false); } catch (e) { rkToast('No se pudo usar esa foto'); } URL.revokeObjectURL(url); rkKeepName(); if (scene === 'save') rkRender(); };
    im.onerror = () => { URL.revokeObjectURL(url); rkToast('No se pudo leer esa foto'); };
    im.src = url;
  });
  function rkSave() {
    rkKeepName();
    if (!rkGroup) { rkToast('Elige tu grupo: Niños, Jóvenes o Adultos'); return; }
    const r = rkRun || { score: 0, level: 1, pizzas: 0, mode: difficulty };
    const e = { id: Date.now().toString(36) + SAVE.ranking.length.toString(36), name: SAVE.profile.name || 'Jugador', group: rkGroup,
      score: r.score, level: r.level, pizzas: r.pizzas, mode: r.mode, photo: rkPhoto, date: new Date().toISOString() };
    SAVE.profile.group = rkGroup; SAVE.ranking.push(e);
    // each group keeps its best few; the rest (and their photos) are let go
    for (const g of RK_GROUPS) { const keep = rkList(g.id).slice(0, tune.ranking_per_group).map(x => x.id); SAVE.ranking = SAVE.ranking.filter(x => x.group !== g.id || keep.includes(x.id)); }
    const ok = persist();
    rkStopCamera(); rkMine = e.id; rkTab = rkGroup; rkBack = 'over';
    try { sfx.jingle(); } catch (err) { /* no sound yet */ }
    scene = 'ranking';
    if (!ok) setTimeout(() => rkToast('El dispositivo está lleno: no se pudo guardar'), 50);
    else if (!SAVE.ranking.some(x => x.id === e.id)) setTimeout(() => rkToast('Buen intento: este puntaje no entró en el top'), 50);
  }
  /** Draws the current tab's top 10 as a picture and downloads it (or shows it to save by hand). */
  async function rkDownload() {
    const list = rkList(rkTab).slice(0, 10), Wd = 1080, rowH = 118, top = 250, Hd = top + list.length * rowH + 90;
    const c = document.createElement('canvas'); c.width = Wd; c.height = Hd; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, Hd); bg.addColorStop(0, '#2d1266'); bg.addColorStop(1, '#150933'); g.fillStyle = bg; g.fillRect(0, 0, Wd, Hd);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const T = (s, x, y, size, col, al = 'center', bold = true) => { g.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
    g.save(); g.shadowColor = '#ff5fe0'; g.shadowBlur = 24; g.strokeStyle = '#ff5fe0'; g.lineWidth = 6; rr(250, 40, 580, 110, 55); g.stroke(); g.restore();
    g.lineJoin = 'round'; g.font = `900 76px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#3a0c8a'; g.strokeText('PUMOCMAN', 540, 98);
    const tg = g.createLinearGradient(0, 60, 0, 136); tg.addColorStop(0, '#fff27a'); tg.addColorStop(1, '#ffb000'); g.fillStyle = tg; g.fillText('PUMOCMAN', 540, 98);
    T(`Ranking · ${rkTab === 'todos' ? 'Todos' : groupName(rkTab)}`, 540, 196, 40, '#fff');
    const imgs = await Promise.all(list.map(e => new Promise(res => { if (!e.photo) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = e.photo; })));
    list.forEach((e, i) => {
      const y = top + i * rowH, cy = y + rowH / 2 - 6;
      g.fillStyle = i < 3 ? 'rgba(255,198,26,0.14)' : 'rgba(255,255,255,0.06)'; rr(60, y, 960, rowH - 14, 30); g.fill();
      g.strokeStyle = i < 3 ? '#ffc61a' : 'rgba(168,107,255,0.6)'; g.lineWidth = 3; g.stroke();
      const medal = ['#ffd23a', '#d8d8ee', '#e08a4a'][i] || '#4a2a8a';
      g.fillStyle = medal; g.beginPath(); g.arc(118, cy, 32, 0, Math.PI * 2); g.fill(); T(String(i + 1), 118, cy + 2, 30, i < 3 ? '#3a1078' : '#fff');
      g.save(); g.beginPath(); g.arc(214, cy, 42, 0, Math.PI * 2); g.clip();
      if (imgs[i]) g.drawImage(imgs[i], 172, cy - 42, 84, 84);
      else { const ag = g.createLinearGradient(0, cy - 42, 0, cy + 42); ag.addColorStop(0, '#9b4dff'); ag.addColorStop(1, '#4a14a8'); g.fillStyle = ag; g.fillRect(172, cy - 42, 84, 84); T((e.name[0] || '?').toUpperCase(), 214, cy + 2, 40, '#fff'); }
      g.restore(); g.strokeStyle = '#a86bff'; g.lineWidth = 4; g.beginPath(); g.arc(214, cy, 42, 0, Math.PI * 2); g.stroke();
      T(e.name, 282, cy - 16, 36, '#fff', 'left');
      T(`${groupName(e.group)} · nivel ${e.level} · ${e.pizzas} ${e.pizzas === 1 ? 'pizza' : 'pizzas'}`, 282, cy + 24, 24, '#c9b5f5', 'left', false);
      T(fmt(e.score), 990, cy, 44, '#ffd54a', 'right');
    });
    T(`PUMO GAMES · ${new Date().toLocaleDateString('es')}`, 540, Hd - 44, 24, '#c9b5f5', 'center', false);
    const name = `pumocman-ranking-${rkTab}.png`;
    c.toBlob(blob => {
      if (!blob) { rkToast('No se pudo crear la imagen'); return; }
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; root.appendChild(a); a.click(); a.remove();
      const shot = rk.querySelector('.rk-shot'); if (shot) { shot.style.display = 'block'; shot.querySelector('img').src = url; }
      window.lastRankingPng = blob; rkToast('Ranking descargado');
    }, 'image/png');
  }
  rk.addEventListener('click', e => {
    startAudio();
    const a = e.target.closest('[data-a]'), gr = e.target.closest('[data-g]'), tb = e.target.closest('[data-t]');
    if (gr) { rkGroup = gr.dataset.g; rk.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', b === gr)); try { sfx.select(); } catch (err) { /* no sound */ } return; }
    if (tb) { rkTab = tb.dataset.t; rkRender(); try { sfx.select(); } catch (err) { /* no sound */ } return; }
    if (!a) return;
    const act = a.dataset.a;
    if (act === 'cam') rkCamera();
    else if (act === 'nocam') { rkStopCamera(); rkKeepName(); rkRender(); }
    else if (act === 'nophoto') { rkPhoto = null; rkKeepName(); rkRender(); }
    else if (act === 'snap') {
      const v = rk.querySelector('video');
      if (v && v.videoWidth) { rkPhoto = rkSquare(v, v.videoWidth, v.videoHeight, true); try { sfx.select(); } catch (err) { /* no sound */ } }
      rkStopCamera(); rkKeepName(); rkRender();
    }
    else if (act === 'save') rkSave();
    else if (act === 'skip') { rkStopCamera(); rkKeepName(); persist(); scene = 'over'; }
    else if (act === 'dl') rkDownload();
    else if (act === 'again') { rkStopCamera(); if (rkBack === 'route') { leaveTo('/juegos/pumocman'); return; } lockLandscape(); reset(); scene = 'play'; }
    else if (act === 'back') { rkStopCamera(); if (rkBack === 'route') { leaveTo('/juegos'); return; } scene = rkBack === 'over' ? 'title' : rkBack; }
    else if (act === 'wipe') { if (confirm('¿Borrar todos los puntajes y fotos del ranking? No se puede deshacer.')) { SAVE.ranking = []; persist(); rkRender(); } }
  });
  rk.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rk-name') { e.preventDefault(); rkSave(); } });

  // ---- Loop: fixed step, frame time clamped ---------------------------------------------
  /** Android can lock to landscape once fullscreen; iPhone cannot, so the rotate screen asks instead. */
  function lockLandscape() {
    if (!ROTATE && !(PORTRAIT && innerWidth < 600)) return;
    const el = document.documentElement;
    try {
      const go = el.requestFullscreen ? el.requestFullscreen() : null;
      if (go && go.then) go.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
    } catch (e) { /* not supported: the rotate screen asks */ }
  }
  const rotating = () => ROTATE && scene !== 'intro' && scene !== 'figures' && scene !== 'catalog' && scene !== 'title' && scene !== 'save' && scene !== 'ranking'; // the explanatory intro reads fine upright
  /** "Gira tu teléfono": a phone turning sideways, with Pumo waiting. The game stays paused under it. */
  function drawRotate() {
    const t = clock.now(), cx = W / 2, cy = H * 0.4; // animates while the game itself is paused
    const k = (t % 2.4) / 2.4, turn = k < 0.15 ? 0 : k < 0.55 ? (k - 0.15) / 0.4 : k < 0.85 ? 1 : 1 - (k - 0.85) / 0.15;
    const ease = turn * turn * (3 - 2 * turn);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-ease * Math.PI / 2);
    ctx.save(); ctx.shadowColor = 'rgba(40,34,70,0.3)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    roundBox({ x: -110, y: -190, w: 220, h: 380 }, 36, NAVY); ctx.restore();
    const sg = ctx.createLinearGradient(0, -160, 0, 160); sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#e9e7ee');
    roundBox({ x: -94, y: -160, w: 188, h: 320 }, 18, sg);
    ctx.save(); ctx.rotate(ease * Math.PI / 2); heroAt(0, 0, 140, 3, t, 0.2); ctx.restore();
    circ(0, 176, 7, '#4a4766');
    ctx.restore();
    // curved arrow showing the turn
    ctx.strokeStyle = RED; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, 270, -Math.PI * 0.85, -Math.PI * 0.55); ctx.stroke();
    const ax = cx + Math.cos(-Math.PI * 0.55) * 270, ay = cy + Math.sin(-Math.PI * 0.55) * 270;
    ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(ax + 24, ay - 4); ctx.lineTo(ax - 12, ay - 24); ctx.lineTo(ax - 6, ay + 20); ctx.fill();
    text('Gira tu teléfono', cx, H * 0.75, 64, NAVY, 'center', '#fff');
    text('PumocMan se juega en horizontal', cx, H * 0.75 + 66, 30, RED);
    VEGGIES.forEach((v, i) => veggieAt(v.kind, cx - 180 + i * 120, H * 0.9, 92, 3, t + i));
  }
  function step() {
    if (rotating()) { hit.clear(); taps = []; return; } // paused until the phone is sideways
    if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); }
    scenes[scene].update(STEP); hit.clear(); taps = [];
  }
  let last, acc = 0, ALPHA = 1;
  function tick() {
    const now = clock.now();
    acc += Math.min(now - last, 0.25); last = now;
    while (acc >= STEP) { step(); acc -= STEP; }
    ALPHA = acc / STEP;
    drawFrame();
  }
  let pageBg = '';
  function drawFrame() {
    if (pageBg !== '#f1f0f4') { pageBg = '#f1f0f4'; root.style.background = pageBg; }
    rkSync();
    if (scene === 'catalog' || scene === 'save' || scene === 'ranking') return; // HTML screens are up // the HTML catalog is on screen
    if (scene === 'intro') { drawIntro(); return; } // the home lays itself out on the whole canvas
    const neon = !rotating() && (scene === 'play' || scene === 'pause' || scene === 'over' || scene === 'results');
    if (scene === 'title' && !rotating()) drawPackBg(); else if (neon) drawNeonBg(); else drawBrandBg();
    // everything else is drawn in the game's frame, centred in the window
    const fw = W, fh = H;
    ctx.save(); ctx.translate(VIEW_OX, VIEW_OY); W = BW; H = BH;
    try { if (rotating()) drawRotate(); else scenes[scene].draw(); }
    finally { W = fw; H = fh; ctx.restore(); }
  }
  function frame() { if (dead) return; tick(); rafId = requestAnimationFrame(frame); }
  function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

  // ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
  window.game = {
    get scene() { return scene; },
    get state() { return state; },
    press(code) { hit.add(code); },
    hold(code, on) { on ? down.add(code) : down.delete(code); },
    get events() { return events; },
    step(n = 1, draw = true, alpha = 1) {
      for (let i = 0; i < n; i++) step();
      if (draw) { ALPHA = alpha; drawFrame(); }
    },
  };

  reset();
  if (opts.start === 'ranking') openRanking('route'); else scene = opts.start || 'title'; // 'intro' is the home at /, the catalog is the /juegos route
  last = clock.now();
  if (params.get('manual') === '1') drawFrame();
  else { rafId = requestAnimationFrame(frame); timerId = setInterval(timer, 50); }

  return () => {
    dead = true; cancelAnimationFrame(rafId); clearInterval(timerId);
    try { rkStopCamera(); } catch (e) { /* no camera */ }
    try { persist(); } catch (e) { /* storage blocked */ }
    offs.forEach(f => f());
    if (audio) { try { audio.ac.close(); } catch (e) { /* closed */ } }
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    if (window.game) delete window.game;
    root.innerHTML = ''; root.style.background = '';
  };
}
