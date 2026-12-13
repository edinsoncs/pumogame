# Game Brief: PumocMan

## In your words
instala primero para un serie de juegos primero crearemos un juego con https://github.com/donchitos/claude-code-game-studios PacMan ( PumocMan pero comiendo pizzas algo entrentenido con sonidos especiales para ninos y adultos

After play: mas entendible, para ipad, mobile first, para todo los dispositivos

After play: en mobile saquemos esos controles, mas simples mas pequenos entiendes. pongamos el logo de pumo cuando haga el login PUMO GAMES asi en blanco animado con pizas, vegetales, como algo animado un intro hermoso

After play: dile que en el telefono haga horizontal

After play: usemos este logo, el intro mas hermoso, se ve muy basico, mas hermoso y profesional usa un buen ui/ux

After play: te envie hagamos con estos assets el home (PUMO_GAMES_Assets zip y su imagen de referencia)

After play: en mobiles asi debe quedar siempre full width (con un diseño vertical de referencia)

After play: tambien en desktop siempre full width responsive

After play: Sí, todo igual (menú, laberinto y demás pantallas al estilo del home)

After play: agreguemos luego esto de tocar para jugar (catálogo PUMO GAMES para PC y móvil, PUMO_GAMES_Catalog_Assets zip)

After play: neutro el fondo rosado mas neutro otro color pongamos a todo

After play: asi debe ser PumocMan (diseño neón de la pantalla de juego)

After play: Sí, neón también (menú de modos, pausa y fin de partida)

After play: esto seria en pumocman el intro explicativo para desktop, tablet y mobile (PUMOCMAN_Assets zip); elegido: agregar ingredientes al juego

After play: en mobile acomodalo muy bien bien organizado y visible para cualquier resolucion

After play: ordenemos bien que se vea entendible y limpio (intro en PC)

After play: Sí, agrándala (columna de ingredientes)

After play: pongamos mas el juego, limpiar, todo, pongamos todo en localstorage, cuando sumas puntos en ranking debe tomar foto y mostrar asi de todo las personas que jugaron y luego con eso generar un ranking con su foto y descargarlo entiendes para ninos o jovenes o adultos

After play: igual mas efectos especiales y usemos esto para lograr comer entiendes, pero crealo en 3d algo especial cuando comes efectos especiales mejoremos todo ese juego de pumocman (16 imágenes de ingredientes)

After play: que mas mejorarias recuerda que se entienda.... y mas efectos especiales en el juego

After play: estas notificaciones, acomodemops, ahora optimia todo imagenes comprimelo para que pese menos, todo subiremos a prod para ir probando

**Pitch:** Pumo, un chef glotón con gorro, corre por laberintos de una pizzería comiéndose todas las porciones de pizza mientras escapa de verduras gruñonas, hasta que una pizza gigante lo pone picante y ahora él las persigue. *(inferred (strong))*

**Genre:** maze chase

**Controls:** Flechas o WASD para moverse (el giro se guarda y se hace en la próxima abertura), cruz en pantalla o deslizar el dedo en celular y tablet, P pausa, M silencio, 1/2 en el título elige dificultad. *(guessed)*

**Question:** ¿Es divertido para niños y adultos perseguir pizzas por un laberinto esquivando monstruos, con sonidos graciosos? *(inferred (strong))*

**Hooks:** Las pizzas (no puntos), las verduras gruñonas como enemigos y un paquete de sonidos graciosos sintetizados (ñam, eructo, boing, pedorreta, risitas) que hacen reír a niños y adultos. *(inferred (strong))*

**Intent:**

## Look and references
- Look: 2D plano y colorido, vista cenital de una pizzería: suelo a cuadros rojo y crema, paredes de masa dorada con borde tostado; Pumo es un chef morado redondito con gorro blanco y bigote; cada verdura (brócoli, zanahoria, berenjena, coliflor) tiene su propia silueta, ojos enojados y patitas. Ninguna figura es emoji ni círculo liso. *(guessed)*
- References: el género maze-chase en general (porciones a recoger, potenciador que invierte la persecución, vidas). Laberintos, personajes, sonidos y música propios. *(guessed)*
- View: 2D · Camera: cenital fija, laberinto completo en pantalla. *(guessed)*

## First minute
*(guessed)* El título muestra a Pumo y las cuatro verduras con sus nombres; Enter (o tocar) empieza. Pumo arranca en el primer laberinto, más rápido que las verduras; las verduras salen de la cocina de a una cada pocos segundos. Cada porción suena "ñam" con tono que sube; a los ~30 s el jugador come una pizza gigante, suena un eructo, las verduras se ponen pálidas y tiemblan, y Pumo se las come con un "boing" y puntos dobles.

## Challenge
*(guessed)* Desde el segundo 10 las cuatro verduras están fuera y cada una persigue distinto (directa, emboscada adelante, errante, tímida). Perder una vida cuesta las porciones de racha y devuelve a todos al inicio. Cada nivel (3 laberintos distintos, luego se repiten más rápido) sube la velocidad de las verduras y acorta la pizza gigante. Modo Peques: verduras más lentas y 5 vidas.

