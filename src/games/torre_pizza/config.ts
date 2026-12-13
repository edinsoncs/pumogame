// Torre de Pizza tuning. Every value is { value, min, max, step }; the engine reads
// CONFIG.x.value live through tune.x, so nothing here is copied into the game at load time.
export const CONFIG: Record<string, any> = {
  seed: 12, // piece order, swing side and wind gusts come from rng() seeded with this (or ?seed= in the address)
  volume: { value: 0.55, min: 0, max: 1, step: 0.05 },

  // ---- Crane ----
  rope_length: { value: 3.0, min: 2, max: 6, step: 0.1 },            // pendulum length (m)
  clearance: { value: 1.5, min: 0.8, max: 4, step: 0.1 },            // lowest point of the swing above the tower top
  swing_amp: { value: 1.75, min: 0.5, max: 2.6, step: 0.05 },        // how far to each side the piece swings (m)
  swing_period: { value: 2.3, min: 0.8, max: 5, step: 0.1 },         // seconds for one full swing at the start
  swing_period_min: { value: 1.25, min: 0.6, max: 4, step: 0.05 },   // fastest swing, reached after swing_ramp pieces
  swing_ramp: { value: 36, min: 5, max: 200, step: 1 },
  peques_period_mult: { value: 1.35, min: 1, max: 3, step: 0.05 },   // Peques: slower swing
  peques_amp_mult: { value: 0.8, min: 0.4, max: 1, step: 0.05 },
  drop_inherit: { value: 0, min: 0, max: 1, step: 0.05 },            // fraction of the swing speed a dropped piece keeps
  reel_time: { value: 0.4, min: 0.1, max: 1.5, step: 0.05 },         // seconds until the next piece hangs ready

  // ---- Drop ----
  gravity: { value: 26, min: 6, max: 60, step: 1 },
  perfect_window: { value: 0.09, min: 0.01, max: 0.4, step: 0.01 },  // centre error (m) that still counts as perfect
  peques_perfect_window: { value: 0.17, min: 0.02, max: 0.5, step: 0.01 },
  peques_magnet: { value: 0.4, min: 0, max: 0.9, step: 0.05 },       // Peques: fraction of the error removed on landing
  peques_width: { value: 1.25, min: 1, max: 1.8, step: 0.05 },       // Peques: pieces are this much wider
  edge_forgive: { value: 0.04, min: 0, max: 0.3, step: 0.01 },       // a centre this far past the edge still stays on
  perfect_straighten: { value: 0.1, min: 0, max: 0.6, step: 0.02 }, // each perfect pulls every piece this fraction towards the centre (× combo, max 3)
  rescue_straighten: { value: 0.8, min: 0.3, max: 1, step: 0.05 },   // a salvavidas pulls the tower this fraction towards the centre
  peques_lives: { value: 3, min: 0, max: 5, step: 1 },
  normal_lives: { value: 0, min: 0, max: 5, step: 1 },

  // ---- Tower sway (top displacement in m, a damped spring) ----
  plate_radius: { value: 1.7, min: 0.6, max: 2.4, step: 0.05 },
  lean_freq: { value: 0.95, min: 0.2, max: 3, step: 0.05 },          // Hz for a short tower; taller towers sway slower
  lean_damping: { value: 0.13, min: 0.02, max: 1, step: 0.01 },      // damping ratio
  lean_gain: { value: 0.3, min: 0, max: 2, step: 0.05 },             // static lean per metre of centre-of-mass offset
  impact_gain: { value: 3.2, min: 0, max: 12, step: 0.1 },           // sway kick from an off-centre landing
  lean_topple: { value: 1.5, min: 0, max: 4, step: 0.1 },            // how strongly the sway moves the centre of mass in the topple test
  topple_time: { value: 0.1, min: 0, max: 1, step: 0.01 },           // seconds the centre of mass must stay past the edge
  warn_margin: { value: 0.14, min: 0, max: 0.5, step: 0.01 },        // support margin (m) under which the tower creaks

  // ---- Wind (Normal only) ----
  wind_from: { value: 12, min: 0, max: 100, step: 1 },               // Infinito: first gust after this many pieces
  wind_push: { value: 0.3, min: 0, max: 1.5, step: 0.05 },           // top displacement (m) in a full gust on a 10 m tower
  wind_swing: { value: 0.3, min: 0, max: 1.5, step: 0.05 },          // how far a full gust pushes the hanging piece (m)
  wind_gap: { value: 5, min: 1, max: 30, step: 0.5 },                // calm seconds between gusts (plus up to the same again)
  wind_len: { value: 3, min: 0.5, max: 10, step: 0.5 },

  // ---- Collapse (free rigid bodies) ----
  bounce: { value: 0.18, min: 0, max: 0.8, step: 0.02 },
  friction: { value: 0.55, min: 0, max: 1.5, step: 0.05 },
  topple_spin: { value: 0.9, min: 0.1, max: 4, step: 0.1 },          // starting angular speed of a falling chunk (rad/s)
  slowmo: { value: 0.28, min: 0.05, max: 1, step: 0.01 },            // time scale during the collapse
  slowmo_time: { value: 1.3, min: 0, max: 4, step: 0.1 },            // real seconds of slow motion
  over_delay: { value: 2.6, min: 0.5, max: 6, step: 0.1 },           // real seconds from the fall to the result card

  // ---- Look ----
  camera_speed: { value: 2.4, min: 0.5, max: 8, step: 0.1 },
  shake: { value: 1, min: 0, max: 3, step: 0.1 },
};

