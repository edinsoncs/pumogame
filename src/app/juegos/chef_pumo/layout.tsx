// Tab title for /juegos/chef_pumo (the page itself is a client component).
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Chef Pumo · PUMO GAMES' };

/** Pass-through layout. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
