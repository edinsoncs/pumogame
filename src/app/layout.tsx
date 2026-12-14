// PUMO GAMES: the app shell. Every page shares this layout; the games mount inside their own routes.
import type { Metadata, Viewport } from 'next';
import './globals.css';
import Players from '@/components/Players';
import ServiceWorker from '@/components/ServiceWorker';

export const metadata: Metadata = {
  title: 'PUMO GAMES',
  description: 'Juegos de Pumo: PumocMan, PumoPolis y más, para niños, jóvenes y adultos.',
  applicationName: 'PUMO GAMES',
  appleWebApp: {
    capable: true,
    title: 'PUMO GAMES',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  formatDetection: { telephone: false },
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
      <body>
        <Players>{children}</Players>
        <ServiceWorker />
      </body>
    </html>
  );
}
