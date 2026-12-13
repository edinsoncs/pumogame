'use client';
// /juegos/pizza_bolos: 3D bowling in a pizzería, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pizza_bolos/pizza_bolos.css';

const load = () => import('@/games/pizza_bolos/engine');

/** Pizza Bolos route. */
export default function PizzaBolosPage() {
  return <GameHost load={load} className="pb-root" />;
}
