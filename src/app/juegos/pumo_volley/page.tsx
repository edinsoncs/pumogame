'use client';
import GameHost from '@/components/GameHost';
import '@/games/pumo_volley/volley.css';
const load=()=>import('@/games/pumo_volley/engine');
export default function PizzaBeachVolley(){
  return <GameHost load={load} className="volley"/>;
}
