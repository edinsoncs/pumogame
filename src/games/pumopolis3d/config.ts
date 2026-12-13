// PumoPolis 3D: every tuning value lives here, each with value, min, max and step. The engine reads
// them live through tune.<name>. The first block mirrors src/games/pumopolis/config.ts (same rules
// and numbers as the 2D game); the second block is what the 3D upgrade adds.
export const CONFIG: Record<string, any> = {
  seed: 1, // dice, cards, daily events and quick-mode lots read rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  start_coins: { value: 300, min: 100, max: 1000, step: 25 },        // coins each player starts with
  start_bonus: { value: 50, min: 0, max: 200, step: 5 },            // paid when you pass or land on the Horno
  rounds: { value: 12, min: 3, max: 40, step: 1 },                  // the game ends after this many rounds
  dice_sides: { value: 6, min: 3, max: 8, step: 1 },
  price_first: { value: 60, min: 20, max: 200, step: 5 },           // price of the cheapest pizzería
  price_step: { value: 20, min: 0, max: 80, step: 5 },              // each barrio costs this much more
  rent_pct: { value: 0.25, min: 0.05, max: 1, step: 0.05 },         // base rent = price × this
  barrio_rent_mult: { value: 2, min: 1, max: 4, step: 0.25 },       // rent multiplier when one player owns a whole barrio
  topping_cost_pct: { value: 0.5, min: 0.1, max: 1.5, step: 0.05 }, // a casita costs price × this
  topping_rent_add: { value: 1, min: 0.25, max: 3, step: 0.25 },    // each casita adds this × base rent
  max_toppings: { value: 3, min: 1, max: 5, step: 1 },              // upgrades per pizzería; the last one is the PUMO emblem
  party_gift: { value: 20, min: 0, max: 100, step: 5 },             // Fiesta: every other player gives you this
  jam_turns: { value: 1, min: 0, max: 3, step: 1 },                 // turns lost in the Atasco de delivery
  card_scale: { value: 1, min: 0.25, max: 3, step: 0.25 },          // multiplies every coin amount on Sorpresa del chef cards
  cpu_reserve: { value: 70, min: 0, max: 300, step: 10 },           // the CPU keeps at least this many coins
  cpu_think: { value: 0.7, min: 0.1, max: 2, step: 0.1 },           // seconds the CPU waits before acting
  hop_time: { value: 0.2, min: 0.06, max: 0.5, step: 0.02 },        // seconds per space when a token moves
  dice_time: { value: 0.8, min: 0.2, max: 2, step: 0.1 },           // seconds the die tumbles

  // ---- New in 3D ----
  music_volume: { value: 0.3, min: 0, max: 1, step: 0.05 },          // music relative to effects
  quick_rounds: { value: 8, min: 3, max: 20, step: 1 },              // rounds of the quick mode
  quick_lots: { value: 2, min: 0, max: 4, step: 1 },                 // random pizzerías each player starts with in quick mode
  builds_per_turn: { value: 1, min: 0, max: 3, step: 1 },              // casitas a player may build on any own pizzería before rolling (0 = only when landing, as in 2D)
  cpu_build_spare: { value: 40, min: 0, max: 300, step: 10 },         // a CPU builds before rolling only with this much above its reserve
  auction_start_pct: { value: 0.5, min: 0.1, max: 1, step: 0.05 },   // the first bid = price × this
  auction_step: { value: 10, min: 5, max: 50, step: 5 },             // each bid raises the last one by this
  apuro_pct: { value: 0.5, min: 0.1, max: 1, step: 0.05 },           // "apuro": casitas and pizzerías sell back at cost × this
  trades_per_turn: { value: 2, min: 0, max: 5, step: 1 },            // offers a player may make before rolling
  trade_margin: { value: 1.1, min: 0.8, max: 2, step: 0.05 },        // a CPU accepts when what it gets ≥ what it gives × this
  cpu_trade_gap: { value: 3, min: 1, max: 12, step: 1 },             // rounds a CPU waits between its own offers
  cpu_trade_offer: { value: 1.6, min: 1, max: 3, step: 0.1 },        // a CPU offers price × this for the pizzería that completes its barrio
  cpu_auction_value: { value: 0.9, min: 0.3, max: 2, step: 0.05 },   // a CPU bids up to price × this (more when it completes or blocks a barrio)
  kids_cpu_reserve_add: { value: 40, min: 0, max: 200, step: 10 },   // Peques: rivals keep this many more coins (they buy less)
  event_rent_mult: { value: 2, min: 1, max: 4, step: 0.25 },         // daily event: the barrio of the day charges × this
  event_bonus_mult: { value: 2, min: 1, max: 4, step: 0.5 },         // daily event: Horno bonus / Fiesta gift × this
  event_build_discount: { value: 0.5, min: 0.1, max: 1, step: 0.05 },// daily event: casitas cost × this
  event_market_discount: { value: 0.8, min: 0.3, max: 1, step: 0.05 },// daily event: free pizzerías cost × this
  event_tip: { value: 10, min: 0, max: 50, step: 5 },                // daily event: coins per pizzería for everybody
  camera_follow_pull: { value: 0.45, min: 0, max: 1, step: 0.05 },    // how far the camera leans from the board centre towards the active token
  camera_follow_zoom: { value: 0.8, min: 0.4, max: 1, step: 0.02 }, // camera distance while following a token (× overview)
  camera_pitch: { value: 54, min: 30, max: 80, step: 1 },            // degrees above the table
};
