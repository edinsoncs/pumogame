// Pumo Kart: every tuning value, each with value, min, max and step. The engine reads them live
// through tune.<name>, never a copy. Distances are world units (the road is 2 × track_half wide),
// speeds are units per second, times are seconds.
export const CONFIG: Record<string, any> = {
  seed: 7, // item rolls and AI wobble read rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  laps: { value: 3, min: 1, max: 6, step: 1 },
  // ---- Handling ----
  max_speed: { value: 560, min: 300, max: 900, step: 10 },      // top speed on the road
  accel: { value: 430, min: 150, max: 1200, step: 10 },
  brake: { value: 1100, min: 300, max: 2500, step: 50 },
  turn_rate: { value: 3.0, min: 1.5, max: 5, step: 0.1 },        // radians per second at full steer
  grip: { value: 9, min: 2, max: 20, step: 0.5 },                // how fast sideways slide dies
  grip_drift: { value: 3.2, min: 1, max: 10, step: 0.1 },        // grip while drifting
  drift_turn: { value: 1.35, min: 1, max: 2, step: 0.05 },       // turn bonus with brake + steer at speed
  mt_time: { value: 0.75, min: 0.2, max: 2, step: 0.05 },        // drift this long for a mini-turbo
  mt_boost: { value: 0.7, min: 0, max: 2, step: 0.05 },          // mini-turbo length
  // ---- Track ----
  track_half: { value: 95, min: 60, max: 140, step: 5 },        // half the road width
  grass: { value: 115, min: 40, max: 200, step: 5 },             // grass between the road and the wall
  offroad: { value: 0.5, min: 0.2, max: 1, step: 0.05 },         // top speed × this on grass (Normal)
  offroad_peques: { value: 0.75, min: 0.2, max: 1, step: 0.05 }, // top speed × this on grass (Peques)
  // ---- Boosts and items ----
  boost_mult: { value: 1.45, min: 1, max: 2.5, step: 0.05 },     // top speed × this while boosting
  pad_boost: { value: 1.0, min: 0.2, max: 3, step: 0.1 },        // seconds of boost from a pizza pad
  turbo_time: { value: 1.7, min: 0.5, max: 4, step: 0.1 },       // Pepperoni turbo
  sticky_time: { value: 1.0, min: 0.2, max: 3, step: 0.1 },      // Queso pegajoso
  spin_time: { value: 1.1, min: 0.3, max: 3, step: 0.1 },        // Aceituna hit
  olive_speed: { value: 950, min: 400, max: 1600, step: 25 },
  box_respawn: { value: 2.5, min: 0.5, max: 10, step: 0.5 },
  roulette: { value: 0.9, min: 0.2, max: 2, step: 0.1 },         // the item slot spins this long
  // ---- Rivals ----
  ai_skill: { value: 0.95, min: 0.6, max: 1.1, step: 0.01 },     // rival top speed × this (Normal)
  ai_skill_peques: { value: 0.8, min: 0.5, max: 1, step: 0.01 }, // rival top speed × this (Peques)
  ai_spread: { value: 0.025, min: 0, max: 0.1, step: 0.005 },    // each rival a little slower than the last
  rubber: { value: 0.09, min: 0, max: 0.3, step: 0.01 },         // catch-up / slow-down near the player
  ai_wobble: { value: 0.25, min: 0, max: 0.6, step: 0.05 },      // how much rivals weave on the road
  finish_wait: { value: 20, min: 3, max: 60, step: 1 },          // podium at the latest this long after Pumo finishes
  // ---- Camera ----
  cam_ahead: { value: 520, min: 300, max: 900, step: 10 },       // world units visible ahead of Pumo
  shake: { value: 1, min: 0, max: 2, step: 0.1 },
};
