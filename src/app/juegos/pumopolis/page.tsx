'use client';
// /juegos/pumopolis: the board game in 3D, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pumopolis3d/pumopolis3d.css';

const load = () => import('@/games/pumopolis3d/engine');

/** PumoPolis route (3D engine; the 2D engine stays in src/games/pumopolis as reference). */
export default function PumoPolisPage() {
  return <GameHost load={load} className="pp3-root" />;
}
