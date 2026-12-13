// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Pumo Golf: mini golf through "Ciudad Pizza". 18 original holes on diorama islands, built in code
// with Three.js. Pumo is the golfer. The ball physics is a small fixed-step 2D simulation with
// height levels (ramps, cliffs), rails, olive bumpers, rolling pins, pizza-cutter windmills,
// macaroni pipes, flour, olive oil and tomato-sauce pools.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG } from './config';

// =======================================================================================
// Course data + ball physics. Pure functions (no DOM, no Three.js): the game, the aim
// preview and the debug solver all step the same simulation.
// =======================================================================================
const TAU = Math.PI * 2;
const RAMP = { '^': [0, -1], 'v': [0, 1], '<': [-1, 0], '>': [1, 0] };

/**
 * The 18 holes of Ciudad Pizza. `map`: one char per tile (x → right, z → down):
 * # green · T tee · H cup · S tomato sauce (hazard) · B cheese bridge · F flour (slow) · O olive oil (fast)
 * ^ v < > ramp tiles, the arrow points DOWNHILL · space = nothing (a rail is built on that edge).
 * `hts`: terrain level per tile (digit). walls [x1,z1,x2,z2] · bumpers [x,z,r] · boxes [cx,cz,w,d,deg]
 * pins [ax,az,bx,bz,len,axisDeg,period,phase] · mills [x,z,r,blades,period,phase,dir] · pipes [ax,az,bx,bz,exitDeg].
 */
export const HOLES = [
  { name: 'La Primera Porción', par: 2, map: [
    ' ### ',
    '##H##',
    '#####',
    ' ### ',
    ' ### ',
    ' ### ',
    ' ### ',
    ' #T# ',
    ' ### '] },
  { name: 'La Esquina', par: 2, map: [
    '######',
    '#H####',
    '######',
    '   ###',
    '   ###',
    '   ###',
    '   #T#',
    '   ###'], walls: [[4.3, 0, 6, 1.7]] },
  { name: 'Las Aceitunas', par: 2, map: [
    '  ###  ',
    ' ##H## ',
    '#######',
    '#######',
    '#######',
    '#######',
    ' ##### ',
    '  #T#  ',
    '  ###  '], bumpers: [[3.5, 3.4, 0.3], [2.1, 4.5, 0.27], [4.9, 4.5, 0.27], [1.2, 2.9, 0.24], [5.8, 2.9, 0.24]] },
  { name: 'La Rampa', par: 3, map: [
    '#####',
    '##H##',
    '#####',
    ' vvv ',
    ' vvv ',
    ' ### ',
    ' ### ',
    ' #T# ',
    ' ### '], hts: [
    '22222',
    '22222',
    '22222',
    '00000',
    '00000',
    '00000',
    '00000',
    '00000',
    '00000'] },
  { name: 'Puente de Queso', par: 3, map: [
    ' ##### ',
    ' ###H# ',
    ' ##### ',
    ' SBSSS ',
    ' SBSSS ',
    ' SBSSS ',
    ' ##### ',
    ' ###T# ',
    ' ##### '] },
  { name: 'El Rodillo', par: 3, map: [
    ' ### ',
    '##H##',
    '#####',
    '#####',
    '#####',
    '#####',
    '#####',
    '##T##',
    ' ### '], pins: [[1.1, 4.5, 3.9, 4.5, 1.7, 0, 3.4, 0]] },
  { name: 'Zigzag', par: 3, map: [
    '####   ',
    '#H##   ',
    '#######',
    '   ####',
    '   ####',
    '#######',
    '####   ',
    '#T##   ',
    '####   '], walls: [[5.6, 6, 7, 4.6], [5.6, 2, 7, 3.4]] },
  { name: 'El Macarrón', par: 2, map: [
    '#####  ',
    '#H###  ',
    '#####  ',
    '       ',
    '  #####',
    '  #####',
    '  ##T##',
    '  #####'], pipes: [[5.5, 4.7, 3.6, 1.5, 180]] },
  { name: 'Molino Cortapizza', par: 3, map: [
    ' ##### ',
    ' ##H## ',
    ' ##### ',
    '#######',
    '#######',
    '#######',
    ' ##### ',
    ' ##T## ',
    ' ##### '], mills: [[3.5, 4.5, 1.55, 4, 7, 0.06, 1]] },
  { name: 'La Colina', par: 3, map: [
    '#####',
    '##H##',
    '#####',
    ' ^^^ ',
    ' ^^^ ',
    ' ### ',
    ' vvv ',
    ' vvv ',
    '#####',
    '##T##',
    '#####'], hts: [
    '00000',
    '00000',
    '00000',
    '00000',
    '00000',
    '22222',
    '00000',
    '00000',
    '00000',
    '00000',
    '00000'] },
  { name: 'La Harina', par: 3, map: [
    ' ####### ',
    ' #FFFFF# ',
    ' #FFHFF# ',
    ' ##FFF## ',
    ' ####### ',
    '  ##S##  ',
    '  ##S##  ',
    '  #####  ',
    '  ##T##  ',
    '  #####  '] },
  { name: 'El Embudo', par: 2, map: [
    '  ###  ',
    '  #H#  ',
    '  ###  ',
    ' ##### ',
    '#######',
    '#######',
    '#######',
    '###T###',
    '#######'], walls: [[0, 4.4, 2, 2.4], [7, 4.4, 5, 2.4]], bumpers: [[3.5, 4.2, 0.3]] },
  { name: 'Aceite de Oliva', par: 2, map: [
    ' SSS ',
    '#####',
    '##H##',
    '#OOO#',
    '#OOO#',
    '#OOO#',
    '#OOO#',
    '#####',
    '##T##',
    ' ### '] },
  { name: 'Doble Rodillo', par: 3, map: [
    ' ##### ',
    ' ##H## ',
    ' ##### ',
    ' ##### ',
    ' SSBSS ',
    ' SSBSS ',
    ' ##### ',
    ' ##### ',
    ' ##T## ',
    ' ##### '], pins: [[1.9, 6.6, 5.1, 6.6, 1.3, 0, 3.0, 0], [5.1, 3.3, 1.9, 3.3, 1.3, 0, 3.8, 0.3]] },
  { name: 'El Balcón', par: 3, map: [
    '#####  ',
    '#H###  ',
    '#######',
    '   ####',
    '   ####',
    '   ####',
    '   #T##',
    '   ####'], hts: [
    '0000000',
    '0000000',
    '0000000',
    '0000000',
    '0000000',
    '0003333',
    '0003333',
    '0003333'], bumpers: [[4.2, 2.6, 0.26]] },
  { name: 'La Isla', par: 4, map: [
    '#######',
    '#SSBSS#',
    '#S###S#',
    '#S#H#S#',
    '#S###S#',
    '#SSSSS#',
    '#######',
    '###T###',
    '#######'], walls: [[0, 1.3, 1.3, 0], [7, 1.3, 5.7, 0]] },
  { name: 'Pinball', par: 3, map: [
    '  #####  ',
    ' ###H### ',
    '#########',
    '#########',
    '#########',
    '#########',
    '#########',
    ' ####### ',
    '  ##T##  ',
    '   ###   '], bumpers: [[2.4, 3.1, 0.28], [6.6, 3.1, 0.28], [4.5, 4.4, 0.32], [1.4, 5.3, 0.26], [7.6, 5.3, 0.26], [3.1, 6.1, 0.26], [5.9, 6.1, 0.26]],
    boxes: [[4.5, 2.75, 1.5, 0.4, 0]] },
  { name: 'Gran Ciudad Pizza', par: 5, map: [
    '#####      ',
    '#H###      ',
    '#####      ',
    ' vvv       ',
    ' vvv       ',
    '#####SS####',
    '#####BB####',
    '#####SS####',
    '       ####',
    '       ####',
    '       #T##',
    '       ####'], hts: [
    '22222000000',
    '22222000000',
    '22222000000',
    '00000000000',
    '00000000000',
    '00000000000',
    '00000000000',
    '00000000000',
    '00000000000',
    '00000000000',
    '00000000000',
    '00000000000'], pins: [[7.9, 8.5, 10.1, 8.5, 1.3, 0, 3.2, 0]], mills: [[2.5, 6.6, 1.15, 3, 6, 0, -1]] },
];

/** Physics parameters for a round, read from CONFIG at call time. peques = assisted mode. */
export function physParams(C, peques) {
  const v = k => C[k].value;
  return {
    dt: 1 / v('physics_hz'), R: v('ball_r'), friction: v('friction'), drag: v('drag'), max_dist: v('max_dist'), min_power: v('min_power'),
    g: v('slope_gravity'), level_h: v('level_h'), wall_e: v('wall_bounce'), wall_r: v('wall_r'), rail_h: v('rail_h'),
    bumper_kick: v('bumper_kick'), mover_e: v('mover_bounce'), pin_r: v('pin_r'), blade_r: v('blade_r'),
    pipe_r: v('pipe_r'), pipe_time: v('pipe_time'), pipe_keep: v('pipe_keep'), pipe_min: v('pipe_min'), pipe_max: v('pipe_max'),
    flour_mult: v('flour_mult'), oil_mult: v('oil_mult'), rest_speed: v('rest_speed'), max_roll: v('max_roll'), pool_y: v('pool_y'),
    cup_r: peques ? v('peques_cup_r') : v('cup_r'), cup_speed: peques ? v('peques_cup_speed') : v('cup_speed'), cup_pull: v('cup_pull'),
    magnet_r: peques ? v('magnet_r') : 0, magnet_a: v('magnet_a'), magnet_vmax: v('magnet_vmax'),
    mover_k: peques ? v('peques_mover_speed') : 1, bridge_rails: !!peques,
  };
}

/** Launch speed for a power p in 0..1: the ball rolls p × max_dist tiles on flat green. */
export function speedFor(P, p) {
  const D = Math.max(P.min_power, Math.min(1, p)) * P.max_dist, a = P.friction, k = Math.max(1e-4, P.drag);
  let lo = 0, hi = 60;
  for (let i = 0; i < 40; i++) { const v = (lo + hi) / 2, d = v / k - a / (k * k) * Math.log(1 + k * v / a); if (d < D) lo = v; else hi = v; }
  return (lo + hi) / 2;
}

