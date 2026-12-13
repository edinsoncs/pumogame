'use client';
// Mounts a game engine into a div on the client only, and tears it down when the route changes.
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/** What every engine module exports: mount into root, return a cleanup. */
export type Nav = { go: (path: string) => void };
export type Engine = { mount: (root: HTMLElement, nav: Nav, opts?: Record<string, unknown>) => () => void };

/** Loads the engine with a dynamic import inside an effect, so nothing touches window on the server. */
export default function GameHost({ load, className, opts }: { load: () => Promise<Engine>; className: string; opts?: Record<string, unknown> }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    let cleanup: (() => void) | null = null, dead = false;
    const host=ref.current!;
    const touch=window.matchMedia('(any-pointer: coarse), (max-width: 1024px)');
    const syncTouch=()=>host.toggleAttribute('data-touch',touch.matches || navigator.maxTouchPoints>0);
    syncTouch();
    touch.addEventListener('change',syncTouch);
    document.body.classList.add('game-on');
    // Load before mount so one-time canvas textures include their icons.
    const icons = document.fonts.load('24px PumoIcons', '\uE600').catch(error => {
      console.warn('No se pudieron cargar los iconos de PUMO', error);
    });
    Promise.all([load(), icons]).then(([engine]) => {
      if (dead || !ref.current) return;
      cleanup = engine.mount(ref.current, { go: path => router.push(path) }, opts);
    });
    return () => { dead = true; touch.removeEventListener('change',syncTouch); document.body.classList.remove('game-on'); if (cleanup) cleanup(); };
  }, [load, router, opts]);
  return <div data-game-host="" ref={ref} className={className} />;
}
