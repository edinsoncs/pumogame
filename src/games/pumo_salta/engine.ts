// @ts-nocheck -- 3D game engine, typed loosely on purpose (same as the other PUMO GAMES engines).
// Pumo Salta: a Three.js 3D platformer. Pumo runs, jumps, double-jumps and ¡Plof!s across floating
// pizza islands. 10 hand-built levels + the Rey Coliflor boss. Every model is built in code.
import {score as submitScore} from '@/lib/scores';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG } from './config';

const HOME = '/games/pumocman/home/';
const ICON = id => `/games/pumocman/pumocman/ingredients/${id}.webp`;
const TAU = Math.PI * 2;
const STEP = 1 / 120;      // fixed physics step
const STEP_UP = 0.32;      // ledges this low are walked over
const PRAD = 0.42, PH = 1.15; // Pumo's collision cylinder

/** Sky and light palettes. */
const THEMES = {
  day: { top: '#3fa9f5', bot: '#ffe9c9', fog: '#ffdcb8', sea: '#ffb27a', key: '#fff1d6', ki: 2.7, hs: '#cfe8ff', hg: '#c98a5a', hi: 1.25 },
  mint: { top: '#2f9be0', bot: '#d9fff0', fog: '#c9f2e4', sea: '#8fd9c4', key: '#fff6e0', ki: 2.7, hs: '#d8f4ff', hg: '#8fb98a', hi: 1.25 },
  sunset: { top: '#ff7d4f', bot: '#ffe0a3', fog: '#ffc293', sea: '#ff8a5c', key: '#ffd9a8', ki: 2.5, hs: '#ffd0b0', hg: '#a85a4a', hi: 1.15 },
  pink: { top: '#c86bff', bot: '#ffe3c9', fog: '#f5c4e0', sea: '#ff9ad5', key: '#fff0e0', ki: 2.5, hs: '#ffd9f2', hg: '#a86a9a', hi: 1.2 },
  oven: { top: '#4a0f24', bot: '#ff8a3c', fog: '#b8402c', sea: '#e3371e', key: '#ffc890', ki: 2.4, hs: '#ffb080', hg: '#7a2018', hi: 1.1 },
  night: { top: '#150638', bot: '#5f1fc2', fog: '#2c1466', sea: '#3a1a8a', key: '#cdbfff', ki: 2.0, hs: '#9d86ff', hg: '#2a1650', hi: 1.25, stars: true },
};

/**
 * The levels. Each is drawn with a cursor that walks forward: every piece is placed `gap` units
 * after the previous one and `dy` higher; turn() changes the heading by 90° steps.
 */
const LEVELS = [
  { name: 'Primeros saltitos', theme: 'day', make: b => b
    .isl(4).tip('Mueve a Pumo y recoge los ingredientes.').coins(4, -0.1, 0.7)
    .isl(3, 1.3).arc(3, 1.1).tip('¡Pulsa Saltar para cruzar los huecos!').ring(6, 1.7)
    .box(6, 3.6, 1.3, 0.7).arc(3, 1.3).coins(4)
    .isl(3.4, 1.4, 0.6).flag(-0.3, -2.3).tip('¡Bandera PUMO! Si te caes, vuelves aquí.').block(0.35, 1.8, 1.8, 1.8, 1.4).emb().back()
    .turn(90)
    .isl(2.9, 1.5).arc(3, 1.2).veg('broc', -0.55, 0.55).tip('¡Salta encima de las verduras gruñonas!')
    .box(7, 3.4, 1.4).coins(5).side(2, 0, -4.7, 0.6).emb().ring(5, 1.2).back()
    .turn(-90)
    .isl(3, 1.6, 0.8).flag(0, 2, true).tip('En el aire, pulsa Saltar otra vez: ¡doble salto!').coins(3)
    .isl(2.7, 2.6).embArc(3.1).arc(4, 1.6)
    .isl(4, 1.4, 0.5).ring(8, 2.6).goal(0.35) },

  { name: 'Pepperonis voladores', theme: 'mint', make: b => b
    .isl(3.4).coins(4, -0.2, 0.7)
    .pep(1.7, 1.4, 0, { lat: 2.4, per: 4.4 }).tip('Los pepperonis se mueven. ¡Espera tu momento!')
    .isl(2.7, 1.4, 0.4).ring(6, 1.6).veg('broc', -0.5, 0.5, 0.8).flag(0.2, -1.9)
    .pep(1.7, 1.5, 0, { fwd: 6, per: 5.6 }).emb(1.9, 0, 2.5)
    .isl(2.8, 1.5).coins(4).heart(0, 1.6)
    .turn(-90)
    .pep(1.6, 1.5, 0, { up: 3.6, per: 5.4 }).tip('¡Un ascensor de pepperoni!')
    .isl(2.7, 1.4).ring(6, 1.6).veg('broc', -0.5, 0.5)
    .pep(1.5, 1.7, 0, { lat: 2.8, per: 4 })
    .pep(1.5, 1.7, 0.5, { lat: 2.8, per: 4, ph: 0.5 })
    .isl(3, 1.7, 0.3).flag(0, -2.1).coins(3).side(1.7, 0, 6, 1.5).emb().back()
    .turn(90)
    .pep(1.7, 1.4, 0, { orbit: 3, per: 6.5 }).tip('¡Este da vueltas!')
    .isl(3.8, 1.4).crate(-0.45, 2, 'emb').tip('En el aire pulsa ¡Plof! para romper las cajas.').ring(6, 2.4).goal(0.4) },

  { name: 'Cintas de corteza', theme: 'sunset', make: b => b
    .isl(3.2).coins(3, 0, 0.7)
    .conv(8, 3.2, 1.2, 0, 3).tip('Las cintas te empujan.').coins(6, -0.8, 0.6).emb(0.75, 0, 2.5)
    .isl(2.5, 1.4).veg('broc', -0.5, 0.5).ring(5, 1.5)
    .conv(8, 3.2, 1.4, 0, -3.5).coins(6, -0.7, 0.7)
    .isl(2.7, 1.4, 0.5).flag(0, -1.9).crate(0, 1.5, 'emb')
    .turn(90)
    .pad(1.5, 0).tip('¡Los champiñones te lanzan muy alto!')
    .isl(2.7, 1.8, 3.4).ring(6, 1.6).heart()
    .conv(7, 2.8, 1.4, 0, 4).coins(5)
    .conv(7, 2.8, 0.9, 0, -4).coins(5)
    .isl(2.9, 1.4).flag(0.3, 2, true).veg('carrot', -0.5, 0.5).padOn(0, -2).side(1.7, 0, -6.3, 3.6).emb().ring(5, 1).back()
    .turn(-90)
    .box(5, 2.6, 1.6, -1).coins(4)
    .pep(1.6, 1.5, 0, { fwd: 5, per: 5 })
    .isl(3.6, 1.5).ring(8, 2.3).goal(0.4) },

  { name: 'Toboganes de queso', theme: 'day', make: b => b
    .isl(3).coins(3, 0, 0.7)
    .slide(10, 3.4, 0, 4).tip('¡Tobogán de queso! Déjate llevar.').coins(7, -0.8, 0.9).side(1.8, 0.1, 4.4, -0.2).emb().ring(4, 1).back()
    .isl(3.2, 0).ring(6, 2).veg('broc', -0.2, 0.6, 1)
    .turn(90)
    .slide(8, 3.2, 1.4, 3).coins(6, -0.8, 0.9)
    .isl(3, 2.4, -0.5).arc(4, 1).flag(0.2, -2.1).veg('broc', -0.4, 0.6, 0.6)
    .pep(1.6, 1.5, 0, { up: 4, per: 5.6 })
    .isl(2.5, 1.4).coins(3).heart(0, -1.5)
    .slide(12, 3.2, 0.4, 5).coins(9, -0.85, 0.9)
    .isl(3.2, 3.2, -1).embArc(1.6).flag(0.2, 2.2, true).ring(6, 2)
    .turn(-90)
    .slide(7, 3, 1.4, 2.5).coins(5, -0.8, 0.9)
    .isl(2.4, 2.6).arc(3, 1).veg('carrot', -0.4, 0.4)
    .pad(1.4, 0).emb(0, 0, 4.4)
    .isl(3.6, 1.9, 3.2).ring(8, 2.3).goal(0.4) },

  { name: 'Galletas crujientes', theme: 'pink', make: b => b
    .isl(3.2).crate(0.2, 1.6, 'coins').tip('En el aire pulsa ¡Plof! para romper las cajas.').coins(3, -0.1, 0.6, -0.8)
    .crack(2.6, 2.6, 1.1).tip('¡Las galletas se rompen! No te pares.').coin()
    .crack(2.6, 2.6, 0.9).coin()
    .crack(2.6, 2.6, 0.9, 0.4).coin().emb(0, 0, 3)
    .isl(2.7, 1.1, 0.3).veg('carrot', -0.5, 0.5).flag(0, -1.9)
    .turn(-90)
    .crack(2.3, 2.3, 1.4, 0.6).coin()
    .crack(2.3, 2.3, 1.4, 0.6).coin()
    .crack(2.3, 2.3, 1.4, 0.6).coin()
    .isl(2.9, 1.3, 0.4).crate(0.1, 1.5, 'emb').coins(3, -0.5, 0.5, -1).heart(-0.5, 1.2)
    .box(8, 2.8, 1.5).veg('carrot', -0.7, 0.7).coins(6)
    .turn(90)
    .isl(2.5, 1.7).flag(0, 1.7, true).side(1.4, 0, -4.9, 0.9).emb().back()
    .pep(1.5, 1.5, 0, { lat: 2.5, per: 4.2 })
    .crack(2.3, 2.3, 1.5).coin()
    .crack(2.3, 2.3, 1.5, 0.4).coin()
    .isl(3.2, 1.4).veg('egg', -0.4, 0.4).tip('La berenjena es dura: ¡dos pisotones o un Plof!').ring(6, 2.2)
    .crack(2.3, 2.3, 1.5, 0.5).coin()
    .isl(3.6, 1.5, 0.4).ring(8, 2.3).goal(0.4) },

  { name: 'Horno picante', theme: 'oven', make: b => b
    .isl(3.2).coins(3, 0, 0.7)
    .box(10, 3.2, 1.3).jet(-0.45, 0, 0).jet(0.35, 0, 0.5).tip('¡Fuego! Pasa cuando se apague.').coins(6, -0.8, 0.8, 1).emb(-0.05, 0, 2.6)
    .isl(2.7, 1.5, 0.5).veg('egg', -0.4, 0.4).flag(0, -1.9)
    .turn(90)
    .conv(9, 3.2, 1.4, 0, 3).jet(-0.35, -0.8, 0).jet(0.3, 0.8, 0.45).coins(5, -0.8, 0.8).side(1.6, 0, 4.4, 0.8).emb().back()
    .isl(2.5, 1.5).ring(5, 1.5).heart()
    .pep(1.6, 1.5, 0, { lat: 2.8, per: 4.4 })
    .box(7, 2.8, 1.5, 0.6).jet(0.1, 0, 0.2).veg('broc', -0.85, -0.35).coins(3, 0.5, 0.9)
    .turn(-90)
    .isl(2.9, 1.5).flag(0, 2, true).crate(0, -1.5, 'emb')
    .conv(8, 2.8, 1.4, 0, -3.5).jet(0, 0, 0).coins(5)
    .pad(1.4, 0)
    .isl(2.7, 1.9, 3.2).veg('carrot', -0.5, 0.5).ring(5, 1.6)
    .pep(1.6, 1.5, 0, { fwd: 6, per: 5.4 })
    .isl(3.6, 1.5).ring(8, 2.3).goal(0.4) },

  { name: 'Torre de mozzarella', theme: 'mint', make: b => b
    .isl(3.2).coins(3, 0, 0.7)
    .box(4.5, 2.8, 1.3, 1.2).coins(3)
    .turn(90).box(4.5, 2.8, 1.3, 1.2).coins(3).block(0.5, 0, 1.6, 1.6, 1.5).emb().back()
    .turn(-90).isl(2.4, 1.5, 1.2).flag(0, 1.6).veg('broc', -0.5, 0.5)
    .pep(1.6, 1.5, 0, { up: 4.2, per: 5.6 }).emb(0, 0, 6.6)
    .turn(90).isl(2.4, 1.4).ring(5, 1.5)
    .pad(1.4, 0)
    .isl(2.6, 1.8, 3.4).flag(0, 1.8, true).veg('carrot', -0.5, 0.5)
    .turn(-90).crack(2.3, 2.3, 1.4, 1).coin()
    .crack(2.3, 2.3, 1.4, 1).coin()
    .isl(2.4, 1.3, 1).veg('egg', -0.3, 0.3).heart(0, 1.5)
    .turn(90).pep(1.5, 1.5, 0.4, { lat: 2.5, per: 4.2 })
    .pep(1.5, 1.6, 0.4, { up: 3.6, per: 5.2 })
    .isl(2.6, 1.4).flag(0, 1.8).padOn(0, -1.5).side(1.6, 0, -5.6, 3.8).emb().ring(4, 0.9).back()
    .turn(-90).box(6, 2.6, 1.5, 1.2).jet(0, 0, 0).coins(2, -0.8, -0.5).coins(2, 0.5, 0.8)
    .pad(1.3, 0)
    .isl(3.6, 1.9, 3.5).ring(8, 2.3).goal(0.4) },

  { name: 'Noche de aceitunas', theme: 'night', make: b => b
    .isl(3.2).coins(3, 0, 0.7)
    .pep(1.6, 1.4, 0, { orbit: 2.8, per: 6 }).side(1.5, 0, 7.6, 0.6).emb().back()
    .isl(2.5, 1.4).veg('carrot', -0.5, 0.5).flag(0, -1.8)
    .turn(-90)
    .crack(2.3, 2.3, 1.4, 0.5).coin()
    .crack(2.3, 2.3, 1.5, 0.5).coin()
    .crack(2.3, 2.3, 1.5, 0.5).coin()
    .isl(1.5, 1.4).coin()
    .pep(1.5, 1.5, 0, { fwd: 7, per: 6 }).emb(2.3, 0, 2.5)
    .isl(2.7, 1.5).flag(0, 1.9, true).veg('egg', -0.4, 0.4).heart(0.6, -1.2)
    .turn(90)
    .pep(1.6, 1.4, 0, { orbit: 3.2, per: 6.5, ph: 0.5 })
    .pep(1.4, 1.6, 0.4, { lat: 2.5, per: 3.8 })
    .isl(2.5, 1.5).crate(0, 1.3, 'emb').coins(3, -0.5, 0.5, -1)
    .slide(9, 3, 0.3, 3.5).coins(7, -0.8, 0.9)
    .isl(2.7, 2.6, -0.5).arc(3, 1).flag(0, -1.9).veg('carrot', -0.4, 0.5)
    .crack(2.3, 2.3, 1.5, 0.3).coin()
    .crack(2.3, 2.3, 1.5, 0.3).coin()
    .isl(1.5, 1.4).coin()
    .pep(1.5, 1.5, 0, { up: 3.2, per: 5 })
    .isl(3.6, 1.4).ring(8, 2.3).goal(0.4) },

  { name: 'La gran cinta', theme: 'oven', make: b => b
    .isl(3).coins(3, 0, 0.7)
    .conv(12, 3, 1.2, 0, -4).jet(-0.4, 0.7, 0).jet(0.1, -0.7, 0.35).jet(0.6, 0.6, 0.7).coins(7, -0.8, 0.8)
    .isl(2.5, 1.5, 0.4).veg('egg', -0.4, 0.4).flag(0, -1.8)
    .turn(90)
    .conv(6, 2.6, 1.5, 0, 4.5).coins(4).emb(0.8, 0, 2.6)
    .conv(6, 2.6, 1.6, 0.6, 4.5).coins(4)
    .conv(6, 2.6, 1.6, 0.6, -4).jet(0, 0, 0.2)
    .isl(2.6, 1.5).flag(0, 1.9, true).veg('carrot', -0.5, 0.5).heart(0, -1.4)
    .turn(-90)
    .slide(8, 3, 0.3, 3).coins(6, -0.8, 0.9)
    .slide(8, 3, 2.6, 3).arc(3, 1).coins(6, -0.8, 0.9).side(1.6, 0.3, -4.3, -0.4).emb().back()
    .isl(2.8, 2.6, -0.5).arc(3, 1).flag(0, -2).veg('broc', -0.4, 0.5, 0.7).veg('broc', -0.5, 0.4, -0.7)
    .turn(-90)
    .pep(1.5, 1.5, 0, { fwd: 6, per: 5 })
    .conv(8, 2.6, 1.5, 0, -4.5).jet(-0.3, 0, 0).jet(0.4, 0, 0.5).coins(3, -0.1, 0.25)
    .pad(1.3, 0).emb(0, 0, 4.5)
    .isl(2.6, 1.9, 3.3).veg('egg', -0.4, 0.4)
    .crack(2.3, 2.3, 1.5).coin()
    .crack(2.3, 2.3, 1.5).coin()
    .isl(3.6, 1.5).ring(8, 2.3).goal(0.4) },

  { name: 'Camino al castillo', theme: 'pink', make: b => b
    .isl(3).coins(3, 0, 0.7)
    .pep(1.5, 1.5, 0, { lat: 2.8, per: 3.8 })
    .crack(2.3, 2.3, 1.5, 0.3).coin()
    .crack(2.3, 2.3, 1.5, 0.3).coin().emb(0, 0, 3)
    .isl(2.5, 1.5).veg('carrot', -0.5, 0.5, 0.6).veg('broc', -0.5, 0.5, -0.7).flag(0.5, -1.7)
    .turn(90)
    .conv(8, 2.6, 1.5, 0, -4).jet(-0.3, 0, 0).jet(0.4, 0, 0.5).coins(3, -0.05, 0.2)
    .pad(1.3, 0)
    .isl(2.4, 1.9, 3.3).veg('egg', -0.3, 0.3)
    .pep(1.5, 1.5, 0, { orbit: 3, per: 5.6 })
    .isl(2.5, 1.4).flag(0, 1.8, true).heart().side(1.5, 0, -5, 1.4).crate(0, 0, 'emb').back()
    .turn(-90)
    .slide(9, 3, 0.3, 3.5).coins(7, -0.8, 0.9)
    .crack(2.4, 2.4, 2.6, -0.4).arc(3, 1)
    .crack(2.4, 2.4, 1.5).coin()
    .isl(2.6, 1.5).flag(0, -1.9).veg('carrot', -0.5, 0.5)
    .turn(-90)
    .pep(1.5, 1.5, 0, { up: 3.6, per: 5 })
    .isl(1.6, 1.4).coin()
    .pep(1.5, 1.6, 0, { fwd: 6, per: 5 }).emb(1.9, 0, 2.6)
    .box(7, 2.6, 1.5).jet(-0.4, 0, 0).jet(0.4, 0, 0.5).veg('egg', -0.1, 0.1).coins(2, -0.9, -0.7)
    .turn(90)
    .isl(2.4, 1.6).flag(0, 1.7, true).ring(5, 1.5)
    .pep(1.4, 1.5, 0.5, { lat: 2.6, per: 3.6 })
    .crack(2.2, 2.2, 1.5, 0.6).coin()
    .crack(2.2, 2.2, 1.5, 0.5).coin()
    .isl(3.8, 1.5, 0.4).ring(8, 2.5).goal(0.4) },

  { name: 'El Rey Coliflor', theme: 'night', boss: true, make: b => b
    .isl(10.5).tip('¡Salta las ondas! Cuando el Rey se maree, písale la cabeza.')
    .block(0, 8.2, 1.8, 1.8, 1.4).emb().back()
    .block(0, -8.2, 1.8, 1.8, 1.4).emb().back()
    .block(0.78, 0, 1.8, 1.8, 1.4).emb().back()
    .ring(12, 6.5).heart(-0.6, 3).heart(-0.6, -3).boss() },
];
const TITLE_LEVEL = { name: '', theme: 'day', make: b => b
  .isl(4).ring(8, 2.6).flag(-0.2, -2.4).veg('broc', -0.1, 0.1, 2.2)
  .pep(1.5, 1.6, 0.6, { lat: 2, per: 5 }).isl(2.6, 1.5, 0.6).goal(0) };

