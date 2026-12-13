// Veggie vs Pizza 3D: every tuning value, each with value, min, max and step.
// The engine reads them live through T.<name> (CONFIG.<name>.value), never hardcoded.
// The rules and balance are the 2D game's (src/games/veggie_vs_pizza/config.ts); world units are the
// same (1 unit = 1 Three.js unit, the plaza is arena × arena on the ground plane).
export const CONFIG: Record<string, any> = {
  seed: 1, // spawns and level-up choices read rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Plaza and camera ----
  arena: { value: 2000, min: 1000, max: 4000, step: 100 },          // the plaza is arena × arena world units
  view: { value: 640, min: 400, max: 1000, step: 20 },              // world units visible across the short side of the screen (at Pumo)
  view_portrait: { value: 0.86, min: 0.5, max: 1.2, step: 0.02 },   // portrait multiplies view by this (bigger characters on phones)
  cam_tilt: { value: 56, min: 35, max: 80, step: 1 },               // camera angle above the ground, degrees
  cam_fov: { value: 40, min: 25, max: 60, step: 1 },                // vertical field of view, degrees
  center_r: { value: 96, min: 0, max: 200, step: 2 },               // radius of the solid centrepiece (fountain / market stand)

  // ---- Run ----
  duration: { value: 300, min: 30, max: 900, step: 10 },            // seconds to survive before the Gran Coliflor arrives
  hearts: { value: 5, min: 1, max: 12, step: 1 },                   // Normal hearts
  hearts_kids: { value: 8, min: 1, max: 15, step: 1 },              // Peques hearts
  iframes: { value: 1.0, min: 0.2, max: 3, step: 0.1 },             // seconds Pumo blinks after a hit
  endless_boss_every: { value: 120, min: 30, max: 600, step: 10 },  // after winning, a new boss every this many seconds

  // ---- Pumo and his pizza ----
  player_speed: { value: 230, min: 100, max: 500, step: 10 },
  throw_cd: { value: 0.8, min: 0.15, max: 3, step: 0.05 },          // seconds between throws
  throw_range: { value: 560, min: 200, max: 1200, step: 20 },       // only throws at veggies this close
  slice_speed: { value: 540, min: 200, max: 1200, step: 20 },
  slice_life: { value: 1.2, min: 0.3, max: 3, step: 0.1 },          // seconds a slice flies
  slice_dmg: { value: 10, min: 1, max: 100, step: 1 },
  magnet: { value: 95, min: 30, max: 400, step: 5 },                // gems closer than this fly to Pumo

  // Ingredient companions
  ally_cd: { value: 2.4, min: 1, max: 6, step: 0.1 },
  ally_damage: { value: 0.6, min: 0.1, max: 2, step: 0.1 },
  ally_rotation: { value: 8, min: 4, max: 20, step: 1 },
  ally_radius: { value: 75, min: 55, max: 110, step: 5 },

  // ---- Dash (button, Space or Shift) ----
  dash_cd: { value: 2.2, min: 0.3, max: 10, step: 0.1 },            // seconds between dashes
  dash_speed: { value: 900, min: 300, max: 2000, step: 20 },
  dash_time: { value: 0.18, min: 0.05, max: 0.6, step: 0.01 },      // seconds a dash lasts (Pumo cannot be hurt meanwhile)

  // ---- Power-ups (per level) ----
  olive_dmg: { value: 9, min: 1, max: 60, step: 1 },
  fire_dps: { value: 14, min: 1, max: 80, step: 1 },
  aura_slow: { value: 0.35, min: 0, max: 0.9, step: 0.05 },
  pulse_dmg: { value: 16, min: 1, max: 100, step: 1 },

  // ---- Fusions (two power-ups at max level merge into an evolved one) ----
  fusion_weight: { value: 3, min: 1, max: 10, step: 0.5 },          // a maxed partner makes the other this much likelier on the cards
  supreme_every: { value: 3, min: 1, max: 8, step: 1 },             // Pizza Suprema: a whole pizza every this many throws
  supreme_mult: { value: 3, min: 1, max: 10, step: 0.5 },           // ...dealing slice damage × this, through everything
  storm_mult: { value: 1.5, min: 1, max: 4, step: 0.1 },            // Tormenta de Aceitunas: olive damage × this (plus a second ring)
  comet_cd: { value: 0.6, min: 0.2, max: 1, step: 0.05 },           // Cometa Picante: dash cooldown × this
  comet_dmg: { value: 3, min: 0.5, max: 10, step: 0.5 },            // ...and the dash burns veggies for fire_dps × this
  fondue_dps: { value: 14, min: 1, max: 80, step: 1 },              // Fondue Dorada: damage per second inside the cheese
  fondue_size: { value: 1.35, min: 1, max: 2, step: 0.05 },         // ...and the cheese grows by this

  // ---- XP curve: need(L) = base + step·(L−1) + quad·(L−1)² ----
  xp_base: { value: 5, min: 1, max: 30, step: 1 },
  xp_step: { value: 4, min: 0, max: 20, step: 1 },
  xp_quad: { value: 0.5, min: 0, max: 3, step: 0.05 },

  // ---- Veggies ----
  spawn_base: { value: 1.2, min: 0.1, max: 10, step: 0.1 },         // veggies per second at the start
  spawn_ramp: { value: 1.1, min: 0, max: 6, step: 0.1 },            // extra veggies per second per minute
  kids_spawn: { value: 0.55, min: 0.1, max: 1, step: 0.05 },        // Peques multiplies the spawn rate by this
  kids_speed: { value: 0.85, min: 0.3, max: 1, step: 0.05 },        // ...and the veggie speed by this
  max_enemies: { value: 190, min: 20, max: 210, step: 5 },          // hard cap on veggies alive
  enemy_speed: { value: 1, min: 0.3, max: 2, step: 0.05 },          // multiplies every veggie speed
  hp_ramp: { value: 0.45, min: 0, max: 2, step: 0.05 },             // veggie health grows by this × base per minute
  broccoli_hp: { value: 18, min: 1, max: 200, step: 1 },
  broccoli_speed: { value: 72, min: 20, max: 300, step: 2 },
  carrot_hp: { value: 10, min: 1, max: 200, step: 1 },
  carrot_speed: { value: 128, min: 20, max: 300, step: 2 },
  eggplant_hp: { value: 60, min: 1, max: 500, step: 1 },
  eggplant_speed: { value: 52, min: 20, max: 300, step: 2 },
  elite_hp: { value: 260, min: 10, max: 3000, step: 10 },           // mini Coliflor (from minute 2)
  boss_hp: { value: 2200, min: 100, max: 20000, step: 100 },        // Gran Coliflor
  boss_kids_mult: { value: 0.55, min: 0.1, max: 1, step: 0.05 },    // Peques boss health multiplier
  heal_drop: { value: 0.012, min: 0, max: 0.2, step: 0.002 },       // chance a veggie drops a healing slice

  // ---- Feel ----
  shake: { value: 1, min: 0, max: 2, step: 0.1 },
};
