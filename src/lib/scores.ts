import {GAMES} from './games';

export const games=[...GAMES.map(({id,title})=>({id,title})),
  {id:'pumo_kart',title:'PUMO Kart'},{id:'pizza_rush',title:'Pizza Rush'},{id:'chef_pumo',title:'Chef PUMO'}];
export const units:Record<string,string>={
  pumo_kart:'s',pumo_golf:'golpes sobre par',pumo_parejas:'intentos',pumo_mosaico:'movimientos',
  pumo_hornos:'toques',pumo_intruso:'fallos',pumo_penaltis:'goles',pumo_parque_acuatico:'estrellas',
  torre_pizza:'m',pumo_tycoon:'clientes',pumo_huerto:'tomates',pumo_delivery:'monedas',
  pumo_salta:'ingredientes',pumo_pedidos:'pedidos'
};
export const lower=(game:string)=>['pumo_kart','pumo_golf','pumo_parejas','pumo_mosaico','pumo_hornos','pumo_intruso'].includes(game);
export type Player={name:string;age:number;photo?:string};
export type Run={id:string;game:string;score:number};
export type Entry={playerId:string;name:string;score:number;mine:boolean};
export type Session={player:Player|null;local:boolean;key:string};

/** Submit the result for the currently mounted game. */
export function score(value:number){
  const game=location.pathname.split('/')[2];
  if(!Number.isFinite(value)||!games.some(g=>g.id===game))return;
  window.dispatchEvent(new CustomEvent<Run>('pumo-result',{detail:{
    id:crypto.randomUUID(),game,score:Math.round(value*100)/100
  }}))
}