const MARKUP = `
<div class="stage"></div>
<div class="vign"></div>

<section class="scr title on" data-s="title">
  <button class="corner games" data-nav="/juegos" aria-label="Volver a PUMO GAMES">← PUMO</button>
  <button class="corner mute" data-a="mute" aria-label="Sonido">\uE699</button>
  <div class="tpanel">
    <img class="emb" src="${HOME}emblem.webp" alt="PUMO">
    <h1 class="logo">Pumo <b>Salta</b></h1>
    <p class="tag">¡Corre, salta y hazte con los emblemas dorados!</p>
    <div class="modes" role="group" aria-label="Modo de juego">
      <button class="chip" data-mode="peques">\uE691 Peques</button>
      <button class="chip" data-mode="normal">\uE68C Normal</button>
    </div>
    <button class="btn go big" data-a="play">\uE675 Jugar</button>
    <div class="row2">
      <button class="btn gold" data-a="levels">\uE665 Niveles</button>
      <button class="btn ghost" data-a="help">¿Cómo se juega?</button>
    </div>
    <p class="best"></p>
  </div>
</section>

<section class="scr help" data-s="help">
  <div class="hwrap">
    <h2>¿Cómo se juega?</h2>
    <ol class="steps">
      <li><div class="pic"><span class="joy-ic"><i></i></span><img src="${HOME}purple_hero.webp" alt=""></div><p><b>Muévete</b> con el joystick (o las flechas / WASD).</p></li>
      <li><div class="pic"><img class="hop" src="${HOME}purple_hero.webp" alt=""><span class="big-emo">\uE609\uE609</span></div><p><b>Saltar:</b> mantén para saltar más alto. En el aire, ¡otra vez para el doble salto!</p></li>
      <li><div class="pic"><img class="hop" src="${HOME}purple_hero.webp" alt=""><img class="under" src="${HOME}broccoli.webp" alt=""></div><p><b>Pisa</b> a las verduras gruñonas. ¡No las toques de lado!</p></li>
      <li><div class="pic"><span class="big-emo">\uE605</span><span class="crate-ic">PUMO</span></div><p><b>¡Plof!</b> En el aire, cae con fuerza para romper cajas.</p></li>
      <li><div class="pic"><img src="${HOME}emblem.webp" alt=""><img src="${HOME}emblem.webp" alt=""><img src="${HOME}emblem.webp" alt=""></div><p>Busca los <b>3 emblemas dorados</b> de cada nivel y llega a la gran porción.</p></li>
    </ol>
    <p class="keys">Teclado: <b>Espacio</b> saltar · <b>Mayús / X</b> ¡Plof! · <b>Q E</b> girar cámara · <b>Esc</b> pausa</p>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
      <button class="btn go" data-a="play">¡A saltar!</button>
    </div>
  </div>
</section>

<section class="scr select" data-s="select">
  <div class="swrap">
    <h2>Niveles</h2>
    <p class="stotal"></p>
    <div class="grid"></div>
    <div class="row">
      <button class="btn ghost" data-a="home">← Volver</button>
    </div>
  </div>
</section>

<section class="scr game" data-s="game">
  <header class="hud">
    <button class="hbtn" data-a="pause" aria-label="Pausa">\uE671</button>
    <div class="hpill embs"><img class="lg" src="${HOME}emblem.webp" alt="PUMO"><span class="e3"><i></i><i></i><i></i></span></div>
    <div class="hpill ing"><img src="${ICON('pepperoni')}" alt=""><b class="coins">0</b></div>
    <div class="hpill hearts"></div>
    <div class="hpill clock">0:00</div>
    <button class="hbtn mute" data-a="mute" aria-label="Sonido">\uE699</button>
  </header>
  <div class="bossbar"><span>Rey Coliflor</span><div class="pips"></div></div>
  <div class="tip"></div>
  <div class="banner"></div>
  <div class="joy"><div class="jbase"><div class="jknob"></div></div></div>
  <button class="tbtn bpound" aria-label="Plof">¡Plof!<small>\uE605</small></button>
  <button class="tbtn bjump" aria-label="Saltar">Saltar</button>
</section>

<div class="modal"><div class="card"></div></div>
<div class="fx"></div>
<div class="flash"></div>
`;

/**
 * Mounts Pumo Salta into root. nav.go(path) leaves for another route.
 * Returns a cleanup that stops the loop, timers, listeners, sound and WebGL and empties root.
 */
