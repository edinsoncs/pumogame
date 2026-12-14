import { collection } from '@/games/club/config';
// The PUMO GAMES catalog: every game, its route and its cover. Shared by the home, the catalog and
// the "muy pronto" pages.

/** One game in the catalog. `ready` games have their own route under /juegos. */
export type Game = {
  id: string;
  title: string;
  genre: string;
  icon: IconName;
  tags: string[];
  btn: string;
  kind: 'play' | 'inst';
  ready?: boolean;
  club?: boolean;
  /** Cover file extension when it is not webp. */
  coverExt?: string;
  wide?: boolean;
  blurb: string;
};

/** 24×24 SVG paths for the catalog's icons. */
export const ICON = {
  pad: 'M7 7h10a5 5 0 0 1 4.9 6l-.8 4a3 3 0 0 1-5.2 1.3L14 16h-4l-1.9 2.3A3 3 0 0 1 2.9 17l-.8-4A5 5 0 0 1 7 7zm0 3v1.5H5.5v2H7V15h2v-1.5h1.5v-2H9V10zm9 .2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm2.5 2.3a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z',
  home: 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z',
  lib: 'M4 4h3v16H4zm5 0h3v16H9zm5.2 1.2l2.9-.8 4.1 15.4-2.9.8z',
  upd: 'M12 4a8 8 0 0 1 7.4 5H22l-3.5 4L15 9h2.2A5.5 5.5 0 0 0 6.6 10.4L4.2 9.6A8 8 0 0 1 12 4zm7.8 10.4A8 8 0 0 1 4.6 15H2l3.5-4L9 15H6.8a5.5 5.5 0 0 0 10.6-1.4z',
  find: 'M10.5 3a7.5 7.5 0 0 1 6 12l4.2 4.2-1.8 1.8-4.2-4.2A7.5 7.5 0 1 1 10.5 3zm0 2.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  bell: 'M12 3a6 6 0 0 1 6 6v4l2 3v1H4v-1l2-3V9a6 6 0 0 1 6-6zm-2.5 15h5a2.5 2.5 0 0 1-5 0z',
  user: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 9.5c4 0 7 2 7 4.5V20H5v-2c0-2.5 3-4.5 7-4.5z',
  menu: 'M4 6h16v2.4H4zm0 4.8h16v2.4H4zm0 4.8h16V18H4z',
  play: 'M7 4.5v15l12.5-7.5z',
  inst: 'M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3zM4 17h2v2h12v-2h2v4H4z',
  grid: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
  gift: 'M12 6.5C11 3 6.5 3.5 7.6 6H3v5h1v9h16v-9h1V6h-4.6C17.5 3.5 13 3 12 6.5zM11 9v3H5V9zm2 0h6v3h-6zm-7 5h5v4H6zm7 0h5v4h-5z',
  rook: 'M5 3h3v2h2V3h4v2h2V3h3v6l-2 2v6h2v4H5v-4h2v-6L5 9z',
  flag: 'M5 3h2v18H5zm3 1h11l-2 4 2 4H8zm2 2v2h2V6zm2 2v2h2V8zm-2 2v2h2v-2zm4-4v2h2V6z',
  puzzle: 'M10 3a2.5 2.5 0 0 1 2.5 2.5V6H17v4.5h.5a2.5 2.5 0 0 1 0 5H17V20H4v-4.5h1.5a2 2 0 0 0 0-4H4V6h3.5v-.5A2.5 2.5 0 0 1 10 3z',
  swords: 'M4 3l7 7-1.5 1.5L3 5V3zm16 0v2l-9.5 9.5 2 2-1.5 1.5-1.6-1.6L6 19.8 4.2 18l3.4-3.4L6 13l1.5-1.5 2 2L19 3zm-5 11.5l1.5-1.5 2 2 .5-.5 1.5 1.5-1 1 2.5 2.5-1.8 1.8-2.5-2.5-1 1-1.5-1.5.5-.5z',
  trophy: 'M7 3h10v2h3v3a4 4 0 0 1-4 4h-.5A5 5 0 0 1 13 14.9V17h3v3H8v-3h3v-2.1A5 5 0 0 1 8.5 12H8a4 4 0 0 1-4-4V5h3zM6 7v1a2 2 0 0 0 2 2V7zm12 0v3a2 2 0 0 0 2-2V7z',
  star: 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z',
} as const;
export type IconName = keyof typeof ICON;

