import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const bikes = [
  {id:'scooter', name:'Scooter', tip:'Fácil de conducir', speed:1, accel:1, turn:1, pitch:1},
  {id:'sport', name:'Sport 200', tip:'Más velocidad punta', speed:1.13, accel:1.08, turn:0.94, pitch:1.22},
  {id:'trail', name:'Trail 250', tip:'Giros más ágiles', speed:1.02, accel:1.04, turn:1.14, pitch:0.93},
  {id:'classic', name:'Clásica 350', tip:'Arranca más rápido', speed:1.04, accel:1.19, turn:0.9, pitch:0.81}
];

export function motorcycle(id:string, paint:T.Material, dark:T.Material, metal:T.Material, light:T.Material) {
  const trail=id==='trail', classic=id==='classic';
  const group=new T.Group();
  const parts=new Map<T.Material,T.BufferGeometry[]>();
  const gold=new T.MeshStandardMaterial({color:trail?0xd4a03e:0x555966,metalness:0.65,roughness:0.32});
  function put(mat:T.Material,g:T.BufferGeometry,x:number,y:number,z:number,angle=0){
    if(!parts.has(mat)) parts.set(mat,[]);
    const part=g.index?g.toNonIndexed():g;
    if(part!==g) g.dispose();
    parts.get(mat)!.push(part.rotateX(angle).translate(x,y,z));
  }
  function box(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,a=0){
    put(mat,new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*0.22),x,y,z,a);
  }
  function rod(mat:T.Material,x:number,y:number,z:number,r:number,h:number,a:number){
    put(mat,new T.CylinderGeometry(r,r,h,12),x,y,z,a);
  }
  // Tubular chassis, twin fork legs, swingarm, radiator and cylinder fins.
  box(dark,0,0.73,0,0.58,0.66,0.63);
  box(metal,0,0.91,0.42,0.47,0.38,0.1,-0.28);
  for(let i=0;i<6;i++) box(gold,0,0.78+i*0.058,0.08,0.67,0.032,0.44);
  for(const s of [-1,1]){
    rod(metal,s*0.18,1.19,0.96,0.046,1.64,-0.24);
    rod(trail?gold:dark,s*0.18,1.48,0.89,0.068,0.78,-0.24);
    rod(dark,s*0.18,0.5,-0.59,0.075,0.94,-1.34);
    rod(paint,s*0.24,0.94,-0.36,0.045,1.17,0.84);
    rod(metal,s*0.22,0.8,-0.69,0.048,0.74,0.46);
    for(let i=0;i<8;i++) rod(gold,s*0.22,0.6+i*0.05,-0.79+i*0.025,0.079,0.026,0.46);
    put(metal,new T.CylinderGeometry(0.18,0.18,0.07,24).rotateZ(Math.PI/2),s*0.32,0.63,-0.05);
    rod(metal,s*0.48,1.97,0.89,0.026,0.24,1.57);
    if(classic||s===-1){
      rod(metal,s*0.36,0.42,-0.22,0.055,0.94,1.57);
      rod(classic?metal:gold,s*0.38,0.55,-0.84,0.12,0.91,-1.29);
      rod(dark,s*0.38,0.685,-1.29,0.084,0.07,-1.29);
    }
    if(!classic) box(paint,s*0.31,1.18,0.44,0.13,0.36,0.7,-0.45);
  }
  box(paint,0,1.04,-0.76,0.63,0.22,1,-0.14);
  box(dark,0,1.23,-0.47,0.62,0.18,1.08,classic?0:0.1);
  box(paint,0,trail?1.26:0.98,1.22,0.35,0.09,trail?0.98:0.72,-0.07);
  if(classic){
    put(paint,new T.SphereGeometry(1,24,16).scale(0.42,0.31,0.54),0,1.34,0.34);
    rod(metal,0,1.64,1.08,0.25,0.3,Math.PI/2);
    rod(light,0,1.64,1.24,0.21,0.03,Math.PI/2);
  } else {
    box(paint,0,1.42,0.35,trail?0.66:0.84,0.5,0.88,-0.21);
    box(dark,0,1.61,1.05,0.61,0.48,0.32,-0.42);
    box(gold,0,trail?2:1.89,0.98,0.49,trail?0.52:0.27,0.06,-0.42);
    for(const s of [-1,1]){
      put(light,new T.BoxGeometry(0.23,trail?0.19:0.09,0.07).rotateZ(s*0.29),s*0.14,1.62,1.24);
      if(trail) box(paint,s*0.52,1.99,1.08,0.32,0.16,0.12);
    }
  }
  rod(metal,0,1.67,0.4,0.09,0.035,0);
  for(const [mat,list] of parts){
    const m=new T.Mesh(mergeGeometries(list),mat);
    m.castShadow=true; group.add(m); list.forEach(g=>g.dispose());
  }
  return group;
}

export function alloyRim(metal:T.Material){
  const parts:T.BufferGeometry[]=[new T.TorusGeometry(0.23,0.028,6,32).rotateY(Math.PI/2)];
  for(let i=0;i<7;i++) parts.push(new T.BoxGeometry(0.065,0.19,0.024).translate(0,0.13,0).rotateX(i*Math.PI*2/7));
  parts.push(new T.RingGeometry(0.09,0.16,32).rotateY(Math.PI/2).translate(0.085,0,0));
  const rim=new T.Mesh(mergeGeometries(parts),metal);
  parts.forEach(g=>g.dispose());
  return rim;
}
