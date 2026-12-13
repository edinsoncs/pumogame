// Pizza Rush tuning. Every value is { value, min, max, step }; the engine reads CONFIG.x.value live.
// Distances and speeds are in screen heights (H) so the game feels the same on every screen size.
export const CONFIG: Record<string, any> = {
  seed: 1, // gameplay rng seed (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  lives: { value: 3, min: 1, max: 6, step: 1 },                      // pizza slices (lives) per run
  time_max: { value: 30, min: 10, max: 90, step: 1 },                // seconds on a full timer bar (Normal)
  time_max_kids: { value: 50, min: 10, max: 120, step: 1 },          // seconds on a full timer bar (Peques)
  time_refill: { value: 14, min: 3, max: 60, step: 1 },              // seconds added per delivery (Normal)
  time_refill_kids: { value: 25, min: 3, max: 90, step: 1 },         // seconds added per delivery (Peques)
  speed_start: { value: 0.42, min: 0.15, max: 1.2, step: 0.01 },     // scroll speed at start, H per second
  speed_max: { value: 0.95, min: 0.3, max: 2, step: 0.01 },          // scroll speed cap, H per second
  speed_gain: { value: 0.006, min: 0, max: 0.05, step: 0.001 },      // speed added per second of play
  kids_speed_mult: { value: 0.72, min: 0.3, max: 1, step: 0.02 },    // Peques speed multiplier
  row_gap: { value: 0.36, min: 0.15, max: 1, step: 0.01 },           // distance between spawn rows, in H
  obstacle_chance: { value: 0.6, min: 0, max: 1, step: 0.05 },       // chance a row has a cone or puddle (Normal)
  obstacle_chance_kids: { value: 0.3, min: 0, max: 1, step: 0.05 },  // same for Peques
  double_chance: { value: 0.35, min: 0, max: 1, step: 0.05 },        // chance of 2 obstacles in a row (Normal only)
  double_after: { value: 20, min: 0, max: 120, step: 1 },            // seconds before double rows can appear
  crosser_chance: { value: 0.16, min: 0, max: 1, step: 0.02 },       // chance a row is a veggie crossing (Normal)
  crosser_chance_kids: { value: 0.07, min: 0, max: 1, step: 0.01 },  // same for Peques
  crosser_after: { value: 6, min: 0, max: 60, step: 1 },             // seconds before veggies start crossing
  cross_speed: { value: 1.1, min: 0.2, max: 3, step: 0.05 },         // crossing speed, lanes per second
  token_chance: { value: 0.85, min: 0, max: 1, step: 0.05 },         // chance a row has an ingredient token
  needed_bias: { value: 0.72, min: 0, max: 1, step: 0.02 },          // chance a token is one the order still needs
  lane_speed: { value: 13, min: 3, max: 40, step: 1 },               // how fast Pumo slides between lanes
  pts_token: { value: 10, min: 0, max: 100, step: 1 },               // points for a needed ingredient
  pts_other: { value: 5, min: 0, max: 100, step: 1 },                // points for any other ingredient
  pts_delivery: { value: 50, min: 0, max: 500, step: 5 },            // points per delivered pizza
  pts_streak: { value: 25, min: 0, max: 200, step: 5 },              // extra per delivery in a no-hit streak
  hit_slow: { value: 0.45, min: 0.1, max: 1, step: 0.05 },           // speed multiplier right after a hit
  hit_recover: { value: 1.2, min: 0.2, max: 5, step: 0.1 },          // seconds to recover full speed
  invuln: { value: 1.5, min: 0.2, max: 5, step: 0.1 },               // seconds of blinking safety after a hit
  house_delay_rows: { value: 2, min: 0, max: 8, step: 1 },           // rows between a full order and its house
  shake: { value: 12, min: 0, max: 40, step: 1 },                    // screen shake on hits, px
};
