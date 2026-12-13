import * as THREE from 'three';
import type { clubs } from './clubs';

type Club = (typeof clubs)[number];
const stripes: Record<string,number> = { BAR:6, ATM:10, ATH:10, BET:12, RSO:10, ESP:8, GIR:10 };

/** A fitted shirt with the UV seam under one arm and a raised shoulder line. */
export function jerseyGeometry() {
  const shape = new THREE.CylinderGeometry(1,1,1,48,16,true,-Math.PI/2);
  const pos=shape.attributes.position, uv=shape.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const u=uv.getX(i), v=uv.getY(i), a=u*Math.PI*2;
    const shoulder=Math.max(0,(v-.66)/.34);
    const fold=.014*Math.cos(a*11+v*2)*(1-v);
    const radius=.56+.065*v+.055*Math.cos(v*Math.PI*2)+fold-.22*shoulder**2;
    pos.setXYZ(i,pos.getX(i)*radius,-.56+.83*v+.026*Math.cos(a*5)*(1-v),pos.getZ(i)*radius*.87);
  }
  shape.computeVertexNormals();
  return shape;
}

/** Draw the club's traditional colour layout with PUMO lettering and a squad number. */
export function printKit(ctx:CanvasRenderingContext2D,club:Club & {alternate?:boolean},number:number,away:string) {
  const keeper=number===1;
  const base=keeper?away:(club.main);
  const trim=keeper?'#17233b':club.accent;
  const bands=keeper||club.alternate?0:stripes[club.code];
  ctx.fillStyle=base; ctx.fillRect(0,0,1024,256);
  if(bands){
    ctx.fillStyle=trim;
    const w=1024/bands;
    for(let i=0;i<bands;i++)ctx.fillRect(i*w-w*.25,0,w*.5,256);
    ctx.fillRect(1024-w*.25,0,w*.25,256);
  }
  for(const x of [0,512,1024]){
    ctx.fillStyle=trim; ctx.fillRect(x-24,0,48,256);
    ctx.fillStyle=base; ctx.fillRect(x-11,0,22,256);
  }
  for(let x=0;x<1024;x+=8){
    ctx.fillStyle='rgba(0,0,30,.055)';ctx.fillRect(x,0,3,256);
  }
  ctx.fillStyle=trim;ctx.fillRect(0,0,1024,21);ctx.fillRect(0,238,1024,12);
  ctx.fillStyle=club.code==='RMA'&&!keeper?'#dca642':'#fff';ctx.fillRect(0,230,1024,5);
  const pale=['#ffffff','#ffdf00','#ffe338','#55ffcc','#ff9933'].includes(base);
  ctx.textAlign='center';ctx.lineJoin='round';
  function label(text:string,x:number,y:number,size:number,width:number){
    ctx.font='900 '+size+'px Arial, sans-serif';
    ctx.lineWidth=7;ctx.strokeStyle=pale?'#fff':'#201434';ctx.fillStyle=pale?'#181834':'#fff';
    ctx.strokeText(text,x,y,width);ctx.fillText(text,x,y,width);
  }
  label('PUMO',256,166,83,244);
  label(club.code,768,73,43,143);
  label(String(number),768,214,164,188);
  label(club.code,316,94,32,74);
}

export { stripes };
