import * as T from 'three';
import { stadium } from './stadium';
import { printKit } from '../pumo_futbol/shirts';
import { mascot,colours,type teams } from './players';
type Club=typeof teams[number];
const pi=Math.PI;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));

/** Stadium in metres. The goal line is z=0 and the spot is z=11. */
export function createMatch(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
  renderer.shadowMap.enabled=true;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,110);
  scene.background=new T.Color('#141f40');
  const sun=new T.DirectionalLight('#fff1dd',2.2);
  sun.position.set(-6,12,12);sun.target.position.set(0,0,6);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.012;
  const rim=new T.DirectionalLight('#bddeff',2);rim.position.set(4,5,-8);
  scene.add(sun,sun.target,rim,new T.HemisphereLight('#e5efff','#b4c294',1.45));
  function tex(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
    const el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d')!);
    const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
  }
  const grass=tex(1024,1024,c=>{
    c.fillStyle='#267636';c.fillRect(0,0,1024,1024);
    c.fillStyle='#388a44';c.fillRect(0,0,512,1024);
    for(let i=0;i<200000;i++){
      c.fillStyle=i%2?'#b8e76944':'#062c1966';
      c.fillRect(Math.random()*1024,Math.random()*1024,1.4,4);
    }
  });
  grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set(10,6);
  const white=new T.MeshStandardMaterial({color:0xffffff}),dark=new T.MeshStandardMaterial({color:0x14182b});
  const box=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,20,16);
  function put(parent:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,a=1,b=1,d=1){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(a,b,d);parent.add(m);return m
  }
  const field=put(scene,box,new T.MeshStandardMaterial({map:grass}),0,-.06,5,80,.12,48);
  field.receiveShadow=true;
  for(const z of [0,5.5,16.5])put(scene,box,white,0,.002,z,z===5.5?18.4:58,.004,.09);
  for(const s of [-1,1]){
    put(scene,box,white,s*9.15,.003,2.75,.09,.005,5.5);
    put(scene,box,white,s*3.66,1.22,0,.105,2.44,.105).castShadow=true;
  }
  put(scene,box,white,0,2.44,0,7.43,.11,.11).castShadow=true;
  put(scene,sphere,white,0,.005,11,.16,.006,.16);
  const net:number[]=[];
  for(let i=0;i<=48;i++){
    const x=(i/48-.5)*7.32;
    net.push(x,2.44,-1.7,x,2.44,0)
    for(let j=0;j<16;j++){
      const y=j*2.44/16;
      net.push(x,y,-1.7,x,y+2.44/16,-1.7);
      if(i<48)net.push(x,y,-1.7,x+7.32/48,y,-1.7);
    }
  }
  for(let j=0;j<=16;j++){
    const y=j*2.44/16;
    if(j===16)net.push(-3.66,y,-1.7,3.66,y,-1.7);
    for(const s of [-3.66,3.66])net.push(s,y,0,s,y,-1.7);
  }
  for(let j=1;j<11;j++){
    const z=-1.7*j/11;
    net.push(-3.66,2.44,z,3.66,2.44,z);
    for(const s of [-3.66,3.66])net.push(s,0,z,s,2.44,z)
  }
  let netMoving=false;
  const lines=new T.BufferGeometry();lines.setAttribute('position',new T.Float32BufferAttribute(net,3));
  scene.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.48})));
  const crowd=tex(2048,450,c=>c.drawImage(stadium(2048,1000,500),0,0,2048,326,0,0,2048,450));
  const board=tex(512,80,c=>{
    c.fillStyle='#d40836';c.fillRect(0,0,512,80);c.font='900 62px Arial';c.fillStyle='white';c.fillText('PUMO',34,63);c.fillText('PUMO',290,63)
  });
  board.wrapS=T.RepeatWrapping;board.repeat.x=9;
  for(const [map,y,h,z] of [[crowd,5.25,9,-9],[board,.46,.92,-8]] as const)
    put(scene,new T.PlaneGeometry(54,h),new T.MeshBasicMaterial({map}),0,y,z);
  const ball=put(scene,sphere,white,0,.115,11,.115,.115,.115);ball.castShadow=true;
  const patch=new T.CircleGeometry(.33,5);
  for(let i=0;i<12;i++){
    const y=1-(i+.5)/6,r=Math.sqrt(1-y*y),a=i*2.4;
    const m=put(ball,patch,dark,r*Math.sin(a),y,r*Math.cos(a));
    m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),m.position);
  }
  function athlete(keeper:boolean){
    const body=new T.Group();scene.add(body);
    const map=tex(1024,256,()=>{}),kit=new T.MeshStandardMaterial({map});
    const skin=new T.MeshStandardMaterial({color:keeper?0x9e5737:0xc78155});
    const fabric=new T.MeshStandardMaterial(),socks=new T.MeshStandardMaterial();
    const torso=put(body,new T.CylinderGeometry(.222,.176,.55,32,12,false,-pi/2),kit,0,.29,0,1,1,.62);
    const positions=torso.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      const v=positions.getY(i);
      if(v>.18){
        const scale=1-.48*((v-.18)/.095)**2;
        positions.setXYZ(i,positions.getX(i)*scale,v,positions.getZ(i)*scale);
      }
    }
    torso.geometry.computeVertexNormals();
    torso.scale.set(1.48,1,1.04);
    const head=new T.Group();body.add(head);head.position.y=.802;
    const leaves=new T.Group(),crown=new T.Group();head.add(leaves,crown);
    const green=new T.MeshStandardMaterial({color:'#349d28'});
    const buds=new T.MeshStandardMaterial();
    const pink=new T.MeshStandardMaterial({color:'#ff416e'});
    put(head,sphere,skin,0,0,0,.37,.335,.34);
    put(head,sphere,dark,0,-.116,.315,.135,.087,.035);
    put(head,sphere,pink,0,-.157,.336,.077,.038,.016);
    put(head,sphere,white,0,-.065,.346,.085,.023,.012);
    for(const s of [-1,1]){
      put(head,sphere,white,s*.131,.057,.304,.121,.143,.065);
      put(head,sphere,dark,s*.11,.054,.36,.065,.09,.032);
      put(head,sphere,white,s*.11-.021,.093,.391,.021,.025,.01);
      put(head,sphere,dark,s*.151,.212,.242,.077,.017,.023).rotation.z=-s*.32;
      put(leaves,sphere,green,s*.093,.346,0,.073,.169,.058).rotation.z=-s*.72;
    }
    for(let i=0;i<9;i++){
      const a=i*pi*2/9;
      put(crown,sphere,buds,.257*Math.cos(a),.253+.019*Math.cos(3*a),.19*Math.sin(a),.153,.14,.146);
    }
    put(crown,sphere,buds,0,.358,0,.23,.154,.197);
    put(body,sphere,dark,0,-.025,0,.267,.115,.209);
    const limbs=[-1,1].map(s=>{
      const arm=new T.Group(),leg=new T.Group();body.add(arm,leg);
      arm.position.set(s*.298,.419,0);leg.position.set(s*.137,-.04,0);
      const lower=new T.Group(),shin=new T.Group();arm.add(lower);leg.add(shin);
      lower.position.y=-.31;shin.position.y=-.423;
      function segment(p:T.Object3D,len:number,r:number,m:T.Material,y=0){
        put(p,new T.CapsuleGeometry(r,len-r*1.6,5,12),m,0,y-len/2,0)
      }
      segment(arm,.245,.088,fabric);segment(arm,.12,.06,skin,-.205);
      segment(lower,.285,.056,keeper?fabric:skin);
      put(lower,sphere,keeper?white:skin,0,-.31,0,keeper?.122:.085,.121,.091);
      segment(leg,.265,.104,dark);segment(leg,.22,.077,skin,-.204);
      segment(shin,.385,.066,socks);segment(shin,.054,.072,white,-.056);
      put(shin,sphere,dark,0,-.397,.062,.077,.065,.158);
      put(shin,sphere,keeper?white:fabric,0,-.438,.07,.078,.021,.153);
      return {arm,leg,lower,shin,s}
    });
    body.traverse(m=>{if(m instanceof T.Mesh)m.castShadow=true});
    let previous='';
    return (club:Club,n:number,side:number,t:number,run:number,clock:number,away:boolean,landing=0)=>{
      const kind=mascot(keeper,away,n);
      skin.color.set(colours[kind]);
      crown.visible=kind==='broccoli'||kind==='cauliflower';
      buds.color.set(kind==='broccoli'?'#10872c':'#fff5dc');
      leaves.visible=kind==='carrot'||kind==='eggplant';
      leaves.scale.y=kind==='carrot'?1.15:.88;
      head.rotation.y=keeper?.12*Math.sin(clock*3):-.45*(1-run);
      head.rotation.z=.045*Math.sin(clock*4);
      const keeperColour=away?'#ff9933':'#55ffcc';
      if(previous!==club.code+n){
        previous=club.code+n;
        printKit(map.image.getContext('2d')!,club,n,keeperColour);map.needsUpdate=true;
        fabric.color.set(keeper?keeperColour:club.main);socks.color.copy(fabric.color)
      }
      const leap=Math.sin(t*pi),stretch=side*t;
      if(keeper){
        body.position.set(stretch*1.66,.86+.33*leap-(.11+.33*landing)*Math.abs(stretch)+.022*Math.sin(clock*6),.32);
        body.rotation.z=-stretch*(1.35+.19*landing);body.rotation.x=.14;
      }else{
        body.position.set(-1.26+run*1.09,.92+.04*Math.sin(run*pi*4),12.3-run*1.05);
        body.rotation.set(0,pi-2.65*(1-run),-.16*run,'YXZ');
      }
      for(const {arm,leg,lower,shin,s} of limbs){
        const kick=s===-1?Math.sin(run*2*pi)*.43+run*.48+t*.54:-.36*Math.sin(run*2*pi);
        leg.rotation.z=s*(keeper?.37-.22*t:.12);
        leg.rotation.x=keeper?-.45+.4*t:-kick;
        shin.rotation.x=keeper?.76-.55*t:s===-1?1.13*Math.sin(run*pi)+.14:.16;
        arm.rotation.z=s*(keeper?.78+1.93*Math.abs(stretch):.29+run*.72);
        arm.rotation.x=keeper?-.36:kick*.62;
        lower.rotation.x=keeper?-.7+t*.56:-.56
      }
      torso.rotation.z=.015*Math.sin(clock*4)
    }
  }
  const striker=athlete(false),goalie=athlete(true);
  return {
    resize(w:number,h:number){
      renderer.setSize(w,h,false);camera.aspect=w/h;
      camera.fov=Math.max(32,Math.atan(.258/camera.aspect)*360/pi);camera.updateProjectionMatrix()
    },
    draw(shooter:Club,defender:Club,n:number,shot:number,dive:number,t:number,time:number,after:number,attack:boolean){
      const run=clamp(t/.46),u=clamp((t-.46)/.54),jump=Math.sin(u*pi/2);
      const dir=dive===2?0:dive;
      striker(shooter,n,0,jump-clamp(after*3)*1.75,run,time,!attack);goalie(defender,1,dir,jump,0,time,attack,clamp(after*3));
      const saved=shot===dive;
      ball.position.set(shot*2.62*u,.115+u*(shot?.91:1.04)+Math.sin(pi*u)*.64,11-u*(saved?10.4:12.58));
      const bounce=Math.min(after,.9);
      ball.position.z+=bounce*(saved?4:1.55);
      ball.position.x+=shot*bounce*(saved?1.8:-.45);
      const height=ball.position.y-.115;
      const speed=saved?2:0;
      const impact=Math.sqrt(speed*speed+19.6*height);
      const elapsed=bounce-(speed+impact)/9.8;
      ball.position.y=.115+Math.max(0,elapsed<0?height+speed*bounce-4.9*bounce*bounce:
        elapsed*(impact*.4-4.9*elapsed));
      ball.rotation.set(-u*16+bounce*9,u*shot*5,0);
      if(after>0 || t===0 && netMoving){
        const displacement=saved?0:.64*Math.sin(after*20)*Math.exp(-after*5);
        const vertices=lines.attributes.position;
        for(let i=0;i<net.length;i+=3){
          if(net[i+2]!==-1.7)continue;
          const radius=(net[i]-shot*2.62)**2+(net[i+1]-1.05)**2;
          vertices.setZ(i/3,-1.7-displacement*Math.exp(-radius*1.8));
        }
        vertices.needsUpdate=true;
        netMoving=displacement!==0;
      }
      camera.position.set(0,2.14+.27*u,19.65-u*1.35);
      camera.lookAt(0,.52+u*.36,5);renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});
      renderer.dispose()
    }
  }
}
