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
    invite.current=new URLSearchParams(location.hash.slice(1)).get('cliente')||'';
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
  if(!session||!session.player||switching)return <div className="playerLobby"><form onSubmit={async e=>{
    e.preventDefault();const fields=new FormData(e.currentTarget);wait(true);fail('');
    try{
      const data=await api({action:'profile',name:fields.get('name'),age:Number(fields.get('age')),invite:invite.current});
      set(data);change(false)
    }catch(e){fail((e as Error).message)}finally{wait(false)}
  }}>
    <img src="/games/pumocman/home/purple_hero.webp" alt=""/>
    <strong>PUMO</strong><h1>{session?'¿Quién juega?':'PUMO Games'}</h1>
    {session&&<>
      <label>Nombre o apodo<input name="name" required maxLength={18} placeholder="Tu apodo" autoComplete="off" pattern="[\p{L}\p{M}0-9 ._\-]+" /></label>
      <label>Edad<select name="age" required defaultValue=""><option value="" disabled>Elige tu edad</option>{Array.from({length:110},(_,i)=><option key={i} value={i+1}>{i+1} {i?'años':'año'}</option>)}</select></label>
      <p>Los demás jugadores verán tu apodo y tus puntos. Tu edad es privada.</p>
      <button disabled={busy}>{busy?'Guardando…':'Jugar'}</button>
      {switching&&<button type="button" onClick={()=>{change(false);fail('')}}>Cancelar</button>}
      {session.local&&<small>Prueba local · Sin conexión a Firebase</small>}
    </>}
    {error&&<p role="alert">{error}</p>}
    {!session&&(error?<button type="button" onClick={refresh}>Reintentar</button>:<p>Preparando tu partida…</p>)}
  </form></div>;
  return <Context.Provider value={{session,refresh,change:()=>change(true)}}>{children}
    {pending&&<div role="status" className="playerNotice">Resultado pendiente de sincronizar</div>}
    {path==='/ranking'&&session.local&&<div className="playerNotice">Prueba local · Datos en este servidor</div>}
  </Context.Provider>
}
