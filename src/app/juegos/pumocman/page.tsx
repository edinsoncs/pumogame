'use client';
// /juegos/pumocman: the maze game in 3D, mounted from its engine module. (The 2D engine still serves / and /ranking.)
import GameHost from '@/components/GameHost';
import '@/games/pumocman3d/pumocman3d.css';

const load = () => import('@/games/pumocman3d/engine');

/** PumocMan route. */
export default function PumocManPage() {
  return <GameHost load={load} className="pm3-root" />;
}
