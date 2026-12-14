import {NextRequest,NextResponse} from 'next/server';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {cert,getApps,initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import sharp from 'sharp';
import {games,lower,type Player,type Run} from '@/lib/scores';

// Server-only. No service credentials are bundled in the client.
const firebaseConfig={
 apiKey:'AIzaSyCVyD8So5iaG-aB_tqz34wXQiYkQgAp_Kk',
 authDomain:'trcsports-58e06.firebaseapp.com',
 projectId:'trcsports-58e06',
 storageBucket:'trcsports-58e06.firebasestorage.app',
 messagingSenderId:'162403255262',
 appId:'1:162403255262:web:cffd6cd636bd703420934f'
};
const secret=process.env.PUMO_CLIENT_KEY;
const local=process.env.NODE_ENV==='development'&&!process.env.FIREBASE_SERVICE_ACCOUNT&&!process.env.GOOGLE_APPLICATION_CREDENTIALS;
const dir='.pumo-preview';
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const cookie='pumo_guest';
const validGame=(id:string)=>games.some(g=>g.id===id);
const response=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
function db(){
  const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
  const app=getApps().find(a=>a.name==='pumo')??initializeApp({
    ...firebaseConfig,...(raw?{credential:cert(JSON.parse(raw))}:{})
  },'pumo');
  return getFirestore(app,'pumo-games')
}
type RecordRow={name:string;score:number;owner:string};
type Data={player:Player|null;runs:Record<string,Run>;best:Record<string,Record<string,RecordRow>>};
async function preview():Promise<Data>{
  try{return JSON.parse(await readFile(dir+'/data.json','utf8'))}
  catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;return {player:null,runs:{},best:{}}}
}
type Preview=Omit<Data,'player'>&{players:Record<string,Player>};
let pending=Promise.resolve();
async function action(req:NextRequest){
  const write=req.method==='POST';
  if(write&&(req.headers.get('content-type')!=='application/json'||new URL(req.headers.get('origin')||'https://invalid.invalid').host!==req.headers.get('host')))return response({},403);
  if(Number(req.headers.get('content-length'))>180000)return response({},413);
  const input=write?await req.json():{};
  const dev=local&&['localhost','127.0.0.1','[::1]'].includes(req.nextUrl.hostname);
  if(!dev&&(!secret||secret.length<32||local))return response({error:'setup'},503);
  const token=req.cookies.get(cookie)?.value||'';
  const uid=digest((secret||'preview')+token);
  const files=dev?await preview() as unknown as Preview:null;
  if(files)files.players??={};
  const store=dev?null:db();
  const profiles=store?.collection('players');
  const current=/^[a-f0-9]{64}$/.test(token)?files?files.players[uid]:(await profiles!.doc(uid).get()).data() as Player:undefined;
  const game=req.nextUrl.searchParams.get('game');
  if(!write&&!game)return response({player:current||null,key:current?uid.slice(0,20):'',local:dev,invite:!dev&&!current});
  const saveFile=async()=>{
    if(!files)return;
    await mkdir(dir,{recursive:true,mode:0o700});
    await writeFile(dir+'/save.tmp',JSON.stringify(files),{mode:0o600});
    await rename(dir+'/save.tmp',dir+'/data.json')
  };
  if(write&&input.action==='profile'){
    if(!current&&!dev&&(!secret||!timingSafeEqual(Buffer.from(digest(secret)),Buffer.from(digest(String(input.invite))))))return response({},403);
    const name=typeof input.name==='string'?input.name.trim():'',age=input.age;
    if(!/^[\p{L}\p{M}\d ._-]{1,18}$/u.test(name)||!Number.isInteger(age)||age<1||age>110)return response({},400);
    const fresh=randomBytes(32).toString('hex'),owner=digest((secret||'preview')+fresh);
    const player:Player={name,age};
    if(files)files.players[owner]=player;else await profiles!.doc(owner).create(player);
    await saveFile();
    const res=response({player,key:owner.slice(0,20),local:dev});
    res.cookies.set(cookie,fresh,{httpOnly:true,secure:!dev,sameSite:'lax',path:'/',maxAge:60*60*24*90});
    return res
  }
  if(!current)return response({},401);
  const board=async(id:string)=>{
    const order=lower(id)?1:-1;
    const rows=files?Object.values(files.best[id]||{}).sort((a,b)=>order*(a.score-b.score)).slice(0,50):
      (await store!.collection('boards/'+id+'/entries').orderBy('score',order===1?'asc':'desc').limit(50).get()).docs.map(d=>d.data() as RecordRow);
    return rows.map(r=>({name:r.name,score:r.score,mine:r.owner===uid}))
  };
  if(!write&&game==='all'){
    const all=await Promise.all(games.map(async g=>[g.id,await board(g.id)] as const));
    return response(Object.fromEntries(all))
  }
  if(!write&&game&&validGame(game))return response(await board(game))
  if(write&&input.action==='photo'){
    const player={...current};
    if(input.photo===null)delete player.photo;
    else{
      if(typeof input.photo!=='string'||input.photo.length>160000||!input.photo.startsWith('data:image/jpeg;base64,'))return response({},400);
      const data=await sharp(Buffer.from(input.photo.split(',')[1],'base64'),{limitInputPixels:1024*1024}).resize(192,192).jpeg({quality:82}).toBuffer();
      player.photo='data:image/jpeg;base64,'+data.toString('base64')
    }
    if(files)files.players[uid]=player;else await profiles!.doc(uid).set(player);
    await saveFile();return response({player})
  }
  if(write&&input.action==='result'&&input.key===uid.slice(0,20)){
    const {game,id,score}=input;
    if(!validGame(game)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||!Number.isFinite(score)||Math.abs(score)>1e8)return response({},400);
    const row={name:current.name,owner:uid,score};
    const run={game,id,score,at:Date.now()};
    const improves=(old?:number)=>old===undefined||(lower(game)?score<old:score>old);
    if(files){
      const board=files.best[game]??={};
      if(!files.runs[uid+id]){
        files.runs[uid+id]=run;
        if(improves(board[uid]?.score))board[uid]=row;
        await saveFile()
      }
    }else{
      const history=profiles!.doc(uid).collection('runs').doc(id),best=store!.doc('boards/'+game+'/entries/'+uid);
      await store!.runTransaction(async tx=>{
        const [prev,entry]=await tx.getAll(history,best);
        if(prev.exists)return;
        tx.create(history,run);
        if(improves(entry.get('score')))tx.set(best,row)
      })
    }
    return response({ok:true})
  }
  return response({},400)
}
/** Keep private data out of error responses and serialize preview writes. */
export async function GET(req:NextRequest){
  try{
    if(!local)return await action(req);
    const task=pending.then(()=>action(req));pending=task.then(()=>{},()=>{});return await task
  }catch(e){console.error('PUMO player API',(e as {code?:string}).code||'unavailable');return response({error:'unavailable'},503)}
}
export const POST=GET;
