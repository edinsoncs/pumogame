'use client';
// /juegos/pumo_pizzaiolo: the 3D pizza kitchen, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pumo_pizzaiolo/pumo_pizzaiolo.css';

const load = () => import('@/games/pumo_pizzaiolo/engine');

/** Pumo Pizzaiolo 3D route. */
export default function PumoPizzaioloPage() {
  return <GameHost load={load} className="pz-root" />;
}