/** Turns a hole definition into collision data: tiles, rails, cliffs, obstacles and a tile distance map. */
export function buildHole(def, P) {
  const rows = def.map, R = rows.length, C = rows.reduce((m, s) => Math.max(m, s.length), 0), LH = P.level_h;
  const chr = (c, r) => (r < 0 || r >= R || c < 0 || c >= C) ? ' ' : (rows[r][c] || ' ');
  const lvl = (c, r) => { if (r < 0 || r >= R || !def.hts) return 0; const d = def.hts[r] && def.hts[r][c]; return d >= '0' && d <= '9' ? +d : 0; };
  const cells = [];
  let tee = null, cup = null;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const ch = chr(c, r);
    cells.push({ c, r, ch, solid: ch !== ' ' && ch !== '.' && ch !== 'S', h: lvl(c, r) * LH, ramp: null, fr: ch === 'F' ? P.flour_mult : ch === 'O' ? P.oil_mult : 1 });
    if (ch === 'T') tee = { x: c + 0.5, z: r + 0.5 };
    if (ch === 'H') cup = { x: c + 0.5, z: r + 0.5 };
  }
  for (const cl of cells) {
    const d = RAMP[cl.ch]; if (!d) continue;
    const [dx, dz] = d; let i = 0, cc = cl.c - dx, rr = cl.r - dz;
    while (chr(cc, rr) === cl.ch) { i++; cc -= dx; rr -= dz; }
    const hU = lvl(cc, rr) * LH; let n = i + 1; cc = cl.c + dx; rr = cl.r + dz;
    while (chr(cc, rr) === cl.ch) { n++; cc += dx; rr += dz; }
    const hD = lvl(cc, rr) * LH;
    cl.ramp = { dx, dz, i, n, hU, hD, slope: (hU - hD) / n };
  }
  const cellAt = (c, r) => (r < 0 || r >= R || c < 0 || c >= C) ? null : cells[r * C + c];
  /** Ground height inside a tile at world x, z. */
  function hIn(cl, x, z) {
    const q = cl.ramp; if (!q) return cl.h;
    const u = x - cl.c, v = z - cl.r, s = q.dx > 0 ? u : q.dx < 0 ? 1 - u : q.dz > 0 ? v : 1 - v;
    return q.hU + (q.hD - q.hU) * ((q.i + Math.max(0, Math.min(1, s))) / q.n);
  }
  function groundH(x, z) { const cl = cellAt(Math.floor(x), Math.floor(z)); return cl && cl.solid ? hIn(cl, x, z) : P.pool_y; }

  // ---- Rails (green next to nothing) and cliffs (two heights meeting) ----
  const walls = [], raw = [], noPass = new Set();
  function edge(A, B, x1, z1, x2, z2, o, ka, kb) {
    const sa = !!(A && A.solid), sb = !!(B && B.solid);
    if (!sa && !sb) return;
    if (sa !== sb) {
      const S = sa ? A : B, O = sa ? B : A;
      if (O && O.ch === 'S' && !(P.bridge_rails && S.ch === 'B')) return; // Peques: cheese bridges get handrails
      raw.push({ o, x1, z1, x2, z2, top: Math.max(hIn(S, x1, z1), hIn(S, x2, z2)) });
      return;
    }
    const a1 = hIn(A, x1, z1), a2 = hIn(A, x2, z2), b1 = hIn(B, x1, z1), b2 = hIn(B, x2, z2);
    if (Math.abs(a1 - b1) < 0.02 && Math.abs(a2 - b2) < 0.02) return;
    walls.push({ x1, z1, x2, z2, kind: 'cliff', r: 0.03, h1: Math.max(a1, b1), h2: Math.max(a2, b2) });
    if (b1 > a1 + 0.1 || b2 > a2 + 0.1) noPass.add(ka);
    if (a1 > b1 + 0.1 || a2 > b2 + 0.1) noPass.add(kb);
  }
  for (let r = 0; r < R; r++) for (let c = 0; c <= C; c++) edge(cellAt(c - 1, r), cellAt(c, r), c, r, c, r + 1, 'v', `${c - 1},${r}>${c},${r}`, `${c},${r}>${c - 1},${r}`);
  for (let r = 0; r <= R; r++) for (let c = 0; c < C; c++) edge(cellAt(c, r - 1), cellAt(c, r), c, r, c + 1, r, 'h', `${c},${r - 1}>${c},${r}`, `${c},${r}>${c},${r - 1}`);
  raw.sort((a, b) => a.o < b.o ? -1 : a.o > b.o ? 1 : a.o === 'v' ? (a.x1 - b.x1 || a.z1 - b.z1) : (a.z1 - b.z1 || a.x1 - b.x1));
  let cur = null;
  for (const e of raw) {
    if (cur && cur.o === e.o && Math.abs(cur.top - e.top) < 1e-6 && cur.x2 === e.x1 && cur.z2 === e.z1) { cur.x2 = e.x2; cur.z2 = e.z2; continue; }
    cur = { o: e.o, x1: e.x1, z1: e.z1, x2: e.x2, z2: e.z2, kind: 'rail', r: P.wall_r, top: e.top, show: true };
    walls.push(cur);
  }
  for (const w of def.walls || []) walls.push({ x1: w[0], z1: w[1], x2: w[2], z2: w[3], kind: 'rail', r: P.wall_r, top: Math.max(groundH(w[0] * 0.9 + w[2] * 0.1, w[1] * 0.9 + w[3] * 0.1), groundH(w[0] * 0.1 + w[2] * 0.9, w[1] * 0.1 + w[3] * 0.9), 0), show: true });
  const boxes = (def.boxes || []).map(b => ({ x: b[0], z: b[1], w: b[2], d: b[3], rot: (b[4] || 0) * Math.PI / 180 }));
  for (const b of boxes) {
    const cs = Math.cos(b.rot), sn = Math.sin(b.rot), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [b.x + sx * b.w / 2 * cs - sz * b.d / 2 * sn, b.z + sx * b.w / 2 * sn + sz * b.d / 2 * cs]);
    for (let i = 0; i < 4; i++) walls.push({ x1: k[i][0], z1: k[i][1], x2: k[(i + 1) % 4][0], z2: k[(i + 1) % 4][1], kind: 'rail', r: 0.02, top: 0, show: false });
  }
  const bucket = cells.map(() => []);
  walls.forEach((w, i) => {
    const m = w.r + P.R + 0.06;
    const c0 = Math.floor(Math.min(w.x1, w.x2) - m), c1 = Math.floor(Math.max(w.x1, w.x2) + m), r0 = Math.floor(Math.min(w.z1, w.z2) - m), r1 = Math.floor(Math.max(w.z1, w.z2) + m);
    for (let r = Math.max(0, r0); r <= Math.min(R - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(C - 1, c1); c++) bucket[r * C + c].push(i);
  });

  const bumpers = (def.bumpers || []).map(b => ({ x: b[0], z: b[1], r: b[2] }));
  const D2R = Math.PI / 180;
  const pins = (def.pins || []).map(p => ({ ax: p[0], az: p[1], bx: p[2], bz: p[3], len: p[4], ang: p[5] * D2R, period: p[6], phase: p[7] || 0 }));
  const mills = (def.mills || []).map(m => ({ x: m[0], z: m[1], r: m[2], n: m[3], period: m[4], phase: m[5] || 0, dir: m[6] || 1 }));
  const pipes = (def.pipes || []).map(p => ({ ax: p[0], az: p[1], bx: p[2], bz: p[3], dir: p[4] * D2R }));
  if (def.tee) tee = { x: def.tee[0], z: def.tee[1] };
  if (def.cup) cup = { x: def.cup[0], z: def.cup[1] };

  // ---- Tile distance to the cup (used by the solver and to face the camera) ----
  const D = cells.map(() => Infinity), q = [];
  const ci = (Math.floor(cup.z)) * C + Math.floor(cup.x); D[ci] = 0; q.push(ci);
  const railEdge = new Set();
  for (const w of walls) if (w.kind === 'rail' && w.o) {
    if (w.o === 'v') for (let z = w.z1; z < w.z2; z++) { railEdge.add(`${w.x1 - 1},${z}>${w.x1},${z}`); railEdge.add(`${w.x1},${z}>${w.x1 - 1},${z}`); }
    else for (let x = w.x1; x < w.x2; x++) { railEdge.add(`${x},${w.z1 - 1}>${x},${w.z1}`); railEdge.add(`${x},${w.z1}>${x},${w.z1 - 1}`); }
  }
  while (q.length) {
    const i = q.shift(), c = i % C, r = (i - c) / C;
    const from = [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]];
    for (const [pc, pr] of from) {
      const pcell = cellAt(pc, pr); if (!pcell || !pcell.solid) continue;
      const k = `${pc},${pr}>${c},${r}`; if (noPass.has(k) || railEdge.has(k)) continue;
      const j = pr * C + pc; if (D[j] > D[i] + 1) { D[j] = D[i] + 1; q.push(j); }
    }
    for (const p of pipes) if (Math.floor(p.bx) === c && Math.floor(p.bz) === r) { const j = Math.floor(p.az) * C + Math.floor(p.ax); if (D[j] > D[i] + 1) { D[j] = D[i] + 1; q.push(j); } }
  }
  return { def, R, C, cells, cellAt, hIn, groundH, walls, bucket, bumpers, boxes, pins, mills, pipes, tee, cup, D };
}

/** Where a rolling pin is at time t (and how fast it moves). */
export function pinPose(P, p, t) {
  const w = TAU * P.mover_k / p.period, ph = w * t + p.phase * TAU, s = 0.5 - 0.5 * Math.cos(ph), ds = 0.5 * Math.sin(ph) * w;
  const cx = p.ax + (p.bx - p.ax) * s, cz = p.az + (p.bz - p.az) * s, hx = Math.cos(p.ang) * p.len / 2, hz = Math.sin(p.ang) * p.len / 2;
  return { cx, cz, ux: (p.bx - p.ax) * ds, uz: (p.bz - p.az) * ds, x1: cx - hx, z1: cz - hz, x2: cx + hx, z2: cz + hz };
}
/** Windmill angle at time t. */
export function millAngle(P, m, t) { return (TAU * P.mover_k / m.period * t + m.phase * TAU) * m.dir; }

/** A new ball state at the tee. ev (array or null) collects sound/effect events. */
export function makeSim(H) {
  return { x: H.tee.x, z: H.tee.z, vx: 0, vz: 0, t: 0, st: 'rest', lx: H.tee.x, lz: H.tee.z, rollT: 0, restT: 0, pipeT: 0, pipeI: -1, pipeV: 0, lip: false, ev: null };
}
/** Starts a putt: ang in radians (0 = +x, π/2 = +z), speed in tiles/s. */
export function shoot(S, ang, speed) {
  S.lx = S.x; S.lz = S.z; S.vx = Math.cos(ang) * speed; S.vz = Math.sin(ang) * speed; S.st = 'roll'; S.rollT = 0; S.restT = 0; S.lip = false;
}

/** Ball vs capsule (segment + radius) moving with velocity (ux, uz) at the contact. Returns the impact speed or 0. */
function capsule(S, P, x1, z1, x2, z2, rad, e, ux, uz, spin) {
  const ex = x2 - x1, ez = z2 - z1, l2 = ex * ex + ez * ez;
  let t = l2 > 1e-9 ? ((S.x - x1) * ex + (S.z - z1) * ez) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = x1 + ex * t, pz = z1 + ez * t; let nx = S.x - px, nz = S.z - pz; const d2 = nx * nx + nz * nz, rr = rad + P.R;
  if (d2 >= rr * rr) return 0;
  let d = Math.sqrt(d2);
  if (d < 1e-6) { const l = Math.sqrt(l2) || 1; nx = -ez / l; nz = ex / l; if (nx * S.vx + nz * S.vz > 0) { nx = -nx; nz = -nz; } d = 0; } else { nx /= d; nz /= d; }
  if (spin) { ux = -spin.w * (pz - spin.z); uz = spin.w * (px - spin.x); }
  S.x += nx * (rr - d); S.z += nz * (rr - d);
  const rvx = S.vx - ux, rvz = S.vz - uz, vn = rvx * nx + rvz * nz;
  if (vn >= 0) return 0.0001;
  S.vx -= (1 + e) * vn * nx; S.vz -= (1 + e) * vn * nz;
  return -vn;
}

/** Advances the ball one fixed step (P.dt). Moving obstacles follow S.t, so the same state always replays the same. */
export function step(H, P, S) {
  const dt = P.dt; S.t += dt;
  const st = S.st;
  if (st === 'sunk' || st === 'wet' || st === 'out') return;
  if (st === 'pipe') {
    S.pipeT -= dt;
    if (S.pipeT <= 0) { const p = H.pipes[S.pipeI]; S.x = p.bx; S.z = p.bz; S.vx = Math.cos(p.dir) * S.pipeV; S.vz = Math.sin(p.dir) * S.pipeV; S.st = 'roll'; S.pipeI = -1; if (S.ev) S.ev.push({ k: 'pipeOut' }); }
    return;
  }
  const rest = st === 'rest';
  if (rest && !H.pins.length && !H.mills.length) return;
  const cl = H.cellAt(Math.floor(S.x), Math.floor(S.z));
  if (!cl || !cl.solid) { if (!rest) S.st = cl && cl.ch === 'S' ? 'wet' : 'out'; return; }
  if (!rest) {
    let slopeA = 0;
    if (cl.ramp) { slopeA = P.g * cl.ramp.slope; S.vx += cl.ramp.dx * slopeA * dt; S.vz += cl.ramp.dz * slopeA * dt; }
    const dcx = H.cup.x - S.x, dcz = H.cup.z - S.z, dc = Math.sqrt(dcx * dcx + dcz * dcz);
    let sp = Math.sqrt(S.vx * S.vx + S.vz * S.vz), pull = 0;
    if (P.magnet_r > 0 && dc < P.magnet_r && dc > 1e-4 && sp < P.magnet_vmax) { pull = P.magnet_a; S.vx += dcx / dc * pull * dt; S.vz += dcz / dc * pull * dt; }
    if (dc < P.cup_r) {
      if (sp < P.cup_speed * (0.5 + 0.5 * (1 - dc / P.cup_r))) { S.st = 'sunk'; S.x = H.cup.x; S.z = H.cup.z; S.vx = S.vz = 0; return; }
      if (dc > 1e-4) { S.vx += dcx / dc * P.cup_pull * dt; S.vz += dcz / dc * P.cup_pull * dt; }
      if (!S.lip) { S.lip = true; if (S.ev) S.ev.push({ k: 'lip' }); }
    }
    sp = Math.sqrt(S.vx * S.vx + S.vz * S.vz);
    const mu = P.friction * cl.fr, dec = (mu + P.drag * sp) * dt;
    if (dec >= sp) { S.vx = 0; S.vz = 0; sp = 0; } else { const k = (sp - dec) / sp; S.vx *= k; S.vz *= k; sp -= dec; }
    S.rollT += dt;
    if (sp < P.rest_speed && Math.abs(slopeA) < mu && pull < mu) { S.restT += dt; if (S.restT > 0.1) { S.st = 'rest'; S.vx = S.vz = 0; } } else S.restT = 0;
    if (S.rollT > P.max_roll) { S.st = 'rest'; S.vx = S.vz = 0; }
    S.x += S.vx * dt; S.z += S.vz * dt;
  }
  const c2 = Math.floor(S.x), r2 = Math.floor(S.z);
  if (c2 < 0 || r2 < 0 || c2 >= H.C || r2 >= H.R) { if (!rest) S.st = 'out'; return; }
  let hit = 0;
  if (!rest) {
    const list = H.bucket[r2 * H.C + c2];
    let hb = -1e9;
    for (let i = 0; i < list.length; i++) {
      const w = H.walls[list[i]];
      if (w.kind === 'cliff') {
        // A cliff only stops a ball that is below its top and rolling into it.
        const ex = w.x2 - w.x1, ez = w.z2 - w.z1; let t = ((S.x - w.x1) * ex + (S.z - w.z1) * ez) / (ex * ex + ez * ez); t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = w.x1 + ex * t, pz = w.z1 + ez * t, nx = S.x - px, nz = S.z - pz;
        if (nx * nx + nz * nz >= (w.r + P.R) * (w.r + P.R) || nx * S.vx + nz * S.vz >= 0) continue;
        if (hb < -1e8) hb = H.groundH(S.x, S.z);
        if (hb > w.h1 + (w.h2 - w.h1) * t - 0.1) continue;
      }
      const s = capsule(S, P, w.x1, w.z1, w.x2, w.z2, w.r, P.wall_e, 0, 0, null);
      if (s > hit) hit = s;
    }
    if (hit > 0.4 && S.ev) S.ev.push({ k: 'wall', s: hit });
    for (let i = 0; i < H.bumpers.length; i++) {
      const b = H.bumpers[i], nx0 = S.x - b.x, nz0 = S.z - b.z, rr = b.r + P.R, d2 = nx0 * nx0 + nz0 * nz0;
      if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2) || 1e-6, nx = nx0 / d, nz = nz0 / d; S.x = b.x + nx * rr; S.z = b.z + nz * rr;
      let vn = S.vx * nx + S.vz * nz; if (vn < 0) { S.vx -= 2 * vn * nx; S.vz -= 2 * vn * nz; vn = -vn; }
      if (vn < P.bumper_kick) { S.vx += (P.bumper_kick - vn) * nx; S.vz += (P.bumper_kick - vn) * nz; }
      if (S.ev) S.ev.push({ k: 'bump', i });
    }
    for (let i = 0; i < H.pipes.length; i++) {
      const p = H.pipes[i], dx = S.x - p.ax, dz = S.z - p.az;
      if (dx * dx + dz * dz < P.pipe_r * P.pipe_r) {
        const sp = Math.sqrt(S.vx * S.vx + S.vz * S.vz);
        S.st = 'pipe'; S.pipeI = i; S.pipeT = P.pipe_time; S.pipeV = Math.max(P.pipe_min, Math.min(P.pipe_max, sp * P.pipe_keep)); S.vx = S.vz = 0;
        if (S.ev) S.ev.push({ k: 'pipeIn' }); return;
      }
    }
  }
  // Moving obstacles also push a ball that is standing still.
  let mhit = 0;
  for (let i = 0; i < H.pins.length; i++) {
    const p = H.pins[i]; if (Math.abs(S.x - (p.ax + p.bx) / 2) + Math.abs(S.z - (p.az + p.bz) / 2) > Math.abs(p.bx - p.ax) + Math.abs(p.bz - p.az) + p.len + 1) continue;
    const q = pinPose(P, p, S.t); const s = capsule(S, P, q.x1, q.z1, q.x2, q.z2, P.pin_r, P.mover_e, q.ux, q.uz, null);
    if (s > mhit) mhit = s;
  }
  for (let i = 0; i < H.mills.length; i++) {
    const m = H.mills[i], dx = S.x - m.x, dz = S.z - m.z, reach = m.r + P.R + P.blade_r + 0.05;
    if (dx * dx + dz * dz > reach * reach) continue;
    const a0 = millAngle(P, m, S.t), spin = { x: m.x, z: m.z, w: TAU * P.mover_k / m.period * m.dir };
    for (let k = 0; k < m.n; k++) {
      const a = a0 + k * TAU / m.n; const s = capsule(S, P, m.x, m.z, m.x + Math.cos(a) * m.r, m.z + Math.sin(a) * m.r, P.blade_r, P.mover_e, 0, 0, spin);
      if (s > mhit) mhit = s;
    }
    const s = capsule(S, P, m.x, m.z, m.x, m.z, 0.2, P.mover_e, 0, 0, null); if (s > mhit) mhit = s;
  }
  if (mhit > 0) {
    if (rest) { S.st = 'roll'; S.rollT = 0; S.restT = 0; }
    if (mhit > 0.4 && S.ev) S.ev.push({ k: 'mover', s: mhit });
    const sp = Math.sqrt(S.vx * S.vx + S.vz * S.vz), cap = 16; if (sp > cap) { S.vx *= cap / sp; S.vz *= cap / sp; }
  }
}

