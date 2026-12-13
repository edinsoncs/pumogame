export const collection = [
  ['parejas','Parejas','Memoria','puzzle','Destapa dos cartas y encuentra las seis parejas.','purple_hero','#802adc'],
  ['tres','Tres en raya','Estrategia','strategy','Eres PUMO. Une tres fichas en línea antes que Brócoli.','broccoli','#00826e'],
  ['pedidos','Pedidos','Memoria','puzzle','Mira qué ingredientes se iluminan y repite el orden.','carrot','#de4724'],
  ['mosaico','Mosaico','Puzle','puzzle','Toca una pieza junto al hueco para reconstruir la pizza.','pizza_whole_top','#3264d8'],
  ['hornos','Hornos','Lógica','strategy','Enciende todos los hornos. Cada toque cambia también los vecinos en cruz.','eggplant','#b7246c'],
  ['intruso','El intruso','Observación','puzzle','Encuentra el ingrediente diferente en cada bandeja.','cauliflower','#057aae'],
  ['huerto','Huerto veloz','Reflejos','arcade','Toca los tomates antes de que se escondan. ¡Evita los chiles!','purple_hero','#24863d'],
] as const;
export const rules={pairs:6,peek:850,cpu:480,flash:620,gap:210,sequence:6,rounds:8,harvest:15,period:1450,minimum:850,step:45,scramble:28};
export const art='/games/pumocman/';
export const pizza=art+'pumocman/pizza_entera.webp';
export const pieces=['tomate','queso','champinon','albahaca','pepperoni','chile','cebolla','pimiento_rojo','pimiento_verde','pina'];
