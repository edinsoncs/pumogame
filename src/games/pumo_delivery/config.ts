// Pumo Delivery 3D tuning. Every value is { value, min, max, step }; the engine reads
// CONFIG.x.value live through tune.x, so nothing here is copied into the game at load time.
export const CONFIG: Record<string, any> = {
  seed: 7, // city layout, orders, customers and traffic come from rng() seeded with this (or ?seed= in the address)
  volume: { value: 0.6, min: 0, max: 1, step: 0.05 },

  // ---- Turno ----
  shift_time: { value: 240, min: 30, max: 600, step: 10 },          // seconds in a Normal shift (day → sunset → night)
  peques_shift_time: { value: 210, min: 30, max: 600, step: 10 },
  double_from_shift: { value: 3, min: 1, max: 10, step: 1 },        // from this shift on, a pickup can carry 2 pizzas
  double_chance: { value: 0.6, min: 0, max: 1, step: 0.05 },
  min_delivery_dist: { value: 55, min: 10, max: 150, step: 5 },     // straight distance from the pizzería to a customer

  // ---- Scooter ----
  max_speed: { value: 21, min: 8, max: 40, step: 0.5 },             // units per second (×3.6 = km/h on the HUD)
  peques_max_speed: { value: 15, min: 6, max: 40, step: 0.5 },
  motor_step: { value: 0.09, min: 0, max: 0.3, step: 0.01 },        // +max speed and accel per motor level (0–3)
  accel: { value: 18, min: 3, max: 40, step: 0.5 },
  brake: { value: 30, min: 5, max: 80, step: 1 },
  reverse_speed: { value: 6, min: 0, max: 15, step: 0.5 },
  coast: { value: 4, min: 0, max: 20, step: 0.5 },                  // deceleration with no pedal
  drag: { value: 0.25, min: 0, max: 2, step: 0.05 },
  turn_rate: { value: 2.3, min: 0.5, max: 5, step: 0.05 },          // rad/s at full lock
  steer_response: { value: 7, min: 1, max: 30, step: 0.5 },         // how fast the handlebar follows the input
  grip: { value: 9, min: 1, max: 30, step: 0.5 },                   // lateral damping (per s)
  drift_grip: { value: 1.8, min: 0.2, max: 10, step: 0.1 },         // lateral damping while braking in a curve
  drift_turn: { value: 1.45, min: 1, max: 3, step: 0.05 },          // extra turn rate while drifting
  drift_min_speed: { value: 8, min: 2, max: 30, step: 0.5 },
  turbo_after: { value: 0.8, min: 0.2, max: 3, step: 0.1 },         // seconds of drift for a mini-turbo
  turbo_time: { value: 0.9, min: 0, max: 3, step: 0.1 },
  turbo_mult: { value: 1.28, min: 1, max: 2, step: 0.02 },
  wet_grip: { value: 0.55, min: 0.2, max: 1, step: 0.05 },          // grip multiplier on a wet road
  gravity: { value: 26, min: 5, max: 60, step: 1 },
  bounce: { value: 0.35, min: 0, max: 1, step: 0.05 },              // wall bounce
  hit_speed: { value: 5, min: 1, max: 20, step: 0.5 },              // impact speed that counts as a crash

  // ---- Pizzas ----
  cool_time: { value: 95, min: 20, max: 400, step: 5 },             // seconds from hot to cold (thermal box level 0)
  peques_cool_mult: { value: 0.55, min: 0.1, max: 1, step: 0.05 },
  rain_cool_mult: { value: 1.25, min: 1, max: 2, step: 0.05 },
  thermal_step: { value: 0.16, min: 0, max: 0.3, step: 0.01 },      // −cooling per thermal box level (0–3)
  hit_cool: { value: 0.06, min: 0, max: 0.4, step: 0.01 },          // heat lost per crash (scaled by impact)
  hit_damage: { value: 0.14, min: 0, max: 0.5, step: 0.01 },        // box condition lost per crash
  peques_wall_mult: { value: 0.4, min: 0, max: 1, step: 0.05 },     // Peques: wall crashes hurt less, traffic not at all
  time_base: { value: 10, min: 0, max: 60, step: 1 },               // seconds added to the expected trip time
  time_speed: { value: 0.55, min: 0.2, max: 1, step: 0.05 },        // expected trip = path / (max speed × this)
  w_heat: { value: 0.45, min: 0, max: 1, step: 0.05 },              // star score weights
  w_cond: { value: 0.3, min: 0, max: 1, step: 0.05 },
  w_time: { value: 0.25, min: 0, max: 1, step: 0.05 },
  star2: { value: 0.55, min: 0.2, max: 0.9, step: 0.01 },
  star3: { value: 0.8, min: 0.4, max: 1, step: 0.01 },
  price: { value: 10, min: 1, max: 50, step: 1 },                   // coins per delivered pizza
  tip_star: { value: 4, min: 0, max: 20, step: 1 },                 // tip per star above 1
  jump_bonus: { value: 2, min: 0, max: 10, step: 1 },               // coins for a long jump
  jump_air: { value: 0.6, min: 0.2, max: 2, step: 0.05 },           // seconds in the air for the bonus

  // ---- Garaje ----
  color_cost: { value: 60, min: 0, max: 500, step: 10 },
  horn_cost: { value: 50, min: 0, max: 500, step: 10 },
  motor_cost: { value: 90, min: 0, max: 1000, step: 10 },           // ×1, ×2, ×3.5 for levels 1–3
  thermal_cost: { value: 80, min: 0, max: 1000, step: 10 },

  // ---- Ciudad y tráfico ----
  cars: { value: 14, min: 0, max: 30, step: 1 },
  peques_cars: { value: 8, min: 0, max: 30, step: 1 },
  car_speed: { value: 9, min: 2, max: 20, step: 0.5 },
  light_green: { value: 7, min: 2, max: 20, step: 0.5 },
  light_yellow: { value: 1.6, min: 0.5, max: 5, step: 0.1 },
  pedestrians: { value: 12, min: 0, max: 30, step: 1 },
  rain_chance: { value: 0.6, min: 0, max: 1, step: 0.05 },           // chance of a rain spell in a Normal shift
  rain_len: { value: 0.3, min: 0.05, max: 1, step: 0.05 },           // fraction of the shift it rains

  // ---- Look ----
  fov_portrait: { value: 70, min: 40, max: 95, step: 1 },
  fov_landscape: { value: 56, min: 35, max: 90, step: 1 },
  fov_kick: { value: 12, min: 0, max: 30, step: 1 },                 // extra FOV at top speed
  cam_lag: { value: 4.5, min: 1, max: 15, step: 0.5 },               // chase camera yaw follow (per s)
  shadow_size: { value: 26, min: 10, max: 60, step: 1 },             // half size of the shadow camera around Pumo
};
