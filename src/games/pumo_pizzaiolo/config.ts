// Pumo Pizzaiolo 3D tuning. Every value is { value, min, max, step }; the engine reads
// CONFIG.x.value live through tune.x, so nothing here is copied into the game at load time.
export const CONFIG: Record<string, any> = {
  seed: 11, // orders, counts and customers come from rng() seeded with this (or ?seed= in the address)
  volume: { value: 0.55, min: 0, max: 1, step: 0.05 },

  // ---- Jornada ----
  customers: { value: 5, min: 1, max: 5, step: 1 },                 // pizzas in a jornada (one per style)
  target_time: { value: 75, min: 30, max: 240, step: 5 },           // seconds for a full time score (Chef)
  peques_time_mult: { value: 1.8, min: 1, max: 3, step: 0.1 },
  time_zero: { value: 2.4, min: 1.2, max: 5, step: 0.1 },           // × target_time where the time score reaches 0

  // ---- 1. Masa ----
  dough_start: { value: 0.36, min: 0.2, max: 0.6, step: 0.01 },     // ball radius (pizza target radius = 1)
  dough_target: { value: 1.0, min: 0.7, max: 1.3, step: 0.01 },     // ideal disc radius
  dough_ready: { value: 0.8, min: 0.4, max: 1, step: 0.01 },        // fraction of the target needed to continue
  stretch_gain: { value: 0.7, min: 0.1, max: 2, step: 0.05 },      // radius gained per unit of drag
  stretch_smooth: { value: 0.9, min: 0, max: 6, step: 0.1 },        // how fast the edge evens out by itself (per s)
  peques_smooth: { value: 5, min: 0, max: 12, step: 0.5 },
  hole_from: { value: 1.12, min: 1, max: 1.4, step: 0.01 },         // mean radius / target where holes start (Chef)
  hole_every: { value: 0.035, min: 0.01, max: 0.2, step: 0.005 },   // one more hole each time the radius grows this much past hole_from
  max_radius: { value: 1.32, min: 1.05, max: 1.6, step: 0.01 },
  toss_min: { value: 0.5, min: 0, max: 1, step: 0.05 },             // stretch fraction needed before tossing
  toss_time: { value: 1.5, min: 0.8, max: 3, step: 0.1 },           // seconds in the air
  catch_window: { value: 0.5, min: 0.2, max: 1.2, step: 0.05 },     // seconds at the end of the flight when a tap catches it
  peques_catch_window: { value: 1.0, min: 0.3, max: 1.5, step: 0.05 },
  toss_even: { value: 0.55, min: 0, max: 1, step: 0.05 },           // fraction of edge unevenness a caught toss removes
  toss_grow: { value: 0.06, min: 0, max: 0.2, step: 0.01 },
  toss_bonus: { value: 8, min: 0, max: 30, step: 1 },               // masa points per catch (max 3)

  // ---- 2. Salsa ----
  ladle_radius: { value: 0.16, min: 0.06, max: 0.4, step: 0.01 },
  peques_ladle_radius: { value: 0.24, min: 0.06, max: 0.5, step: 0.01 },
  sauce_ready: { value: 0.55, min: 0.2, max: 1, step: 0.05 },       // coverage to unlock "Listo"
  sauce_edge: { value: 0.86, min: 0.6, max: 1, step: 0.01 },        // sauce past this fraction of the radius is on the crust
  spill_penalty: { value: 1.4, min: 0, max: 6, step: 0.1 },         // salsa score lost per unit of spill fraction

  // ---- 3. Ingredientes ----
  drop_height: { value: 1.3, min: 0.4, max: 3, step: 0.1 },
  gravity: { value: 14, min: 3, max: 30, step: 0.5 },
  bounce: { value: 0.32, min: 0, max: 0.8, step: 0.02 },
  shreds_per_handful: { value: 15, min: 3, max: 20, step: 1 },       // cheese shreds dropped per tap of Queso/Roquefort
  max_per_topping: { value: 14, min: 4, max: 30, step: 1 },
  max_pieces: { value: 70, min: 20, max: 160, step: 5 },

  // ---- 4. Horno ----
  bake_rate: { value: 0.022, min: 0.005, max: 0.3, step: 0.005 },     // doneness per second on the side away from the fire
  fire_rate: { value: 0.055, min: 0, max: 0.6, step: 0.01 },          // extra doneness per second on the side facing the fire
  peques_bake_mult: { value: 0.8, min: 0.3, max: 1.5, step: 0.05 },
  peques_spin: { value: 0.9, min: 0, max: 3, step: 0.1 },           // Peques: the peel turns the pizza by itself (rad/s)
  golden_lo: { value: 0.55, min: 0.3, max: 0.8, step: 0.01 },       // doneness of a golden sector
  golden_hi: { value: 0.82, min: 0.6, max: 0.95, step: 0.01 },
  burnt_at: { value: 0.95, min: 0.85, max: 1, step: 0.01 },
  turn_time: { value: 0.45, min: 0.15, max: 1.2, step: 0.05 },      // seconds a 90° peel turn takes

  // ---- 5. Servir ----
  cuts: { value: 4, min: 2, max: 6, step: 1 },                      // cut lines for 2× slices

  // ---- Score ----
  station_points: { value: 100, min: 10, max: 300, step: 10 },      // each of masa, salsa, ingredientes, horneado, tiempo
  star2: { value: 0.62, min: 0.3, max: 0.9, step: 0.01 },           // average score fraction for 2 stars
  star3: { value: 0.84, min: 0.5, max: 1, step: 0.01 },
  coins_per_star: { value: 5, min: 0, max: 30, step: 1 },
  perfect_bonus: { value: 50, min: 0, max: 200, step: 5 },          // all stations ≥ 0.9

  // ---- Look ----
  camera_speed: { value: 2.6, min: 0.5, max: 8, step: 0.1 },        // camera glide damping (per s)
  fire_light: { value: 30, min: 0, max: 100, step: 1 },             // fire point light intensity
};