/** Steps until the ball stops, sinks or is lost. Returns the final state name. */
export function runShot(H, P, S, maxSteps = 8000) {
  for (let i = 0; i < maxSteps && (S.st === 'roll' || S.st === 'pipe'); i++) step(H, P, S);
  return S.st;
}

/**
 * Debug solver: beam search over (angle, power) putts with the real physics.
 * Returns { strokes, shots: [[angleDeg, power], …] } or null when the hole was not sunk within o.max strokes.
 */
export function solveHole(H, P, o = {}) {
  const NA = o.angles || 120, NP = o.powers || 12, BEAM = o.beam || 5, MAX = o.max || 6;
  const heur = S => { const d = H.D[Math.floor(S.z) * H.C + Math.floor(S.x)], e = Math.hypot(S.x - H.cup.x, S.z - H.cup.z); return d <= 1 ? e : d + e * 0.15; };
  let beam = [{ S: makeSim(H), shots: [] }];
  if (o.from) Object.assign(beam[0].S, o.from, { ev: null });
  for (let depth = 1; depth <= MAX; depth++) {
    const cands = [];
    for (const node of beam) for (let ia = 0; ia < NA; ia++) for (let ip = 1; ip <= NP; ip++) {
      const S = { ...node.S, ev: null }, ang = ia / NA * TAU, pw = ip / NP;
      shoot(S, ang, speedFor(P, pw));
      const end = runShot(H, P, S), shots = [...node.shots, [Math.round(ia / NA * 3600) / 10, Math.round(pw * 1000) / 1000]];
      if (end === 'sunk') return { strokes: depth, shots };
      if (end === 'rest') cands.push({ S, shots, score: heur(S) });
    }
    cands.sort((a, b) => a.score - b.score);
    const seen = new Set(); beam = [];
    for (const c of cands) { const k = Math.round(c.S.x * 2) + ',' + Math.round(c.S.z * 2); if (seen.has(k)) continue; seen.add(k); beam.push(c); if (beam.length >= BEAM) break; }
    if (!beam.length) return null;
  }
  return null;
}

// =======================================================================================
// The game
// =======================================================================================
const HOME = '/games/pumocman/home/';
const PLAYER_COL = ['#ffffff', '#ffd84a', '#c9a6ff', '#8ff0c0'];
const PLAYER_DOT = ['#e3173e', '#ffb800', '#8a4dff', '#17b877'];

const MARKUP = `
<div class="stage"></div>
<div class="vign"></div>

<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <img class="emb" src="${HOME}emblem.webp" alt="PUMO">
    <h1 class="logo">PUMO <b>Golf</b></h1>
    <p class="tag">Minigolf por Ciudad Pizza. ¡Mete la bola con pocos golpes!</p>
    <div class="opt"><span>Modo</span><div class="chips" role="group" aria-label="Modo de juego">
      <button class="chip" data-mode="peques">\uE691 Peques</button>
      <button class="chip" data-mode="normal">\uE64A Normal</button>
    </div></div>
    <div class="opt"><span>Jugadores</span><div class="chips" role="group" aria-label="Jugadores">
      <button class="chip sq" data-players="1">1</button><button class="chip sq" data-players="2">2</button><button class="chip sq" data-players="3">3</button><button class="chip sq" data-players="4">4</button>
    </div></div>
    <div class="opt"><span>Hoyos</span><div class="chips" role="group" aria-label="Hoyos">
      <button class="chip" data-holes="9">9</button><button class="chip" data-holes="18">18</button>
    </div></div>
    <button class="btn go big" data-a="play">\uE675 Jugar</button>
    <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
    <p class="best"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic p-drag"><i class="pb"></i><i class="pdots"></i><span class="hand">\uE648</span></div><p><b>Arrastra hacia atrás</b> y suelta: la bola sale hacia el otro lado, por la línea de puntos.</p></li>
      <li><div class="pic p-pow"><i class="bar"><i></i></i></div><p><b>Cuanto más lejos</b> arrastras, <b>más fuerte</b> es el golpe.</p></li>
      <li><div class="pic p-cup"><i class="flag"></i><i class="cup"></i><i class="pb"></i></div><p><b>Mete la bola en el hoyo</b> con pocos golpes. Menos que el par… ¡estrellas!</p></li>
      <li><div class="pic p-sauce"><i class="pool"></i><i class="pb"></i><em>+1</em></div><p><b>¡Cuidado con la salsa!</b> Si la bola cae, vuelve atrás y sumas 1 golpe.</p></li>
      <li><div class="pic p-cam"><span>\uE64D</span><span class="eye">\uE63A</span></div><p><b>Gira la cámara</b> con dos dedos (o botón derecho) y toca <b>\uE63A</b> para ver todo el hoyo.</p></li>
    </ol>
    <p class="keys">Teclado: <b>← →</b> apuntar · <b>↑ ↓</b> fuerza · <b>Espacio</b> golpear · <b>V</b> ver hoyo · <b>Esc</b> pausa</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="play">¡A jugar!</button>
    </div>
  </div>
</section>

<section class="scr game" data-s="game">
  <header class="hud">
    <button class="hbtn" data-a="pause" aria-label="Pausa">\uE671</button>
    <div class="hpill hole"><span class="golfBrand"><img src="${HOME}emblem.webp" alt=""><strong>PUMO</strong></span><div><b class="h-num">Hoyo 1</b><small class="h-par">Par 2</small></div></div>
    <div class="hpill who"><i class="dot"></i><div><b class="h-who">Golpes</b><small class="h-str">0</small></div></div>
    <span class="sp"></span>
    <button class="hbtn" data-a="view" aria-label="Ver hoyo">\uE63A</button>
    <button class="hbtn" data-a="card" aria-label="Tarjeta">\uE624</button>
  </header>
  <button class="rot l" data-rot="-1" aria-label="Girar cámara a la izquierda">\uE679</button>
  <button class="rot r" data-rot="1" aria-label="Girar cámara a la derecha">\uE678</button>
  <div class="bottom">
    <div class="tip"></div>
    <div class="power"><i></i><b></b></div>
  </div>
  <div class="pull"></div>
  <div class="banner"></div>
</section>

<div class="modal"><div class="card"></div></div>
<div class="fx"></div>
`;

