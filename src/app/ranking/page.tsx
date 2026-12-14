'use client';
import {useState,useEffect} from 'react';
import Link from 'next/link';
import {api,usePlayer} from '@/components/Players';
import {games,units,lower,type Entry} from '@/lib/scores';
import {ICON,cover,gameHref,type IconName} from '@/lib/games';
import './ranking.css';

function Icon({name}:{name:IconName}){
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={ICON[name]}/></svg>
}
const views=[['Podio','trophy'],['General','grid'],['Top 5','star'],['Perfil','user']] as const;


const initial=(n:string)=>(n.trim()[0]||'?').toUpperCase();

/** Leaderboards expose aliases and scores only. Photos stay on the owner's profile. */
export default function RankingPage(){
  const {session,change,refresh}=usePlayer();
  const [view,choose]=useState(0);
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
  const players=boards?[...new Map(Object.values(boards).flat().map(r=>[r.playerId,r])).values()].sort((a,b)=>a.name.localeCompare(b.name)):[];
  const place=rows.findIndex(r=>r.mine);
  const position=games.findIndex(g=>g.id===game);
  const cycle=(step:number)=>pick(games[(position+games.length+step)%games.length].id);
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
      <div className="rkAvatar" aria-hidden="true">
        {i===0&&<svg className="rkCrown" viewBox="0 0 48 32"><path fill="#ffce39" stroke="#fff195" strokeWidth="2" d="M3 6l12 9L24 2l9 13 12-9-5 23H8Z"/></svg>}
        {r?initial(r.name):<img src={'/games/pumocman/home/'+['purple_hero','broccoli','carrot'][i]+'.webp'} alt=""/>}</div>
      <span className="rkName">{r?r.name:'Libre'}{r?.mine&&<span className="rkYou">TÚ</span>}</span>
      <span className="rkScore">{r?<>{r.score}<small>{unit}</small></>:'–'}</span>
      <div className="rkBlock" aria-label={`Puesto ${i+1}`}>{i+1}</div>
    </div>
  };
  const rest=rows.slice(3);
  return <main className="rk"><div className="rkWrap">
    <div className="rkTop">
      <Link className="rkBack" href="/juegos"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M12 3 5 10l7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg>Juegos</Link>
      <img className="rkLogo" src="/games/pumocman/home/wordmark.webp" alt="PUMO Games"/>
      <button className="rkAccount" onClick={()=>choose(3)} aria-label="Mi perfil"><img src={me.photo||'/games/pumocman/home/purple_hero.webp'} alt=""/><span>{me.name}</span></button>
    </div>
    <header className="rkHead">
      <h1>Ranking</h1>
      <span className="rkLive" role="status"><i/>{error?'Sin conexión':updated?'Actualizado '+new Date(updated).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}):'Conectando…'}</span>
    </header>
    <nav className="rkNav" aria-label="Ranking">{views.map(([label,icon],i)=><button key={label} aria-pressed={view===i} onClick={()=>choose(i)}><Icon name={icon}/>{label}</button>)}</nav>
    {error&&<p className="rkAlert" role="alert">{error}</p>}
    {!boards&&!error&&view!==3&&<p className="rkLoad">Cargando clasificación…</p>}
    {boards&&view===0&&<section className="rkSection rkArena" aria-label={`Clasificación de ${title}`}>
      <div className="rkPicker">
        <button aria-label="Juego anterior" onClick={()=>cycle(-1)}>‹</button>
        <label><img src={cover(game,'desktop')} alt=""/><b>{title}</b><span aria-hidden="true">⌄</span>
        <select aria-label="Elegir juego" value={game} onChange={e=>pick(e.target.value)}>{games.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
        <button aria-label="Juego siguiente" onClick={()=>cycle(1)}>›</button>
      </div>
      <p className="rkRule">{rows.length?'Mejor resultado por jugador · '+(lower(game)?'Menos es mejor':'Más es mejor'):'¡Consigue el primer puesto en este juego!'}</p>
      <div className="rkPodium" key={game}>{[1,0,2].map(slot)}</div>
      <div className="rkPersonal"><div><small>Tu posición</small><b>{place>=0?`#${place+1} · ${rows[place].score} ${unit}`:'Sin puesto en el top 50'}</b></div>
        <Link href={gameHref(game)}><Icon name="play"/>Jugar</Link>
      </div>
          {rest.length>0&&<ol className="rkList" start={4}>
            {rest.map((r,i)=><li key={i} className={`rkRow${r.mine?' mine':''}`}>
              <span className="rkPos">{i+4}</span>
              <span className="rkName">{r.name}{r.mine&&<span className="rkYou">TÚ</span>}</span>
              <span className="rkVal">{r.score} <small>{unit}</small></span>
            </li>)}
          </ol>}
      </section>}
      {boards&&view===1&&<section className="rkSection">
        <h2>Tabla general</h2>
        <div className="rkScroll"><table className="rkTable"><thead><tr><th scope="col">Jugador</th>{games.map(g=><th scope="col" key={g.id}>{g.title}</th>)}</tr></thead>
          <tbody>{players.length?players.map(n=><tr key={n.playerId} className={n.mine?'mine':''}><td>{n.name}</td>{games.map(g=>{const r=boards[g.id]?.find(x=>x.playerId===n.playerId);return <td key={g.id}>{r?r.score:'–'}</td>})}</tr>):<tr><td colSpan={games.length+1}>¡Juega la primera partida!</td></tr>}</tbody></table></div>
      </section>}
      {boards&&view===2&&<section className="rkSection">
        <h2>Top por juego</h2>
        <div className="rkCards">
          {games.map(g=>{const list=boards[g.id]||[];return <article key={g.id} className="rkCard">
            <button className="rkJump" onClick={()=>{pick(g.id);choose(0);window.scrollTo(0,0)}}><img src={cover(g.id,'desktop')} alt=""/>{g.title}<span>›</span></button>
            {list.length?<ol className="rkMini">{list.slice(0,5).map((r,i)=><li key={i} className={r.mine?'mine':''}><b>{i+1}</b><span>{r.name}</span><em>{r.score} {units[g.id]||'pts'}</em></li>)}</ol>:<p className="rkNote">Sin partidas todavía</p>}
          </article>})}
        </div>
      </section>}
    {view===3&&<section className="rkMe" aria-label="Mi perfil">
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
    </section>}
  </div></main>
}
