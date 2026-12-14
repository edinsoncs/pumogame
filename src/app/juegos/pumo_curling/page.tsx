'use client';
import GameHost from '@/components/GameHost';
import '@/games/pumo_curling/curling.css';
const load=()=>import('@/games/pumo_curling/engine');
export default function PizzaCurling(){
  return <GameHost load={load} className="curling"/>;
}
