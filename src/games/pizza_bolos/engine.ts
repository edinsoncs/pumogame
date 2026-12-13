// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Pizza Bolos: ten-pin bowling in a pizzería. Pumo rolls a dough ball down a floured lane at ten
// grumpy veggie pins. The rigid-body physics (ball, pins, pin-to-pin hits) is written here; every
// model is built in code with Three.js.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG } from './config';

// <pure> ---- scoring and physics: no DOM, no Three.js (the debug hook unit-tests this part) ----
const PIN_H = 0.6;
/** Collision spheres along a pin's axis: [height above the base, radius]. */
const PIN_SPH = [[0.085, 0.085], [0.2, 0.105], [0.33, 0.082], [0.43, 0.06], [0.525, 0.072]];

/** mulberry32. */
function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/**
 * Ten-pin scoring. rolls = pins knocked by each ball, in order. Returns the frames (rolls, marks
 * such as X / - 7, cumulative score or null while a bonus is pending), the running total, whether
 * the game is over, and where the next ball goes: frame, ball (0..2), fresh (full rack) and
 * standing (pins left for that ball).
 */
function scoreGame(rolls, n = 10) {
  const frames = [], mk = v => v === 0 ? '-' : String(v), has = k => k < rolls.length;
  let i = 0, cum = 0, known = true, pending = 0;
  let next = null;
  for (let f = 0; f < n; f++) {
    const fr = { rolls: [], marks: [], cum: null }; frames.push(fr);
    let sc = null, complete = false, fresh = true, standing = 10;
    if (f < n - 1) {
      if (has(i)) {
        const a = rolls[i];
        if (a === 10) { fr.rolls = [10]; fr.marks = ['X']; if (has(i + 2)) sc = 10 + rolls[i + 1] + rolls[i + 2]; i += 1; complete = true; }
        else if (has(i + 1)) { const b = rolls[i + 1]; fr.rolls = [a, b]; fr.marks = [mk(a), a + b === 10 ? '/' : mk(b)]; if (a + b === 10) { if (has(i + 2)) sc = 10 + rolls[i + 2]; } else sc = a + b; i += 2; complete = true; }
        else { fr.rolls = [a]; fr.marks = [mk(a)]; i += 1; fresh = false; standing = 10 - a; }
      }
    } else if (has(i)) {
      const a = rolls[i], b = rolls[i + 1], c = rolls[i + 2];
      fr.rolls = [a]; fr.marks = [a === 10 ? 'X' : mk(a)];
      if (b !== undefined) { fr.rolls.push(b); fr.marks.push(a === 10 ? (b === 10 ? 'X' : mk(b)) : a + b === 10 ? '/' : mk(b)); }
      const bonus = a === 10 || (b !== undefined && a + b === 10);
      if (b !== undefined && bonus && c !== undefined) { fr.rolls.push(c); fr.marks.push(a === 10 && b !== 10 ? (b + c === 10 ? '/' : mk(c)) : c === 10 ? 'X' : mk(c)); }
      complete = b !== undefined && fr.rolls.length === (bonus ? 3 : 2);
      if (complete) sc = fr.rolls.reduce((s, v) => s + v, 0);
      else if (fr.rolls.length === 1) { if (a !== 10) { fresh = false; standing = 10 - a; } }
      else if (a === 10 && b !== 10) { fresh = false; standing = 10 - b; }
      i += fr.rolls.length;
    }
    if (sc != null && known) { cum += sc; fr.cum = cum; } else { known = false; pending += fr.rolls.reduce((s, v) => s + v, 0); }
    if (!complete && !next) next = { frame: f, ball: fr.rolls.length, fresh, standing };
  }
  return { frames, total: cum + pending, done: !next, frame: next ? next.frame : n - 1, ball: next ? next.ball : 0, fresh: next ? next.fresh : true, standing: next ? next.standing : 10 };
}

/** The scoring unit tests: [{ name, got, want, ok }]. */
function testScoring() {
  const rep = (a, k) => { const o = []; for (let i = 0; i < k; i++) o.push(...a); return o; };
  const T = [
    ['perfect game', rep([10], 12), 300],
    ['all spares 5/5 +5', rep([5], 21), 150],
    ['gutter game', rep([0], 20), 0],
    ['all nines 9-', rep([9, 0], 10), 90],
    ['10th: X X X after gutters', [...rep([0], 18), 10, 10, 10], 30],
    ['10th: spare then strike', [...rep([0], 18), 9, 1, 10], 20],
    ['10th: open frame, no 3rd ball', [...rep([0], 18), 7, 2], 9],
    ['10th: X 7 /', [...rep([0], 18), 10, 7, 3], 20],
    ['strike then 3,4', [10, 3, 4, ...rep([0], 16)], 24],
    ['spare then 3', [6, 4, 3, 0, ...rep([0], 16)], 16],
    ['mixed game', [10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1], 167],
    ['11 strikes then 9', [...rep([10], 11), 9], 299],
  ];
  const out = T.map(([name, r, want]) => { const s = scoreGame(r); return { name, got: s.total, want, ok: s.total === want && s.done && s.frames[9].cum === want }; });
  const chk = (name, got, want) => out.push({ name, got: JSON.stringify(got), want: JSON.stringify(want), ok: JSON.stringify(got) === JSON.stringify(want) });
  let s = scoreGame([...rep([0], 18), 7, 2, 5]); chk('10th open ignores extra ball', [s.total, s.done], [9, true]);
  s = scoreGame([...rep([0], 18), 10]); chk('10th after X: fresh rack, not done', [s.done, s.frame, s.ball, s.fresh], [false, 9, 1, true]);
  s = scoreGame([...rep([0], 18), 10, 6]); chk('10th after X 6: 4 pins left', [s.done, s.ball, s.fresh, s.standing], [false, 2, false, 4]);
  s = scoreGame([...rep([0], 18), 4, 6]); chk('10th after spare: fresh rack', [s.done, s.ball, s.fresh], [false, 2, true]);
  s = scoreGame([...rep([0], 18), 4, 5]); chk('10th open: done after 2', [s.done], [true]);
  s = scoreGame([10, 10]); chk('pending strikes show no cumulative', [s.frames[0].cum, s.frames[1].cum, s.frame, s.fresh], [null, null, 2, true]);
  s = scoreGame([3]); chk('second ball of a frame', [s.frame, s.ball, s.fresh, s.standing], [0, 1, false, 7]);
  s = scoreGame([10, 10, 10]); chk('turkey: first frame known', [s.frames[0].cum, s.frames[1].cum], [30, null]);
  s = scoreGame([...rep([10], 9), 10, 10]); chk('10th marks', s.frames[9].marks, ['X', 'X']);
  return out;
}

/** Rack spots [x, z] for pins 1..10 (head pin first, pin 7 back left, pin 10 back right). */
function rackSpots() {
  const S = CONFIG.pin_spacing.value, L = CONFIG.lane_length.value, out = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i <= k; i++) out.push([(i - k / 2) * S, -L - k * S * 0.866]);
  return out;
}

/**
 * The physics world: ten pins (rigid bodies made of spheres on an axis plus a flat base rim) and
 * the ball(s). Impulse-based contacts with friction, fixed timestep (call step(h)). rng only
 * jitters the rack by a few millimetres so equal throws are not carbon copies.
 */
