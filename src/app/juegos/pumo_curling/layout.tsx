// Tab title for /juegos/pumo_curling (the page itself is a client component).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'PUMO Pizza Curling 3D · PUMO GAMES' };

/** Pass-through layout. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
