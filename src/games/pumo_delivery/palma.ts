import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Bake the coloured parts of each landmark into a single draw call.
function model() {
  const parts: THREE.BufferGeometry[] = [];
  function add(g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, angle = 0) {
    const c = new THREE.Color(color);
    const colors = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute('color', colors);
    g.rotateZ(angle).translate(x, y, z);
    parts.push(g);
  }
  const box = (c: string,x: number,y: number,z: number,w: number,h: number,d: number,a = 0) =>
    add(new THREE.BoxGeometry(w,h,d),c,x,y,z,a);
  const drum = (c: string,x: number,y: number,z: number,r: number,h: number,top = r) =>
    add(new THREE.CylinderGeometry(top,r,h,16),c,x,y,z);
  function finish() {
    const geometry = mergeGeometries(parts);
    parts.forEach(g => g.dispose());
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.83}));
    mesh.receiveShadow = true;
    return mesh;
  }
  return { add, box, drum, finish };
}

const stone = '#e0b778', cream = '#fff2cc', iron = '#244454', tile = '#b45232';

export function addBellver(scene: THREE.Object3D, edge: number) {
  const site = new THREE.Group();
  site.position.set(-edge-33,0,37);
  scene.add(site);
  let seed = 431;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  const tau = Math.PI*2;
  // Staggered courses of porous limestone, with recessed mortar and chipped edges.
  const pixels = new Uint8Array(512*512*4);
  const blocks = Array.from({length:128},()=>random()*32);
  for(let y=0;y<512;y++) for(let x=0;x<512;x++){
    const row=y>>5, u=(x+32*(row%2))%512, v=y%32;
    const seam=Math.min(u%64,63-u%64,v,31-v)+random()*1.6;
    const shade=211+blocks[row*8+(u>>6)]+random()*12+
      5*Math.sin(x*0.17+y*0.31)-(seam<2?54:seam<3?17:0)-(random()<0.035?30:0);
    const i=4*(y*512+x);
    pixels[i]=shade; pixels[i+1]=shade*0.98; pixels[i+2]=shade*0.92; pixels[i+3]=255;
  }
  const rock=new THREE.DataTexture(pixels,512,512);
  rock.colorSpace=THREE.SRGBColorSpace;
  rock.wrapS=rock.wrapT=THREE.RepeatWrapping;
  rock.generateMipmaps=true;
  rock.minFilter=THREE.LinearMipmapLinearFilter;
  rock.magFilter=THREE.LinearFilter;
  rock.needsUpdate=true;
  const walls=model(), trim=model(), grove=model();
  function tower(x:number,z:number,r:number,top:number,count:number){
    const h=top-6;
    const wall=new THREE.CylinderGeometry(r,r,h,count*2,12);
    const uv=wall.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*Math.round(tau*r/6),uv.getY(i)*h/6);
    walls.add(wall,'#f1d3a6',x,6+h/2,z);
    for(const [dy,w,height,c] of [[-1.05,0.06,0.29,'#89643f'],[-0.8,0.15,0.21,'#c59c6b'],
      [-0.56,0.27,0.23,'#f2d6a9'],[-0.23,0.19,0.46,'#d7b384'],[0,0.24,0.1,'#ffebc5']] as const)
      trim.add(new THREE.CylinderGeometry(r+w,r+w,height,count*2),c,x,top+dy,z);
    for(let j=0;j<count;j++){
      const a=tau*j/count, s=Math.sin(a), c=Math.cos(a);
      function block(color:string,y:number,d:number,width:number,height:number,depth:number){
        trim.add(new THREE.BoxGeometry(width,height,depth).rotateY(a),color,x+d*s,y,z+d*c);
      }
      const width=tau*r/count*0.59;
      block('#dfbd8d',top+0.46,r-0.18,width,0.94,0.68);
      block('#fae3b8',top+0.96,r-0.18,width+0.07,0.1,0.74);
      block('#b78f63',top-1.19,r,0.28,0.49,0.36);
      if(j%3===0){
        const y=top-3.6;
        block('#b58d64',y,r,0.88,1.9,0.13);
        block('#49382b',y,r+0.07,0.56,1.62,0.05);
        block('#211e1a',y+0.08,r+0.1,0.34,1.47,0.025);
        block('#ebcfa1',y-0.94,r+0.09,1,0.16,0.34);
        block('#f1d4a3',y+0.96,r+0.06,1,0.22,0.23);
      }
      if(j%4===1) block('#49382b',top-7.4,r,0.16,1.1,0.06);
    }
  }
  tower(0,0,12,18,48);
  for(let j=0;j<3;j++){
    const a=0.2+j*tau/3;
    tower(11.9*Math.sin(a),11.9*Math.cos(a),3.7,21,15);
  }
  // The detached keep connects to the rampart by a raised masonry arch.
  tower(18,-7,3.8,25,15);
  const direction=Math.atan2(18,-7);
  const bridge=new THREE.Group();
  bridge.rotation.y=direction;
  site.add(bridge);
  const arch=model();
  arch.box('#d3ae7e',0,17.6,13.8,2,1.3,5);
  for(const side of [-1,1]){
    arch.box('#f5d6aa',side*0.91,18.48,13.8,0.22,0.56,5);
    arch.add(new THREE.RingGeometry(1.95,2.52,20,1,0,Math.PI).rotateY(side*Math.PI/2),
      '#c8a479',side,15,13.75);
  }
  bridge.add(arch.finish());
  const masonry=walls.finish();
  masonry.material.map=rock; masonry.material.bumpMap=rock; masonry.material.bumpScale=0.22;
  const details=trim.finish();
  masonry.castShadow=details.castShadow=true;
  site.add(masonry,details);

  function elevation(x:number,z:number){
    const t=THREE.MathUtils.smoothstep(Math.hypot(x,z),13,31);
    const hill=8.4-9*t+Math.sin(Math.PI*t)*(Math.sin(x*0.64)+0.7*Math.cos(z*0.55));
    const foundation=7.6-8.2*THREE.MathUtils.smoothstep(Math.hypot(x-18,z+7),4.6,12);
    return Math.max(hill,foundation);
  }
  const slope=new THREE.PlaneGeometry(64,64,64,64).rotateX(-Math.PI/2);
  const pos=slope.attributes.position;
  const colors=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=elevation(x,z);
    pos.setY(i,y);
    const color=new THREE.Color('#586038').lerp(new THREE.Color('#bea675'),
      0.4+0.22*Math.sin(x*0.43+z*0.27)+0.24*random());
    colors.push(color.r,color.g,color.b);
  }
  slope.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  slope.computeVertexNormals();
  const ground=new THREE.Mesh(slope,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
  ground.receiveShadow=true; site.add(ground);
  for(let i=0;i<215;i++){
    const angle=random()*tau, d=16+14*random(), x=d*Math.sin(angle),z=d*Math.cos(angle);
    if(Math.hypot(x-18,z+7)<4.4) continue;
    const y=elevation(x,z), size=0.6+random()*0.8;
    if(i%4===0){
      grove.add(new THREE.SphereGeometry(1,6,4).scale(1.6,1,1.3),'#ab956e',x,y,z);
      continue;
    }
    const height=(i%3===0?3.5:1.2)*size;
    grove.drum('#634630',x,y+height/2-0.3,z,0.15,height+0.6,0.085);
    for(let k=0;k<3;k++){
      const leaf=new THREE.SphereGeometry(size,7,5).scale(1.35,0.87,1.23);
      grove.add(leaf,['#294c30','#456832','#708640'][k],x+size*Math.sin(k*2),y+height+k*0.42,z+size*Math.cos(k*2));
    }
  }
  site.add(grove.finish());
  return site;
}

