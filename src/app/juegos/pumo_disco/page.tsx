'use client';
import GameHost from '@/components/GameHost';
import '@/games/pumo_disco/disco.css';
const load=()=>import('@/games/pumo_disco/engine');
export default function PizzaDisco(){
  return <GameHost load={load} className="disco"/>;
}
