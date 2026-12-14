// PUMO GAMES: web app manifest, so tablets (Android/iPad) can install the site as a full-screen app.
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'PUMO GAMES',
    short_name: 'PUMO GAMES',
    description: 'Juegos de Pumo: PumocMan, PumoPolis y más, para niños, jóvenes y adultos.',
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'fullscreen',
    display_override: ['fullscreen', 'standalone'],
    orientation: 'any',
    background_color: '#2a0d6b',
    theme_color: '#2a0d6b',
    categories: ['games', 'kids', 'entertainment'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
