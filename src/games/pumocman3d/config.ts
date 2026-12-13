// PumocMan 3D: every tuning value lives here, each with value, min, max and step. The engine reads
// them live through tune.<name>. The first block mirrors src/games/pumocman/config.ts (same rules
// and scores as the 2D game); the second block is what the 3D upgrade adds.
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
  ready_time: { value: 2.2, min: 0.5, max: 5, step: 0.1 },         // seconds of the "3-2-1" intro
  death_time: { value: 2, min: 0.8, max: 4, step: 0.1 },
  clear_time: { value: 2.6, min: 1, max: 5, step: 0.1 },
  combo_reset: { value: 0.45, min: 0.1, max: 2, step: 0.05 },      // seconds without eating before the combo restarts
  hit_radius: { value: 0.62, min: 0.3, max: 1, step: 0.02 },       // tiles
  turbo_mult: { value: 1.6, min: 1, max: 2.5, step: 0.05 },        // the turbo button: Pumo's speed times this
  turbo_time: { value: 1.3, min: 0.3, max: 4, step: 0.1 },         // seconds the turbo lasts
  turbo_cooldown: { value: 5, min: 1, max: 15, step: 0.5 },        // seconds before it can be used again
  pizza_size: { value: 4, min: 2, max: 6, step: 1 },               // ingredients in each pizza order
  ingredient_count: { value: 3, min: 1, max: 8, step: 1 },         // how many of each the pizza needs
  ingredient_life: { value: 9, min: 3, max: 20, step: 0.5 },       // seconds a glowing ingredient stays in the maze
  ingredient_gap: { value: 2.5, min: 0.5, max: 10, step: 0.5 },    // seconds before the next one appears
  ingredient_needed_chance: { value: 0.75, min: 0, max: 1, step: 0.05 }, // chance it is one the pizza still needs
  score_ingredient: { value: 100, min: 10, max: 1000, step: 10 },  // an ingredient the pizza needs
  score_ingredient_extra: { value: 50, min: 0, max: 500, step: 10 }, // one it does not need
  score_pizza: { value: 1000, min: 100, max: 5000, step: 100 },    // a finished pizza, times the level
  ranking_per_group: { value: 30, min: 5, max: 100, step: 5 },     // scores kept per age group (each may carry a photo)
  photo_size: { value: 112, min: 64, max: 256, step: 16 },         // ranking photos are saved this many pixels square
  score_slice: { value: 10, min: 1, max: 100, step: 1 },
  score_giant: { value: 50, min: 10, max: 500, step: 10 },
  score_veg: { value: 200, min: 50, max: 1000, step: 50 },         // doubles for each veggie in one power

  // ---- 3D upgrade ----
  power_item_chance: { value: 0.5, min: 0, max: 1, step: 0.05 },   // chance the glowing ingredient is one of the six powers
  basil_chance: { value: 0.08, min: 0, max: 0.5, step: 0.01 },     // among powers, how often it is Albahaca (+1 life)
  chile_time: { value: 5, min: 1, max: 12, step: 0.5 },            // Chile: speed dash
  chile_mult: { value: 1.5, min: 1, max: 2.5, step: 0.05 },
  cheese_time: { value: 6, min: 1, max: 12, step: 0.5 },           // Queso: seconds Pumo leaves sticky cheese behind
  cheese_life: { value: 6, min: 1, max: 15, step: 0.5 },           // seconds each puddle stays
  cheese_slow: { value: 0.35, min: 0.1, max: 1, step: 0.05 },      // veggie speed on cheese
  grow_time: { value: 6, min: 1, max: 12, step: 0.5 },             // Champiñón: grow and stomp
  grow_scale: { value: 1.7, min: 1, max: 2.5, step: 0.05 },
  magnet_time: { value: 7, min: 1, max: 15, step: 0.5 },           // Piña: magnet for crumbs
  magnet_radius: { value: 3, min: 1, max: 6, step: 0.25 },         // tiles
  magnet_pull: { value: 11, min: 3, max: 25, step: 1 },            // tiles per second the crumbs fly
  shield_time: { value: 15, min: 3, max: 40, step: 1 },            // Aceituna: shield for one hit
  shield_grace: { value: 1.2, min: 0.2, max: 3, step: 0.1 },       // seconds safe after the shield pops
  veg_smart_per_level: { value: 0.1, min: 0, max: 0.5, step: 0.01 }, // chance per level the chaser takes the true shortest path
  wander_less_per_level: { value: 0.08, min: 0, max: 0.2, step: 0.01 }, // veggies wander this much less each level
  boss_every: { value: 4, min: 2, max: 8, step: 1 },               // every Nth level is a boss round
  boss_scale: { value: 1.9, min: 1.2, max: 3, step: 0.1 },
  boss_speed_factor: { value: 0.75, min: 0.3, max: 1.2, step: 0.05 },
  boss_charge_gap: { value: 6, min: 2, max: 15, step: 0.5 },       // seconds between charges
  boss_telegraph: { value: 1.3, min: 0.5, max: 3, step: 0.1 },     // seconds of warning before the charge
  kids_telegraph_bonus: { value: 0.6, min: 0, max: 2, step: 0.1 },
  boss_charge_speed: { value: 13, min: 6, max: 25, step: 0.5 },    // tiles per second
  boss_charge_len: { value: 9, min: 3, max: 18, step: 1 },         // tiles
  boss_dizzy: { value: 2.6, min: 0.5, max: 6, step: 0.1 },         // seconds stunned after a charge (bump it!)
  score_boss: { value: 1000, min: 100, max: 5000, step: 100 },
  swipe_px: { value: 22, min: 8, max: 60, step: 1 },               // finger travel that counts as a swipe
  cam_fov: { value: 36, min: 20, max: 60, step: 1 },
  cam_tilt_land: { value: 30, min: 0, max: 55, step: 1 },          // degrees from straight down, wide screens
  cam_tilt_port: { value: 20, min: 0, max: 55, step: 1 },          // degrees from straight down, tall screens
  cam_follow: { value: 0.06, min: 0, max: 0.3, step: 0.01 },       // how much the full view leans towards Pumo
  chase_height: { value: 8.5, min: 4, max: 16, step: 0.5 },        // the close view: camera above Pumo
  chase_back: { value: 6, min: 2, max: 14, step: 0.5 },            // and behind him
  max_dpr: { value: 2, min: 1, max: 3, step: 0.25 },
  shadow_size: { value: 1024, min: 512, max: 2048, step: 512 },
};

