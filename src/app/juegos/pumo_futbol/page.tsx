'use client';
// /juegos/pumo_futbol: 3 vs 3 football with Pumo, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pumo_futbol/pumo_futbol.css';

const load = () => import('@/games/pumo_futbol/engine');

/** Pumo Fútbol route. */
export default function PumoFutbolPage() {
  return <GameHost load={load} className="pf-root" />;
}