## Core loop
- Recorrer el laberinto comiendo porciones → puntos y sonidos.
- Esquivar verduras; comer pizza gigante → perseguirlas por puntos dobles.
- Vaciar el laberinto → siguiente nivel más rápido.

## Goal & fail state
- Limpiar los 3 laberintos y conseguir el récord más alto; se pierde al quedarse sin vidas (3 en Normal, 5 en Peques). *(guessed)*

## Features
- [x] Pumo con giro guardado y movimiento por casillas en 3 laberintos originales
- [x] Porciones de pizza y pizzas gigantes que invierten la persecución
- [x] Cuatro verduras con siluetas y comportamientos distintos
- [x] Sonidos graciosos sintetizados y musiquita propia
- [x] Vidas, niveles, récord guardado y dificultad Peques/Normal
- [x] Controles táctiles: flechitas pequeñas y discretas, deslizar, botones de pausa y sonido
- [x] Pantalla adaptable: en teléfono se juega en horizontal (pantalla animada "Gira tu teléfono" si está vertical); iPad vertical u horizontal; PC
- [x] Portada con "Cómo jugar" ilustrado y avisos grandes durante el juego
- [x] Home con los assets de PUMO GAMES: fondo, emblema, wordmark, cinco personajes y pizzas que entran volando y flotan sobre un anillo de luz, destellos amarillos, botón "Toca o pulsa Enter para jugar" con brillo y transición circular al menú; siempre a pantalla completa en teléfono, iPad y computadora, con la composición vertical del diseño para teléfono. Todo el juego usa el mismo estilo: fondo PUMO, tarjetas blancas, botones rojos, laberinto rojo y rosa, y los personajes y pizzas del pack dentro del juego
- [x] Catálogo PUMO GAMES entre el home y el juego: banner destacado, filtros por género, buscador y 7 portadas; PumocMan se juega, los demás dicen "muy pronto"; en teléfono y iPad vertical, tarjetas en dos columnas y barra inferior. Fondo gris neutro en todo
- [x] Pantalla de juego neón: barra superior PUMO GAMES (Inicio, Juegos, Ranking, Premios, nivel con progreso, monedas pizza, perfil), corazones, NIVEL, PUNTAJE y pizzas comidas; laberinto de tubos azules brillantes, bolitas doradas y porciones de pizza brillantes como poder; control grande y botón de pizza que da turbo (Espacio en teclado). El menú de modos, la pausa y el fin de partida usan el mismo estilo neón
- [x] Ingredientes y pizzas por armar: cada pizza pide 4 de los 16 ingredientes; aparecen de a uno en el laberinto y desaparecen si no los comes; el panel "Tu pizza" muestra los que tienes; completarla da puntos extra. Intro explicativo con tu diseño (cómo jugar, ingredientes, modo y JUGAR) para PC, tablet y teléfono vertical
- [x] Ranking con foto: al terminar con puntos, foto opcional (cámara o una foto del teléfono), nombre y grupo (Niños, Jóvenes, Adultos); lista de todos los que jugaron en el dispositivo, por grupo, y descarga como imagen. Todo (récord, monedas, modo, sonido, jugador, ranking) se guarda en localStorage
- [x] Pantalla de juego más grande y limpia: una sola barra arriba, laberinto más grande, controles de teclado en PC y control táctil en pantallas táctiles
- [x] Ingredientes 3D en el laberinto en lugar de bolitas, y efectos al comer: chispas del color del ingrediente, anillos, Pumo que traga, ingrediente que vuela a "Tu pizza", pizza gigante girando con confeti y destello, onda expansiva con la pizza picante, sacudida de pantalla y combos
- [x] Los ingredientes del camino cuentan para la pizza: cada pizza pide 3 de cada uno de sus 4 ingredientes; los que necesitas brillan en el laberinto y los demás se atenúan; "Tu pizza" muestra cuántos llevas y los pone sobre la pizza; el ingrediente grande con luz completa uno de golpe. Cuenta 3-2-1 ¡YA!, aviso rojo cuando una verdura está cerca, aura de fuego con la pizza picante, estela con turbo

## Avoid
- Nada que recree un juego existente: ni su laberinto, ni sus personajes, ni sus sonidos.

## Out of scope
- Multijugador, tienda, editor de niveles, más de 3 laberintos.

## Build order
1. Laberinto, Pumo, porciones, verduras que persiguen, vidas y game over.
2. Pizza gigante, sonidos, niveles, dificultad, táctil.

---
**Kill condition:** si a un niño de 6 años y a un adulto no les da risa ningún sonido en 5 minutos. *(guessed)*

**Who it's for / what they feel:** familias jugando juntas; risa y tensión ligera.

**Games you love / don't:** "PacMan (PumocMan pero comiendo pizzas)": el género maze-chase, no su laberinto, personajes ni sonidos.

After play (2026-12-10): "todos los juegos deben estar en la misma plataforma" — PumoPolis (juego de tablero de pizzerías, ver `pumopolis/brief.md`) se juega desde la tarjeta del catálogo y vuelve al catálogo; va en el mismo dist y zip.
