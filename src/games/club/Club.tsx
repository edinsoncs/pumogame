'use client';
import {useMemo} from 'react';
import GameHost from '@/components/GameHost';
import './club.css';
import './pairs.css';
import './worlds.css';
import './orbit.css';
const load=()=>import('./engine');
export default function Club({id}:{id:string}){
  const opts=useMemo(()=>({id}),[id]);
  return <GameHost load={load} opts={opts} className={id==='pumo_parejas'?'pumoClub pairsTable':'pumoClub'}/>;
}
