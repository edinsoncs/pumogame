// Pumo Golf tuning. Every value is { value, min, max, step }; the engine reads CONFIG.x.value
// live (through physParams() for the ball physics), so nothing here is copied at load time.
export const CONFIG: Record<string, any> = {
  seed: 18, // decoration scatter and effects come from rngs seeded with this (or ?seed= in the address)
  volume: { value: 0.55, min: 0, max: 1, step: 0.05 },

  // ---- Ball physics (1 unit = 1 tile of the course) ----
  physics_hz: { value: 120, min: 60, max: 240, step: 30 },        // fixed simulation steps per second
  ball_r: { value: 0.11, min: 0.06, max: 0.2, step: 0.01 },
  friction: { value: 2.0, min: 0.5, max: 6, step: 0.1 },          // rolling deceleration on the green (u/s²)
  drag: { value: 0.4, min: 0, max: 2, step: 0.05 },               // extra deceleration per unit of speed (1/s)
  max_dist: { value: 13, min: 6, max: 24, step: 0.5 },            // tiles a full-power putt rolls on flat green
  min_power: { value: 0.04, min: 0.01, max: 0.2, step: 0.01 },    // weakest putt (fraction of full power)
  slope_gravity: { value: 9.8, min: 2, max: 20, step: 0.2 },      // gravity along ramps
  level_h: { value: 0.3, min: 0.1, max: 0.6, step: 0.02 },        // height of one terrain level
  wall_bounce: { value: 0.78, min: 0.2, max: 1, step: 0.02 },     // speed kept when bouncing off a rail
  wall_r: { value: 0.07, min: 0.03, max: 0.15, step: 0.01 },      // half thickness of the rails
  rail_h: { value: 0.2, min: 0.08, max: 0.5, step: 0.02 },        // rail height (look only)
  bumper_kick: { value: 3.4, min: 0, max: 8, step: 0.2 },         // minimum speed an olive bumper sends the ball away with
  mover_bounce: { value: 0.6, min: 0, max: 1, step: 0.05 },       // bounce off rolling pins and cutter blades
  pin_r: { value: 0.17, min: 0.08, max: 0.3, step: 0.01 },        // rolling pin radius
  blade_r: { value: 0.07, min: 0.03, max: 0.15, step: 0.01 },     // windmill blade half thickness
  pipe_r: { value: 0.25, min: 0.12, max: 0.5, step: 0.01 },       // macaroni mouth radius
  pipe_time: { value: 0.7, min: 0.1, max: 2, step: 0.1 },         // seconds inside the macaroni
  pipe_keep: { value: 0.6, min: 0.2, max: 1, step: 0.05 },        // fraction of the entry speed kept at the exit
  pipe_min: { value: 2.0, min: 0.5, max: 5, step: 0.1 },          // exit speed limits
  pipe_max: { value: 6.0, min: 2, max: 12, step: 0.5 },
  flour_mult: { value: 3.2, min: 1, max: 8, step: 0.1 },          // friction × on flour
  oil_mult: { value: 0.3, min: 0.05, max: 1, step: 0.05 },        // friction × on olive oil
  rest_speed: { value: 0.06, min: 0.01, max: 0.3, step: 0.01 },   // below this the ball stops
  max_roll: { value: 22, min: 8, max: 60, step: 1 },              // seconds after which a putt is forced to stop
  pool_y: { value: -0.12, min: -0.5, max: 0, step: 0.01 },        // sauce surface height

  // ---- Cup ----
  cup_r: { value: 0.21, min: 0.14, max: 0.4, step: 0.01 },
  cup_speed: { value: 4.2, min: 1.5, max: 9, step: 0.1 },         // fastest ball the cup swallows (dead centre; half at the lip)
  cup_pull: { value: 14, min: 0, max: 40, step: 1 },              // how much the cup bends a ball that is too fast
  peques_cup_r: { value: 0.28, min: 0.14, max: 0.5, step: 0.01 },
  peques_cup_speed: { value: 6.5, min: 2, max: 12, step: 0.1 },
  magnet_r: { value: 1.05, min: 0, max: 2.5, step: 0.05 },        // Peques: the cup attracts the ball inside this radius
  magnet_a: { value: 3.2, min: 0, max: 10, step: 0.1 },           // attraction (u/s²)
  magnet_vmax: { value: 7, min: 1, max: 14, step: 0.5 },          // only balls slower than this are attracted
  peques_mover_speed: { value: 0.6, min: 0.2, max: 1, step: 0.05 }, // Peques: rolling pins and windmills turn this much slower

  // ---- Rules ----
  stroke_limit: { value: 8, min: 4, max: 15, step: 1 },           // the hole ends with this score
  peques_stroke_limit: { value: 10, min: 4, max: 20, step: 1 },
  penalty: { value: 1, min: 0, max: 2, step: 1 },                 // strokes added for sauce / out of bounds

  // ---- Aim ----
  drag_frac: { value: 0.3, min: 0.15, max: 0.6, step: 0.01 },     // drag length for full power, × the short side of the screen
  drag_dead: { value: 14, min: 4, max: 40, step: 1 },             // px: shorter drags cancel the putt
  preview_len: { value: 3.2, min: 0.5, max: 14, step: 0.1 },      // tiles of dotted preview (Normal)
  peques_preview_len: { value: 9, min: 0.5, max: 20, step: 0.5 },
  key_turn: { value: 1.5, min: 0.3, max: 4, step: 0.1 },          // keyboard aim speed (rad/s)

  // ---- Camera ----
  cam_dist: { value: 8.4, min: 4, max: 14, step: 0.2 },
  cam_pitch: { value: 44, min: 25, max: 80, step: 1 },            // degrees above the horizon
  cam_speed: { value: 3.6, min: 0.5, max: 10, step: 0.1 },        // follow damping (per s)
  orbit_speed: { value: 0.008, min: 0.002, max: 0.02, step: 0.001 }, // radians per px of orbit drag

  // ---- Pace ----
  result_time: { value: 2.1, min: 0.8, max: 5, step: 0.1 },       // seconds the result banner stays after sinking
};