/** The eight pizzerías: name, floor tones, wall, sky and light of each maze (same order as MAZES). */
export const THEMES = [
  { id: 'cocina', name: 'La Cocina', floorA: '#fff3dc', floorB: '#f6dfb8', wall: '#e8a04a', bg: '#3a1c5e', light: '#fff0db' },
  { id: 'horno', name: 'El Horno', floorA: '#5a3a34', floorB: '#4a2e2a', wall: '#c8502e', bg: '#2a0f14', light: '#ffd0a0' },
  { id: 'plaza', name: 'La Plaza', floorA: '#cfe8d0', floorB: '#b6d9bb', wall: '#7c8aa8', bg: '#1d3a5c', light: '#fff8e8' },
  { id: 'mercado', name: 'El Mercado', floorA: '#ffe2c2', floorB: '#f7cda0', wall: '#2fa66a', bg: '#12412e', light: '#fff0db' },
  { id: 'huerto', name: 'El Huerto', floorA: '#b98a5a', floorB: '#a87a4c', wall: '#4f9e3a', bg: '#1c3d1a', light: '#fff6d0' },
  { id: 'bodega', name: 'La Bodega', floorA: '#8c7a9a', floorB: '#7c6a8c', wall: '#8a5a3a', bg: '#1f1d3a', light: '#ffe0b8' },
  { id: 'noche', name: 'La Noche', floorA: '#2c2560', floorB: '#241e52', wall: '#8a4dff', bg: '#0c0428', light: '#b8c8ff' },
  { id: 'fiesta', name: 'La Gran Fiesta', floorA: '#ffd9e6', floorB: '#ffc4d8', wall: '#ff7ab8', bg: '#1b0848', light: '#fff0f4' },
];

/**
 * Eight original mazes, 19 x 21 tiles, mirrored left to right. '#' wall, '.' crumb, 'o' big pizza,
 * ' ' floor (Pumo starts at column 9, row 15), 'K' the veggies' kitchen, '-' its door. A row that is
 * open at both ends is a tunnel. The engine validates each one when it loads (validateMaze).
 */
