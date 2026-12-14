import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** First-person garden with nine projected touch targets. */
export function createGarden(root:HTMLElement){
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
  renderer.shadowMap.enabled=true;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.05,95);
  scene.fog=new T.Fog('#fff3c9',13,39);
  const pi=Math.PI;
  const sun=new T.DirectionalLight('#fff0c9',2.25);
  sun.position.set(-5,9,3);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.012;
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6});
  scene.add(sun,new T.HemisphereLight('#fffaff','#e9bb80',1.65));
  const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,28,18);
  const mats=new Map<string,T.MeshStandardMaterial>();
  function put(parent:T.Object3D,g:T.BufferGeometry,c:string|T.Material,x:number,y:number,z:number,w=1,h=1,d=1){
    if(typeof c==='string'&&!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}));
    const m=new T.Mesh(g,typeof c==='string'?mats.get(c)!:c);
    m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
  }
  function paint(draw:(c:CanvasRenderingContext2D)=>void){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;
    draw(canvas.getContext('2d')!);
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
  }
  const sky=paint(c=>{
    const g=c.createLinearGradient(0,0,0,125);
    g.addColorStop(0,'#2eaaf7');g.addColorStop(1,'#e1faff');c.fillStyle=g;c.fillRect(0,0,768,256)
  });
  scene.background=sky;
  put(scene,box,'#79bb38',0,-.96,-5,90,.5,90).receiveShadow=true;
  for(let i=0;i<15;i++){
    const x=(i-7)*4;
    put(scene,ball,i%2?'#75bd66':'#469a66',x,-1,-17-i%4,6,3+1.6*Math.cos(i*4),5);
    put(scene,ball,'#ffffff',x,5+Math.sin(i*12),-21,3,1.3,1.4);
    if(Math.abs(x)<4)continue;
    put(scene,box,'#8e522b',x,.45,-7,.45,3,.48);
    for(let n=0;n<3;n++)put(scene,ball,n===2?'#97c936':'#398e35',x+n-1,2+Math.cos(i+n),-7,1.45,1.8,1.45)
  }
  const wood=new T.MeshStandardMaterial({map:new T.TextureLoader().load('/games/club/oak.webp',t=>{t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;invalidate()})});
  for(let i=-16;i<=16;i++)put(scene,box,'#ffe9bd',i*.66,.08,-4.9,.51,1.65,.16);
  for(const y of [0,.62])put(scene,box,'#e6bb86',0,y,-4.75,22,.15,.13);
  const sign=paint(c=>{
    c.fillStyle='#bd0d34';c.fillRect(0,0,768,256);
    c.strokeStyle='#ffde71';c.lineWidth=13;c.strokeRect(12,12,744,232);
    c.fillStyle='#fffbea';c.font='1000 209px Arial';c.textAlign='center';c.fillText('PUMO',384,201)
  });
  for(const s of [-1,1])put(scene,box,wood,s*.88,.45,-3.9,.16,2.1,.19);
  put(scene,box,new T.MeshStandardMaterial({map:sign}),0,1.37,-3.75,2.65,.88,.15);
  const soil=paint(c=>{
    c.fillStyle='#844925';c.fillRect(0,0,768,256);
    for(let i=0;i<17000;i++){
      c.fillStyle=i%2?'#2f130943':'#ffb76a45';
      c.fillRect(Math.random()*768,Math.random()*256,Math.random()*6,Math.random()*4)
    }
  });
  const dirt=new T.MeshStandardMaterial({map:soil,bumpMap:soil,bumpScale:.035});
  const plank=new RoundedBoxGeometry(4.53,.39,.13,2,.03);
  const spots:T.Vector3[]=[];
  for(let j=0;j<3;j++){
    const z=(j-1)*1.66;
    put(scene,box,dirt,0,-.36,z,4.36,.72,1.47).receiveShadow=true;
    for(const s of [-1,1]){
      put(scene,plank,wood,0,-.11,z+s*.74);
      put(scene,box,wood,s*2.22,-.3,z,.14,.82,1.55);
      for(const x of [-2.08,2.08])put(scene,ball,'#4e3229',x,-.06,z+s*.81,.04,.04,.018)
    }
    for(let i=-1;i<=1;i++){
      const x=i*1.41;
      spots.push(new T.Vector3(x,0,z));
      put(scene,ball,'#411f18',x,0,z,.54,.08,.51);
      put(scene,new T.TorusGeometry(.51,.067,8,36),'#64321c',x,.028,z).rotation.x=pi/2;
    }
  }
  const leaf=new T.SphereGeometry(1,10,7);
  for(const s of [-1,1])for(let i=0;i<14;i++){
    const z=i*.58-4.9,x=s*(2.72+.29*Math.sin(i*8));
    for(let n=-1;n<=1;n++)put(scene,leaf,n?'#3a9426':'#75c42c',x+n*.2,-.18,z,.18,.61,.18).rotation.z=-n*.66;
    if(i%3===0){
      put(scene,leaf,'#ffb508',x,.39,z,.14,.14,.14);
      for(let j=0;j<7;j++)put(scene,leaf,'#fff4ca',x+.19*Math.cos(j*.898),.39+.19*Math.sin(j*.898),z-.04,.125,.125,.058)
    }
  }
  const tomato=new T.Group(),chile=new T.Group();scene.add(tomato,chile);
  const red=new T.MeshStandardMaterial({color:'#ff2313',roughness:.27});
  put(tomato,ball,red,0,0,0,.49,.43,.475);
  for(let i=0;i<6;i++){
    const a=pi*i/3;
    const tuft=put(tomato,leaf,'#278419',.15*Math.sin(a),.413,.15*Math.cos(a),.072,.053,.19);
    tuft.rotation.y=a
  }
  put(tomato,box,'#408518',0,.49,0,.075,.22,.07).rotation.z=-.29;
  for(const s of [-1,1]){
    put(tomato,ball,'#32132a',s*.167,.108,.438,.046,.069,.035);
    put(tomato,ball,'#fff',s*.167-.01,.135,.469,.015,.019,.012)
  }
  put(tomato,new T.TorusGeometry(.089,.019,8,20,pi),'#44152d',0,.01,.468).rotation.z=pi;
  const curve=new T.CatmullRomCurve3([new T.Vector3(-.43,-.28,0),new T.Vector3(.05,-.16,0),new T.Vector3(.24,.34,0)]);
  const pepper=new T.TubeGeometry(curve,24,1,16),pos=pepper.attributes.position;
  for(let j=0;j<=24;j++){
    const t=j/24,p=curve.getPointAt(t),r=.012+.22*Math.sin(t*1.83)*Math.min(1,(1-t)*9+.47);
    for(let k=0;k<=16;k++){
      const n=j*17+k,v=new T.Vector3().fromBufferAttribute(pos,n).sub(p).multiplyScalar(r).add(p);
      pos.setXYZ(n,v.x,v.y,v.z)
    }
  }
  pepper.computeVertexNormals();
  put(chile,pepper,new T.MeshStandardMaterial({color:'#b70527',roughness:.3}),0,0,0);
  put(chile,ball,'#328724',.24,.34,0,.18,.092,.17);
  put(chile,new T.CylinderGeometry(.038,.061,.28),'#247533',.19,.47,0).rotation.z=.44;
  for(const obj of [tomato,chile])obj.traverse(m=>{if(m instanceof T.Mesh)m.castShadow=true});
  let cells:HTMLButtonElement[]=[],frame=0,dead=false,since=0,selected=-1;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function invalidate(){if(!dead&&!frame)frame=requestAnimationFrame(draw)}
  function draw(now:number){
    frame=0;
    const t=reduced.matches?1:Math.min(1,(now-since)/(selected<0?215:340));
    for(const [index,obj] of [tomato,chile].entries()){
      const picked=index===selected;
      const scale=picked?1-t*t:selected>=0?1:1-(1-t)**3;
      obj.position.y=.48*scale+(picked?1.1*t:0);
      obj.rotation.z=picked?t*1.6:0;obj.scale.setScalar(Math.max(.001,scale))
    }
    renderer.render(scene,camera);
    if(t<1)invalidate()
  }
  function layout(){
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h)return;
    const aspect=w/h;
    camera.aspect=aspect;
    camera.position.set(0,4.15,5.7);
    camera.rotation.x=aspect<.8?-.57:-.51;
    camera.fov=Math.max(55,2*Math.atan(.415/aspect)*180/pi);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();renderer.setSize(w,h,false);
    cells.forEach((b,i)=>{
      const p=spots[i].clone();p.y=.49;
      const right=p.clone();right.x+=.66;right.project(camera);p.project(camera);
      const size=(right.x-p.x)*w;
      Object.assign(b.style,{left:(p.x+1)*w/2+'px',top:(1-p.y)*h/2+'px',width:size+'px',height:size*.83+'px'})
    });
    invalidate()
  }
  const resize=new ResizeObserver(layout);
  root.prepend(renderer.domElement);root.classList.add('garden3d');resize.observe(root);
  function show(a:number,b:number){
    tomato.position.copy(spots[a]);chile.position.copy(spots[b]);since=performance.now();selected=-1;invalidate()
  }
  show(4,2);layout();
  return {
    deal(buttons:HTMLButtonElement[]){cells=buttons;layout()},
    show,
    pick(correct:boolean){selected=correct?0:1;since=performance.now();invalidate()},
    dispose(){
      dead=true;resize.disconnect();cancelAnimationFrame(frame);
      scene.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}});
      sky.dispose();sun.shadow.dispose();renderer.dispose();root.classList.remove('garden3d')
    }
  }
}
