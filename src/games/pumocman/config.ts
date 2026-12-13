// Ported from prototypes/pumocman by tools/port/port_pumocman.py; edit here, not there.
// Question: ¿Es divertido para niños y adultos perseguir pizzas por un laberinto esquivando monstruos, con sonidos graciosos?
// Date: 2026-12-09
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
export const CONFIG: Record<string, any> = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  music_volume: { value: 0.35, min: 0, max: 1, step: 0.05 },     // music relative to effects
  pumo_speed: { value: 6.2, min: 3, max: 10, step: 0.1 },        // tiles per second
  pumo_speed_per_level: { value: 0.12, min: 0, max: 1, step: 0.02 },
  veg_speed: { value: 5.5, min: 2, max: 10, step: 0.1 },         // tiles per second, level 1 Normal
  veg_speed_per_level: { value: 0.35, min: 0, max: 1.5, step: 0.05 },
  kids_speed_factor: { value: 0.72, min: 0.4, max: 1, step: 0.02 }, // Peques: veggies slower
  scared_speed_factor: { value: 0.55, min: 0.2, max: 1, step: 0.05 },
  eaten_speed: { value: 12, min: 4, max: 20, step: 0.5 },          // eyes running home, tiles/s
  power_time: { value: 7, min: 2, max: 15, step: 0.5 },            // seconds of giant-pizza power
  power_time_per_level: { value: 1, min: 0, max: 3, step: 0.25 },
  power_time_min: { value: 3, min: 1, max: 8, step: 0.5 },
  kids_power_bonus: { value: 2, min: 0, max: 6, step: 0.5 },
  release_gap: { value: 3.2, min: 0.5, max: 8, step: 0.1 },        // seconds between veggies leaving the kitchen
  kids_release_gap: { value: 5, min: 0.5, max: 10, step: 0.1 },
  calm_time: { value: 5, min: 0, max: 12, step: 0.5 },             // seconds veggies wander to corners
  chase_time: { value: 18, min: 5, max: 40, step: 1 },             // seconds of chasing between calm phases
  wander_chance: { value: 0.12, min: 0, max: 0.6, step: 0.02 },    // chance a veggie picks a random turn
  normal_lives: { value: 3, min: 1, max: 9, step: 1 },
  kids_lives: { value: 5, min: 1, max: 9, step: 1 },
  extra_life_score: { value: 10000, min: 2000, max: 50000, step: 1000 },
  maze_loops: { value: 0.16, min: 0, max: 0.5, step: 0.02 },       // extra openings that make loops
  ready_time: { value: 2.2, min: 0.5, max: 5, step: 0.1 },         // seconds of "¡Listos!"
  death_time: { value: 2, min: 0.8, max: 4, step: 0.1 },
  clear_time: { value: 2.6, min: 1, max: 5, step: 0.1 },
  combo_reset: { value: 0.45, min: 0.1, max: 2, step: 0.05 },      // seconds without eating before the chomp scale restarts
  hit_radius: { value: 0.62, min: 0.3, max: 1, step: 0.02 },       // tiles
  turbo_mult: { value: 1.6, min: 1, max: 2.5, step: 0.05 },        // the pizza button: Pumo's speed times this
  turbo_time: { value: 1.3, min: 0.3, max: 4, step: 0.1 },         // seconds the turbo lasts
  turbo_cooldown: { value: 5, min: 1, max: 15, step: 0.5 },        // seconds before it can be used again
  pizza_size: { value: 4, min: 2, max: 6, step: 1 },              // ingredients in each pizza order
  ingredient_count: { value: 3, min: 1, max: 8, step: 1 },        // how many of each the pizza needs (eaten along the paths)
  ingredient_life: { value: 9, min: 3, max: 20, step: 0.5 },       // seconds an ingredient stays in the maze
  ingredient_gap: { value: 2.5, min: 0.5, max: 10, step: 0.5 },    // seconds before the next one appears
  ingredient_needed_chance: { value: 0.75, min: 0, max: 1, step: 0.05 }, // chance it is one the pizza still needs
  score_ingredient: { value: 100, min: 10, max: 1000, step: 10 },  // an ingredient the pizza needs
  score_ingredient_extra: { value: 50, min: 0, max: 500, step: 10 }, // one it does not need
  score_pizza: { value: 1000, min: 100, max: 5000, step: 100 },    // a finished pizza, times the level
  ranking_per_group: { value: 30, min: 5, max: 100, step: 5 },     // scores kept per age group (each may carry a photo)
  photo_size: { value: 112, min: 64, max: 256, step: 16 },          // ranking photos are saved this many pixels square
  score_slice: { value: 10, min: 1, max: 100, step: 1 },
  score_giant: { value: 50, min: 10, max: 500, step: 10 },
  score_veg: { value: 200, min: 50, max: 1000, step: 50 },         // doubles for each veggie in one power
};
