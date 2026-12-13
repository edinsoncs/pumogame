import * as THREE from 'three';

type Burst = 'crumb' | 'perfect' | 'rescue' | 'crash' | 'record';
const palettes = {
  crumb: [0xffda82, 0xd98036, 0xffefb4],
  perfect: [0xffba12, 0xffec6a, 0xfffadc],
  rescue: [0x64eaff, 0xefffff, 0x43efbc],
  crash: [0xff9d36, 0xe34929, 0xffcd6c],
  record: [0xe3173e, 0x8a4dff, 0xffcf2e, 0xffffff]
};

/** Two reusable batches of particles. Their motion never affects the tower simulation. */
export function towerEffects(scene: THREE.Scene) {
  const star = new THREE.Shape();
  for (let i=0;i<10;i++) {
    const a=i*Math.PI/5, r=i%2 ? 0.46 : 1;
    const x=Math.sin(a)*r, y=Math.cos(a)*r;
    if (i===0) star.moveTo(x,y); else star.lineTo(x,y);
  }
  star.closePath();
  const pose=new THREE.Object3D(), tint=new THREE.Color();
  let seed=719;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  function batch(geometry: THREE.BufferGeometry, capacity: number) {
    const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false});
    const mesh=new THREE.InstancedMesh(geometry,material,capacity);
    mesh.count=0; mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    const pool=Array.from({length:capacity},()=>({
      pos:new THREE.Vector3(), vel:new THREE.Vector3(), life:0, spin:0, size:0, color:0
    }));
    let cursor=0;
    return {
      emit(x:number,y:number,r:number,type:Burst,n:number) {
        const colors=palettes[type], small=type==='crumb'||type==='crash';
        for(let i=0;i<n;i++){
          const p=pool[cursor++%capacity], a=(i+rand()*0.7)*Math.PI*2/n;
          const vx=Math.cos(a), vz=Math.sin(a), kick=1+rand()*2.2;
          p.pos.set(x+vx*r,y+0.07,vz*r);
          p.vel.set(vx*kick,(small?0.65:2.6)+rand()*(type==='record'?4:2),vz*kick*0.6);
          p.spin=(rand()-0.5)*15; p.life=(small?0.32:0.72)+rand()*0.38;
          p.size=(small?0.026:0.075)*(1+rand()); p.color=colors[i%colors.length];
        }
      },
      tick(dt:number,wind:number) {
        let n=0;
        for(const p of pool){
          if(p.life<=0 || (p.life-=dt)<=0) continue;
          p.vel.y-=10*dt; p.vel.x+=wind*dt*3;
          p.pos.addScaledVector(p.vel,dt);
          pose.position.copy(p.pos);
          pose.rotation.set(-0.25,Math.sin(p.life*6)*0.65,p.spin*p.life);
          pose.scale.setScalar(p.size*Math.min(1,p.life*5)); pose.updateMatrix();
          mesh.setMatrixAt(n,pose.matrix); mesh.setColorAt(n++,tint.setHex(p.color));
        }
        mesh.count=n;
        if(n){ mesh.instanceMatrix.needsUpdate=true; mesh.instanceColor!.needsUpdate=true; }
      },
      clear(){ mesh.count=0; pool.forEach(p=>p.life=0); },
      dispose(){ scene.remove(mesh); mesh.dispose(); geometry.dispose(); material.dispose(); }
    };
  }
  const stars=batch(new THREE.ShapeGeometry(star),64), crumbs=batch(new THREE.IcosahedronGeometry(1),42);
  return {
    burst(type:Burst,x:number,y:number,r:number,count:number){
      (type==='crumb'||type==='crash'?crumbs:stars).emit(x,y,r,type,count);
    },
    tick(dt:number,wind:number){ stars.tick(dt,wind); crumbs.tick(dt,wind); },
    clear(){ stars.clear(); crumbs.clear(); },
    dispose(){ stars.dispose(); crumbs.dispose(); }
  };
}
