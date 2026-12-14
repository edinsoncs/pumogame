import {drawTile} from './tileArt';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Eye-level pizzeria scene. The native controls follow the projected card faces. */
export function createTable(root:HTMLElement,game='parejas'){
  const arcade=game!=='parejas';
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.05,60);
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  const pi=Math.PI;
  const loader=new T.TextureLoader(),maps=new Map<string,T.Texture>();
  function load(url:string){
    if(!maps.has(url)){
      const map=loader.load(url,()=>invalidate());map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=4;maps.set(url,map)
    }
    return maps.get(url)!
  }
  function paint(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void){
    const c=document.createElement('canvas');c.width=width;c.height=height;draw(c.getContext('2d')!);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
  }
  const materials=new Map<string,T.MeshStandardMaterial>();
  function mat(color:string){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}));
    return materials.get(color)!
  }
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,24,16),plane=new T.PlaneGeometry();
  function add(parent:T.Object3D,g:T.BufferGeometry,m:string|T.Material,x:number,y:number,z:number,w=1,h=1,d=1){
    const obj=new T.Mesh(g,typeof m==='string'?mat(m):m);
    obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
  }
  const wood=load('/games/club/oak.webp');wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(2,1.3);
  const oak=new T.MeshStandardMaterial({map:wood,roughness:.65,bumpMap:wood,bumpScale:.035});
  const gold=new T.MeshStandardMaterial({color:'#ffbb58',metalness:.38,roughness:.32});
  scene.background=new T.Color('#552624');
  scene.add(new T.HemisphereLight('#fff5e3','#e2a577',1.45));
  const key=new T.DirectionalLight('#fff2d6',2.15);
  key.position.set(-4,8,-2);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.009;
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6});
  scene.add(key);
  const table=add(scene,new RoundedBoxGeometry(14,.38,8,3,.14),oak,0,-.19,0);
  table.receiveShadow=true;
  // Tiled kitchen wall, counters and a glowing brick oven across the table.
  const brick=paint(1024,512,c=>{
    c.fillStyle='#653527';c.fillRect(0,0,1024,512);
    for(let i=0;i<10;i++)for(let j=-1;j<10;j++){
      c.fillStyle=['#a85538','#b95d3a','#99412c','#ab4932'][(i*7+j+4)%4];
      c.fillRect(j*110+i%2*55,i*52,106,48)
    }
  });
  add(scene,plane,new T.MeshStandardMaterial({map:brick}),0,2,-9,30,14);
  add(scene,cube,'#203c3b',0,-1.15,-7,26,3,3);
  add(scene,cube,oak,0,.4,-7,26,.22,3.2);
  for(let i=-6;i<=6;i++)add(scene,cube,gold,i*1.65,-.65,-5.47,.045,2,.045);
  add(scene,new T.SphereGeometry(1,36,16,0,2*pi,0,pi/2),'#e5b580',0,.52,-7,3.15,3.08,1.49);
  add(scene,new T.SphereGeometry(1,36,16,0,2*pi,0,pi/2),'#30151c',0,.54,-5.65,1.72,1.72,.29);
  for(let j=0;j<17;j++){
    const a=pi*(j+.5)/17;
    add(scene,cube,j%2?'#c46239':'#e08248',1.88*Math.cos(a),.52+1.88*Math.sin(a),-5.58,.36,.33,.32).rotation.z=a
  }
  // Rising turbulence changes the flame silhouette independently of card motion.
  const fire=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{seconds:{value:0}},
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float seconds;
      float hash(vec2 p){
        return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        float t=seconds;
        float y=v.y,x=v.x*2.-1.;
        float drift=noise(vec2(x*3.,y*3.-t*2.7))-.5;
        x+=drift*y*.32;
        vec2 q=vec2(x*7.,y*3.-t*3.1);
        float turbulence=noise(q)+.42*noise(q*2.3)+.18*noise(q*4.8);
        float heat=(.27+.54*turbulence)*(1.-x*x*1.6)-y*1.17;
        float flame=smoothstep(.0,.11,heat);
        vec3 col=mix(vec3(1.,.04,.002),vec3(1.,.42,.012),smoothstep(.02,.24,heat));
        col=mix(col,vec3(1.,.97,.46),smoothstep(.2,.48,heat));
        float glow=.6*exp(-3.2*(x*x+y*y));
        float spark=0.;
        for(int i=0;i<9;i++){
          float id=float(i);
          float life=fract(t*(.53+.22*sin(id))+id*.618);
          vec2 pos=vec2(.55*sin(id*12.3)+.06*sin(t*4.+id),life*.88+.08);
          spark+= (1.-life)*(1.-smoothstep(.002,.021,length((vec2(x,y)-pos)*vec2(1.,.55))));
        }
        vec3 rgb=mix(vec3(1.,.085,.002),col,flame)+spark*vec3(2.,1.4,.32);
        gl_FragColor=vec4(rgb,min(1.,flame+glow+spark*2.)*(1.-smoothstep(.82,1.,y))*(1.-smoothstep(.78,1.,abs(x))));
        #include <colorspace_fragment>
      }`
  });
  add(scene,plane,fire,0,1.34,-5.29,3.18,1.64);
  const light=new T.PointLight('#ff781d',9,6);light.position.set(0,1,-4.8);scene.add(light);
  const sign=paint(768,192,c=>{
    c.fillStyle='#ac1423';c.fillRect(0,0,768,192);
    c.strokeStyle='#ffcb70';c.lineWidth=8;c.strokeRect(8,8,752,176);
    c.fillStyle='#fff9cf';c.font='1000 162px Arial';c.textAlign='center';c.fillText('PUMO',384,154)
  });
  add(scene,plane,new T.MeshBasicMaterial({map:sign}),0,2.84,-5.88,2.84,.71);
  for(const s of [-1,1]){
    for(const y of [1.55,3.35]){
      add(scene,cube,oak,s*6,y,-7.95,5.8,.15,1.2);
      for(let j=0;j<9;j++){
        const x=s*(3.74+j*.56),h=.49+.24*Math.cos(j*7);
        add(scene,new T.CylinderGeometry(.16,.18,h),['#286052','#8e2425','#f5bd60'][j%3],x,y+.08+h/2,-7.7);
        add(scene,cube,gold,x,y+.12+h,-7.7,.3,.08,.3)
      }
    }
    add(scene,cube,'#25151c',s*4.3,5,-4.6,.04,5,.04);
    add(scene,new T.CylinderGeometry(.22,.96,.78,32),'#195556',s*4.3,2.85,-4.6);
    add(scene,sphere,new T.MeshBasicMaterial({color:'#fff1b1'}),s*4.3,2.45,-4.6,.94,.13,.94);
    const lamp=new T.PointLight('#ffcc7b',6,5);lamp.position.set(s*4.3,2.26,-4.6);scene.add(lamp)
  }
  const dish=add(scene,new T.CylinderGeometry(1.46,1.33,.16,64),'#fff4d8',4.15,.095,.15);dish.castShadow=true;
  add(scene,new T.CylinderGeometry(1.24,1.24,.15,64),'#e89836',4.15,.25,.15);
  add(scene,plane,new T.MeshStandardMaterial({map:load('/games/pumocman/pumocman/pizza_entera.webp'),transparent:true}),4.15,.33,.15,2.66,2.66).rotation.x=-pi/2;
  const napkin=paint(512,512,c=>{
    c.fillStyle='#fff5d8';c.fillRect(0,0,512,512);c.fillStyle='#cb163498';
    for(let i=0;i<512;i+=64){c.fillRect(i,0,32,512);c.fillRect(0,i,512,32)}
  });
  add(scene,cube,new T.MeshStandardMaterial({map:napkin}),-4,.03,.24,2.05,.05,3.3).rotation.y=-.3;
  for(let i=0;i<2;i++){
    const x=-4+i*.62;
    add(scene,new T.CylinderGeometry(.21,.32,.82,32),i?'#eedcc1':'#4b231e',x,.48,-.64).castShadow=true;
    add(scene,sphere,gold,x,.9,-.64,.225,.18,.225)
  }
  // A pair of logs hides the flat base of the fire.
  for(const s of [-1,1]){
    const log=add(scene,new T.CylinderGeometry(.104,.126,1.22,12),'#602512',s*.47,.65,-5.17);
    log.rotation.z=pi/2+s*.09
  }
  const back=paint(512,512,c=>{
    const g=c.createLinearGradient(0,0,430,512);g.addColorStop(0,'#1c6565');g.addColorStop(1,'#082b37');
    c.fillStyle=g;c.fillRect(0,0,512,512);
    c.strokeStyle='#f6cc78';c.lineWidth=7;c.beginPath();c.roundRect(16,16,480,480,39);c.stroke();
    c.lineWidth=2;c.beginPath();c.roundRect(29,29,454,454,32);c.stroke();
    c.translate(256,204);
    for(let j=0;j<32;j++){c.rotate(pi/16);c.fillStyle='#ddaf5e';c.fillRect(-2,111,4,j%2?13:24)}
    c.fillStyle='#ffca64';c.beginPath();c.arc(0,0,101,0,2*pi);c.fill();
    c.fillStyle='#ce4228';c.beginPath();c.arc(0,0,88,0,2*pi);c.fill();
    c.fillStyle='#ffdf86';c.beginPath();c.arc(0,0,81,0,2*pi);c.fill();
    for(let i=0;i<6;i++){c.rotate(pi/3);c.fillStyle='#bd3528';c.beginPath();c.arc(0,54,17,0,pi*2);c.fill()}
    c.fillStyle='#fff0c1';c.font='1000 101px Arial';c.textAlign='center';c.fillText('PUMO',0,237)
  });
  const enamel=new T.MeshStandardMaterial({map:back,roughness:.48});
  const face=new RoundedBoxGeometry(1,1,.018,3,.009);
  const frame=new RoundedBoxGeometry(1.09,.098,1.09,3,.048);
  const tiles=Array.from({length:arcade?25:12},()=>{
    const group=new T.Group();scene.add(group);
    const rim=add(group,frame,gold,0,0,0);rim.castShadow=true;
    if(arcade){
      const texture=paint(320,320,()=>{});
      const surface=new T.MeshStandardMaterial({map:texture});
      add(group,face,surface,0,.05,0).rotation.x=-pi/2;
      return {group,print:surface,front:surface,angle:0,key:''}
    }
    add(group,face,enamel,0,.05,0).rotation.x=-pi/2;
    const front=new T.MeshStandardMaterial({color:'#fff5da'});
    add(group,face,front,0,-.05,0).rotation.x=pi/2;
    const print=new T.MeshStandardMaterial({transparent:true,alphaTest:.1});
    add(group,plane,print,0,-.061,0,.86,.86).rotation.set(pi/2,0,pi);
    return {group,print,front,angle:0}
  });
  let cells:HTMLButtonElement[]=[],frameId=0,last=0,dead=false;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function invalidate(){if(!frameId&&!dead)frameId=requestAnimationFrame(render)}
  let fireTimer=0;
  function render(now:number){
    clearTimeout(fireTimer);
    const t=reduce.matches?0:now/1000;
    fire.uniforms.seconds.value=t;
    light.intensity=10+1.6*Math.sin(t*9)+1.2*Math.sin(t*16.7)+.65*Math.sin(t*28);
    light.position.x=.15*Math.sin(t*4.7);
    frameId=0;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    tiles.forEach((tile,i)=>{
      const b=cells[i];if(!b)return;
      if(arcade){
        const img=b.querySelector('img');
        const key=[b.className,b.textContent,img?.src,img?.naturalWidth].join('|');
        if(key!==tile.key){
          const texture=tile.print.map!;
          drawTile((texture.image as HTMLCanvasElement).getContext('2d')!,b,game);
          texture.needsUpdate=true;tile.key=key
        }
        const active=b.classList.contains('lit');
        const hover=b.matches(':focus-visible,:hover')&&!b.disabled;
        const lift=active?.18:hover?.055:0;
        tile.angle+=(lift-tile.angle)*(reduce.matches?1:Math.min(1,dt*17));
        tile.group.position.y=(.065+tile.angle)*tile.group.scale.y;
        tile.front.emissive.set(active?'#658e12':hover?'#413016':b.classList.contains('hot')?'#601800':'#000000');
        if(Math.abs(lift-tile.angle)>.002)invalidate();
        return
      }
      const goal=b.classList.contains('open')?1:0;
      const delta=goal-tile.angle;
      tile.angle+=reduce.matches?delta:Math.sign(delta)*Math.min(Math.abs(delta),dt*2.7);
      const t=tile.angle*tile.angle*(3-2*tile.angle);
      tile.group.rotation.z=t*pi;
      tile.group.position.y=.065+.56*Math.sin(pi*t)+(b.matches(':hover,:focus-visible')&&!goal?.07:0);
      tile.front.color.set(b.disabled?'#9fee98':'#fff6df');
      if(tile.angle!==goal)invalidate()
    });
    renderer.render(scene,camera);
    if(!frameId&&!reduce.matches&&!root.querySelector('section')?.inert){
      fireTimer=window.setTimeout(invalidate,30)
    }
  }
  let gaze=0;
  function follow(e:PointerEvent){
    if(arcade||reduce.matches||e.pointerType!=='mouse'||e.buttons||root.clientWidth<760)return;
    const target=(e.clientX/root.clientWidth-.5)*.44;
    if(Math.abs(target-gaze)<.012)return;
    gaze=target;layout()
  }
  root.addEventListener('pointermove',follow);
  function layout(){
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h)return;
    const aspect=w/h,portrait=aspect<.87,cols=arcade?Math.sqrt(cells.length||9):portrait?3:4,rows=cells.length/cols;
    const scale=arcade?(portrait?3.12:3.18)/cols:1;
    camera.aspect=aspect;
    camera.position.set(w>=760?gaze:0,4.35,5.15);
    camera.rotation.order="YXZ";camera.rotation.y=camera.position.x/5.15;
    camera.rotation.x=-(portrait?.65:.525);
    camera.fov=Math.max(54,2*Math.atan((portrait?.39:.49)/aspect)*180/pi);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
    tiles.forEach(({group},i)=>{
      group.visible=i<cells.length;if(!group.visible)return;
      // Compensate for perspective on narrow screens so the far row stays tappable.
      const row=Math.floor(i/cols);
      const depth=(r:number)=>{
        const t=r/rows;
        return -3.55+5.55*t/(.54+.46*t)
      };
      const stretch=arcade&&portrait;
      const z=stretch?(depth(row)+depth(row+1))/2:(row-(rows-1)/2)*1.26*scale;
      const sx=stretch?scale*(1.15-.12*z):scale;
      const sz=stretch?(depth(row+1)-depth(row))/1.26:scale;
      group.scale.set(sx,scale,sz);
      const x=(i%cols-(cols-1)/2)*1.24*sx;
      group.position.set(x,.065,z);
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
        const p=new T.Vector3(x+u*.58*sx,.12*scale,z+v*.58*sz).project(camera);
        return [(p.x+1)*w/2,(1-p.y)*h/2]
      });
      const left=Math.min(corners[0][0],corners[3][0]),top=corners[0][1];
      Object.assign(cells[i].style,{left:left+'px',top:top+'px',width:Math.max(corners[1][0],corners[2][0])-left+'px',height:corners[2][1]-top+'px',
        clipPath:'polygon('+corners.map(([a,b])=>(a-left)+'px '+(b-top)+'px').join(',')+')'})
    });
    invalidate()
  }
  reduce.addEventListener('change',invalidate);
  const observer=new MutationObserver(invalidate);
  root.addEventListener('load',invalidate,true);
  root.prepend(canvas);root.classList.add('seated','pairsTable');
  const size=new ResizeObserver(layout);size.observe(root);
  return {
    deal(buttons:HTMLButtonElement[]){
      observer.disconnect();cells=buttons;
      cells.forEach((b,i)=>{
        const tile=tiles[i];tile.angle=0;
        if(arcade){
          observer.observe(b,{attributes:true,attributeFilter:['class','disabled'],childList:true});
          b.onpointerenter=b.onpointerleave=b.onfocus=b.onblur=invalidate;
          return
        }
        tile.print.map=load(b.querySelector<HTMLImageElement>('.ingredient img')!.src);tile.print.needsUpdate=true;
        observer.observe(b,{attributes:true,attributeFilter:['class','disabled']});
        b.onpointerenter=b.onpointerleave=b.onfocus=b.onblur=invalidate
      });layout()
    },
    dispose(){
      root.removeEventListener('load',invalidate,true);
      if(arcade)root.classList.remove('pairsTable');
      root.removeEventListener("pointermove" ,follow);dead=true;clearTimeout(fireTimer);reduce.removeEventListener("change",invalidate);cancelAnimationFrame(frameId);observer.disconnect();size.disconnect();
      scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});
      maps.forEach(t=>t.dispose());renderer.dispose();root.classList.remove('seated')
    }
  }
}
