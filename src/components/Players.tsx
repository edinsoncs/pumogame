'use client';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {type Run,type Session} from '@/lib/scores';
import './players.css';

export async function api(data?:unknown,game=''){
  const r=await fetch('/api/player'+(game?'?game='+encodeURIComponent(game):''),{
    cache:'no-store',...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:JSON.stringify(data).length<60000}:{})
  });
  if(!r.ok)throw new Error(r.status===403?'Abre el enlace privado de tu establecimiento.':'No se pudo conectar. Inténtalo de nuevo.');
  return r.json()
}
const Context=createContext({session:null as Session|null,refresh:()=>{},change:()=>{}});
export function usePlayer(){return useContext(Context)}

/** Ask once per guest and retain unsent scores across page changes. */
export default function Players({children}:{children:React.ReactNode}){
  const [session,set]=useState<Session|null>(null),[error,fail]=useState(''),[busy,wait]=useState(false);
  const [switching,change]=useState(false),[pending,warning]=useState(false);
  const invite=useRef(''),path=usePathname();
  function refresh(){fail('');api().then(set).catch(e=>fail(e.message))}
  useEffect(()=>{
    invite.current ||= new URLSearchParams(location.hash.slice(1)).get('cliente')||'';
    if(invite.current)history.replaceState(history.state,'',location.pathname+location.search);
    refresh()
  },[]);
  useEffect(()=>{
    if(!session?.key)return;
    const key=session.key,storage='pumo.queue.'+key;
    let queue:Run[]=[],sending=false,closed=false;
    try{queue=JSON.parse(localStorage.getItem(storage)||'[]')}catch{}
    function persist(){try{localStorage.setItem(storage,JSON.stringify(queue))}catch{}}
    async function flush(){
      if(sending)return;sending=true;
      try{
        while(queue.length&&!closed){
          await api({action:'result',key,...queue[0]});queue.shift();persist()
        }
        if(!closed)warning(false)
      }catch{if(!closed)warning(true)}finally{sending=false}
    }
    const add=(e:Event)=>{queue.push((e as CustomEvent<Run>).detail);persist();void flush()};
    window.addEventListener('pumo-result',add);window.addEventListener('online',flush);
    const interval=setInterval(flush,15000);void flush();
    return ()=>{closed=true;clearInterval(interval);window.removeEventListener('online',flush);window.removeEventListener('pumo-result',add)}
  },[session?.key]);
  if(!session||!session.player||switching)return <div className="playerLobby arcadeEntry"><form onSubmit={async e=>{
    e.preventDefault();const fields=new FormData(e.currentTarget);wait(true);fail('');
    try{
      const data=await api({action:'profile',name:fields.get('name'),age:Number(fields.get('age')),invite:invite.current});
      set(data);change(false)
    }catch(e){fail((e as Error).message)}finally{wait(false)}
  }}>
    <div className="arcadeHero">
      <img className="arcadeLogo" src="/games/pumocman/home/wordmark.webp" alt="PUMO Games"/>
      <img className="arcadeMascot" src="/games/pumocman/home/purple_hero.webp" alt=""/>
      <img className="arcadeSlice" src="/games/pumocman/home/pizza_slice_center.webp" alt=""/>
      <svg className="arcadeStar" viewBox="0 0 64 64" aria-hidden="true"><path fill="#ffce34" stroke="#fff195" strokeWidth="4" strokeLinejoin="round" d="M32 4 41 22 61 25 46 39 50 59 32 49 14 59 18 39 3 25 23 22Z"/></svg>
    </div>
    <h1>{session?'¿Quién juega?':'PUMO Games'}</h1>
    {session&&<>
      <label>Nombre o apodo<span className="entryField"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></svg><input name="name" required maxLength={18} placeholder="Tu apodo" autoComplete="off" pattern="[\p{L}\p{M}0-9 ._\-]+" /></span></label>
      <label>Edad<span className="entryField"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20v-9h16v9M2 20h20M4 15q2 3 4 0t4 0 4 0 4 0M8 11V7m8 4V7M8 3v1m8-1v1"/></svg><select name="age" required defaultValue=""><option value="" disabled>Elige tu edad</option>{Array.from({length:110},(_,i)=><option key={i} value={i+1}>{i+1} {i?'años':'año'}</option>)}</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span></label>
      <button className="entryPlay" type="submit" disabled={busy}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 23 5 20Z"/></svg>{busy?'Guardando…':'Jugar'}</button>
      <p className="entryPrivacy"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>Tu edad es privada. En el ranking solo aparecen tu apodo y tus puntos.</p>
      {switching&&<button type="button" onClick={()=>{change(false);fail('')}}>Cancelar</button>}
      {session.local&&<small>Modo local · Resultados en este servidor</small>}
    </>}
    {error&&<p role="alert">{error}</p>}
    {!session&&(error?<button type="button" onClick={refresh}>Reintentar</button>:<p>Preparando tu partida…</p>)}
  </form></div>;
  return <Context.Provider value={{session,refresh,change:()=>change(true)}}>{children}
    {pending&&<div role="status" className="playerNotice">Resultado pendiente de sincronizar</div>}
    {path==='/ranking'&&session.local&&<div className="playerNotice">Prueba local · Datos en este servidor</div>}
  </Context.Provider>
}
