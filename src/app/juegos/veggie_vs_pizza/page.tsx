'use client';
// /juegos/veggie_vs_pizza: the arena battle in 3D, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/veggie_vs_pizza3d/veggie_vs_pizza3d.css';

const load = () => import('@/games/veggie_vs_pizza3d/engine');

/** Veggie vs Pizza route. */
export default function VeggieVsPizzaPage() {
  return <GameHost load={load} className="vp3-root" />;
}
