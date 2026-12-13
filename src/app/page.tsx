'use client';
// /: the PUMO GAMES home, the animated intro from the PumocMan engine. Its button opens /juegos.
import GameHost from '@/components/GameHost';
import '@/games/pumocman/pumocman.css';

const load = () => import('@/games/pumocman/engine');
const HOME = { start: 'intro' };

/** Home route. */
export default function HomePage() {
  return <GameHost load={load} className="pm-root" opts={HOME} />;
}
