'use client';
import {useState,useEffect} from 'react';
import Link from 'next/link';
import {api,usePlayer} from '@/components/Players';
import {games,units,lower,type Entry} from '@/lib/scores';
import './ranking.css';

const initial=(n:string)=>(n.trim()[0]||'?').toUpperCase();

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
  const rows=boards?.[game]??[];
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
  const unit=units[game]||'pts';
  const title=games.find(g=>g.id===game)?.title;
  const slot=(i:number)=>{
    const r=rows[i];
    return <div key={i} className={`rkStep p${i+1}${r?'':' empty'}`}>
      <div className="rkAvatar" aria-hidden="true">{r?initial(r.name):'?'}</div>
      <span className="rkName">{r?r.name:'Libre'}{r?.mine&&<span className="rkYou">TÚ</span>}</span>
      <span className="rkScore">{r?r.score:'–'}<small>{unit}</small></span>
      <div className="rkBlock" aria-label={`Puesto ${i+1}`}>{i+1}</div>
    </div>
  };
  const rest=rows.slice(3);
  return <main className="rk"><div className="rkWrap">
    <div className="rkTop">
      <Link className="rkBack" href="/juegos">&larr; Juegos</Link>
      <span className="rkLive" role="status"><i/>{updated?'En vivo · '+new Date(updated).toLocaleTimeString():'Conectando…'}</span>
    </div>
    <header className="rkHead">
      <small>PUMO GAMES</small>
      <h1>Ranking</h1>
      <p>Compite por el primer puesto en cada juego</p>
    </header>
    {error&&<p className="rkAlert" role="alert">{error}</p>}
    {!boards&&!error&&<p className="rkLoad">Cargando clasificación…</p>}
    {boards&&<>
      <div className="rkTabs" role="group" aria-label="Elegir juego">
        {games.map(g=><button key={g.id} type="button" className="rkTab" aria-pressed={g.id===game} onClick={()=>pick(g.id)}>{g.title}</button>)}
      </div>
      <section className="rkSection" aria-label={`Clasificación de ${title}`}>
        <p className="rkRule">Mejor resultado por jugador · {lower(game)?'Menos es mejor':'Más es mejor'}</p>
        {rows.length?<>
          <div className="rkPodium">{[1,0,2].map(slot)}</div>
          {rest.length>0&&<ol className="rkList" start={4}>
            {rest.map((r,i)=><li key={i} className={`rkRow${r.mine?' mine':''}`}>
              <span className="rkPos">{i+4}</span>
              <span className="rkName">{r.name}{r.mine&&<span className="rkYou">TÚ</span>}</span>
              <span className="rkVal">{r.score} <small>{unit}</small></span>
            </li>)}
          </ol>}
        </>:<p className="rkEmpty">Nadie ha jugado {title} todavía. ¡Sé el primero en el podio!</p>}
      </section>
      <section className="rkSection">
        <h2>Tabla general</h2>
        <div className="rkScroll"><table className="rkTable"><thead><tr><th scope="col">Jugador</th>{games.map(g=><th scope="col" key={g.id}>{g.title}</th>)}</tr></thead>
          <tbody>{names.length?names.map(n=><tr key={n} className={n===me.name?'mine':''}><td>{n}</td>{games.map(g=>{const r=boards[g.id]?.find(x=>x.name===n);return <td key={g.id}>{r?r.score:'–'}</td>})}</tr>):<tr><td colSpan={games.length+1}>¡Juega la primera partida!</td></tr>}</tbody></table></div>
      </section>
      <section className="rkSection">
        <h2>Top por juego</h2>
        <div className="rkCards">
          {games.map(g=>{const list=boards[g.id]||[];return <article key={g.id} className="rkCard">
            <h3>{g.title}</h3>
            {list.length?<ol className="rkMini">{list.slice(0,5).map((r,i)=><li key={i} className={r.mine?'mine':''}><b>{i+1}</b><span>{r.name}</span><em>{r.score} {units[g.id]||'pts'}</em></li>)}</ol>:<p className="rkNote">Sin partidas todavía</p>}
          </article>})}
        </div>
      </section>
    </>}
    <section className="rkMe" aria-label="Mi perfil">
      <img src={me.photo||'/games/pumocman/home/purple_hero.webp'} alt="Tu perfil"/>
      <b>{me.name}</b>
      <small>Jugador actual</small>
      <details>
        <summary>Mi foto privada</summary>
        <p>Opcional. Solo se muestra en este perfil. Si compartes el navegador, otros usuarios podrían verla.</p>
        <input type="file" aria-label="Elegir foto" accept="image/*" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void photo(f);e.target.value=''}}/>
        {me.photo&&<div className="rkActions"><button className="rkBtn ghost" disabled={busy} onClick={()=>photo()}>Eliminar foto</button></div>}
      </details>
      <div className="rkActions"><button className="rkBtn" onClick={change}>Cambiar jugador</button></div>
      <p className="rkNote" style={{gridColumn:'1/-1'}}>Al cambiar de jugador se pierde el acceso a este perfil anónimo.</p>
    </section>
  </div></main>
}
