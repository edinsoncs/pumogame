// /juegos/<id> for the games that are not playable yet: cover, blurb and a way back.
import type { Metadata } from 'next';
import Club from '@/games/club/Club';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GAMES, cover } from '@/lib/games';
import '../soon.css';

type Props = { params: Promise<{ id: string }> };

/** Club and "muy pronto" games are built here; PumocMan and PumoPolis have their own folders. */
export function generateStaticParams() {
  return GAMES.filter(g => !g.ready || g.club).map(g => ({ id: g.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const g = GAMES.find(x => x.id === id);
  return { title: g ? `${g.title} · PUMO GAMES` : 'PUMO GAMES' };
}

/** "Muy pronto" page for one game. */
export default async function SoonPage({ params }: Props) {
  const { id } = await params;
  if(GAMES.some(x=>x.id===id && x.club))return <Club id={id} />;
  const g = GAMES.find(x => x.id === id && !x.ready);
  if (!g) notFound();
  return (
    <main className="soon">
      <img className="soon-cover" src={cover(g.id, 'desktop')} alt={g.title} />
      <h1>{g.title}</h1>
      <p className="soon-genre">{g.genre}</p>
      <p>{g.blurb}</p>
      <p className="soon-tag">¡Muy pronto en PUMO GAMES!</p>
      <div className="soon-row">
        <Link className="soon-btn ghost" href="/juegos">← Volver a los juegos</Link>
        <Link className="soon-btn" href="/juegos/pumocman">Jugar PumocMan</Link>
      </div>
    </main>
  );
}
