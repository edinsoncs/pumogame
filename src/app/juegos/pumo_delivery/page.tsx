'use client';
// /juegos/pumo_delivery: the 3D pizza delivery city, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/pumo_delivery/pumo_delivery.css';

const load = () => import('@/games/pumo_delivery/engine');

/** Pumo Delivery 3D route. */
export default function PumoDeliveryPage() {
  return <GameHost load={load} className="pd-root" />;
}
