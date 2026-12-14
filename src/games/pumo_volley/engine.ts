import * as T from 'three';
import type {Nav} from '@/components/GameHost';
import {score} from '@/lib/scores';
import {terrace} from '../pumo_disco/terrace';

export function mount(root:HTMLElement,nav:Nav){
  root.innerHTML=`<header><button>‹ Juegos</button><b>Tú · 0</b><b>PUMO · 0</b></header>
    <output hidden></output><aside hidden><span></span><i><em></em></i></aside>
    <footer><strong>Pizza Beach Volley 3D</strong>
    <span>Saca con una flecha. Cuando se pongan verdes, toca cualquiera para recibir. Al ver «¡Remata!», elige un lado. Gana quien llegue a 5.</span><button>Jugar</button></footer>
    <nav hidden aria-label="Controles de juego"><button aria-label="Jugar a la izquierda">◀</button><button aria-label="Jugar a la derecha">▶</button></nav>`;
  const [leave,play]=root.querySelectorAll('button'),[mine,theirs]=root.querySelectorAll('b');
  const menu=root.querySelector('footer')!,msg=root.querySelector('output')!,cue=root.querySelector('aside')!;
  const label=cue.querySelector('span')!,bar=cue.querySelector('em')!;
  const controls=root.querySelector('nav')!;
  const pads=controls.querySelectorAll('button');
  pads.forEach((pad,i)=>{
    const press=()=>strike(i?1:-1);
    pad.onpointerdown=e=>{if(e.button===0){e.preventDefault();press()}};
    pad.onclick=e=>{if(e.detail===0)press()}
  });
  leave.onclick=()=>nav.go('/juegos');
  const {scene,camera,renderer,canvas,box,mesh,oval,mascot,fitSky,animateBay,dispose,white,violet,bake}=terrace(root,false,true);
  const fill=new T.DirectionalLight(0xfff1de,1.3);fill.position.set(-2,6,5);scene.add(fill);
  const floor=-1.78;
  function paint(size:number){
    const c=document.createElement('canvas');c.width=c.height=size;return c.getContext('2d')!
  }
  function texture(ctx:CanvasRenderingContext2D){
    const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
  }
  const sand=paint(768);
  sand.fillStyle='#edc48b';sand.fillRect(0,0,768,768);
  for(let i=0;i<110000;i++){
    const x=Math.random()*768,y=Math.random()*768;
    sand.fillStyle=i%2?'#84512235':'#fff7dd88';sand.fillRect(x,y,1+Math.random()*2,1.5)
  }
  for(let i=0;i<95;i++){
    sand.fillStyle='#89532114';sand.beginPath();sand.ellipse(Math.random()*768,Math.random()*768,9,23,Math.random()*3,0,7);sand.fill()
  }
  const grain=texture(sand);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(8,4);
  const court=box(scene,'#ffeacc',0,floor-.15,-5,40,.3,19);
  court.material.map=grain;court.material.bumpMap=grain;court.material.bumpScale=.035;court.receiveShadow=true;
  const teal='#00646c',gold='#ff9322';
  for(const k of [-1,1]){
    box(scene,teal,k*3.82,floor+.008,-7,.075,.014,11);
    box(scene,teal,0,floor+.01,-7+k*5.5,7.7,.014,.08);
    mesh(scene,new T.CylinderGeometry(.079,.079,2.77,24),white,k*4,-.4,-7).castShadow=true;
    mesh(scene,new T.CylinderGeometry(.135,.135,1.7,24),gold,k*4,-.92,-7);
    const x=k*6.2;
    mesh(scene,new T.CylinderGeometry(.035,.035,2.75,16),white,x,-.42,-11.8);
    for(let i=0;i<12;i++){
      const mat=i%2?white:(k===1?'#f5473f':teal);
      const panel=mesh(scene,new T.ConeGeometry(1.7,.7,3,1,true,i*Math.PI/6,Math.PI/6),mat,x,.73,-11.8);
      panel.castShadow=true;panel.material.side=T.DoubleSide
    }
    const towel=box(scene,k===1?'#e04335':teal,x,floor+.02,-10.8,1.2,.03,2.25);towel.rotation.y=k*.39
  }
  const net=paint(64);net.fillStyle='#18243772';net.fillRect(0,0,64,4);net.fillRect(0,0,4,64);
  const weave=texture(net);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(46,5);
  const screen=new T.Mesh(new T.PlaneGeometry(8,.86),new T.MeshBasicMaterial({map:weave,transparent:true,depthWrite:false}));
  screen.position.set(0,.322,-7);scene.add(screen);
  for(const h of [-.11,.75])box(scene,white,0,h,-7,8,.035,.045);
  // The head, shirt and shoes share a pivot at the neckline.
  const cpu=new T.Group();scene.add(cpu);cpu.scale.setScalar(1.7);cpu.position.x=-1.55;
  const head=mascot(true);head.position.y=.12;cpu.add(head);
  const jersey=paint(1024);
  jersey.fillStyle='#be1837';jersey.fillRect(0,0,1024,1024);
  for(let i=0;i<1024;i+=44){
    jersey.fillStyle='#df2442';jersey.fillRect(i,0,23,1024)
  }
  jersey.fillStyle='#ffca40';jersey.fillRect(0,905,1024,38);
  jersey.fillStyle='#fff9e6';jersey.fillRect(0,950,1024,74);
  jersey.textAlign='center';jersey.font='1000 193px Arial';
  jersey.save();jersey.translate(512,500);jersey.scale(.54,1.19);jersey.fillText('PUMO',0,0);jersey.restore();
  jersey.font='900 260px Arial';jersey.save();jersey.translate(512,805);jersey.scale(.37,1);jersey.fillText('07',0,0);jersey.restore();
  const shirt=new T.Mesh(new T.CylinderGeometry(.445,.406,.72,64,1,false,-Math.PI),new T.MeshStandardMaterial({map:texture(jersey),roughness:.89}));
  shirt.position.y=-.563;shirt.castShadow=true;cpu.add(shirt);
  mesh(cpu,new T.TorusGeometry(.41,.026,10,48),'#ffbc27',0,-.224,0).rotation.x=Math.PI/2;
  const arms=[-1,1].map(side=>{
    const arm=new T.Group();cpu.add(arm);arm.position.set(.414*side,-.297,0);
    oval(arm,violet,.14*side,-.258,.06,.114,.253,.12).rotation.z=side*.43;
    mesh(arm,new T.CylinderGeometry(.16,.154,.235,24),'#e52442',side*.054,-.074,.042).rotation.z=side*.46;
    mesh(arm,new T.CylinderGeometry(.159,.159,.039,24),'#ffc337',side*.103,-.169,.042).rotation.z=side*.46;
    oval(arm,white,.202*side,-.436,.132,.136,.14,.15);
    oval(cpu,violet,side*.206,-.941,0,.131,.163,.126);
    oval(cpu,white,side*.224,-1.055,.084,.186,.104,.243);
    bake(arm);return arm
  });
  const skin=paint(1024),relief=paint(1024);
  skin.fillStyle='#514438';skin.fillRect(0,0,1024,1024);
  relief.fillStyle='#151515';relief.fillRect(0,0,1024,1024);
  // Seams and the club print use the same spherical UVs as the leather.
  function edge(i:number,y:number){
    return 256+i*128+53*Math.sin((y-512)*Math.PI/512)
  }
  for(let j=-3;j<=6;j++){
    const path=new Path2D();
    for(let y=0;y<=1024;y+=4)path.lineTo(edge(j,y)+1.4,y);
    for(let y=1024;y>=0;y-=4)path.lineTo(edge(j+1,y)-1.4,y);
    path.closePath();
    skin.fillStyle=['#fff7db','#ffae12','#dc203b','#fff7db','#008b90','#ffbd25','#fff7db','#006879'][j+3];
    skin.fill(path);relief.fillStyle='#dbdbdb';relief.fill(path);
    relief.strokeStyle='#888';relief.lineWidth=3;relief.stroke(path);
    skin.strokeStyle='#ffffff63';skin.lineWidth=2;skin.stroke(path)
  }
  for(let y=0;y<1024;y+=5)for(let x=0;x<1024;x+=4){
    relief.fillStyle='#747474';relief.fillRect(x+y%2*2,y,1.7,2.4)
  }
  skin.save();skin.translate(318,512);skin.rotate(-.27);skin.scale(.54,1);
  skin.fillStyle='#063949';skin.textAlign='center';skin.font='1000 55px Arial';
  skin.fillText('PUMO',0,51);skin.font='bold 17px Arial';skin.fillText('BEACH   VOLLEY',0,75);
  skin.fillStyle='#f9ae12';skin.beginPath();skin.moveTo(-51,-72);skin.quadraticCurveTo(0,-95,51,-72);skin.lineTo(0,0);skin.closePath();skin.fill();
  skin.strokeStyle='#ce3024';skin.lineWidth=8;skin.beginPath();skin.moveTo(-49,-73);skin.quadraticCurveTo(0,-95,49,-73);skin.stroke();
  skin.fillStyle='#cc2632';
  for(const [x,y] of [[-21,-54],[15,-59],[1,-28]]){skin.beginPath();skin.arc(x,y,9,0,7);skin.fill()}
  skin.restore();
  const ball=new T.Group();scene.add(ball);
  const bumps=texture(relief);bumps.colorSpace=T.NoColorSpace;
  const shell=new T.Mesh(new T.SphereGeometry(.333,96,64),new T.MeshPhysicalMaterial({
    map:texture(skin),bumpMap:bumps,bumpScale:.0018,roughness:.46,clearcoat:.22,clearcoatRoughness:.35
  }));
  shell.castShadow=true;ball.add(shell);
  shell.rotation.order='YXZ';shell.rotation.y=-.68;shell.rotation.x=-.19;
  const shade=paint(128),radial=shade.createRadialGradient(64,64,0,64,64,64);
  radial.addColorStop(0,'#50251aaa');radial.addColorStop(1,'#45251000');shade.fillStyle=radial;shade.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(1.25,1.25),new T.MeshBasicMaterial({map:texture(shade),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);
  const contact=shadow.clone();contact.scale.set(1.75,1,1);scene.add(contact);
  const hands=[-1,1].map(side=>{
    const hand=new T.Group();scene.add(hand);
    oval(hand,'#007a84',0,-.23,.15,.117,.23,.124).rotation.x=-.57;
    for(const [y,c] of [[-.15,'#ffb61b'],[-.115,white]] as const){
      mesh(hand,new T.CylinderGeometry(.119,.119,.028,24),c,0,y,.094).rotation.x=-.57
    }
    oval(hand,white,0,0,0,.142,.135,.093);
    for(let j=0;j<4;j++)oval(hand,white,(j-1.5)*.064,.117,-.026,.038,.108-Math.abs(j-1.5)*.013,.052);
    oval(hand,white,-side*.12,.008,0,.062,.105,.068).rotation.z=side*.51;
    bake(hand);return hand
  });
  type Phase='menu'|'serve'|'out'|'in'|'set'|'point'|'end';
  let phase:Phase='menu',you=0,rival=0,rally=0,elapsed=0,duration=1,lift=0,reach=0,hit=0,frame=0,last=performance.now();
  const from=new T.Vector3(),to=new T.Vector3();
  function change(next:Phase){
    controls.hidden=next==='menu'||next==='point'||next==='end';
    phase=next;elapsed=0;cue.hidden=['menu','point','end'].includes(next);msg.hidden=next!=='point'
  }
  function fly(next:Phase,x:number,y:number,z:number,seconds:number,arc:number){
    from.copy(ball.position);to.set(x,y,z);duration=seconds;lift=arc;change(next)
  }
  function serve(){
    rally=0;cpu.position.x=-1.55;ball.rotation.set(0,0,0);change('serve')
  }
  function updateScore(){mine.textContent='Tú · '+you;theirs.textContent='PUMO · '+rival}
  play.onclick=()=>{you=rival=0;updateScore();menu.hidden=true;serve()};
  function point(won:boolean){
    if(won)you++;else rival++;
    updateScore();change('point');msg.textContent=won?'¡Punto para ti!':'Punto para PUMO'
  }
  function strike(side:number){
    if(phase==='in'&&elapsed/duration>=.51){
      hit=1;fly('set',0,-.25,-2.36,1.23,1.24);return
    }
    if(phase==='serve'||(phase==='set'&&elapsed/duration>=.39)){
      const smash=phase==='set';
      const precise=smash&&Math.abs(elapsed/duration-.68)<.15;
      reach=precise?2.45:smash?2.14:3.58;
      hit=1;fly('out',side*(precise?3.07:2.49),-.67,-10.65,precise?.82:1.13,smash?1.67:2.15)
    }
  }
  canvas.onpointerdown=e=>{if(e.isPrimary&&e.button===0)strike(e.clientX<canvas.getBoundingClientRect().left+canvas.clientWidth/2?-1:1)};
  function keys(e:KeyboardEvent){
    if(!e.repeat&&['ArrowLeft','ArrowRight',' '].includes(e.key)&&menu.hidden){
      e.preventDefault();strike(e.key==='ArrowLeft'?-1:1)
    }
  }
  window.addEventListener('keydown',keys);
  function resize(){
    camera.aspect=root.clientWidth/root.clientHeight;
    camera.fov=Math.max(59,360/Math.PI*Math.atan(.63/camera.aspect));
    camera.updateProjectionMatrix();fitSky();renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2300000/(root.clientWidth*root.clientHeight))));renderer.setSize(root.clientWidth,root.clientHeight)
  }
  const observer=new ResizeObserver(resize);observer.observe(root);resize();
  function draw(now:number){
    const dt=Math.min(.075,(now-last)/1000);last=now;elapsed+=dt;animateBay(now);
    const t=Math.min(1,elapsed/duration);
    hit=Math.max(0,hit-3*dt);
    if(phase==='serve'||phase==='menu'){
      ball.position.set(.387,-.265+.019*Math.sin(now*.003),-1.68);ball.rotation.y=.048*Math.sin(now*.002)
    }else if(phase==='point'){
      ball.position.y=Math.max(floor+.35,ball.position.y-dt*3);
      if(elapsed>1.12){
        if(Math.max(you,rival)===5){
          change('end');menu.hidden=false;menu.querySelector('strong')!.textContent=(you===5?'¡Victoria! ':'Fin del partido ')+you+' – '+rival;
          menu.querySelector('span')!.textContent='Prueba a rematar al lado contrario del rival.';
          play.textContent='Revancha';score(you)
        }else serve()
      }
    }else if(phase!=='end'){
      ball.position.lerpVectors(from,to,t);ball.position.y+=4*lift*t*(1-t);
      ball.rotation.x+=dt*4;ball.rotation.y+=dt*2;
      if(phase==='out'){
        cpu.position.x+=T.MathUtils.clamp(to.x-cpu.position.x,-reach*dt,reach*dt);
        if(t===1){
          if(Math.abs(to.x-cpu.position.x)>.88)point(true);
          else{
            rally++;fly('in',Math.sign(to.x)*.47,-.67,-1.69,Math.max(1.22,1.72-rally*.07),2.02)
          }
        }
      }else if(t===1)point(false)
    }
    const ready=phase==='in'&&elapsed/duration>=.51||phase==='set'&&elapsed/duration>=.39;
    const state=ready?'hit':phase;
    if(controls.dataset.state!==state){
      controls.dataset.state=state;
      cue.dataset.hit=String(ready);
    }
    const action=phase==='serve'?'Saca a un lado':phase==='in'?(ready?'¡Recibe!':'Prepárate'):phase==='set'?(ready?'¡Remata!':'Colocando…'):'En juego';
    if(label.textContent!==action)label.textContent=action;
    bar.style.width=(phase==='in'||phase==='set'?100*t:0)+'%';
    cpu.position.set(cpu.position.x,.18+.035*Math.sin(now*.004)+(phase==='out'?.28*t:0),-10.96);
    cpu.rotation.y=-cpu.position.x*.095;
    arms.forEach((arm,i)=>{arm.rotation.x=-(phase==='out'?t*1.52:.28);arm.rotation.z=(i*2-1)*(.11+.09*Math.sin(now*.004))});
    contact.position.set(cpu.position.x,floor+.021,cpu.position.z);
    shadow.position.set(ball.position.x,floor+.022,ball.position.z);
    const half=Math.tan(camera.fov*Math.PI/360);
    hands.forEach((hand,i)=>{
      const side=i*2-1;
      hand.position.set(side*(.36-.16*hit),-.79*half-.096+hit*.33,-1.28-.28*hit);
      hand.rotation.z=side*(-.38+.28*hit)
    });
    renderer.render(scene,camera);frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw);
  return ()=>{window.removeEventListener('keydown',keys);cancelAnimationFrame(frame);observer.disconnect();bumps.dispose();dispose()}
}
