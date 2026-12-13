'use client';
// /juegos/pizza_rush: the delivery arcade game, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pizza_rush/pizza_rush.css';

const load = () => import('@/games/pizza_rush/engine');

/** Pizza Rush route. */
export default function Page() {
  return <GameHost load={load} className="pr-root" />;
}
