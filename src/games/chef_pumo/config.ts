// Chef Pumo tuning. Every value is { value, min, max, step }; the engine reads CONFIG.x.value live
// through tune.x, so nothing here is copied into the game at load time.
export const CONFIG: Record<string, any> = {
  seed: 7, // orders and customers come from rng() seeded with this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- The day ----
  days: { value: 5, min: 1, max: 10, step: 1 },                      // days in a full game
  customers_per_day: { value: 8, min: 3, max: 15, step: 1 },
  arrive_delay: { value: 0.9, min: 0.2, max: 3, step: 0.1 },         // seconds between one customer leaving and the next arriving
  day_intro: { value: 2.2, min: 0.5, max: 5, step: 0.1 },            // seconds the "Día N" banner stays before the first customer

  // ---- Orders ----
  max_types: { value: 5, min: 2, max: 6, step: 1 },                  // most different ingredients in one order (Normal, last day)
  max_count: { value: 3, min: 1, max: 5, step: 1 },                  // most units of one ingredient in an order
  peques_max_types: { value: 3, min: 1, max: 5, step: 1 },
  peques_max_count: { value: 2, min: 1, max: 4, step: 1 },
  max_per_topping: { value: 6, min: 3, max: 10, step: 1 },           // the shelf refuses more than this of one ingredient
  max_toppings: { value: 24, min: 8, max: 40, step: 1 },             // most toppings on one pizza

  // ---- Patience (hearts) ----
  patience_time: { value: 50, min: 15, max: 120, step: 1 },          // seconds a customer waits on day 1
  patience_drop: { value: 5, min: 0, max: 10, step: 0.5 },           // seconds less each new day
  patience_per_item: { value: 2, min: 0, max: 6, step: 0.5 },        // extra seconds for each unit in the order
  peques_patience_mult: { value: 1.7, min: 1, max: 3, step: 0.1 },
  hearts: { value: 5, min: 3, max: 8, step: 1 },                     // hearts drawn over each customer

  // ---- Oven ----
  bake_time: { value: 4.2, min: 1.5, max: 10, step: 0.1 },           // seconds for the bar to go from empty to full on day 1
  bake_speedup: { value: 0.08, min: 0, max: 0.2, step: 0.01 },       // the bar is this much faster each new day
  peques_bake_mult: { value: 1.2, min: 1, max: 2, step: 0.05 },      // Peques bakes slower
  golden_center: { value: 0.66, min: 0.3, max: 0.85, step: 0.01 },   // middle of the golden zone (0 = raw, 1 = burnt)
  golden_width: { value: 0.24, min: 0.06, max: 0.5, step: 0.01 },    // golden zone width on day 1
  golden_shrink: { value: 0.025, min: 0, max: 0.05, step: 0.005 },   // narrower each new day
  peques_golden_bonus: { value: 0.1, min: 0, max: 0.3, step: 0.01 },
  perfect_frac: { value: 0.4, min: 0.1, max: 1, step: 0.05 },        // the middle part of the golden zone that counts as perfect

  // ---- Score and coins ----
  points_base: { value: 100, min: 10, max: 500, step: 10 },          // a correct, golden pizza
  points_per_topping: { value: 15, min: 0, max: 50, step: 1 },       // per unit on the pizza
  points_speed: { value: 100, min: 0, max: 300, step: 10 },          // × the patience left (0..1)
  points_perfect: { value: 50, min: 0, max: 200, step: 5 },
  points_wrong_per_diff: { value: 15, min: 0, max: 50, step: 1 },    // a wrong pizza loses this per missing or extra unit
  combo_step: { value: 0.25, min: 0, max: 1, step: 0.05 },           // each happy customer in a row adds this to the multiplier
  combo_max: { value: 3, min: 1, max: 5, step: 0.25 },
  price: { value: 10, min: 0, max: 50, step: 1 },                    // coins paid for a good pizza
  tip_max: { value: 10, min: 0, max: 40, step: 1 },                  // tip × patience left
  tip_perfect: { value: 5, min: 0, max: 20, step: 1 },
};
