'use client';
// /juegos/pumo_golf: 3D mini golf through Ciudad Pizza, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pumo_golf/pumo_golf.css';

const load = () => import('@/games/pumo_golf/engine');

/** Pumo Golf route. */
export default function PumoGolfPage() {
  return <GameHost load={load} className="pg-root" />;
}
