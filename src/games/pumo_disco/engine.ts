import {terrace} from './terrace';
import * as T from 'three';
import type {Nav} from '@/components/GameHost';
import {score} from '@/lib/scores';

export function mount(root:HTMLElement,nav:Nav){
  root.innerHTML=`<header><button>‹ Juegos</button><b></b><b></b></header>
    <output hidden></output><footer><strong>PUMO Pizza Disco 3D</strong>
    <span>Apunta y suelta para lanzar. Anticipa el movimiento de las dianas. El centro vale 100 puntos.</span><button>Jugar</button></footer>`;
  const [leave,play]=root.querySelectorAll('button'),[points,count]=root.querySelectorAll('b');
  const menu=root.querySelector('footer')!,msg=root.querySelector('output')!;
  leave.onclick=()=>nav.go('/juegos');
  const {renderer,canvas,scene,camera,mesh,box,oval,ball,red,cream,plum,mascot,pie,bake,white,violet,fitSky,animateBay,dispose}=terrace(root);
  const boards=[-1,0,1].map((side)=>{
    const g=new T.Group();scene.add(g);
    box(g,plum,0,-1.94,-.15,.15,3,.18);
    const pumo=mascot();pumo.position.set(0,1.37,-.27);g.add(pumo);
    mesh(g,new T.TorusGeometry(.972,.04,12,72),'#d99549',0,0,-.17);
    mesh(g,new T.TorusGeometry(.241,.014,8,48),'#ffdf87',0,0,.003);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      oval(g,'#fff6b8',.974*Math.cos(a),.974*Math.sin(a),-.13,.024,.024,.019)
    }
    for(const [i,c] of [plum,red,cream,red,'#ffbc17'].entries()){
      const r=[1,.94,.71,.49,.25][i];
      mesh(g,new T.CylinderGeometry(r,r,.09,64),c,0,0,i*.05-.25).rotation.x=Math.PI/2
    }
    g.traverse(o=>{if(o instanceof T.Mesh && !o.material.transparent)o.castShadow=true});
    return {g,side,pumo,kick:0}
  });
  const pizza=pie();scene.add(pizza);
  const hand=new T.Group();scene.add(hand);
  oval(hand,violet,.426,-.476,-.642,.111,.115,.39).rotation.x=.22;
  mesh(hand,new T.CylinderGeometry(.123,.133,.079,36),white,.359,-.424,-.827).rotation.x=1.36;
  oval(hand,white,.323,-.418,-.993,.16,.085,.194);
  for(let i=0;i<4;i++){
    oval(hand,white,.189+i*.075,-.407,-1.144,.046,.054,.152-Math.abs(i-1.6)*.024)
  }
  oval(hand,white,.467,-.331,-.97,.057,.063,.133).rotation.x=.53;
  bake(hand);

  const fill=new T.DirectionalLight(0xffeddf,.94);fill.position.set(-2,4,6);scene.add(fill);
  const aim=new T.Vector2(),start=new T.Vector3(),goal=new T.Vector3();
  let active=false,flight=0,total=0,left=10,time=0,feedback=0,frame=0,last=performance.now();
  function resize(){
    const w=root.clientWidth,h=root.clientHeight;
    camera.aspect=w/h;
    camera.fov=Math.max(54,360/Math.PI*Math.atan(.61/camera.aspect));
    camera.updateProjectionMatrix();fitSky();renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h)
  }
  const observer=new ResizeObserver(resize);observer.observe(root);resize();
  function hud(){points.textContent=total+' pts';count.textContent=left+(left===1?' pizza':' pizzas')}
  hud();
  play.onclick=()=>{total=0;left=10;time=0;feedback=0;active=true;menu.hidden=true;hud()};
  function point(e:PointerEvent){
    const rect=canvas.getBoundingClientRect();
    aim.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
  }
  canvas.onpointerdown=e=>{
    if(!active||flight||!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);point(e)
  };
  canvas.onpointermove=point;
  canvas.onpointerup=e=>{
    if(!active||flight||e.button!==0||!e.isPrimary)return;
    point(e);start.copy(pizza.position);
    goal.set(aim.x,aim.y,.5).unproject(camera);
    goal.multiplyScalar(-9/goal.z);flight=.001;left--;hud()
  };
  function land(){
    const d=Math.min(...boards.map(({g})=>g.position.distanceTo(goal)));
    const n=d<=.25?100:d<=.49?75:d<=.71?50:d<=1?25:0;
    if(n)boards.find(({g})=>g.position.distanceTo(goal)===d)!.kick=1;
    total+=n;hud();feedback=.78;
    msg.textContent=n===100?'¡Al centro! +100':n?'+'+n+' pts':'¡Casi!';
    if(!left){
      active=false;menu.hidden=false;feedback=0;
      menu.querySelector('strong')!.textContent=total+' / 1000 puntos';
      menu.querySelector('span')!.textContent=total>=700?'¡Maestro de la pizza!':'Prueba a lanzar un poco por delante de la diana.';
      play.textContent='Otra partida';score(total)
    }
  }
  function draw(now:number){
    const dt=Math.min(.06,(now-last)/1000);last=now;
    time+=dt*(1+(10-left)*.09);
    animateBay(now);
    boards.forEach(board=>{
      const {g,side,pumo}=board;
      board.kick=Math.max(0,board.kick-dt*2.7);
      g.rotation.x=-.19*Math.sin(Math.PI*board.kick);
      pumo.position.y=1.37+.035*Math.sin(time*4+side)+.38*Math.sin(Math.PI*board.kick);
      pumo.rotation.y=-side*.28+aim.x*.19;
      pumo.rotation.z=.08*Math.sin(time*2+side);
      g.position.set(side*3.1+.44*Math.sin(time*1.55+side),.43*Math.sin(time*1.8+side*2)-.22,-9)
    });
    const half=Math.tan(camera.fov*Math.PI/360);
    hand.position.set(Math.min(.35,half*camera.aspect*.48)-.32,-half*.79+.4,0);
    hand.position.x+=aim.x*.07;
    hand.position.y+=Math.sin(now*.003)*.014;
    const reach=flight?Math.sin(flight*Math.PI):0;
    hand.rotation.x=-.11*reach;
    hand.position.y-=reach*reach*.66;
    hand.position.z=flight?-.21*Math.sin(flight*Math.PI*2):0;

    pizza.scale.setScalar(flight ? .66 + .34*flight : .66);
    if(flight){
      flight=Math.min(1,flight+dt/.46);
      pizza.position.lerpVectors(start,goal,flight);pizza.position.y+=2.6*flight*(1-flight);
      pizza.rotation.set(.32+flight*1.24,0,-.12*(1-flight));pizza.rotateY(flight*10);
      if(flight===1){flight=0;land()}
    }else{
      pizza.position.set(hand.position.x+.3,hand.position.y-.302,-1.14);
      pizza.rotation.set(.32,0,-.12)
    }
    feedback-=dt;msg.hidden=feedback<=0;
    renderer.render(scene,camera);frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw);
  return ()=>{
    cancelAnimationFrame(frame);observer.disconnect();
    dispose();
  }
}