export function addMills(scene: THREE.Object3D, edge: number) {
  const rotors: THREE.Mesh[] = [];
  const mills=model();
  for(let j=0;j<3;j++) {
    const z=71+j*12;
    mills.drum(stone,-edge-9,5,z,3.45,10,2.52);
    mills.drum(tile,-edge-9,11.25,z,2.9,2.5,0.05);
    mills.box(iron,-edge-5.8,1.65,z,0.3,3.3,1.65);
    const sails=model();
    for(let k=0;k<6;k++) {
      const a=k*Math.PI/3;
      sails.box('#784e31',2.65*Math.cos(a),2.65*Math.sin(a),0,5.3,0.13,0.12,a);
      sails.box(cream,3.55*Math.cos(a),3.55*Math.sin(a),0.1,3.3,0.69,0.08,a);
    }
    const rotor=sails.finish();
    rotor.position.set(-edge-5.6,9.3,z);
    rotor.rotation.y=Math.PI/2;
    scene.add(rotor); rotors.push(rotor);
  }
  scene.add(mills.finish());

  return rotors;
}

/** Scenic extensions outside the traffic grid. Coordinates use the same units as the roads. */
export function addPalma(scene: THREE.Scene, edge: number) {
  addBellver(scene, edge);

  const rotors=addMills(scene,edge);

  // Beach east of the marina, with a shallow blue strip and three moving foam lines.
  const shore=model();
  shore.box('#f5d399',76,0.03,edge+13,72,0.18,14);
  shore.box('#50c7cc',76,0.002,edge+22,72,0.035,5);
  function parasol(x:number,z:number,color:string) {
    shore.drum(iron,x,1.3,z,0.045,2.6);
    for(let j=0;j<10;j++) shore.add(new THREE.CylinderGeometry(0.08,1.65,0.65,2,1,false,j*Math.PI/5,Math.PI/5),
      j%2?cream:color,x,2.58,z);
  }
  const skin=['#a85e3a','#f0b37e','#79452d'];
  for(let j=0;j<10;j++) {
    const x=45+j*6.8,z=edge+9+(j%2)*4;
    const c=['#e3173e','#078e9e','#f29428'][j%3];
    parasol(x,z,c);
    shore.box(c,x+1.3,0.17,z,1.2,0.05,2.3);
    shore.drum(c,x+1.3,0.59,z,0.33,0.8);
    shore.drum(skin[j%3],x+1.3,1.2,z,0.23,0.46);
    shore.drum(cream,x+1.3,1.42,z,0.36,0.09);
    for (const side of [-1,1]) shore.box(skin[j%3],x+1.3+side*0.15,0.31,z+0.6,0.18,0.2,1.1);
  }
  for(let j=0;j<5;j++) {
    const x=-102+j*12,z=edge+2.7;
    parasol(x,z,'#d91338');
    shore.drum(cream,x,1,z,0.84,0.12);
    for(const side of [-1,1]) {
      shore.box(iron,x+side*1.14,0.47,z,0.55,0.9,0.6);
      shore.drum('#32878b',x+side*1.14,1.15,z,0.28,0.7);
      shore.drum(skin[j%3],x+side*1.14,1.76,z,0.23,0.48);
      shore.drum(cream,x+side*0.53,1.18,z,0.1,0.24);
    }
  }
  scene.add(shore.finish());
  const bikes = ['#da3042','#2a9895','#edaa33'].map((color,j)=>{
    const bike=model();
    for(const x of [-0.62,0.62]){
      bike.add(new THREE.TorusGeometry(0.38,0.045,6,18),iron,x,0.42,0);
      bike.box(color,x*0.68,0.69,0,0.08,0.75,0.08,Math.sign(x)*0.58);
    }
    bike.box(color,0,0.84,0,0.92,0.08,0.08);
    bike.box(iron,-0.16,0.84,0,0.19,0.75,0.24,0.25);
    bike.box(color,-0.09,1.36,0,0.36,0.69,0.44,-0.31);
    bike.drum(skin[j],0.04,1.88,0,0.22,0.41);
    bike.drum(cream,0.04,2.07,0,0.25,0.15);
    bike.box(skin[j],0.29,1.36,0,0.12,0.65,0.14,0.89);
    const rider=bike.finish(); scene.add(rider); return rider;
  });
  const foam = Array.from({length:3},()=>{
    const strip=new THREE.Mesh(new THREE.PlaneGeometry(72,0.26),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}));
    strip.rotation.x=-Math.PI/2;
    scene.add(strip); return strip;
  });

  // A small flock banks over the water. Wing tips flex about the body.
  const gulls=new THREE.InstancedMesh(new THREE.ConeGeometry(0.14,1.35,4).rotateZ(-Math.PI/2).translate(0.67,0,0),
    new THREE.MeshStandardMaterial({color:0xfffdf3}),16);
  gulls.frustumCulled=false; scene.add(gulls);
  const pose=new THREE.Object3D();
  return (t:number)=>{
    bikes.forEach((b,j)=>{
      b.position.set((t*4.8+j*81)%256-128,0.1,edge+0.78);
    });
    rotors.forEach((m,j)=>m.rotation.z=t*(0.38+j*0.04)+j);
    foam.forEach((m,j)=>{
      const u=(t*0.19+j/3)%1;
      m.position.set(76,0.045,edge+24-3.8*u);
      m.material.opacity=Math.sin(u*Math.PI)*0.7;
    });
    for(let j=0;j<8;j++){
      const a=t*0.13+j*0.64;
      pose.position.set(32+54*Math.sin(a),9+j*0.9+Math.sin(2*a),edge+14+18*Math.cos(a));
      for(let k=0;k<2;k++){
        pose.rotation.set(0,a+k*Math.PI,0.14+0.31*Math.sin(t*5+j),'YXZ');
        pose.updateMatrix(); gulls.setMatrixAt(j*2+k,pose.matrix);
      }
    }
    gulls.instanceMatrix.needsUpdate=true;
  };
}

// Both tourist vehicles retain the car footprint for junctions and collisions.
export function touristCab(tram:boolean) {
  const cab=model();
  const trim=tram?'#984328':'#087888';
  cab.box(cream,0,1.9,0,1.94,1.32,3.98);
  cab.box(iron,0,2.04,0,1.97,0.83,4.01);
  for(const z of [-1.94,-0.98,0,0.98,1.94])
    cab.box(trim,0,2.05,z,2,0.9,0.09);
  cab.box(trim,0,2.61,0,2.04,0.18,4.12);
  cab.box(trim,0,1.45,0,2,0.2,4.04);
  if(tram) cab.box(cream,0,2.79,0,1.48,0.22,3.48);
  const mesh=cab.finish();
  mesh.castShadow=true;
  return mesh;
}
