// Pizza Bolos tuning. Every value is { value, min, max, step }. The engine reads CONFIG.x.value
// live through tune.x; the physics world takes a snapshot when a game (or a test throw) starts.
export const CONFIG: Record<string, any> = {
  seed: 14, // rack jitter comes from rng() seeded with this (or ?seed= in the address)
  volume: { value: 0.55, min: 0, max: 1, step: 0.05 },

  // ---- Alley (world units; a pin is 0.6 tall) ----
  lane_length: { value: 12, min: 8, max: 18, step: 0.5 },          // foul line to head pin
  lane_half: { value: 0.8, min: 0.6, max: 1.2, step: 0.02 },       // half width of the lane
  pin_spacing: { value: 0.44, min: 0.34, max: 0.6, step: 0.01 },   // distance between neighbouring pins
  frames: { value: 10, min: 1, max: 10, step: 1 },

  // ---- Physics ----
  physics_hz: { value: 240, min: 120, max: 480, step: 60 },        // fixed timestep
  gravity: { value: 12, min: 5, max: 25, step: 0.5 },
  pin_mass: { value: 1.1, min: 0.4, max: 3, step: 0.05 },
  pin_com: { value: 0.22, min: 0.15, max: 0.32, step: 0.01 },      // height of the pin's centre of mass
  pin_rim: { value: 0.078, min: 0.03, max: 0.1, step: 0.002 },     // base radius: smaller tips easier
  ball_mass: { value: 4, min: 1.5, max: 10, step: 0.1 },
  ball_radius: { value: 0.17, min: 0.1, max: 0.24, step: 0.005 },
  e_ball_pin: { value: 0.55, min: 0, max: 0.95, step: 0.05 },      // restitution
  e_pin_pin: { value: 0.45, min: 0, max: 0.95, step: 0.05 },
  e_floor: { value: 0.25, min: 0, max: 0.8, step: 0.05 },
  e_wall: { value: 0.45, min: 0, max: 0.9, step: 0.05 },
  mu_pin_floor: { value: 0.3, min: 0, max: 1, step: 0.02 },        // friction
  mu_pin_pin: { value: 0.18, min: 0, max: 1, step: 0.02 },
  mu_ball_pin: { value: 0.12, min: 0, max: 1, step: 0.02 },
  mu_oil: { value: 0.03, min: 0, max: 0.3, step: 0.005 },          // floured (slippery) front part of the lane
  mu_dry: { value: 0.22, min: 0.02, max: 0.8, step: 0.01 },        // dry back end: the ball hooks here
  dry_from: { value: 0.6, min: 0.2, max: 0.95, step: 0.05 },       // fraction of the lane where the dry part starts
  lin_damp: { value: 0.25, min: 0, max: 2, step: 0.05 },           // pins, per second
  ang_damp: { value: 0.7, min: 0, max: 3, step: 0.05 },
  down_tilt: { value: 35, min: 15, max: 60, step: 1 },             // degrees: a pin leaning more than this is down
  settle_max: { value: 2.6, min: 1, max: 8, step: 0.5 },           // seconds after the ball is gone before pins are settled by force
  rack_jitter: { value: 0.016, min: 0, max: 0.06, step: 0.002 },    // pins are set within this distance of their spots
  hand_jitter: { value: 0.003, min: 0, max: 0.02, step: 0.0005 },  // Normal: tiny random angle at release (rad)
  ball_max: { value: 6, min: 3, max: 15, step: 0.5 },               // a ball still dawdling on the deck after this is taken away
  throw_max: { value: 11, min: 5, max: 20, step: 0.5 },            // hard limit for a whole throw (physics seconds)

  // ---- Throw ----
  speed_min: { value: 5.5, min: 3, max: 9, step: 0.1 },            // ball speed for the weakest / strongest throw
  speed_max: { value: 10.5, min: 7, max: 16, step: 0.1 },
  aim_max: { value: 0.085, min: 0.03, max: 0.2, step: 0.005 },     // largest launch angle (rad)
  spin_rate: { value: 13, min: 5, max: 60, step: 1 },              // side spin at full curve (rad/s)
  roll_start: { value: 0.85, min: 0, max: 1, step: 0.05 },         // how much forward roll the ball has when released
  move_speed: { value: 1.1, min: 0.3, max: 3, step: 0.1 },         // Pumo sideways speed with the arrows (units/s)
  swipe_min_px: { value: 36, min: 10, max: 120, step: 2 },
  swipe_lo: { value: 0.45, min: 0.1, max: 2, step: 0.05 },         // swipe speed (screen heights per second) for min / max power
  swipe_hi: { value: 2.4, min: 1, max: 6, step: 0.1 },
  swipe_aim: { value: 0.24, min: 0.05, max: 1, step: 0.01 },       // lane angle per radian of swipe direction
  swipe_curve: { value: 2.4, min: 0, max: 8, step: 0.1 },          // spin per radian of swipe bend
  meter_speed: { value: 1.25, min: 0.3, max: 4, step: 0.05 },      // meter sweeps per second
  peques_meter_speed: { value: 0.7, min: 0.2, max: 3, step: 0.05 },
  peques_aim: { value: 0.55, min: 0.1, max: 1, step: 0.05 },       // Peques: aim and curve are softened
  peques_spin: { value: 0.4, min: 0, max: 1, step: 0.05 },
  bumper_bounce: { value: 0.75, min: 0.2, max: 1, step: 0.05 },
  preview_normal: { value: 0.45, min: 0, max: 1, step: 0.05 },     // fraction of the path shown in Normal (Peques: all)

  // ---- Special balls ----
  price_pepperoni: { value: 40, min: 0, max: 500, step: 5 },
  price_aceituna: { value: 70, min: 0, max: 500, step: 5 },
  price_queso: { value: 110, min: 0, max: 500, step: 5 },
  pepperoni_mass: { value: 1.7, min: 1, max: 3, step: 0.05 },      // × ball_mass
  pepperoni_speed: { value: 0.9, min: 0.5, max: 1.2, step: 0.05 },
  pepperoni_hook: { value: 0.6, min: 0, max: 1.5, step: 0.05 },
  aceituna_radius: { value: 0.76, min: 0.5, max: 1, step: 0.02 },  // × ball_radius
  aceituna_mass: { value: 0.8, min: 0.3, max: 1.2, step: 0.05 },
  aceituna_speed: { value: 1.3, min: 1, max: 1.8, step: 0.05 },
  queso_split_at: { value: 0.72, min: 0.3, max: 0.95, step: 0.02 },// splits by itself at this fraction of the lane
  queso_spread: { value: 0.6, min: 0.1, max: 2, step: 0.05 },      // sideways speed of the two outer pieces
  queso_radius: { value: 0.74, min: 0.5, max: 1, step: 0.02 },
  queso_mass: { value: 0.42, min: 0.2, max: 1, step: 0.05 },

  // ---- Rewards ----
  coins_strike: { value: 5, min: 0, max: 50, step: 1 },
  coins_spare: { value: 2, min: 0, max: 50, step: 1 },
  coins_game_div: { value: 10, min: 1, max: 100, step: 1 },        // end of game: score / this
  coins_reto_star: { value: 4, min: 0, max: 30, step: 1 },         // per new star in a reto
  reto_balls: { value: 3, min: 1, max: 5, step: 1 },

  // ---- Juice ----
  slowmo_scale: { value: 0.3, min: 0.1, max: 1, step: 0.05 },      // time scale while the last pin wobbles
  slowmo_max: { value: 1.3, min: 0, max: 4, step: 0.1 },           // real seconds of slow motion per throw
  camera_speed: { value: 3.2, min: 0.5, max: 10, step: 0.1 },
};
