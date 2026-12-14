import * as T from 'three';
import type {Nav} from '@/components/GameHost';
import {score} from '@/lib/scores';
import {terrace} from '../pumo_disco/terrace';

export function mount(root:HTMLElement,nav:Nav){
  root.innerHTML=`<header><button>‹ Juegos</button><b>0 pts</b><b>5 pizzas</b></header>
    <output hidden></output><aside hidden><span></span><i><em></em></i></aside>
    <footer><strong>PUMO Pizza Curling 3D</strong>
    <span>Arrastra hacia abajo, apunta y suelta. Empuja las pizzas al centro. Cada una vale hasta 100 puntos.</span><button>Jugar</button></footer>`;
  const [leave,play]=root.querySelectorAll('button'),[points,count]=root.querySelectorAll('b');
  const menu=root.querySelector('footer')!,msg=root.querySelector('output')!,meter=root.querySelector('aside')!;
  const label=meter.querySelector('span')!,bar=meter.querySelector('em')!;
  leave.onclick=()=>nav.go('/juegos');
  const {scene,camera,renderer,canvas,box,mesh,mascot,pie,fitSky,animateBay,dispose}=terrace(root,true);
  const height=-1.52,center=-8.23,start=-2.86,radius=.355,drag=3.1;
  camera.rotation.x=-.19;
  const light=new T.DirectionalLight(0xffedda,1.25);
  light.position.set(-4,6,3);scene.add(light);

  // Painted rings, fine skate marks and frost embedded in the playing surface.
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=2048;
  const ctx=sheet.getContext('2d')!;
  const gradient=ctx.createLinearGradient(0,0,1024,0);
  ['#73b5c3','#ccebf1','#f8ffff','#cae7ed','#79b6c8'].forEach((c,i)=>gradient.addColorStop(i/4,c));
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,2048);
  const unit=204.8,cy=(11+center)*unit;
  ctx.fillStyle='#267392';ctx.fillRect(509,0,6,2048);ctx.fillRect(0,cy-3,1024,6);
  for(const [i,r] of [1.93,1.48,1.03,.55,.18].entries()){
    ctx.fillStyle=['#084b86','#fff9ed','#d4213e','#fff9ed','#f5a20c'][i];
    ctx.beginPath();ctx.arc(512,cy,r*unit,0,Math.PI*2);ctx.fill()
  }
  ctx.fillStyle='#b72945';ctx.fillRect(0,1280,1024,9);
  ctx.font='900 57px sans-serif';ctx.textAlign='center';ctx.fillStyle='#175479';
  ctx.fillText('P U M O    •    P A L M A',512,1410);
  for(let i=0;i<6200;i++){
    const x=Math.random()*1024,y=Math.random()*2048;
    ctx.strokeStyle=i%3?'#ffffff36':'#598bab18';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.random()*160-80,y+Math.random()*210);ctx.stroke()
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const ice=new T.Mesh(new T.PlaneGeometry(5,10),new T.MeshPhysicalMaterial({
    map,roughness:.31,clearcoat:.65,clearcoatRoughness:.18
  }));
  ice.rotation.x=-Math.PI/2;ice.position.set(0,height,-6);ice.receiveShadow=true;scene.add(ice);
  const navy='#0a2941',trim='#bc6f35';
  box(scene,navy,0,height-.21,-6,5.48,.39,10.36);
  for(const k of [-1,1]){
    const x=k*2.61;
    box(scene,trim,x,height,-6,.22,.29,10.2).castShadow=true;
    box(scene,navy,x,height+.15,-6,.23,.033,10.2);
    box(scene,'#71fdea',k*2.509,height+.047,-6,.026,.043,10.1).material.emissive.setHex(0x319c99);
    for(let i=0;i<17;i++)box(scene,'#f9d694',x,height+.17,-2-i*.5,i%2?.06:.14,.008,.021);
  }
  box(scene,navy,0,height,-11,5.4,.28,.14);
  const host=mascot();scene.add(host);host.position.set(-2.63,-.69,-8.32);host.scale.setScalar(1.52);
  const guide=new T.Group();scene.add(guide);
  for(let i=0;i<16;i++)mesh(guide,new T.CylinderGeometry(.036,.036,.012,12),navy,0,0,0);
  const prototype=pie();
  const stones=Array.from({length:5},(_,i)=>{
    const model=i?prototype.clone():prototype;scene.add(model);model.scale.setScalar(radius*2);
    const rim=mesh(model,new T.CylinderGeometry(.502,.475,.085,48),navy,0,-.061,0);
    rim.castShadow=true;
    return {model,v:new T.Vector2(),p:new T.Vector2(),spin:0}
  });
  let turn=0,moving=false,active=false,pointer=-1,power=0,angle=0,last=performance.now(),frame=0,feedback=0;
  const origin=new T.Vector2();
  function value(p:T.Vector2){
    const d=Math.hypot(p.x,p.y-center);
    return d<=.55?100:d<=1.03?75:d<=1.48?50:d<=1.93?25:0
  }
  function total(){return stones.slice(0,turn).reduce((sum,s)=>sum+value(s.p),0)}
  function reset(){
    turn=0;moving=false;pointer=-1;feedback=0;power=0;
    for(const [i,s] of stones.entries()){
      s.v.set(0,0);s.p.set(0,start);s.model.visible=i===0;s.spin=0
    }
    points.textContent='0 pts';count.textContent='5 pizzas';hint()
  }
  function hint(){
    guide.visible=false;bar.style.width='0';label.textContent='Arrastra hacia abajo y suelta'
  }
  reset();
  play.onclick=()=>{reset();active=true;meter.hidden=false;menu.hidden=true};
  function aim(e:PointerEvent){
    const reach=Math.min(210,canvas.clientHeight*.28);
    power=T.MathUtils.clamp((e.clientY-origin.y)/reach,0,1);
    angle=T.MathUtils.clamp((e.clientX-origin.x)/Math.min(canvas.clientWidth*.4,250),-1,1)*.52;
    const distance=power*8.6;
    guide.visible=true;
    guide.children.forEach((dot,i)=>{
      const t=.4+(distance-.4)*(i+1)/16;
      dot.position.set(Math.sin(angle)*t,height+.014,start-Math.cos(angle)*t);
      dot.visible=distance>.4&&Math.abs(dot.position.x+stones[turn].p.x)<2.4&&dot.position.z>-10.9
    });
    label.textContent='Fuerza '+Math.round(power*100)+' %';bar.style.width=power*100+'%'
  }
  canvas.onpointerdown=e=>{
    if(!active||moving||pointer!==-1||!e.isPrimary||e.button!==0)return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);origin.set(e.clientX,e.clientY);aim(e)
  };
  canvas.onpointermove=e=>{if(pointer===e.pointerId)aim(e)};
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===pointer){pointer=-1;hint()}};
  canvas.onpointerup=e=>{
    if(e.pointerId!==pointer)return;
    aim(e);pointer=-1;hint();
    if(power<.1)return;
    const s=stones[turn++];
    s.v.set(Math.sin(angle),-Math.cos(angle)).multiplyScalar(Math.sqrt(2*drag*power*8.6));
    s.spin=angle*5+2;moving=true;meter.hidden=true;
    count.textContent=(5-turn)+(turn===4?' pizza':' pizzas')
  };
  function step(dt:number){
    for(let i=0;i<turn;i++){
      const s=stones[i];
      s.p.addScaledVector(s.v,dt);
      s.v.setLength(Math.max(0,s.v.length()-drag*dt));
      s.model.rotation.y+=dt*s.spin;s.spin*=Math.exp(-2*dt);
      if(Math.abs(s.p.x)>2.5-radius){
        s.p.x=Math.sign(s.p.x)*(2.5-radius);s.v.x*=-.71
      }
      if(s.p.y< -10.55||s.p.y> -1.5){
        s.p.y=T.MathUtils.clamp(s.p.y,-10.55,-1.5);s.v.y*=-.56
      }
      for(let j=0;j<i;j++){
        const b=stones[j],normal=s.p.clone().sub(b.p),dist=normal.length();
        if(dist>=2*radius)continue;
        if(!dist)normal.set(1,0);else normal.divideScalar(dist);
        const overlap=radius-dist/2;
        s.p.addScaledVector(normal,overlap);b.p.addScaledVector(normal,-overlap);
        const impulse=.91*Math.min(0,s.v.clone().sub(b.v).dot(normal));
        s.v.addScaledVector(normal,-impulse);b.v.addScaledVector(normal,impulse);b.spin=impulse*.65
      }
    }
  }
  function settle(){
    moving=false;
    const pts=total();points.textContent=pts+' pts';
    if(turn===5){
      active=false;menu.hidden=false;menu.querySelector('strong')!.textContent=pts+' puntos';
      menu.querySelector('span')!.textContent='Puntos por pizza · '+stones.map(s=>value(s.p)).join(' + ');
      play.textContent='Otra partida';score(pts);return
    }
    const next=stones[turn];
    for(const x of [0,.78,-.78,1.56,-1.56,2.1,-2.1]){
      next.p.set(x,start);
      if(stones.slice(0,turn).every(s=>s.p.distanceTo(next.p)>radius*2))break
    }
    next.model.visible=true;meter.hidden=false;
    msg.textContent=value(stones[turn-1].p)+' pts en este tiro';feedback=.92
  }
  function resize(){
    camera.aspect=root.clientWidth/root.clientHeight;
    camera.fov=Math.max(55,360/Math.PI*Math.atan(.465/camera.aspect));
    camera.updateProjectionMatrix();fitSky();renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    renderer.setSize(root.clientWidth,root.clientHeight)
  }
  const observer=new ResizeObserver(resize);observer.observe(root);resize();
  function draw(now:number){
    const dt=Math.min(.09,(now-last)/1000);last=now;animateBay(now);
    host.rotation.y=.4+.2*Math.sin(now*.001);host.position.y=-.69+.06*Math.sin(now*.003);
    if(moving){
      const n=Math.ceil(dt*120);
      for(let i=0;i<n;i++)step(dt/n);
      points.textContent=total()+' pts';
      if(stones.every(s=>s.v.length()<.001))settle()
    }
    for(const s of stones)s.model.position.set(s.p.x,height+.079,s.p.y);
    if(turn<5)guide.position.x=stones[turn].p.x;
    feedback-=dt;msg.hidden=feedback<=0;
    renderer.render(scene,camera);frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw);
  return ()=>{cancelAnimationFrame(frame);observer.disconnect();dispose()}
}
