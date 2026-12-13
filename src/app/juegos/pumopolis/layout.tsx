// Tab title for /juegos/pumopolis (the page itself is a client component).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'PumoPolis · PUMO GAMES' };

/** Pass-through layout. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
