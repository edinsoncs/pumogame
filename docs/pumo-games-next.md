# PUMO GAMES on Next.js

The playable site: Next.js 16 (app router) + React 19, deployed on Vercel. The 3D game uses `three` (npm). No database: every
save (records, ranking with photos, PumoPolis game in progress) stays in the player's
`localStorage`, as in the prototypes.

## Routes

| Route | What |
|---|---|
| `/` | PUMO GAMES home (animated intro); its button opens `/juegos` |
| `/juegos` | Catalog (React), filters and search |
| `/juegos/pumocman` | PumocMan |
| `/juegos/pumopolis` | PumoPolis |
| `/juegos/pizza_rush` | Pizza Rush — reparte pizzas en moto (arcade) |
| `/juegos/pumo_kart` | Pumo Kart — carrera de 3 vueltas con items |
| `/juegos/slice_defender` | Slice Defender — torres de ingredientes, 10 oleadas |
| `/juegos/chef_pumo` | Chef Pumo — arma, hornea y sirve pedidos, 5 días |
| `/juegos/veggie_vs_pizza` | Veggie vs Pizza — supervivencia 5 min con poderes y jefe |
| `/juegos/pumo_pizzaiolo` | Pumo Pizzaiolo 3D — cocina 3D (Three.js): masa, salsa, ingredientes, horno de leña, servir |
| `/juegos/pumo_delivery` | Pumo Delivery 3D — reparto en moto por una ciudad 3D |
| `/juegos/pumo_tycoon` | Pumo Pizzería Tycoon — gestión isométrica 3D, sucursales y rival |
| `/juegos/<id>` | "Muy pronto" page for any future catalog entry not marked `ready` |
| `/ranking` | PumocMan ranking with photos and PNG download |

## Layout

- `src/app/` routes; `src/components/GameHost.tsx` mounts an engine on the client and tears it down on leave.
- `src/games/<game>/engine.ts` exports `mount(root, nav, opts) => cleanup`; `config.ts` holds tuning values; the CSS is scoped under `.pm-root` / `.pp-root`.
- `src/lib/games.ts` the catalog list (add a game there, then its route).
- `public/games/` images; their provenance is in `assets/provenance/`.

## Where the engines came from

`src/games/pumocman` and `src/games/pumopolis` were generated from the one-shots in `prototypes/pumocman/` by
`tools/port/port_pumocman.py` and `tools/port/port_pumopolis.py`. The prototypes are kept as they
were (they still build the itch.io zip). From now on edit `src/games/`; re-running a port script
overwrites it. The engines carry `// @ts-nocheck`: they run as TypeScript files but are not typed yet.

## Run and ship

```bash
npm install
npm run dev      # http://localhost:3000 (or the next free port)
npm run build    # what Vercel runs
```

Deploy: import the repository in Vercel (framework preset Next.js, no settings needed).

Not the Studio's Web engine: the Studio's Web scaffold is Vite, so `/setup-engine`, `/smoke-check`
and the test commands that assume Vite do not apply as they are.

Before going public: the ingredient icons come from a sheet marked "designed by freepik.com"
(`ships: false` in provenance) — credit Freepik or buy the licence first.

The five newer games (`pizza_rush`, `pumo_kart`, `slice_defender`, `chef_pumo`, `veggie_vs_pizza`) were written directly in `src/games/` from `design/pumo-games-next-five.md`; they have no prototype.

## Catalog as of 2026-12-10 (12 games, all 3D with Three.js)

`pumocman` (engine `src/games/pumocman3d`), `pumopolis` (`pumopolis3d`), `slice_defender`
(`slice_defender3d`), `veggie_vs_pizza` (`veggie_vs_pizza3d`), `pumo_pizzaiolo`, `pumo_delivery`,
`pumo_tycoon`, `torre_pizza`, `pumo_salta`, `pizza_bolos`, `pumo_futbol`, `pumo_golf`.

- The 2D engines stay in `src/games/` (`pumocman` still draws `/` and `/ranking`); their routes now
  mount the 3D engines.
- Unlisted but still reachable by URL: `pizza_rush`, `pumo_kart`, `chef_pumo` (removed from
  `src/lib/games.ts` as repeats).
- Brand rule: Pumo is the 3D star and the PUMO emblem shows on the title and during play.
- Most games expose a test hook with `?debug=1` (and a few `?scene=`/`?day=` jumps); remove or gate
  them before a public launch if you do not want them.
- Designs: `design/pumo-games-next-five.md` sections 6-15.
