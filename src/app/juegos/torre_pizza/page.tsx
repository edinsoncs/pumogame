'use client';
// /juegos/torre_pizza: the 3D stacking game, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/torre_pizza/torre_pizza.css';

const load = () => import('@/games/torre_pizza/engine');

/** Torre de Pizza route. */
export default function TorrePizzaPage() {
  return <GameHost load={load} className="tp-root" />;
}
