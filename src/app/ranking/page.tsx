'use client';
import {useState,useEffect} from 'react';
import Link from 'next/link';
import {api,usePlayer} from '@/components/Players';
import {games,units,lower,type Entry} from '@/lib/scores';

/** Leaderboards expose aliases and scores only. Photos stay on the owner's profile. */
export default function RankingPage(){
  const {session,change,refresh}=usePlayer();
  const [game,pick]=useState('pumocman'),[rows,set]=useState<Entry[]|null>(null);
  const [error,fail]=useState(''),[busy,wait]=useState(false);
  useEffect(()=>{
    let live=true;set(null);fail('');
    api(undefined,game).then(r=>{if(live)set(r)}).catch(e=>{if(live)fail(e.message)});
    return ()=>{live=false}
  },[game]);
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
    <select aria-label="Juego" value={game} onChange={e=>pick(e.target.value)}>{games.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select>
    <p>Mejor resultado por jugador · {lower(game)?'Menos es mejor':'Más es mejor'}</p>
    {error&&<p role="alert">{error}</p>}
    {!rows&&!error&&<p>Cargando…</p>}
    {rows?.length===0&&<p>¡Juega la primera partida!</p>}
    <ol>{rows?.map((row,i)=><li className={row.mine?'mine':''} key={i}><span>{i+1}. {row.name}{row.mine?' (tú)':''}</span><b>{row.score} {units[game]||'pts'}</b></li>)}</ol>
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
