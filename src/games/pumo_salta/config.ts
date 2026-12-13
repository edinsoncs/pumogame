// Pumo Salta tuning. Every value is { value, min, max, step }; the engine reads
// CONFIG.x.value live through tune.x, so nothing here is copied into the game at load time.
export const CONFIG: Record<string, any> = {
  seed: 13, // boss choices come from rng() seeded with this (or ?seed= in the address)
  volume: { value: 0.55, min: 0, max: 1, step: 0.05 },

  // ---- Pumo: run ----
  speed: { value: 7, min: 3, max: 12, step: 0.1 },                  // top run speed (units/s)
  accel_ground: { value: 70, min: 10, max: 200, step: 5 },          // how fast he reaches top speed on the ground
  accel_air: { value: 34, min: 5, max: 120, step: 1 },              // steering in the air
  // ---- Pumo: jump ----
  gravity: { value: 38, min: 15, max: 80, step: 1 },
  fall_mult: { value: 1.25, min: 1, max: 2.5, step: 0.05 },         // extra gravity while falling
  max_fall: { value: 26, min: 10, max: 60, step: 1 },
  jump_v: { value: 13.5, min: 6, max: 22, step: 0.1 },              // full jump = jump_v² / (2·gravity) high
  double_v: { value: 12, min: 5, max: 20, step: 0.1 },
  jump_cut: { value: 0.45, min: 0.1, max: 1, step: 0.05 },          // upward speed kept when Saltar is released early
  coyote: { value: 0.14, min: 0, max: 0.4, step: 0.01 },            // seconds after leaving a ledge when a jump still counts
  buffer: { value: 0.16, min: 0, max: 0.4, step: 0.01 },            // seconds a Saltar press is remembered before landing
  ledge: { value: 0.22, min: 0, max: 0.5, step: 0.01 },             // how far past an edge Pumo can still stand
  pound_hover: { value: 0.13, min: 0, max: 0.4, step: 0.01 },       // pause in the air before a ¡Plof!
  pound_v: { value: 30, min: 15, max: 60, step: 1 },
  pound_radius: { value: 2.3, min: 1, max: 5, step: 0.1 },          // veggies this close are flattened by a ¡Plof!
  stomp_bounce: { value: 11, min: 5, max: 20, step: 0.5 },
  pad_v: { value: 19, min: 12, max: 30, step: 0.5 },                // mushroom launch speed
  slide_speed: { value: 9, min: 4, max: 16, step: 0.5 },            // melted cheese carries Pumo downhill this fast

  // ---- Rules ----
  hearts: { value: 3, min: 1, max: 6, step: 1 },
  peques_hearts: { value: 5, min: 1, max: 8, step: 1 },
  invuln: { value: 1.6, min: 0.5, max: 4, step: 0.1 },              // seconds of blinking after a hit
  knockback: { value: 7, min: 0, max: 14, step: 0.5 },
  crumble_time: { value: 0.65, min: 0.2, max: 2, step: 0.05 },      // a cracker holds this long once stepped on
  crumble_back: { value: 3.5, min: 1, max: 10, step: 0.5 },         // and comes back after this long
  peques_slow: { value: 0.7, min: 0.3, max: 1, step: 0.05 },        // Peques: veggie and hazard speed factor
  veg_speed: { value: 2.2, min: 0.5, max: 6, step: 0.1 },
  jet_period: { value: 3.2, min: 1.5, max: 8, step: 0.1 },
  jet_on: { value: 1.1, min: 0.3, max: 3, step: 0.1 },
  coin_reach: { value: 0.95, min: 0.4, max: 2, step: 0.05 },

  // ---- Boss ----
  boss_hp: { value: 3, min: 1, max: 6, step: 1 },
  peques_boss_hp: { value: 2, min: 1, max: 6, step: 1 },
  boss_hops: { value: 3, min: 1, max: 6, step: 1 },                 // hops before he gets dizzy
  boss_dizzy: { value: 3.6, min: 1, max: 8, step: 0.1 },            // seconds he stays dizzy
  wave_speed: { value: 6.5, min: 2, max: 14, step: 0.5 },           // shockwave ring growth (units/s)

  // ---- Camera ----
  cam_dist: { value: 10.5, min: 5, max: 20, step: 0.5 },
  cam_pitch: { value: 0.56, min: 0.2, max: 1.2, step: 0.02 },       // radians above the horizon
  cam_auto: { value: 1.5, min: 0, max: 4, step: 0.1 },              // auto-rotation strength (rad/s at a full side run)
  cam_follow: { value: 7, min: 1, max: 20, step: 0.5 },
};
