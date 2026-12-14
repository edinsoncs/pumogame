import {NextRequest,NextResponse} from 'next/server';
import {createHash,randomBytes,randomInt} from 'node:crypto';
import {cert,getApps,initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';

// Two-tablet PumoPolis rooms. Both tablets run the same seeded rules, so a room only stores the
// seed, the setup and the ordered list of decisions; each seat proves itself with a secret token.
const firebaseConfig={
  apiKey:'AIzaSyCVyD8So5iaG-aB_tqz34wXQiYkQgAp_Kk',
  authDomain:'trcsports-58e06.firebaseapp.com',
  projectId:'trcsports-58e06',
  storageBucket:'trcsports-58e06.firebasestorage.app',
  messagingSenderId:'162403255262',
  appId:'1:162403255262:web:cffd6cd636bd703420934f'
};
const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
const memory=process.env.NODE_ENV==='development'&&!raw;
const TTL=6*60*60*1000;
const MAX_MOVES=4000;
const ACTIONS=new Set(['roll','build','trade','accept','reject','buy','pass','bid','out','sell']);

type Move={n:number;s:number;a:Record<string,unknown>};
type Room={code:string;seed:number;setup:{len:string;mode:string};seats:string[];moves:Move[];status:'waiting'|'playing'|'closed';updated:number};

const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const response=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const alive=(r:Room|undefined):r is Room=>!!r&&r.status!=='closed'&&Date.now()-r.updated<TTL;
const rooms:Map<string,Room>=((globalThis as {__pumopolisRooms?:Map<string,Room>}).__pumopolisRooms??=new Map());

function collection(){
  const app=getApps().find(a=>a.name==='pumo')??initializeApp({...firebaseConfig,credential:cert(JSON.parse(raw!))},'pumo');
  return getFirestore(app,'game').collection('pumopolis_rooms')
}

/** Reads and optionally rewrites a room atomically. change returns the new room, or a status code to refuse. */
async function update(code:string,change:(r:Room|undefined)=>Room|number):Promise<Room|number>{
  if(memory){
    const out=change(rooms.get(code));
    if(typeof out!=='number')rooms.set(code,out);
    return out
  }
  const ref=collection().doc(code);
  return collection().firestore.runTransaction(async tx=>{
    const snap=await tx.get(ref);
    const out=change(snap.exists?snap.data() as Room:undefined);
    if(typeof out!=='number')tx.set(ref,out);
    return out
  })
}
async function read(code:string):Promise<Room|undefined>{
  if(memory)return rooms.get(code);
  const snap=await collection().doc(code).get();
  return snap.exists?snap.data() as Room:undefined
}

const int=(v:unknown,lo:number,hi:number)=>Number.isInteger(v)&&(v as number)>=lo&&(v as number)<=hi;
/** Copies only the fields a PumoPolis decision can carry; the rules reject anything impossible. */
function cleanMove(a:unknown):Record<string,unknown>|null{
  if(!a||typeof a!=='object')return null;
  const m=a as Record<string,unknown>;
  if(typeof m.a!=='string'||!ACTIONS.has(m.a))return null;
  const out:Record<string,unknown>={a:m.a};
  if(m.i!==undefined){if(!int(m.i,0,23))return null;out.i=m.i}
  if(m.a==='trade'){
    const lots=(v:unknown)=>Array.isArray(v)&&v.length<=24&&v.every(x=>int(x,0,23));
    if(!int(m.to,0,1)||!lots(m.give)||!lots(m.get)||!int(m.coins,-100000,100000))return null;
    Object.assign(out,{to:m.to,give:m.give,get:m.get,coins:m.coins})
  }
  return out
}
const view=(r:Room,from:number)=>({code:r.code,seed:r.seed,setup:r.setup,status:r.status,joined:r.seats.length>1,total:r.moves.length,moves:r.moves.slice(from)});

async function handle(req:NextRequest){
  if(!memory&&!raw)return response({error:'setup'},503);
  if(req.method==='GET'){
    const code=req.nextUrl.searchParams.get('code')||'';
    const from=Number(req.nextUrl.searchParams.get('from')||0);
    if(!/^\d{4}$/.test(code)||!int(from,0,MAX_MOVES))return response({},400);
    const r=await read(code);
    if(!r||Date.now()-r.updated>=TTL)return response({error:'gone'},404);
    return response(view(r,from))
  }
  const origin=new URL(req.headers.get('origin')||'https://invalid.invalid').host;
  if(req.headers.get('content-type')!=='application/json'||![req.headers.get('host'),req.headers.get('x-forwarded-host')].includes(origin))return response({},403);
  if(Number(req.headers.get('content-length'))>4000)return response({},413);
  const input=await req.json().catch(()=>null);
  if(!input||typeof input!=='object')return response({},400);

  if(input.action==='create'){
    const setup={len:['quick','short','normal','long'].includes(input.len)?input.len:'normal',mode:input.mode==='kids'?'kids':'normal'};
    const token=randomBytes(24).toString('hex');
    for(let k=0;k<12;k++){
      const code=String(randomInt(1000,10000));
      const out=await update(code,r=>alive(r)?409:{code,seed:randomInt(1,2**31),setup,seats:[digest(token)],moves:[],status:'waiting',updated:Date.now()});
      if(typeof out!=='number')return response({...view(out,0),seat:0,token})
    }
    return response({error:'busy'},503)
  }

  const code=typeof input.code==='string'?input.code:'';
  if(!/^\d{4}$/.test(code))return response({},400);

  if(input.action==='join'){
    const token=randomBytes(24).toString('hex');
    const out=await update(code,r=>!alive(r)?404:r.seats.length>1?409:{...r,seats:[...r.seats,digest(token)],status:'playing',updated:Date.now()});
    if(out===404)return response({error:'gone'},404);
    if(out===409)return response({error:'full'},409);
    return response({...view(out as Room,0),seat:1,token})
  }

  const token=typeof input.token==='string'?input.token:'';
  const seatOf=(r:Room)=>r.seats.indexOf(digest(token));

  if(input.action==='move'){
    const a=cleanMove(input.a);
    if(!a||!int(input.n,0,MAX_MOVES-1))return response({},400);
    const out=await update(code,r=>{
      if(!alive(r))return 404;
      const s=seatOf(r);
      if(s<0)return 401;
      if(r.status!=='playing')return 409;
      // The same move sent twice (a retry after a lost reply) is accepted once.
      if(r.moves[input.n]?.s===s&&JSON.stringify(r.moves[input.n].a)===JSON.stringify(a))return 200;
      if(r.moves.length!==input.n)return 409;
      return {...r,moves:[...r.moves,{n:input.n,s,a}],updated:Date.now()}
    });
    if(out===200||typeof out!=='number')return response({ok:true});
    return response({error:out===401?'seat':out===404?'gone':'order'},out)
  }

  if(input.action==='leave'){
    const out=await update(code,r=>!r?404:seatOf(r)<0?401:{...r,status:'closed',updated:Date.now()});
    return typeof out==='number'?response({},out):response({ok:true})
  }
  return response({},400)
}

export async function GET(req:NextRequest){
  try{return await handle(req)}
  catch(e){console.error('PumoPolis room API',(e as {code?:string}).code||'unavailable');return response({error:'unavailable'},503)}
}
export const POST=GET;