function makeWorld(rng) {
  const P = {}; for (const k in CONFIG) if (CONFIG[k] && typeof CONFIG[k] === 'object') P[k] = CONFIG[k].value;
  const L = P.lane_length, HALF = P.lane_half, S = P.pin_spacing, COM = P.pin_com, RIM = P.pin_rim;
  const PIT_Z = -L - 3 * S * 0.866 - 0.5, BACK_Z = PIT_Z - 0.9, WALL_X = HALF + 0.38, GD = 0.07;
  const cosDown = Math.cos(P.down_tilt * Math.PI / 180), DRY_Z = -L * P.dry_from;
  const spots = rackSpots();
  const mk = kind => ({ kind, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, qx: 0, qy: 0, qz: 0, qw: 1, ax: 0, ay: 1, az: 0, im: 1, iia: 1, iip: 1, asleep: true, out: true, still: 0, r: 0, fp: 0 });
  const W = { P, pins: [], balls: [], t: 0, tDone: 0, done: true, events: [], bumpers: false, PIT_Z, BACK_Z, WALL_X, HALF, L, spots, COM };
  for (let i = 0; i < 10; i++) { const b = mk('pin'); b.i = i; b.im = 1 / P.pin_mass; b.iip = 1 / (P.pin_mass * 0.032); b.iia = 1 / (P.pin_mass * 0.009); W.pins.push(b); }

  /** Floor height under a point: lane 0, gutters a little lower, the pit behind the deck. */
  function fh(x, z) {
    if (z < PIT_Z) return -0.6;
    const ax = x < 0 ? -x : x; if (ax <= HALF) return 0;
    const t = Math.min(1, (ax - HALF) / 0.08); return -GD * t * t * (3 - 2 * t);
  }
  function imp(b, rx, ry, rz, jx, jy, jz) {
    b.vx += jx * b.im; b.vy += jy * b.im; b.vz += jz * b.im;
    const tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx;
    const d = (b.ax * tx + b.ay * ty + b.az * tz) * (b.iia - b.iip);
    b.wx += tx * b.iip + b.ax * d; b.wy += ty * b.iip + b.ay * d; b.wz += tz * b.iip + b.az * d;
  }
  function kT(b, rx, ry, rz, nx, ny, nz) {
    const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx, d = b.ax * cx + b.ay * cy + b.az * cz;
    return (cx * cx + cy * cy + cz * cz) * b.iip + d * d * (b.iia - b.iip);
  }
  /** One contact at point p with normal n pushing A away from B (B null = the building). Returns the normal impulse. */
  function solve(A, B, px, py, pz, nx, ny, nz, e, mu) {
    const rax = px - A.px, ray = py - A.py, raz = pz - A.pz;
    let rbx = 0, rby = 0, rbz = 0;
    let rvx = A.vx + A.wy * raz - A.wz * ray, rvy = A.vy + A.wz * rax - A.wx * raz, rvz = A.vz + A.wx * ray - A.wy * rax;
    if (B) { rbx = px - B.px; rby = py - B.py; rbz = pz - B.pz; rvx -= B.vx + B.wy * rbz - B.wz * rby; rvy -= B.vy + B.wz * rbx - B.wx * rbz; rvz -= B.vz + B.wx * rby - B.wy * rbx; }
    const vn = rvx * nx + rvy * ny + rvz * nz;
    if (vn >= 0) return 0;
    let k = A.im + kT(A, rax, ray, raz, nx, ny, nz); if (B) k += B.im + kT(B, rbx, rby, rbz, nx, ny, nz);
    const jn = -(1 + (vn < -0.9 ? e : 0)) * vn / k;
    imp(A, rax, ray, raz, jn * nx, jn * ny, jn * nz); if (B) imp(B, rbx, rby, rbz, -jn * nx, -jn * ny, -jn * nz);
    if (mu > 0) {
      rvx = A.vx + A.wy * raz - A.wz * ray; rvy = A.vy + A.wz * rax - A.wx * raz; rvz = A.vz + A.wx * ray - A.wy * rax;
      if (B) { rvx -= B.vx + B.wy * rbz - B.wz * rby; rvy -= B.vy + B.wz * rbx - B.wx * rbz; rvz -= B.vz + B.wx * rby - B.wy * rbx; }
      const v2 = rvx * nx + rvy * ny + rvz * nz; let tx = rvx - v2 * nx, ty = rvy - v2 * ny, tz = rvz - v2 * nz;
      const tl = Math.sqrt(tx * tx + ty * ty + tz * tz);
      if (tl > 1e-6) {
        tx /= tl; ty /= tl; tz /= tl;
        let kt = A.im + kT(A, rax, ray, raz, tx, ty, tz); if (B) kt += B.im + kT(B, rbx, rby, rbz, tx, ty, tz);
        const jt = Math.min(tl / kt, mu * jn);
        imp(A, rax, ray, raz, -jt * tx, -jt * ty, -jt * tz); if (B) imp(B, rbx, rby, rbz, jt * tx, jt * ty, jt * tz);
      }
    }
    return jn;
  }
  function wake(b) { b.asleep = false; b.still = 0; }
  /** Stands a pin straight up where it is (keeps the way it faces). */
  function upright(b) {
    const yaw = Math.atan2(2 * (b.qx * b.qz + b.qw * b.qy), 1 - 2 * (b.qx * b.qx + b.qy * b.qy));
    b.qx = 0; b.qz = 0; b.qy = Math.sin(yaw / 2); b.qw = Math.cos(yaw / 2); b.ax = 0; b.ay = 1; b.az = 0;
    b.py = COM + fh(b.px, b.pz); b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; b.asleep = true; b.still = 0;
  }
  /** True when a pin no longer counts as standing. */
  function isDown(b) { return b.out || b.ay < cosDown || b.pz < PIT_Z + 0.02 || Math.abs(b.px) > HALF + 0.06 || b.py - COM * b.ay < -0.03; }
  W.isDown = isDown; W.fh = fh;

  /** Sets the pins of mask (bit i = pin i+1) on their spots; the rest are out. Clears the balls. */
  W.rack = mask => {
    W.pins.forEach((b, i) => {
      b.out = !(mask >> i & 1); b.px = spots[i][0] + (rng() - 0.5) * P.rack_jitter; b.pz = spots[i][1] + (rng() - 0.5) * P.rack_jitter;
      b.qx = b.qy = b.qz = 0; b.qw = 1; upright(b);
    });
    W.balls.length = 0; W.done = true; W.events.length = 0;
  };
  /** Bit mask of the pins that are in play and standing right now. */
  W.mask = () => { let m = 0; W.pins.forEach((b, i) => { if (!isDown(b)) m |= 1 << i; }); return m; };

  function mkBall(o) {
    const b = mk('ball'); b.out = false; b.asleep = false; b.r = o.r; b.im = 1 / o.mass; b.iia = b.iip = 1 / (0.4 * o.mass * o.r * o.r);
    b.px = o.x; b.py = o.r + (o.y || 0); b.pz = o.z; b.vx = o.vx; b.vy = 0; b.vz = o.vz; b.wx = o.wx; b.wz = o.wz; b.split = !!o.split; b.gutter = 0; b.gone = false; b.slow = 0;
    return b;
  }
  /** Releases a ball: x on the lane, angle (rad, + = right), speed, spin (-1..1, + curves right), r, mass, split. */
  W.launch = o => {
    const vx = o.speed * Math.sin(o.angle), vz = -o.speed * Math.cos(o.angle);
    W.balls = [mkBall({ x: o.x, z: o.z ?? 0.25, r: o.r, mass: o.mass, vx, vz, wx: P.roll_start * vz / o.r, wz: -o.spin * P.spin_rate, split: o.split })];
    W.balls[0].spec = o; W.t = 0; W.tDone = 0; W.done = false; W.events.length = 0;
  };
  /** Cheese ball: breaks into three small ones. */
  W.split = () => {
    const b = W.balls[0]; if (!b || !b.split || b.gone || b.gutter || W.balls.length > 1) return false;
    const r = P.ball_radius * P.queso_radius, m = P.ball_mass * P.queso_mass, out = [];
    for (const k of [-1, 0, 1]) {
      const c = mkBall({ x: b.px + k * r * 1.9, y: b.py - b.r, z: b.pz + Math.abs(k) * r * 0.6, r, mass: m, vx: b.vx + k * P.queso_spread, vz: b.vz, wx: b.vz / r, wz: b.wz * 0.5 });
      if (W.bumpers) c.px = Math.max(-HALF + r, Math.min(HALF - r, c.px));
      out.push(c);
    }
    W.balls = out; W.events.push({ k: 'split', x: b.px, y: b.py, z: b.pz }); return true;
  };

  function sphC(b, s) { const d = PIN_SPH[s][0] - COM; return [b.px + b.ax * d, b.py + b.ay * d, b.pz + b.az * d]; }
  function floorPt(b, x, y, z, e, mu) { // y = lowest point of the shape
    const pen = fh(x, z) - y; if (pen <= 0) return;
    if (pen > b.fp) b.fp = pen;
    solve(b, null, x, y, z, 0, 1, 0, e, mu);
  }
  function collide() {
    const pins = W.pins, balls = W.balls;
    // balls: floor, pins, each other
    for (const b of balls) {
      if (b.gone) continue;
      floorPt(b, b.px, b.py - b.r, b.pz, 0.1, b.gutter ? 0.12 : b.pz > DRY_Z ? P.mu_oil : P.mu_dry);
      if (b.gutter) continue;
      for (const p of pins) {
        if (p.out) continue;
        const ddx = b.px - p.px, ddz = b.pz - p.pz; if (ddx * ddx + ddz * ddz > (b.r + 0.55) * (b.r + 0.55)) continue;
        for (let s = 0; s < PIN_SPH.length; s++) {
          const d = PIN_SPH[s][0] - COM, rs = PIN_SPH[s][1], cx = p.px + p.ax * d, cy = p.py + p.ay * d, cz = p.pz + p.az * d;
          const dx = b.px - cx, dy = b.py - cy, dz = b.pz - cz, d2 = dx * dx + dy * dy + dz * dz, R = b.r + rs;
          if (d2 >= R * R || d2 < 1e-9) continue;
          const dist = Math.sqrt(d2), nx = dx / dist, ny = dy / dist, nz = dz / dist, pen = R - dist;
          if (p.asleep) wake(p);
          const j = solve(b, p, cx + nx * rs, cy + ny * rs, cz + nz * rs, nx, ny, nz, P.e_ball_pin, P.mu_ball_pin);
          const c = Math.max(0, pen - 0.001) * 0.7 / (b.im + p.im);
          b.px += nx * c * b.im; b.py += ny * c * b.im; b.pz += nz * c * b.im; p.px -= nx * c * p.im; p.py -= ny * c * p.im; p.pz -= nz * c * p.im;
          if (j > 0.5) W.events.push({ k: 'hit', j, x: cx, y: cy, z: cz, ball: true });
        }
      }
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j]; if (a.gone || b.gone) continue;
      const dx = a.px - b.px, dy = a.py - b.py, dz = a.pz - b.pz, d2 = dx * dx + dy * dy + dz * dz, R = a.r + b.r;
      if (d2 >= R * R || d2 < 1e-9) continue;
      const dist = Math.sqrt(d2), nx = dx / dist, ny = dy / dist, nz = dz / dist;
      solve(a, b, b.px + nx * b.r, b.py + ny * b.r, b.pz + nz * b.r, nx, ny, nz, 0.5, 0.1);
      const c = (R - dist) * 0.5; a.px += nx * c; a.pz += nz * c; b.px -= nx * c; b.pz -= nz * c;
    }
    // pins: floor, walls
    for (const p of pins) {
      if (p.out || p.asleep) continue;
      for (let s = 0; s < PIN_SPH.length; s++) {
        const d = PIN_SPH[s][0] - COM, rs = PIN_SPH[s][1], cx = p.px + p.ax * d, cy = p.py + p.ay * d, cz = p.pz + p.az * d;
        floorPt(p, cx, cy - rs, cz, P.e_floor, P.mu_pin_floor);
        const sx = cx < 0 ? -1 : 1;
        if (cx * sx + rs > WALL_X) { solve(p, null, sx * WALL_X, cy, cz, -sx, 0, 0, P.e_wall, 0.2); p.px -= sx * (cx * sx + rs - WALL_X) * 0.6; }
        if (cz - rs < BACK_Z) { solve(p, null, cx, cy, BACK_Z, 0, 0, 1, 0.1, 0.3); p.pz += (BACK_Z - cz + rs) * 0.6; }
      }
      // flat base: four points of the rim, the first one being the lowest
      let ux = p.ay * p.ax, uy = p.ay * p.ay - 1, uz = p.ay * p.az, ul = Math.sqrt(ux * ux + uy * uy + uz * uz);
      if (ul < 1e-3) { ux = 1 - p.ax * p.ax; uy = -p.ax * p.ay; uz = -p.ax * p.az; ul = Math.sqrt(ux * ux + uy * uy + uz * uz); }
      ux /= ul; uy /= ul; uz /= ul;
      const wx = p.ay * uz - p.az * uy, wy = p.az * ux - p.ax * uz, wz = p.ax * uy - p.ay * ux;
      const bx = p.px - p.ax * COM, by = p.py - p.ay * COM, bz = p.pz - p.az * COM;
      floorPt(p, bx + ux * RIM, by + uy * RIM, bz + uz * RIM, P.e_floor, P.mu_pin_floor);
      floorPt(p, bx - ux * RIM, by - uy * RIM, bz - uz * RIM, P.e_floor, P.mu_pin_floor);
      floorPt(p, bx + wx * RIM, by + wy * RIM, bz + wz * RIM, P.e_floor, P.mu_pin_floor);
      floorPt(p, bx - wx * RIM, by - wy * RIM, bz - wz * RIM, P.e_floor, P.mu_pin_floor);
    }
    // pin against pin
    for (let i = 0; i < 10; i++) {
      const a = pins[i]; if (a.out) continue;
      for (let j = i + 1; j < 10; j++) {
        const b = pins[j]; if (b.out || (a.asleep && b.asleep)) continue;
        const ex = a.px - b.px, ey = a.py - b.py, ez = a.pz - b.pz; if (ex * ex + ey * ey + ez * ez > 0.62) continue;
        for (let s = 0; s < PIN_SPH.length; s++) {
          const da = PIN_SPH[s][0] - COM, ra = PIN_SPH[s][1], ax = a.px + a.ax * da, ay = a.py + a.ay * da, az = a.pz + a.az * da;
          for (let t = 0; t < PIN_SPH.length; t++) {
            const db = PIN_SPH[t][0] - COM, rb = PIN_SPH[t][1], bx = b.px + b.ax * db, by = b.py + b.ay * db, bz = b.pz + b.az * db;
            const dx = ax - bx, dy = ay - by, dz = az - bz, d2 = dx * dx + dy * dy + dz * dz, R = ra + rb;
            if (d2 >= R * R || d2 < 1e-9) continue;
            const dist = Math.sqrt(d2), nx = dx / dist, ny = dy / dist, nz = dz / dist, pen = R - dist;
            if (a.asleep) wake(a); if (b.asleep) wake(b);
            const jn = solve(a, b, bx + nx * rb, by + ny * rb, bz + nz * rb, nx, ny, nz, P.e_pin_pin, P.mu_pin_pin);
            const c = Math.max(0, pen - 0.001) * 0.25;
            a.px += nx * c; a.py += ny * c; a.pz += nz * c; b.px -= nx * c; b.py -= ny * c; b.pz -= nz * c;
            if (jn > 0.35) W.events.push({ k: 'hit', j: jn, x: bx, y: by, z: bz });
          }
        }
      }
    }
  }
  function integrate(b, h) {
    b.px += b.vx * h; b.py += b.vy * h; b.pz += b.vz * h;
    if (b.fp > 0) { b.py += Math.min(b.fp, 0.02) * 0.6; b.fp = 0; }
    const w2 = b.wx * b.wx + b.wy * b.wy + b.wz * b.wz;
    if (w2 > 3600) { const k = 60 / Math.sqrt(w2); b.wx *= k; b.wy *= k; b.wz *= k; }
    const qx = b.qx, qy = b.qy, qz = b.qz, qw = b.qw, hh = h * 0.5;
    let nx = qx + hh * (b.wx * qw + b.wy * qz - b.wz * qy), ny = qy + hh * (b.wy * qw + b.wz * qx - b.wx * qz), nz = qz + hh * (b.wz * qw + b.wx * qy - b.wy * qx), nw = qw - hh * (b.wx * qx + b.wy * qy + b.wz * qz);
    const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw); nx *= l; ny *= l; nz *= l; nw *= l;
    b.qx = nx; b.qy = ny; b.qz = nz; b.qw = nw;
    b.ax = 2 * (nx * ny - nw * nz); b.ay = 1 - 2 * (nx * nx + nz * nz); b.az = 2 * (ny * nz + nw * nx);
  }
  /** Advances the world by h seconds. Sets done when the throw has resolved (or timed out). */
  W.step = h => {
    if (W.done) return;
    W.t += h;
    const g = P.gravity * h;
    for (const p of W.pins) if (!p.out && !p.asleep) p.vy -= g;
    for (const b of W.balls) if (!b.gone) b.vy -= g;
    collide(); collide();
    let allGone = true, pinsQuiet = true;
    for (const b of W.balls) {
      if (b.gone) continue;
      integrate(b, h);
      const k = 1 - 0.015 * h; b.vx *= k; b.vz *= k;
      const sx = b.px < 0 ? -1 : 1, ax = b.px * sx;
      if (W.bumpers) {
        if (ax + b.r > HALF + 0.03 && b.pz > PIT_Z) { b.px = sx * (HALF + 0.03 - b.r); if (b.vx * sx > 0) { b.vx *= -P.bumper_bounce; b.wz *= -0.3; W.events.push({ k: 'bumper', x: b.px, y: b.py, z: b.pz }); } }
      } else if (!b.gutter && ax > HALF + 0.03 && b.pz > PIT_Z) { b.gutter = sx; W.events.push({ k: 'gutter', x: b.px, y: b.py, z: b.pz }); }
      if (b.gutter) { b.vx = (b.gutter * (HALF + 0.19) - b.px) * 10; b.wz *= 1 - 3 * h; }
      const sp = b.vx * b.vx + b.vz * b.vz; b.slow = sp < 0.05 ? b.slow + h : 0;
      if (b.split && W.balls.length === 1 && b.pz < -L * P.queso_split_at && W.split()) { allGone = false; break; }
      if (b.pz < PIT_Z - b.r || b.py < -0.45 || b.slow > 0.6 || b.pz > 4 || W.t > P.ball_max) b.gone = true; else allGone = false;
    }
    const ld = 1 - P.lin_damp * h, ad = 1 - P.ang_damp * h;
    for (const p of W.pins) {
      if (p.out || p.asleep) continue;
      integrate(p, h);
      p.vx *= ld; p.vy *= ld; p.vz *= ld; p.wx *= ad; p.wy *= ad; p.wz *= ad;
      const e = p.vx * p.vx + p.vy * p.vy + p.vz * p.vz + 0.03 * (p.wx * p.wx + p.wy * p.wy + p.wz * p.wz);
      p.still = e < 0.008 ? p.still + h : 0;
      if (p.still > 0.35) { if (p.ay > 0.985 && !isDown(p)) upright(p); else { p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0; p.asleep = true; } }
      else if (e > 0.25 || !isDown(p)) pinsQuiet = false; // a fallen pin that only rolls slowly does not hold the game up
    }
    if (allGone) { W.tDone += h; if ((pinsQuiet && W.tDone > 0.6) || W.tDone > P.settle_max) W.done = true; }
    if (W.t > P.throw_max) W.done = true;
  };
  /** After a throw: pins that fell leave play, the rest stand straight where they are. Returns { downed: [pin index], mask }. */
  W.settle = () => {
    const downed = []; let mask = 0;
    W.pins.forEach((b, i) => { if (b.out) return; if (isDown(b)) { b.out = true; b.asleep = true; downed.push(i); } else { upright(b); mask |= 1 << i; } });
    for (const b of W.balls) b.gone = true; W.done = true;
    return { downed, mask };
  };
  return W;
}

/** Runs one whole throw without drawing anything. o: launch options + mask + bumpers. */
function simulate(rng, o) {
  const W = makeWorld(rng); W.bumpers = !!o.bumpers; W.rack(o.mask ?? 1023);
  const before = W.mask(); W.launch(o);
  const h = 1 / W.P.physics_hz; let n = 0, gutter = false; const lim = 25 / h;
  while (!W.done && n < lim) { W.step(h); n++; if (W.events.length) { for (const e of W.events) if (e.k === 'gutter') gutter = true; W.events.length = 0; } }
  const hung = !W.done, r = W.settle();
  return { down: r.downed.length, mask: r.mask, before, t: +W.t.toFixed(2), steps: n, hung, gutter };
}
// </pure>
export { scoreGame, testScoring, makeWorld, simulate };

