<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# PumoPolis — brief

**Question:** ¿Es divertido para niños y adultos un juego de tablero corto donde Pumo y las verduras
compran pizzerías por la ciudad, les ponen toppings y cobran cuando otros caen en ellas?

**Pitch:** Un juego de tablero de la ciudad de las pizzas, con los personajes de PumocMan. Tiras el dado,
das vueltas por 24 casillas, compras pizzerías de seis barrios-ingrediente y cobras a quien caiga en
ellas. Es corto (8–20 rondas), se juega con una mano en el móvil y gana quien tenga más al final.

**Players:** 1 humano (Pumo) contra 1–3 verduras (Brócoli, Zanahoria, Berenjena, Coliflor), cada una
manejada por la compu o por un amigo en el mismo dispositivo.

**Rules (original, not a reskin of any existing board game):**
- 24 casillas en un anillo de 7×7: 18 pizzerías (6 barrios de 3: Queso, Tomate, Champiñón,
  Albahaca, Piña, Pepperoni), 2 "Sorpresa del chef" y 4 esquinas: Horno de salida (bono al pasar),
  Plaza del Parque (descanso), Fiesta de pizza (cada jugador te regala monedas), Atasco de delivery
  (pierdes un turno).
- Pizzería libre: la puedes comprar. Ajena: pagas su precio de visita. Tuya: construyes casitas y, al final,
  el símbolo PUMO (3 niveles), y cobra más.
- Las 3 del mismo barrio: cobras el doble.
- 12 cartas de Sorpresa del chef: premios, pagos, moverse, cumpleaños, topping gratis.
- Fin: al acabar las rondas, o cuando alguien no puede pagar. Gana quien tenga más
  monedas + valor de sus pizzerías. Sin eliminación larga.

After play (2026-12-10): "en vez casa roja el símbolo de PUMO" — en tu pizzería construyes casitas (techo de pizza, paredes de tu color); la última mejora pone el símbolo PUMO, que es la que más cobra.

**Feel:** brillante, alegre, claro para niños: precios en monedas sobre cada casilla, la casilla del
dueño se enmarca con su color y su cara, toppings como puntos rojos, carta de la compra en el centro.

**Tech:** HTML + CSS + JS en un solo `index.html`, sin librerías, offline. Tuning en `config.js`;
dado, cartas y mazo con `rng()` sembrado; efectos con `fxRand`. Guardado en `localStorage`
(`pumopolis.save`): partida en curso (en cada cambio de turno), ajustes, partidas y victorias.

**Assets:** copias de los WebP de `prototypes/pumocman/assets` (personajes, ingredientes, portada).
Los íconos de ingredientes vienen de una hoja marcada Freepik: `ships: false` hasta resolver la licencia.

**Platform:** vive en `prototypes/pumocman/pumopolis/`, dentro de la plataforma PUMO GAMES: la tarjeta
PumoPolis del catálogo dice "Jugar ahora" y abre este juego; la flecha ← y "Más juegos" vuelven al
catálogo. Viaja en el mismo `dist/` y el mismo zip de itch.io que PumocMan.

**Not in this build:** intercambio entre jugadores, subastas, música.
