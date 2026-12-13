// Tab title for /ranking (the page itself is a client component).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Ranking · PUMO GAMES' };

/** Pass-through layout. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