export const MAZES: string[][] = [
  [ // cocina
    '###################',
    '#o...............o#',
    '#.#.#.#.###.#.#.#.#',
    '#...#.........#...#',
    '#.###.#.#.#.#.###.#',
    '#.#.............#.#',
    '#.#.#.###.###.#.#.#',
    '#.#.#.........#.#.#',
    '#.#.#.###-###.#.#.#',
    ' .....#KKKKK#..... ',
    '#.#.#.#######.#.#.#',
    '#.................#',
    '#.#.#.###.###.#.#.#',
    '#...#.........#...#',
    '###.#.#.#.#.#.#.###',
    '#...#...# #...#...#',
    '#.#######.#######.#',
    '#.#.....#.#.....#.#',
    '#.#.#.#.#.#.#.#.#.#',
    '#o....#.....#....o#',
    '###################',
  ],
  [ // horno
    '###################',
    '#.................#',
    '#.#.#.#.#.#.#.#.#.#',
    '#o#.#...#.#...#.#o#',
    '#.#.###.#.#.###.#.#',
    '#.#.....#.#.....#.#',
    '#.#.#.#.#.#.#.#.#.#',
    '#.#.#.........#.#.#',
    '#.#.#.###-###.#.#.#',
    ' .#...#KKKKK#...#. ',
    '#.#.#.#######.#.#.#',
    '#.#.............#.#',
    '#.###.#.#.#.#.###.#',
    '#.................#',
    '#####.###.###.#####',
    '#...#...# #...#...#',
    '#.#.#.#.#.#.#.#.#.#',
    '#o#...#.#.#.#...#o#',
    '#.#.###.#.#.###.#.#',
    '#.................#',
    '###################',
  ],
  [ // plaza
    '###################',
    '#o...............o#',
    '#.#.#.#.#.#.#.#.#.#',
    '#...#.........#...#',
    '#.###.#.#.#.#.###.#',
    '#.....#.....#.....#',
    '###.#.#.#.#.#.#.###',
    '#.................#',
    '#.###.###-###.###.#',
    ' .....#KKKKK#..... ',
    '#.###.#######.###.#',
    '#...#.........#...#',
    '#.#.#.#.#.#.#.#.#.#',
    '#.....#.....#.....#',
    '#.#.#.#.#.#.#.#.#.#',
    '#.......# #.......#',
    '#.#.#.###.###.#.#.#',
    '#.....#.....#.....#',
    '#.#####.#.#.#####.#',
    '#o...............o#',
    '###################',
  ],
  [ // mercado
    '###################',
    '#o...............o#',
    '#.#######.#######.#',
    ' ................. ',
    '#####.#.#.#.#.#####',
    '#.................#',
    '#.#.###.###.###.#.#',
    '#.................#',
    '#.###.###-###.###.#',
    '#.....#KKKKK#.....#',
    '#.###.#######.###.#',
    '#.................#',
    '#.#######.#######.#',
    '#.................#',
    '#.#######.#######.#',
    ' ........ ........ ',
    '#.###.#######.###.#',
    '#.................#',
    '#.#.#.#.#.#.#.#.#.#',
    '#o...............o#',
    '###################',
  ],
  [ // huerto
    '###################',
    '#o...............o#',
    '#.#.#.###.###.#.#.#',
    '#.#.#.#.....#.#.#.#',
    '#.#.#.#.###.#.#.#.#',
    '#...#.........#...#',
    '#.###.###.###.###.#',
    '#.#.............#.#',
    '#.#.#.###-###.#.#.#',
    ' .#o#.#KKKKK#.#o#. ',
    '#.#.#.#######.#.#.#',
    '#...#.........#...#',
    '#.###.###.###.###.#',
    '#.....#.....#.....#',
    '#####.#.###.#.#####',
    '#...#.... ....#...#',
    '#.#.#.###.###.#.#.#',
    '#.#.#.#.....#.#.#.#',
    '#.#.#.#.#.#.#.#.#.#',
    '#o...............o#',
    '###################',
  ],
  [ // bodega
    '###################',
    '#o....#.....#....o#',
    '#.#.#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#.#.#',
    ' ...#.#.....#.#... ',
    '#.###.#.#.#.#.###.#',
    '#.#.............#.#',
    '#.#.#.###-###.#.#.#',
    '#...#.#KKKKK#.#...#',
    '#.#.#.#######.#.#.#',
    '#.#.#.........#.#.#',
    '#.#.#.#.#.#.#.#.#.#',
    ' .....#.#.#.#..... ',
    '#.#.#.#.#.#.#.#.#.#',
    '#.#...#.# #.#...#.#',
    '#.#.#.#.#.#.#.#.#.#',
    '#.......#.#.......#',
    '#.#.#.###.###.#.#.#',
    '#o...............o#',
    '###################',
  ],
  [ // noche
    '###################',
    '#o...............o#',
    '#.#.###.#.#.###.#.#',
    '#.....#..o..#.....#',
    '#.###.#.#.#.#.###.#',
    '#.....#.....#.....#',
    '#.#######.#######.#',
    '#.................#',
    '#.###.###-###.###.#',
    ' .....#KKKKK#..... ',
    '#####.#######.#####',
    '#.................#',
    '#.#####.###.#####.#',
    '#.................#',
    '#.#######.#######.#',
    '#.....#.. ..#.....#',
    '###.#.#.###.#.#.###',
    '#...#.#.....#.#...#',
    '#.###.###.###.###.#',
    '#o...............o#',
    '###################',
  ],
  [ // fiesta
    '###################',
    ' .....#.....#..... ',
    '#.###.#.#.#.#.###.#',
    '#..o#.........#o..#',
    '###.#####.#####.###',
    '#.................#',
    '#.#####.###.#####.#',
    '#.................#',
    '#.###.###-###.###.#',
    ' .....#KKKKK#..... ',
    '#####.#######.#####',
    '#.................#',
    '#.#####.#.#.#####.#',
    '#.#.............#.#',
    '#.#.###.#.#.###.#.#',
    '#.#...#.. ..#...#.#',
    '#.#.#.#.#.#.#.#.#.#',
    '#.#o#.#.....#.#o#.#',
    '#.#.#.#.###.#.#.#.#',
    ' .....#.....#..... ',
    '###################',
  ],
];
