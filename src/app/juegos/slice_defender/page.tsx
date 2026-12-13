'use client';
// /juegos/slice_defender: the tower-defence game in 3D, mounted from its engine module.
import GameHost from '@/components/GameHost';
import '@/games/slice_defender3d/slice_defender3d.css';

const load = () => import('@/games/slice_defender3d/engine');

/** Slice Defender route. */
export default function Page() { return <GameHost load={load} className="sd3-root" />; }