/**
 * Mounts Pumo Golf into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, listeners, sound and WebGL and empties root.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels (only for DOM effects; the game itself runs on game time). */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  let dead = false;

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const angLerp = (a, b, t) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * t; };
  const DEBUG = !!params.get('debug');

  // ---- Randomness: decoration through rng(); effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  const fx = makeRng(SEED * 7919 + 13);

  // ---- Save ----
  const KEY = 'pumo.pumo_golf.save';
  let SAVE = { v: 1, muted: false, mode: 'normal', players: 1, holes: 18, best: {}, played: 0 };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) SAVE = { ...SAVE, ...s, best: { ...(s.best || {}) } }; } catch (e) { /* no save */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }

  // ---- Sound (synthesized) ----
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * tune.volume), t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  let noiseBuf = null;
  function noise(d, v, freq, q = 1, type = 'bandpass', delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    if (!noiseBuf) { const n = a.sampleRate * 2; noiseBuf = a.createBuffer(1, n, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = fx() * 2 - 1; }
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(Math.max(0.0002, v * tune.volume), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(f).connect(g).connect(a.destination); s.start(t0, fx() * 1.5); s.stop(t0 + d + 0.02);
  }
  const sfx = {
    click: () => tone(660, 0.06, 'square', 0.08),
    putt: p => { noise(0.05, 0.25 + p * 0.3, 1800, 1.2); tone(300 + p * 260, 0.09, 'triangle', 0.25 + p * 0.2, 160); },
    wall: s => { const v = clamp(s / 8, 0.08, 0.5); tone(520 + fx() * 80, 0.05, 'triangle', v, 300); noise(0.03, v * 0.6, 2400, 2); },
    bump: () => { tone(260, 0.16, 'sine', 0.35, 720); tone(880, 0.08, 'triangle', 0.14, 1200, 0.02); },
    pin: () => { tone(180, 0.09, 'triangle', 0.3, 120); noise(0.05, 0.2, 700, 1.5); },
    lip: () => tone(900, 0.07, 'sine', 0.14, 1300),
    sink: () => { noise(0.1, 0.3, 500, 1, 'lowpass'); tone(196, 0.16, 'sine', 0.35, 98); [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, 0, 0.12 + i * 0.07)); },
    ace: () => { [523, 659, 784, 1046, 1319, 1568].forEach((f, i) => tone(f, 0.26, 'triangle', 0.22, 0, i * 0.08)); noise(1.2, 0.16, 1500, 0.5, 'bandpass', 0.15); },
    splash: () => { noise(0.4, 0.4, 420, 0.8, 'lowpass'); tone(240, 0.3, 'sine', 0.25, 70); },
    no: () => { tone(330, 0.18, 'triangle', 0.16); tone(247, 0.3, 'triangle', 0.16, 0, 0.16); },
    pipe: () => { tone(300, 0.5, 'sine', 0.2, 900); noise(0.5, 0.12, 900, 3); },
    pipeOut: () => tone(900, 0.2, 'sine', 0.2, 400),
    turn: () => { tone(523, 0.1, 'triangle', 0.16); tone(784, 0.14, 'triangle', 0.16, 0, 0.09); },
    star: i => tone(880 * Math.pow(1.26, i), 0.22, 'triangle', 0.2),
    cheer: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.2, 0, i * 0.08)); noise(1.0, 0.14, 1500, 0.5, 'bandpass', 0.1); },
    land: () => tone(200, 0.06, 'sine', 0.2, 120),
  };
  function setMuted(m) {
    SAVE.muted = m; persist();
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), game: $('.game'), hNum: $('.h-num'), hPar: $('.h-par'), hWho: $('.h-who'), hStr: $('.h-str'), dot: $('.who .dot'),
    tip: $('.tip'), power: $('.power'), powerFill: $('.power i'), powerTxt: $('.power b'), pull: $('.pull'), banner: $('.banner'),
    modal: $('.modal'), card: $('.card'), fxl: $('.fx'), best: $('.best'),
  };
  let screen = 'title';
  function show(name) { screen = name; root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name)); root.dataset.scr = name; }

  // =====================================================================================
  // Three.js: renderer, scene, shared resources
  // =====================================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: DEBUG });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'cv';
  E.stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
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
  const embTex = track(loader.load(HOME + 'emblem.webp')); embTex.colorSpace = THREE.SRGBColorSpace; embTex.anisotropy = 4;
  const std = (color, roughness = 0.6, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const geo = g => track(g);
  /** Mesh with shadows. */
  function mesh(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }

  // Warm sky + gingham tablecloth under the islands
  scene.background = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd9a0'); gr.addColorStop(0.55, '#ffe9c9'); gr.addColorStop(1, '#ffc3a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#ffdcb8', 26, 60);
  const clothTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#fff6e8'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(227,23,62,.3)'; g.fillRect(0, 0, w / 2, h); g.fillRect(0, 0, w, h / 2);
  }, [58, 58]);
  const cloth = mesh(geo(new THREE.PlaneGeometry(130, 130)), std('#ffffff', 0.95, { map: clothTex }), false, true);
  cloth.rotation.x = -Math.PI / 2; cloth.position.y = -0.5; scene.add(cloth);

  // ---- Lights (one shadow light) ----
  scene.add(new THREE.HemisphereLight('#fff1d6', '#c98a5a', 1.0));
  const key = new THREE.DirectionalLight('#fff2dc', 2.5);
  key.castShadow = true;
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 3;
  scene.add(key, key.target);

  // ---- Shared geometry and materials ----
  const M = {
    terrain: track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, flatShading: true })),
    sauce: track(new THREE.MeshPhysicalMaterial({ color: '#d2261a', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.15, emissive: '#5a0a05', emissiveIntensity: 0.35 })),
    rail: std('#fff3dc', 0.55), post: std('#e3173e', 0.45), wood: std('#d8a86a', 0.6), woodDark: std('#9b6233', 0.65),
    olive: std('#2c2a33', 0.25), oliveG: std('#6f8f2a', 0.3), pimiento: std('#e3173e', 0.4), cheese: std('#ffc93a', 0.5), steel: std('#dfe3ea', 0.2, { metalness: 0.85 }),
    pasta: std('#f6c445', 0.45), dark: track(new THREE.MeshBasicMaterial({ color: '#1b1024' })), white: std('#ffffff', 0.4), red: std('#e3173e', 0.5),
    leaf: std('#3f9a3a', 0.6), trunk: std('#8a5a33', 0.8), roofR: std('#e3173e', 0.6), roofP: std('#8a4dff', 0.6), win: track(new THREE.MeshStandardMaterial({ color: '#ffe9a0', emissive: '#ffcf2e', emissiveIntensity: 0.6, roughness: 0.4 })),
    house: ['#fff3dc', '#ffd9c2', '#e6d6ff', '#d2f2e0', '#ffe9a8'].map(c => std(c, 0.8)),
    pepperoni: std('#c8321e', 0.55), mush: std('#f3e6d0', 0.7), mushCap: std('#c9a27a', 0.6),
    emblem: track(new THREE.MeshStandardMaterial({ map: embTex, transparent: true, alphaTest: 0.35, roughness: 0.5, side: THREE.DoubleSide })),
    board: std('#fff8ec', 0.6), dots: track(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false })),
    ring: track(new THREE.MeshBasicMaterial({ color: '#fff8ec' })), tee: std('#e3173e', 0.6),
    trail: track(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })),
    part: track(new THREE.MeshBasicMaterial({ color: '#ffffff' })),
  };
  const GEO = {
    box: geo(new THREE.BoxGeometry(1, 1, 1)), cyl: geo(new THREE.CylinderGeometry(1, 1, 1, 20)), cyl8: geo(new THREE.CylinderGeometry(1, 1, 1, 10)),
    sph: geo(new THREE.SphereGeometry(1, 18, 12)), sphLo: geo(new THREE.IcosahedronGeometry(1, 1)), cone4: geo(new THREE.ConeGeometry(1, 1, 4)), cone: geo(new THREE.ConeGeometry(1, 1, 14)),
    disc: geo(new THREE.CircleGeometry(1, 24)), plane: geo(new THREE.PlaneGeometry(1, 1)), ring: geo(new THREE.RingGeometry(1, 1.16, 28)),
  };
  GEO.disc.rotateX(-Math.PI / 2); GEO.ring.rotateX(-Math.PI / 2);

  // =====================================================================================
  // Pumo, the golfer (same model as Pumo Pizzaiolo 3D) + putter
  // =====================================================================================
  const pumo = new THREE.Group(); scene.add(pumo);
  const PR = 0.78, PS = 0.5;
  pumo.scale.setScalar(PS);
  const purple = track(new THREE.MeshPhysicalMaterial({ color: '#8a4dff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d6b8ff') }));
  const pBody = new THREE.Group(); pumo.add(pBody);
  const body = mesh(geo(new THREE.SphereGeometry(PR, 40, 28)), purple); pBody.add(body);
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
  // Print once and share across all eighteen holes.
  const wordmark = track(new THREE.MeshBasicMaterial({toneMapped:false,map:canvasTex(512,160,(c,w,h)=>{
    c.fillStyle='#db1136'; c.fillRect(0,0,w,h);
    c.fillStyle='#ffcf2e'; c.fillRect(0,h-10,w,10);
    c.textAlign='center'; c.fillStyle='#fff'; c.font='900 134px Arial';
    c.fillText('PUMO',w/2,125,472);
  })}));
  const bandPrint = canvasTex(1024,120,(c,w,h)=>{
    c.fillStyle='#d81035'; c.fillRect(0,0,w,h);
    c.fillStyle='#ffcf2e'; c.fillRect(0,6,w,6); c.fillRect(0,h-12,w,6);
    c.fillStyle='#fff'; c.textAlign='center'; c.font='900 79px Arial';
    for(let i=0;i<4;i++) c.fillText('PUMO',128+i*256,89,217);
  });
  const uniform=std('#fff',.74,{map:bandPrint});
  const hatMat = track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#fff4e0') }));
  const hat = new THREE.Group(); hat.position.y = PR * 0.78; hat.rotation.z = -0.12; pBody.add(hat);
  const hatBand = mesh(geo(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 32, 1, false, -Math.PI/4)), [uniform,hatMat,hatMat]); hatBand.position.y = 0.12; hat.add(hatBand);
  const puffG = geo(new THREE.SphereGeometry(0.27, 18, 14));
  [[0, 0.5, 0], [0.22, 0.42, 0.1], [-0.22, 0.42, 0.08], [0.06, 0.44, -0.22], [-0.1, 0.62, -0.05], [0.12, 0.6, 0.12]].forEach(([x, y, z]) => { const p = mesh(puffG, hatMat); p.position.set(x, y, z); hat.add(p); });
  const headGroup = new THREE.Group();
  headGroup.add(...pBody.children.slice());
  headGroup.scale.setScalar(.81); headGroup.position.y=.41; pBody.add(headGroup);
  const polo = mesh(geo(new THREE.CylinderGeometry(.56,.51,.64,40,1,false,-Math.PI/4)),[uniform,M.red,M.red]);
  polo.position.y=-.43; pBody.add(polo);
  const collar = mesh(geo(new THREE.TorusGeometry(.49,.065,8,36)),M.white);
  collar.rotation.x=Math.PI/2; collar.position.y=-.14; pBody.add(collar);
  const sleeveG=geo(new THREE.CylinderGeometry(.17,.225,.32,16));
  const trimG=geo(new THREE.CylinderGeometry(.176,.184,.058,16));
  const armG = geo(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12));
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * .49, -.24, .1);
    const a = mesh(armG, purple); a.position.set(sx * .31, -.25, 0); a.rotation.z = sx * 0.9; piv.add(a);
    const sleeve=mesh(sleeveG,M.red), trim=mesh(trimG,M.white);
    sleeve.position.set(sx*.11,-.09,0); trim.position.set(sx*.22,-.18,0);
    sleeve.rotation.z=trim.rotation.z=sx*.9;
    piv.add(sleeve,trim);
    pBody.add(piv); arms.push({ piv, sx });
  }
  // Putter: pivots in front of his belly and swings along his local x (the aim direction).
  const putter = new THREE.Group(); putter.position.set(0, 0.1, 0.9); pBody.add(putter);
  {
    const head = new THREE.Vector3(0, -0.84, 0.3), len = head.length();
    const shaft = mesh(GEO.cyl8, M.steel); shaft.scale.set(0.028, len, 0.028); shaft.position.copy(head).multiplyScalar(0.5);
    shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), head.clone().normalize().negate());
    const grip = mesh(GEO.cyl8, M.red); grip.scale.set(0.045, 0.3, 0.045); grip.position.copy(head).multiplyScalar(0.12); grip.quaternion.copy(shaft.quaternion);
    const hd = mesh(GEO.box, M.red); hd.scale.set(0.16, 0.12, 0.3); hd.position.copy(head); hd.position.y += 0.03;
    putter.add(shaft, grip, hd);
  }
  const PU = { x: 0, z: 0, y: 0, tx: 0, tz: 0, face: 0, mood: 'happy', moodT: 0, hop: 0, hopPh: 0, cheer: 0, blink: 2, swing: -1, swingP: 0, back: 0, snap: true };
  /** Sets Pumo's face for a while: happy, wow, worried, sad. */
  function mood(m, secs = 2.5) { PU.mood = m; PU.moodT = secs; }
  function hop(n = 1) { PU.hop = Math.max(PU.hop, n); }
  function cheer(secs = 2) { PU.cheer = secs; mood('wow', secs); hop(1); }

  // =====================================================================================
  // Ball, aim preview, trail, particles
  // =====================================================================================
  const ballTex = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e3173e'; g.fillRect(0, h * 0.42, w, h * 0.16);
    g.fillStyle = '#8a4dff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(16 + i * 32, h * 0.2, 5, 0, TAU); g.fill(); g.beginPath(); g.arc(32 + i * 32, h * 0.8, 5, 0, TAU); g.fill(); }
  });
  const ballMat = std('#ffffff', 0.25, { map: ballTex });
  const ball = mesh(geo(new THREE.SphereGeometry(1, 24, 16)), ballMat); scene.add(ball);
  const BV = { x: 0, z: 0, y: 0, vy: 0, px: 0, pz: 0, sink: 0, scale: 1, trailT: 0 };

  const NDOT = 56;
  const dots = new THREE.InstancedMesh(GEO.disc, M.dots, NDOT); dots.frustumCulled = false; dots.renderOrder = 3; dots.count = 0; scene.add(dots);
  const arrow = new THREE.Group(); scene.add(arrow); arrow.visible = false;
  const arrowMat = track(new THREE.MeshBasicMaterial({ color: '#ffcf2e' }));
  { const sh = new THREE.Mesh(GEO.box, arrowMat); sh.scale.set(1, 0.02, 0.07); sh.position.x = 0.5; const hd = new THREE.Mesh(GEO.cone, arrowMat); hd.scale.set(0.11, 0.24, 0.11); hd.rotation.z = -Math.PI / 2; hd.position.x = 1; arrow.add(sh, hd); arrow.userData = { sh, hd }; }
  const endRing = new THREE.Mesh(GEO.ring, M.dots); endRing.visible = false; endRing.renderOrder = 3; scene.add(endRing);
  const NTR = 26;
  const trail = new THREE.InstancedMesh(GEO.disc, M.trail, NTR); trail.frustumCulled = false; trail.count = 0; trail.renderOrder = 2; scene.add(trail);
  const trailPts = [];
  const NPART = 40;
  const partMesh = new THREE.InstancedMesh(GEO.sphLo, M.part, NPART); partMesh.frustumCulled = false; partMesh.count = 0; scene.add(partMesh);
  partMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NPART * 3).fill(1), 3);
  const parts = [];
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), c3 = new THREE.Color(), tmpV = new THREE.Vector3();
  /** Sprays n little blobs from a point. */
  function burst(x, y, z, n, color, speed = 2.5, up = 3.5, size = 0.06) {
    for (let i = 0; i < n && parts.length < NPART; i++) { const a = fx() * TAU, s = speed * (0.4 + fx() * 0.6); parts.push({ x, y, z, vx: Math.cos(a) * s, vy: up * (0.5 + fx() * 0.6), vz: Math.sin(a) * s, life: 0.7 + fx() * 0.5, t: 0, size: size * (0.6 + fx() * 0.8), color }); }
  }
  function partsUpdate(dt) {
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; } p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    partMesh.count = parts.length;
    parts.forEach((p, i) => { const k = p.size * (1 - p.t / p.life); m4.compose(v3.set(p.x, p.y, p.z), q4.identity(), s3.set(k, k, k)); partMesh.setMatrixAt(i, m4); partMesh.setColorAt(i, c3.set(p.color)); });
    partMesh.instanceMatrix.needsUpdate = true; if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
  }

  // =====================================================================================
  // Course builder: one group per hole, disposed when the next hole is built
  // =====================================================================================
  let course = null, holeDisp = [], H = null, P = null, S = null, HV = null;
  const hgeo = g => { holeDisp.push(g); return g; };
  function clearCourse() {
    if (course) { scene.remove(course); course.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
    holeDisp.forEach(g => g.dispose()); holeDisp = []; course = null; HV = null;
  }
  const COL = {
    g1: '#79c94e', g2: '#6bbb43', r1: '#62b03c', r2: '#55a233', b1: '#ffcf4a', b2: '#f7bd2e', f1: '#f8eed9', f2: '#f0e2c6', o1: '#e3cc55', o2: '#d8be45',
    side: '#c58b4a', c1: '#efc27c', c2: '#e6b468', cside: '#c98f4e',
  };
  /** Builds the 3D diorama for hole index i and its collision data (H). */
  function buildCourse(i, peques) {
    clearCourse();
    const def = HOLES[i];
    P = physParams(CONFIG, peques); H = buildHole(def, P);
    course = new THREE.Group(); scene.add(course);
    const rnd = makeRng(SEED * 131 + i * 977 + 5);
    const pos = [], col = [], idx = [];
    const cc = {}; for (const k in COL) cc[k] = new THREE.Color(COL[k]);
    const quad = (a, b, c, d, k) => { const n = pos.length / 3; pos.push(...a, ...b, ...c, ...d); for (let j = 0; j < 4; j++) col.push(k.r, k.g, k.b); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    const BASE = -0.5, CR = -0.05;
    const solid = (c, r) => { const cl = H.cellAt(c, r); return !!(cl && cl.solid); };
    const isS = (c, r) => { const cl = H.cellAt(c, r); return !!(cl && cl.ch === 'S'); };
    const spos = [], sidx = [];
    // crust tiles: nothing-tiles close to the course
    const crust = new Map();
    for (let r = -2; r < H.R + 2; r++) for (let c = -2; c < H.C + 2; c++) {
      if (solid(c, r) || isS(c, r)) continue;
      let dmin = 9;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (solid(c + dc, r + dr) || isS(c + dc, r + dr)) dmin = Math.min(dmin, Math.max(Math.abs(dr), Math.abs(dc)));
      if (dmin <= 2) crust.set(c + ',' + r, dmin);
    }
    const isCrust = (c, r) => crust.has(c + ',' + r);
    const SIDES = [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 1, 1, 0, 1], [-1, 0, 0, 1, 0, 0]]; // dc, dr, then the edge's two corners (offsets)
    for (const cl of H.cells) {
      const { c, r } = cl;
      if (cl.ch === 'S') { const n = spos.length / 3, y = P.pool_y; spos.push(c, y, r + 1, c + 1, y, r + 1, c + 1, y, r, c, y, r); sidx.push(n, n + 1, n + 2, n, n + 2, n + 3); continue; }
      if (!cl.solid) continue;
      const hh = (x, z) => H.hIn(cl, x, z), odd = (c + r) % 2;
      if (cl.ramp) {
        const q = cl.ramp, N = 3;
        for (let s = 0; s < N; s++) {
          const a = s / N, b = (s + 1) / N; let x0 = c, x1 = c + 1, z0 = r, z1 = r + 1;
          if (q.dx > 0) { x0 = c + a; x1 = c + b; } else if (q.dx < 0) { x0 = c + 1 - b; x1 = c + 1 - a; } else if (q.dz > 0) { z0 = r + a; z1 = r + b; } else { z0 = r + 1 - b; z1 = r + 1 - a; }
          quad([x0, hh(x0, z1), z1], [x1, hh(x1, z1), z1], [x1, hh(x1, z0), z0], [x0, hh(x0, z0), z0], (s + q.i) % 2 ? cc.r1 : cc.r2);
        }
      } else {
        const k = cl.ch === 'B' ? (odd ? cc.b1 : cc.b2) : cl.ch === 'F' ? (odd ? cc.f1 : cc.f2) : cl.ch === 'O' ? (odd ? cc.o1 : cc.o2) : (odd ? cc.g1 : cc.g2);
        quad([c, cl.h, r + 1], [c + 1, cl.h, r + 1], [c + 1, cl.h, r], [c, cl.h, r], k);
      }
      for (const [dc, dr, ax, az, bx, bz] of SIDES) {
        const n = H.cellAt(c + dc, r + dr), x1 = c + ax, z1 = r + az, x2 = c + bx, z2 = r + bz, h1 = hh(x1, z1), h2 = hh(x2, z2);
        let l1 = BASE, l2 = BASE;
        if (n && n.solid) { l1 = H.hIn(n, x1, z1); l2 = H.hIn(n, x2, z2); if (h1 <= l1 + 0.02 && h2 <= l2 + 0.02) continue; l1 = Math.min(l1, h1); l2 = Math.min(l2, h2); }
        quad([x1, h1, z1], [x2, h2, z2], [x2, l2, z2], [x1, l1, z1], cc.side);
      }
    }
    for (const [k] of crust) {
      const [c, r] = k.split(',').map(Number);
      quad([c, CR, r + 1], [c + 1, CR, r + 1], [c + 1, CR, r], [c, CR, r], (c + r) % 2 ? cc.c1 : cc.c2);
      for (const [dc, dr, ax, az, bx, bz] of SIDES) { if (isCrust(c + dc, r + dr) || solid(c + dc, r + dr)) continue; quad([c + ax, CR, r + az], [c + bx, CR, r + bz], [c + bx, BASE, r + bz], [c + ax, BASE, r + az], cc.cside); }
    }
    const tg = hgeo(new THREE.BufferGeometry());
    tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.setIndex(idx); tg.computeVertexNormals();
    course.add(mesh(tg, M.terrain, true, true));
    if (spos.length) { const sg = hgeo(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(spos, 3)); sg.setIndex(sidx); sg.computeVertexNormals(); course.add(mesh(sg, M.sauce, false, true)); }

    // rails + posts
    const rails = H.walls.filter(w => w.kind === 'rail' && w.show);
    if (rails.length) {
      const rm = new THREE.InstancedMesh(GEO.box, M.rail, rails.length); rm.castShadow = true; rm.receiveShadow = true;
      const postKeys = new Map();
      rails.forEach((w, k) => {
        const dx = w.x2 - w.x1, dz = w.z2 - w.z1, L = Math.hypot(dx, dz), hgt = P.rail_h + 0.12;
        m4.compose(v3.set((w.x1 + w.x2) / 2, w.top + P.rail_h - hgt / 2, (w.z1 + w.z2) / 2), q4.setFromAxisAngle(v3.clone().set(0, 1, 0), -Math.atan2(dz, dx)), s3.set(L, hgt, P.wall_r * 2));
        rm.setMatrixAt(k, m4);
        for (const [x, z] of [[w.x1, w.z1], [w.x2, w.z2]]) { const key2 = x.toFixed(2) + ',' + z.toFixed(2); postKeys.set(key2, Math.max(postKeys.get(key2) ?? -9, w.top)); }
      });
      course.add(rm);
      const pm = new THREE.InstancedMesh(GEO.cyl8, M.post, postKeys.size); pm.castShadow = true; let k = 0;
      for (const [key2, top] of postKeys) { const [x, z] = key2.split(',').map(Number), hgt = P.rail_h + 0.2; m4.compose(v3.set(x, top + P.rail_h + 0.04 - hgt / 2, z), q4.identity(), s3.set(0.1, hgt, 0.1)); pm.setMatrixAt(k++, m4); }
      course.add(pm);
    }
    // cheese blocks
    for (const b of H.boxes) { const g = hgeo(new RoundedBoxGeometry(b.w, 0.36, b.d, 2, 0.05)); const o = mesh(g, M.cheese); o.position.set(b.x, H.groundH(b.x, b.z) + 0.18, b.z); o.rotation.y = -b.rot; course.add(o); }
    // olive bumpers
    const bumps = H.bumpers.map((b, k) => {
      const g = new THREE.Group(), y = H.groundH(b.x, b.z); g.position.set(b.x, y, b.z);
      const o = mesh(GEO.sph, k % 2 ? M.oliveG : M.olive); o.scale.set(b.r, b.r * 0.8, b.r); o.position.y = b.r * 0.7;
      const pim = mesh(GEO.sph, M.pimiento, false, false); pim.scale.set(b.r * 0.42, b.r * 0.2, b.r * 0.42); pim.position.y = b.r * 1.42;
      const base = mesh(GEO.cyl, M.rail, false, true); base.scale.set(b.r * 1.05, 0.04, b.r * 1.05); base.position.y = 0.02;
      g.add(base, o, pim); course.add(g); return { g, pop: 0 };
    });
    // rolling pins
    const pinsV = H.pins.map(p => {
      const g = new THREE.Group(), roll = new THREE.Group(); g.add(roll); g.rotation.y = -p.ang;
      const bodyM = mesh(GEO.cyl, M.wood); bodyM.scale.set(P.pin_r, p.len, P.pin_r); bodyM.rotation.z = Math.PI / 2;
      const stripe = mesh(GEO.cyl, M.red); stripe.scale.set(P.pin_r * 1.03, p.len * 0.12, P.pin_r * 1.03); stripe.rotation.z = Math.PI / 2;
      roll.add(bodyM, stripe);
      for (const sx of [-1, 1]) { const hd = mesh(GEO.cyl8, M.woodDark); hd.scale.set(P.pin_r * 0.42, 0.3, P.pin_r * 0.42); hd.rotation.z = Math.PI / 2; hd.position.x = sx * (p.len / 2 + 0.13); roll.add(hd); }
      course.add(g); return { g, roll, p };
    });
    // pizza-cutter windmills
    const millsV = H.mills.map(m => {
      const g = new THREE.Group(), y = H.groundH(m.x, m.z); g.position.set(m.x, y, m.z);
      const hub = mesh(GEO.cyl, M.rail); hub.scale.set(0.2, 0.5, 0.2); hub.position.y = 0.25;
      const band = mesh(GEO.cyl, M.red); band.scale.set(0.205, 0.12, 0.205); band.position.y = 0.3;
      const roof = mesh(GEO.cone, M.roofR); roof.scale.set(0.27, 0.26, 0.27); roof.position.y = 0.63;
      const rot = new THREE.Group(); rot.position.y = 0.12;
      for (let k = 0; k < m.n; k++) {
        const a = k * TAU / m.n, arm = new THREE.Group(); arm.rotation.y = -a;
        const bl = mesh(GEO.box, M.wood); bl.scale.set(m.r - 0.12, 0.12, P.blade_r * 2); bl.position.x = (m.r - 0.12) / 2;
        const wheel = mesh(GEO.cyl, M.steel); wheel.scale.set(0.17, 0.03, 0.17); wheel.rotation.x = Math.PI / 2; wheel.position.set(m.r - 0.1, 0.06, 0);
        const cap = mesh(GEO.cyl8, M.red, false, false); cap.scale.set(0.05, 0.05, 0.05); cap.rotation.x = Math.PI / 2; cap.position.copy(wheel.position);
        arm.add(bl, wheel, cap); rot.add(arm);
      }
      g.add(hub, band, roof, rot); course.add(g); return { rot, m };
    });
    // macaroni pipes
    for (const p of H.pipes) {
      const ya = H.groundH(p.ax, p.az), yb = H.groundH(p.bx, p.bz), midY = Math.max(ya, yb) + 1.5 + Math.hypot(p.bx - p.ax, p.bz - p.az) * 0.12;
      const ex = p.bx - Math.cos(p.dir) * 0.3, ez = p.bz - Math.sin(p.dir) * 0.3;
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(p.ax, ya - 0.05, p.az), new THREE.Vector3(p.ax, ya + 0.5, p.az), new THREE.Vector3((p.ax + ex) / 2, midY, (p.az + ez) / 2), new THREE.Vector3(ex - Math.cos(p.dir) * 0.25, yb + 0.55, ez - Math.sin(p.dir) * 0.25), new THREE.Vector3(ex, yb + 0.14, ez), new THREE.Vector3(p.bx - Math.cos(p.dir) * 0.12, yb + 0.14, p.bz - Math.sin(p.dir) * 0.12)], false, 'catmullrom', 0.4);
      const tube = hgeo(new THREE.TubeGeometry(curve, 40, 0.16, 10, false)); course.add(mesh(tube, M.pasta));
      const mouthIn = mesh(GEO.cyl, M.pasta); mouthIn.scale.set(P.pipe_r + 0.04, 0.16, P.pipe_r + 0.04); mouthIn.position.set(p.ax, ya + 0.3, p.az); course.add(mouthIn);
      const hole = new THREE.Mesh(GEO.disc, M.dark); hole.scale.setScalar(P.pipe_r); hole.position.set(p.ax, ya + 0.006, p.az); course.add(hole);
      const rg = new THREE.Mesh(GEO.ring, track(new THREE.MeshBasicMaterial({ color: '#f6c445' }))); rg.scale.setScalar(P.pipe_r); rg.position.set(p.ax, ya + 0.008, p.az); course.add(rg);
    }
    // cup, flag (PUMO emblem), tee
    const cy = H.groundH(H.cup.x, H.cup.z);
    const cupM = new THREE.Mesh(GEO.disc, M.dark); cupM.scale.setScalar(P.cup_r); cupM.position.set(H.cup.x, cy + 0.006, H.cup.z); course.add(cupM);
    const rim = new THREE.Mesh(GEO.ring, M.ring); rim.scale.setScalar(P.cup_r); rim.position.set(H.cup.x, cy + 0.008, H.cup.z); course.add(rim);
    const flag = new THREE.Group(); flag.position.set(H.cup.x, cy, H.cup.z); course.add(flag);
    const pole = mesh(GEO.cyl8, M.white); pole.scale.set(0.022, 1.5, 0.022); pole.position.y = 0.75; flag.add(pole);
    const knob = mesh(GEO.sph, M.post); knob.scale.setScalar(0.05); knob.position.y = 1.52; flag.add(knob);
    const cloth2 = new THREE.Group(); cloth2.rotation.order='YXZ'; cloth2.position.y = 1.22; flag.add(cloth2);
    const fl = mesh(GEO.box,M.white,true,false);
    fl.scale.set(1.04,.43,.01); fl.position.x=.54; cloth2.add(fl);
    for(const side of [-1,1]){
      const print = new THREE.Mesh(GEO.plane,wordmark);
      print.scale.set(.98,.34,1); print.position.set(.54,0,side*.008);
      if(side<0) print.rotation.y=Math.PI;
      cloth2.add(print);
    }
    const ty = H.groundH(H.tee.x, H.tee.z);
    const teeM = new THREE.Mesh(GEO.disc, M.tee); teeM.scale.setScalar(0.24); teeM.position.set(H.tee.x, ty + 0.004, H.tee.z); teeM.receiveShadow = true; course.add(teeM);
    const teeR = new THREE.Mesh(GEO.ring, M.ring); teeR.scale.setScalar(0.24); teeR.position.set(H.tee.x, ty + 0.005, H.tee.z); course.add(teeR);

    // Ciudad Pizza decoration on the outer crust (kept low so it never hides the ball)
    const outer = [...crust].filter(([, d]) => d === 2).map(([k]) => k.split(',').map(Number));
    const dirx = H.cup.x - H.tee.x, dirz = H.cup.z - H.tee.z, dl = Math.hypot(dirx, dirz) || 1;
    let signCell = null, best = 1e9;
    for (const [c, r] of outer) { const d = Math.hypot(c + 0.5 - (H.cup.x + dirx / dl * 3), r + 0.5 - (H.cup.z + dirz / dl * 3)); if (d < best) { best = d; signCell = [c, r]; } }
    if (signCell) {
      const g = new THREE.Group(); g.position.set(signCell[0] + 0.5, CR, signCell[1] + 0.5); g.rotation.y = Math.atan2(H.tee.x - g.position.x, H.tee.z - g.position.z);
      const bd = mesh(GEO.box, M.board); bd.scale.set(1.3, 1.0, 0.08); bd.position.y = 1.15;
      const fr = mesh(GEO.box, M.post); fr.scale.set(1.42, 1.12, 0.05); fr.position.set(0, 1.15, -0.03);
      const em = new THREE.Mesh(GEO.plane, M.emblem); em.scale.set(.62,.62,1); em.position.set(0,1.34,.045);
      for(const side of [-1,1]){
        const sign = new THREE.Mesh(GEO.plane,wordmark);
        sign.scale.set(1.21,.36,1); sign.position.set(0,side>0?.86:1.15,side*.065);
        if(side<0) sign.rotation.y=Math.PI;
        g.add(sign);
      }
      for (const sx of [-1, 1]) { const lg = mesh(GEO.cyl8, M.woodDark); lg.scale.set(0.05, 0.7, 0.05); lg.position.set(sx * 0.45, 0.35, -0.02); g.add(lg); }
      g.add(fr, bd, em); course.add(g);
    }
    for (const [c, r] of outer) {
      if (signCell && Math.abs(c - signCell[0]) <= 1 && Math.abs(r - signCell[1]) <= 1) continue;
      const roll = rnd(); if (roll > 0.5) continue;
      const g = new THREE.Group(); g.position.set(c + 0.5 + (rnd() - 0.5) * 0.3, CR, r + 0.5 + (rnd() - 0.5) * 0.3); g.rotation.y = Math.floor(rnd() * 4) * Math.PI / 2 + (rnd() - 0.5) * 0.3;
      const kind = rnd();
      if (kind < 0.36) { // little house
        const hh = 0.42 + rnd() * 0.3, b = mesh(GEO.box, M.house[Math.floor(rnd() * M.house.length)]); b.scale.set(0.62, hh, 0.62); b.position.y = hh / 2;
        const rf = mesh(GEO.cone4, rnd() < 0.5 ? M.roofR : M.roofP); rf.scale.set(0.56, 0.34, 0.56); rf.rotation.y = Math.PI / 4; rf.position.y = hh + 0.17;
        const wn = new THREE.Mesh(GEO.box, M.win); wn.scale.set(0.16, 0.16, 0.02); wn.position.set(0.12, hh * 0.6, 0.315);
        const dr = new THREE.Mesh(GEO.box, M.woodDark); dr.scale.set(0.14, 0.26, 0.02); dr.position.set(-0.14, 0.13, 0.315);
        g.add(b, rf, wn, dr);
      } else if (kind < 0.66) { // basil tree
        const tr = mesh(GEO.cyl8, M.trunk); tr.scale.set(0.05, 0.3, 0.05); tr.position.y = 0.15;
        const l1 = mesh(GEO.sphLo, M.leaf); l1.scale.set(0.3, 0.26, 0.3); l1.position.y = 0.46;
        const l2 = mesh(GEO.sphLo, M.leaf); l2.scale.set(0.2, 0.18, 0.2); l2.position.set(0.12, 0.68, 0.05);
        g.add(tr, l1, l2);
      } else if (kind < 0.82) { // mushroom
        const st = mesh(GEO.cyl8, M.mush); st.scale.set(0.09, 0.26, 0.09); st.position.y = 0.13;
        const cp = mesh(GEO.sph, M.mushCap); cp.scale.set(0.26, 0.15, 0.26); cp.position.y = 0.28;
        g.add(st, cp);
      } else { // pepperoni stack
        for (let k = 0; k < 3; k++) { const pp = mesh(GEO.cyl, M.pepperoni); pp.scale.set(0.26 - k * 0.03, 0.07, 0.26 - k * 0.03); pp.position.set((rnd() - 0.5) * 0.08, 0.035 + k * 0.07, (rnd() - 0.5) * 0.08); g.add(pp); }
      }
      course.add(g);
    }
    // light + shadow frustum fitted to the island
    const cx = H.C / 2, cz = H.R / 2, rad = Math.hypot(H.C, H.R) / 2 + 2.6;
    key.position.set(cx + rad * 0.6, rad * 1.5, cz + rad * 0.45); key.target.position.set(cx, 0, cz); key.target.updateMatrixWorld();
    const sc = key.shadow.camera; sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.near = 0.5; sc.far = rad * 4; sc.updateProjectionMatrix();
    cloth.position.set(cx, -0.5, cz);
    HV = { bumps, pinsV, millsV, flag, cloth: cloth2, wiggle: 0, lift: 0 };
    ball.scale.setScalar(P.R);
  }

  /** Point a few tiles along the shortest way to the cup: where the camera and the keyboard aim look by default. */
  function wayPoint(x, z) {
    let c = Math.floor(x), r = Math.floor(z), d = H.D[r * H.C + c];
    if (!(d < 1e9) || d <= 2) return H.cup;
    for (let k = 0; k < 3; k++) {
      let bc = c, br = r, bd = H.D[r * H.C + c];
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const cl = H.cellAt(c + dc, r + dr); if (!cl) continue; const v = H.D[cl.r * H.C + cl.c]; if (v < bd) { bd = v; bc = cl.c; br = cl.r; } }
      c = bc; r = br; if (bd === 0) return H.cup;
    }
    return { x: c + 0.5, z: r + 0.5 };
  }

  // =====================================================================================
  // Game state and flow (everything timed in game seconds, so the debug hook can step it)
  // =====================================================================================
  let G = null, paused = false;
  const aim = { drag: false, kb: false, ang: 0, power: 0, sx: 0, sy: 0, pts: [], t: 0 };
  const cam = { mode: 'title', yaw: 0, pitch: 0.9, dist: 12, fx: 0, fy: 0, fz: 0, yawT: 0, pitchT: tune.cam_pitch * Math.PI / 180, zoom: 1, oyaw: 0, user: false, snap: true, rot: 0, shake: 0 };
  const peqMode = () => SAVE.mode === 'peques';
  const limit = () => G.peques ? tune.peques_stroke_limit : tune.stroke_limit;
  const bestKey = () => SAVE.mode + SAVE.holes;

  function renderTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === SAVE.mode));
    root.querySelectorAll('[data-players]').forEach(b => b.classList.toggle('on', +b.dataset.players === SAVE.players));
    root.querySelectorAll('[data-holes]').forEach(b => b.classList.toggle('on', +b.dataset.holes === SAVE.holes));
    const b = SAVE.best[bestKey()];
    E.best.innerHTML = b ? `\uE697 Mejor tarjeta (${peqMode() ? 'Peques' : 'Normal'}, ${SAVE.holes} hoyos): <b>${b.total}</b> golpes (${rel(b.total - b.par)})` : '¡Juega tu primera ronda!';
  }
  const rel = d => d === 0 ? 'par' : d > 0 ? '+' + d : '−' + (-d);
  function goTitle() {
    closeModal(); paused = false; G = null; show('title'); renderTitle();
    buildCourse(0, false); S = makeSim(H); placeBall(true);
    cam.mode = 'title'; cam.snap = true; cam.user = false; cam.zoom = 1; cam.oyaw = 0.5;
    aim.drag = aim.kb = false; hideAim();
    const w = wayPoint(S.x, S.z); aim.ang = Math.atan2(w.z - S.z, w.x - S.x);
    PU.snap = true; mood('happy', 99); ballMat.color.set(PLAYER_COL[0]);
  }
  /** Starts a round with the options chosen on the title. */
  function newRound() {
    closeModal(); paused = false;
    const n = clamp(SAVE.players | 0, 1, 4), nh = SAVE.holes === 9 ? 9 : 18;
    G = { peques: peqMode(), nHoles: nh, players: [], hi: 0, pi: 0, strokes: 0, phase: 'intro', timer: 0, free: false, time: 0, firstAim: true };
    for (let i = 0; i < n; i++) G.players.push({ name: 'Jugador ' + (i + 1), short: 'J' + (i + 1), color: PLAYER_COL[i], dot: PLAYER_DOT[i], scores: [] });
    show('game'); startHole(Math.min(nh - 1, Math.max(0, (+params.get('hole') || 1) - 1)));
  }
  function startHole(i) {
    G.hi = i; G.pi = 0; buildCourse(i, G.peques); cam.user = false; cam.zoom = 1; startTurn(true);
  }
  function startTurn(newHole) {
    S = makeSim(H); S.ev = []; G.strokes = 0; G.free = false;
    placeBall(true); trailPts.length = 0;
    const pl = G.players[G.pi]; ballMat.color.set(pl.color);
    G.phase = 'intro'; G.timer = newHole ? 2.3 : 1.5;
    cam.mode = 'over'; overYaw(); if (newHole) cam.snap = true;
    const w = wayPoint(S.x, S.z); aim.ang = Math.atan2(w.z - S.z, w.x - S.x); aim.power = 0.4; aim.drag = aim.kb = false; hideAim();
    PU.snap = true; mood('happy', 99);
    const def = HOLES[G.hi];
    banner(`<small>Hoyo ${G.hi + 1} de ${G.nHoles}</small><b>${def.name}</b><span>Par ${def.par}${G.players.length > 1 ? ` · <i class="dot" style="background:${pl.dot}"></i> ${pl.name}` : ''}</span>`, (G.timer - 0.3) * 1000, 'intro');
    if (!newHole) sfx.turn();
    hud();
  }
  function hud() {
    if (!G) return;
    const def = HOLES[G.hi], pl = G.players[G.pi];
    E.hNum.innerHTML = `<span class="w">Hoyo </span>${G.hi + 1}/${G.nHoles}`; E.hPar.textContent = `Par ${def.par}`;
    E.hWho.textContent = G.players.length > 1 ? pl.name : 'Golpes'; E.hStr.textContent = G.players.length > 1 ? `Golpes: ${G.strokes}` : String(G.strokes);
    E.dot.style.background = pl.dot; root.classList.toggle('pg-multi', G.players.length > 1);
  }
  function setTip(t) { E.tip.innerHTML = t || ''; E.tip.classList.toggle('on', !!t); }
  function beginAim() {
    G.phase = 'aim'; G.free = false;
    if (cam.mode === 'over' && !cam.keepOver) cam.mode = 'play';
    if (!cam.user) { const w = wayPoint(S.x, S.z); cam.yawT = Math.atan2(-(w.x - S.x), -(w.z - S.z)); }
    const w = wayPoint(S.x, S.z); aim.ang = Math.atan2(w.z - S.z, w.x - S.x);
    if (PU.mood !== 'happy') mood('happy', 0.1);
    setTip(G.firstAim ? '\uE648 Arrastra atrás y suelta' : '');
  }
  /** Putts: ang in radians on the ground, power 0..1. Counts one stroke. */
  function putt(ang, power) {
    if (!G || G.phase !== 'aim' || S.st !== 'rest') return false;
    power = clamp(power, tune.min_power, 1);
    G.strokes++; G.firstAim = false; shoot(S, ang, speedFor(P, power)); G.phase = 'roll'; G.free = false;
    aim.drag = aim.kb = false; aim.ang = ang; hideAim(); setTip('');
    PU.swing = 0; PU.swingP = power; ac(); sfx.putt(power); hud();
    if (cam.mode === 'over' && !cam.keepOver) cam.mode = 'play';
    return true;
  }
  function label(strokes, par) {
    if (strokes === 1) return '¡Hoyo en uno!';
    const d = strokes - par;
    return d <= -3 ? '¡Albatros!' : d === -2 ? '¡Águila!' : d === -1 ? '¡Birdie!' : d === 0 ? '¡Par!' : d === 1 ? 'Bogey' : d === 2 ? 'Doble bogey' : `+${d}`;
  }
  const starsFor = (s, par) => s <= par ? 3 : s <= par + 2 ? 2 : 1;
  function onSunk() {
    const def = HOLES[G.hi], s = G.strokes, st = starsFor(s, def.par), ace = s === 1;
    G.phase = 'result'; G.timer = tune.result_time + (ace ? 0.9 : 0); G.score = s;
    BV.sink = 0.001; HV.wiggle = 1.4; cam.shake = 0.12;
    burst(H.cup.x, H.groundH(H.cup.x, H.cup.z) + 0.1, H.cup.z, ace ? 26 : 14, '#ffcf2e', 1.6, 4.2, 0.07);
    if (ace) { sfx.ace(); confetti(110); cheer(3); } else { sfx.sink(); if (s <= def.par) { confetti(s < def.par ? 60 : 30); cheer(2); } else { mood('happy', 2); hop(0.6); } }
    banner(`<b class="${ace ? 'ace' : ''}">${label(s, def.par)}</b><span class="stars">${'\uE68C'.repeat(st)}<i>${'\uE68C'.repeat(3 - st)}</i></span><small>${s} ${s === 1 ? 'golpe' : 'golpes'} · par ${def.par}</small>`, G.timer * 1000 - 200, 'res');
    for (let i = 0; i < st; i++) later(() => sfx.star(i), 500 + i * 160);
    hud();
  }
  function onLost(kind) {
    G.phase = 'lost'; G.timer = 1.25;
    if (!G.free) G.strokes += tune.penalty;
    const y = P.pool_y;
    if (kind === 'wet') { burst(S.x, y + 0.05, S.z, 16, '#e3321e', 2.2, 3.6, 0.08); sfx.splash(); } else sfx.no();
    mood('worried', 1.4); cam.shake = 0.1;
    floatAt(S.x, y + 0.3, S.z, G.free ? '¡Ups!' : `+${tune.penalty}`, 'bad');
    banner(`<b class="bad">${kind === 'wet' ? '¡A la salsa!' : '¡Fuera!'}</b>${G.free ? '' : `<small>+${tune.penalty} golpe</small>`}`, 1100, 'res');
    hud();
  }
  function afterLost() {
    S.x = S.lx; S.z = S.lz; S.vx = S.vz = 0; S.st = 'rest'; placeBall(true); trailPts.length = 0;
    afterRest();
  }
  function afterRest() {
    if (G.strokes >= limit()) {
      G.phase = 'result'; G.timer = tune.result_time; G.score = limit(); mood('sad', 2.5); sfx.no();
      banner(`<b class="bad">Límite de golpes</b><small>Se anotan ${limit()} y seguimos. ¡Ánimo!</small>`, G.timer * 1000 - 200, 'res');
      return;
    }
    beginAim();
  }
  function nextTurn() {
    G.players[G.pi].scores[G.hi] = G.score;
    BV.sink = 0;
    if (G.pi + 1 < G.players.length) { G.pi++; startTurn(false); return; }
    if (G.hi + 1 < G.nHoles) { startHole(G.hi + 1); return; }
    endRound();
  }
  const total = p => p.scores.reduce((a, b) => a + (b || 0), 0);
  function endRound() {
    G.phase = 'done'; hideAim(); setTip('');
    const parT = HOLES.slice(0, G.nHoles).reduce((a, h) => a + h.par, 0);
    const sorted = [...G.players].sort((a, b) => total(a) - total(b)), win = sorted[0], tie = sorted.length > 1 && total(sorted[1]) === total(win);
    const k = (G.peques ? 'peques' : 'normal') + G.nHoles, old = SAVE.best[k]; let rec = false;
    submitScore(total(G.players[0])-parT);
    if (!old || total(win) < old.total) { SAVE.best[k] = { total: total(win), par: parT, scores: win.scores.slice() }; rec = true; }
    SAVE.played = (SAVE.played || 0) + 1; persist();
    const stars = win.scores.reduce((a, s, i) => a + starsFor(s, HOLES[i].par), 0);
    const head = G.players.length > 1 ? (tie ? '¡Empate!' : `¡Gana ${win.name}!`) : total(win) <= parT ? '¡Ronda genial!' : '¡Ronda terminada!';
    openModal(`<h2>${head}</h2>
      <p class="sum"><b>${total(win)}</b> golpes · ${rel(total(win) - parT)} · \uE68C ${stars}/${G.nHoles * 3}${rec ? ' · <em>¡Nueva mejor tarjeta!</em>' : ''}</p>
      ${cardHTML()}
      <div class="row"><button class="btn go" data-a="again">\uE678 Otra vez</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'final');
    confetti(120); sfx.cheer(); cheer(4);
  }
  function cardHTML() {
    const n = G.nHoles; let parT = 0;
    let h = `<div class="cwrap"><table class="ct"><thead><tr><th>Hoyo</th><th>Par</th>${G.players.map(p => `<th><i class="dot" style="background:${p.dot}"></i>${G.players.length > 1 ? p.short : 'Tú'}</th>`).join('')}</tr></thead><tbody>`;
    for (let i = 0; i < n; i++) {
      const par = HOLES[i].par; parT += par;
      h += `<tr class="${G.phase !== 'done' && i === G.hi ? 'now' : ''}"><td>${i + 1}</td><td>${par}</td>${G.players.map(p => { const s = p.scores[i]; if (s == null) return '<td>·</td>'; const d = s - par; return `<td><span class="sc ${s === 1 ? 'ace' : d < 0 ? 'under' : d === 0 ? 'par' : 'over'}">${s}</span></td>`; }).join('')}</tr>`;
    }
    h += `</tbody><tfoot><tr><td>Total</td><td>${parT}</td>${G.players.map(p => { const done = p.scores.filter(s => s != null).length, pp = HOLES.slice(0, done).reduce((a, x) => a + x.par, 0); return `<td><b>${total(p)}</b>${done ? `<small>${rel(total(p) - pp)}</small>` : ''}</td>`; }).join('')}</tr></tfoot></table></div>`;
    return h;
  }

  // ---- Modal, pause, banner, floats, confetti ----
  function openModal(html, cls = '') { E.card.className = 'card ' + cls; E.card.innerHTML = html; E.modal.classList.add('on'); }
  function closeModal() { E.modal.classList.remove('on'); E.card.innerHTML = ''; }
  function pause() {
    if (!G || G.phase === 'done' || paused || screen !== 'game') return;
    paused = true; cancelAim();
    openModal(`<h2>Pausa</h2><div class="col"><button class="btn go" data-a="resume">\uE675 Seguir</button><button class="btn ghost" data-a="card">\uE624 Tarjeta</button><button class="btn ghost mute" data-a="mute">${SAVE.muted ? '\uE69A' : '\uE699'}</button><button class="btn ghost" data-a="restart">\uE678 Empezar de nuevo</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'pause');
  }
  function resume() { paused = false; closeModal(); }
  function showCard() {
    if (!G) return; const was = paused; paused = true; cancelAim();
    openModal(`<h2>Tarjeta</h2>${cardHTML()}<div class="row"><button class="btn go" data-a="${was ? 'pauseback' : 'resume'}">Seguir</button></div>`, 'cardm');
  }
  let bannerT = 0;
  function banner(html, ms = 1800, cls = '') {
    E.banner.className = 'banner ' + cls; E.banner.innerHTML = html; void E.banner.offsetWidth; E.banner.classList.add('on');
    if (bannerT) { clearTimeout(bannerT); timers.delete(bannerT); }
    bannerT = later(() => { E.banner.classList.remove('on'); bannerT = 0; }, Math.max(300, ms));
  }
  function toScreen(x, y, z) { tmpV.set(x, y, z).project(camera); const r = root.getBoundingClientRect(); return { x: (tmpV.x * 0.5 + 0.5) * r.width, y: (-tmpV.y * 0.5 + 0.5) * r.height }; }
  function floatAt(x, y, z, html, cls = '') {
    const s = toScreen(x, y, z), el = document.createElement('div'); el.className = 'float ' + cls; el.innerHTML = html;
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

  // =====================================================================================
  // Aim preview
  // =====================================================================================
  function hideAim() { dots.count = 0; arrow.visible = false; endRing.visible = false; E.power.classList.remove('on'); E.pull.classList.remove('on'); }
  function cancelAim() { aim.drag = false; aim.kb = false; hideAim(); }
  /** Dotted line: the first tiles of the real trajectory for the current aim. */
  function refreshPreview() {
    const on2 = G && G.phase === 'aim' && (aim.drag || aim.kb) && aim.power > 0;
    if (!on2) { hideAim(); return; }
    const T = { ...S, ev: null }, maxLen = G.peques ? tune.peques_preview_len : tune.preview_len, gap = 0.2;
    shoot(T, aim.ang, speedFor(P, aim.power));
    let len = 0, next = gap, n = 0, lx = T.x, lz = T.z, ex = T.x, ez = T.z;
    for (let i = 0; i < 1500 && T.st === 'roll' && len < maxLen && n < NDOT; i++) {
      step(H, P, T); len += Math.hypot(T.x - lx, T.z - lz); lx = T.x; lz = T.z; ex = T.x; ez = T.z;
      if (len >= next) { next += gap; const k = 0.055 * (1 - 0.45 * len / maxLen); m4.compose(v3.set(T.x, Math.max(H.groundH(T.x, T.z), P.pool_y) + 0.03, T.z), q4.identity(), s3.set(k, 1, k)); dots.setMatrixAt(n++, m4); }
    }
    dots.count = n; dots.instanceMatrix.needsUpdate = true;
    const gy = H.groundH(S.x, S.z);
    arrow.visible = true; arrow.position.set(S.x, gy + 0.05, S.z); arrow.rotation.y = -aim.ang;
    const L = 0.35 + aim.power * 0.9; arrow.userData.sh.scale.x = L; arrow.userData.sh.position.x = L / 2 + 0.16; arrow.userData.hd.position.x = L + 0.22;
    arrowMat.color.setHSL(lerp(0.33, 0.0, aim.power), 0.95, 0.52);
    endRing.visible = G.peques && T.st !== 'wet'; if (endRing.visible) { endRing.position.set(ex, Math.max(H.groundH(ex, ez), P.pool_y) + 0.03, ez); endRing.scale.setScalar(P.R * 1.1); }
    E.power.classList.add('on'); E.powerFill.style.width = Math.round(aim.power * 100) + '%'; E.powerFill.style.background = `hsl(${Math.round(lerp(120, 0, aim.power))} 85% 48%)`; E.powerTxt.textContent = Math.round(aim.power * 100) + '%';
  }

  // =====================================================================================
  // Update
  // =====================================================================================
  let acc = 0, time = 0;
  function placeBall(snap) {
    BV.px = BV.x = S.x; BV.pz = BV.z = S.z; if (snap) { BV.y = H.groundH(S.x, S.z) + P.R; BV.vy = 0; BV.sink = 0; }
    ball.visible = true; ball.position.set(S.x, BV.y, S.z); ball.scale.setScalar(P.R);
  }
  function events() {
    const ev = S.ev; if (!ev || !ev.length) return;
    for (const e of ev) {
      if (e.k === 'wall') { sfx.wall(e.s); if (e.s > 3) { cam.shake = Math.max(cam.shake, 0.05); burst(S.x, BV.y, S.z, 3, '#fff3dc', 1.2, 1.6, 0.04); } }
      else if (e.k === 'bump') { sfx.bump(); HV.bumps[e.i].pop = 1; cam.shake = Math.max(cam.shake, 0.07); burst(S.x, BV.y, S.z, 6, '#6f8f2a', 1.6, 2.4, 0.05); }
      else if (e.k === 'mover') sfx.pin();
      else if (e.k === 'lip') { sfx.lip(); mood('wow', 1); }
      else if (e.k === 'pipeIn') { sfx.pipe(); mood('wow', 1.5); }
      else if (e.k === 'pipeOut') { sfx.pipeOut(); BV.px = BV.x = S.x; BV.pz = BV.z = S.z; BV.y = H.groundH(S.x, S.z) + P.R; burst(S.x, BV.y, S.z, 6, '#f6c445', 1.4, 2, 0.05); }
    }
    ev.length = 0;
  }
  /** Fixed-step physics + phase machine for dt game seconds. */
  function simulate(dt) {
    if (!G || G.phase === 'done') return;
    G.time += dt;
    const ph = G.phase;
    if (ph === 'intro' || ph === 'lost' || ph === 'result') {
      G.timer -= dt;
      if (G.timer <= 0) { if (ph === 'intro') beginAim(); else if (ph === 'lost') afterLost(); else nextTurn(); }
    }
    acc += dt; let n = 0;
    while (acc >= P.dt && n++ < 12) {
      acc -= P.dt; BV.px = S.x; BV.pz = S.z;
      step(H, P, S); events();
      if ((G.phase === 'aim' || G.phase === 'intro') && S.st === 'roll') { G.phase = 'roll'; G.free = true; cancelAim(); S.lx = BV.px; S.lz = BV.pz; }
      if (G.phase === 'roll') {
        if (S.st === 'sunk') { if (G.free) { G.strokes = Math.max(1, G.strokes); } onSunk(); break; }
        if (S.st === 'wet' || S.st === 'out') { onLost(S.st); break; }
        if (S.st === 'rest') { afterRest(); break; }
      }
    }
    if (n >= 12) acc = 0;
  }
  function ballVisual(dt) {
    const k = P ? clamp(acc / P.dt) : 0;
    const x = lerp(BV.px, S.x, k), z = lerp(BV.pz, S.z, k);
    const dx = x - BV.x, dz = z - BV.z, d = Math.hypot(dx, dz);
    if (d > 1e-5 && d < 1) { v3.set(dz, 0, -dx).normalize(); ball.rotateOnWorldAxis(v3, d / P.R); }
    BV.x = x; BV.z = z;
    const target = Math.max(H.groundH(x, z), P.pool_y - 0.4) + P.R;
    if (S.st === 'sunk' || BV.sink > 0) { BV.sink = Math.min(1, BV.sink + dt * 3.2); BV.y = H.groundH(H.cup.x, H.cup.z) + P.R - BV.sink * P.R * 2.6; }
    else if (S.st === 'wet' || S.st === 'out') { BV.vy -= 14 * dt; BV.y += BV.vy * dt; }
    else if (BV.y > target + 0.004) { BV.vy -= 16 * dt; BV.y += BV.vy * dt; if (BV.y <= target) { if (BV.vy < -1.6) sfx.land(); BV.y = target; BV.vy = 0; } }
    else { BV.y = target; BV.vy = 0; }
    ball.visible = S.st !== 'pipe' && !(G && G.phase === 'result' && BV.sink >= 1) && BV.y > -1.2;
    ball.position.set(x, BV.y, z);
    // trail
    const rolling = S.st === 'roll' && G && G.phase === 'roll';
    BV.trailT -= dt;
    if (rolling && BV.trailT <= 0 && Math.hypot(S.vx, S.vz) > 0.8) { trailPts.unshift({ x, y: BV.y - P.R + 0.025, z, t: 0 }); if (trailPts.length > NTR) trailPts.pop(); BV.trailT = 0.035; }
    for (let i = trailPts.length - 1; i >= 0; i--) { trailPts[i].t += dt; if (trailPts[i].t > 0.75) trailPts.splice(i, 1); }
    trail.count = trailPts.length;
    trailPts.forEach((p, i) => { const s = P.R * 0.85 * (1 - p.t / 0.75); m4.compose(v3.set(p.x, p.y, p.z), q4.identity(), s3.set(s, 1, s)); trail.setMatrixAt(i, m4); });
    trail.instanceMatrix.needsUpdate = true;
  }
  function courseVisual(dt) {
    if (!HV) return;
    const t = S.t;
    for (const pv of HV.pinsV) { const q = pinPose(P, pv.p, t), y = H.groundH(clamp(q.cx, 0, H.C - 0.01), clamp(q.cz, 0, H.R - 0.01)); pv.g.position.set(q.cx, Math.max(0, y) + P.pin_r, q.cz); const along = (q.cx - pv.p.ax) * -Math.sin(pv.p.ang) + (q.cz - pv.p.az) * Math.cos(pv.p.ang); pv.roll.rotation.x = along / P.pin_r; }
    for (const mv of HV.millsV) mv.rot.rotation.y = -millAngle(P, mv.m, t);
    for (const b of HV.bumps) { if (b.pop > 0) b.pop = Math.max(0, b.pop - dt * 4); const k = 1 + Math.sin(b.pop * Math.PI) * 0.35; b.g.scale.set(k, 1 / k, k); }
    // flag: waves, lifts when the ball is close, wiggles when it drops
    const dc = Math.hypot(S.x - H.cup.x, S.z - H.cup.z), near = G && (G.phase === 'roll' || G.phase === 'aim' || G.phase === 'result') && dc < 1.3;
    HV.lift = lerp(HV.lift, near ? 1 : 0, 1 - Math.exp(-6 * dt));
    HV.wiggle = Math.max(0, HV.wiggle - dt);
    HV.flag.position.y = H.groundH(H.cup.x, H.cup.z) + HV.lift * 0.75 + Math.abs(Math.sin(HV.wiggle * 14)) * HV.wiggle * 0.25;
    HV.flag.rotation.z = Math.sin(HV.wiggle * 22) * HV.wiggle * 0.12;
    HV.cloth.rotation.y = cam.yaw + Math.sin(time * 2.3) * 0.22 + Math.sin(HV.wiggle * 26) * HV.wiggle * 0.5;
    HV.cloth.rotation.x = -cam.pitch * .48;
  }
  const lookW = new THREE.Vector3();
  function pumoUpdate(dt) {
    const s = PU;
    // stance: beside the ball, on the left of the aim line, facing the ball
    const ax = Math.cos(aim.ang), az = Math.sin(aim.ang);
    const sunk = G && G.phase === 'result' && S.st === 'sunk';
    if (!G || G.phase === 'aim' || G.phase === 'intro') { s.tx = S.x + az * 0.66; s.tz = S.z - ax * 0.66; }
    const moving = Math.hypot(s.tx - s.x, s.tz - s.z) > 0.06;
    if (s.snap) { s.x = s.tx; s.z = s.tz; s.snap = false; s.face = Math.atan2(S.x - s.x, S.z - s.z); }
    else { const far = Math.hypot(s.tx - s.x, s.tz - s.z); const k = 1 - Math.exp(-(aim.drag || aim.kb ? 14 : 5) * dt); s.x = lerp(s.x, s.tx, k); s.z = lerp(s.z, s.tz, k); if (far > 0.5) s.hop = Math.max(s.hop, 0.35); }
    s.moodT -= dt; if (s.moodT <= 0 && s.mood !== 'happy') s.mood = 'happy';
    s.cheer = Math.max(0, s.cheer - dt);
    const gy = Math.max(H.groundH(s.x, s.z), -0.05);
    s.y = lerp(s.y, gy, 1 - Math.exp(-12 * dt));
    let y = s.y + PR * PS + Math.sin(time * 2.2) * 0.012;
    if (s.hop > 0) { s.hopPh += dt * 9; y += Math.abs(Math.sin(s.hopPh)) * 0.22; s.hop -= dt * 1.6; if (s.hop <= 0) s.hopPh = 0; }
    pumo.position.set(s.x, y, s.z);
    const sq = 1 + Math.sin(time * 2.2 + 1) * 0.025 + (s.hop > 0 ? Math.cos(s.hopPh * 2) * 0.05 : 0);
    pBody.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    let tf;
    if (s.cheer > 0 || (!G && !aim.drag)) tf = Math.atan2(camera.position.x - s.x, camera.position.z - s.z); else tf = Math.atan2(BV.x - s.x, BV.z - s.z);
    if (s.cheer > 0 && sunk && G.strokes === 1) tf += time * 9;
    s.face = angLerp(s.face, tf, 1 - Math.exp(-(G && G.phase === 'aim' ? 16 : 6) * dt));
    pumo.rotation.y = s.face;
    pBody.rotation.z = moving ? Math.sin(time * 9) * 0.06 : lerp(pBody.rotation.z, 0, 0.1);
    lookW.set(BV.x, BV.y, BV.z); if (!G || s.cheer > 0) lookW.copy(camera.position);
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
    // putter: back-swing follows the drag, release swings through
    const addr = !G || G.phase === 'aim' || G.phase === 'intro' || s.swing >= 0;
    let sw = -0.16;
    if (s.swing >= 0) { s.swing += dt; const u = s.swing / 0.32; sw = u < 1 ? lerp(-0.25 - s.swingP * 0.9, 0.55 + s.swingP * 0.5, 1 - Math.pow(1 - u, 2)) : lerp(0.55 + s.swingP * 0.5, 0, clamp((u - 1) / 2.2)); if (u > 3.2) s.swing = -1; }
    else if (aim.drag || aim.kb) sw = -0.25 - aim.power * 0.9;
    else if (!G) sw = -0.16 + Math.sin(time * 2.4) * 0.12;
    s.back = lerp(s.back, sw, 1 - Math.exp(-22 * dt));
    putter.rotation.z = s.back;
    putter.visible = s.cheer <= 0;
    for (const a of arms) {
      let rz, rx = 0;
      if (s.cheer > 0) rz = a.sx * (2.3 + Math.sin(time * 12 + a.sx) * 0.35);
      else if (addr) { rz = -a.sx * 0.35 + s.back * 0.5; rx = -1.0; }
      else if (m === 'worried') rz = -a.sx * 0.6;
      else { rz = a.sx * (-0.35 + Math.sin(time * 2 + a.sx) * 0.08); rx = -0.6; }
      a.piv.rotation.z = lerp(a.piv.rotation.z, rz, 1 - Math.exp(-10 * dt));
      a.piv.rotation.x = lerp(a.piv.rotation.x, rx, 1 - Math.exp(-10 * dt));
    }
    if (G && G.phase === 'roll' && Math.hypot(S.x - H.cup.x, S.z - H.cup.z) < 1 && m === 'happy') mood('wow', 0.6);
  }
  function overYaw() {
    // overview: tee at the bottom, snapped to the axis that fits the screen best
    const dx = H.cup.x - H.tee.x, dz = H.cup.z - H.tee.z;
    const asp = camera.aspect || 1, tall = H.R >= H.C;
    let yaw = Math.abs(dz) >= Math.abs(dx) ? (dz < 0 ? 0 : Math.PI) : (dx < 0 ? -Math.PI / 2 : Math.PI / 2);
    const alongZ = Math.abs(Math.cos(yaw)) > 0.5; // screen-vertical axis is z
    if ((asp < 1) !== (alongZ ? tall : !tall) && Math.abs(H.R - H.C) > 1) yaw = alongZ ? (dx < 0 ? -Math.PI / 2 : Math.PI / 2) : (dz < 0 ? 0 : Math.PI);
    cam.oyaw = yaw;
  }
  function cameraUpdate(dt) {
    const asp = camera.aspect || 1, tanF = Math.tan(camera.fov * Math.PI / 360);
    let tx, ty, tz, yaw, pitch, dist;
    if (cam.rot) { if (cam.mode === 'play') { cam.yawT += cam.rot * 1.6 * dt; cam.user = true; } else cam.oyaw += cam.rot * 1.6 * dt; }
    if (cam.mode === 'play') {
      yaw = cam.yawT; pitch = cam.pitchT;
      const lead = 1.5; tx = BV.x - Math.sin(yaw) * lead; tz = BV.z - Math.cos(yaw) * lead; ty = Math.max(0, H.groundH(BV.x, BV.z));
      dist = tune.cam_dist * (asp < 1 ? lerp(1.4, 1.0, clamp((asp - 0.45) / 0.55)) : 1) * cam.zoom;
    } else {
      if (cam.mode === 'title') cam.oyaw += dt * 0.12;
      yaw = cam.oyaw; pitch = cam.mode === 'title' ? 0.72 : 1.08;
      tx = H.C / 2; tz = H.R / 2; ty = 0.2;
      const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), w = H.C * c + H.R * s + 3.2, d = H.R * c + H.C * s + 3.6;
      const vfrac = cam.mode === 'title' ? (asp < 1 ? 0.52 : 0.9) : 0.8, hfrac = cam.mode === 'title' ? (asp < 1 ? 0.95 : 0.55) : 0.94;
      dist = Math.max(d * Math.sin(pitch) / (2 * tanF * vfrac), w / (2 * tanF * asp * hfrac)) * (cam.mode === 'title' ? 1 : cam.zoom);
    }
    const k = cam.snap ? 1 : 1 - Math.exp(-tune.cam_speed * dt);
    cam.fx = lerp(cam.fx, tx, k); cam.fy = lerp(cam.fy, ty, k); cam.fz = lerp(cam.fz, tz, k);
    cam.yaw = cam.snap ? yaw : angLerp(cam.yaw, yaw, 1 - Math.exp(-tune.cam_speed * 1.6 * dt)); cam.pitch = lerp(cam.pitch, pitch, k); cam.dist = lerp(cam.dist, dist, k);
    cam.snap = false;
    cam.shake = Math.max(0, cam.shake - dt * 0.5);
    const sh = cam.shake > 0 ? cam.shake : 0;
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    camera.position.set(cam.fx + cam.dist * cp * Math.sin(cam.yaw) + (fx() - 0.5) * sh, cam.fy + cam.dist * sp + (fx() - 0.5) * sh, cam.fz + cam.dist * cp * Math.cos(cam.yaw));
    camera.lookAt(cam.fx, cam.fy, cam.fz);
    // the title panel covers part of the screen: slide the picture out from under it
    const r = renderer.domElement, W = r.clientWidth || 1, Hh = r.clientHeight || 1;
    if (cam.mode === 'title') { if (asp < 1) camera.setViewOffset(W, Hh, 0, Hh * 0.2, W, Hh); else camera.setViewOffset(W, Hh, -W * 0.2, 0, W, Hh); } else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  }
  /** One frame of game time: physics, characters, camera. */
  function advance(dt) {
    time += dt;
    if (G && !paused && screen === 'game') simulate(dt);
    else if (!G && S && H) { S.t += dt; }
    if (aim.kb && kbd.size && G && G.phase === 'aim') {
      const tr = (kbd.has('ArrowRight') ? 1 : 0) - (kbd.has('ArrowLeft') ? 1 : 0), pw = (kbd.has('ArrowUp') ? 1 : 0) - (kbd.has('ArrowDown') ? 1 : 0);
      if (tr || pw) { aim.ang += tr * tune.key_turn * dt; aim.power = clamp(aim.power + pw * 0.6 * dt, tune.min_power, 1); aim.t = 0; }
    }
    if (G && G.phase === 'aim' && (aim.drag || aim.kb)) { aim.t -= dt; if (aim.t <= 0) { refreshPreview(); aim.t = (H.pins.length || H.mills.length) ? 0.08 : 0.5; } }
    ballVisual(dt); courseVisual(dt); pumoUpdate(dt); partsUpdate(dt); cameraUpdate(dt);
  }

  // =====================================================================================
  // Input
  // =====================================================================================
  const ptrs = new Map(); let gest = null; // gest: { type: 'aim' | 'orbit' | 'two', ... }
  const kbd = new Set();
  const dragMax = () => { const r = root.getBoundingClientRect(); return clamp(Math.min(r.width, r.height) * tune.drag_frac, 90, 260); };
  function orbit(dx, dy) {
    const k = tune.orbit_speed;
    if (cam.mode === 'play') { cam.yawT -= dx * k; cam.yaw = cam.yawT; cam.pitchT = clamp(cam.pitchT + dy * k, 0.35, 1.45); cam.pitch = cam.pitchT; cam.user = true; }
    else if (cam.mode === 'over') { cam.oyaw -= dx * k; cam.yaw = cam.oyaw; }
  }
  function aimFromDrag(x, y) {
    const dx = x - aim.sx, dy = y - aim.sy, len = Math.hypot(dx, dy), dead = tune.drag_dead;
    if (len < dead) { aim.power = 0; hideAim(); return; }
    // screen pull → ground pull (camera yaw only), the ball goes the opposite way
    const yaw = cam.yaw, rx = Math.cos(yaw), rz = -Math.sin(yaw), bx = Math.sin(yaw), bz = Math.cos(yaw);
    const px = dx * rx + dy * bx, pz = dx * rz + dy * bz;
    aim.ang = Math.atan2(-pz, -px); aim.power = clamp((len - dead) / (dragMax() - dead), tune.min_power, 1);
    const r = root.getBoundingClientRect();
    E.pull.classList.add('on'); E.pull.style.left = (aim.sx - r.left) + 'px'; E.pull.style.top = (aim.sy - r.top) + 'px'; E.pull.style.width = len + 'px'; E.pull.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    refreshPreview(); aim.t = 0.08;
  }
  on(canvas, 'pointerdown', e => {
    if (screen !== 'game' || paused || !G) return;
    ac(); e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size >= 2) {
      cancelAim(); const p = [...ptrs.values()];
      gest = { type: 'two', mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) };
      return;
    }
    if (e.button === 2 || e.button === 1 || e.shiftKey || G.phase !== 'aim') { gest = { type: 'orbit', x: e.clientX, y: e.clientY }; return; }
    gest = { type: 'aim' }; aim.drag = true; aim.kb = false; aim.sx = e.clientX; aim.sy = e.clientY; aim.power = 0;
  });
  on(canvas, 'pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p || !gest) return;
    const ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY;
    if (gest.type === 'two' && ptrs.size >= 2) {
      const a = [...ptrs.values()], mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2, d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      orbit(mx - gest.mx, my - gest.my); if (gest.d > 10 && d > 10) cam.zoom = clamp(cam.zoom * gest.d / d, 0.55, 1.9);
      gest.mx = mx; gest.my = my; gest.d = d;
    } else if (gest.type === 'orbit') orbit(e.clientX - ox, e.clientY - oy);
    else if (gest.type === 'aim' && aim.drag) { if (G && G.phase === 'aim') aimFromDrag(e.clientX, e.clientY); else cancelAim(); }
  });
  function ptrEnd(e, cancel) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (gest && gest.type === 'aim') {
      const ok = !cancel && aim.drag && aim.power > 0 && G && G.phase === 'aim';
      const a = aim.ang, p = aim.power; cancelAim(); gest = null;
      if (ok) putt(a, p);
    } else if (gest && gest.type === 'two') { gest = ptrs.size ? { type: 'orbit' } : null; }
    else if (!ptrs.size) gest = null;
  }
  on(canvas, 'pointerup', e => ptrEnd(e, false));
  on(canvas, 'pointercancel', e => ptrEnd(e, true));
  on(canvas, 'contextmenu', e => e.preventDefault());
  on(canvas, 'wheel', e => { if (screen !== 'game') return; e.preventDefault(); cam.zoom = clamp(cam.zoom * (e.deltaY > 0 ? 1.08 : 0.93), 0.55, 1.9); }, { passive: false });
  root.querySelectorAll('.rot').forEach(b => {
    on(b, 'pointerdown', e => { e.preventDefault(); cam.rot = +b.dataset.rot; });
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) on(b, t, () => { cam.rot = 0; });
  });
  function toggleView() {
    if (!G || G.phase === 'done') return;
    if (cam.mode === 'play') { cam.mode = 'over'; cam.keepOver = true; overYaw(); } else { cam.mode = 'play'; cam.keepOver = false; }
    root.classList.toggle('pg-over', cam.mode === 'over'); sfx.click();
  }
  function act(a) {
    ac();
    if (a === 'mute') { setMuted(!SAVE.muted); sfx.click(); return; }
    sfx.click();
    if (a === 'play') newRound();
    else if (a === 'help') show('help');
    else if (a === 'home') { show('title'); renderTitle(); }
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'pauseback') { paused = false; pause(); }
    else if (a === 'card') showCard();
    else if (a === 'view') toggleView();
    else if (a === 'again' || a === 'restart') { cam.keepOver = false; root.classList.remove('pg-over'); newRound(); }
    else if (a === 'menu') { cam.keepOver = false; root.classList.remove('pg-over'); goTitle(); }
  }
  on(root, 'click', e => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.dataset.nav) { persist(); nav.go(t.dataset.nav); return; }
    if (t.dataset.mode) { SAVE.mode = t.dataset.mode; persist(); ac(); sfx.click(); renderTitle(); return; }
    if (t.dataset.players) { SAVE.players = +t.dataset.players; persist(); ac(); sfx.click(); renderTitle(); return; }
    if (t.dataset.holes) { SAVE.holes = +t.dataset.holes; persist(); ac(); sfx.click(); renderTitle(); return; }
    if (t.dataset.a) act(t.dataset.a);
  });
  on(window, 'keydown', e => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (screen === 'help') { show('title'); return; } if (paused) resume(); else pause(); return; }
    if (e.key === 'm' || e.key === 'M') { act('mute'); return; }
    if (screen !== 'game' || paused || !G) return;
    if (e.key === 'v' || e.key === 'V') { toggleView(); return; }
    if (e.key.startsWith('Arrow')) {
      e.preventDefault(); kbd.add(e.key);
      if (G.phase === 'aim' && !aim.drag && !aim.kb) { aim.kb = true; aim.power = aim.power || 0.4; aim.t = 0; }
    } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      if (G.phase === 'aim' && !aim.drag) { if (!aim.kb) { aim.kb = true; aim.power = aim.power || 0.4; aim.t = 0; } else putt(aim.ang, aim.power); }
    }
  });
  on(window, 'keyup', e => kbd.delete(e.key));
  on(window, 'blur', () => { kbd.clear(); cam.rot = 0; });

  // =====================================================================================
  // Loop, resize, visibility
  // =====================================================================================
  let raf = 0, last = 0, manual = false;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    if (!manual) advance(dt);
    renderer.render(scene, camera);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function resize() {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setSize(r.width, r.height); camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
    if (H && cam.mode !== 'play' && !cam.keepOver && cam.mode !== 'title') overYaw();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  on(document, 'visibilitychange', () => { if (document.hidden) { persist(); if (!DEBUG) pause(); stop(); } else start(); });

  if (DEBUG) {
    /** Debug hook (?debug=1): deterministic stepping, scripted putts and the hole solver. */
    window.__pg = {
      get G() { return G; }, get S() { return S; }, get H() { return H; }, get P() { return P; }, HOLES, CONFIG, cam, aim, camera, renderer, scene, canvas,
      set manual(v) { manual = !!v; }, get manual() { return manual; },
      /** Advances n fixed steps of game time (no rAF needed) and renders once. */
      tick(n = 1) { const d = P ? P.dt : 1 / 120; for (let i = 0; i < n; i++) advance(d); renderer.render(scene, camera); return this.state(); },
      /** Ticks until the game is waiting for a putt (or the round is over). */
      settle(max = 6000) { let i = 0; while (i++ < max && G && G.phase !== 'aim' && G.phase !== 'done') advance(P.dt); renderer.render(scene, camera); return this.state(); },
      shoot(deg, power) { return putt(deg * Math.PI / 180, power); },
      state() { return G ? { phase: G.phase, hole: G.hi + 1, player: G.pi + 1, strokes: G.strokes, st: S.st, x: +S.x.toFixed(3), z: +S.z.toFixed(3), scores: G.players.map(p => p.scores.slice()) } : { phase: 'title' }; },
      /** Solver for hole i (1-based) with the current mode, or from the current ball when i is omitted. */
      solve(i, o) { const p2 = physParams(CONFIG, G ? G.peques : false); if (i == null) return solveHole(H, P, { from: { ...S }, ...(o || {}) }); return solveHole(buildHole(HOLES[i - 1], p2), p2, o); },
      /** Plays the current hole with solver putts through the real game flow. Returns the strokes used. */
      playHole(o) { let guard = 0; const hi = G.hi, pi = G.pi; this.settle(); while (G && G.phase === 'aim' && G.hi === hi && G.pi === pi && guard++ < 12) { const sol = solveHole(H, P, { from: { ...S }, ...(o || {}) }); if (!sol) return -1; const [deg, pw] = sol.shots[0]; putt(deg * Math.PI / 180, pw); let k = 0; while (k++ < 9000 && G.phase === 'roll') advance(P.dt); if (G.phase === 'result') { const s = G.score; return s; } this.settle(); } return -1; },
      aimAt(deg, power) { aim.kb = true; aim.ang = deg * Math.PI / 180; aim.power = power; aim.t = 0; },
      render() { renderer.render(scene, camera); },
      shot(q = 0.85) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
      hideUI(h) { root.classList.toggle('pg-clean', !!h); },
    };
  }

  setMuted(SAVE.muted);
  resize();
  goTitle();
  start();
  if (params.get('mode') === 'peques' || params.get('mode') === 'normal') SAVE.mode = params.get('mode');
  if (params.get('players')) SAVE.players = clamp(+params.get('players') | 0, 1, 4);
  if (params.get('holes')) SAVE.holes = +params.get('holes') === 9 ? 9 : 18;
  if (params.get('scene') === 'game') {
    newRound();
    if (DEBUG && params.get('aim')) { const [d, p] = params.get('aim').split(',').map(Number); for (let i = 0; i < 700 && G.phase !== 'aim'; i++) advance(P.dt); for (let i = 0; i < 240; i++) advance(P.dt); aim.kb = true; aim.ang = d * Math.PI / 180; aim.power = p; aim.t = 0; advance(P.dt); }
  }

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    clearCourse();
    scene.traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    if (scene.background && scene.background.dispose) scene.background.dispose();
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__pg) delete window.__pg;
    G = null; S = null; H = null; gest = null; ptrs.clear();
    root.innerHTML = '';
  };
}