const HOME = '/games/pumocman/home/';
const ICON = id => `/games/pumocman/pumocman/ingredients/${id}.webp`;
const BALLS = {
  masa: { name: 'Masa', desc: 'La de siempre: ¡equilibrada!', icon: '' },
  pepperoni: { name: 'Pepperoni', desc: 'Pesada: arrasa con todo.', icon: ICON('pepperoni') },
  aceituna: { name: 'Aceituna', desc: 'Pequeña y muy rápida.', icon: ICON('aceituna_negra') },
  queso: { name: 'Queso', desc: 'Toca al rodar: ¡se parte en 3!', icon: ICON('queso') },
};
const VEG = ['broccoli', 'carrot', 'eggplant', 'cauliflower'];
/** Which veggie each pin is (pin 1 first). */
const PIN_VEG = [1, 0, 2, 3, 1, 0, 2, 0, 3, 1];
/** Retos de puntería: pins to clear (numbers 1..10) with a few balls. */
const RETOS = [
  { n: 'El solitario', p: [1] }, { n: 'Los gemelos', p: [2, 3] }, { n: 'La esquina', p: [10] }, { n: 'El trío', p: [1, 2, 3] },
  { n: 'El muro', p: [4, 5, 6] }, { n: 'Los vecinos', p: [3, 10] }, { n: 'El cubo', p: [2, 4, 5, 8] }, { n: 'La escalera', p: [1, 3, 6, 10] },
  { n: 'La fila del fondo', p: [7, 8, 9, 10] }, { n: 'Muy lejos', p: [5, 7] }, { n: 'El árbol', p: [3, 7, 10] }, { n: 'Los cuatro grandes', p: [4, 6, 7, 10] },
  { n: 'Ojos de serpiente', p: [7, 10] }, { n: '¡Pleno o nada!', p: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], balls: 1 },
];
const maskOf = pins => pins.reduce((m, n) => m | 1 << (n - 1), 0);
/** Small picture of a rack: ten dots, the ones in mask filled. */
const rackPic = mask => `<span class="rack">${[[6, 7, 8, 9], [3, 4, 5], [1, 2], [0]].map(r => `<i>${r.map(i => `<u class="${mask >> i & 1 ? 'on' : ''}"></u>`).join('')}</i>`).join('')}</span>`;

const MARKUP = `
<div class="stage"></div>
<div class="vign"></div>

<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <img class="emb" src="${HOME}emblem.webp" alt="PUMO">
    <h1 class="logo">Pizza <b>Bolos</b></h1>
    <p class="tag">¡Lanza la masa y tumba a las verduras gruñonas!</p>
    <div class="modes" role="group" aria-label="Dificultad">
      <button class="chip" data-mode="peques">\uE691 Peques</button>
      <button class="chip" data-mode="normal">\uE611 Normal</button>
    </div>
    <button class="btn go big" data-a="solo">\uE675 1 jugador</button>
    <div class="row2">
      <button class="btn gold" data-a="duo">\uE601 2 jugadores</button>
      <button class="btn gold" data-a="retos">\uE615 Retos</button>
    </div>
    <div class="row2">
      <button class="btn ghost" data-a="balls">\uE611 Bolas</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="best"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic"><img src="${HOME}purple_hero.webp" alt=""><span class="big-emo h-side">\uE607</span></div><p><b>Colócate:</b> arrastra a los lados para mover a Pumo.</p></li>
      <li><div class="pic"><span class="dough"></span><span class="hand h-up">\uE648</span></div><p><b>Lanza:</b> desliza el dedo hacia arriba. ¡Más rápido, más fuerza!</p></li>
      <li><div class="pic"><svg viewBox="0 0 96 64" aria-hidden="true"><path d="M30 60 C30 34 34 22 62 8" fill="none" stroke="#8a4dff" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 11"/><path d="M52 6 L66 6 L60 19 Z" fill="#8a4dff"/></svg><span class="dough sm"></span></div><p><b>Curva:</b> desliza torciendo el dedo y la bola gira al final.</p></li>
      <li><div class="pic"><img src="${HOME}broccoli.webp" alt=""><img src="${HOME}carrot.webp" alt=""><img src="${HOME}eggplant.webp" alt=""></div><p><b>Tumba los 10:</b> todos a la primera es <b>¡PLENO!</b> (X). En dos bolas, <b>semipleno</b> (/).</p></li>
      <li><div class="pic"><img src="${ICON('pepperoni')}" alt=""><img src="${ICON('aceituna_negra')}" alt=""><img src="${ICON('queso')}" alt=""></div><p><b>Monedas:</b> gana monedas y compra bolas especiales.</p></li>
    </ol>
    <p class="keys">Teclado: <b>← →</b> mover · <b>Espacio</b> medidor (dirección, fuerza, efecto) · <b>B</b> bolas · <b>Esc</b> pausa</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="solo">¡A jugar!</button>
    </div>
  </div>
</section>

<section class="scr retos" data-s="retos">
  <div class="hwrap">
    <h2>Retos de puntería</h2>
    <p class="rsub">Tumba todos los bolos con pocas bolas. ¡Menos bolas, más estrellas!</p>
    <div class="rgrid"></div>
    <div class="row"><button class="btn ghost" data-a="home">← Volver</button></div>
  </div>
</section>

<section class="scr game" data-s="game">
  <header class="hud">
    <div class="hrow">
      <button class="hbtn" data-a="pause" aria-label="Pausa">\uE671</button>
      <img class="hemb" src="${HOME}emblem.webp" alt="PUMO">
      <div class="turn"></div>
      <div class="hcoins"><span class="coin"></span><b>0</b></div>
      <button class="hbtn mute" data-a="mute" aria-label="Sonido">\uE699</button>
    </div>
    <div class="sb"></div>
  </header>
  <div class="meter"><small></small><div class="mbar"><i></i></div></div>
  <div class="bottom">
    <div class="tip"></div>
    <div class="acts">
      <button class="abtn ball" data-a="balls" aria-label="Cambiar de bola"></button>
      <button class="abtn" data-a="left" aria-label="Mover a la izquierda">\uE66A</button>
      <button class="abtn" data-a="right" aria-label="Mover a la derecha">\uE675</button>
      <button class="abtn wide" data-a="meter">\uE615 Medidor</button>
    </div>
  </div>
  <div class="banner"></div>
</section>

<div class="modal"><div class="card"></div></div>
<div class="fx"></div>
`;

