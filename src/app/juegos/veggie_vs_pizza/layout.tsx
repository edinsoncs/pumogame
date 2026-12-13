// Tab title for /juegos/veggie_vs_pizza (the page itself is a client component).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Veggie vs Pizza · PUMO GAMES' };

/** Pass-through layout. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
