'use client';
import {useState,useEffect} from 'react';
import Link from 'next/link';
import {api,usePlayer} from '@/components/Players';
import {games,units,lower,type Entry} from '@/lib/scores';

/** Leaderboards expose aliases and scores only. Photos stay on the owner's profile. */
export default function RankingPage(){
  const {session,change,refresh}=usePlayer();
  const [game,pick]=useState('pumocman'),[boards,set]=useState<Record<string,Entry[]>|null>(null);
  const [error,fail]=useState(''),[busy,wait]=useState(false),[updated,stamp]=useState(0);
  const ready=!!session?.player;
  useEffect(()=>{
    if(!ready)return;
    let live=true;
    const load=()=>api(undefined,'all').then(r=>{if(live){set(r);fail('');stamp(Date.now())}}).catch(e=>{if(live)fail(e.message)});
    const later=()=>{setTimeout(load,1500)};
    void load();
    const timer=setInterval(load,5000);
    window.addEventListener('focus',load);window.addEventListener('online',load);window.addEventListener('pumo-result',later);
    return ()=>{live=false;clearInterval(timer);window.removeEventListener('focus',load);window.removeEventListener('online',load);window.removeEventListener('pumo-result',later)}
  },[ready]);
  const rows=boards?.[game]??null;
  const table=(id:string,list:Entry[])=><table className="rankTable"><thead><tr><th>#</th><th>Jugador</th><th>{units[id]||'pts'}</th></tr></thead>
    <tbody>{list.length?list.map((r,i)=><tr key={i} className={r.mine?'mine':''}><td>{i+1}</td><td>{r.name}{r.mine?' (tú)':''}</td><td>{r.score}</td></tr>):<tr><td colSpan={3}>Sin partidas todavía</td></tr>}</tbody></table>;
  const names=boards?[...new Set(Object.values(boards).flat().map(r=>r.name))].sort():[];
  const me=session?.player;
  if(!me)return null;
  async function photo(file?:File){
    wait(true);fail('');
    try{
      let photo:string|null=null;
      if(file){
        if(file.size>10000000)throw new Error('Elige una imagen de menos de 10 MB.');
        const bitmap=await createImageBitmap(file),size=Math.min(bitmap.width,bitmap.height);
        const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
        canvas.getContext('2d')!.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,192,192);
        bitmap.close();photo=canvas.toDataURL('image/jpeg',.84)
      }
      await api({action:'photo',photo});refresh()
    }catch{fail('No se pudo actualizar la foto. Inténtalo de nuevo.')}finally{wait(false)}
  }
  return <main className="playerLobby"><article>
    <Link href="/juegos">Volver a los juegos</Link>
    <strong>PUMO</strong><h1>Ranking</h1>
    <p>Sincronizado con la base de datos{updated?' · '+new Date(updated).toLocaleTimeString():''}</p>
    {error&&<p role="alert">{error}</p>}
    {!boards&&!error&&<p>Cargando…</p>}
    {boards&&<>
      <select aria-label="Juego" value={game} onChange={e=>pick(e.target.value)}>{games.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select>
      <p>Mejor resultado por jugador · {lower(game)?'Menos es mejor':'Más es mejor'}</p>
      {rows&&table(game,rows)}
      <h2>Tabla general</h2>
      <div className="rankScroll"><table className="rankTable"><thead><tr><th>Jugador</th>{games.map(g=><th key={g.id}>{g.title}</th>)}</tr></thead>
        <tbody>{names.length?names.map(n=><tr key={n} className={n===me.name?'mine':''}><td>{n}</td>{games.map(g=>{const r=boards[g.id]?.find(x=>x.name===n);return <td key={g.id}>{r?r.score:'–'}</td>})}</tr>):<tr><td colSpan={games.length+1}>¡Juega la primera partida!</td></tr>}</tbody></table></div>
      <h2>Ranking por juego</h2>
      {games.map(g=><section key={g.id} className="rankGame"><h3>{g.title}</h3>{table(g.id,boards[g.id]||[])}</section>)}
    </>}
    <img className="portrait" src={me.photo||'/games/pumocman/home/purple_hero.webp'} alt="Tu perfil"/>
    <b>{me.name}</b>
    <details><summary>Mi foto privada</summary>
      <p>Opcional. Solo se muestra en este perfil. Si compartes el navegador, otros usuarios podrían verla.</p>
      <input type="file" aria-label="Elegir foto" accept="image/*" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void photo(f);e.target.value=''}}/>
      {me.photo&&<button disabled={busy} onClick={()=>photo()}>Eliminar foto</button>}
    </details>
    <p>Al cambiar de jugador se pierde el acceso a este perfil anónimo.</p>
    <button onClick={change}>Cambiar jugador</button>
  </article></main>
}
