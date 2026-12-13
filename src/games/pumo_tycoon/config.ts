// Pumo Pizzería Tycoon tuning. Every value is { value, min, max, step }; the engine reads
// CONFIG.x.value live through tune.x, so nothing here is copied into the game at load time.
// Times are in "sim seconds" (real seconds at speed x1). A day runs from 11:00 to 23:00.
export const CONFIG: Record<string, any> = {
  seed: 23, // customers, orders, candidates and reviews come from rng() seeded with this (or ?seed=)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Day ----
  day_seconds: { value: 150, min: 40, max: 600, step: 10 },          // 11:00 → 23:00 at x1
  close_grace: { value: 14, min: 0, max: 60, step: 1 },             // seconds after 23:00 to let the last customers finish
  start_money: { value: 600, min: 0, max: 5000, step: 50 },
  peques_start_money: { value: 900, min: 0, max: 5000, step: 50 },
  start_rep: { value: 3, min: 1, max: 5, step: 0.1 },

  // ---- Demand ----
  base_arrivals: { value: 0.52, min: 0.05, max: 3, step: 0.01 },     // customers per second at the top of a rush
  arrival_floor: { value: 0.16, min: 0, max: 1, step: 0.01 },       // quiet-hour level (× base) before rush peaks are added
  peques_demand: { value: 1.3, min: 0.5, max: 3, step: 0.05 },
  price_elasticity: { value: 1.7, min: 0, max: 4, step: 0.1 },      // arrivals × (ref price / your price) ^ e
  price_tolerance: { value: 0.32, min: 0, max: 1.5, step: 0.02 },    // a customer pays up to ref × (1 + tol × r), r in 0..1.6
  rep_weight: { value: 0.3, min: 0, max: 1, step: 0.02 },           // arrivals × (1 + (stars - 3) × w)
  ambience_weight: { value: 0.005, min: 0, max: 0.02, step: 0.001 },// arrivals × (1 + (ambience - 30) × w)
  eat_in_chance: { value: 0.5, min: 0, max: 1, step: 0.05 },        // base chance to stay and eat (more with ambience)
  delivery_share: { value: 0.22, min: 0, max: 1, step: 0.02 },      // phone orders per walk-in, per repartidor (max 2 repartidores' worth)
  flyer_boost: { value: 0.3, min: 0, max: 1, step: 0.05 },          // folletos: extra arrivals for one day

  // ---- Service (seconds) ----
  walk_speed: { value: 1.7, min: 0.5, max: 5, step: 0.1 },          // cells per second
  staff_speed: { value: 2.4, min: 0.5, max: 6, step: 0.1 },
  order_time: { value: 2.6, min: 0.5, max: 10, step: 0.1 },         // one cashier taking one order
  prep_time: { value: 3.4, min: 0.5, max: 15, step: 0.1 },            // one cook preparing one pizza
  bake_time: { value: 4.6, min: 1, max: 20, step: 0.1 },            // one pizza in one oven
  eat_time: { value: 14, min: 3, max: 40, step: 1 },
  patience: { value: 40, min: 5, max: 90, step: 1 },                // seconds in the queue before giving up
  delivery_trip: { value: 11, min: 3, max: 40, step: 1 },
  delivery_patience: { value: 40, min: 10, max: 120, step: 1 },
  wait_good: { value: 22, min: 3, max: 60, step: 1 },               // total wait for a full-marks review
  wait_bad: { value: 55, min: 10, max: 120, step: 1 },              // total wait that costs 3 stars

  // ---- Staff ----
  energy_per_task: { value: 2, min: 0, max: 20, step: 0.2 },
  tired_at: { value: 30, min: 0, max: 80, step: 1 },                // energy below this = slower
  tired_speed: { value: 0.6, min: 0.2, max: 1, step: 0.05 },
  quit_mood: { value: 15, min: 0, max: 60, step: 1 },               // Normal: staff with lower mood quit at night
  raise_mood: { value: 25, min: 0, max: 60, step: 1 },
  wage_mult: { value: 1, min: 0, max: 3, step: 0.05 },

  // ---- Stock & money ----
  pack_size: { value: 10, min: 1, max: 50, step: 1 },
  restock_target: { value: 30, min: 5, max: 120, step: 1 },          // auto-restock tops each needed ingredient up to this
  rent_mult: { value: 1, min: 0, max: 3, step: 0.05 },
  sell_refund: { value: 0.5, min: 0, max: 1, step: 0.05 },
  bankrupt_days: { value: 3, min: 1, max: 10, step: 1 },            // Normal: days in a row below 0 before closing
  rep_ema: { value: 0.06, min: 0.01, max: 0.5, step: 0.01 },         // how much one review moves the stars

  // ---- Rival ----
  rival_day: { value: 4, min: 1, max: 30, step: 1 },
  rival_pull: { value: 0.28, min: 0, max: 0.8, step: 0.02 },         // max share of customers Verdulandia can steal
  rival_win_days: { value: 3, min: 1, max: 10, step: 1 },

  // ---- World ----
  max_chars: { value: 60, min: 10, max: 120, step: 1 },
  passersby: { value: 5, min: 0, max: 16, step: 1 },
  zoom_min: { value: 0.6, min: 0.3, max: 1, step: 0.05 },
  zoom_max: { value: 2.6, min: 1, max: 5, step: 0.1 },
};