/**
 * Mounts Pizza Bolos into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, listeners, sound and WebGL and empties root.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels (only for throwaway DOM effects; the game runs on its own clock). */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  let dead = false;

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const TAU = Math.PI * 2;

  // ---- Randomness: gameplay through rng(); effects through fx() ----
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  const rng = makeRng(SEED);
  const fx = makeRng(SEED * 7919 + 13);

  // ---- Save ----
  const KEY = 'pumo.pizza_bolos.save';
  let SAVE = { v: 1, muted: false, mode: 'normal', best: { peques: 0, normal: 0 }, coins: 0, balls: ['masa'], ball: 'masa', retos: {}, strikes: 0 };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) SAVE = { ...SAVE, ...s, best: { ...SAVE.best, ...(s.best || {}) }, retos: { ...(s.retos || {}) } }; } catch (e) { /* no save */ }
  if (!Array.isArray(SAVE.balls) || !SAVE.balls.includes('masa')) SAVE.balls = ['masa'];
  if (!SAVE.balls.includes(SAVE.ball)) SAVE.ball = 'masa';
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
    no: () => tone(200, 0.16, 'square', 0.1, 150),
    tick: () => tone(520, 0.04, 'triangle', 0.1),
    lock: () => { tone(880, 0.08, 'triangle', 0.18); tone(1320, 0.1, 'triangle', 0.12, 0, 0.05); },
    whoosh: () => noise(0.4, 0.3, 700, 0.7),
    release: () => { noise(0.16, 0.4, 240, 1, 'lowpass'); tone(120, 0.18, 'sine', 0.3, 70); },
    rumble: v => noise(0.16, 0.05 + v * 0.07, 150 + v * 120, 0.8, 'lowpass'),
    pin: j => { const v = clamp(j / 5, 0.12, 1); tone(700 + fx() * 600, 0.06 + fx() * 0.05, 'triangle', 0.22 * v, 300 + fx() * 200); noise(0.07, 0.3 * v, 1800 + fx() * 1500, 1.5); },
    crash: () => { noise(0.45, 0.5, 900, 0.6); noise(0.25, 0.4, 2600, 0.8, 'bandpass', 0.03); tone(180, 0.2, 'sine', 0.3, 80); },
    gutter: () => { noise(0.3, 0.3, 300, 1, 'lowpass'); tone(260, 0.25, 'triangle', 0.18, 130); },
    bumper: () => tone(240 + fx() * 60, 0.12, 'sine', 0.3, 140),
    split: () => { [700, 900, 1150].forEach((f, i) => tone(f, 0.1, 'square', 0.1, 0, i * 0.04)); noise(0.15, 0.2, 2000, 1); },
    sweep: () => noise(0.7, 0.12, 500, 0.6, 'lowpass'),
    thud: () => { noise(0.1, 0.25, 200, 1, 'lowpass'); tone(90, 0.12, 'sine', 0.25, 60); },
    coin: () => { tone(988, 0.06, 'square', 0.08); tone(1319, 0.14, 'square', 0.08, 0, 0.05); },
    strike: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.26, 'triangle', 0.22, 0, i * 0.08)); noise(1.1, 0.18, 1500, 0.5, 'bandpass', 0.1); },
    spare: () => { [523, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.09)); },
    meh: () => { tone(330, 0.2, 'triangle', 0.16, 0); tone(262, 0.3, 'triangle', 0.16, 0, 0.18); },
    heart: () => tone(70, 0.16, 'sine', 0.4, 45),
    win: () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.11)); },
    star: i => tone(880 * Math.pow(1.26, i), 0.25, 'triangle', 0.22),
  };
  function setMuted(m) {
    SAVE.muted = m; persist();
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), hud: $('.hud'), turn: $('.turn'), hcoins: $('.hcoins b'), sb: $('.sb'), meter: $('.meter'), mlabel: $('.meter small'), mmark: $('.mbar i'),
    bottom: $('.bottom'), tip: $('.tip'), acts: $('.acts'), ballBtn: $('.abtn.ball'), banner: $('.banner'), modal: $('.modal'), card: $('.card'), fxl: $('.fx'), best: $('.best'), rgrid: $('.rgrid'), vign: $('.vign'),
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
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'cv';
  E.stage.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a1630');
  scene.fog = new THREE.Fog('#2a1630', 20, 44);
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
  scene.environmentIntensity = 0.3;

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = track(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  const std = (color, roughness = 0.6, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const geo = g => track(g);
  /** Mesh with shadows. */
  function mesh(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }
  function box(w, h, d, m, x, y, z, cast = false) { const o = mesh(geo(new THREE.BoxGeometry(w, h, d)), m, cast, true); o.position.set(x, y, z); scene.add(o); return o; }

  // ---- Lights (one shadow light) ----
  scene.add(new THREE.HemisphereLight('#ffe6c4', '#4a2c2a', 1.1));
  const key = new THREE.DirectionalLight('#fff0db', 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 26;
  key.shadow.camera.left = -4.6; key.shadow.camera.right = 4.6; key.shadow.camera.top = 4.6; key.shadow.camera.bottom = -4.6;
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#c9b8ff', 0.4);
  fill.position.set(-6, 4, 6); scene.add(fill);

  // =====================================================================================
  // The alley
  // =====================================================================================
  let world = makeWorld(rng), pvWorld = null;
  const L = world.L, HALF = world.HALF, PIT_Z = world.PIT_Z, BACK_Z = world.BACK_Z, WALL_X = world.WALL_X, COM = world.COM;
  const NEAR_Z = 3.0, LANE_LEN = NEAR_Z - PIT_Z, GUT_W = WALL_X - HALF;
  const BR = tune.ball_radius;

  const embImg = new Image();
  // Lane: floured maple planks with arrows, the foul line and the PUMO emblem painted on
  const laneC = document.createElement('canvas'); laneC.width = 256; laneC.height = 2048;
  const zToY = z => (NEAR_Z - z) / LANE_LEN; // 0 near .. 1 far
  function drawLane() {
    const g = laneC.getContext('2d'), w = 256, h = 2048, vr = makeRng(41);
    const cy = z => h * (1 - zToY(z));
    for (let i = 0; i < 12; i++) { const l = 205 + vr() * 26; g.fillStyle = `rgb(${l + 22},${l - 8},${l - 62})`; g.fillRect(i * w / 12, 0, w / 12 + 1, h); g.fillStyle = 'rgba(90,50,20,.16)'; g.fillRect(i * w / 12, 0, 1.5, h); }
    // Stagger the end joints of the maple boards.
    for (let board = 0; board < 12; board++) {
      const x = board * w / 12;
      for (let y = vr() * h / 4; y < h; y += h / 4) {
        g.fillStyle = 'rgba(86,39,12,.23)'; g.fillRect(x, y, w / 12, 2);
        g.fillStyle = 'rgba(255,248,205,.35)'; g.fillRect(x, y + 2, w / 12, 1);
      }
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(120,70,30,${vr() * 0.07})`; g.fillRect(vr() * w, vr() * h, 1 + vr() * 2, 20 + vr() * 120); }
    // approach is a little darker
    g.fillStyle = 'rgba(150,80,30,.2)'; g.fillRect(0, cy(0), w, h - cy(0));
    g.fillStyle = '#e3173e'; g.fillRect(0, cy(0) - 5, w, 10);
    g.fillStyle = '#6b3a1c'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(w * (i + 1) / 8, cy(1.3), 4, 0, TAU); g.fill(); g.beginPath(); g.arc(w * (i + 1) / 8, cy(-0.9), 3.5, 0, TAU); g.fill(); }
    // arrows
    g.fillStyle = '#8a4dff';
    for (let i = 0; i < 7; i++) { const x = w * (i + 1) / 8, z = -L * 0.3 - (3 - Math.abs(i - 3)) * 0.35, y = cy(z); g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 9, y + 12); g.lineTo(x - 9, y + 12); g.closePath(); g.fill(); }
    if (embImg.complete && embImg.naturalWidth) { g.globalAlpha = 0.9; const ew = 0.95 * w / (HALF * 2), eh = 0.95 * h / LANE_LEN; g.drawImage(embImg, w / 2 - ew / 2, cy(-L * 0.52) - eh / 2, ew, eh); g.globalAlpha = 1; }
    // flour
    for (let i = 0; i < 2600; i++) { const y = vr() * cy(0) * (0.25 + 0.75 * vr()); g.fillStyle = `rgba(255,255,255,${0.1 + vr() * 0.32})`; const s = 1 + vr() * 2.4; g.fillRect(vr() * w, cy(0) - y * 0.9 - 20, s, s * (2 + vr() * 4)); }
    // pin spots
    g.fillStyle = 'rgba(60,30,20,.5)'; for (const [x, z] of world.spots) { g.beginPath(); g.ellipse(w / 2 + x / (HALF * 2) * w, cy(z), 7, 5.5, 0, 0, TAU); g.fill(); }
  }
  drawLane();
  const laneTex = track(new THREE.CanvasTexture(laneC)); laneTex.colorSpace = THREE.SRGBColorSpace; laneTex.anisotropy = 8;
  const laneMat = std('#ffffff', 0.34, { map: laneTex });
  const woodSide = std('#b9783e', 0.6);
  const lane = mesh(geo(new THREE.BoxGeometry(HALF * 2, 0.3, LANE_LEN)), [woodSide, woodSide, laneMat, woodSide, woodSide, woodSide], false, true);
  lane.position.set(0, -0.15, (NEAR_Z + PIT_Z) / 2); scene.add(lane);
  // top face of a box maps v along -z already (far = top of the canvas)

  const gutMat = std('#3b2a3a', 0.5, { metalness: 0.2 });
  const capMat = std('#8a4dff', 0.45);
  const floorTex = canvasTex(256, 256, (g, w, h) => {
    const vr = makeRng(7);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const l = vr() * 10; g.fillStyle = (r + c) % 2 ? `rgb(${238 - l},${222 - l},${196 - l})` : `rgb(${190 - l},${72 - l},${50 - l})`; g.fillRect(c * 64, r * 64, 64, 64); }
    g.strokeStyle = 'rgba(70,40,30,.35)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  const ROOM_X = 6.2, ROOM_NEAR = 7, WALL_BACK = BACK_Z - 0.25;
  function floorPiece(x0, x1, z0, z1) {
    const t = track(floorTex.clone()); t.repeat.set((x1 - x0) / 2.4, (z1 - z0) / 2.4); t.needsUpdate = true;
    const m = mesh(geo(new THREE.PlaneGeometry(x1 - x0, z1 - z0)), std('#ffffff', 0.5, { map: t }), false, true);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); scene.add(m);
  }
  const CAP_X = WALL_X + 0.24;
  floorPiece(-ROOM_X, -CAP_X, WALL_BACK, ROOM_NEAR); floorPiece(CAP_X, ROOM_X, WALL_BACK, ROOM_NEAR);
  // approach: warm wood around the lane's near end
  const appr = mesh(geo(new THREE.PlaneGeometry(CAP_X * 2, ROOM_NEAR)), std('#c98a4b', 0.5), false, true);
  appr.rotation.x = -Math.PI / 2; appr.position.set(0, -0.002, ROOM_NEAR / 2); scene.add(appr);
  for (const sx of [-1, 1]) {
    box(GUT_W, 0.05, -PIT_Z, gutMat, sx * (HALF + GUT_W / 2), -0.095, PIT_Z / 2);                    // gutter
    box(0.24, 0.3, -WALL_BACK, capMat, sx * (WALL_X + 0.12), -0.09, WALL_BACK / 2);                  // divider
    const kb = box(0.12, 0.95, 2.7, std('#e3173e', 0.5), sx * (WALL_X + 0.06), 0.475, PIT_Z + 0.9);  // kickback wall
    kb.castShadow = true;
    box(0.13, 0.1, 2.7, std('#fff8ec', 0.5), sx * (WALL_X + 0.06), 0.62, PIT_Z + 0.9);
  }
  // pit, curtain and the pinsetter housing with the scoreboard
  const dark = std('#140a1c', 0.95);
  box(WALL_X * 2 + 0.4, 0.05, 1.3, dark, 0, -0.62, PIT_Z - 0.5);
  box(WALL_X * 2 + 0.4, 2.4, 0.1, dark, 0, 0.6, BACK_Z - 0.05);
  const HOUSE_Y = 1.25, HOUSE_Z = -L - 0.25;
  const house = box(WALL_X * 2 + 0.5, 1.15, HOUSE_Z - WALL_BACK, std('#e3173e', 0.45), 0, HOUSE_Y + 0.575, (HOUSE_Z + WALL_BACK) / 2, true);
  box(WALL_X * 2 + 0.54, 0.1, HOUSE_Z - WALL_BACK + 0.04, std('#fff8ec', 0.5), 0, HOUSE_Y + 0.04, (HOUSE_Z + WALL_BACK) / 2);
  const screenC = document.createElement('canvas'); screenC.width = 512; screenC.height = 192;
  const screenTex = track(new THREE.CanvasTexture(screenC)); screenTex.colorSpace = THREE.SRGBColorSpace;
  const screenM = new THREE.Mesh(geo(new THREE.PlaneGeometry(2.3, 0.86)), track(new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })));
  screenM.position.set(0, HOUSE_Y + 0.62, HOUSE_Z + 0.012); scene.add(screenM);
  /** Paints the scoreboard above the pins: PUMO emblem, a small line and a big one. */
  function drawScreen(small, big, color = '#ffcf2e') {
    const g = screenC.getContext('2d'), w = 512, h = 192;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b0f66'); gr.addColorStop(1, '#1b0848'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffcf2e'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    if (embImg.complete && embImg.naturalWidth) g.drawImage(embImg, 22, 30, 132, 132);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff8ec'; g.font = 'bold 30px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif';
    g.fillText(small, 326, 52, 330);
    g.fillStyle = color; g.font = 'bold 82px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif'; g.fillText(big, 326, 122, 330);
    screenTex.needsUpdate = true;
  }
  let screenTxt = ['PIZZA BOLOS', 'PUMO'];
  const setScreen = (a, b, c) => { screenTxt = [a, b, c]; drawScreen(a, b, c); };
  embImg.onload = () => { if (dead) return; drawLane(); laneTex.needsUpdate = true; drawScreen(...screenTxt); };
  embImg.src = HOME + 'emblem.webp';
  drawScreen(...screenTxt);

  // bumpers (Peques)
  const bumpers = new THREE.Group(); scene.add(bumpers);
  const bumpM = std('#ffcf2e', 0.35, { metalness: 0.3 });
  for (const sx of [-1, 1]) {
    const rail = mesh(geo(new THREE.CylinderGeometry(0.045, 0.045, -PIT_Z, 10)), bumpM); rail.rotation.x = Math.PI / 2; rail.position.set(sx * (HALF + 0.075), 0.13, PIT_Z / 2); bumpers.add(rail);
    const postG = geo(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6));
    for (let z = -0.3; z > PIT_Z; z -= 1.2) { const p = mesh(postG, capMat, false, false); p.position.set(sx * (HALF + 0.075), 0.03, z); bumpers.add(p); }
  }
  // sweep bar
  const bar = mesh(geo(new RoundedBoxGeometry(WALL_X * 2 - 0.06, 0.16, 0.07, 2, 0.02)), std('#8a4dff', 0.4));
  const BAR_PARK = new THREE.Vector3(0, HOUSE_Y + 0.3, HOUSE_Z - 0.25);
  bar.position.copy(BAR_PARK); scene.add(bar);

  // ---- The pizzería around the lane ----
  const brickTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#cdb79c'; g.fillRect(0, 0, w, h); const vr = makeRng(21), bh = h / 8, bw = w / 4;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0), y = r * bh;
      g.fillStyle = `rgb(${160 + vr() * 50},${66 + vr() * 30},${44 + vr() * 20})`; g.beginPath(); g.roundRect(x + 3, y + 3, bw - 6, bh - 6, 4); g.fill();
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 3, y + bh - 9, bw - 6, 5);
    }
  });
  function wall(w, h, x, y, z, ry) {
    const t = track(brickTex.clone()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2.2, h / 2.2); t.needsUpdate = true;
    const m = mesh(geo(new THREE.PlaneGeometry(w, h)), std('#ffffff', 0.85, { map: t }), false, true); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  }
  const ROOM_LEN = ROOM_NEAR - WALL_BACK;
  wall(ROOM_X * 2, 6, 0, 3, WALL_BACK, 0);
  wall(ROOM_X * 2, 6, 0, 3, ROOM_NEAR, Math.PI);
  wall(ROOM_LEN, 6, -ROOM_X, 3, (ROOM_NEAR + WALL_BACK) / 2, Math.PI / 2);
  wall(ROOM_LEN, 6, ROOM_X, 3, (ROOM_NEAR + WALL_BACK) / 2, -Math.PI / 2);
  // cream wainscot + red band on the side walls
  for (const sx of [-1, 1]) { box(0.06, 1.0, ROOM_LEN, std('#fff1dc', 0.6), sx * (ROOM_X - 0.03), 0.5, (ROOM_NEAR + WALL_BACK) / 2); box(0.08, 0.12, ROOM_LEN, std('#e3173e', 0.5), sx * (ROOM_X - 0.04), 1.04, (ROOM_NEAR + WALL_BACK) / 2); }
  // neon signs
  const signTex = (txt, col) => canvasTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 74px "Arial Rounded MT Bold","Trebuchet MS",Verdana,PumoIcons, sans-serif';
    g.shadowColor = col; g.shadowBlur = 22; g.fillStyle = col; g.fillText(txt, w / 2, h / 2 + 4, w - 30); g.shadowBlur = 8; g.fillStyle = '#fff'; g.fillText(txt, w / 2, h / 2 + 4, w - 30);
  });
  function sign(txt, col, w, x, y, z, ry) {
    const m = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, w / 4)), track(new THREE.MeshBasicMaterial({ map: signTex(txt, col), transparent: true, toneMapped: false }))); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  }
  sign('PIZZERÍA PUMO', '#ff5a7a', 4.4, -ROOM_X + 0.05, 2.9, -L * 0.45, Math.PI / 2);
  sign('¡A RODAR!', '#ffd24a', 3.2, ROOM_X - 0.05, 2.9, -L * 0.6, -Math.PI / 2);
  sign('PIZZA BOLOS', '#b58cff', 4.2, 0, 3.35, WALL_BACK + 0.05, 0);
  const wallEmb = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.1, 1.1)), track(new THREE.MeshBasicMaterial({ map: (() => { const t = track(new THREE.TextureLoader().load(HOME + 'emblem.webp')); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, alphaTest: 0.3, toneMapped: false })));
  wallEmb.position.set(-3.6, 2.6, WALL_BACK + 0.06); scene.add(wallEmb);
  const wallEmb2 = wallEmb.clone(); wallEmb2.position.x = 3.6; scene.add(wallEmb2);
  // tables with pizzas
  const clothTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff8ec'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(227,23,62,.75)'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 16, 0, 16, h); g.fillRect(0, i * 16, w, 16); } }, [2, 2]);
  const clothM = std('#ffffff', 0.8, { map: clothTex }), legM = std('#5a3320', 0.6), crustM = std('#e0a85a', 0.7), sauceM = std('#c8321e', 0.5), cheeseM = std('#ffd65a', 0.5), pepM = std('#a8201a', 0.5);
  const tabG = geo(new THREE.CylinderGeometry(0.75, 0.75, 0.07, 24)), legG = geo(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 10)), footG = geo(new THREE.CylinderGeometry(0.34, 0.36, 0.05, 16));
  const pzG = geo(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 24)), pzG2 = geo(new THREE.CylinderGeometry(0.39, 0.39, 0.045, 24)), pepG = geo(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10));
  const stoolG = geo(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14)), stoolLegG = geo(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 8));
  function table(x, z, k) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const top = mesh(tabG, clothM); top.position.y = 0.86; const leg = mesh(legG, legM); leg.position.y = 0.43; const foot = mesh(footG, legM, false); foot.position.y = 0.025;
    const pz = mesh(pzG, crustM, false); pz.position.y = 0.915; const pz2 = mesh(pzG2, k % 2 ? cheeseM : sauceM, false); pz2.position.y = 0.92;
    g.add(top, leg, foot, pz, pz2);
    for (let i = 0; i < 6; i++) { const p = mesh(pepG, k % 2 ? pepM : cheeseM, false, false); const a = i * 1.05 + k; p.position.set(Math.cos(a) * 0.24, 0.925, Math.sin(a) * 0.24); g.add(p); }
    for (const a of [0.6 + k, 3.4 + k]) { const s = mesh(stoolG, std(k % 2 ? '#8a4dff' : '#e3173e', 0.5)); s.position.set(Math.cos(a) * 1.15, 0.52, Math.sin(a) * 1.15); const sl = mesh(stoolLegG, legM, false); sl.position.set(s.position.x, 0.25, s.position.z); g.add(s, sl); }
    scene.add(g);
  }
  [[-3.6, -2.2], [-4.2, -6.4], [-3.5, -10.6], [3.7, -1.2], [4.3, -5.2], [3.5, -9.4]].forEach(([x, z], i) => table(x, z, i));
  // hanging lamps and string lights
  const bulbMat = track(new THREE.MeshStandardMaterial({ color: '#fff2c0', emissive: '#ffcf6a', emissiveIntensity: 2.4 }));
  const bulbG = geo(new THREE.SphereGeometry(0.07, 10, 8)), shadeG = geo(new THREE.ConeGeometry(0.42, 0.34, 18, 1, true)), cordG = geo(new THREE.CylinderGeometry(0.012, 0.012, 2.2, 5));
  const shadeM = std('#e3173e', 0.5, { side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const z = -1.5 - i * (L - 1) / 3.2, lamp = new THREE.Group(); lamp.position.set(0, 3.1, z);
    const sh = mesh(shadeG, shadeM, false, false), bl = new THREE.Mesh(geo(new THREE.SphereGeometry(0.13, 12, 10)), bulbMat); bl.position.y = -0.12; const cd = mesh(cordG, legM, false, false); cd.position.y = 1.25;
    lamp.add(sh, bl, cd); scene.add(lamp);
  }
  for (const sx of [-1, 1]) for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(bulbG, bulbMat); b.position.set(sx * (ROOM_X - 0.25), 4.2 - Math.abs(Math.sin(i * 0.62)) * 0.4, ROOM_NEAR - 1 - i * (ROOM_LEN - 1.5) / 25); scene.add(b); }
  for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(bulbG, bulbMat); b.position.set(-ROOM_X + 0.6 + i * (ROOM_X * 2 - 1.2) / 15, 4.45 - Math.abs(Math.sin(i * 0.7)) * 0.4, WALL_BACK + 0.2); scene.add(b); }

  // =====================================================================================
  // Veggie pins
  // =====================================================================================
  const pinProfile = [[0, 0], [0.066, 0], [0.08, 0.02], [0.097, 0.11], [0.105, 0.2], [0.094, 0.29], [0.07, 0.38], [0.058, 0.44], [0.066, 0.5], [0.072, 0.54], [0.06, 0.585], [0, PIN_H]].map(p => new THREE.Vector2(p[0], p[1]));
  const pinG = geo(new THREE.LatheGeometry(pinProfile, 20));
  const white = std('#ffffff', 0.15), ink = std('#1f1d3a', 0.2), redBand = std('#e3173e', 0.45);
  const eyeG = geo(new THREE.SphereGeometry(0.028, 12, 10)), pupG = geo(new THREE.SphereGeometry(0.014, 8, 6)), browG = geo(new THREE.BoxGeometry(0.05, 0.012, 0.012)), frownG = geo(new THREE.TorusGeometry(0.024, 0.006, 5, 10, Math.PI));
  const bandG = geo(new THREE.TorusGeometry(0.061, 0.012, 6, 18)), floretG = geo(new THREE.IcosahedronGeometry(0.06, 1)), leafG = geo(new THREE.ConeGeometry(0.022, 0.13, 6)), capG = geo(new THREE.ConeGeometry(0.085, 0.07, 8)), stemG = geo(new THREE.CylinderGeometry(0.014, 0.018, 0.06, 6));
  const vegM = { broccoli: std('#8fc04a', 0.6), carrot: std('#ff8a1f', 0.5), eggplant: track(new THREE.MeshPhysicalMaterial({ color: '#6a2c9c', roughness: 0.25, clearcoat: 0.8 })), cauliflower: std('#f6eeda', 0.7) };
  const greenD = std('#2f8a2f', 0.6), greenL = std('#57b04a', 0.6), creamM = std('#fff6e2', 0.8);
  /** One grumpy veggie pin; origin at the middle of its base, face towards +z (the player). */
  function makePin(type) {
    const g = new THREE.Group();
    g.add(mesh(pinG, vegM[type]));
    const band = mesh(bandG, redBand, false, false); band.rotation.x = Math.PI / 2; band.position.y = 0.43; g.add(band);
    for (const sx of [-1, 1]) {
      const e = mesh(eyeG, white, false, false); e.position.set(sx * 0.04, 0.27, 0.083); e.scale.z = 0.7;
      const p = mesh(pupG, ink, false, false); p.position.set(sx * 0.037, 0.267, 0.104);
      const b = mesh(browG, ink, false, false); b.position.set(sx * 0.042, 0.305, 0.098); b.rotation.z = -sx * 0.5;
      g.add(e, p, b);
    }
    const mo = mesh(frownG, ink, false, false); mo.position.set(0, 0.19, 0.1); g.add(mo);
    if (type === 'broccoli' || type === 'cauliflower') {
      const m = type === 'broccoli' ? greenD : creamM;
      [[0, 0.6, 0, 1.15], [0.055, 0.565, 0.02, 0.9], [-0.055, 0.565, 0.02, 0.9], [0, 0.565, -0.055, 0.9], [0.02, 0.57, 0.055, 0.8]].forEach(([x, y, z, s]) => { const f = mesh(floretG, m, true, false); f.position.set(x, y, z); f.scale.setScalar(s); g.add(f); });
      if (type === 'cauliflower') for (let i = 0; i < 5; i++) { const l = mesh(leafG, greenL, false, false); const a = i * TAU / 5; l.position.set(Math.cos(a) * 0.075, 0.5, Math.sin(a) * 0.075); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(l); }
    } else if (type === 'carrot') {
      for (let i = 0; i < 4; i++) { const l = mesh(leafG, greenL, true, false); const a = i * TAU / 4 + 0.4; l.position.set(Math.cos(a) * 0.025, 0.65, Math.sin(a) * 0.025); l.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(l); }
    } else {
      const c = mesh(capG, greenD, true, false); c.position.y = 0.6; const s = mesh(stemG, greenL, false, false); s.position.y = 0.65; g.add(c, s);
    }
    scene.add(g); return g;
  }
  const pinMesh = PIN_VEG.map(v => makePin(VEG[v]));
  /** What each pin looks like outside the physics: lifted by the pinsetter, pushed by the bar, hidden. */
  const pinV = pinMesh.map(() => ({ lift: 0, push: false, hidden: false, k: 1 }));

  // ---- Balls ----
  const ballG = geo(new THREE.SphereGeometry(1, 28, 20));
  const spots = (g, w, h, n, col, r0, r1, seed) => { const vr = makeRng(seed); for (let i = 0; i < n; i++) { const y = h * (0.12 + vr() * 0.76), x = vr() * w, r = r0 + vr() * (r1 - r0), sx = 1 / Math.max(0.35, Math.sin(Math.PI * y / h)); g.fillStyle = col; for (const dx of [0, -w, w]) { g.beginPath(); g.ellipse(x + dx, y, r * sx, r, 0, 0, TAU); g.fill(); } } };
  const ballM = {
    masa: std('#ffffff', 0.85, { map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f3dcae'; g.fillRect(0, 0, w, h); spots(g, w, h, 26, 'rgba(255,255,255,.75)', 4, 11, 3); spots(g, w, h, 14, 'rgba(214,170,110,.6)', 3, 7, 5); }) }),
    pepperoni: std('#ffffff', 0.5, { map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#c4281c'; g.fillRect(0, 0, w, h); spots(g, w, h, 22, '#8c140f', 4, 9, 8); spots(g, w, h, 16, '#ef7a5a', 2, 5, 9); }) }),
    aceituna: track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.18, clearcoat: 1, map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#2a2233'; g.fillRect(0, 0, w, h); spots(g, w, h, 3, '#e3173e', 11, 14, 4); spots(g, w, h, 10, '#473a55', 3, 6, 6); }) })),
    queso: std('#ffffff', 0.45, { map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); spots(g, w, h, 18, '#e0a51e', 5, 12, 12); spots(g, w, h, 8, '#fff0a8', 2, 5, 2); }) }),
  };
  const ballMesh = [0, 1, 2].map(() => { const m = mesh(ballG, ballM.masa); m.visible = false; scene.add(m); return m; });
  /** What a ball type does in the physics. */
  function ballSpec(id) {
    const s = { r: tune.ball_radius, mass: tune.ball_mass, speed: 1, hook: 1, split: false };
    if (id === 'pepperoni') { s.mass *= tune.pepperoni_mass; s.speed = tune.pepperoni_speed; s.hook = tune.pepperoni_hook; }
    else if (id === 'aceituna') { s.r *= tune.aceituna_radius; s.mass *= tune.aceituna_mass; s.speed = tune.aceituna_speed; }
    else if (id === 'queso') s.split = true;
    return s;
  }
  const ballIco = id => BALLS[id].icon ? `<img src="${BALLS[id].icon}" alt="">` : '<span class="dough"></span>';

  // ---- Aim dots and flour puffs ----
  const dotM = track(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }));
  const dotG = geo(new THREE.CircleGeometry(0.05, 12));
  const dots = []; for (let i = 0; i < 24; i++) { const d = new THREE.Mesh(dotG, dotM); d.rotation.x = -Math.PI / 2; d.visible = false; scene.add(d); dots.push(d); }
  const puffM = track(new THREE.MeshBasicMaterial({ color: '#fff8ec', transparent: true, opacity: 0.7, depthWrite: false }));
  const puffG = geo(new THREE.SphereGeometry(0.07, 8, 6));
  const puffs = []; for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(puffG, puffM); m.visible = false; scene.add(m); puffs.push({ m, life: 0, vx: 0, vy: 0, vz: 0, max: 1 }); }
  let puffI = 0;
  function puff(x, y, z, n = 5, power = 1) {
    for (let i = 0; i < n; i++) { const p = puffs[puffI++ % puffs.length]; p.m.position.set(x, y, z); p.m.visible = true; p.max = p.life = 0.45 + fx() * 0.4; p.vx = (fx() - 0.5) * 2.2 * power; p.vy = (0.6 + fx() * 1.6) * power; p.vz = (fx() - 0.5) * 2.2 * power; }
  }
  function puffsUpdate(dt) {
    for (const p of puffs) { if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; } p.vy -= 2.5 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; const k = p.life / p.max; p.m.scale.setScalar(0.5 + (1 - k) * 2.2); p.m.material.opacity = 0.7; p.m.visible = k > 0.05; if (k < 0.5) p.m.scale.multiplyScalar(k * 2); }
  }

  // =====================================================================================
  // Pumo, the bowler (the shared PUMO model from Pumo Pizzaiolo 3D)
  // =====================================================================================
  const pumo = new THREE.Group(); scene.add(pumo);
  const PR = 0.78, PS = 0.6;
  const purple = track(new THREE.MeshPhysicalMaterial({ color: '#8a4dff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d6b8ff') }));
  const pBody = new THREE.Group(); pumo.add(pBody);
  const body = mesh(geo(new THREE.SphereGeometry(PR, 48, 32)), purple); pBody.add(body);
  /** Point on Pumo's surface for a direction (x right, y up, z front). */
  const onBody = (x, y, z, k = 1) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(PR * k);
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
  const scarfM = std('#e3173e', 0.55);
  const scarf = mesh(geo(new THREE.TorusGeometry(0.6, 0.075, 10, 32)), scarfM); scarf.rotation.x = Math.PI / 2 + 0.12; scarf.position.y = -0.47; pBody.add(scarf);
  const knot = mesh(geo(new THREE.SphereGeometry(0.1, 12, 10)), scarfM); knot.position.set(0.28, -0.5, 0.55); pBody.add(knot);
  const hatMat = track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#fff4e0') }));
  const hat = new THREE.Group(); hat.position.y = PR * 0.78; hat.rotation.z = -0.12; pBody.add(hat);
  const hatBand = mesh(geo(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 24)), hatMat); hatBand.position.y = 0.12; hat.add(hatBand);
  const hatPuffG = geo(new THREE.SphereGeometry(0.27, 18, 14));
  [[0, 0.5, 0], [0.22, 0.42, 0.1], [-0.22, 0.42, 0.08], [0.06, 0.44, -0.22], [-0.1, 0.62, -0.05], [0.12, 0.6, 0.12]].forEach(([x, y, z]) => { const p = mesh(hatPuffG, hatMat); p.position.set(x, y, z); hat.add(p); });
  const armG = geo(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12));
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * PR * 0.9, -0.1, 0.1);
    const a = mesh(armG, purple); a.position.set(sx * 0.16, -0.12, 0); a.rotation.z = sx * 0.9; piv.add(a);
    pBody.add(piv); arms.push({ piv, sx });
  }
  pumo.scale.setScalar(PS);
  const PY = PR * PS, APPROACH_Z = 1.0;
  const pumoS = { mood: 'happy', moodT: 0, hop: 0, hopPh: 0, cheer: 0, x: 0, z: APPROACH_Z, ry: Math.PI, swing: 0, lean: 0, blink: 2 };
  /** Sets Pumo's face for a while: happy, wow, worried, sad. */
  function mood(m, secs = 2.5) { pumoS.mood = m; pumoS.moodT = secs; }
  function hop(n = 1) { pumoS.hop = Math.max(pumoS.hop, n); }
  function cheer(secs = 2) { pumoS.cheer = secs; mood('wow', secs); hop(1.5); }
  /** Player 2 is Pumi: same model, pink. */
  function pumoColor(i) { purple.color.set(i ? '#ff5fae' : '#8a4dff'); scarfM.color.set(i ? '#8a4dff' : '#e3173e'); }

  // =====================================================================================
  // Camera
  // =====================================================================================
  const cam = { view: 'title', pos: new THREE.Vector3(1, 1.2, -L + 3.4), look: new THREE.Vector3(0, 0.4, -L), dPos: new THREE.Vector3(), dLook: new THREE.Vector3(), top: 0, bot: 0, W: 1, H: 1, snap: true, side: 0 };
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
  function measureInsets() {
    const r = root.getBoundingClientRect(); cam.W = Math.max(1, r.width); cam.H = Math.max(1, r.height);
    let top = 0, bot = 0, side = 0;
    const portrait = cam.W < cam.H * 1.05;
    if (screen === 'game') { top = E.hud.getBoundingClientRect().bottom - r.top; bot = r.bottom - E.bottom.getBoundingClientRect().top; if (!portrait) bot *= 0.5; }
    else if (portrait) bot = r.bottom - $('.tpanel').getBoundingClientRect().top + 6;
    else side = -0.24; // landscape title: panel on the left, scene to the right
    if (root.classList.contains('pb-clean')) top = bot = side = 0;
    cam.top = clamp(top, 0, cam.H * 0.4); cam.bot = clamp(bot, 0, cam.H * 0.62); cam.side = side;
  }
  /** The ball the camera follows: the one furthest down the lane that is still rolling. */
  function leadBall() { let b = null; for (const c of world.balls) if (!c.gone && (!b || c.pz < b.pz)) b = c; return b; }
  function cameraUpdate(dt) {
    const asp = cam.W / cam.H, portrait = asp < 1.05, P = cam.dPos, T = cam.dLook;
    camera.fov = portrait ? 56 : 46; camera.aspect = asp;
    let k = cam.snap ? 1 : 1 - Math.exp(-tune.camera_speed * dt);
    const ax = G ? G.aimX : 0;
    if (cam.view === 'title') {
      const sw = Math.sin(time * 0.25) * 0.35;
      if (portrait) { P.set(-0.2 + sw, 1.7, -L + 6.2); T.set(0.1, 0.45, -L + 0.3); } else { P.set(-0.5 + sw, 1.45, -L + 5.6); T.set(0.1, 0.5, -L); }
    } else if (cam.view === 'aim') {
      if (portrait) { P.set(ax * 0.7 - 0.2, 2.7, 6.9); T.set(ax * 0.5 - 0.12, 0.1, -2.4); } else { P.set(ax * 0.8 + 0.3, 2.3, 5.3); T.set(ax * 0.5 + 0.05, 0, -3.4); }
    } else if (cam.view === 'roll') {
      const b = leadBall();
      if (b) {
        const z = Math.max(b.pz + (portrait ? 3.6 : 3.1), -L + (portrait ? 3.8 : 3.3));
        P.set(b.px * 0.35, portrait ? 2.5 : 1.8, z); T.set(b.px * 0.5, 0.25, Math.max(Math.min(b.pz - 3, z - 4.2), -L - 0.5));
        k = 1 - Math.exp(-7 * dt);
      }
    } else if (cam.view === 'pins') {
      if (portrait) { P.set(0, 2.6, -L + 3.8); T.set(0, 0.2, -L - 0.5); } else { P.set(0, 1.9, -L + 3.3); T.set(0, 0.35, -L - 0.4); }
    } else if (cam.view === 'pumo') {
      P.set(pumoS.x + 0.55, 0.95, pumoS.z - (portrait ? 3.1 : 2.5)); T.set(pumoS.x + 0.1, 0.55, pumoS.z);
    }
    cam.pos.lerp(P, k); cam.look.lerp(T, k); cam.snap = false;
    camera.position.copy(cam.pos); camera.lookAt(cam.look);
    if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); camera.position.x += (fx() - 0.5) * shake * 0.18; camera.position.y += (fx() - 0.5) * shake * 0.18; }
    camera.setViewOffset(cam.W, cam.H, cam.side * cam.W * 0.5, (cam.bot - cam.top) / 2, cam.W, cam.H);
    camera.updateProjectionMatrix();
    key.position.copy(cam.look).add(tmpV2.set(3, 8, 4.5)); key.target.position.copy(cam.look);
  }
  /** Screen position (px inside root) of a world point. */
  function toScreen(p) { const v = tmpV.copy(p).project(camera); return { x: (v.x + 1) / 2 * cam.W, y: (1 - v.y) / 2 * cam.H, ok: v.z < 1 }; }

  // =====================================================================================
  // Game state
  // =====================================================================================
  let G = null, paused = false, shake = 0, time = 0;
  const peq = () => G ? G.peques : SAVE.mode === 'peques';
  const diff = () => SAVE.mode === 'peques' ? 'peques' : 'normal';
  /** Runs fn after secs of game time (stops while paused; nothing in the game uses setTimeout). */
  function after(secs, fn) { G.sched.push({ t: G.clock + secs, fn }); }

  function renderTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === diff()));
    const b = SAVE.best[diff()] || 0;
    E.best.innerHTML = (b ? `\uE697 Récord ${diff() === 'peques' ? 'Peques' : 'Normal'}: <b>${b}</b>` : '¡Juega tu primera partida!') + ` · <span class="coin"></span> ${SAVE.coins}`;
    bumpers.visible = diff() === 'peques';
  }
  function resetPinV() { pinV.forEach((v, i) => { v.lift = 0; v.push = false; v.hidden = world.pins[i].out; v.k = 1; v.barZ = undefined; }); }
  function goTitle() {
    closeModal(); paused = false; G = null; show('title'); renderTitle(); E.fxl.innerHTML = ''; E.banner.classList.remove('on');
    world = makeWorld(rng); world.rack(1023); resetPinV(); syncMeshes();
    cam.view = 'title'; pumoColor(0); setScreen('PIZZA BOLOS', 'PUMO');
    pumoS.x = 0.62; pumoS.z = -L + 2.0; pumoS.swing = 0; pumoS.lean = 0; mood('happy', 99);
    dots.forEach(d => d.visible = false); bar.position.copy(BAR_PARK);
    ballMesh.forEach((m, i) => { m.visible = i === 0; }); setBallLook();
    E.meter.classList.remove('on'); E.vign.classList.remove('slow');
    measureInsets();
  }
  function setBallLook() { const s = ballSpec(SAVE.ball); ballMesh.forEach(m => { m.material = ballM[SAVE.ball]; m.scale.setScalar(s.r); }); E.ballBtn.innerHTML = ballIco(SAVE.ball) + `<small>${BALLS[SAVE.ball].name}</small>`; }

  /** Starts a game: 'solo', 'duo' (two players take turns) or 'reto' (idx into RETOS). */
  function newGame(kind, idx = 0) {
    closeModal(); paused = false; E.fxl.innerHTML = ''; E.banner.classList.remove('on');
    G = {
      kind, peques: SAVE.mode === 'peques', players: kind === 'duo' ? [{ name: 'Pumo', rolls: [] }, { name: 'Pumi', rolls: [] }] : [{ name: 'Pumo', rolls: [] }], cur: 0,
      state: 'idle', clock: 0, sched: [], aimX: 0, ts: 1, acc: 0, coins: 0, move: 0, slowT: 0, react: 0, gutter: false, firstHit: false,
      reto: kind === 'reto' ? { idx, used: 0, allowed: RETOS[idx].balls || tune.reto_balls } : null,
      pv: { angle: 0, power: 0.55, spin: 0, dirty: true }, meter: null, wind: null, sweep: null, next: null, rumble: 0, throws: 0,
    };
    world = makeWorld(rng); world.bumpers = G.peques; pvWorld = makeWorld(rng); pvWorld.bumpers = G.peques; pvWorld.rack(0);
    bumpers.visible = G.peques;
    world.rack(G.reto ? maskOf(RETOS[idx].p) : 1023); resetPinV();
    show('game'); renderScore(); E.hcoins.textContent = SAVE.coins;
    pumoS.z = APPROACH_Z; pumoS.x = -0.5; cam.snap = true;
    startTurn(true);
    measureInsets();
  }
  function tipFor() {
    if (G.meter) return 'Toca cuando la marca esté donde quieres';
    return G.throws < 2 ? '\uE648 <b>Desliza hacia arriba</b> para lanzar · arrastra a los lados para moverte' : '\uE648 Desliza hacia arriba · tuerce el dedo para la curva';
  }
  function startTurn(first) {
    G.state = 'aim'; G.meter = null; G.wind = null; G.gutter = false; G.firstHit = false; G.slowT = 0; G.ts = 1; G.pv.dirty = true; G.pv.angle = 0; G.pv.spin = 0; G.pv.power = 0.55;
    cam.view = 'aim'; pumoColor(G.cur); pumoS.swing = 0; pumoS.lean = 0; pumoS.z = APPROACH_Z;
    if (!first) G.aimX = clamp(G.aimX, -0.3, 0.3);
    setBallLook(); ballMesh.forEach((m, i) => { m.visible = i === 0; });
    E.meter.classList.remove('on'); E.vign.classList.remove('slow'); E.tip.innerHTML = tipFor(); E.bottom.classList.remove('off');
    const p = G.players[G.cur];
    if (G.reto) { E.turn.innerHTML = `<b>Reto ${G.reto.idx + 1}</b> ${RETOS[G.reto.idx].n}`; setScreen('RETO ' + (G.reto.idx + 1), '●'.repeat(G.reto.allowed - G.reto.used) + '○'.repeat(G.reto.used)); }
    else { const s = scoreGame(p.rolls, tune.frames); E.turn.innerHTML = `<b class="p${G.cur}">${p.name}</b> Turno ${s.frame + 1} de ${tune.frames}`; setScreen(`${p.name.toUpperCase()} · TURNO ${s.frame + 1}`, String(s.total)); }
    renderScore();
  }
  function renderScore() {
    if (!G) return;
    if (G.reto) {
      const r = G.reto;
      E.sb.innerHTML = `<div class="rinfo">${rackPic(world.mask())}<span>Bolas: <b class="rb">${'●'.repeat(r.allowed - r.used)}<s>${'●'.repeat(r.used)}</s></b></span><span>${'\uE68C'.repeat(SAVE.retos[r.idx] || 0)}<s>${'\uE68C'.repeat(3 - (SAVE.retos[r.idx] || 0))}</s></span></div>`;
      return;
    }
    const N = tune.frames;
    E.sb.innerHTML = G.players.map((p, pi) => {
      const s = scoreGame(p.rolls, N);
      return `<div class="srow p${pi} ${pi === G.cur ? 'on' : ''}">${G.players.length > 1 ? `<span class="pn">${p.name}</span>` : ''}${s.frames.map((f, fi) => `<div class="fr ${fi === s.frame && pi === G.cur && !s.done ? 'now' : ''} ${fi === N - 1 ? 'last' : ''}"><i>${f.marks.map(m => `<u class="${m === 'X' ? 'x' : m === '/' ? 'sp' : ''}">${m}</u>`).join('') || '&nbsp;'}</i><b>${f.cum ?? ''}</b></div>`).join('')}<span class="tot">${s.total}</span></div>`;
    }).join('');
  }

  // ---- UI helpers ----
  let bannerT = 0;
  function banner(html, cls = '', ms = 1700) {
    E.banner.innerHTML = html; E.banner.className = 'banner ' + cls; void E.banner.offsetWidth; E.banner.classList.add('on');
    if (bannerT) { clearTimeout(bannerT); timers.delete(bannerT); }
    bannerT = later(() => { E.banner.classList.remove('on'); bannerT = 0; }, ms);
  }
  function floatAt(x, y, html, cls = '') {
    const el = document.createElement('div'); el.className = 'float ' + cls; el.innerHTML = html;
    el.style.left = x + 'px'; el.style.top = y + 'px'; E.fxl.appendChild(el); later(() => el.remove(), 1400);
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
  function addCoins(n, why) {
    if (!n) return; SAVE.coins += n; if (G) G.coins += n; persist(); E.hcoins.textContent = SAVE.coins;
    floatAt(cam.W / 2, cam.H * 0.42, `+${n} <span class="coin"></span>${why ? ' ' + why : ''}`, 'gold'); sfx.coin();
  }
  function openModal(html, cls = '') { E.card.className = 'card ' + cls; E.card.innerHTML = html; E.modal.classList.add('on'); }
  function closeModal() { E.modal.classList.remove('on'); }
  const modalOn = () => E.modal.classList.contains('on');
  function pause() {
    if (!G || paused || screen !== 'game' || modalOn()) return;
    paused = true; G.move = 0; ptr = null;
    openModal(`<h2>Pausa</h2><p class="sub">${G.reto ? 'Reto ' + (G.reto.idx + 1) + ' · ' + RETOS[G.reto.idx].n : G.players.map(p => `${p.name}: ${scoreGame(p.rolls, tune.frames).total}`).join(' · ')}</p>
      <div class="col"><button class="btn go big" data-a="resume">\uE675 Seguir</button><button class="btn ghost mute" data-a="mute">${SAVE.muted ? '\uE69A' : '\uE699'}</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'pause');
  }
  function resume() { paused = false; closeModal(); last = 0; }
  function openBalls(msg = '') {
    if (G && G.state !== 'aim') return;
    if (G) { G.meter = null; E.meter.classList.remove('on'); }
    openModal(`<h2>Bolas</h2><p class="sub"><span class="coin"></span> <b>${SAVE.coins}</b> monedas${msg ? ` · <em class="warn">${msg}</em>` : ''}</p>
      <div class="blist">${Object.keys(BALLS).map(id => { const own = SAVE.balls.includes(id), price = id === 'masa' ? 0 : tune['price_' + id]; return `<button class="bitem ${SAVE.ball === id ? 'sel' : ''} ${own ? '' : 'lock'}" data-ball="${id}">${ballIco(id)}<span><b>${BALLS[id].name}</b><small>${BALLS[id].desc}</small></span><em>${own ? (SAVE.ball === id ? '\uE61D En uso' : 'Usar') : `<span class="coin"></span> ${price}`}</em></button>`; }).join('')}</div>
      <button class="btn go" data-a="closemodal">Listo</button>`, 'balls');
  }
  function pickBall(id) {
    if (!BALLS[id]) return;
    if (!SAVE.balls.includes(id)) {
      const price = tune['price_' + id];
      if (SAVE.coins < price) { sfx.no(); openBalls(`te faltan ${price - SAVE.coins}`); return; }
      SAVE.coins -= price; SAVE.balls.push(id); sfx.coin(); confetti(24); E.hcoins.textContent = SAVE.coins;
    } else sfx.click();
    SAVE.ball = id; persist(); setBallLook(); if (G) G.pv.dirty = true; openBalls(); renderTitle();
  }
  function renderRetos() {
    const done = RETOS.filter((_, i) => SAVE.retos[i]).length;
    E.rgrid.innerHTML = RETOS.map((r, i) => { const st = SAVE.retos[i] || 0, open = i <= done + 1; return `<button class="rcard ${open ? '' : 'lock'} ${st ? 'done' : ''}" data-reto="${i}" ${open ? '' : 'disabled'}><em>${i + 1}</em>${rackPic(maskOf(r.p))}<b>${open ? r.n : '\uE663'}</b><small>${'\uE68C'.repeat(st)}<s>${'\uE68C'.repeat(3 - st)}</s></small></button>`; }).join('');
  }

  // =====================================================================================
  // Throwing
  // =====================================================================================
  /** Launch options for a throw { angle (rad), power 0..1, spin -1..1 } with the current ball and mode. */
  function launchOpts(o) {
    const s = ballSpec(SAVE.ball), k = G.peques;
    return { x: G.aimX, z: 0.25, angle: clamp(o.angle, -tune.aim_max, tune.aim_max) * (k ? tune.peques_aim : 1), speed: lerp(tune.speed_min, tune.speed_max, clamp(o.power)) * s.speed, spin: clamp(o.spin, -1, 1) * (k ? tune.peques_spin : 1) * s.hook, r: s.r, mass: s.mass, split: s.split };
  }
  /** Redraws the dotted path for the throw being prepared (a ball-only run of the physics). */
  function preview() {
    const pv = G.pv; pv.dirty = false;
    const o = launchOpts(pv); o.split = false; pvWorld.balls.length = 0; pvWorld.launch(o);
    const pts = []; let n = 0; const b = pvWorld.balls[0];
    while (n++ < 700 && !b.gone && b.pz > -L + 0.2) { pvWorld.step(1 / 120); if (n % 5 === 0) pts.push([b.px, b.pz, b.gutter]); }
    const frac = G.peques ? 1 : tune.preview_normal, m = Math.floor(pts.length * frac);
    dots.forEach((d, i) => { const j = Math.floor((i + 1) * m / dots.length) - 1; if (j < 0 || j >= pts.length) { d.visible = false; return; } const p = pts[j]; d.visible = true; d.position.set(p[0], p[2] ? -0.06 : 0.008, p[1]); d.scale.setScalar(1 - i / dots.length * 0.45); });
  }
  /** Throws: Pumo winds up, then the ball is released into the physics world. */
  function throwBall(o) {
    if (!G || G.state !== 'aim') return false;
    ac(); G.state = 'windup'; G.meter = null; E.meter.classList.remove('on'); E.bottom.classList.add('off');
    G.wind = { t: 0, o: { angle: o.angle || 0, power: o.power ?? 0.6, spin: o.spin || 0 }, released: false };
    G.pv.angle = G.wind.o.angle; G.pv.power = G.wind.o.power; G.pv.spin = G.wind.o.spin; preview();
    sfx.whoosh(); G.throws++;
    return true;
  }
  const WIND = 0.62, WIND_A = 0.34;
  function holdPos(out) { return out.set(G ? G.aimX : pumoS.x + 0.5, ballSpec(SAVE.ball).r + 0.2 + Math.sin(time * 2.2) * 0.02, pumoS.z - 0.32); }
  function windupUpdate(dt) {
    const w = G.wind; w.t += dt;
    const r = ballSpec(SAVE.ball).r, m = ballMesh[0];
    if (w.t < WIND_A) { const k = ease(w.t / WIND_A); pumoS.swing = k * 1.5; pumoS.lean = -0.18 * k; m.position.set(G.aimX, lerp(r + 0.2, 0.82, k), lerp(APPROACH_Z - 0.32, APPROACH_Z + 0.5, k)); }
    else {
      const k = clamp((w.t - WIND_A) / (WIND - WIND_A)), e = k * k;
      pumoS.swing = lerp(1.5, -1.3, e); pumoS.lean = lerp(-0.18, 0.3, e); pumoS.z = lerp(APPROACH_Z, APPROACH_Z - 0.42, e);
      m.position.set(G.aimX, lerp(0.82, r, Math.sin(k * Math.PI / 2)), lerp(APPROACH_Z + 0.5, 0.25, e)); m.rotation.x -= dt * 12 * k;
    }
    if (w.t >= WIND && !w.released) {
      w.released = true;
      const o = launchOpts(w.o); if (!G.peques) o.angle += (rng() - 0.5) * 2 * tune.hand_jitter;
      G.maskBefore = world.mask(); world.launch(o); G.state = 'roll'; G.acc = 0; cam.view = 'roll';
      sfx.release(); puff(G.aimX, 0.05, 0.2, 6, 0.6); hop(0.5); dots.forEach(d => d.visible = false);
      E.tip.innerHTML = SAVE.ball === 'queso' ? '\uE648 ¡Toca para partir el queso!' : '';
      if (SAVE.ball === 'queso') E.bottom.classList.remove('off');
    }
  }
  function rollUpdate(dt) {
    // slow motion while the last pin standing wobbles
    let slow = false;
    if (world.t > 0.6 && G.firstHit && G.slowT < tune.slowmo_max) {
      let up = 0, wob = null; for (const p of world.pins) if (!p.out && !world.isDown(p)) { up++; wob = p; }
      if (up === 1 && !wob.asleep && wob.ay < 0.975 && world.balls.every(b => b.gone || b.pz < wob.pz - 0.3 || b.gutter)) slow = true;
    }
    if (slow) { if (G.slowT === 0) sfx.heart(); G.slowT += dt; if (Math.floor(G.slowT / 0.42) !== Math.floor((G.slowT - dt) / 0.42)) sfx.heart(); }
    E.vign.classList.toggle('slow', slow);
    G.ts = lerp(G.ts, slow ? tune.slowmo_scale : 1, 1 - Math.exp(-14 * dt));
    G.acc += dt * G.ts; const h = 1 / tune.physics_hz; let n = 0;
    while (G.acc >= h && n < 30 && !world.done) { world.step(h); G.acc -= h; n++; }
    if (n >= 30) G.acc = 0;
    let hits = 0;
    for (const e of world.events) {
      if (e.k === 'hit') {
        if (!G.firstHit && e.ball) { G.firstHit = true; sfx.crash(); shake = Math.max(shake, 0.6); puff(e.x, 0.25, e.z, 10, 1.2); mood('wow', 2); }
        if (hits++ < 4) sfx.pin(e.j);
        if (e.j > 1.6 && hits < 3) puff(e.x, e.y, e.z, 2, 0.6);
        if (e.ball) shake = Math.max(shake, Math.min(0.7, e.j * 0.07));
      } else if (e.k === 'gutter') { if (!G.firstHit) { G.gutter = true; mood('worried', 2.5); } sfx.gutter(); }
      else if (e.k === 'bumper') { sfx.bumper(); puff(e.x, 0.12, e.z, 3, 0.5); }
      else if (e.k === 'split') { sfx.split(); puff(e.x, e.y, e.z, 8, 1); E.tip.innerHTML = ''; }
    }
    world.events.length = 0;
    const b = leadBall();
    if (b && !b.gutter) { G.rumble -= dt; if (G.rumble <= 0) { G.rumble = 0.11; sfx.rumble(clamp(Math.hypot(b.vx, b.vz) / 10)); } }
    if (G.firstHit && cam.view === 'roll' && world.balls.every(c => c.gone)) cam.view = 'pins';
    if (world.done) resolve();
  }
  /** The throw is over: count, score, celebrate, then sweep. */
  function resolve() {
    const res = world.settle(), n = res.downed.length; world.events.length = 0;
    G.state = 'result'; G.ts = 1; E.vign.classList.remove('slow'); E.bottom.classList.add('off');
    ballMesh.forEach(m => m.visible = false);
    if (cam.view === 'roll') cam.view = 'pins';
    let strike = false, spare = false, delay = 0.65;
    const next = { fresh: true, over: false, cur: G.cur, win: false, stars: 0 };
    if (G.reto) {
      const r = G.reto; r.used++;
      if (res.mask === 0) { next.over = true; next.win = true; next.stars = clamp(3 - (r.used - 1) - (tune.reto_balls - Math.max(r.allowed, 1)) * 0, 1, 3); if (r.allowed === 1) next.stars = 3; strike = r.used === 1; spare = !strike; }
      else if (r.used >= r.allowed) next.over = true;
      next.fresh = false;
      if (strike || spare) banner(strike ? '¡A la primera!' : '¡Reto superado!', 'big'); else banner(n ? `${n} ${n === 1 ? 'bolo' : 'bolos'}` : (G.gutter ? '¡Canaleta!' : '¡Ninguno!'), n ? '' : 'sad');
    } else {
      const p = G.players[G.cur], pre = scoreGame(p.rolls, tune.frames);
      p.rolls.push(n);
      const s = scoreGame(p.rolls, tune.frames);
      strike = pre.fresh && n === 10; spare = !pre.fresh && res.mask === 0;
      if (strike) { banner('¡PLENO!', 'big strike', 2000); SAVE.strikes++; }
      else if (spare) banner('¡SEMIPLENO!', 'big');
      else banner(n ? `${n} ${n === 1 ? 'bolo' : 'bolos'}` : (G.gutter ? '¡Canaleta!' : '¡Ninguno!'), n ? '' : 'sad');
      next.fresh = s.fresh;
      if (G.players.length > 1) {
        if (s.done || s.frame !== pre.frame) { const o = 1 - G.cur, os = scoreGame(G.players[o].rolls, tune.frames); if (!os.done) next.cur = o; else if (s.done) next.over = true; }
      } else if (s.done) next.over = true;
      if (strike) addCoins(tune.coins_strike, ''); else if (spare) addCoins(tune.coins_spare, '');
      setScreen(strike ? '¡PLENO!' : spare ? '¡SEMIPLENO!' : `${p.name.toUpperCase()} · ${n} ${n === 1 ? 'BOLO' : 'BOLOS'}`, String(s.total), strike ? '#ff5a7a' : '#ffcf2e');
    }
    if (strike) { sfx.strike(); confetti(90); cheer(2.3); G.react = 2.1; cam.view = 'pumo'; cam.snap = true; delay = 0.4; }
    else if (spare) { sfx.spare(); confetti(45); cheer(1.8); G.react = 1.7; cam.view = 'pumo'; cam.snap = true; delay = 0.4; }
    else if (n === 0) { sfx.meh(); mood('sad', 2.5); }
    else { if (n >= 7) { hop(1); mood('wow', 1.5); } }
    G.next = next; renderScore(); persist();
    after(delay, startSweep);
  }
  const SWEEP = 1.55, BAR_Z0 = -L + 1.2;
  function startSweep() { G.state = 'sweep'; G.sweep = { t: 0, racked: false }; sfx.sweep(); pinV.forEach((v, i) => { const b = world.pins[i]; v.push = !v.hidden && (b.out || G.next.fresh || G.next.over); }); }
  function sweepUpdate(dt) {
    const s = G.sweep; s.t += dt; const t = s.t, keep = !(G.next.fresh || G.next.over);
    const down = clamp(t / 0.3), back = clamp((t - 0.95) / 0.3);
    const barZ = lerp(BAR_Z0, PIT_Z - 0.35, ease(clamp((t - 0.3) / 0.6)));
    if (back > 0) bar.position.set(0, lerp(0.1, BAR_PARK.y, ease(back)), lerp(PIT_Z - 0.35, BAR_PARK.z, ease(back)));
    else bar.position.set(0, lerp(BAR_PARK.y, 0.1, ease(down)), down < 1 ? lerp(BAR_PARK.z, BAR_Z0, ease(down)) : barZ);
    pinV.forEach((v, i) => {
      if (v.hidden) return;
      if (v.push) { v.barZ = barZ; if (barZ < PIT_Z + 0.25 && t > 0.3) v.hidden = true; if (world.pins[i].pz > BAR_Z0) { v.k = Math.max(0, 1 - t / 0.5); if (v.k <= 0) v.hidden = true; } }
      else v.lift = 0.8 * (ease(clamp(t / 0.28)) - ease(clamp((t - 1.15) / 0.35)));
    });
    if (!keep && !G.next.over && t > 1.0 && !s.racked) { s.racked = true; world.rack(1023); resetPinV(); pinV.forEach(v => v.lift = 0.8); }
    if (s.racked) { const k = 0.8 * (1 - ease(clamp((t - 1.05) / 0.45))); pinV.forEach(v => v.lift = k); if (t > 1.45 && !s.thud) { s.thud = true; sfx.thud(); } }
    if (t >= SWEEP && G.react <= 0) { bar.position.copy(BAR_PARK); pinV.forEach(v => { v.lift = 0; v.push = false; }); proceed(); }
  }
  function proceed() {
    const nx = G.next; G.sweep = null;
    if (nx.over) return G.reto ? retoOver(nx) : gameOver();
    if (nx.cur !== G.cur) { G.cur = nx.cur; banner(`Turno de ${G.players[G.cur].name}`, 'turn', 1400); G.aimX = 0; }
    startTurn(false);
  }
  function gameOver() {
    G.state = 'over'; cam.view = 'pumo'; cam.snap = true;
    const tot = G.players.map(p => scoreGame(p.rolls, tune.frames).total), d = G.peques ? 'peques' : 'normal';
    const bestBefore = SAVE.best[d] || 0, top = Math.max(...tot), rec = top > bestBefore;
    submitScore(tot[0]);
    if (rec) SAVE.best[d] = top;
    const bonus = Math.floor(top / tune.coins_game_div); SAVE.coins += bonus; G.coins += bonus; persist(); E.hcoins.textContent = SAVE.coins;
    cheer(3); confetti(rec ? 110 : 50); sfx.win();
    let head;
    if (G.players.length > 1) { const w = tot[0] === tot[1] ? -1 : tot[0] > tot[1] ? 0 : 1; pumoColor(w < 0 ? 0 : w); head = `<h2>${w < 0 ? '¡Empate!' : `¡Gana ${G.players[w].name}!`}</h2><p class="duo"><span class="p0">Pumo <b>${tot[0]}</b></span><span class="p1">Pumi <b>${tot[1]}</b></span></p>`; }
    else head = `<h2>¡Partida terminada!</h2><p class="score"><b>${tot[0]}</b> puntos</p>`;
    openModal(`${head}<p class="sub">${rec ? '\uE697 ¡Nuevo récord!' : `\uE697 Récord: ${SAVE.best[d]}`} · +${G.coins} <span class="coin"></span></p>
      <div class="col"><button class="btn go big" data-a="again">\uE678 Otra vez</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'over');
  }
  function retoOver(nx) {
    G.state = 'over'; const r = G.reto, i = r.idx;
    if (nx.win) {
      const old = SAVE.retos[i] || 0; if (nx.stars > old) { SAVE.retos[i] = nx.stars; const c = (nx.stars - old) * tune.coins_reto_star; SAVE.coins += c; G.coins += c; }
      persist(); E.hcoins.textContent = SAVE.coins; cam.view = 'pumo'; cam.snap = true; cheer(3); sfx.win(); for (let k = 0; k < nx.stars; k++) after(0.2 + k * 0.25, () => sfx.star(k));
      openModal(`<h2>¡Reto superado!</h2><p class="stars">${'\uE68C'.repeat(nx.stars)}<s>${'\uE68C'.repeat(3 - nx.stars)}</s></p><p class="sub">${RETOS[i].n}${G.coins ? ` · +${G.coins} <span class="coin"></span>` : ''}</p>
        <div class="col">${i + 1 < RETOS.length ? '<button class="btn go big" data-a="nextreto">Siguiente reto \uE675</button>' : ''}<button class="btn ghost" data-a="again">\uE678 Repetir</button><button class="btn ghost" data-a="retos">Retos</button></div>`, 'over');
    } else {
      mood('sad', 3); sfx.meh();
      openModal(`<h2>¡Casi!</h2><p class="sub">Quedaron bolos en pie. ¡Prueba otra vez!</p>${rackPic(world.mask())}
        <div class="col"><button class="btn go big" data-a="again">\uE678 Otra vez</button><button class="btn ghost" data-a="retos">Retos</button><button class="btn ghost" data-a="menu">Menú</button></div>`, 'over');
    }
  }

  // ---- Meter (three taps: dirección, fuerza, efecto) ----
  const METER = [['Dirección', 'aim'], ['Fuerza', 'power'], ['Efecto', 'spin']];
  function meterTap() {
    if (!G || G.state !== 'aim' || modalOn()) return;
    ac();
    if (!G.meter) { G.meter = { stage: 0, t: 0.5, v: 0 }; E.meter.classList.add('on'); E.tip.innerHTML = tipFor(); sfx.click(); return; }
    const m = G.meter; sfx.lock();
    if (m.stage === 0) G.pv.angle = m.v * tune.aim_max * 0.75; else if (m.stage === 1) G.pv.power = (m.v + 1) / 2; else G.pv.spin = m.v;
    m.stage++; m.t = m.stage === 1 ? 0 : 0.5;
    if (m.stage >= (G.peques ? 2 : 3)) throwBall(G.pv);
  }
  function meterUpdate(dt) {
    const m = G.meter; m.t += dt * (G.peques ? tune.peques_meter_speed : tune.meter_speed);
    const ph = m.t % 2, v01 = ph < 1 ? ph : 2 - ph; m.v = v01 * 2 - 1;
    E.mlabel.textContent = METER[m.stage][0]; E.meter.dataset.k = METER[m.stage][1]; E.mmark.style.left = v01 * 100 + '%';
    if (m.stage === 0) { G.pv.angle = m.v * tune.aim_max * 0.75; G.pv.dirty = true; } else if (m.stage === 2) { G.pv.spin = m.v; G.pv.dirty = true; } else { G.pv.power = v01; G.pv.dirty = true; }
  }
  function aimUpdate(dt) {
    if (G.move) { G.aimX = clamp(G.aimX + G.move * tune.move_speed * dt, -HALF + 0.18, HALF - 0.18); G.pv.dirty = true; }
    if (G.meter) meterUpdate(dt);
    if (G.pv.dirty) preview();
    holdPos(ballMesh[0].position); ballMesh[0].visible = true;
  }

  /** Puts the meshes where the physics (and the pinsetter) say. */
  function syncMeshes() {
    world.pins.forEach((b, i) => {
      const m = pinMesh[i], v = pinV[i];
      if (v.hidden) { m.visible = false; return; }
      m.visible = true;
      m.position.set(b.px - b.ax * COM, b.py - b.ay * COM + v.lift, b.pz - b.az * COM); m.quaternion.set(b.qx, b.qy, b.qz, b.qw); m.scale.setScalar(v.k);
      if (v.push && v.barZ !== undefined && m.position.z > v.barZ - 0.1) { m.position.z = v.barZ - 0.1; if (!b.out) m.rotateX(-1.2); }
    });
    if (G && (G.state === 'roll' || G.state === 'result')) world.balls.forEach((b, i) => { const m = ballMesh[i]; if (!m) return; m.visible = !b.gone; m.position.set(b.px, b.py, b.pz); m.quaternion.set(b.qx, b.qy, b.qz, b.qw); m.scale.setScalar(b.r); });
  }

  function gameUpdate(dt) {
    G.clock += dt; G.react = Math.max(0, G.react - dt);
    for (let i = G.sched.length - 1; i >= 0; i--) if (G.sched[i].t <= G.clock) { const f = G.sched[i].fn; G.sched.splice(i, 1); f(); if (!G) return; }
    if (G.state === 'aim') aimUpdate(dt);
    else if (G.state === 'windup') windupUpdate(dt);
    else if (G.state === 'roll') rollUpdate(dt);
    else if (G.state === 'sweep') { sweepUpdate(dt); if (!G) return; if (cam.view === 'pumo' && G.react <= 0 && G.state === 'sweep') cam.view = 'pins'; }
    syncMeshes();
  }

  // =====================================================================================
  // Pumo animation
  // =====================================================================================
  const lookW = new THREE.Vector3();
  function pumoUpdate(dt) {
    const s = pumoS, st = G ? G.state : 'title';
    if (G && (st === 'aim' || st === 'windup')) { const tx = G.aimX - 0.6; if (Math.abs(tx - s.x) > 0.04 && st === 'aim') s.hop = Math.max(s.hop, 0.25); s.x = lerp(s.x, tx, 1 - Math.exp(-12 * dt)); }
    s.moodT -= dt; if (s.moodT <= 0 && s.mood !== 'happy') s.mood = 'happy';
    s.cheer = Math.max(0, s.cheer - dt);
    let y = PY + Math.sin(time * 2.2) * 0.015;
    if (s.hop > 0) { s.hopPh += dt * 9; y += Math.abs(Math.sin(s.hopPh)) * 0.26; s.hop -= dt * 1.6; if (s.hop <= 0) s.hopPh = 0; }
    pumo.position.set(s.x, y, s.z);
    const sq = 1 + Math.sin(time * 2.2 + 1) * 0.025 + (s.hop > 0 ? Math.cos(s.hopPh * 2) * 0.05 : 0);
    pBody.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    // facing: the pins while playing (a little towards the ball), the camera on the title and when celebrating
    let ry;
    if (!G || cam.view === 'pumo' || st === 'over') ry = Math.atan2(camera.position.x - s.x, camera.position.z - s.z);
    else if (st === 'aim') ry = Math.PI - 0.5 + Math.sin(time * 0.9) * 0.08; else ry = Math.PI - 0.12;
    let d = ry - s.ry; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    s.ry += d * (1 - Math.exp(-(cam.view === 'pumo' ? 30 : 6) * dt)); pumo.rotation.y = s.ry;
    pBody.rotation.x = lerp(pBody.rotation.x, s.lean, 1 - Math.exp(-14 * dt));
    if (G && st === 'roll') { const b = leadBall(); if (b) lookW.set(b.px, b.py, b.pz); else lookW.set(0, 0.3, -L); } else if (G && st === 'aim') lookW.set(G.aimX, 0.2, -L); else lookW.copy(camera.position);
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
    const kA = 1 - Math.exp(-12 * dt);
    for (const a of arms) {
      let rz, rx = 0;
      const throwing = a.sx < 0; // his left arm is on the ball's side while he faces the pins
      if (s.cheer > 0) rz = a.sx * (2.3 + Math.sin(time * 12 + a.sx) * 0.35);
      else if (!G) rz = a.sx > 0 ? 1.55 + Math.sin(time * 5) * 0.35 : 0.3 + Math.sin(time * 2) * 0.06;
      else if (throwing && (st === 'aim' || st === 'windup' || (st === 'roll' && world.t < 0.5))) { rz = a.sx * 0.15; rx = st === 'aim' ? -0.5 : s.swing; }
      else if (m === 'worried' || m === 'sad') rz = -a.sx * 0.5;
      else if (st === 'roll') rz = a.sx * (0.9 + Math.sin(time * 9 + a.sx) * 0.25);
      else rz = a.sx * (-0.35 + Math.sin(time * 2 + a.sx) * 0.08);
      a.piv.rotation.z = lerp(a.piv.rotation.z, rz, kA); a.piv.rotation.x = lerp(a.piv.rotation.x, rx, 1 - Math.exp(-22 * dt));
    }
    if (!G) { ballMesh[0].visible = true; ballMesh[0].position.set(s.x - 0.55, ballSpec(SAVE.ball).r, s.z + 0.3); }
  }

  // =====================================================================================
  // Input
  // =====================================================================================
  let ptr = null;
  on(canvas, 'pointerdown', e => {
    if (!G || paused || modalOn() || screen !== 'game') return;
    ac();
    if (G.state === 'roll') { if (world.split()) e.preventDefault(); return; }
    if (G.state !== 'aim') return;
    if (G.meter) { meterTap(); return; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
    const a = toScreen(tmpV2.set(0, 0, 0.5)).x, b = toScreen(tmpV2.set(1, 0, 0.5)).x;
    ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, ax0: G.aimX, mode: null, pts: [{ x: e.clientX, y: e.clientY, t: performance.now() }], upx: Math.max(40, Math.abs(b - a)) };
  });
  /** Turns a swipe (list of {x,y,t}) into { angle, power, spin }, or null when it was not a throw. */
  function readSwipe(pts) {
    const a = pts[0], z = pts[pts.length - 1], dx = z.x - a.x, dy = a.y - z.y;
    if (dy < tune.swipe_min_px) return null;
    let i = pts.length - 1; while (i > 0 && z.t - pts[i - 1].t < 130) i--;
    const f = pts[Math.max(0, i - (i === pts.length - 1 ? 1 : 0))], dtm = Math.max(16, z.t - f.t);
    const v = Math.hypot(z.x - f.x, z.y - f.y) / dtm * 1000 / Math.max(320, cam.H);
    const mid = pts[Math.floor(pts.length / 2)];
    const d1 = Math.atan2(mid.x - a.x, Math.max(1, a.y - mid.y)), d2 = Math.atan2(z.x - mid.x, Math.max(1, mid.y - z.y));
    let bend = pts.length >= 5 ? d2 - d1 : 0; if (Math.abs(bend) < 0.07) bend = 0; else bend -= Math.sign(bend) * 0.07;
    return { angle: (bend ? d1 : Math.atan2(dx, dy)) * tune.swipe_aim, power: clamp((v - tune.swipe_lo) / (tune.swipe_hi - tune.swipe_lo)), spin: clamp(bend * tune.swipe_curve, -1, 1) };
  }
  on(canvas, 'pointermove', e => {
    if (!ptr || e.pointerId !== ptr.id || !G || G.state !== 'aim') return;
    const dx = e.clientX - ptr.x0, dy = e.clientY - ptr.y0;
    ptr.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (ptr.pts.length > 60) ptr.pts.splice(1, 1);
    if (!ptr.mode) { if (dy < -14 && -dy > Math.abs(dx) * 0.8) ptr.mode = 'swipe'; else if (Math.abs(dx) > 10) ptr.mode = 'move'; }
    if (ptr.mode === 'move') { G.aimX = clamp(ptr.ax0 + dx / ptr.upx, -HALF + 0.18, HALF - 0.18); G.pv.dirty = true; if (dy < -50 && -dy > Math.abs(dx)) { ptr.mode = 'swipe'; ptr.pts = [ptr.pts[ptr.pts.length - 1]]; } }
    else if (ptr.mode === 'swipe') { const s = readSwipe(ptr.pts); if (s) { G.pv.angle = s.angle; G.pv.spin = s.spin; G.pv.dirty = true; } }
  });
  function endPtr(e, cancel) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = ptr; ptr = null;
    if (cancel || !G || G.state !== 'aim') return;
    p.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (p.mode === 'swipe') { const s = readSwipe(p.pts); if (s) throwBall(s); else { G.pv.angle = 0; G.pv.spin = 0; G.pv.dirty = true; } }
  }
  on(canvas, 'pointerup', e => endPtr(e, false));
  on(canvas, 'pointercancel', e => endPtr(e, true));

  /** Every button: data-a actions, data-nav, modes, balls, retos. */
  function act(k) {
    ac();
    if (k === 'mute') { setMuted(!SAVE.muted); sfx.click(); const b = E.card.querySelector('.mute'); if (b) b.textContent = SAVE.muted ? '\uE69A' : '\uE699'; return; }
    if (k === 'solo' || k === 'duo') { sfx.click(); newGame(k); }
    else if (k === 'retos') { sfx.click(); closeModal(); G = null; paused = false; goTitle(); renderRetos(); show('retos'); }
    else if (k === 'help') { sfx.click(); show('help'); }
    else if (k === 'home' || k === 'menu') { sfx.click(); goTitle(); }
    else if (k === 'balls') { sfx.click(); openBalls(); }
    else if (k === 'closemodal') { sfx.click(); closeModal(); last = 0; }
    else if (k === 'pause') { sfx.click(); pause(); }
    else if (k === 'resume') { sfx.click(); resume(); }
    else if (k === 'again') { sfx.click(); if (G) newGame(G.kind, G.reto ? G.reto.idx : 0); }
    else if (k === 'nextreto') { sfx.click(); if (G && G.reto) newGame('reto', Math.min(RETOS.length - 1, G.reto.idx + 1)); }
    else if (k === 'meter') meterTap();
  }
  on(root, 'click', e => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.dataset.nav) { sfx.click(); persist(); nav.go(t.dataset.nav); return; }
    if (t.dataset.mode) { ac(); sfx.click(); SAVE.mode = t.dataset.mode; persist(); renderTitle(); return; }
    if (t.dataset.ball) { ac(); pickBall(t.dataset.ball); return; }
    if (t.dataset.reto) { ac(); sfx.click(); newGame('reto', +t.dataset.reto); return; }
    const a = t.dataset.a; if (a && a !== 'left' && a !== 'right') act(a);
  });
  on(root, 'pointerdown', e => { const t = e.target.closest('[data-a="left"],[data-a="right"]'); if (t && G && G.state === 'aim') { ac(); G.move = t.dataset.a === 'left' ? -1 : 1; } });
  const stopMove = () => { if (G) G.move = 0; };
  on(window, 'pointerup', stopMove); on(window, 'pointercancel', stopMove); on(window, 'blur', stopMove);
  on(window, 'keydown', e => {
    if (e.repeat && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'p') { if (paused) act('resume'); else if (modalOn() && G && G.state !== 'over') closeModal(); else if (screen === 'game') pause(); else if (screen !== 'title') goTitle(); return; }
    if (k === 'm') return act('mute');
    if (screen !== 'game' || !G || paused || modalOn()) { if ((k === 'enter' || k === ' ') && screen === 'title' && !modalOn() && document.activeElement === document.body) { e.preventDefault(); act('solo'); } return; }
    if (k === 'arrowleft' || k === 'a') { G.move = -1; e.preventDefault(); }
    else if (k === 'arrowright' || k === 'd') { G.move = 1; e.preventDefault(); }
    else if (k === ' ' || k === 'enter') { e.preventDefault(); if (G.state === 'roll') world.split(); else meterTap(); }
    else if (k === 'b') openBalls();
  });
  on(window, 'keyup', e => { const k = e.key.toLowerCase(); if (G && ['arrowleft', 'arrowright', 'a', 'd'].includes(k)) G.move = 0; });

  // =====================================================================================
  // Loop, resize, visibility
  // =====================================================================================
  let raf = 0, last = 0, frame = 0;
  /** One frame of everything except drawing. dt in seconds. */
  function tick(dt) {
    time += dt; frame++;
    if (frame % 20 === 1) measureInsets();
    if (G && !paused && !modalOn() && screen === 'game') gameUpdate(dt);
    pumoUpdate(dt); puffsUpdate(dt); cameraUpdate(dt);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    tick(dt);
    renderer.render(scene, camera);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  const ro = new ResizeObserver(() => {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setSize(r.width, r.height, false); measureInsets(); cam.snap = cam.snap || frame < 2;
  });
  ro.observe(root);
  const noPause = !!params.get('debug') && !!params.get('nopause'); // test pages only: screenshots of a background tab
  on(document, 'visibilitychange', () => { if (document.hidden) { persist(); if (!noPause) pause(); stop(); } else start(); });

  if (params.get('debug')) {
    window.__pb = {
      get G() { return G; }, get world() { return world; }, cam, camera, canvas, scene, renderer, CONFIG, act, scoreGame, testScoring, RETOS, pumoS,
      get save() { return SAVE; },
      /** Headless throw: { x, angle, power, spin, ball, mask, bumpers } -> { down, mask, t, hung, gutter }. */
      sim(o = {}) { const s = ballSpec(o.ball || 'masa'); return simulate(rng, { x: o.x || 0, z: 0.25, angle: o.angle || 0, speed: o.speed ?? lerp(tune.speed_min, tune.speed_max, o.power ?? 0.6) * s.speed, spin: (o.spin || 0) * s.hook, r: s.r, mass: s.mass, split: s.split, mask: o.mask, bumpers: o.bumpers }); },
      /** Advances the game n frames of dt without requestAnimationFrame, then draws once. */
      step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) tick(dt); renderer.render(scene, camera); return this.state(); },
      /** Throws in the running game: { x, angle, power, spin }. */
      throw(o = {}) { if (!G) return false; if (o.x !== undefined) G.aimX = o.x; return throwBall(o); },
      /** Throws and steps until the next turn (or the end). */
      play(o = {}, max = 2400) { if (!this.throw(o)) return { error: 'not aiming', ...this.state() }; let n = 0; do { tick(1 / 60); n++; } while (G && (G.state !== 'aim' && G.state !== 'over') && n < max); renderer.render(scene, camera); return { frames: n, hung: n >= max, ...this.state() }; },
      state() { return { screen, paused, modal: modalOn(), state: G && G.state, kind: G && G.kind, cur: G && G.cur, rolls: G && G.players.map(p => p.rolls.slice()), totals: G && G.players.map(p => scoreGame(p.rolls, tune.frames).total), mask: world.mask(), aimX: G && G.aimX, coins: SAVE.coins, ball: SAVE.ball, view: cam.view, reto: G && G.reto }; },
      grant(n) { SAVE.coins += n; persist(); renderTitle(); return SAVE.coins; },
      readSwipe, toScreen,
      shot(q = 0.9) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
      hideUI(h) { root.classList.toggle('pb-clean', !!h); measureInsets(); },
    };
  }

  setMuted(SAVE.muted);
  goTitle(); cam.snap = true;
  { const r = root.getBoundingClientRect(); renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false); measureInsets(); }
  start();
  if (params.get('scene') === 'game') newGame('solo');

  return () => {
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    embImg.onload = null;
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__pb) delete window.__pb;
    G = null; ptr = null;
    root.innerHTML = '';
  };
}
