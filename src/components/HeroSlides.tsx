'use client';
// Rotating hero banners at the top of the catalog. Each slide opens its game.
import { useEffect, useState } from 'react';

const SLIDES = [
  { id: 'pumopolis', title: 'PumoPolis', src: '/games/home/slides/pumopolis.webp' },
  { id: 'slice_defender', title: 'Slice Defender', src: '/games/home/slides/slice_defender.webp' },
  { id: 'pumo_delivery', title: 'PumoCocina & Reparto', src: '/games/home/slides/cocina_reparto.webp' },
  { id: 'pumo_pizzaiolo', title: 'PumoChef Challenge', src: '/games/home/slides/chef_challenge.webp' },
];
const INTERVAL = 5000;

/** Auto-advancing banner carousel with dots; pauses on hover and focus. */
export default function HeroSlides({ onPlay }: { onPlay: (id: string) => void }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI(n => (n + 1) % SLIDES.length), INTERVAL);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <section className="c-hero" aria-roledescription="carrusel" aria-label="Juegos destacados"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="c-track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {SLIDES.map((s, n) => (
          <button key={s.id} className="c-slide" onClick={() => onPlay(s.id)} aria-label={`Jugar ${s.title}`}
            aria-hidden={n !== i} tabIndex={n === i ? 0 : -1}>
            <img src={s.src} alt={s.title} loading={n === 0 ? 'eager' : 'lazy'} draggable={false} />
          </button>
        ))}
      </div>
      <div className="c-dots" role="tablist" aria-label="Elegir banner">
        {SLIDES.map((s, n) => (
          <button key={s.id} role="tab" aria-selected={n === i} aria-label={s.title} className={n === i ? 'on' : ''} onClick={() => setI(n)} />
        ))}
      </div>
    </section>
  );
}
