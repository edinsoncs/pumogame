// Tab title for /juegos/torre_pizza (the page itself is a client component).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Torre de Pizza · PUMO GAMES' };

/** Pass-through layout. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
