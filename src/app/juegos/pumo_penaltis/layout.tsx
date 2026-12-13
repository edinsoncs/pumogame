// Tab title for /juegos/pumo_penaltis (the page itself is a client component).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'PUMO Penaltis · PUMO GAMES' };

/** Pass-through layout. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
