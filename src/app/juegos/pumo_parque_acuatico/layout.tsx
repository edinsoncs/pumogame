// Tab title for /juegos/pumo_parque_acuatico (the page itself is a client component).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'PUMO Parque Acuático · PUMO GAMES' };

/** Pass-through layout. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
