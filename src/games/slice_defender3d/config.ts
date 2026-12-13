// Slice Defender 3D tuning. Every value is { value, min, max, step }; the engine reads them live
// through tune.<name> (CONFIG.<name>.value), so a tweak here changes the next frame.
// Distances are in map tiles, times in seconds, speeds in tiles per second.
// The economy, wave, veggie and tower numbers are the ones of the 2D game (src/games/slice_defender).
export const CONFIG: Record<string, any> = {
  seed: 7, // gameplay rng (enemy wobble, spawn jitter); ?seed= in the address overrides it
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Economy and lives ----
  start_coins: { value: 130, min: 50, max: 600, step: 10 },
  peques_coins: { value: 230, min: 50, max: 800, step: 10 },     // Peques starts richer
  slices: { value: 10, min: 1, max: 30, step: 1 },               // pizza slices = lives
  wave_bonus: { value: 20, min: 0, max: 100, step: 5 },          // coins for clearing a wave…
  wave_bonus_step: { value: 5, min: 0, max: 30, step: 1 },       // …plus this per wave number
  early_bonus: { value: 15, min: 0, max: 80, step: 5 },          // calling the next wave before the field is clear
  sell_pct: { value: 0.7, min: 0.2, max: 1, step: 0.05 },        // refund of everything spent on a tower
  up2_cost: { value: 0.8, min: 0.2, max: 3, step: 0.05 },        // level-2 price = tower cost × this
  up3_cost: { value: 1.3, min: 0.2, max: 4, step: 0.05 },        // level-3 price = tower cost × this
  up_dmg: { value: 1.55, min: 1, max: 3, step: 0.05 },           // damage × this per level
  up_rate: { value: 1.15, min: 1, max: 2, step: 0.05 },          // fire rate × this per level
  up_range: { value: 0.35, min: 0, max: 1.5, step: 0.05 },       // range + this per level

  // ---- Waves ----
  hp_growth: { value: 0.45, min: 0, max: 1, step: 0.01 },       // veggie hp × (1 + this × (wave-1))
  speed_growth: { value: 0.025, min: 0, max: 0.1, step: 0.005 }, // veggie speed × (1 + this × (wave-1))
  spawn_gap: { value: 0.85, min: 0.2, max: 3, step: 0.05 },      // seconds between veggies
  peques_hp: { value: 0.6, min: 0.2, max: 1, step: 0.05 },       // Peques: veggie hp × this
  peques_speed: { value: 0.85, min: 0.4, max: 1, step: 0.05 },   // Peques: veggie speed × this
  boss_bite: { value: 4, min: 1, max: 10, step: 1 },             // slices a cauliflower eats
  boss_slow_resist: { value: 0.5, min: 0, max: 1, step: 0.05 },  // bosses feel this much less cheese

  // ---- Veggies ----
  broc_hp: { value: 18, min: 5, max: 200, step: 1 },
  broc_speed: { value: 1.1, min: 0.3, max: 4, step: 0.05 },
  broc_coins: { value: 5, min: 1, max: 50, step: 1 },
  carrot_hp: { value: 14, min: 5, max: 200, step: 1 },
  carrot_speed: { value: 1.9, min: 0.3, max: 5, step: 0.05 },
  carrot_coins: { value: 6, min: 1, max: 50, step: 1 },
  egg_hp: { value: 75, min: 10, max: 500, step: 5 },
  egg_speed: { value: 0.72, min: 0.2, max: 3, step: 0.02 },
  egg_coins: { value: 12, min: 1, max: 80, step: 1 },
  boss_hp: { value: 800, min: 50, max: 5000, step: 25 },
  boss_speed: { value: 0.45, min: 0.1, max: 2, step: 0.05 },
  boss_coins: { value: 80, min: 0, max: 400, step: 5 },

  // ---- Towers ----
  pep_cost: { value: 50, min: 10, max: 300, step: 5 },
  pep_dmg: { value: 5, min: 1, max: 100, step: 1 },
  pep_rate: { value: 2.6, min: 0.2, max: 10, step: 0.1 },        // shots per second
  pep_range: { value: 2.2, min: 1, max: 6, step: 0.1 },
  cheese_cost: { value: 60, min: 10, max: 300, step: 5 },
  cheese_dmg: { value: 3, min: 0, max: 100, step: 1 },
  cheese_rate: { value: 1.1, min: 0.2, max: 10, step: 0.1 },
  cheese_range: { value: 2.0, min: 1, max: 6, step: 0.1 },
  cheese_slow: { value: 0.45, min: 0, max: 0.9, step: 0.05 },    // speed lost while cheesy (+0.1 per level)
  cheese_slow_time: { value: 1.6, min: 0.2, max: 6, step: 0.1 },
  chile_cost: { value: 90, min: 10, max: 400, step: 5 },
  chile_dmg: { value: 13, min: 1, max: 200, step: 1 },
  chile_rate: { value: 0.7, min: 0.1, max: 5, step: 0.05 },
  chile_range: { value: 2.1, min: 1, max: 6, step: 0.1 },
  chile_splash: { value: 1.1, min: 0.3, max: 3, step: 0.05 },    // splash radius (+0.2 per level)
  mush_cost: { value: 80, min: 10, max: 400, step: 5 },
  mush_dmg: { value: 32, min: 1, max: 400, step: 1 },
  mush_rate: { value: 0.55, min: 0.1, max: 5, step: 0.05 },
  mush_range: { value: 3.6, min: 1, max: 8, step: 0.1 },
  shot_speed: { value: 9, min: 2, max: 30, step: 0.5 },          // projectile speed
  fast_mult: { value: 2, min: 1.5, max: 4, step: 0.5 },          // the x2 button

  // ---- Maps (map 1 is the 2D game's balance; 2 and 3 are harder) ----
  map1_hp: { value: 1, min: 0.5, max: 3, step: 0.05 },           // veggie hp × this on map 1
  map2_hp: { value: 1.2, min: 0.5, max: 3, step: 0.05 },
  map3_hp: { value: 1.5, min: 0.5, max: 3, step: 0.05 },
  map1_coins: { value: 0, min: 0, max: 300, step: 10 },          // extra starting coins on map 1
  map2_coins: { value: 20, min: 0, max: 300, step: 10 },
  map3_coins: { value: 40, min: 0, max: 300, step: 10 },
  max_enemies: { value: 40, min: 10, max: 80, step: 1 },         // veggies alive at once (the rest wait at the gate)

  // ---- 3D view ----
  cam_fov: { value: 32, min: 20, max: 60, step: 1 },             // degrees
  cam_tilt: { value: 57, min: 35, max: 80, step: 1 },            // camera elevation over the board, degrees (wide screens)
  cam_tilt_tall: { value: 66, min: 35, max: 85, step: 1 },       // same on tall screens, where the board is seen lengthwise
  cam_drag: { value: 0.5, min: 0, max: 1.2, step: 0.05 },        // how far a drag may turn the board, radians
  cam_speed: { value: 6, min: 1, max: 20, step: 0.5 },           // camera easing
  shot_arc: { value: 0.55, min: 0, max: 2, step: 0.05 },         // height of the cheese/chile lob
  puddle_time: { value: 1.6, min: 0.2, max: 6, step: 0.1 },      // seconds a cheese puddle stays on the floor (visual)
};
