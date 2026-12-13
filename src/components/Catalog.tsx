'use client';
// The PUMO GAMES catalog at /juegos: banner, filters, search and one card per game.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FILTERS, GAMES, ICON, cover, gameHref, type IconName } from '@/lib/games';

/** One of the catalog's inline icons. */
export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[name]} /></svg>;
}

/** Phones get the wide mobile covers, bigger screens the tall desktop ones. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = matchMedia('(max-width: 900px)');
    const upd = () => setNarrow(mq.matches);
    upd(); mq.addEventListener('change', upd);
    return () => mq.removeEventListener('change', upd);
  }, []);
  return narrow;
}

/** The catalog page body. Ready games open their route; the rest open their "muy pronto" page. */
export default function Catalog() {
  const router = useRouter();
  const narrow = useNarrow();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const toastT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const say = (msg: string) => {
    setToast(msg);
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(''), 1800);
  };
  useEffect(() => () => { if (toastT.current) clearTimeout(toastT.current); }, []);

  const go = (id: string) => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => router.push(gameHref(id)), 300);
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMES.filter(g => (filter === 'all' || g.tags.includes(filter)) && (!q || (g.title + ' ' + g.genre).toLowerCase().includes(q)));
  }, [filter, query]);

  const soon = (what: string) => () => say(`${what}: muy pronto`);

  return (
    <div className={'cat' + (leaving ? ' leave' : '')} aria-label="Catálogo PUMO GAMES">
      <div className="c-wrap">
        <header className="c-head">
          <button className="c-icon c-menu" onClick={soon('El menú')} aria-label="Menú"><Icon name="menu" /></button>
          <a className="c-logo" href="/" aria-label="PUMO GAMES, inicio">
            <img className="em" src="/games/pumocman/home/emblem.webp" alt="" />
            <img className="wm" src="/games/pumocman/home/wordmark.webp" alt="PUMO GAMES" />
          </a>
          <nav className="c-nav">
            <button className="on"><Icon name="home" />Inicio</button>
            <button onClick={soon('Juegos')}><Icon name="pad" />Juegos</button>
            <button onClick={() => router.push('/ranking')}><Icon name="trophy" />Ranking</button>
            <button onClick={soon('Las novedades')}><span className="dot"><Icon name="upd" /></span>Novedades</button>
          </nav>
          <label className="c-search" style={searchOpen ? { display: 'flex', width: '100%' } : undefined}>
            <Icon name="find" />
            <input ref={searchRef} type="search" placeholder="Buscar juegos..." aria-label="Buscar juegos" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          <button className="c-icon c-find" style={{ display: narrow && !searchOpen ? undefined : 'none' }} aria-label="Buscar"
            onClick={() => { setSearchOpen(true); say('Escribe el nombre del juego arriba'); setTimeout(() => searchRef.current?.focus(), 0); }}><Icon name="find" /></button>
          <button className="c-icon c-bell" onClick={soon('Los avisos')} aria-label="Avisos"><span className="dot" style={{ position: 'relative' }}><Icon name="bell" /></span></button>
          <button className="c-ava" onClick={() => router.push('/ranking')} aria-label="Ranking"><Icon name="user" /></button>
        </header>

        <button className="c-banner" onClick={() => go('pumocman')} aria-label="Jugar PumocMan">
          <img className="d" src="/games/pumocman/catalog/banners/pumoman_desktop.webp" alt="" />
          <img className="m" src="/games/pumocman/catalog/banners/pumoman_mobile.webp" alt="" />
        </button>

        <div className="c-row">
          <h2 className="c-title"><Icon name="pad" />PUMO GAMES&nbsp;<b>Catálogo</b><i /></h2>
          <div className="c-chips">
            {FILTERS.map(([k, n, ic]) => (
              <button key={k} className={'c-chip' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>
                {k === 'all' ? null : <Icon name={ic} />}{n}
              </button>
            ))}
          </div>
        </div>

        <div className="c-grid">
          {shown.map((g, i) => (
            <article key={g.id} className={'c-card' + (g.ready ? ' star' : '') + (g.wide ? ' wide' : '')} style={{ animationDelay: `${0.08 + i * 0.06}s` }}>
              <img src={cover(g.id, narrow ? 'mobile' : 'desktop')} alt={g.title} />
              {g.ready ? null : <span className="c-soon">PRONTO</span>}
              <div className="c-info">
                <h3>{g.title}</h3>
                <div className="c-genre"><Icon name={g.icon} /><span>{g.genre}</span></div>
                <button className="c-btn" onClick={() => go(g.id)}><Icon name={g.ready ? 'play' : g.kind} />{g.ready ? 'Jugar ahora' : g.btn}</button>
              </div>
            </article>
          ))}
          <p className="c-empty" style={{ display: shown.length ? 'none' : 'block' }}>No encontramos ese juego</p>
        </div>
      </div>

      <nav className="c-bnav">
        <button className="c-bn on"><Icon name="home" />Inicio</button>
        <button className="c-bn" onClick={soon('Juegos')}><Icon name="pad" />Juegos</button>
        <button className="c-bn" onClick={() => router.push('/ranking')}><Icon name="trophy" />Ranking</button>
        <button className="c-bn" onClick={soon('Las novedades')}><span className="dot"><Icon name="inst" /></span>Novedades</button>
        <button className="c-bn" onClick={soon('Las ofertas')}><Icon name="gift" />Ofertas</button>
      </nav>
      <div className={'c-toast' + (toast ? ' on' : '')} role="status">{toast}</div>
    </div>
  );
}
