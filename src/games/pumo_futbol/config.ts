// Pumo Fútbol tuning. Every value is { value, min, max, step }; the engine reads
// CONFIG.x.value live through tune.x. Distances are in pitch units (Pumo is ~1.2 wide).
export const CONFIG: Record<string, any> = {
  seed: 7, // AI choices, shot error and keeper luck come from rng() seeded with this (or ?seed= in the address)
  volume: { value: 0.55, min: 0, max: 1, step: 0.05 },

  // ---- Match ----
  match_time: { value: 180, min: 30, max: 600, step: 10 },          // seconds of play (Normal)
  peques_match_time: { value: 120, min: 30, max: 600, step: 10 },
  cup_matches: { value: 4, min: 1, max: 4, step: 1 },
  quick_level: { value: 0.4, min: 0, max: 1, step: 0.05 },          // difficulty (0..1) of "Partido rápido"
  peques_level_mult: { value: 0.5, min: 0, max: 1, step: 0.05 },    // Peques scales the difficulty level by this
  kickoff_time: { value: 1.3, min: 0.3, max: 4, step: 0.1 },        // freeze before the whistle
  golden_tire: { value: 0.012, min: 0, max: 0.1, step: 0.001 },     // keeper speed lost per second of golden goal
  win_points: { value: 300, min: 0, max: 1000, step: 10 },
  goal_points: { value: 100, min: 0, max: 500, step: 10 },
  conceded_points: { value: 30, min: 0, max: 200, step: 5 },
  champion_points: { value: 500, min: 0, max: 2000, step: 50 },

  // ---- Pitch (read once when the stadium is built) ----
  field_half_len: { value: 14, min: 10, max: 20, step: 0.5 },
  field_half_wid: { value: 8, min: 6, max: 12, step: 0.5 },
  goal_width: { value: 5, min: 3, max: 8, step: 0.1 },
  peques_goal_width: { value: 6.8, min: 3, max: 10, step: 0.1 },    // Peques: the goal YOU attack
  goal_height: { value: 2.3, min: 1.5, max: 3.5, step: 0.1 },
  goal_depth: { value: 1.6, min: 1, max: 3, step: 0.1 },
  board_height: { value: 0.9, min: 0.4, max: 2, step: 0.1 },
  player_radius: { value: 0.6, min: 0.4, max: 0.9, step: 0.02 },
  ball_radius: { value: 0.3, min: 0.2, max: 0.5, step: 0.01 },

  // ---- Pumo (you) ----
  player_speed: { value: 6.7, min: 3, max: 12, step: 0.1 },
  player_accel: { value: 13, min: 3, max: 40, step: 0.5 },          // how fast velocity follows the stick (per s)
  dribble_mult: { value: 0.93, min: 0.5, max: 1, step: 0.01 },      // speed with the ball
  charge_mult: { value: 0.6, min: 0.2, max: 1, step: 0.05 },        // speed while holding Chutar
  charge_time: { value: 0.8, min: 0.2, max: 2, step: 0.05 },        // seconds to full power
  shot_speed_min: { value: 13, min: 5, max: 25, step: 0.5 },
  shot_speed_max: { value: 27, min: 15, max: 45, step: 0.5 },
  shot_lift: { value: 6, min: 0, max: 12, step: 0.25 },             // upward speed at full power
  aim_assist: { value: 0.6, min: 0, max: 1, step: 0.05 },           // how much a shot is pulled into the goal mouth
  peques_aim_assist: { value: 1, min: 0, max: 1, step: 0.05 },
  volley_radius: { value: 1.7, min: 0.8, max: 3, step: 0.05 },      // Chutar without the ball kicks a loose ball this close
  pass_speed: { value: 10.5, min: 5, max: 20, step: 0.5 },
  pass_speed_dist: { value: 0.6, min: 0, max: 1.5, step: 0.05 },    // extra speed per unit of distance
  pass_speed_max: { value: 19, min: 10, max: 30, step: 0.5 },
  tackle_radius: { value: 1.4, min: 0.8, max: 2.5, step: 0.05 },
  lunge_time: { value: 0.22, min: 0.1, max: 0.6, step: 0.01 },
  lunge_mult: { value: 1.9, min: 1, max: 3, step: 0.05 },
  tackle_cd: { value: 0.55, min: 0.1, max: 2, step: 0.05 },
  protect_time: { value: 0.55, min: 0, max: 2, step: 0.05 },        // nobody can steal right after you get the ball

  // ---- Ball ----
  gravity: { value: 20, min: 5, max: 40, step: 0.5 },
  bounce: { value: 0.55, min: 0, max: 0.9, step: 0.01 },
  wall_bounce: { value: 0.68, min: 0.2, max: 1, step: 0.02 },
  roll_drag: { value: 0.55, min: 0, max: 3, step: 0.05 },           // exponential slow-down on grass (per s)
  roll_decel: { value: 1.5, min: 0, max: 8, step: 0.1 },            // constant slow-down on grass (units/s²)
  air_drag: { value: 0.1, min: 0, max: 1, step: 0.01 },
  pick_radius: { value: 1.0, min: 0.6, max: 1.6, step: 0.02 },      // a player this close to a slow ball controls it
  catch_speed: { value: 13, min: 5, max: 30, step: 0.5 },           // faster balls bounce off rivals…
  catch_speed_mate: { value: 21, min: 5, max: 40, step: 0.5 },      // …but team-mates can trap harder passes
  stuck_time: { value: 7, min: 2, max: 20, step: 0.5 },             // ball in the same spot this long → neutral bounce

  // ---- Friends (your team's AI) ----
  friend_speed: { value: 6.0, min: 3, max: 10, step: 0.1 },
  friend_tackle: { value: 0.45, min: 0, max: 1, step: 0.05 },
  friend_shoot_range: { value: 7, min: 3, max: 14, step: 0.5 },
  friend_shot_err: { value: 1.4, min: 0, max: 4, step: 0.1 },
  my_keeper_speed: { value: 5.6, min: 2, max: 12, step: 0.1 },
  peques_keeper_speed: { value: 7.6, min: 2, max: 12, step: 0.1 },
  my_keeper_react: { value: 0.16, min: 0, max: 0.6, step: 0.01 },

  // ---- Rivals: each value goes from *_easy (first cup match) to *_hard (final) ----
  rival_speed_easy: { value: 4.7, min: 2, max: 10, step: 0.1 },
  rival_speed_hard: { value: 6.4, min: 2, max: 10, step: 0.1 },
  peques_rival_speed_mult: { value: 0.8, min: 0.4, max: 1, step: 0.02 },
  rival_tackle_easy: { value: 0.28, min: 0, max: 1, step: 0.02 },   // chance that a rival's tackle on you works
  rival_tackle_hard: { value: 0.62, min: 0, max: 1, step: 0.02 },
  rival_tackle_cd: { value: 1.1, min: 0.3, max: 3, step: 0.05 },
  rival_shot_err_easy: { value: 2.2, min: 0, max: 5, step: 0.1 },   // aim error at the goal line (units)
  rival_shot_err_hard: { value: 0.9, min: 0, max: 5, step: 0.1 },
  rival_shot_speed_easy: { value: 15, min: 8, max: 30, step: 0.5 },
  rival_shot_speed_hard: { value: 22, min: 8, max: 30, step: 0.5 },
  rival_shoot_range: { value: 8.5, min: 3, max: 14, step: 0.5 },
  rival_keeper_speed_easy: { value: 3.9, min: 1, max: 12, step: 0.1 },
  rival_keeper_speed_hard: { value: 6.6, min: 1, max: 12, step: 0.1 },
  rival_keeper_react_easy: { value: 0.34, min: 0, max: 0.8, step: 0.01 },
  rival_keeper_react_hard: { value: 0.13, min: 0, max: 0.8, step: 0.01 },
  keeper_reach: { value: 1.0, min: 0.6, max: 1.8, step: 0.05 },
  keeper_reach_y: { value: 1.9, min: 1, max: 3, step: 0.05 },
  keeper_dive_mult: { value: 1.5, min: 1, max: 2.5, step: 0.05 },
  keeper_hold: { value: 0.8, min: 0.2, max: 3, step: 0.1 },         // seconds a keeper keeps the ball

  // ---- Replay & juice ----
  replay_seconds: { value: 2.2, min: 0.5, max: 5, step: 0.1 },
  replay_speed: { value: 0.5, min: 0.2, max: 1, step: 0.05 },
  slowmo: { value: 0.25, min: 0.1, max: 1, step: 0.05 },            // time scale right after a goal
  slowmo_time: { value: 0.9, min: 0, max: 3, step: 0.1 },           // real seconds of slow motion
  goal_time: { value: 2.3, min: 1, max: 6, step: 0.1 },             // real seconds of celebration before the replay

  // ---- Camera ----
  camera_speed: { value: 3.4, min: 0.5, max: 10, step: 0.1 },
  land_half: { value: 10.5, min: 6, max: 18, step: 0.5 },           // landscape: pitch half-length kept in view
  port_half: { value: 5.6, min: 4, max: 10, step: 0.2 },            // portrait: pitch half-width kept in view
};
