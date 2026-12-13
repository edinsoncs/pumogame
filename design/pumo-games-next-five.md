# PUMO GAMES — the five "muy pronto" games

Goal (from the person, 2026-12-10): understandable games with the PUMO pizza branding and its
ingredients, for kids, teens and adults. Each one must be original (genre mechanics are fine; no
copy of any existing game's name, characters, levels or look) and must actually work.

## Brand kit (use only these)

- Colours: PUMO red `#e3173e` (buttons: gradient `#ff4a5c → #d70f31`, shadow `#a80a2a`), Pumo purple
  `#8a4dff` / `#5f1fc2`, ink `#1f1d3a`, gold `#ffcf2e`, cream `#fff8ec`, night `#1b0848`.
- Font: `"Arial Rounded MT Bold", "Trebuchet MS", Verdana, sans-serif`. Spanish UI, short sentences.
- Cast: **Pumo** (purple hero, the player) — `/games/pumocman/home/purple_hero.webp`. The rivals are
  the grumpy veggies: `broccoli`, `carrot`, `eggplant`, `cauliflower` (same folder, `.webp`).
- Pizza art: `/games/pumocman/home/pizza_whole_top.webp`, `pizza_whole_bottom.webp`,
  `pizza_slice_small.webp`, `pizza_slice_center.webp`, `pizza_slice_left.webp`, `pizza_slice_right.webp`;
  `/games/pumocman/pumocman/pizza_entera.webp`, `porcion.webp`.
- Ingredients (16, 160 px icons): `/games/pumocman/pumocman/ingredients/<id>.webp` with ids
  `queso tomate pina pimiento_rojo bacon aceituna_negra champinon jamon huevo pimiento_verde
  pepperoni cebolla atun chile roquefort albahaca`. Names: Queso, Tomate, Piña, Pimiento rojo,
  Bacon, Aceituna negra, Champiñón, Jamón, Huevo, Pimiento verde, Pepperoni, Cebolla, Atún, Chile,
  Roquefort, Albahaca.
- Logo: `/games/pumocman/home/emblem.webp` (red PUMO symbol), `/games/pumocman/home/wordmark.webp`.
- Cover of each game: `/games/pumocman/catalog/desktop/<id>.webp` (tall) and `mobile/<id>.webp` (wide).

## The engine contract (same as PumocMan and PumoPolis)

- Files: `src/games/<id>/engine.ts`, `src/games/<id>/config.ts`, `src/games/<id>/<id>.css`,
  `src/app/juegos/<id>/page.tsx`, `src/app/juegos/<id>/layout.tsx`. Touch nothing else.
- `engine.ts` exports `mount(root: HTMLElement, nav: { go(path: string): void }, opts?) => cleanup`.
  It builds its own DOM/canvas inside `root`, never at import time (no `window`/`document` at module
  top level). The cleanup must stop every `requestAnimationFrame`, interval and timeout, remove every
  listener it added on `window`/`document`, close its `AudioContext`, and empty `root`. React mounts
  twice in development, so a second mount after a cleanup must work and must not double the speed.
- `config.ts` exports `CONFIG` where every tuning value is `{ value, min, max, step }`, plus `seed`.
  The game reads values live (`CONFIG.x.value`), never hardcodes them.
- Gameplay randomness goes through a seeded rng (mulberry32 from `CONFIG.seed`, or `?seed=` in the
  URL); `Math.random` is not used for gameplay. Effects may use a second seeded rng.
- CSS is scoped: every selector starts with `.<prefix>-root` (prefix per game, below). The root
  element is `position: fixed; inset: 0` (set it in the game's CSS).
- Asset paths are absolute (`/games/...`). Works offline: no network requests, no libraries.
- Save in `localStorage` under its own key `pumo.<id>.save` (best score, muted, settings); wrap in
  try/catch.
- Screens: title (cover or logo, one-line pitch, **Jugar**, **¿Cómo se juega?** with 3–5 picture
  steps, mode **Peques / Normal** where it makes sense, mute, **← Juegos** which calls
  `nav.go('/juegos')`), the game, pause, game over with score and best, **Otra vez** and **Menú**.
- Controls work by touch (phone portrait 360×640 up to tablets) and by keyboard/mouse on desktop.
  Buttons at least 44 px. Readable at 360 px wide and at 1280×720.
- Sound: synthesized Web Audio, started on the first tap; mute button.
- Juice: particles, pops, floating "+10", screen shake on hits, a little confetti on wins.

`page.tsx` (copy exactly, changing names):

```tsx
'use client';
import GameHost from '@/components/GameHost';
import '@/games/<id>/<id>.css';
const load = () => import('@/games/<id>/engine');
export default function Page() { return <GameHost load={load} className="<prefix>-root" />; }
```

`layout.tsx`: export `metadata = { title: '<Title> · PUMO GAMES' }` and return children (see
`src/app/juegos/pumopolis/layout.tsx`).

## The five games

### 1. Pizza Rush — `pizza_rush`, prefix `pr` — "Carrera arcade"
Pumo rides a delivery scooter up a 3-lane city street (top-down/vertical scroller, canvas). Swipe
or tap left/right (arrows/A-D on desktop) to change lane. Pick up ingredient tokens to fill the
current order (shown at the top: 3 icons); a full order makes a pizza box appear, and the next
house with a green flag on the roadside is the delivery: pass beside it to deliver (+points, +time).
Dodge veggies crossing, cones and puddles (a hit loses a slice of the 3 "pizza lives" and slows you).
Speed rises slowly. A timer bar refills on each delivery; game over when lives or time run out.
Peques: slower, more time, fewer obstacles.

### 2. Pumo Kart — `pumo_kart`, prefix `pk` — "Carreras divertidas"
Top-down race on one looping track through "Ciudad Pizza" (canvas), 3 laps, Pumo vs 3 veggie karts
(broccoli, carrot, eggplant) that follow the racing line with a little wobble. Controls: on touch,
◀ ▶ steer buttons + auto-accelerate (a brake button); on desktop arrows/WASD. Off-road slows you.
Boost pads (pizza slice arrows) and pick-up boxes that give one item: **Pepperoni turbo** (boost),
**Queso pegajoso** (drops a sticky cheese puddle behind you), **Aceituna** (rolls forward and spins
the first kart it hits). 3-2-1 start, lap counter, position (1º–4º), minimap, finish podium.
Peques: rivals slower, softer off-road.

### 3. Slice Defender — `slice_defender`, prefix `sd` — "Defensa / Acción"
Tower defence (canvas). The veggies march along a winding path to the PUMO pizzería; each one that
gets in eats a slice of the 10-slice pizza. Tap a free plate beside the path to place an ingredient
tower, paid with coins from defeated veggies: **Pepperoni** (fast shots), **Queso** (slows),
**Chile** (fire splash), **Champiñón** (long range). Tap a tower to upgrade (3 levels) or sell.
10 waves on map 1, rising variety (broccoli = normal, carrot = fast, eggplant = tough, cauliflower =
boss on wave 5 and 10). "Siguiente oleada" button, x2 speed button. Win at wave 10 with confetti.
Peques: more starting coins, weaker veggies.

### 4. Chef Pumo — `chef_pumo`, prefix `cp` — "Cocina / Puzzle"
Pumo runs the pizza counter (DOM/CSS is fine). Customers (the veggies, smiling for once, and Pumo's
friends) arrive with an order bubble: base + 2–5 ingredient icons with counts. Tap ingredients from
the shelf to put them on the dough (drag works too), tap **Al horno**, watch the oven bar, take it
out when it is golden (too early = raw, too late = burnt), and serve. Score by correctness, speed
and bake; tips in coins; patience hearts per customer. Day = 8 customers, 5 days with new
ingredients unlocked each day. Peques: fewer ingredients per order, no burning, more patience.

### 5. Veggie vs Pizza — `veggie_vs_pizza`, prefix `vp` — "Batalla / Acción"
Arena battle (canvas). Pumo stands in the middle of the pizza plaza; waves of veggies come from the
edges. Move with a virtual joystick on touch (WASD/arrows on desktop); Pumo throws pizza slices
automatically at the nearest veggie. Defeated veggies drop ingredient gems; every level-up offers a
choice of 3 power-ups shown with ingredient icons (e.g. **Pepperoni**: +1 slice per throw, **Chile**:
fire trail, **Queso**: slows nearby veggies, **Albahaca**: heal, **Aceituna**: orbiting olives).
Survive 5 minutes (a big cauliflower boss at the end) — or as long as you can in Normal. Clear HUD:
hearts, timer, level bar. Peques: fewer veggies, more hearts.

## 6. Pumo Pizzaiolo 3D — `pumo_pizzaiolo`, prefix `pz` — "Cocina 3D / Simulación"

The "realistic" one (asked 2026-12-10). A real-time 3D kitchen built with Three.js (`three`, npm),
low-poly models made in code in the PUMO style (no external 3D files). Pumo himself is the chef,
modelled in 3D: purple glossy body, big eyes with highlights, smile, chef hat, little arms; he
reacts (happy jump, worried face near burning, cheers on a perfect pizza).

One pizza = 5 stations, the camera glides between them:
1. **Masa** — a dough ball on a floured marble counter. Drag/swipe on it to stretch it into a
   disc (the mesh deforms; radius and evenness grow); a "lanzar" flick tosses it spinning in the
   air (catch it with a tap for bonus). Too thin = holes appear.
2. **Salsa** — drag a ladle in a spiral; tomato sauce is painted into a canvas texture on the
   dough (coverage %, spill over the edge loses points).
3. **Ingredientes** — the order (from a customer at the window) shows picture icons with counts.
   Tap/drag ingredients from bowls; each falls with simple physics (drop, bounce, settle) onto the
   pizza as a small 3D piece (pepperoni discs, mushroom slices, basil leaves, olive rings, cheese
   shreds that melt in the oven, etc.). Even spread is scored.
4. **Horno de leña** — slide the pizza in with the peel. Real-time bake: the side facing the fire
   browns faster (vertex colour / texture blend from raw → golden → burnt per sector), cheese
   melts and bubbles. Rotate the pizza with the peel (button or swipe) to bake evenly; take it out
   at the right time. Fire flicker, embers, smoke.
5. **Servir** — cut into slices (swipe lines), box or plate, customer reaction and score: masa,
   salsa, ingredientes (correct + spread), horneado (evenness + doneness), tiempo. Stars 1–3 and
   coins.

Progression: a "jornada" of 5 customers with growing orders and pizza styles (Margarita,
Pepperoni, Hawaiana PUMO, 4 quesos, Especial PUMO). Modes: **Peques** (assisted: auto-even bake
guide, no holes, no burning, bigger targets) and **Chef** (full rules). Free-cook "Cocina libre"
mode with no timer: make any pizza and take a photo (download PNG of the canvas).

Tech: `three` only (plus its `examples/jsm` addons if needed, e.g. RoundedBoxGeometry); keep it
light for phones: ≤ ~60k triangles, one shadow-casting light, devicePixelRatio capped at 2,
`powerPreference: 'high-performance'`, pause rendering when the tab is hidden, dispose every
geometry/material/texture/renderer on cleanup. Same engine contract as the other games.

## 7. Pumo Delivery 3D — `pumo_delivery`, prefix `pd` — "Reparto 3D / Conducción"

Asked 2026-12-10. The companion of Pumo Pizzaiolo 3D: there you make the pizza, here you deliver it.
Three.js, everything modelled in code (low-poly, warm PUMO style, same look family as
`src/games/pumo_pizzaiolo`; reuse/copy its 3D Pumo model code so Pumo looks the same).

- **City:** an original open city block grid (~6×6 blocks) built procedurally from a seed: roads with
  lane marks and crossings, sidewalks, colourful houses and shops (some with pizza signs), a park with
  a shortcut path and ramps, trees, lamp posts, traffic lights at main crossings. The PUMO pizzería
  (red sign with the PUMO emblem colours) is the hub.
- **Driving:** Pumo on a red scooter with a thermal pizza box. Arcade physics: accelerate, brake,
  steer, small drift, lean on turns, jump off ramps. Collide with buildings (bounce) and traffic cars
  (simple AI cars following lanes, stopping at red lights). Third-person chase camera.
  Touch: left/right steer buttons + gas/brake buttons (or a virtual stick); keyboard WASD/arrows,
  Space brake.
- **Deliveries:** pick up at the pizzería (drive into the glowing ring), then a 3D arrow above Pumo and
  a minimap guide to the customer's house (glowing ring at the door; the customer is one of the
  veggies or a Pumo friend shown as a billboard). Each pizza has a heat bar (cools over time; hits
  cool it faster and also dent "box condition"). Stars 1–3 from heat + condition + time; coins = price
  + tip. Up to 2 pizzas at once from shift 3.
- **Shift:** a 4-minute "turno" (Normal) with a day → sunset → night sky (street lights turn on);
  occasional rain (wet road = less grip). Shift summary: deliveries, stars, coins, best.
- **Garage:** spend coins on scooter colours, faster engine, better thermal box (slower cooling),
  horn sounds. Saved in `pumo.pumo_delivery.save`.
- **Peques:** no traffic collisions penalty, slower cooling, a big path line on the road to follow,
  no rain. Performance like the Pizzaiolo game (DPR ≤ 2, one shadow light, instanced meshes for
  repeated buildings/trees, frustum culling, pause when hidden, full dispose on cleanup).

## 8. Pumo Pizzería Tycoon — `pumo_tycoon`, prefix `pt` — "Gestión / Estrategia"

Asked 2026-12-10. Run your own PUMO pizzería and grow it into a chain across the city. Isometric 3D
with Three.js (orthographic camera, pinch/scroll zoom, drag to pan), low-poly in code, same PUMO
style; staff and customers are small 3D Pumo-like characters and veggie customers.

- **Day loop** (a day = ~2.5 min real time, with lunch and dinner rush peaks): customers arrive, queue,
  order from your menu, wait, eat or take away, pay, and leave a review (1–5 stars with a short
  Spanish line, e.g. "¡La Hawaiana PUMO está buenísima!" / "Tardaron muchísimo").
- **Menu & prices:** choose which pizzas are on the menu (Margarita, Pepperoni, Hawaiana PUMO,
  4 quesos, Especial PUMO, Vegetal…), set each price (slider); demand reacts to price, quality and
  reputation.
- **Ingredients & stock:** buy ingredients (the 16 brand ingredients) in packs; they expire after N
  days; running out disables pizzas that need them. Optional auto-restock.
- **Staff:** hire/fire cocineros (speed, quality), cajeros, repartidores (delivery orders ring in too);
  wages paid daily; staff have energy and mood.
- **Build & decorate:** buy and place tables, ovens (more ovens = more throughput), decorations that
  raise ambience; expand the room.
- **Growth:** reputation and money unlock new locales on a small city map (3–5 sucursales); each has
  a different neighbourhood (school = kids, offices = lunch rush, plaza = night). A rival veggie
  chain ("Verdulandia") opens nearby and competes on price — a light, funny rival.
- **Goals:** a list of missions per stage (e.g. "Llega a 4★", "Vende 50 pizzas en un día",
  "Abre tu 2ª pizzería") that guide new players; end of each day shows a clear summary (income,
  costs, profit, reviews) with simple charts.
- **Save:** autosave every day under `pumo.pumo_tycoon.save` (continue from title).
- **Modes:** **Peques** (no expiry, no wages going negative, generous demand, big hints) and
  **Normal**. Must be understandable: one highlighted next step at a time for the first day
  (tutorial), big icons, numbers with coin icons.

## 9. PumocMan 3D — upgrade of `pumocman` (new engine `src/games/pumocman3d`, prefix `pm3`)

Asked 2026-12-10: "mejóralo" — the person chose all four: 3D, more levels and mazes, powers and
ingredients, and polish. The 2D engine `src/games/pumocman` stays untouched because `/` (intro) and
`/ranking` mount it; the route `/juegos/pumocman` switches to the new engine.

- **Same game, in 3D:** Pumo (the shared 3D model from `pumo_pizzaiolo`) runs a maze eating pizza
  crumbs/ingredients while the four grumpy veggies (3D low-poly broccoli, carrot, eggplant,
  cauliflower, each with its own chase personality) hunt him. The big pizza = turbo/power: veggies
  turn scared and can be bumped away for points. Keep every rule, score value, mode (Peques 5
  lives / Normal 3 lives) and tuning value of the 2D game unless listed here.
- **Camera:** tilted top-down that shows the whole maze in portrait and landscape (auto-fit), with a
  soft follow/zoom; a toggle for a closer chase view.
- **Levels:** 8 original mazes (symmetric, with side tunnels), each with a pizzería theme (cocina,
  horno, plaza, mercado, noche…), speed and veggie smartness rising; every 4th level a boss round
  (giant cauliflower that breaks through with a telegraphed charge). Level select shows stars
  earned. Mazes are original layouts, not copies of any existing game's maze.
- **Ingredient powers** (appear as glowing ingredients; one active at a time, clear icon + timer):
  Chile = speed dash, Queso = drops sticky cheese that slows veggies, Champiñón = grow and stomp,
  Piña = magnet for crumbs, Aceituna = shield for one hit, Albahaca = +1 life (rare).
  Completing a pizza (collect its listed ingredients, as today) gives a big bonus; combos for
  bumping several scared veggies in one power.
- **Polish:** swipe controls with input buffering (queued turn), optional on-screen d-pad, keyboard;
  squash/stretch, crumbs pop, veggie eyes that look at Pumo, shadows, level intro "3-2-1", music
  loop + sfx (synth), haptic `navigator.vibrate` where available, pause, clear game over.
- **Compatibility:** read and write the SAME localStorage data as the 2D engine (best score, coins,
  the ranking entries with photos) so `/ranking` keeps working; after game over, "Ver ranking" goes
  to `/ranking`, the photo capture for the ranking keeps working (reuse the 2D engine's flow/code).

## 10. PumoPolis 3D — upgrade of `pumopolis` (new engine `src/games/pumopolis3d`, prefix `pp3`)

Asked 2026-12-10: "mejóralo pumo polis también". Same treatment as PumocMan 3D: 3D, more content,
polish. The 2D engine `src/games/pumopolis` stays untouched as reference; the route
`/juegos/pumopolis` switches to the new engine.

Identity rule (unchanged): PumoPolis is its own game. Do NOT copy Monopoly's name, board layout,
space names, green houses, red hotel, top hat or other tokens, title-deed cards, money design or
card texts. Keep PumoPolis's own things: the 24-space ring, 6 ingredient barrios × 3 pizzerías,
"Sorpresa del chef" cards, corners Horno de salida / Plaza del Parque / Fiesta de pizza / Atasco
de delivery, casitas with pizza roofs in the owner's colour, and the PUMO emblem as top building.

- **3D board:** a diorama city ring on a table (Three.js, low-poly in code): each pizzería space is a
  little lot where casitas (pizza-roof houses in the owner's colour) visibly get built one by one and
  finally the golden PUMO emblem monument rises with a glow; barrio colours and ingredient icons on
  the lots; a lively centre (park, fountain, big pizza). Tokens are 3D characters: Pumo (shared
  model from `pumo_pizzaiolo`) and 3D veggies (broccoli, carrot, eggplant, cauliflower) that hop
  space by space with squash/stretch. Physical 3D dice that tumble (result from the seeded rng; the
  animation lands on it). Camera: overview that fits portrait and landscape, follows the active
  token with gentle moves, drag to orbit / pinch to zoom, "ver tablero" button.
- **Same rules and tuning** as the 2D game (read its engine and config: buy, rent, barrio bonus,
  toppings/casitas → PUMO emblem, cards, jam, party, rounds short/normal/long, CPU or friend rivals,
  2–4 players, seeded rng, save/continue).
- **New content:** 24 cards instead of 12 (more funny chef events); **trades** between players
  (offer pizzería + coins; CPU evaluates fairly); **auction** when a player declines to buy;
  **mortgage-free "apuro"**: sell casitas back at half price when short of coins instead of instant
  elimination; **daily events** each round (e.g. "Día de la Hawaiana: barrio Piña cobra doble");
  a **quick mode** (8 rounds, start with 2 random pizzerías each); stats screen at the end
  (rents collected, best barrio) and a podium scene in 3D with confetti.
- **Polish:** clear turn banner with the player's colour, big action buttons, tap any lot to see its
  card (price, rent table by casitas, owner), coin fly animations between players, music + sfx
  (synth), vibration, Peques helper (suggests "Comprar"/"Construir" with a highlight), pass-and-play
  privacy not needed (open information).
- **Save:** key `pumopolis.save`; an old 2D save in progress must not crash the new engine (migrate
  if compatible, otherwise keep stats and offer a new game).

## Catalog decisions, 2026-12-10 (the person: "hay otros que se repiten de autos, sácales…
## los que no están en 3D acomódalo… siempre Pumo y el logo en algún lugar del juego")

- **Removed from the catalog** (code and routes kept, just unlisted): `pizza_rush` and `pumo_kart`
  (driving games that repeat `pumo_delivery`), and `chef_pumo` (its 3D version is `pumo_pizzaiolo`).
- **Every game is 3D** (Three.js). `slice_defender` and `veggie_vs_pizza` get 3D engines
  (`src/games/slice_defender3d`, `src/games/veggie_vs_pizza3d`); their routes switch to them.
- **Brand rule for EVERY game (added to the contract):** Pumo is the star/player character in 3D
  (the shared model copied from `src/games/pumo_pizzaiolo/engine.ts`), and the PUMO logo
  (`/games/pumocman/home/emblem.webp`, the red symbol; wordmark `/games/pumocman/home/wordmark.webp`)
  is visible on the title screen AND somewhere during play (a sign/banner/flag/floor decal in the
  3D scene using the emblem as a texture, and/or a small emblem in the HUD).

## 11–15. Five new 3D games (all: Pumo is the player, PUMO logo in scene + HUD, Peques/Normal)

### 11. Pumo Fútbol — `pumo_futbol`, prefix `pf` — "Deporte / Acción"
3 vs 3 football on a small pitch whose centre circle is a pizza and whose boards show the PUMO logo.
You control Pumo (teammates: two Pumo friends in other colours, AI); rivals: broccoli, carrot,
eggplant; cauliflower keeper. One stick (touch joystick / WASD) + two buttons: **Chutar** (hold for
power) and **Pasar** (also tackle when without the ball). Auto-switch off: you are always Pumo.
3-minute matches, golden goal on a tie; a cup of 4 matches with rising difficulty; goal replays in
slow motion, crowd cheer. Peques: bigger goal for you, slower rivals.

### 12. Torre de Pizza — `torre_pizza`, prefix `tp` — "Física / Habilidad"
Stack ingredients into the tallest tower with real rigid-body feel (write a small 3D physics:
boxes/cylinders with gravity, friction, tipping — or a robust simplified stacking model with
centre-of-mass toppling). A crane arm held by Pumo swings the next piece (pepperoni disc, cheese
block, mushroom, pineapple ring, whole pizza slabs…); tap to drop. Perfect drops grow a combo; the
tower sways; the camera rises; wind gusts later. Game over when it falls. Modes: Infinito, and
20 Retos (target heights with awkward shapes). The plate has the PUMO logo. Peques: wider pieces,
no wind, 3 "salvavidas".

### 13. Pumo Salta — `pumo_salta`, prefix `ps` — "Plataformas 3D"
A 3D platformer: Pumo runs and jumps (double jump, ground-pound) across floating pizza islands,
conveyor crusts, melted-cheese slides and moving pepperoni platforms, collecting ingredients and 3
golden PUMO emblems per level; veggies patrol (jump on them). 10 hand-built levels + a boss
(cauliflower). Touch: joystick + big Saltar button; keyboard WASD/arrows + Space. Follow camera
with auto-rotation, generous coyote time and jump buffering, blob shadow under Pumo for depth,
checkpoints (PUMO flags). Peques: no fall damage (bubble rescue), more checkpoints.

### 14. Pizza Bolos — `pizza_bolos`, prefix `pb` — "Deporte / Puntería"
Bowling in a pizzería alley: Pumo rolls a dough ball down a floured lane to knock down 10 veggie
pins (little broccoli/carrot/eggplant/cauliflower pins with faces). Swipe to aim/power/curve (or
3-tap meter: position, power, spin). Real pin physics (tumbling, pin-to-pin hits). Proper bowling
scoring (strikes, spares, 10 frames) shown simply; special ingredient balls unlocked with coins
(pepperoni = heavy, olive = small/fast, cheese = splits). Modes: 1 jugador, 2 jugadores por turnos,
Retos de puntería (splits). PUMO logo on the lane and scoreboard. Peques: bumpers on.

### 15. Pumo Golf — `pumo_golf`, prefix `pg` — "Deporte / Puzzle"
Mini golf through "Ciudad Pizza": 18 short original holes on diorama islands (ramps, windmill
pizza cutter, cheese bridges, olive bumpers, tomato-sauce water, moving rolling pins). Pumo is the
golfer (putter in hand, reacts). Drag back to aim and set power (dotted preview line), release to
putt; ball physics with slopes and bounce; par per hole, stars, total card; 1–4 players
pass-and-play. Hole flags carry the PUMO emblem. Peques: longer aim preview, magnet hole.