export function mount(root, nav, opts) {
  root.innerHTML = MARKUP;
  const offs = [];
  /** addEventListener that the cleanup undoes. */
  const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const timers = new Set();
  /** setTimeout that the cleanup cancels. */
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  let dead = false;

  /** Live tuning values: tune.x reads CONFIG.x.value every time. */
  const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
  const $ = s => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const DEBUG = !!params.get('debug');
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  /** Shortest signed angle from a to b. */
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

  // ---- Randomness: gameplay through rng(); effects through fx() ----
  function makeRng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SEED = (+(params.get('seed') ?? CONFIG.seed)) || 1;
  let rng = makeRng(SEED);
  const fx = makeRng(SEED * 7919 + 13);

  // ---- Save ----
  const KEY = 'pumo.pumo_salta.save';
  let SAVE = { v: 1, muted: false, mode: 'normal', unlocked: 0, lv: {} };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) SAVE = { ...SAVE, ...s, lv: { ...(s.lv || {}) } }; } catch (e) { /* no save */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked: play on */ } }
  const peq = () => SAVE.mode === 'peques';
  const bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
  const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const fmtTime1 = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

  // ---- Sound (synthesized) ----
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type = 'square', v = 0.2, f2 = 0, delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * tune.volume), t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  let noiseBuf = null;
  function noise(d, v, freq, q = 1, type = 'bandpass', delay = 0) {
    if (SAVE.muted || !AC) return; const a = AC;
    if (!noiseBuf) { const n = a.sampleRate; noiseBuf = a.createBuffer(1, n, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = fx() * 2 - 1; }
    const t0 = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(Math.max(0.0002, v * tune.volume), t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(f).connect(g).connect(a.destination); s.start(t0, fx() * 0.5); s.stop(t0 + d + 0.02);
  }
  let coinN = 0, coinAt = 0;
  const sfx = {
    click: () => tone(660, 0.06, 'square', 0.08),
    jump: () => tone(330, 0.16, 'square', 0.09, 660),
    djump: () => { tone(520, 0.14, 'square', 0.09, 1040); noise(0.12, 0.08, 2400, 1, 'highpass'); },
    land: () => noise(0.09, 0.14, 260, 1, 'lowpass'),
    coin: () => { const now = performance.now(); coinN = now - coinAt < 700 ? Math.min(coinN + 1, 9) : 0; coinAt = now; const f = 880 * Math.pow(1.06, coinN); tone(f, 0.05, 'square', 0.07); tone(f * 1.5, 0.12, 'square', 0.07, 0, 0.045); },
    emblem: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.07)); },
    stomp: () => { tone(220, 0.14, 'square', 0.14, 70); noise(0.1, 0.2, 500, 1, 'lowpass'); },
    hurt: () => { tone(300, 0.25, 'sawtooth', 0.14, 110); noise(0.15, 0.18, 900, 1); },
    fall: () => tone(600, 0.55, 'sine', 0.16, 120),
    flag: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.18, 0, i * 0.08)); },
    win: () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.1)); noise(1.0, 0.1, 1500, 0.5, 'bandpass', 0.1); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, 0, i * 0.16)); },
    pound: () => { noise(0.3, 0.45, 160, 1, 'lowpass'); tone(110, 0.25, 'sine', 0.3, 45); },
    whirl: () => tone(900, 0.13, 'sine', 0.08, 300),
    bounce: () => tone(180, 0.3, 'sine', 0.24, 720),
    crumble: () => { noise(0.25, 0.25, 1800, 0.8, 'highpass'); },
    crack: () => noise(0.06, 0.12, 2600, 2),
    crate: () => { noise(0.2, 0.4, 700, 0.8); tone(160, 0.12, 'square', 0.1, 80); },
    bubble: () => { tone(400, 0.5, 'sine', 0.14, 900); tone(600, 0.4, 'sine', 0.1, 1200, 0.15); },
    heart: () => { tone(659, 0.12, 'triangle', 0.18); tone(988, 0.2, 'triangle', 0.18, 0, 0.1); },
    fire: () => noise(0.5, 0.08, 900, 0.6),
    no: () => tone(200, 0.14, 'square', 0.1, 150),
    bossHop: () => { noise(0.35, 0.5, 120, 1, 'lowpass'); tone(80, 0.3, 'sine', 0.35, 40); },
    bossHit: () => { tone(160, 0.4, 'sawtooth', 0.2, 60); noise(0.3, 0.3, 600, 1); [988, 1318].forEach((f, i) => tone(f, 0.18, 'triangle', 0.16, 0, 0.1 + i * 0.08)); },
    dizzy: () => { [880, 784, 880, 784].forEach((f, i) => tone(f, 0.1, 'sine', 0.1, 0, i * 0.1)); },
  };
  function setMuted(m) {
    SAVE.muted = m; persist();
    root.querySelectorAll('.mute').forEach(b => { b.textContent = m ? '\uE69A' : '\uE699'; b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar'); });
  }

  // ---- Elements ----
  const E = {
    stage: $('.stage'), game: $('.game'), coins: $('.coins'), clock: $('.clock'), hearts: $('.hearts'), e3: [...root.querySelectorAll('.e3 i')],
    tip: $('.tip'), banner: $('.banner'), modal: $('.modal'), card: $('.card'), fxl: $('.fx'), flash: $('.flash'), best: $('.best'),
    grid: $('.grid'), stotal: $('.stotal'), joy: $('.joy'), jbase: $('.jbase'), jknob: $('.jknob'), bjump: $('.bjump'), bpound: $('.bpound'),
    bossbar: $('.bossbar'), pips: $('.pips'),
  };
  let screen = 'title';
  function show(name) { screen = name; root.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.dataset.s === name)); root.dataset.scr = name; }

  // =====================================================================================
  // Three.js: renderer, scene, shared resources
  // =====================================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'cv';
  E.stage.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ffdcb8', 34, 95);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.2, 220);

  const disp = [];
  /** Remembers a geometry/material/texture so the cleanup disposes it. */
  const track = o => { disp.push(o); return o; };
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose(); pmrem.dispose();
  track(envRT);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.3;

  /** A CanvasTexture drawn once by draw(ctx, w, h). */
  function canvasTex(w, h, draw, keep = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return keep ? track(t) : t;
  }
  const loader = new THREE.TextureLoader();
  const emblemTex = track(loader.load(HOME + 'emblem.webp')); emblemTex.colorSpace = THREE.SRGBColorSpace; emblemTex.anisotropy = 4;
  const wordTex = track(loader.load(HOME + 'wordmark.webp')); wordTex.colorSpace = THREE.SRGBColorSpace; wordTex.anisotropy = 4;
  const std = (color, roughness = 0.7, extra = {}) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra }));
  const geo = g => track(g);
  /** Mesh with shadows. */
  function mesh(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; }

  // ---- Lights (one shadow caster that follows Pumo) ----
  const hemi = new THREE.HemisphereLight('#cfe8ff', '#c98a5a', 1.25);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff1d6', 2.7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1; key.shadow.camera.far = 70;
  key.shadow.camera.left = -17; key.shadow.camera.right = 17; key.shadow.camera.top = 17; key.shadow.camera.bottom = -17;
  key.shadow.bias = -0.0008; key.shadow.normalBias = 0.04;
  scene.add(key, key.target);

  // ---- Textures ----
  const pizzaTex = [0, 1].map(v => canvasTex(256, 256, (g, w) => {
    const vr = makeRng(40 + v), c = w / 2;
    g.fillStyle = '#d99a4e'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#e8b56a'; g.beginPath(); g.arc(c, c, c - 2, 0, TAU); g.fill();
    g.fillStyle = v ? '#d6402a' : '#cf3a22'; g.beginPath(); g.arc(c, c, c - 20, 0, TAU); g.fill();
    g.fillStyle = v ? '#ffd45e' : '#ffe08a'; g.beginPath(); g.arc(c, c, c - 27, 0, TAU); g.fill();
    for (let i = 0; i < 26; i++) { const a = vr() * TAU, r = Math.sqrt(vr()) * (c - 36); g.fillStyle = `rgba(255,${190 + vr() * 50},${60 + vr() * 60},.55)`; g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 8 + vr() * 14, 6 + vr() * 10, vr() * 3, 0, TAU); g.fill(); }
    const n = v ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + vr(), r = (0.35 + vr() * 0.45) * (c - 40), x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
      if (v) { g.fillStyle = '#b3261e'; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill(); g.fillStyle = '#d2453a'; g.beginPath(); g.arc(x - 3, y - 3, 10, 0, TAU); g.fill(); }
      else { g.fillStyle = '#2f8a2f'; g.beginPath(); g.ellipse(x, y, 13, 7, a, 0, TAU); g.fill(); g.fillStyle = '#e24a35'; g.beginPath(); g.arc(c - Math.cos(a) * r * 0.6, c - Math.sin(a) * r * 0.6, 11, 0, TAU); g.fill(); }
    }
  }));
  const crustTex = canvasTex(128, 128, (g, w, h) => {
    const vr = makeRng(7); g.fillStyle = '#e9b76e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${170 + vr() * 50},${100 + vr() * 40},40,${0.08 + vr() * 0.14})`; g.beginPath(); g.ellipse(vr() * w, vr() * h, 4 + vr() * 14, 3 + vr() * 8, vr() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = '#fff3d0'; g.beginPath(); g.ellipse(vr() * w, vr() * h, 2.6, 1.5, vr() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(160,90,30,.55)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
  const pepTex = canvasTex(128, 128, (g, w) => {
    const vr = makeRng(9), c = w / 2; g.fillStyle = '#9c1f1a'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#c9362c'; g.beginPath(); g.arc(c, c, c - 5, 0, TAU); g.fill();
    for (let i = 0; i < 16; i++) { const a = vr() * TAU, r = Math.sqrt(vr()) * (c - 16); g.fillStyle = vr() > 0.5 ? '#a8241d' : '#e0584a'; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 3 + vr() * 6, 0, TAU); g.fill(); }
  });
  const crackTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#efd29a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c99a55'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#b98a4a'; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.beginPath(); g.arc(30 + x * 34, 30 + y * 34, 5, 0, TAU); g.fill(); }
  });
  const arrowTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#7a3b1e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffcf2e'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(12, 44); g.lineTo(32, 20); g.lineTo(52, 44); g.stroke();
  });
  const crateTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f0e2c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3173e'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#e3173e'; g.font = 'bold 30px "Arial Rounded MT Bold", "Trebuchet MS", PumoIcons, sans-serif'; g.textAlign = 'center'; g.fillText('PUMO', w / 2, h / 2 + 4);
    g.fillStyle = '#5f1fc2'; g.font = 'bold 15px "Trebuchet MS", PumoIcons, sans-serif'; g.fillText('¡PLOF!', w / 2, h / 2 + 26);
  });
  const dotTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const blobTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,8,40,.75)'); gr.addColorStop(0.6, 'rgba(20,8,40,.45)'); gr.addColorStop(1, 'rgba(20,8,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  for (const t of [crustTex, arrowTex]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }

  // ---- Shared geometry and materials ----
  const GEO = {
    disc: geo(new THREE.CylinderGeometry(1, 1, 1, 36)),
    cone: geo(new THREE.ConeGeometry(1, 1, 9)),
    box: geo(new THREE.BoxGeometry(1, 1, 1)),
    plane: geo(new THREE.PlaneGeometry(1, 1)),
    coin: geo(new THREE.CylinderGeometry(0.3, 0.3, 0.09, 16)),
    wedge: geo(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 3)),
    ringG: geo(new THREE.TorusGeometry(0.22, 0.1, 8, 14)),
    ball: geo(new THREE.SphereGeometry(0.27, 12, 10)),
    leaf: geo(new THREE.SphereGeometry(0.3, 10, 6)),
    ico: geo(new THREE.IcosahedronGeometry(1, 1)),
    sph: geo(new THREE.SphereGeometry(1, 16, 12)),
    cyl: geo(new THREE.CylinderGeometry(1, 1, 1, 14)),
    pole: geo(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8)),
    flame: geo(new THREE.ConeGeometry(0.42, 1, 10, 1, true)),
    emb: geo(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 28)),
    cap: geo(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2)),
    wave: geo(new THREE.TorusGeometry(1, 0.1, 8, 48)),
    cloud: geo(new THREE.IcosahedronGeometry(1, 2)),
  };
  const sliceShape = new THREE.Shape(); sliceShape.moveTo(0, -0.9); sliceShape.lineTo(0.62, 0.7); sliceShape.quadraticCurveTo(0, 0.98, -0.62, 0.7); sliceShape.lineTo(0, -0.9);
  GEO.slice = geo(new THREE.ExtrudeGeometry(sliceShape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }));
  GEO.slice.translate(0, 0, -0.11);
  const MAT = {
    crustSide: std('#d9a05b', 0.85), crustDark: std('#b97b3c', 0.9, { flatShading: true }),
    top0: std('#ffffff', 0.7, { map: pizzaTex[0] }), top1: std('#ffffff', 0.7, { map: pizzaTex[1] }),
    crustTop: std('#ffffff', 0.8, { map: crustTex }),
    block: std('#f3d9a4', 0.8, { map: crustTex }),
    pepSide: std('#9c1f1a', 0.55), pepTop: std('#ffffff', 0.5, { map: pepTex }),
    crack: std('#ffffff', 0.9, { map: crackTex }), crackSide: std('#d8b071', 0.9),
    cheese: std('#ffc93c', 0.28, { emissive: '#ff9d00', emissiveIntensity: 0.12 }), cheeseEdge: std('#ffe58a', 0.35),
    convSide: std('#8a4a26', 0.8),
    crate: std('#ffffff', 0.8, { map: crateTex }),
    padStem: std('#f5ead6', 0.7), padCap: std('#e94f37', 0.5), padDot: std('#fff8ec', 0.6),
    gold: std('#ffcf2e', 0.25, { metalness: 0.85, emissive: '#ff9d00', emissiveIntensity: 0.25 }),
    embFace: track(new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true, alphaTest: 0.35 })),
    pole: std('#fff8ec', 0.5), red: std('#e3173e', 0.5), white: std('#ffffff', 0.25), ink: std('#1f1d3a', 0.3),
    flagOff: std('#a9a2ba', 0.8, { side: THREE.DoubleSide }), flagOn: std('#fff8ec', 0.7, { side: THREE.DoubleSide, emissive: '#fff8ec', emissiveIntensity: 0.2 }),
    banner: track(new THREE.MeshBasicMaterial({ map: wordTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })),
    pepCoin: std('#c9362c', 0.5), cheeseCoin: std('#ffcf2e', 0.4), olive: std('#2b2440', 0.3), tomato: std('#e8402a', 0.35), basil: std('#3aa63a', 0.5),
    broc: std('#3f9a3a', 0.8, { flatShading: true }), brocStalk: std('#9bd06a', 0.8), carrot: std('#ff8a1f', 0.7, { flatShading: true }), leafG: std('#3aa63a', 0.7, { flatShading: true }),
    egg: std('#3b1a4f', 0.25), cauli: std('#fff4dc', 0.85, { flatShading: true }),
    fire: track(new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })),
    fireIn: track(new THREE.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })),
    burner: std('#3a2a2a', 0.6, { metalness: 0.4 }),
    wave: track(new THREE.MeshBasicMaterial({ color: '#fff4dc', transparent: true, opacity: 0.9 })),
    cloud: std('#ffffff', 1, { flatShading: true, emissive: '#ffffff', emissiveIntensity: 0.25 }),
    bubble: track(new THREE.MeshPhysicalMaterial({ color: '#bfe9ff', roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1 })),
    blob: track(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })),
    heart: std('#ffd45e', 0.5),
  };

  // =====================================================================================
  // Pumo (the shared PUMO GAMES model, plus little feet)
  // =====================================================================================
  const pumo = new THREE.Group(); scene.add(pumo);
  const pModel = new THREE.Group(); pModel.scale.setScalar(0.6); pumo.add(pModel);
  const PR = 0.78;
  const purple = track(new THREE.MeshPhysicalMaterial({ color: '#8a4dff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#d6b8ff') }));
  const pTilt = new THREE.Group(); pTilt.position.y = PR + 0.2; pModel.add(pTilt);
  const pBody = new THREE.Group(); pTilt.add(pBody);
  const body = mesh(geo(new THREE.SphereGeometry(PR, 40, 28)), purple); pBody.add(body);
  /** Point on Pumo's surface for a direction (x right, y up, z front). */
  const onBody = (x, y, z, k = 1) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(PR * k);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.copy(onBody(sx * 0.36, 0.3, 0.86, 0.9)); e.lookAt(e.position.clone().multiplyScalar(2));
    const ball = mesh(geo(new THREE.SphereGeometry(0.27, 20, 14)), MAT.white, false, false); ball.scale.z = 0.62;
    const pupil = new THREE.Group(); pupil.position.z = 0.15;
    const pp = mesh(geo(new THREE.SphereGeometry(0.13, 14, 10)), MAT.ink, false, false); pp.scale.z = 0.5;
    const hl = new THREE.Mesh(geo(new THREE.SphereGeometry(0.035, 8, 6)), track(new THREE.MeshBasicMaterial({ color: '#ffffff' }))); hl.position.set(0.04, 0.045, 0.055);
    pupil.add(pp, hl); e.add(ball, pupil);
    const brow = mesh(geo(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8)), MAT.ink, false, false); brow.rotation.z = Math.PI / 2; brow.position.set(0, 0.33, 0.06); e.add(brow);
    pBody.add(e); eyes.push({ e, pupil, brow, sx });
  }
  const mouth = new THREE.Group(); mouth.position.copy(onBody(0, -0.2, 1, 0.985)); mouth.lookAt(mouth.position.clone().multiplyScalar(2)); mouth.rotateX(-0.12);
  const mShape = new THREE.Shape(); mShape.moveTo(-0.24, 0); mShape.lineTo(0.24, 0); mShape.absellipse(0, 0, 0.24, 0.22, 0, Math.PI, true);
  const mouthM = new THREE.Mesh(geo(new THREE.ShapeGeometry(mShape, 16)), std('#5a0f2a', 0.5));
  const tongue = new THREE.Mesh(geo(new THREE.CircleGeometry(0.12, 16)), std('#ff6f8f', 0.5)); tongue.position.set(0, -0.15, 0.005); tongue.scale.y = 0.55;
  const teeth = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.3, 0.05)), MAT.white); teeth.position.set(0, -0.02, 0.006);
  mouth.add(mouthM, tongue, teeth); pBody.add(mouth);
  const cheekM = track(new THREE.MeshBasicMaterial({ color: '#ff7bb0', transparent: true, opacity: 0.45, depthWrite: false }));
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(geo(new THREE.CircleGeometry(0.11, 16)), cheekM); c.position.copy(onBody(sx * 0.62, -0.05, 0.72, 1.005)); c.lookAt(c.position.clone().multiplyScalar(2)); pBody.add(c); }
  const scarf = mesh(geo(new THREE.TorusGeometry(0.6, 0.075, 10, 28)), MAT.red); scarf.rotation.x = Math.PI / 2 + 0.12; scarf.position.y = -0.47; pBody.add(scarf);
  const knot = mesh(geo(new THREE.SphereGeometry(0.1, 12, 10)), MAT.red); knot.position.set(0.28, -0.5, 0.55); pBody.add(knot);
  const hatMat = track(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#fff4e0') }));
  const hat = new THREE.Group(); hat.position.y = PR * 0.78; hat.rotation.z = -0.12; pBody.add(hat);
  const hatBand = mesh(geo(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 20)), hatMat); hatBand.position.y = 0.12; hat.add(hatBand);
  const puffG = geo(new THREE.SphereGeometry(0.27, 14, 10));
  [[0, 0.5, 0], [0.22, 0.42, 0.1], [-0.22, 0.42, 0.08], [0.06, 0.44, -0.22], [-0.1, 0.62, -0.05], [0.12, 0.6, 0.12]].forEach(([x, y, z]) => { const p = mesh(puffG, hatMat); p.position.set(x, y, z); hat.add(p); });
  const armG = geo(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12));
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * PR * 0.9, -0.1, 0.1);
    const a = mesh(armG, purple); a.position.set(sx * 0.16, -0.12, 0); a.rotation.z = sx * 0.9; piv.add(a);
    pBody.add(piv); arms.push({ piv, sx });
  }
  const footM = track(new THREE.MeshPhysicalMaterial({ color: '#5f1fc2', roughness: 0.35, clearcoat: 0.8 }));
  const footG = geo(new THREE.SphereGeometry(0.25, 16, 12));
  const feet = [];
  for (const sx of [-1, 1]) { const f = mesh(footG, footM); f.scale.set(1, 0.62, 1.4); pModel.add(f); feet.push({ f, sx }); }
  const bubble = new THREE.Mesh(GEO.sph, MAT.bubble); bubble.visible = false; scene.add(bubble);
  const blob = new THREE.Mesh(GEO.plane, MAT.blob); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 2; scene.add(blob);
  /** Pumo's animation state (render side only). */
  const A = { ph: 0, sq: 1, sqv: 0, flip: 0, blink: 2, armUp: 0, lean: 0, spin: 0, dance: 0 };

  // =====================================================================================
  // Veggies and the boss (models)
  // =====================================================================================
  /** Angry face: two eyes with slanted brows and a frown, centred on +z. */
  function face(s = 1) {
    const f = new THREE.Group();
    for (const sx of [-1, 1]) {
      const eb = new THREE.Mesh(GEO.sph, MAT.white); eb.scale.set(0.15 * s, 0.17 * s, 0.07 * s); eb.position.set(sx * 0.17 * s, 0, 0);
      const pu = new THREE.Mesh(GEO.sph, MAT.ink); pu.scale.set(0.07 * s, 0.08 * s, 0.05 * s); pu.position.set(sx * 0.15 * s, -0.01 * s, 0.05 * s);
      const br = new THREE.Mesh(GEO.box, MAT.ink); br.scale.set(0.24 * s, 0.05 * s, 0.05 * s); br.position.set(sx * 0.17 * s, 0.17 * s, 0.04 * s); br.rotation.z = -sx * 0.45;
      f.add(eb, pu, br);
    }
    const mo = new THREE.Mesh(GEO.box, MAT.ink); mo.scale.set(0.2 * s, 0.045 * s, 0.04 * s); mo.position.set(0, -0.22 * s, 0.02 * s); f.add(mo);
    return f;
  }
  function shadowAll(g) { g.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); return g; }
  /** Builds a veggie model with its feet at y = 0, facing +z. */
  function vegModel(type) {
    const g = new THREE.Group();
    if (type === 'broc') {
      const st = new THREE.Mesh(GEO.cyl, MAT.brocStalk); st.scale.set(0.3, 0.6, 0.3); st.position.y = 0.38; g.add(st);
      [[0, 0.95, 0, 0.42], [0.3, 0.8, 0.1, 0.3], [-0.3, 0.8, 0.1, 0.3], [0.1, 0.85, -0.28, 0.3], [-0.12, 0.82, 0.26, 0.26], [0, 1.2, 0, 0.26]].forEach(([x, y, z, r]) => { const b = new THREE.Mesh(GEO.ico, MAT.broc); b.scale.setScalar(r); b.position.set(x, y, z); g.add(b); });
      const f = face(0.8); f.position.set(0, 0.42, 0.3); g.add(f);
    } else if (type === 'carrot') {
      const c = new THREE.Mesh(GEO.cone, MAT.carrot); c.scale.set(0.45, 1.25, 0.45); c.rotation.x = Math.PI; c.position.y = 0.7; g.add(c);
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(GEO.cone, MAT.leafG); l.scale.set(0.12, 0.5, 0.12); l.position.set((i - 1) * 0.16, 1.5, 0); l.rotation.z = -(i - 1) * 0.5; g.add(l); }
      const f = face(0.8); f.position.set(0, 0.98, 0.36); g.add(f);
    } else {
      const b = new THREE.Mesh(GEO.sph, MAT.egg); b.scale.set(0.78, 0.95, 0.78); b.position.y = 0.95; g.add(b);
      const cap = new THREE.Mesh(GEO.cone, MAT.leafG); cap.scale.set(0.55, 0.4, 0.55); cap.position.y = 1.85; g.add(cap);
      const stem = new THREE.Mesh(GEO.cyl, MAT.leafG); stem.scale.set(0.09, 0.3, 0.09); stem.position.y = 2.1; g.add(stem);
      const f = face(1.2); f.position.set(0, 1.1, 0.72); g.add(f);
    }
    for (const sx of [-1, 1]) { const ft = new THREE.Mesh(GEO.sph, MAT.ink); ft.scale.set(0.16, 0.1, 0.22); ft.position.set(sx * 0.2, 0.09, 0.05); g.add(ft); }
    return shadowAll(g);
  }
  const VEG = { broc: { r: 0.55, h: 1.25, hp: 1, sp: 1 }, carrot: { r: 0.45, h: 1.4, hp: 1, sp: 1.5 }, egg: { r: 0.8, h: 1.95, hp: 2, sp: 0.6 } };
  /** The Rey Coliflor model: feet at y = 0, about 3 tall. */
  function bossModel() {
    const g = new THREE.Group(), head = new THREE.Group(); g.add(head);
    const vr = makeRng(77);
    const core = new THREE.Mesh(GEO.ico, MAT.cauli); core.scale.set(1.5, 1.35, 1.5); core.position.y = 1.6; head.add(core);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU * 2.1, y = 1.3 + (i % 4) * 0.42, r = 1.2 - Math.abs(y - 1.9) * 0.35; const b = new THREE.Mesh(GEO.ico, MAT.cauli); b.scale.setScalar(0.5 + vr() * 0.2); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.95 - 0.1); head.add(b); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.45; if (Math.abs(angDiff(a, Math.PI / 2)) < 0.5) continue; const l = new THREE.Mesh(GEO.leaf, MAT.leafG); l.scale.set(2.2, 3.4, 1.2); l.position.set(Math.cos(a) * 1.5, 0.95, Math.sin(a) * 1.5); l.rotation.y = -a + Math.PI / 2; l.rotation.x = 0.35; g.add(l); }
    const f = face(2.6); f.position.set(0, 1.55, 1.52); head.add(f);
    const crown = new THREE.Group(); crown.position.y = 3.0; head.add(crown);
    const band = new THREE.Mesh(GEO.cyl, MAT.gold); band.scale.set(0.7, 0.3, 0.7); crown.add(band);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const sp = new THREE.Mesh(GEO.cone, MAT.gold); sp.scale.set(0.16, 0.45, 0.16); sp.position.set(Math.cos(a) * 0.6, 0.35, Math.sin(a) * 0.6); crown.add(sp); }
    for (const sx of [-1, 1]) { const ft = new THREE.Mesh(GEO.sph, MAT.ink); ft.scale.set(0.45, 0.25, 0.6); ft.position.set(sx * 0.7, 0.22, 0.3); g.add(ft); }
    g.userData.head = head;
    return shadowAll(g);
  }

  // =====================================================================================
  // Level builder
  // =====================================================================================
  /** Top surface height of a solid at (x, z). */
  function topAt(s, x, z) {
    if (!s.gx && !s.gz) return s.y;
    return s.y + s.gx * clamp(x - s.x, -s.hx, s.hx) + s.gz * clamp(z - s.z, -s.hz, s.hz);
  }
  const botOf = s => s.y - s.h - (s.drop ? s.drop / 2 : 0);
  /** Is (x, z) over the solid's footprint grown by m? */
  function inside(s, x, z, m = 0) {
    const dx = x - s.x, dz = z - s.z;
    if (s.shape === 'disc') { const r = s.r + m; return r > 0 && dx * dx + dz * dz <= r * r; }
    return Math.abs(dx) <= s.hx + m && Math.abs(dz) <= s.hz + m;
  }
  /** Horizontal distance from (x, z) to the solid's footprint (0 when over it). */
  function footDist(s, x, z) {
    const dx = x - s.x, dz = z - s.z;
    if (s.shape === 'disc') return Math.max(0, Math.hypot(dx, dz) - s.r);
    return Math.hypot(Math.max(0, Math.abs(dx) - s.hx), Math.max(0, Math.abs(dz) - s.hz));
  }

  /** Runs a level definition and returns its plain data (solids, items, route). */
  function build(def) {
    const L = { name: def.name, theme: def.theme, isBoss: !!def.boss, solids: [], coins: [], embs: [], flags: [], vegs: [], jets: [], hearts: [], route: [], goal: null, boss: null };
    let px = 0, pz = 0, py = 0, a = 0, cur = null, main = null, gapInfo = null;
    const dirOf = an => [-Math.sin(an), -Math.cos(an)];
    const add = (s, isMain) => { s.a = a; L.solids.push(s); if (isMain) { s.ri = L.route.length; L.route.push(s); main = s; } cur = s; return s; };
    /** Advances the cursor over a piece of the given length; returns its centre. */
    const piece = (len, gap, dy) => {
      const [dx, dz] = dirOf(a), y0 = py; py += dy;
      const sx = px + dx * gap, sz = pz + dz * gap;
      gapInfo = { x0: px, z0: pz, y0, x1: sx, z1: sz, y1: py };
      px = sx + dx * len; pz = sz + dz * len;
      return [sx + dx * len / 2, sz + dz * len / 2];
    };
    const boxDims = (len, wid) => Math.abs(Math.cos(a)) > 0.5 ? { hx: wid / 2, hz: len / 2 } : { hx: len / 2, hz: wid / 2 };
    const b = {
      /** Turns the heading; the next piece leaves from the side of the last one. */
      turn(deg) {
        a += deg * Math.PI / 180;
        if (main) {
          const [dx, dz] = dirOf(a), m = main, v = m.mv;
          let cx = m.x, cz = m.z, e = m.shape === 'disc' ? m.r : Math.abs(dx) * m.hx + Math.abs(dz) * m.hz;
          if (v && v.type === 'orbit') { cx = m.bx; cz = m.bz; e += v.R; }
          else if (v && v.fwd) { cx = m.bx + v.ax; cz = m.bz + v.az; }
          else if (v) { cx = m.bx + v.ax / 2; cz = m.bz + v.az / 2; }
          else if (m.shape === 'box' && m.len) { const [ox, oz] = dirOf(m.a); cx += ox * (m.hl - m.wid / 2); cz += oz * (m.hl - m.wid / 2); }
          px = cx + dx * e; pz = cz + dz * e;
        }
        return b;
      },
      isl(r, gap = 0, dy = 0) { const c = piece(2 * r, gap, dy); add({ shape: 'disc', kind: 'isl', x: c[0], y: py, z: c[1], r, h: 0.7, hl: r }, true); return b; },
      box(len, wid, gap = 0, dy = 0, o = {}) { const c = piece(len, gap, dy); add({ shape: 'box', kind: 'crust', x: c[0], y: py, z: c[1], ...boxDims(len, wid), h: 0.6, hl: len / 2, len, wid, ...o }, true); return b; },
      conv(len, wid, gap, dy, spd) { b.box(len, wid, gap, dy, { kind: 'conv' }); const [dx, dz] = dirOf(a); cur.surf = [dx * spd, dz * spd]; cur.spd = spd; return b; },
      crack(len, wid, gap = 0, dy = 0) { return b.box(len, wid, gap, dy, { kind: 'crack', h: 0.35, ct: 0, back: 0 }); },
      slide(len, wid, gap, drop) {
        const c = piece(len, gap, 0), [dx, dz] = dirOf(a);
        add({ shape: 'box', kind: 'slide', x: c[0], y: py - drop / 2, z: c[1], ...boxDims(len, wid), h: 0.5, hl: len / 2, len, wid, drop, gx: -drop / len * dx, gz: -drop / len * dz, surf: [dx, dz] }, true);
        py -= drop; return b;
      },
      pep(r, gap, dy, mv) {
        const [dx, dz] = dirOf(a), rx = Math.cos(a), rz = -Math.sin(a), per = mv.per || 5, ph = mv.ph || 0;
        let s;
        if (mv.orbit) {
          const c = piece(2 * (mv.orbit + r), gap, dy);
          s = { bx: c[0], by: py, bz: c[1], mv: { type: 'orbit', R: mv.orbit, per, ph, a0: Math.atan2(-dz, -dx) } };
        } else if (mv.fwd) {
          const y0 = py; py += dy; const sx = px + dx * gap, sz = pz + dz * gap;
          gapInfo = { x0: px, z0: pz, y0, x1: sx, z1: sz, y1: py };
          s = { bx: sx + dx * r, by: py, bz: sz + dz * r, mv: { type: 'lin', fwd: 1, ax: dx * mv.fwd, ay: 0, az: dz * mv.fwd, per, ph } };
          px = sx + dx * (2 * r + mv.fwd); pz = sz + dz * (2 * r + mv.fwd);
        } else if (mv.lat) {
          const c = piece(2 * r, gap, dy);
          s = { bx: c[0] - rx * mv.lat, by: py, bz: c[1] - rz * mv.lat, mv: { type: 'lin', ax: rx * mv.lat * 2, ay: 0, az: rz * mv.lat * 2, per, ph } };
        } else {
          const c = piece(2 * r, gap, dy);
          s = { bx: c[0], by: py, bz: c[1], mv: { type: 'lin', ax: 0, ay: mv.up, az: 0, per, ph } }; py += mv.up;
        }
        add({ shape: 'disc', kind: 'pep', x: s.bx, y: s.by, z: s.bz, r, h: 0.4, hl: r, dx: 0, dy: 0, dz: 0, ...s }, true);
        return b;
      },
      pad(gap, dy) { const c = piece(1.8, gap, dy); add({ shape: 'disc', kind: 'pad', x: c[0], y: py, z: c[1], r: 0.9, h: 0.5, hl: 0.9, sq: 0 }, true); return b; },
      /** World position on the current piece: f along its length (-1..1), l to the right, h above. */
      at(f = 0, l = 0, h = 0) {
        const s = cur, [dx, dz] = dirOf(s.a), rx = Math.cos(s.a), rz = -Math.sin(s.a);
        const x = (s.bx ?? s.x) + dx * f * s.hl + rx * l, z = (s.bz ?? s.z) + dz * f * s.hl + rz * l;
        return [x, topAt(s, x, z) + h, z];
      },
      side(r, f, l, dy) { cur = main; const p = b.at(f, l); const m = main; add({ shape: 'disc', kind: 'isl', x: p[0], y: p[1] + dy, z: p[2], r, h: 0.6, hl: r }, false); cur.a = m.a; return b; },
      block(f, l, w, d, hgt) { cur = main; const p = b.at(f, l); add({ shape: 'box', kind: 'block', x: p[0], y: p[1] + hgt, z: p[2], hx: w / 2, hz: d / 2, h: hgt, hl: d / 2 }, false); return b; },
      padOn(f, l) { const keep = cur; const p = b.at(f, l); add({ shape: 'disc', kind: 'pad', x: p[0], y: p[1] + 0.45, z: p[2], r: 0.8, h: 0.45, hl: 0.8, sq: 0 }, false); cur = keep; return b; },
      crate(f, l, what = 'coins') {
        const keep = cur, p = b.at(f, l), S = 1.3;
        const s = add({ shape: 'box', kind: 'crate', x: p[0], y: p[1] + S, z: p[2], hx: S / 2, hz: S / 2, h: S, hl: S / 2, what }, false);
        if (what === 'emb') L.embs.push({ x: p[0], y: p[1] + 1.3, z: p[2], crate: s });
        else for (let i = 0; i < 4; i++) L.coins.push({ x: p[0] + (i % 2 ? 0.3 : -0.3), y: p[1] + 0.75, z: p[2] + (i < 2 ? 0.3 : -0.3), crate: s, hidden: true });
        cur = keep; return b;
      },
      back() { cur = main; return b; },
      coin(f = 0, l = 0, h = 0.75) { const p = b.at(f, l, h); L.coins.push({ x: p[0], y: p[1], z: p[2] }); return b; },
      coins(n, f0 = -0.6, f1 = 0.6, l = 0, h = 0.75) { for (let i = 0; i < n; i++) b.coin(n > 1 ? lerp(f0, f1, i / (n - 1)) : (f0 + f1) / 2, l, h); return b; },
      ring(n, rad, h = 0.75) { for (let i = 0; i < n; i++) { const an = i / n * TAU; L.coins.push({ x: cur.x + Math.cos(an) * rad, y: cur.y + h, z: cur.z + Math.sin(an) * rad }); } return b; },
      /** Coins in an arc over the gap that was just crossed. */
      arc(n, h = 1.4) { const g = gapInfo; for (let i = 0; i < n; i++) { const t = (i + 1) / (n + 1); L.coins.push({ x: lerp(g.x0, g.x1, t), y: lerp(g.y0, g.y1, t) + 0.75 + h * 4 * t * (1 - t), z: lerp(g.z0, g.z1, t) }); } return b; },
      emb(f = 0, l = 0, h = 1.2) { const p = b.at(f, l, h); L.embs.push({ x: p[0], y: p[1], z: p[2] }); return b; },
      embArc(h) { const g = gapInfo; L.embs.push({ x: (g.x0 + g.x1) / 2, y: Math.max(g.y0, g.y1) + h, z: (g.z0 + g.z1) / 2 }); return b; },
      flag(f = 0, l = 0, pq = false) { const p = b.at(f, l); L.flags.push({ x: p[0], y: p[1], z: p[2], a: cur.a, peq: pq }); return b; },
      veg(type, f0, f1, l = 0) { const p0 = b.at(f0, l), p1 = b.at(f1, l); L.vegs.push({ type, x0: p0[0], z0: p0[2], x1: p1[0], z1: p1[2], y: p0[1] }); return b; },
      jet(f, l, ph = 0) { const p = b.at(f, l); L.jets.push({ x: p[0], y: p[1], z: p[2], ph, on: cur }); return b; },
      heart(f = 0, l = 0) { const p = b.at(f, l, 0.8); L.hearts.push({ x: p[0], y: p[1], z: p[2] }); return b; },
      tip(text) { cur.tip = text; return b; },
      goal(f = 0) { const p = b.at(f, 0); L.goal = { x: p[0], y: p[1], z: p[2], a: cur.a }; return b; },
      boss() { L.boss = { x: main.x, y: main.y, z: main.z, R: main.r }; return b; },
    };
    def.make(b);
    const s0 = L.route[0];
    L.start = { x: s0.x, y: s0.y, z: s0.z + (L.isBoss ? s0.r * 0.62 : s0.hl * 0.45), a: 0 };
    let minY = 1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const s of L.solids) { const e = s.shape === 'disc' ? s.r : Math.max(s.hx, s.hz); minY = Math.min(minY, botOf(s)); x0 = Math.min(x0, s.x - e); x1 = Math.max(x1, s.x + e); z0 = Math.min(z0, s.z - e); z1 = Math.max(z1, s.z + e); }
    L.minY = minY; L.killY = minY - 12; L.bounds = { x0, x1, z0, z1 };
    return L;
  }

  // =====================================================================================
  // Level objects (meshes for the current level)
  // =====================================================================================
  let L = null, G = null;
  const lvl = new THREE.Group(); scene.add(lvl);
  let lvlDisp = [];
  const own = o => { lvlDisp.push(o); return o; };
  const dummy = new THREE.Object3D();
  let coinMeshes = [], convTex = [], clouds = null, sea = null, skyTex = null, stars = null;
  const waves = [];
  for (let i = 0; i < 5; i++) { const w = new THREE.Mesh(GEO.wave, MAT.wave); w.rotation.x = Math.PI / 2; w.visible = false; scene.add(w); waves.push({ m: w, on: false, x: 0, y: 0, z: 0, r: 0 }); }

  function clearLevel() {
    for (const o of lvlDisp) { try { o.dispose(); } catch (e) { /* gone */ } }
    lvlDisp = []; coinMeshes = []; convTex = [];
    lvl.clear();
    for (const w of waves) { w.on = false; w.m.visible = false; }
    clouds = null; sea = null; stars = null;
  }
  function instanced(g, m, list, fn, cast = true) {
    if (!list.length) return null;
    const im = own(new THREE.InstancedMesh(g, m, list.length));
    list.forEach((it, i) => { fn(dummy, it, i); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.castShadow = cast; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere(); lvl.add(im); return im;
  }
  /** Applies a sky/light palette. */
  function applyTheme(name) {
    const T = THEMES[name];
    if (skyTex) skyTex.dispose();
    skyTex = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T.top); gr.addColorStop(0.75, T.bot); gr.addColorStop(1, T.fog); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
    scene.background = skyTex;
    scene.fog.color.set(T.fog);
    key.color.set(T.key); key.intensity = T.ki; hemi.color.set(T.hs); hemi.groundColor.set(T.hg); hemi.intensity = T.hi;
  }

  /** Builds every mesh of level data Lv into the scene. */
  function buildMeshes(Lv) {
    const T = THEMES[Lv.theme];
    applyTheme(Lv.theme);
    const S = Lv.solids;
    // Static islands (instanced): pizza disc + doughy underside
    const isl = S.filter(s => s.kind === 'isl');
    [0, 1].forEach(v => instanced(GEO.disc, [MAT.crustSide, v ? MAT.top1 : MAT.top0, MAT.crustSide], isl.filter((s, i) => i % 2 === v), (d, s) => { d.position.set(s.x, s.y - s.h / 2, s.z); d.rotation.set(0, s.x * 1.7, 0); d.scale.set(s.r, s.h, s.r); }));
    instanced(GEO.cone, MAT.crustDark, isl, (d, s) => { const hh = s.r * 0.8 + 0.6; d.position.set(s.x, s.y - s.h - hh / 2, s.z); d.rotation.set(Math.PI, s.z, 0); d.scale.set(s.r * 0.93, hh, s.r * 0.93); }, false);
    const boxMats = top => [MAT.crustSide, MAT.crustSide, top, MAT.crustSide, MAT.crustSide, MAT.crustSide];
    instanced(GEO.box, boxMats(MAT.crustTop), S.filter(s => s.kind === 'crust'), (d, s) => { d.position.set(s.x, s.y - s.h / 2, s.z); d.rotation.set(0, 0, 0); d.scale.set(s.hx * 2, s.h, s.hz * 2); });
    instanced(GEO.box, MAT.block, S.filter(s => s.kind === 'block'), (d, s) => { d.position.set(s.x, s.y - s.h / 2, s.z); d.rotation.set(0, 0, 0); d.scale.set(s.hx * 2, s.h, s.hz * 2); });
    instanced(GEO.cone, MAT.crustDark, S.filter(s => s.kind === 'crust' || s.kind === 'conv'), (d, s) => { d.position.set(s.x, s.y - s.h - 0.6, s.z); d.rotation.set(Math.PI, 0, 0); d.scale.set(s.hx * 0.9, 1.2, s.hz * 0.9); }, false);
    // Individual pieces
    for (const s of S) {
      let o = null;
      if (s.kind === 'pep') {
        o = mesh(GEO.disc, [MAT.pepSide, MAT.pepTop, MAT.pepSide]); o.scale.set(s.r, s.h, s.r);
      } else if (s.kind === 'crack') {
        o = mesh(GEO.box, [MAT.crackSide, MAT.crackSide, MAT.crack, MAT.crackSide, MAT.crackSide, MAT.crackSide]); o.scale.set(s.hx * 2, s.h, s.hz * 2);
      } else if (s.kind === 'conv') {
        o = new THREE.Group();
        const base = mesh(GEO.box, MAT.convSide); base.scale.set(s.hx * 2, s.h, s.hz * 2); base.position.y = -0.01; o.add(base);
        const tx = own(arrowTex.clone()); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(s.wid / 1.4)), s.len / 1.4);
        const top = new THREE.Mesh(GEO.plane, own(new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 })));
        top.receiveShadow = true; top.rotation.x = -Math.PI / 2; top.scale.set(s.wid - 0.3, s.len - 0.1, 1);
        const tp = new THREE.Group(); tp.rotation.y = s.a + (s.spd < 0 ? Math.PI : 0); tp.position.y = s.h / 2 + 0.012; tp.add(top); o.add(tp);
        convTex.push({ tx, spd: Math.abs(s.spd) });
      } else if (s.kind === 'slide') {
        o = new THREE.Group(); o.rotation.y = s.a;
        const sl = Math.hypot(s.len, s.drop), pitch = -Math.atan2(s.drop, s.len);
        const tilt = new THREE.Group(); tilt.rotation.x = pitch; o.add(tilt);
        const slab = mesh(GEO.box, MAT.cheese); slab.scale.set(s.wid, 0.4, sl); slab.position.y = -0.2; tilt.add(slab);
        for (const sx of [-1, 1]) { const rail = mesh(GEO.box, MAT.cheeseEdge); rail.scale.set(0.22, 0.3, sl); rail.position.set(sx * (s.wid / 2 - 0.05), 0.12, 0); tilt.add(rail); }
        for (let i = 0; i < 4; i++) { const dr = mesh(GEO.sph, MAT.cheese, false, false); dr.scale.set(0.3, 0.55 + (i % 2) * 0.3, 0.2); dr.position.set((i - 1.5) * s.wid / 4.4, -0.45, -sl / 2 + 0.05); tilt.add(dr); }
      } else if (s.kind === 'pad') {
        o = new THREE.Group();
        const stem = mesh(GEO.cyl, MAT.padStem); stem.scale.set(s.r * 0.5, s.h * 0.7, s.r * 0.5); stem.position.y = -s.h * 0.65; o.add(stem);
        const cap = mesh(GEO.cap, MAT.padCap); cap.scale.set(s.r, s.h * 0.75, s.r); cap.position.y = -s.h * 0.72; o.add(cap);
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const d = new THREE.Mesh(GEO.sph, MAT.padDot); d.scale.set(0.14, 0.05, 0.14); d.position.set(Math.cos(a) * s.r * 0.55, -s.h * 0.2, Math.sin(a) * s.r * 0.55); o.add(d); }
        s.cap = o;
      } else if (s.kind === 'crate') {
        o = mesh(GEO.box, MAT.crate); o.scale.set(s.hx * 2, s.h, s.hz * 2);
      }
      if (o) { o.position.set(s.x, s.y - (s.kind === 'pad' || s.kind === 'slide' ? 0 : s.h / 2), s.z); lvl.add(o); s.obj = o; }
    }
    // Ingredients (five instanced shapes)
    const types = [[GEO.coin, MAT.pepCoin], [GEO.wedge, MAT.cheeseCoin], [GEO.ringG, MAT.olive], [GEO.ball, MAT.tomato], [GEO.leaf, MAT.basil]];
    Lv.coins.forEach((c, i) => { c.t = i % 5; c.got = false; c.pop = 0; c.hidden = !!c.crate; });
    coinMeshes = types.map(([g, m], t) => { const list = Lv.coins.filter(c => c.t === t); const im = instanced(g, m, list, (d, c) => { d.position.set(c.x, c.y, c.z); d.rotation.set(0, 0, 0); d.scale.setScalar(1); }); if (im) im.frustumCulled = false; return { im, list }; });
    // Golden emblems
    for (const e of Lv.embs) {
      const g = new THREE.Group(); const disc = mesh(GEO.emb, MAT.gold, true, false); disc.rotation.x = Math.PI / 2; g.add(disc);
      for (const sz of [-1, 1]) { const f = new THREE.Mesh(GEO.plane, MAT.embFace); f.scale.set(0.95, 0.95, 1); f.position.z = sz * 0.06; if (sz < 0) f.rotation.y = Math.PI; g.add(f); }
      g.position.set(e.x, e.y, e.z); lvl.add(g); e.obj = g; e.got = false; e.hidden = !!e.crate; g.visible = !e.hidden;
    }
    // Checkpoint flags
    Lv.flags = Lv.flags.filter(f => !f.peq || peq());
    for (const f of Lv.flags) {
      const g = new THREE.Group(); g.position.set(f.x, f.y, f.z); g.rotation.y = f.a;
      const pole = mesh(GEO.pole, MAT.pole); pole.position.y = 1.3; g.add(pole);
      const knob = mesh(GEO.ball, MAT.gold); knob.scale.setScalar(0.45); knob.position.y = 2.65; g.add(knob);
      const cloth = new THREE.Group(); cloth.position.set(0.06, 1.0, 0); g.add(cloth);
      const sheet = mesh(GEO.plane, MAT.flagOff); sheet.scale.set(1.1, 0.95, 1); sheet.position.x = 0.55; cloth.add(sheet);
      for (const sz of [-1, 1]) { const em = new THREE.Mesh(GEO.plane, MAT.embFace); em.scale.set(0.72, 0.72, 1); em.position.set(0.55, 0, sz * 0.012); if (sz < 0) em.rotation.y = Math.PI; cloth.add(em); }
      f.sheet = sheet;
      const base = mesh(GEO.cyl, MAT.red); base.scale.set(0.3, 0.16, 0.3); base.position.y = 0.08; g.add(base);
      lvl.add(g); f.obj = g; f.cloth = cloth; f.on = false; f.rise = 0;
    }
    // Goal: PUMO arch + the big golden slice
    if (Lv.goal) {
      const q = Lv.goal, g = new THREE.Group(); g.position.set(q.x, q.y, q.z); g.rotation.y = q.a;
      for (const sx of [-1, 1]) { const post = mesh(GEO.cyl, MAT.red); post.scale.set(0.16, 3.4, 0.16); post.position.set(sx * 1.9, 1.7, -0.9); g.add(post); const kn = mesh(GEO.ball, MAT.gold); kn.scale.setScalar(0.8); kn.position.set(sx * 1.9, 3.5, -0.9); g.add(kn); }
      const board = mesh(GEO.box, MAT.pole); board.scale.set(4, 1.1, 0.12); board.position.set(0, 2.9, -0.9); g.add(board);
      for (const sz of [-1, 1]) { const w = new THREE.Mesh(GEO.plane, MAT.banner); w.scale.set(3.4, 0.9, 1); w.position.set(0, 2.9, -0.9 + sz * 0.07); if (sz < 0) w.rotation.y = Math.PI; g.add(w); }
      const ped = mesh(GEO.cyl, MAT.pole); ped.scale.set(0.7, 0.3, 0.7); ped.position.y = 0.15; g.add(ped);
      const slice = mesh(GEO.slice, MAT.gold); slice.position.y = 1.5; slice.scale.setScalar(0.9); g.add(slice);
      const lg = new THREE.Mesh(GEO.plane, MAT.embFace); lg.scale.set(0.55, 0.55, 1); lg.position.set(0, 0.2, 0.17); slice.add(lg);
      const lg2 = lg.clone(); lg2.position.z = -0.17; lg2.rotation.y = Math.PI; slice.add(lg2);
      lvl.add(g); q.obj = g; q.slice = slice;
    }
    // Veggies
    Lv.vegs = Lv.vegs.map(v => { const o = vegModel(v.type); lvl.add(o); const d = Math.hypot(v.x1 - v.x0, v.z1 - v.z0); return { ...v, ...VEG[v.type], hp: VEG[v.type].hp, len: d, t: 0, x: v.x0, z: v.z0, hop: 0, alive: true, sq: 0, hurtT: 0, face: 0, obj: o }; });
    // Fire jets
    for (const j of Lv.jets) {
      const g = new THREE.Group(); g.position.set(j.x, j.y, j.z);
      const ring = mesh(GEO.cyl, MAT.burner, false, true); ring.scale.set(0.55, 0.1, 0.55); ring.position.y = 0.05; g.add(ring);
      const fl = new THREE.Mesh(GEO.flame, MAT.fire); const fi = new THREE.Mesh(GEO.flame, MAT.fireIn); fi.scale.set(0.55, 0.7, 0.55); fi.position.y = -0.12; fl.add(fi); g.add(fl);
      lvl.add(g); j.obj = g; j.fl = fl; j.state = 0;
    }
    // Hearts (pizza slices that heal)
    for (const h of Lv.hearts) { const m = mesh(GEO.slice, MAT.heart); m.scale.setScalar(0.42); m.position.set(h.x, h.y, h.z); const pp = new THREE.Mesh(GEO.coin, MAT.pepCoin); pp.rotation.x = Math.PI / 2; pp.scale.setScalar(0.9); pp.position.set(0, 0.25, 0.15); m.add(pp); lvl.add(m); h.obj = m; h.got = false; }
    // Boss
    if (Lv.boss) { const o = bossModel(); lvl.add(o); Lv.boss.obj = o; }
    // Sea of sauce far below + clouds
    const B = Lv.bounds, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, span = Math.max(B.x1 - B.x0, B.z1 - B.z0) + 60;
    sea = new THREE.Mesh(GEO.plane, own(new THREE.MeshStandardMaterial({ color: T.sea, roughness: 0.6, emissive: T.sea, emissiveIntensity: Lv.theme === 'oven' ? 0.55 : 0.2 })));
    sea.rotation.x = -Math.PI / 2; sea.scale.set(span * 4, span * 4, 1); sea.position.set(cx, Lv.minY - 16, cz); lvl.add(sea);
    const cr = makeRng(Lv.solids.length * 31 + 5), cl = [];
    for (let i = 0; i < 26; i++) { const x = cx + (cr() - 0.5) * span * 1.5, z = cz + (cr() - 0.5) * span * 1.5, y = Lv.minY - 4 - cr() * 9; const n = 3; for (let k = 0; k < n; k++) cl.push({ x: x + (k - 1) * 2.4, y: y + (k === 1 ? 0.7 : 0), z: z + cr() * 1.2, s: 1.8 + cr() * 1.6 }); }
    clouds = instanced(GEO.cloud, MAT.cloud, cl, (d, c) => { d.position.set(c.x, c.y, c.z); d.rotation.set(0, 0, 0); d.scale.set(c.s * 1.5, c.s * 0.75, c.s * 1.1); }, false);
    if (clouds) clouds.receiveShadow = false;
    if (T.stars) {
      const n = 260, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = cr() * TAU, e = 0.08 + cr() * 1.2, R = 150; pos[i * 3] = cx + Math.cos(a) * Math.cos(e) * R; pos[i * 3 + 1] = Math.sin(e) * R; pos[i * 3 + 2] = cz + Math.sin(a) * Math.cos(e) * R; }
      const sg = own(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      stars = new THREE.Points(sg, own(new THREE.PointsMaterial({ color: '#fff6d0', size: 2.2, sizeAttenuation: false, fog: false, map: dotTex, transparent: true, depthWrite: false })));
      stars.frustumCulled = false; lvl.add(stars);
    }
  }

  // =====================================================================================
  // Particles (two point clouds: soft puffs and small confetti/sparks)
  // =====================================================================================
  function makeParts(n, size) {
    const g = geo(new THREE.BufferGeometry()), pos = new Float32Array(n * 3), col = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const m = track(new THREE.PointsMaterial({ size, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
    return { n, pos, col, g, list: Array.from({ length: n }, () => ({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, grav: 0, a: 1 })), next: 0 };
  }
  const PUFF = makeParts(90, 0.75), SPARK = makeParts(220, 0.26);
  const tmpC = new THREE.Color();
  function emit(sys, x, y, z, vx, vy, vz, color, life, grav = 0, alpha = 1) {
    const i = sys.next; sys.next = (i + 1) % sys.n; const p = sys.list[i];
    p.life = p.max = life; p.vx = vx; p.vy = vy; p.vz = vz; p.grav = grav; p.a = alpha;
    sys.pos[i * 3] = x; sys.pos[i * 3 + 1] = y; sys.pos[i * 3 + 2] = z;
    tmpC.set(color); sys.col[i * 4] = tmpC.r; sys.col[i * 4 + 1] = tmpC.g; sys.col[i * 4 + 2] = tmpC.b; sys.col[i * 4 + 3] = alpha;
  }
  function partsUpdate(sys, dt) {
    for (let i = 0; i < sys.n; i++) {
      const p = sys.list[i]; if (p.life <= 0) { if (sys.col[i * 4 + 3] !== 0) sys.col[i * 4 + 3] = 0; continue; }
      p.life -= dt; p.vy -= p.grav * dt;
      sys.pos[i * 3] += p.vx * dt; sys.pos[i * 3 + 1] += p.vy * dt; sys.pos[i * 3 + 2] += p.vz * dt;
      sys.col[i * 4 + 3] = p.life <= 0 ? 0 : p.a * Math.min(1, p.life / p.max * 2);
    }
    sys.g.attributes.position.needsUpdate = true; sys.g.attributes.color.needsUpdate = true;
  }
  /** A ring of dust on the ground. */
  function dust(x, y, z, n = 8, speed = 2.4, color = '#fff4e0') { for (let i = 0; i < n; i++) { const a = i / n * TAU + fx(); emit(PUFF, x + Math.cos(a) * 0.2, y + 0.12, z + Math.sin(a) * 0.2, Math.cos(a) * speed, 0.5 + fx() * 0.8, Math.sin(a) * speed, color, 0.35 + fx() * 0.25, -1, 0.7); } }
  /** A burst of small sparks. */
  function sparks(x, y, z, n, colors, speed = 4, grav = 12, life = 0.7) { for (let i = 0; i < n; i++) { const a = fx() * TAU, u = fx() * 2 - 1, s = Math.sqrt(1 - u * u), v = speed * (0.5 + fx() * 0.7); emit(SPARK, x, y, z, Math.cos(a) * s * v, Math.abs(u) * v + 1.5, Math.sin(a) * s * v, colors[i % colors.length], life * (0.6 + fx() * 0.6), grav); } }
  const CONF = ['#e3173e', '#ffcf2e', '#8a4dff', '#fff8ec', '#3fd08a', '#3fa9f5'];
  function confetti(x, y, z, n = 70) { for (let i = 0; i < n; i++) { const a = fx() * TAU, v = 2 + fx() * 5; emit(SPARK, x, y + 0.5, z, Math.cos(a) * v, 6 + fx() * 7, Math.sin(a) * v, CONF[i % CONF.length], 1.6 + fx() * 1.2, 9); } }

  // ---- DOM floaters ----
  const v3 = new THREE.Vector3();
  function floater(text, x, y, z, cls = '') {
    v3.set(x, y, z).project(camera); if (v3.z > 1) return;
    const r = root.getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text;
    el.style.left = ((v3.x * 0.5 + 0.5) * r.width) + 'px'; el.style.top = ((-v3.y * 0.5 + 0.5) * r.height) + 'px';
    E.fxl.appendChild(el); later(() => el.remove(), 1100);
  }
  let shake = 0;
  function flash(color = '#fff') { E.flash.style.background = color; E.flash.classList.remove('on'); void E.flash.offsetWidth; E.flash.classList.add('on'); }
  let tipTimer = 0;
  function tip(text, secs = 4.5) { E.tip.textContent = text; E.tip.classList.add('on'); clearTimeout(tipTimer); timers.delete(tipTimer); tipTimer = later(() => E.tip.classList.remove('on'), secs * 1000); }
  let banTimer = 0;
  function banner(text) { E.banner.textContent = text; E.banner.classList.remove('on'); void E.banner.offsetWidth; E.banner.classList.add('on'); clearTimeout(banTimer); timers.delete(banTimer); banTimer = later(() => E.banner.classList.remove('on'), 1600); }

  // =====================================================================================
  // Simulation
  // =====================================================================================
  /** Pumo's physics state. Position is his feet. */
  const P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: false, gs: null, coy: 0, buf: 0, jumps: 0, rising: false, pound: 0, pt: 0, yaw: Math.PI, inv: 0, stun: 0, safe: { x: 0, y: 0, z: 0 }, lastRi: 0, lag: 0 };
  const input = { mx: 0, mz: 0, held: false, press: false, pound: false };
  const dbg = { manual: false, god: false, inp: null, bot: false, botIdx: 0 };

  function hud() {
    if (!G) return;
    E.coins.textContent = `${G.coins}/${L.coins.length}`;
    E.hearts.innerHTML = Array.from({ length: G.maxHearts }, (_, i) => `<i class="${i < G.hearts ? '' : 'off'}">\uE655</i>`).join('');
    const had = (SAVE.lv[G.idx] && SAVE.lv[G.idx].emb) || 0;
    E.e3.forEach((el, i) => { el.className = G.emb[i] ? 'on' : (had >> i & 1) ? 'had' : ''; });
    if (L.boss) E.pips.innerHTML = Array.from({ length: L.boss.max }, (_, i) => `<i class="${i < L.boss.hp ? '' : 'off'}"></i>`).join('');
  }
  function placePumo(q) {
    P.x = q.x; P.y = q.y + 0.02; P.z = q.z; P.vx = P.vy = P.vz = 0; P.ground = false; P.gs = null; P.pound = 0; P.stun = 0; P.buf = 0; P.jumps = 0; P.rising = false; P.lastRi = -1;
    P.safe = { x: q.x, y: q.y, z: q.z }; P.yaw = (q.a ?? 0) + Math.PI;
    cam.yaw = q.a ?? 0; cam.snap = true;
  }
  /** Loads level idx and starts playing it. */
  function startLevel(idx) {
    clearLevel();
    rng = makeRng(SEED + idx * 101);
    L = build(LEVELS[idx]); buildMeshes(L);
    const mh = peq() ? tune.peques_hearts : tune.hearts;
    G = { idx, state: 'play', t: 0, st: 0, hearts: mh, maxHearts: mh, coins: 0, emb: [0, 0, 0], cp: { ...L.start }, tipN: 0 };
    if (L.boss) { const B = L.boss; B.max = B.hp = peq() ? tune.peques_boss_hp : tune.boss_hp; B.st = 'idle'; B.t = 2.2; B.hops = 0; B.jy = 0; B.bx = B.x; B.bz = B.z; B.fx = B.x; B.fz = B.z; B.tx = B.x; B.tz = B.z; B.dur = 1; B.yaw = 0; B.flashT = 0; B.sq = 1; }
    placePumo(L.start);
    E.bossbar.classList.toggle('on', !!L.boss);
    E.tip.classList.remove('on'); E.modal.classList.remove('on'); paused = false;
    show('game'); hud(); acc = 0;
    banner(L.isBoss ? '¡El Rey Coliflor!' : `${idx + 1}. ${L.name}`);
  }
  function goTitle() {
    clearLevel(); L = build(TITLE_LEVEL); buildMeshes(L);
    G = { idx: -1, state: 'title', t: 0, st: 0, hearts: 3, maxHearts: 3, coins: 0, emb: [0, 0, 0], cp: { ...L.start } };
    placePumo({ x: L.start.x + 0.8, y: L.start.y, z: L.start.z - 1.2, a: 0 }); P.ground = true; P.yaw = 0.5;
    E.modal.classList.remove('on'); paused = false;
    show('title'); refreshTitle();
  }

  function updateSolids(dt) {
    for (const s of L.solids) {
      if (s.mv) {
        const m = s.mv, ox = s.x, oy = s.y, oz = s.z, u = G.t / m.per + m.ph;
        if (m.type === 'orbit') { const an = m.a0 + u * TAU; s.x = s.bx + Math.cos(an) * m.R; s.z = s.bz + Math.sin(an) * m.R; }
        else { const e = 0.5 - 0.5 * Math.cos(u * TAU); s.x = s.bx + m.ax * e; s.y = s.by + m.ay * e; s.z = s.bz + m.az * e; }
        s.dx = s.x - ox; s.dy = s.y - oy; s.dz = s.z - oz;
      } else if (s.kind === 'crack') {
        if (s.off) { s.back -= dt; if (s.back <= 0 && !(inside(s, P.x, P.z, PRAD) && P.y < s.y + 0.1 && P.y + PH > s.y - s.h)) { s.off = false; s.ct = 0; s.fall = 0; } }
        else if (s.ct > 0) { s.ct -= dt; if (s.ct <= 0) { s.off = true; s.back = tune.crumble_back; s.fall = 0; sfx.crumble(); sparks(s.x, s.y, s.z, 10, ['#efd29a', '#c99a55'], 3, 14, 0.6); } }
      }
      if (s.kind === 'pad' && s.sq > 0) s.sq = Math.max(0, s.sq - dt * 3);
    }
  }
  function pushOut(s) {
    const p = P;
    if (s.shape === 'disc') {
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), min = s.r + PRAD;
      if (d >= min) return; if (d < 1e-4) { p.x = s.x + min; return; }
      p.x = s.x + dx / d * min; p.z = s.z + dz / d * min;
    } else {
      const cx = clamp(p.x, s.x - s.hx, s.x + s.hx), cz = clamp(p.z, s.z - s.hz, s.z + s.hz), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= PRAD * PRAD) return;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * PRAD; p.z = cz + dz / d * PRAD; return; }
      const a1 = p.x - (s.x - s.hx), a2 = s.x + s.hx - p.x, b1 = p.z - (s.z - s.hz), b2 = s.z + s.hz - p.z, m = Math.min(a1, a2, b1, b2);
      if (m === a1) p.x = s.x - s.hx - PRAD; else if (m === a2) p.x = s.x + s.hx + PRAD; else if (m === b1) p.z = s.z - s.hz - PRAD; else p.z = s.z + s.hz + PRAD;
    }
  }
  /** Highest surface under (x, z) that is not above y; -Infinity when there is none. */
  function groundBelow(x, z, y) {
    let gy = -Infinity;
    for (const s of L.solids) { if (s.off || !inside(s, x, z, 0)) continue; const t = topAt(s, x, z); if (t <= y + 0.2 && t > gy) gy = t; }
    return gy;
  }
  function squash(v) { A.sq = v; A.sqv = 0; }

  function hurt(fromX, fromZ) {
    const p = P; if (p.inv > 0 || dbg.god || G.state !== 'play' || (L.boss && L.boss.st === 'dead')) return;
    G.hearts--; p.inv = tune.invuln; p.stun = 0.35; p.pound = 0; p.rising = false;
    let dx = p.x - fromX, dz = p.z - fromZ; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    p.vx = dx * tune.knockback; p.vz = dz * tune.knockback; p.vy = 8; p.ground = false; p.gs = null; p.jumps = 1;
    sfx.hurt(); shake = 0.5; flash('#ff5a6e'); sparks(p.x, p.y + 0.6, p.z, 10, ['#fff', '#ff7b8f'], 4, 10, 0.5); hud();
    if (G.hearts <= 0) outOfHearts();
  }
  function outOfHearts() {
    if (peq()) { G.hearts = G.maxHearts; hud(); tip('¡Ánimo! Vuelves a la bandera con toda la energía.'); respawn(); }
    else { G.state = 'fail'; G.st = 0; sfx.lose(); }
  }
  function respawn() {
    placePumo(G.cp); P.inv = 1.6; flash('#fff'); sfx.bubble();
    for (const s of L.solids) if (s.kind === 'crack') { s.off = false; s.ct = 0; s.fall = 0; }
  }
  function fell() {
    if (G.state !== 'play') return;
    if (L.boss && L.boss.st === 'dead') { respawn(); return; }
    if (peq() || dbg.god) { G.state = 'rescue'; G.st = 0; G.from = { x: P.x, y: P.y, z: P.z }; P.vx = P.vy = P.vz = 0; P.pound = 0; sfx.bubble(); tip('¡Burbuja de rescate!', 2); return; }
    sfx.fall(); G.hearts--; hud(); shake = 0.4;
    if (G.hearts <= 0) { G.state = 'fail'; G.st = 0; sfx.lose(); } else respawn();
  }
  function collectEmb(i) {
    const e = L.embs[i]; if (e.got) return; e.got = true; G.emb[i] = 1; sfx.emblem(); hud();
    sparks(e.x, e.y, e.z, 26, ['#ffcf2e', '#fff6b0', '#ff9d00'], 5, 8, 0.9); floater('¡Emblema PUMO!', e.x, e.y + 0.8, e.z, 'gold');
  }
  function breakCrate(s) {
    s.off = true; if (s.obj) s.obj.visible = false; sfx.crate(); shake = Math.max(shake, 0.35);
    sparks(s.x, s.y - 0.5, s.z, 22, ['#f0e2c8', '#e3173e', '#c9a070'], 5, 14, 0.8);
    if (s.what === 'emb') { const e = L.embs.find(e => e.crate === s); if (e) { e.hidden = false; e.obj.visible = true; e.pop = 1; } }
    else for (const c of L.coins) if (c.crate === s) c.hidden = false;
  }
  function poundLand(gs) {
    const p = P; p.pound = 0; p.lag = 0.12; sfx.pound(); shake = Math.max(shake, 0.45); squash(0.55);
    dust(p.x, p.y, p.z, 14, 5.5);
    if (gs.kind === 'crate') breakCrate(gs);
    for (const v of L.vegs) if (v.alive && Math.hypot(v.x - p.x, v.z - p.z) < tune.pound_radius && Math.abs(v.y - p.y) < 1.6) killVeg(v);
  }
  function killVeg(v) {
    v.alive = false; v.sq = 1; sfx.stomp();
    sparks(v.x, v.y + 0.6, v.z, 12, ['#fff', '#9bd06a', '#ffcf2e'], 4, 10, 0.6); dust(v.x, v.y, v.z, 8, 3);
    floater('¡Toma!', v.x, v.y + 1.6, v.z);
  }

  function playerStep(dt) {
    const p = P, I = input;
    p.inv = Math.max(0, p.inv - dt); p.stun = Math.max(0, p.stun - dt); p.lag = Math.max(0, p.lag - dt);
    // Ride what he stands on
    if (p.ground && p.gs) { const s = p.gs; if (s.mv) { p.x += s.dx; p.y += s.dy; p.z += s.dz; } if (s.surf) { const k = s.kind === 'slide' ? tune.slide_speed : 1; p.x += s.surf[0] * k * dt; p.z += s.surf[1] * k * dt; } }
    if (p.pound === 1) { p.pt -= dt; p.vx = p.vz = p.vy = 0; if (p.pt <= 0) { p.pound = 2; p.vy = -tune.pound_v; } }
    else {
      const sp = p.lag > 0 ? 0 : tune.speed, wx = I.mx * sp, wz = I.mz * sp;
      const acc = (p.ground ? tune.accel_ground : tune.accel_air) * (p.stun > 0 ? 0.12 : p.pound === 2 ? 0.3 : 1) * dt;
      const ddx = wx - p.vx, ddz = wz - p.vz, dl = Math.hypot(ddx, ddz);
      if (dl <= acc) { p.vx = wx; p.vz = wz; } else { p.vx += ddx / dl * acc; p.vz += ddz / dl * acc; }
    }
    // Jump: buffer + coyote + double + variable height
    if (I.press) p.buf = tune.buffer; else p.buf = Math.max(0, p.buf - dt);
    if (p.ground) { p.coy = tune.coyote; p.jumps = 0; } else { p.coy -= dt; if (p.coy <= 0 && p.jumps === 0) p.jumps = 1; }
    if (p.buf > 0 && p.pound === 0 && p.stun <= 0) {
      if (p.ground || (p.coy > 0 && p.jumps === 0)) {
        p.vy = tune.jump_v; p.rising = true; p.jumps = 1; p.buf = 0; p.coy = 0; sfx.jump(); squash(1.3); dust(p.x, p.y, p.z, 6, 2);
      } else if (p.jumps < 2) {
        p.vy = tune.double_v; p.rising = true; p.jumps = 2; p.buf = 0; sfx.djump(); A.flip = 1; squash(1.25);
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; emit(PUFF, p.x + Math.cos(a) * 0.3, p.y + 0.1, p.z + Math.sin(a) * 0.3, Math.cos(a) * 2.5, -1, Math.sin(a) * 2.5, '#ffffff', 0.35, 0, 0.8); }
      }
    }
    if (!I.held && p.rising && p.vy > 0) { p.vy *= tune.jump_cut; p.rising = false; }
    if (p.vy <= 0) p.rising = false;
    if (I.pound && !p.ground && p.pound === 0 && p.stun <= 0) { p.pound = 1; p.pt = tune.pound_hover; p.rising = false; A.spin = 1; sfx.whirl(); }
    // Sideways, then walls
    p.x += p.vx * dt; p.z += p.vz * dt;
    for (const s of L.solids) { if (s.off) continue; if (p.y < topAt(s, p.x, p.z) - STEP_UP && p.y + PH > botOf(s)) pushOut(s); }
    // Down (or up), then floors and ceilings
    const prevY = p.y, was = p.ground, prevGs = p.gs;
    if (p.pound !== 1) { p.vy -= tune.gravity * (p.vy < 0 ? tune.fall_mult : 1) * dt; if (p.pound !== 2 && p.vy < -tune.max_fall) p.vy = -tune.max_fall; }
    p.y += p.vy * dt;
    let gy = -Infinity, gs = null;
    for (const s of L.solids) {
      if (s.off || !inside(s, p.x, p.z, tune.ledge)) continue;
      const t = topAt(s, p.x, p.z);
      if (t <= prevY + STEP_UP) { if (t > gy) { gy = t; gs = s; } }
      else if (p.vy > 0 && inside(s, p.x, p.z, 0)) { const bt = botOf(s); if (prevY + PH <= bt + 0.06 && p.y + PH > bt) { p.y = bt - PH; p.vy = 0; p.rising = false; } }
    }
    if (p.vy <= 0 && gs && (p.y <= gy || (was && p.y - gy < 0.4))) {
      const v = p.vy; p.y = gy;
      if (gs.kind === 'pad') {
        p.vy = tune.pad_v * (p.pound === 2 ? 1.15 : 1); p.ground = false; p.gs = null; p.jumps = 1; p.rising = false; p.pound = 0; p.coy = 0;
        gs.sq = 1; sfx.bounce(); squash(1.4); dust(p.x, p.y, p.z, 8, 3); if (gs.ri != null) p.lastRi = gs.ri;
      } else {
        p.ground = true; p.gs = gs; p.vy = 0;
        if (!was) {
          if (p.pound === 2) poundLand(gs);
          else if (v < -5) { sfx.land(); squash(0.72); dust(p.x, p.y, p.z, 7, 2.6); }
        }
        p.pound = 0;
        if (gs.kind === 'crack' && !gs.ct && !gs.off) { gs.ct = tune.crumble_time * (peq() ? 1.6 : 1); sfx.crack(); }
        if (gs.tip && !gs.tipShown && G.state === 'play') { gs.tipShown = true; tip(gs.tip); }
        if (gs.ri != null) p.lastRi = gs.ri;
        if (!gs.mv && !gs.surf && gs.kind !== 'crack' && gs.kind !== 'crate' && inside(gs, p.x, p.z, -0.5)) { p.safe.x = p.x; p.safe.y = p.y; p.safe.z = p.z; }
      }
    } else {
      p.ground = false; p.gs = null;
      if (was && prevGs) { // keep the momentum of whatever carried him
        if (prevGs.surf) { const k = prevGs.kind === 'slide' ? tune.slide_speed : 1; p.vx += prevGs.surf[0] * k; p.vz += prevGs.surf[1] * k; }
        if (prevGs.mv) { p.vx += prevGs.dx / dt; p.vz += prevGs.dz / dt; }
      }
    }
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > 0.6 && p.stun <= 0) p.yaw += angDiff(p.yaw, Math.atan2(p.vx, p.vz)) * Math.min(1, dt * 16);
    if (p.y < L.killY || p.y < p.safe.y - (peq() ? 9 : 13)) fell();
  }

  function itemsStep(dt) {
    const p = P, reach = tune.coin_reach, cy = p.y + 0.6;
    for (const c of L.coins) {
      if (c.got || c.hidden) continue;
      const dx = c.x - p.x, dy = c.y - cy, dz = c.z - p.z;
      if (dx * dx + dz * dz < reach * reach && Math.abs(dy) < 1.1) { c.got = true; c.pop = 1; G.coins++; sfx.coin(); sparks(c.x, c.y, c.z, 5, ['#ffcf2e', '#fff6b0'], 2.5, 6, 0.4); E.coins.textContent = `${G.coins}/${L.coins.length}`; }
    }
    L.embs.forEach((e, i) => { if (e.got || e.hidden) return; if (Math.hypot(e.x - p.x, e.z - p.z) < 1.15 && Math.abs(e.y - cy) < 1.4) collectEmb(i); });
    for (const h of L.hearts) { if (h.got) continue; if (Math.hypot(h.x - p.x, h.z - p.z) < 1 && Math.abs(h.y - cy) < 1.2 && G.hearts < G.maxHearts) { h.got = true; h.obj.visible = false; G.hearts++; sfx.heart(); hud(); floater('+\uE655', h.x, h.y + 0.6, h.z); sparks(h.x, h.y, h.z, 10, ['#ff5a6e', '#fff'], 3, 6, 0.5); } }
    for (const f of L.flags) {
      if (f.on) continue;
      if (Math.hypot(f.x - p.x, f.z - p.z) < 1.7 && Math.abs(f.y - p.y) < 2.5) { f.on = true; f.sheet.material = MAT.flagOn; G.cp = { x: f.x, y: f.y, z: f.z, a: f.a }; sfx.flag(); banner('¡Punto de control!'); sparks(f.x, f.y + 2, f.z, 16, ['#e3173e', '#ffcf2e', '#fff'], 4, 9, 0.8); }
    }
    for (const j of L.jets) {
      const per = tune.jet_period, onT = tune.jet_on * (peq() ? 0.75 : 1), u = ((G.t / per + j.ph) % 1) * per;
      const st = u < 0.7 ? 1 : u < 0.7 + onT ? 2 : 0;
      if (st === 2 && j.state !== 2 && Math.hypot(j.x - p.x, j.z - p.z) < 12) sfx.fire();
      j.state = st;
      if (st === 2 && Math.hypot(j.x - p.x, j.z - p.z) < 0.5 + PRAD * 0.6 && p.y < j.y + 2.3 && p.y + PH > j.y) hurt(j.x, j.z);
    }
    const q = L.goal;
    if (q && G.state === 'play' && Math.hypot(q.x - p.x, q.z - p.z) < 1.5 && Math.abs(q.y - p.y) < 3) win();
  }

  function vegStep(dt) {
    const p = P, slow = peq() ? tune.peques_slow : 1;
    for (const v of L.vegs) {
      if (!v.alive) { v.sq = Math.max(0, v.sq - dt * 1.6); continue; }
      v.hurtT = Math.max(0, v.hurtT - dt);
      v.t += dt * tune.veg_speed * v.sp * slow;
      const u = v.len > 0.01 ? 0.5 - 0.5 * Math.cos(v.t / Math.max(0.6, v.len) * 2) : 0, ox = v.x, oz = v.z;
      v.x = lerp(v.x0, v.x1, u); v.z = lerp(v.z0, v.z1, u);
      if (Math.hypot(v.x - ox, v.z - oz) > 1e-5) v.face = Math.atan2(v.x - ox, v.z - oz);
      v.hop = v.type === 'carrot' ? Math.abs(Math.sin(v.t * 1.3)) * 1.1 : 0;
      if (G.state !== 'play') continue;
      const vy = v.y + v.hop, d = Math.hypot(v.x - p.x, v.z - p.z);
      if (d < v.r + PRAD && p.y < vy + v.h && p.y + PH > vy) {
        if (p.vy < -0.5 && p.y > vy + v.h * 0.45) {
          const big = p.pound === 2;
          v.hp -= big ? 2 : 1; p.y = vy + v.h; p.vy = tune.stomp_bounce * (input.held ? 1.25 : 1); p.jumps = 1; p.rising = false; p.pound = 0; p.ground = false; squash(1.3);
          if (v.hp <= 0) killVeg(v); else { v.hurtT = 0.5; sfx.stomp(); floater('¡Otra vez!', v.x, vy + v.h + 0.4, v.z); }
        } else if (v.hurtT <= 0) hurt(v.x, v.z);
      }
    }
  }

  // ---- Boss ----
  function spawnWave(x, y, z) { const w = waves.find(w => !w.on); if (!w) return; w.on = true; w.x = x; w.y = y; w.z = z; w.r = 1.6; }
  function bossStep(dt) {
    const B = L.boss, p = P, slow = peq() ? tune.peques_slow : 1, rage = 1 + 0.28 * (B.max - B.hp);
    B.flashT = Math.max(0, B.flashT - dt);
    for (const w of waves) {
      if (!w.on) continue; w.r += tune.wave_speed * slow * dt; if (w.r > B.R + 2) { w.on = false; continue; }
      if (G.state === 'play' && p.y < w.y + 0.5 && p.y > w.y - 0.5 && Math.abs(Math.hypot(p.x - w.x, p.z - w.z) - w.r) < 0.38) hurt(w.x, w.z);
    }
    if (B.st === 'dead') { B.t += dt; if (B.t > 2.2 && G.state === 'play') win(); return; }
    B.t -= dt * (B.st === 'dizzy' || B.st === 'hurt' ? 1 : rage * slow);
    if (B.st === 'idle') {
      B.yaw += angDiff(B.yaw, Math.atan2(p.x - B.bx, p.z - B.bz)) * Math.min(1, dt * 5);
      if (B.t <= 0) {
        B.st = 'hop'; B.dur = 0.95; B.t = B.dur; B.fx = B.bx; B.fz = B.bz;
        let tx = p.x + (rng() - 0.5) * 1.5, tz = p.z + (rng() - 0.5) * 1.5; const d = Math.hypot(tx - B.x, tz - B.z), mx = B.R - 2.6;
        if (d > mx) { tx = B.x + (tx - B.x) / d * mx; tz = B.z + (tz - B.z) / d * mx; }
        const hd = Math.hypot(tx - B.bx, tz - B.bz), lim = 7; if (hd > lim) { tx = B.bx + (tx - B.bx) / hd * lim; tz = B.bz + (tz - B.bz) / hd * lim; }
        B.tx = tx; B.tz = tz;
      }
    } else if (B.st === 'hop') {
      const u = clamp(1 - B.t / B.dur); B.bx = lerp(B.fx, B.tx, u); B.bz = lerp(B.fz, B.tz, u); B.jy = 4 * 3.4 * u * (1 - u);
      if (B.t <= 0) {
        B.jy = 0; B.hops++; B.sq = 0.6; sfx.bossHop(); shake = Math.max(shake, 0.5); dust(B.bx, B.y, B.bz, 16, 6, '#fff4dc');
        spawnWave(B.bx, B.y, B.bz);
        if (B.hops >= tune.boss_hops) { B.st = 'dizzy'; B.t = tune.boss_dizzy * (peq() ? 1.4 : 1); sfx.dizzy(); banner('¡Ahora! ¡Písale la cabeza!'); }
        else { B.st = 'idle'; B.t = 0.75; }
      }
    } else if (B.st === 'dizzy') { if (B.t <= 0) { B.st = 'idle'; B.t = 0.8; B.hops = 0; } }
    else if (B.st === 'hurt') { if (B.t <= 0) { B.st = 'idle'; B.t = 0.6; B.hops = 0; } }
    if (G.state !== 'play') return;
    // Touching the king
    const hgt = B.st === 'dizzy' ? 2.3 : 3.1, by = B.y + B.jy, d = Math.hypot(p.x - B.bx, p.z - B.bz), R = 1.65;
    if (d < R + PRAD && p.y < by + hgt && p.y + PH > by) {
      if (p.vy < -0.5 && p.y > by + hgt * 0.5) {
        p.y = by + hgt; p.vy = tune.stomp_bounce * 1.35; p.jumps = 1; p.rising = false; p.pound = 0; p.ground = false; squash(1.3);
        let dx = p.x - B.bx, dz = p.z - B.bz; const dd = Math.hypot(dx, dz) || 1; if (dd < 0.2) { dx = Math.sin(cam.yaw); dz = Math.cos(cam.yaw); } p.vx = dx / dd * 5; p.vz = dz / dd * 5; p.stun = 0.25;
        if (B.st === 'dizzy') {
          B.hp--; B.flashT = 0.8; B.sq = 0.5; sfx.bossHit(); shake = 0.6; hud(); sparks(B.bx, by + hgt, B.bz, 30, ['#fff', '#ffcf2e', '#fff4dc'], 6, 10, 0.9); floater('¡PLAF!', B.bx, by + hgt + 1, B.bz, 'gold');
          if (B.hp <= 0) { B.st = 'dead'; B.t = 0; for (const w of waves) w.on = false; for (const v of L.vegs) if (v.alive) killVeg(v); confetti(B.bx, by + 2, B.bz, 90); banner('¡Rey Coliflor vencido!'); }
          else {
            B.st = 'hurt'; B.t = 1.3;
            for (let i = 0; i < B.max - B.hp; i++) { const a = rng() * TAU, r = 3 + rng() * 3.5, x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r; const o = vegModel('broc'); lvl.add(o); L.vegs.push({ type: 'broc', ...VEG.broc, x0: x, z0: z, x1: x + Math.cos(a + 1.6) * 2.5, z1: z + Math.sin(a + 1.6) * 2.5, y: B.y, len: 2.5, t: 0, x, z, hop: 0, alive: true, sq: 0, hurtT: 1, face: 0, obj: o, born: 1 }); dust(x, B.y, z, 8, 3); }
          }
        } else if (B.st !== 'hurt') { sfx.no(); floater('¡Aún no!', B.bx, by + hgt + 0.8, B.bz); }
      } else if (B.st === 'dizzy' || B.st === 'hurt') { const dd = d || 1; p.x = B.bx + (p.x - B.bx) / dd * (R + PRAD); p.z = B.bz + (p.z - B.bz) / dd * (R + PRAD); }
      else hurt(B.bx, B.bz);
    }
  }

  function win() {
    G.state = 'win'; G.st = 0; A.dance = 1; sfx.win();
    P.vx = P.vz = 0; confetti(P.x, P.y + 1, P.z, 90);
    const total = G.coins, prev = SAVE.lv[G.idx] || {}, mask = G.emb[0] | G.emb[1] << 1 | G.emb[2] << 2;
    submitScore(total);
    G.newBest = prev.best == null || G.t < prev.best;
    SAVE.lv[G.idx] = { done: true, emb: (prev.emb || 0) | mask, best: G.newBest ? Math.round(G.t * 10) / 10 : prev.best, ing: Math.max(prev.ing || 0, total) };
    if (G.idx + 1 < LEVELS.length) SAVE.unlocked = Math.max(SAVE.unlocked, G.idx + 1);
    persist();
  }

  /** One fixed physics step. */
  function simStep(dt) {
    if (!G || G.state === 'title') return;
    G.st += dt;
    if (G.state === 'play') G.t += dt;
    updateSolids(dt);
    if (G.state === 'play') {
      const I = dbg.inp || readInput();
      input.mx = I.mx; input.mz = I.mz; input.held = I.held; input.press = I.press; input.pound = I.pound;
      playerStep(dt);
      if (G.state === 'play') itemsStep(dt);
    } else if (G.state === 'rescue') {
      const u = clamp(G.st / 1.5), e = u * u * (3 - 2 * u), f = G.from, s = P.safe;
      P.x = lerp(f.x, s.x, e); P.z = lerp(f.z, s.z, e); P.y = lerp(f.y, s.y + 0.1, e) + Math.sin(u * Math.PI) * 2.5;
      if (u >= 1) { G.state = 'play'; P.x = s.x; P.y = s.y; P.z = s.z; P.ground = true; P.gs = null; P.vx = P.vy = P.vz = 0; P.inv = 1.5; P.jumps = 0; sparks(P.x, P.y + 0.6, P.z, 12, ['#bfe9ff', '#fff'], 3, 4, 0.5); }
    } else if (G.state === 'win') {
      input.mx = input.mz = 0; input.held = input.press = input.pound = false; playerStep(dt);
      if (G.st > 1.9 && !G.shown) { G.shown = true; showResult(); }
    } else if (G.state === 'fail') {
      if (G.st > 0.9 && !G.shown) { G.shown = true; showFail(); }
    }
    vegStep(dt);
    if (L.boss) bossStep(dt);
  }

  // =====================================================================================
  // Camera
  // =====================================================================================
  const cam = { yaw: 0, pitch: 0.56, tx: 0, ty: 0, tz: 0, snap: true, manual: 0, t: 0 };
  /** Is the straight line from the camera to Pumo blocked by a platform? */
  function blocked(cx, cy, cz, tx, ty, tz) {
    for (let i = 1; i <= 7; i++) {
      const u = 0.12 + i * 0.11, x = lerp(tx, cx, u), y = lerp(ty, cy, u), z = lerp(tz, cz, u);
      for (const s of L.solids) { if (s.off || !inside(s, x, z, 0)) continue; if (y < topAt(s, x, z) - 0.05 && y > botOf(s) - 0.3) return true; }
    }
    return false;
  }
  function cameraUpdate(dt) {
    if (!L) return;
    const p = P, r = root.getBoundingClientRect(), aspect = Math.max(0.3, r.width / Math.max(1, r.height));
    const portrait = aspect < 0.9;
    const fov = portrait ? 66 : aspect < 1.4 ? 56 : 50;
    if (camera.fov !== fov || camera.aspect !== aspect) { camera.fov = fov; camera.aspect = aspect; camera.updateProjectionMatrix(); }
    let dist = tune.cam_dist * (portrait ? 1.3 : 1), basePitch = tune.cam_pitch + (portrait ? 0.06 : 0), look = portrait ? -1.3 : 0.3;
    cam.t += dt;
    if (G.state === 'title') { cam.yaw = 0.5 + Math.sin(cam.t * 0.25) * 0.35; dist = portrait ? 13 : 9; basePitch = 0.34; look = portrait ? -3.4 : 0.3; }
    else if (L.boss && L.boss.st !== 'dead') {
      const B = L.boss, want = Math.atan2(p.x - B.bx, p.z - B.bz);
      if (cam.manual <= 0 && Math.hypot(p.x - B.bx, p.z - B.bz) > 2.5) cam.yaw += angDiff(cam.yaw, want) * Math.min(1, dt * 1.6);
      dist *= 1.25; basePitch += 0.1;
    } else if (cam.manual <= 0 && G.state === 'play') {
      const sp = Math.hypot(p.vx, p.vz);
      if (sp > 2) { const want = Math.atan2(-p.vx, -p.vz), d = angDiff(cam.yaw, want); cam.yaw += Math.sin(d) * Math.min(1, sp / tune.speed) * tune.cam_auto * dt * (Math.abs(d) > 2.3 ? 0.25 : 1); }
    }
    cam.manual = Math.max(0, cam.manual - dt);
    if (keys.KeyQ) { cam.yaw += 2 * dt; cam.manual = 1.5; } if (keys.KeyE) { cam.yaw -= 2 * dt; cam.manual = 1.5; }
    // Target: Pumo, with a lazy height so jumps don't bob the view
    const wantY = (p.ground ? p.y : clamp(cam.ty - 1.0, p.y - 2.6, p.y + 1.2)) + 1.0;
    const k = cam.snap ? 1 : Math.min(1, dt * tune.cam_follow);
    cam.tx += (p.x - cam.tx) * k; cam.tz += (p.z - cam.tz) * k; cam.ty += (wantY - cam.ty) * (cam.snap ? 1 : Math.min(1, dt * (p.ground ? 5 : 9)));
    // Raise the camera when a platform is in the way
    let pitch = basePitch;
    for (let i = 0; i < 6; i++) {
      const cp = Math.cos(pitch) * dist;
      if (!blocked(cam.tx + Math.sin(cam.yaw) * cp, cam.ty + Math.sin(pitch) * dist, cam.tz + Math.cos(cam.yaw) * cp, cam.tx, cam.ty, cam.tz)) break;
      pitch += 0.14;
    }
    cam.pitch += (pitch - cam.pitch) * (cam.snap ? 1 : Math.min(1, dt * (pitch > cam.pitch ? 8 : 2.5)));
    const cp = Math.cos(cam.pitch) * dist;
    let sx = 0, sy = 0; if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); sx = (fx() - 0.5) * shake * 0.5; sy = (fx() - 0.5) * shake * 0.5; }
    camera.position.set(cam.tx + Math.sin(cam.yaw) * cp + sx, cam.ty + Math.sin(cam.pitch) * dist + sy, cam.tz + Math.cos(cam.yaw) * cp);
    camera.lookAt(cam.tx, cam.ty + look, cam.tz);
    cam.snap = false;
    key.position.set(cam.tx + 9, cam.ty + 22, cam.tz + 7); key.target.position.set(cam.tx, cam.ty, cam.tz);
  }

  // =====================================================================================
  // Render-side animation (models follow the simulation)
  // =====================================================================================
  let time = 0;
  function animate(dt) {
    time += dt;
    const p = P, st = G.state;
    // ---- Pumo ----
    const sp = Math.hypot(p.vx, p.vz), run = p.ground && st === 'play' ? clamp(sp / tune.speed) : 0;
    pumo.position.set(p.x, p.y, p.z); pumo.rotation.y = p.yaw + (A.spin > 0 ? A.spin * TAU * 2 : 0);
    A.spin = Math.max(0, A.spin - dt * 4);
    A.ph += dt * (4 + run * 13) * (run > 0.05 ? 1 : 0);
    A.sqv += (1 - A.sq) * 260 * dt; A.sqv *= Math.exp(-13 * dt); A.sq += A.sqv * dt; A.sq = clamp(A.sq, 0.5, 1.5);
    let sq = A.sq; if (!p.ground && st === 'play') sq *= 1 + clamp(Math.abs(p.vy) / 60, 0, 0.16);
    if (p.pound === 2) sq *= 1.12;
    pBody.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    if (A.flip > 0) A.flip = Math.max(0, A.flip - dt * 2.6);
    A.lean += ((run * 0.2) - A.lean) * Math.min(1, dt * 10);
    const dance = st === 'win' || st === 'title';
    pTilt.rotation.x = A.lean + (A.flip > 0 ? (1 - A.flip) * TAU : 0) + (p.pound === 1 ? 0.5 : 0);
    pTilt.position.y = PR + 0.2 + (run > 0.05 ? Math.abs(Math.sin(A.ph)) * 0.09 : Math.sin(time * 2.4) * 0.025) - (1 - Math.min(1, sq)) * PR * 0.9 + (st === 'win' ? Math.abs(Math.sin(time * 7)) * 0.5 : 0);
    if (st === 'win') pumo.rotation.y = p.yaw + time * 3;
    const air = !p.ground && st === 'play';
    const up = st === 'win' ? 1.9 + Math.sin(time * 14) * 0.3 : st === 'title' ? 0 : air ? (p.vy > 0 ? 1.7 : 1.1) : 0;
    A.armUp += (up - A.armUp) * Math.min(1, dt * 14);
    for (const a of arms) { a.piv.rotation.z = a.sx * A.armUp; a.piv.rotation.x = run > 0.05 ? Math.sin(A.ph + (a.sx > 0 ? 0 : Math.PI)) * 0.9 * run : (st === 'title' && a.sx > 0 ? -0.2 : 0); if (st === 'title' && a.sx > 0) a.piv.rotation.z = 1.7 + Math.sin(time * 6) * 0.35; }
    for (const f of feet) {
      const ph = A.ph + (f.sx > 0 ? 0 : Math.PI);
      if (air) f.f.position.set(f.sx * 0.3, 0.3 + (p.vy > 0 ? 0 : 0.12), f.sx * 0.05 + (p.vy > 0 ? -0.15 : 0.2));
      else f.f.position.set(f.sx * 0.33, 0.15 + Math.max(0, Math.cos(ph)) * 0.24 * run + (st === 'win' ? Math.max(0, Math.sin(time * 14 + f.sx)) * 0.2 : 0), Math.sin(ph) * 0.42 * run + 0.06);
      f.f.rotation.x = air ? (p.vy > 0 ? 0.5 : -0.3) : -Math.sin(ph) * 0.5 * run;
    }
    A.blink -= dt; if (A.blink < -0.12) A.blink = 1.5 + fx() * 3;
    const hurtFace = p.stun > 0 || st === 'fail' || st === 'rescue';
    for (const e of eyes) { e.e.scale.y = A.blink < 0 || hurtFace ? 0.15 : 1; e.brow.position.y = air && p.vy < -6 ? 0.38 : 0.33; }
    mouth.scale.set(1, air || st === 'win' ? 1.35 : hurtFace ? 0.4 : 1, 1);
    pumo.visible = st === 'fail' ? G.st < 0.9 : !(p.inv > 0 && st === 'play' && Math.floor(time * 16) % 2 === 0);
    bubble.visible = st === 'rescue'; if (bubble.visible) { bubble.position.set(p.x, p.y + 0.65, p.z); bubble.scale.setScalar(1.05 + Math.sin(time * 9) * 0.05); }
    // Blob shadow straight below
    const gy = groundBelow(p.x, p.z, p.y);
    blob.visible = gy > -1e8 && pumo.visible;
    if (blob.visible) { const hgt = Math.max(0, p.y - gy), s = clamp(1.25 - hgt * 0.09, 0.55, 1.25); blob.position.set(p.x, gy + 0.03, p.z); blob.scale.set(s, s, 1); MAT.blob.opacity = clamp(0.95 - hgt * 0.06, 0.4, 0.95); }
    // ---- Platforms ----
    for (const s of L.solids) {
      const o = s.obj; if (!o) continue;
      if (s.kind === 'pep') { o.position.set(s.x, s.y - s.h / 2, s.z); o.rotation.y += dt * 0.4; }
      else if (s.kind === 'crack') {
        if (s.off) { s.fall = (s.fall || 0) + dt; o.position.set(s.x, s.y - s.h / 2 - s.fall * s.fall * 14, s.z); o.rotation.z = s.fall * 1.5; o.visible = s.fall < 1.2; }
        else { o.visible = true; o.rotation.z = 0; const sh = s.ct > 0 ? 0.06 : 0; const grow = s.fall === 0 && s.back <= 0 ? 1 : 1; o.position.set(s.x + (fx() - 0.5) * sh, s.y - s.h / 2 + (fx() - 0.5) * sh, s.z + (fx() - 0.5) * sh); o.scale.set(s.hx * 2 * grow, s.h, s.hz * 2 * grow); }
      } else if (s.kind === 'pad') { const k = 1 - s.sq * 0.45 * Math.cos(s.sq * 9); o.scale.set(1 + (1 - k) * 0.4, k, 1 + (1 - k) * 0.4); }
    }
    for (const c of convTex) c.tx.offset.y -= c.spd * dt / 1.4;
    // ---- Ingredients ----
    for (const cm of coinMeshes) {
      if (!cm.im) continue;
      cm.list.forEach((c, i) => {
        if (c.hidden) { dummy.scale.setScalar(0); dummy.position.set(c.x, c.y, c.z); }
        else if (c.got) { c.pop = Math.max(0, c.pop - dt * 5); dummy.scale.setScalar(c.pop * 1.5); dummy.position.set(c.x, c.y + (1 - c.pop) * 1.2, c.z); }
        else { dummy.scale.setScalar(1); dummy.position.set(c.x, c.y + Math.sin(time * 2.6 + c.x + c.z) * 0.1, c.z); }
        dummy.rotation.set(c.t === 0 || c.t === 2 ? Math.PI / 2 : 0.3, time * 2.4 + c.x * 0.7 + c.z * 0.5, 0, 'YXZ'); dummy.updateMatrix(); cm.im.setMatrixAt(i, dummy.matrix);
      });
      cm.im.instanceMatrix.needsUpdate = true;
    }
    for (const e of L.embs) {
      if (e.hidden) continue; const o = e.obj;
      if (e.got) { e.gone = (e.gone || 0) + dt; o.position.y = e.y + e.gone * 3; o.rotation.y += dt * 18; o.scale.setScalar(Math.max(0, 1 - e.gone * 1.6)); o.visible = e.gone < 0.62; }
      else { o.rotation.y = time * 2; o.position.y = e.y + Math.sin(time * 2 + e.x) * 0.12; if (e.pop) { e.pop = Math.max(0, e.pop - dt * 2); o.scale.setScalar(1 + e.pop * 0.6); if (fx() < dt * 3) sparks(e.x, e.y, e.z, 1, ['#fff6b0'], 1, 0, 0.5); } else if (fx() < dt * 2.5) emit(SPARK, e.x + (fx() - 0.5) * 0.9, e.y + (fx() - 0.5) * 0.9, e.z + (fx() - 0.5) * 0.9, 0, 0.6, 0, '#fff6b0', 0.6, 0); }
    }
    for (const h of L.hearts) if (!h.got) { h.obj.rotation.y = time * 1.8; h.obj.position.y = h.y + Math.sin(time * 2.2 + h.x) * 0.1; }
    for (const f of L.flags) { f.cloth.rotation.y = Math.sin(time * 3 + f.x) * 0.25; if (f.on && f.rise < 1) f.rise = Math.min(1, f.rise + dt * 2.5); f.cloth.position.y = 1.0 + f.rise * 1.05; }
    if (L.goal) { const q = L.goal; q.slice.rotation.y = time * 1.5; q.slice.position.y = 1.55 + Math.sin(time * 2) * 0.15; if (fx() < dt * 5) emit(SPARK, q.x + (fx() - 0.5) * 1.6, q.y + 0.8 + fx() * 1.6, q.z + (fx() - 0.5) * 1.6, 0, 0.8, 0, '#fff6b0', 0.7, 0); }
    // ---- Veggies ----
    for (const v of L.vegs) {
      const o = v.obj;
      if (!v.alive) { o.visible = v.sq > 0; o.scale.set(1.3, Math.max(0.05, v.sq * 0.25), 1.3); o.position.set(v.x, v.y, v.z); continue; }
      if (v.born) v.born = Math.max(0, v.born - dt * 2);
      const b = 1 - (v.born || 0), wob = 1 + Math.sin(time * 9 + v.x0) * 0.05;
      o.visible = !(v.hurtT > 0 && Math.floor(time * 18) % 2 === 0);
      o.position.set(v.x, v.y + v.hop, v.z); o.rotation.y += angDiff(o.rotation.y, v.face) * Math.min(1, dt * 8); o.rotation.z = Math.sin(time * 9 + v.x0) * 0.07;
      o.scale.set(b / wob, b * wob * (v.hp < VEG[v.type].hp ? 0.8 : 1), b / wob);
    }
    for (const j of L.jets) { const t = j.state === 2 ? 2.2 : j.state === 1 ? 0.28 + Math.sin(time * 40) * 0.08 : 0.001; j.fl.scale.y += (t - j.fl.scale.y) * Math.min(1, dt * 14); j.fl.scale.x = j.fl.scale.z = (j.state === 2 ? 1 : 0.55) * (1 + Math.sin(time * 31 + j.x) * 0.12); j.fl.position.y = 0.1 + j.fl.scale.y / 2; j.fl.visible = j.fl.scale.y > 0.02; j.fl.rotation.y = time * 5; }
    // ---- Boss ----
    if (L.boss) {
      const B = L.boss, o = B.obj; B.sq += (1 - B.sq) * Math.min(1, dt * 7);
      const diz = B.st === 'dizzy', deadT = B.st === 'dead' ? B.t : 0;
      o.position.set(B.bx, B.y + B.jy, B.bz); o.rotation.y = B.yaw + (diz ? Math.sin(time * 5) * 0.5 : 0) + deadT * 9;
      const sy = (diz ? 0.74 + Math.sin(time * 7) * 0.03 : 1) * B.sq, k = Math.max(0, 1 - deadT / 2);
      o.scale.set((1 + (1 - sy) * 0.5) * k, sy * k, (1 + (1 - sy) * 0.5) * k);
      o.rotation.z = diz ? Math.sin(time * 4) * 0.12 : 0;
      o.visible = k > 0.02 && !(B.flashT > 0 && Math.floor(time * 20) % 2 === 0);
      if (diz && fx() < dt * 9) { const a = time * 5; emit(SPARK, B.bx + Math.cos(a) * 1.3, B.y + 2.9, B.bz + Math.sin(a) * 1.3, 0, 0.4, 0, '#ffcf2e', 0.5, 0); }
      for (const w of waves) { w.m.visible = w.on; if (w.on) { w.m.position.set(w.x, w.y + 0.14, w.z); w.m.scale.set(w.r, w.r, 1.6); } }
    }
    if (clouds) clouds.position.x = Math.sin(time * 0.05) * 3;
    partsUpdate(PUFF, dt); partsUpdate(SPARK, dt);
    if (p.ground && run > 0.7 && st === 'play' && fx() < dt * 14) emit(PUFF, p.x, p.y + 0.1, p.z, -p.vx * 0.1, 0.6, -p.vz * 0.1, '#fff4e0', 0.3, 0, 0.5);
    if (p.ground && p.gs && p.gs.kind === 'slide' && fx() < dt * 30) emit(SPARK, p.x, p.y + 0.1, p.z, (fx() - 0.5) * 2, 2, (fx() - 0.5) * 2, '#ffe58a', 0.4, 8);
    if (st === 'play') { const tx = fmtTime(G.t); if (E.clock.textContent !== tx) E.clock.textContent = tx; }
  }

  // =====================================================================================
  // UI: screens, modals
  // =====================================================================================
  let paused = false;
  const embRow = (mask, cls = '') => `<span class="erow ${cls}">${[0, 1, 2].map(i => `<img class="${mask >> i & 1 ? 'on' : ''}" src="${HOME}emblem.webp" alt="">`).join('')}</span>`;
  const totalEmb = () => Object.values(SAVE.lv).reduce((n, l) => n + bits(l.emb || 0), 0);
  function refreshTitle() {
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === SAVE.mode));
    const done = Object.values(SAVE.lv).filter(l => l.done).length;
    E.best.innerHTML = done || totalEmb() ? `Emblemas: <b>${totalEmb()}/${LEVELS.length * 3}</b> · Niveles: <b>${done}/${LEVELS.length}</b>` : 'Modo Peques: burbuja de rescate y más banderas.';
  }
  function showSelect() {
    E.stotal.innerHTML = `Emblemas dorados: <b>${totalEmb()}/${LEVELS.length * 3}</b>`;
    E.grid.innerHTML = LEVELS.map((lv, i) => {
      const s = SAVE.lv[i] || {}, open = i <= SAVE.unlocked;
      return `<button class="lv ${open ? '' : 'locked'} ${s.done ? 'done' : ''} ${lv.boss ? 'boss' : ''}" data-lv="${i}" ${open ? '' : 'disabled'} aria-label="Nivel ${i + 1}: ${lv.name}">
        <b>${lv.boss ? '\uE629' : i + 1}</b><span class="nm">${lv.name}</span>${open ? embRow(s.emb || 0) : '<span class="lock">\uE663</span>'}<small>${s.best != null ? '\uE693 ' + fmtTime1(s.best) : open ? '¡Nuevo!' : ''}</small></button>`;
    }).join('');
    show('select');
  }
  function modal(html) { E.card.innerHTML = html; E.modal.classList.add('on'); }
  function pause() {
    if (screen !== 'game' || paused || !G || G.state === 'win' || G.state === 'fail') return;
    paused = true; resetInput();
    modal(`<h2>Pausa</h2><p class="sub">${G.idx + 1}. ${L.name}</p>
      <button class="btn go big" data-a="resume">\uE675 Seguir</button>
      <button class="btn ghost" data-a="restart">\uE678 Reiniciar nivel</button>
      <div class="row2"><button class="btn ghost" data-a="levels">\uE665 Niveles</button><button class="btn ghost" data-a="home">\uE659 Menú</button></div>`);
  }
  function resume() { paused = false; E.modal.classList.remove('on'); last = 0; }
  function showResult() {
    const s = SAVE.lv[G.idx], mask = G.emb[0] | G.emb[1] << 1 | G.emb[2] << 2, lastLv = G.idx + 1 >= LEVELS.length;
    modal(`<h2>${L.isBoss ? '¡Has vencido al Rey Coliflor!' : '¡Nivel superado!'}</h2>
      ${embRow(mask, 'big')}
      <p class="stat"><img src="${ICON('pepperoni')}" alt=""> Ingredientes <b>${G.coins}/${L.coins.length}</b></p>
      <p class="stat">\uE693 Tiempo <b>${fmtTime1(G.t)}</b> ${G.newBest ? '<i class="rec">¡Récord!</i>' : `<small>Mejor ${fmtTime1(s.best)}</small>`}</p>
      ${bits(s.emb) === 3 ? '<p class="sub">¡Tienes los 3 emblemas de este nivel!</p>' : `<p class="sub">Te faltan ${3 - bits(s.emb)} emblemas aquí.</p>`}
      ${lastLv ? '<button class="btn go big" data-a="levels">\uE665 Niveles</button>' : '<button class="btn go big" data-a="next">Siguiente \uE675</button>'}
      <div class="row2"><button class="btn ghost" data-a="restart">\uE678 Otra vez</button><button class="btn ghost" data-a="${lastLv ? 'home' : 'levels'}">${lastLv ? '\uE659 Menú' : '\uE665 Niveles'}</button></div>`);
    confetti(P.x, P.y + 2, P.z, 60);
  }
  function showFail() {
    const s = SAVE.lv[G.idx] || {};
    modal(`<h2>¡Ay, ay, ay!</h2><p class="sub">Pumo se ha quedado sin corazones.</p>
      <p class="stat"><img src="${ICON('pepperoni')}" alt=""> Ingredientes <b>${G.coins}/${L.coins.length}</b> <small>Mejor ${s.ing || 0}</small></p>
      <button class="btn go big" data-a="restart">\uE678 Otra vez</button>
      <div class="row2"><button class="btn ghost" data-a="levels">\uE665 Niveles</button><button class="btn ghost" data-a="home">\uE659 Menú</button></div>
      <p class="sub">Truco: en modo Peques hay burbuja de rescate.</p>`);
  }
  function act(a, el) {
    ac(); sfx.click();
    if (a === 'mute') setMuted(!SAVE.muted);
    else if (a === 'play') { const nxt = LEVELS.findIndex((_, i) => !(SAVE.lv[i] && SAVE.lv[i].done)); if (nxt < 0) showSelect(); else startLevel(Math.min(nxt, SAVE.unlocked)); }
    else if (a === 'levels') { if (screen === 'game') goTitle(); showSelect(); }
    else if (a === 'help') show('help');
    else if (a === 'home') { if (screen === 'game') goTitle(); else { show('title'); refreshTitle(); } }
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'restart') startLevel(G.idx);
    else if (a === 'next') startLevel(Math.min(G.idx + 1, LEVELS.length - 1));
  }
  on(root, 'click', e => {
    const nv = e.target.closest('[data-nav]'); if (nv) { e.preventDefault(); persist(); nav.go(nv.dataset.nav); return; }
    const m = e.target.closest('[data-mode]'); if (m) { ac(); sfx.click(); SAVE.mode = m.dataset.mode; persist(); refreshTitle(); return; }
    const lv = e.target.closest('[data-lv]'); if (lv && !lv.disabled) { ac(); sfx.click(); startLevel(+lv.dataset.lv); return; }
    const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b);
  });

  // =====================================================================================
  // Input: keyboard, touch joystick, buttons, camera drag
  // =====================================================================================
  const keys = {};
  const stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
  let jumpQ = false, poundQ = false, heldKey = false, heldBtn = false;
  function resetInput() { for (const k in keys) keys[k] = false; stick.x = stick.y = 0; stick.id = null; heldKey = heldBtn = false; jumpQ = poundQ = false; E.jknob.style.transform = ''; E.jbase.style.transform = ''; }
  /** Turns keys and the stick into a world-space run direction (camera relative). */
  function readInput() {
    let sx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + stick.x;
    let sy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0) + stick.y;
    const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; }
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    const out = { mx: c * sx + s * sy, mz: -s * sx + c * sy, held: heldKey || heldBtn, press: jumpQ, pound: poundQ };
    jumpQ = poundQ = false; return out;
  }
  const JUMP_KEYS = ['Space', 'KeyJ', 'KeyZ'], POUND_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyK'];
  on(window, 'keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'game') { if (paused) resume(); else pause(); } return; }
    if (screen !== 'game' || paused) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    ac(); keys[e.code] = true;
    if (JUMP_KEYS.includes(e.code)) { jumpQ = true; heldKey = true; }
    if (POUND_KEYS.includes(e.code)) poundQ = true;
  });
  on(window, 'keyup', e => { keys[e.code] = false; if (JUMP_KEYS.includes(e.code)) heldKey = JUMP_KEYS.some(k => keys[k]); });
  on(window, 'blur', () => resetInput());
  const JR = 52;
  on(E.joy, 'pointerdown', e => {
    if (stick.id !== null) return; ac(); e.preventDefault();
    stick.id = e.pointerId; try { E.joy.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ }
    const r = E.joy.getBoundingClientRect(), b = E.jbase.getBoundingClientRect();
    stick.ox = clamp(e.clientX, r.left + 62, r.right - 62); stick.oy = clamp(e.clientY, r.top + 62, r.bottom - 62);
    stick.bx = b.left + b.width / 2 - (stick.tx || 0); stick.by = b.top + b.height / 2 - (stick.ty || 0);
    stick.tx = stick.ox - stick.bx; stick.ty = stick.oy - stick.by;
    E.jbase.style.transform = `translate(${stick.tx}px, ${stick.ty}px)`;
  });
  on(E.joy, 'pointermove', e => {
    if (e.pointerId !== stick.id) return;
    let dx = (e.clientX - stick.ox) / JR, dy = (e.clientY - stick.oy) / JR; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    const dz = 0.16; stick.x = Math.abs(dx) < dz && l < dz ? 0 : dx; stick.y = Math.abs(dy) < dz && l < dz ? 0 : dy;
    E.jknob.style.transform = `translate(${dx * JR}px, ${dy * JR}px)`;
  });
  const joyEnd = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; stick.tx = stick.ty = 0; E.jknob.style.transform = ''; E.jbase.style.transform = ''; };
  on(E.joy, 'pointerup', joyEnd); on(E.joy, 'pointercancel', joyEnd);
  on(E.bjump, 'pointerdown', e => { e.preventDefault(); ac(); jumpQ = true; heldBtn = true; E.bjump.classList.add('down'); try { E.bjump.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } });
  const jumpEnd = () => { heldBtn = false; E.bjump.classList.remove('down'); };
  on(E.bjump, 'pointerup', jumpEnd); on(E.bjump, 'pointercancel', jumpEnd);
  on(E.bpound, 'pointerdown', e => { e.preventDefault(); ac(); poundQ = true; E.bpound.classList.add('down'); });
  on(E.bpound, 'pointerup', () => E.bpound.classList.remove('down')); on(E.bpound, 'pointercancel', () => E.bpound.classList.remove('down'));
  let drag = null;
  on(canvas, 'pointerdown', e => { if (screen !== 'game' || paused) return; ac(); drag = { id: e.pointerId, x: e.clientX }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } });
  on(canvas, 'pointermove', e => { if (!drag || e.pointerId !== drag.id) return; cam.yaw -= (e.clientX - drag.x) * 0.007; drag.x = e.clientX; cam.manual = 2.2; });
  const dragEnd = e => { if (drag && e.pointerId === drag.id) drag = null; };
  on(canvas, 'pointerup', dragEnd); on(canvas, 'pointercancel', dragEnd);
  on(root, 'contextmenu', e => e.preventDefault());
  const touchy = () => root.hasAttribute('data-touch') || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0 || root.getBoundingClientRect().width < 700;
  on(window, 'pointerdown', e => { if (e.pointerType === 'touch') root.classList.add('touch'); }, true);

  // =====================================================================================
  // Loop, resize, visibility
  // =====================================================================================
  let raf = 0, last = 0, acc = 0;
  function loop(now) { raf = requestAnimationFrame(loop); frame(now); }
  /** One rendered frame: fixed physics steps for the time that passed, then animation, camera and draw. */
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    if (!G) return;
    const run = !paused && !dbg.manual;
    if (run && screen === 'game') { acc += dt; let n = 0; while (acc >= STEP && n < 8) { simStep(STEP); acc -= STEP; n++; } if (n === 8) acc = 0; }
    if (run || screen !== 'game') { animate(dt); cameraUpdate(dt); }
    renderer.render(scene, camera);
  }
  function start() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function fit() {
    const r = root.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    renderer.setSize(r.width, r.height); root.classList.toggle('touch', touchy() || root.classList.contains('touch'));
  }
  const ro = new ResizeObserver(fit);
  ro.observe(root);
  on(document, 'visibilitychange', () => { if (DEBUG) return; if (document.hidden) { persist(); resetInput(); pause(); stop(); } else start(); });

  // ---- Debug hook (?debug=1): deterministic stepping, scripted inputs, a route-following bot ----
  if (DEBUG) {
    /** Simple autopilot along the level's main route; returns the input for this step. */
    const botInput = () => {
      const p = P, R = L.route, out = { mx: 0, mz: 0, held: false, press: false, pound: false };
      if (p.ground && p.gs && p.gs.ri != null) dbg.botIdx = p.gs.ri; else if (!p.ground && p.lastRi > dbg.botIdx) dbg.botIdx = p.lastRi;
      const T = R[dbg.botIdx + 1];
      let ax, az, ttop;
      if (T) { const m = Math.min(0.7, (T.shape === 'disc' ? T.r : Math.min(T.hx, T.hz)) * 0.6); if (T.shape === 'disc') { const dx = p.x - T.x, dz = p.z - T.z, d = Math.hypot(dx, dz) || 1, rr = Math.min(d, T.r - m); ax = T.x + dx / d * rr; az = T.z + dz / d * rr; } else { ax = clamp(p.x, T.x - T.hx + m, T.x + T.hx - m); az = clamp(p.z, T.z - T.hz + m, T.z + T.hz - m); } ttop = topAt(T, ax, az); }
      else if (L.goal) { ax = L.goal.x; az = L.goal.z; ttop = L.goal.y; } else return out;
      const dx = ax - p.x, dz = az - p.z, d = Math.hypot(dx, dz), ux = d > 1e-3 ? dx / d : 0, uz = d > 1e-3 ? dz / d : 0, m = Math.min(1, d / 0.5);
      out.mx = ux * m; out.mz = uz * m;
      if (!T) return out;
      const fd = footDist(T, p.x, p.z), dyT = ttop - p.y;
      if (p.ground) {
        const gs = p.gs, walk = fd <= 0.3 && Math.abs(dyT) <= 0.3;
        if (walk) return out;
        let ahead = false; const hx = p.x + ux * 0.45, hz = p.z + uz * 0.45;
        for (const s of L.solids) { if (!s.off && inside(s, hx, hz, 0) && Math.abs(topAt(s, hx, hz) - p.y) < 0.35) { ahead = true; break; } }
        const moving = T.mv || (gs && gs.mv);
        const fdS = gs && gs.mv && gs.shape === 'disc' ? Math.max(0, footDist(T, gs.x, gs.z) - gs.r) : fd;
        const reach = dyT > 2.6 ? false : fdS <= (dyT > 1.2 ? 2.0 : 2.6);
        if (gs && gs.kind === 'slide') { if (!ahead || fd < 2.2) { out.press = true; out.held = true; } return out; }
        if (!ahead || (fd < 1.2 && dyT > 0.3)) { if (moving && !reach) { out.mx = out.mz = 0; } else { out.press = true; out.held = true; } }
        else if (gs && gs.mv && !reach) { const cx = gs.x - p.x, cz = gs.z - p.z, cd = Math.hypot(cx, cz); out.mx = cd > 0.3 ? cx / cd * 0.6 : 0; out.mz = cd > 0.3 ? cz / cd * 0.6 : 0; }
      } else {
        out.held = p.vy > 0 && p.y < ttop + 1.2;
        const over = inside(T, p.x, p.z, -0.15);
        if (!over && p.vy < 0 && p.y < ttop + 0.9 && p.jumps < 2) { out.press = true; out.held = true; }
        if (over && p.y > ttop) { out.mx *= 0.3; out.mz *= 0.3; }
      }
      return out;
    };
    const api = {
      get G() { return G; }, get L() { return L; }, P, cam, dbg, SAVE, CONFIG, LEVELS, camera, canvas, waves, renderer,
      /** Runs n fixed steps with input i ({mx,mz,held,press,pound} world space) or the bot. */
      step(n = 1, i = null) {
        dbg.manual = true;
        for (let k = 0; k < n; k++) { dbg.inp = dbg.bot ? botInput() : i === 'live' ? readInput() : (i ? { mx: i.mx || 0, mz: i.mz || 0, held: !!i.held, press: !!i.press && k === 0, pound: !!i.pound && k === 0 } : { mx: 0, mz: 0, held: false, press: false, pound: false }); simStep(STEP); }
        dbg.inp = null; animate(n * STEP > 0.1 ? 0.1 : n * STEP); cameraUpdate(Math.min(1, n * STEP)); renderer.render(scene, camera);
        return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), ground: P.ground, state: G.state, hearts: G.hearts, t: +G.t.toFixed(2) };
      },
      /** Plays level idx with the bot for up to secs seconds of game time; returns how it went. */
      botRun(idx, secs = 150, god = false) {
        startLevel(idx); dbg.manual = true; dbg.bot = true; dbg.god = god; dbg.botIdx = 0;
        let n = 0, falls = 0, hits = 0, h = G.hearts; const max = secs / STEP;
        while (n < max && G.state !== 'win' && G.state !== 'fail') { const was = G.state; dbg.inp = botInput(); simStep(STEP); n++; if (was === 'play' && G.state === 'rescue') falls++; if (G.hearts < h) hits += h - G.hearts; h = G.hearts; }
        dbg.inp = null; dbg.bot = false; dbg.god = false;
        return { idx, state: G.state, t: +G.t.toFixed(1), falls, hits, hearts: G.hearts, at: dbg.botIdx, of: L.route.length - 1, coins: `${G.coins}/${L.coins.length}`, emb: G.emb.join(''), pos: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)] };
      },
      start(idx) { startLevel(idx); dbg.manual = true; return L.name; },
      tp(x, y, z) { P.x = x; P.y = y; P.z = z; P.vx = P.vy = P.vz = 0; P.safe = { x, y, z }; cam.snap = true; },
      /** Teleports onto route piece i. */
      tpRoute(i) { const s = L.route[i]; api.tp(s.x, s.y + 0.05, s.z); P.lastRi = i; dbg.botIdx = i; },
      live() { dbg.manual = false; last = 0; },
      /** Runs the real frame loop n times with a fake clock (the tab's own rAF may be throttled). */
      frames(n = 60, ms = 1000 / 60) { dbg.manual = false; let now = performance.now(); last = now; for (let k = 0; k < n; k++) { now += ms; frame(now); } last = 0; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), state: G.state, t: +G.t.toFixed(2), paused }; },
      /** Cleans up and mounts again in the same root (what React StrictMode does in development). */
      remount() { cleanup(); chained = mount(root, nav, opts); return !!window.__ps; },
      title() { goTitle(); }, select() { showSelect(); }, act,
      /** Reports solids of level idx that intersect or leave too little headroom (movers sampled over time). */
      overlaps(idx) {
        const Lv = build(LEVELS[idx]), out = [], seen = new Set();
        const ext = s => s.shape === 'disc' ? s.r : null;
        const hit = (a, b) => { if (a.shape === 'disc' && b.shape === 'disc') return Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r - 0.05; if (a.shape === 'disc') return footDist(b, a.x, a.z) < a.r - 0.05; if (b.shape === 'disc') return footDist(a, b.x, b.z) < b.r - 0.05; return Math.abs(a.x - b.x) < a.hx + b.hx - 0.05 && Math.abs(a.z - b.z) < a.hz + b.hz - 0.05; };
        for (let k = 0; k < 40; k++) {
          const t = k * 0.37;
          for (const s of Lv.solids) if (s.mv) { const m = s.mv, u = t / m.per + m.ph; if (m.type === 'orbit') { const an = m.a0 + u * TAU; s.x = s.bx + Math.cos(an) * m.R; s.z = s.bz + Math.sin(an) * m.R; } else { const e = 0.5 - 0.5 * Math.cos(u * TAU); s.x = s.bx + m.ax * e; s.y = s.by + m.ay * e; s.z = s.bz + m.az * e; } }
          Lv.solids.forEach((a, i) => Lv.solids.forEach((b, j) => {
            if (j <= i || !hit(a, b)) return;
            const lo = a.y < b.y ? a : b, hi = lo === a ? b : a, gap = botOf(hi) - lo.y, key = i + ':' + j;
            if (gap < -0.05 || (gap > 0.05 && gap < 2.4)) { if (!seen.has(key)) { seen.add(key); out.push(`${i}${a.kind}(ri${a.ri ?? '-'}) x ${j}${b.kind}(ri${b.ri ?? '-'}) gap ${gap.toFixed(2)}`); } }
          }));
        }
        return out;
      },
      shot(q = 0.85) { renderer.render(scene, camera); return canvas.toDataURL('image/jpeg', q); },
      info() { return LEVELS.map((d, i) => { const l = build(d); return { i, name: d.name, pieces: l.route.length, coins: l.coins.length, embs: l.embs.length, flags: l.flags.length, vegs: l.vegs.length }; }); },
    };
    window.__ps = api;
  }

  setMuted(SAVE.muted);
  fit();
  goTitle();
  start();
  if (DEBUG && params.get('lv')) startLevel(clamp(+params.get('lv') - 1, 0, LEVELS.length - 1));

  let chained = null;
  const cleanup = () => {
    if (chained) { const c = chained; chained = null; c(); }
    if (dead) return;
    dead = true; stop();
    ro.disconnect();
    timers.forEach(id => clearTimeout(id)); timers.clear();
    offs.forEach(f => f());
    persist();
    if (AC) { try { AC.close(); } catch (e) { /* closed */ } AC = null; }
    clearLevel();
    if (skyTex) skyTex.dispose();
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
    disp.forEach(d => { try { d.dispose(); } catch (e) { /* already gone */ } });
    scene.clear();
    renderer.dispose(); renderer.forceContextLoss();
    if (window.__ps) delete window.__ps;
    G = null; L = null;
    root.innerHTML = '';
  };
  return cleanup;
}
