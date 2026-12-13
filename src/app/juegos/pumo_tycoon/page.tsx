'use client';
// /juegos/pumo_tycoon: the isometric pizzería tycoon, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pumo_tycoon/pumo_tycoon.css';

const load = () => import('@/games/pumo_tycoon/engine');

/** Pumo Pizzería Tycoon route. */
export default function PumoTycoonPage() {
  return <GameHost load={load} className="pt-root" />;
}
