// Ported from prototypes/pumocman/pumopolis by tools/port/port_pumopolis.py; edit here, not there.
// Question: ¿Es divertido para niños y adultos un juego de tablero corto donde Pumo y las verduras
// compran pizzerías por la ciudad, les ponen toppings y cobran cuando otros caen en ellas?
// Date: 2026-12-10
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html).
export const CONFIG: Record<string, any> = {
  seed: 1, // dice and cards read rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  start_coins: { value: 300, min: 100, max: 1000, step: 25 },        // coins each player starts with
  start_bonus: { value: 50, min: 0, max: 200, step: 5 },            // paid when you pass or land on the Horno
  rounds: { value: 12, min: 3, max: 40, step: 1 },                  // the game ends after this many rounds
  dice_sides: { value: 6, min: 3, max: 8, step: 1 },
  price_first: { value: 60, min: 20, max: 200, step: 5 },           // price of the cheapest pizzería
  price_step: { value: 20, min: 0, max: 80, step: 5 },              // each barrio costs this much more
  rent_pct: { value: 0.25, min: 0.05, max: 1, step: 0.05 },         // base rent = price × this
  barrio_rent_mult: { value: 2, min: 1, max: 4, step: 0.25 },       // rent multiplier when one player owns a whole barrio
  topping_cost_pct: { value: 0.5, min: 0.1, max: 1.5, step: 0.05 }, // a topping costs price × this
  topping_rent_add: { value: 1, min: 0.25, max: 3, step: 0.25 },    // each topping adds this × base rent
  max_toppings: { value: 3, min: 1, max: 5, step: 1 },
  party_gift: { value: 20, min: 0, max: 100, step: 5 },             // Fiesta: every other player gives you this
  jam_turns: { value: 1, min: 0, max: 3, step: 1 },                 // turns lost in the Atasco de delivery
  card_scale: { value: 1, min: 0.25, max: 3, step: 0.25 },          // multiplies every coin amount on Sorpresa del chef cards
  cpu_reserve: { value: 70, min: 0, max: 300, step: 10 },           // the CPU keeps at least this many coins
  cpu_think: { value: 0.7, min: 0.1, max: 2, step: 0.1 },           // seconds the CPU waits before acting
  hop_time: { value: 0.2, min: 0.06, max: 0.5, step: 0.02 },        // seconds per space when a token moves
  dice_time: { value: 0.8, min: 0.2, max: 2, step: 0.1 },           // seconds the die rolls
};
