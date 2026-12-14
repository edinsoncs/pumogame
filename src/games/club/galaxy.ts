import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {art} from './config';

export function galaxy(root:HTMLElement,board:HTMLElement){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,5000);
  camera.position.z=2000;
  const sun=new T.DirectionalLight('#fff0df',2.2);sun.position.set(-4,7,5);
  scene.add(sun,new T.HemisphereLight('#fffaff','#857fff',1.65));
  const stage=new T.Group();scene.add(stage);
  function mesh(parent:T.Object3D,g:T.BufferGeometry,color:string,z:number){
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.38}));
    parent.add(m);m.position.z=z;return m
  }
  mesh(stage,new RoundedBoxGeometry(3.12,3.12,.21,5,.105),'#553dda',-.16);
  mesh(stage,new RoundedBoxGeometry(3.08,3.08,.08,4,.04),'#9bfaff',-.06);
  const loader=new T.TextureLoader();
  const portraits=['purple_hero','broccoli'].map(name=>{
    const map=loader.load(art+'home/'+name+'.webp');map.colorSpace=T.SRGBColorSpace;
    return map
  });
  const tile=new RoundedBoxGeometry(.975,.975,.14,5,.07);
  const disc=new T.CylinderGeometry(.42,.42,.09,48).rotateX(Math.PI/2);
  const face=new T.PlaneGeometry(.76,.76);
  const pieces=Array.from({length:9},(_,i)=>{
    const slot=mesh(stage,tile,'#463085',.03);slot.position.set(i%3-1,1-Math.floor(i/3),.03);
    const token=mesh(slot,disc,'#18eaff',.12);
    const icon=new T.Mesh(face,new T.MeshBasicMaterial({map:portraits[0],transparent:true}));
    token.add(icon);icon.position.z=.06;
    return {slot,token,icon,side:'',birth:0}
  });
  const worlds=['#ff7652','#4d3ee2'].map((color,index)=>{
    const group=new T.Group();scene.add(group);
    const globe=mesh(group,new T.SphereGeometry(1,56,36),'white',0);
    const c=document.createElement('canvas');c.width=c.height=512;
    const ctx=c.getContext('2d')!;
    ctx.fillStyle=color;ctx.fillRect(0,0,512,512);
    for(let i=0;i<32;i++){
      ctx.fillStyle=i%2?'#fff3':'#37186b22';
      ctx.fillRect(0,i*17,512,4+i%9)
    }
    ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=15;ctx.strokeStyle='#4b154e';
    ctx.fillStyle='#fffbea';ctx.font='1000 118px Arial';ctx.strokeText('PUMO',256,254);ctx.fillText('PUMO',256,254);
    ctx.font='900 83px Arial';ctx.fillStyle='#ffea54';ctx.strokeText('PIZZA',256,342);ctx.fillText('PIZZA',256,342);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const {position,uv}=globe.geometry.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,.5+.49*position.getX(i),.5+.49*position.getY(i));
    globe.material.map=map;globe.material.roughness=.85;
    const ring=mesh(group,new T.RingGeometry(1.13,1.42,96),index?'#6cffff':'#ffd788',0);
    ring.position.z=-1.05;ring.material.side=T.DoubleSide;ring.rotation.x=1.36;ring.rotation.y=.35;
    group.rotation.z=index?.28:-.32;
    return {group,globe}
  });
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let yaw=0,pitch=.19,down:PointerEvent|undefined,drag=false,initialX=0,initialY=0;
  function press(e:PointerEvent){
    if(!e.isPrimary||e.button!==0||(e.target as Element).closest('header,.clubEnd button'))return;
    down=e;drag=false;initialX=yaw;initialY=pitch
  }
  function move(e:PointerEvent){
    if(!down||down.pointerId!==e.pointerId)return;
    const dx=e.clientX-down.clientX,dy=e.clientY-down.clientY;
    if(!drag&&Math.hypot(dx,dy)<7)return;
    if(!drag)root.setPointerCapture(e.pointerId);
    drag=true;yaw=T.MathUtils.clamp(initialX+dx*.006,-.64,.64);pitch=T.MathUtils.clamp(initialY+dy*.005,-.4,.62)
  }
  function release(){down=undefined}
  function block(e:MouseEvent){if(drag&&e.detail){e.stopPropagation();drag=false}}
  const events=new AbortController(),opts={capture:true,signal:events.signal};
  root.addEventListener('pointerdown',press,opts);root.addEventListener('pointermove',move,opts);
  root.addEventListener('pointerup',release,opts);root.addEventListener('pointercancel',release,opts);
  root.addEventListener('click',block,opts);
  root.querySelector('.orbit')!.prepend(renderer.domElement);
  root.classList.add('space3d');
  let w=0,h=0,last=0;
  renderer.setAnimationLoop(now=>{
    if(now-last<30&&!down)return;last=now;
    if(w!==root.clientWidth||h!==root.clientHeight){
      w=root.clientWidth;h=root.clientHeight;
      renderer.setSize(w,h,false);Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix()
    }
    const t=reduce.matches?0:now/1000;
    stage.visible=!!board.offsetWidth&&!board.inert;
    if(stage.visible){
      // Match the projected plane to the native touch and keyboard targets.
      board.style.transform='rotateX('+(-pitch)+'rad) rotateY('+yaw+'rad)';
      const r=board.getBoundingClientRect();
      stage.position.set(w/2*-1+r.left+r.width/2,h/2-r.top-r.height/2,0);
      stage.rotation.set(pitch,yaw,0,'XYZ');stage.scale.setScalar(board.offsetWidth/3);
      pieces.forEach((p,i)=>{
        const b=board.children[i] as HTMLElement,side=b.dataset.side||'';
        p.token.visible=!!side;
        if(side!==p.side){
          p.side=side;p.birth=now;
          p.icon.material.map=portraits[side==='2'?1:0];
          p.token.material.color.set(side==='2'?'#ff7ace':'#44f5ff')
        }
        const bounce=reduce.matches?0:Math.max(0,1-(now-p.birth)/330);
        p.token.position.z=.124+.32*bounce*bounce;
        p.token.rotation.z=bounce*.65;
        p.slot.material.color.set(b.classList.contains('lit')?'#ffbc29':side==='1'?'#075bb0':side==='2'?'#942187':b.matches(':hover,:focus-visible')?'#7161ee':'#473398')
      })
    }
    worlds.forEach(({group,globe},i)=>{
      const sign=i?1:-1,wide=w>800,short=h<=520&&w>h;
      const radius=wide?Math.min(w*.093,h*.16):Math.min(w*.096,h*.061);
      const x=wide?w*.34:w*.345;
      group.position.set(sign*x+yaw*radius*.32,h*(short?.12:wide?.09:stage.visible?.145:.31)+Math.sin(t+i)*radius*.07+(pitch-.19)*radius*.4,-610);
      group.scale.setScalar(radius);
      globe.rotation.y=yaw*.48+.13*Math.sin(t*.65+i);globe.rotation.x=(pitch-.19)*.5
    });
    renderer.render(scene,camera)
  });
  return ()=>{
    events.abort();renderer.setAnimationLoop(null);
    scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});
    portraits.forEach(p=>p.dispose());renderer.dispose();root.classList.remove('space3d')
  }
}
