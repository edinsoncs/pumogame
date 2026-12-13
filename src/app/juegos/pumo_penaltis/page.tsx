'use client';
import GameHost from '@/components/GameHost';
import '@/games/sports/sports.css';

const load = () => import('@/games/sports/engine');
const opts = { sport: 'football' };

/** Play PUMO Penaltis. */
export default function GamePage() {
  return <GameHost load={load} className="pumoSport" opts={opts} />;
}
