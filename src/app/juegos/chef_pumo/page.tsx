'use client';
// /juegos/chef_pumo: the pizza-counter game, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/chef_pumo/chef_pumo.css';

const load = () => import('@/games/chef_pumo/engine');

/** Chef Pumo route. */
export default function ChefPumoPage() {
  return <GameHost load={load} className="cp-root" />;
}
