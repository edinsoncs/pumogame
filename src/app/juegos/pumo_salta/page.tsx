'use client';
// /juegos/pumo_salta: the 3D platformer, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pumo_salta/pumo_salta.css';

const load = () => import('@/games/pumo_salta/engine');

/** Pumo Salta route. */
export default function PumoSaltaPage() {
  return <GameHost load={load} className="ps-root" />;
}
