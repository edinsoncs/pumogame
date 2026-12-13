// /juegos: the PUMO GAMES catalog.
import type { Metadata } from 'next';
import Catalog from '@/components/Catalog';
import './catalog.css';

export const metadata: Metadata = { title: 'Juegos · PUMO GAMES' };

/** Catalog route. */
export default function JuegosPage() {
  return <Catalog />;
}
