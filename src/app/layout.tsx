// PUMO GAMES: the app shell. Every page shares this layout; the games mount inside their own routes.
import type { Metadata, Viewport } from 'next';
import './globals.css';
import Players from '@/components/Players';

export const metadata: Metadata = {
  title: 'PUMO GAMES',
  description: 'Juegos de Pumo: PumocMan, PumoPolis y más, para niños, jóvenes y adultos.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#2a0d6b',
};

/** Root layout: Spanish, full-height body. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body><Players>{children}</Players></body>
    </html>
  );
}