/**
 * The pieces. wb/wt: half width of the base and of the flat top (m) at Normal size; h: height; m: mass;
 * col: collision shape used once a piece is falling (box half sizes or cylinder radius).
 */
export const PIECES: Record<string, any> = {
  pizza: { name: 'Pizza', wb: 1.15, wt: 1.15, h: 0.28, m: 3, col: { t: 'cyl', r: 1.15 } },
  caja: { name: 'Caja', wb: 1.0, wt: 1.0, h: 0.32, m: 2.2, col: { t: 'box', hx: 1.0, hz: 1.0 } },
  queso: { name: 'Queso', wb: 0.75, wt: 0.75, h: 0.55, m: 2.6, col: { t: 'box', hx: 0.75, hz: 0.55 } },
  pepperoni: { name: 'Pepperoni', wb: 0.8, wt: 0.8, h: 0.3, m: 1.6, col: { t: 'cyl', r: 0.8 } },
  pina: { name: 'Piña', wb: 0.85, wt: 0.85, h: 0.32, m: 1.5, col: { t: 'cyl', r: 0.85 } },
  bacon: { name: 'Bacon', wb: 1.1, wt: 1.1, h: 0.18, m: 1.0, col: { t: 'box', hx: 1.1, hz: 0.38 } },
  champinon: { name: 'Champiñón', wb: 0.36, wt: 0.72, h: 0.8, m: 1.4, col: { t: 'cyl', r: 0.6 } },
  pimiento: { name: 'Pimiento', wb: 0.4, wt: 0.4, h: 1.0, m: 1.5, col: { t: 'box', hx: 0.4, hz: 0.4 } },
  tomate: { name: 'Tomate', wb: 0.36, wt: 0.36, h: 0.8, m: 1.7, col: { t: 'cyl', r: 0.5 } },
  aceituna: { name: 'Aceituna', wb: 0.42, wt: 0.42, h: 0.5, m: 0.8, col: { t: 'cyl', r: 0.42 } },
};

/** Infinito: which pieces can come once `from` pieces are stacked (w = weight; easy: also in Peques). */
export const TIERS = [
  { from: 0, pool: { pizza: 3, caja: 3, queso: 2 } },
  { from: 3, pool: { pizza: 2, caja: 2, queso: 3, pepperoni: 3, pina: 2 } },
  { from: 9, pool: { pizza: 2, caja: 1, queso: 3, pepperoni: 3, pina: 3, bacon: 2, champinon: 2 } },
  { from: 16, pool: { pizza: 2, queso: 2, pepperoni: 3, pina: 2, bacon: 2, champinon: 3, pimiento: 2, aceituna: 1 } },
  { from: 26, pool: { pizza: 1, queso: 2, pepperoni: 2, pina: 2, bacon: 1, champinon: 3, pimiento: 3, tomate: 2, aceituna: 2 } },
];
/** Pieces Peques never gets in Infinito. */
export const PEQUES_SKIP = ['tomate', 'aceituna', 'pimiento'];

/**
 * 20 Retos. goal: tower height in m; pool: piece ids (drawn with the seeded rng);
 * speed: swing speed ×; wind: 0..1 gust strength (Normal only); plate: plate radius ×.
 */
export const RETOS = [
  { name: 'Primeros pisos', goal: 2.5, pool: ['pizza', 'caja'], speed: 0.8 },
  { name: 'Pepperoni', goal: 3, pool: ['pepperoni', 'pizza'], speed: 0.9 },
  { name: 'Bloques de queso', goal: 4, pool: ['queso'] },
  { name: 'Anillos de piña', goal: 4, pool: ['pina', 'pepperoni'] },
  { name: 'Tiras de bacon', goal: 3.5, pool: ['bacon', 'queso'] },
  { name: 'Champiñones', goal: 5, pool: ['champinon', 'pizza'] },
  { name: 'Viento suave', goal: 5, pool: ['pizza', 'pepperoni', 'queso'], wind: 0.5 },
  { name: 'Tomates redondos', goal: 4.5, pool: ['tomate', 'caja'] },
  { name: '¡Rápido, rápido!', goal: 5, pool: ['pepperoni', 'pina', 'queso'], speed: 1.5 },
  { name: 'Aceitunas', goal: 4, pool: ['aceituna', 'pepperoni'] },
  { name: 'Pimientos altos', goal: 8, pool: ['pimiento', 'queso'] },
  { name: 'Plato pequeño', goal: 6, pool: ['pepperoni', 'pina', 'queso'], plate: 0.45 },
  { name: 'Bosque de champiñones', goal: 6.4, pool: ['champinon'] },
  { name: 'Vendaval', goal: 7, pool: ['pizza', 'queso', 'pepperoni', 'pina'], wind: 1 },
  { name: 'Ensalada loca', goal: 7, pool: ['tomate', 'aceituna', 'pimiento', 'queso'] },
  { name: 'Solo tomates', goal: 4, pool: ['tomate'] },
  { name: 'Torre de aceitunas', goal: 5, pool: ['aceituna'] },
  { name: 'Todo a la vez', goal: 9, pool: ['pizza', 'caja', 'queso', 'pepperoni', 'pina', 'bacon', 'champinon', 'pimiento', 'tomate', 'aceituna'], speed: 1.3, wind: 0.6 },
  { name: 'Champiñón con viento', goal: 8, pool: ['champinon', 'pimiento'], wind: 0.8 },
  { name: 'La gran torre', goal: 14, pool: ['pizza', 'queso', 'pepperoni', 'pina', 'bacon', 'champinon', 'pimiento', 'tomate', 'aceituna'], speed: 1.4, wind: 1 },
];