/** The catalog, in the order of the PUMO GAMES pack. */
export const GAMES: Game[] = [
  { id: 'pumocman', title: 'PumocMan', genre: 'Arcade / Laberinto', icon: 'pad', tags: ['arcade'], btn: 'Jugar', kind: 'play', ready: true, blurb: 'Come pizza por el laberinto y esquiva a las verduras.' },
  { id: 'pumopolis', title: 'PumoPolis', genre: 'Tablero / Estrategia', icon: 'rook', tags: ['strategy'], btn: 'Jugar', kind: 'play', ready: true, blurb: 'Compra pizzerías, construye casitas y pon el símbolo PUMO.' },
  { id: 'slice_defender', title: 'Slice Defender', genre: 'Defensa / Acción', icon: 'rook', tags: ['action', 'strategy'], btn: 'Jugar', kind: 'play', ready: true, blurb: 'Defiende la pizzería de las verduras.' },
  { id: 'pumo_pizzaiolo', title: 'Pumo Pizzaiolo 3D', genre: 'Cocina 3D / Simulación', icon: 'puzzle', tags: ['puzzle'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Amasa, hornea en leña y sirve la pizza perfecta en 3D.' },
  { id: 'pumo_delivery', title: 'Pumo Delivery 3D', genre: 'Reparto 3D / Conducción', icon: 'flag', tags: ['racing'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Reparte pizzas calientes en moto por la ciudad en 3D.' },
  { id: 'pumo_tycoon', title: 'Pumo Pizzería Tycoon', genre: 'Gestión / Estrategia', icon: 'rook', tags: ['strategy'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Dirige tu pizzería PUMO y conviértela en una cadena.' },
  { id: 'torre_pizza', title: 'Torre de Pizza', genre: 'Física / Habilidad', icon: 'puzzle', tags: ['puzzle'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Apila ingredientes y construye la torre más alta.' },
  { id: 'pumo_salta', title: 'Pumo Salta', genre: 'Plataformas 3D', icon: 'pad', tags: ['arcade', 'action'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Salta por islas de pizza y junta los emblemas PUMO.' },
  { id: 'pumo_volley', title: 'PUMO Pizza Beach Volley 3D', genre: 'Deporte / Puntería', icon: 'pad', tags: ['arcade'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Recibe y remata contra PUMO en la playa de Palma. Gana el primero que consiga cinco puntos.' },
  { id: 'pumo_curling', title: 'PUMO Pizza Curling 3D', genre: 'Deporte / Puntería', icon: 'pad', tags: ['arcade'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Desliza cinco pizzas sobre el hielo. Calcula la fuerza y empuja las demás hacia el centro.' },
  { id: 'pumo_disco', title: 'PUMO Pizza Disco 3D', genre: 'Deporte / Puntería', icon: 'pad', tags: ['arcade'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Lanza diez pizzas en primera persona y acierta en las dianas móviles de PUMO.' },
  { id: 'pizza_bolos', title: 'Pizza Bolos', genre: 'Deporte / Puntería', icon: 'pad', tags: ['arcade'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Lanza la bola de masa y tumba a las verduras.' },
  { id: 'pumo_penaltis', title: 'PUMO Penaltis', genre: 'Deporte / Arcade', icon: 'flag', tags: ['action', 'arcade'], btn: 'Jugar', kind: 'play', ready: true, blurb: 'Chuta y defiende la portería en una tanda de cinco rondas.' },
  { id: 'pumo_parque_acuatico', title: 'PUMO Parque Acuático', genre: 'Deporte / Arcade', icon: 'flag', tags: ['racing', 'arcade'], btn: 'Jugar', kind: 'play', ready: true, blurb: 'Corre por el tobogán, recoge estrellas y gana a Brócoli.' },
  { id: 'pumo_futbol', title: 'Pumo Fútbol', genre: 'Deporte / Acción', icon: 'swords', tags: ['action'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Fútbol 3 contra 3: Pumo y sus amigos contra las verduras.' },
  { id: 'pumo_golf', title: 'Pumo Golf', genre: 'Deporte / Puzzle', icon: 'flag', tags: ['puzzle'], btn: 'Jugar', kind: 'play', ready: true, coverExt: 'jpg', blurb: 'Minigolf de 18 hoyos por Ciudad Pizza.' },
  ...collection.map<Game>(([key,title,genre,tag,blurb])=>({
    id:'pumo_'+key,title:'PUMO '+title,genre,tags:[tag],blurb,
    icon:tag==='strategy'?'rook':tag==='arcade'?'pad':'puzzle',kind:'play',btn:'Jugar',ready:true,club:true
  })),
  { id: 'veggie_vs_pizza', title: 'Veggie vs Pizza', genre: 'Batalla / Acción', icon: 'swords', tags: ['action'], btn: 'Jugar', kind: 'play', ready: true, wide: true, blurb: 'La gran batalla entre verduras y pizzas.' },
];

/** Catalog filter chips: [tag, label, icon]. */
export const FILTERS: [string, string, IconName][] = [
  ['all', 'Todos', 'pad'], ['arcade', 'Arcade', 'pad'], ['strategy', 'Estrategia', 'rook'],
  ['racing', 'Carreras', 'flag'], ['puzzle', 'Puzzle', 'puzzle'], ['action', 'Acción', 'swords'],
];

/** Covers live under public/games/pumocman/catalog; PumocMan's file is still named pumoman. */
const coverId = (id: string) => (id === 'pumocman' ? 'pumoman' : id);
export const cover = (id: string, size: 'desktop' | 'mobile') =>
  `/games/pumocman/catalog/${size}/${coverId(id)}.${GAMES.find(g => g.id === id)?.coverExt ?? 'webp'}`;
export const gameHref = (id: string) => `/juegos/${id}`;
