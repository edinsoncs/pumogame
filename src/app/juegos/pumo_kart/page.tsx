'use client';
// /juegos/pumo_kart: the kart race, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pumo_kart/pumo_kart.css';

const load = () => import('@/games/pumo_kart/engine');

/** Pumo Kart route. */
export default function PumoKartPage() {
  return <GameHost load={load} className="pk-root" />;
}
