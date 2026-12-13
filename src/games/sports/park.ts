import { marina } from './marina';
import * as T from 'three';
import { rules as R } from './config';

export function createPark(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,220);
  scene.fog=new T.Fog('#cff5ff',35,118);
  const sun=new T.DirectionalLight('#fff0cb',2.35);
  sun.position.set(-6,10,5);
  scene.add(sun,new T.HemisphereLight('#fffaff','#93c4ea',1.65));
  function texture(paint:(c:CanvasRenderingContext2D)=>void){
    const el=document.createElement('canvas');el.width=512;el.height=128;
    paint(el.getContext('2d')!);
    const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;return tex
  }
  const sky=texture(c=>{
    const g=c.createLinearGradient(0,0,0,128);
    g.addColorStop(0,'#1685ed');g.addColorStop(.38,'#adeaff');g.addColorStop(.55,'#fffada');
    c.fillStyle=g;c.fillRect(0,0,512,128)
  });
  scene.background=sky;
  const ball=new T.SphereGeometry(1,20,14),box=new T.BoxGeometry();
  const mats=new Map<string,T.MeshPhongMaterial>();
  function mesh(parent:T.Object3D,geo:T.BufferGeometry,color:string|T.Material,x:number,y:number,z:number,a=1,b=1,d=1){
    if(typeof color==='string'&&!mats.has(color))mats.set(color,new T.MeshPhongMaterial({color,shininess:48}));
    const m=new T.Mesh(geo,typeof color==='string'?mats.get(color)!:color);
    m.position.set(x,y,z);m.scale.set(a,b,d);parent.add(m);return m
  }
  const bend=(s:number)=>8*Math.sin(.033*s)+3*Math.sin(.057*s);
  const level=(s:number)=>1.4*Math.cos(.039*s)-.046*s;
  const water=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    vertexShader:`
      varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec3 p; uniform float clock;
      void main(){
        vec2 q=p.xz*vec2(4.,2.)+vec2(0.,clock*2.);
        float a=sin(q.x+sin(q.y*.7))+cos(q.y*2.+sin(q.x*.6+clock))+sin(q.x*.4+q.y*3.);
        float caustic=sin(q.x*.74+sin(q.y+a*.4))+cos(q.y*.91+sin(q.x+a*.6));
        float light=.28*pow(abs(a)/3.,6.)+.18*exp(-9.*abs(caustic))+
          .55*pow(max(0.,sin(q.y*5.+a*2.)*cos(q.x*.6+a)),14.);
        vec3 col=mix(vec3(.002,.17,.54),vec3(.01,.74,.85),.48+.08*a+.18*sin(q.x*.24+q.y*.06));
        col+=vec3(.72)*light;
        gl_FragColor=vec4(mix(col,vec3(.63,.91,1.),smoothstep(25.,103.,distance(p,cameraPosition))),1.);
        #include <colorspace_fragment>
      }`
  });
  // Each cross section uses the same world coordinates as the pickups.
  function strip(l:number,r:number,y:number,h:number,material:string|T.Material){
    const points=[],indices=[];
    for(let s=-24;s<=R.length+130;s+=2){
      const i=points.length/3;
      points.push(bend(s)+l,level(s)+y,-s,bend(s)+r,level(s)+h,-s);
      if(i)indices.push(i-2,i-1,i,i,i-1,i+1)
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(indices);geo.computeVertexNormals();
    mesh(scene,geo,material,0,0,0).material.side=T.DoubleSide
  }
  strip(-4.6,8.2,0,0,water);
  for(const x of [-1.5,1.5])strip(x-.045,x+.045,.02,.02,'#afffff');
  for(const [x,sign] of [[-4.5,-1],[4.5,1],[5.3,-1],[8.1,1]]){
    strip(x,x+sign*.24,0,.36,'#efffff');
    strip(x+sign*.24,x+sign*.34,.36,.78,'#6834ce');
    strip(x+.34*sign,x+.46*sign,.78,.78,'#ffb324');
  }
  strip(-155,155,-4,-4,water);
  strip(-38,-6.8,-1,-1,'#efca94');
  strip(-6.8,-6.8,-1,-5,'#b77950');
  strip(-7.2,-6.7,-.85,-.85,'#fff5d5');
  const updateHarbour=marina(scene,bend,level);
  const logo=(title:string)=>new T.MeshBasicMaterial({map:texture(c=>{
    c.fillStyle='#d4083c';c.fillRect(0,0,512,128);
    c.fillStyle='white';c.font='1000 112px Arial';c.textAlign='center';c.fillText(title,256,104,475)
  })});
  const brand=logo('PUMO');
  const gate=new T.Group();scene.add(gate);gate.position.set(bend(R.length),level(R.length),-R.length);
  for(const x of [-4.6,4.6])mesh(gate,box,'#fff',x,2.7,0,.35,5.4,.4);
  mesh(gate,new T.PlaneGeometry(9.6,2.4),logo('META'),0,5,0);
  for(let i=0;i<20;i++)mesh(gate,box,i%2?'#241746':'#fff',-4.275+i*.45,.04,0,.45,.05,.6);
  const palms=Array.from({length:10},(_,i)=>{
    const island=new T.Group();scene.add(island);

    mesh(island,new T.CylinderGeometry(.17,.37,8),'#a85830',0,1,0).rotation.z=.13;
    for(let j=0;j<8;j++){
      const branch=new T.Group();island.add(branch);branch.position.set(-.5,5,0);branch.rotation.y=j*.785;
      mesh(branch,ball,j%2?'#10a858':'#72cb34',1.28,0,0,1.85,.15,.55).rotation.z=j%2?.28:-.36
    }
    if(i%2===0){
      mesh(island,box,'#fff',0,0,2,.12,6,.12);
      mesh(island,new T.PlaneGeometry(4,1),brand,0,3,2.1)
    }
    return island
  });
  function rider(veg:boolean){
    const body=new T.Group();scene.add(body);
    const skin=veg?'#a4de36':'#922aff',dark='#251138';
    mesh(body,new T.TorusGeometry(.86,.29,16,48),veg?'#651fbb':'#f20a43',0,.32,0).rotation.x=Math.PI/2;
    mesh(body,ball,skin,0,1,0,.76,.76,.74);
    for(const s of [-1,1]){
      mesh(body,ball,skin,s*.78,1,0,.17,.4,.19).rotation.z=-s*.68;
      mesh(body,ball,'#fff',s*.28,1.15,.62,.242,.292,.132);
      mesh(body,ball,dark,s*.245,1.14,.737,.126,.177,.064);
      mesh(body,ball,'#fff',s*.245-.03,1.21,.794,.043,.05,.02);
      mesh(body,ball,dark,s*.32,1.46,.49,.159,.036,.038).rotation.z=s*(veg?.43:-.31)
    }
    mesh(body,ball,dark,0,.81,.706,.23,.145,.05);
    mesh(body,ball,'#ff446a',0,.743,.748,.128,.057,.024);
    if(veg)for(let i=0;i<8;i++)mesh(body,ball,'#13832c',.48*Math.sin(i*.785),1.61,.39*Math.cos(i*.785),.37,.32,.34);
    if(veg)mesh(body,ball,'#33aa26',0,1.81,0,.54,.39,.53);
    const badge=mesh(body,new T.PlaneGeometry(1.18,.295),brand,0,.41,-1.16);
    badge.rotation.set(-.32,Math.PI,0,'YXZ');
    if(!veg){
      mesh(body,new T.TorusGeometry(.745,.06,8,40),'#ffbc26',0,1.2,0).rotation.x=Math.PI/2;
      for(const side of [-1,1])mesh(body,ball,'#ffc125',side*.11,1.13,-.77,.075,.22,.055).rotation.z=side*.65
    }
    return body
  }
  const hero=rider(false),broccoli=rider(true);
  const shape=new T.Shape();
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5,r=j%2?.39:.82;shape.lineTo(Math.sin(a)*r,Math.cos(a)*r)
  }
  shape.closePath();
  const star=new T.ExtrudeGeometry(shape,{depth:.17,bevelThickness:.065,bevelSize:.06,bevelSegments:3});
  const objects=Array.from({length:6},()=>{
    const group=new T.Group();scene.add(group);
    const prize=mesh(group,star,'#ffbf04',0,1,0);
    const buoy=new T.Group();group.add(buoy);
    mesh(buoy,ball,'#fa082a',0,.54,0,.75,.81,.75);
    mesh(buoy,new T.CylinderGeometry(.75,.75,.24,32),'#fff',0,.56,0);
    mesh(buoy,new T.TorusGeometry(.16,.07,8,16),'#e60327',0,1.37,0);
    return {group,prize,buoy}
  });
  const drops=new T.InstancedMesh(ball,new T.MeshBasicMaterial({color:'#e4ffff'}),56);
  scene.add(drops);drops.frustumCulled=false;
  const dummy=new T.Object3D();
  return {
    resize(w:number,h:number){
      camera.aspect=w/h;camera.fov=Math.max(54,Math.atan(.51/camera.aspect)*360/Math.PI);
      camera.updateProjectionMatrix();renderer.setSize(w,h,false)
    },
    draw(s:number,x:number,rival:number,time:number,course:number[],next:number,boost:number,slow:number){
      water.uniforms.clock.value=time;
      const center=bend(s),height=level(s);

      hero.position.set(center+3*x,height+.055*Math.sin(time*8),-s);
      hero.rotation.z=.06*Math.sin(time*5)-.12*x;
      updateHarbour(s,time);
      hero.rotation.y=Math.PI-Math.atan((bend(s+4)-center)/4);
      broccoli.rotation.y=Math.PI-Math.atan((bend(rival+4)-bend(rival))/4);
      broccoli.position.set(bend(rival)+6.7,level(rival),-rival);
      broccoli.visible=Math.abs(rival-s)<90;
      palms.forEach((island,i)=>{
        const d=Math.ceil((s-20-i*12)/120)*120+i*12;
        island.position.set(bend(d)-9,level(d),-d);
        island.visible=!(d>215&&d<265||d>535&&d<605||d>820&&d<980);

      });
      objects.forEach(({group,prize,buoy},i)=>{
        const index=i+next,d=index*R.interval;
        group.visible=index<course.length;
        if(!group.visible)return;
        group.position.set(bend(d)+3*course[index],level(d)+.09*Math.sin(time*4+i),-d);
        buoy.visible=index%3===0;prize.visible=!buoy.visible;prize.rotation.y=.68*Math.sin(time*4+i)
      });
      for(let i=0;i<drops.count;i++){
        const f=(time*2.7+i*.618)%1;
        dummy.position.set(center+x*3+(i%2?1:-1)*(.78+f*.8),height+.14+Math.sin(f*Math.PI)*(.25+i%5*.1),-s+f*(boost?5:3));
        dummy.scale.set(.075,.085,boost?.32:.12).multiplyScalar(1-f);dummy.updateMatrix();drops.setMatrixAt(i,dummy.matrix)
      }
      drops.instanceMatrix.needsUpdate=true;
      camera.position.set(center-(bend(s+10)-center)*.7,height+6.6,-s+9.7);
      camera.lookAt(bend(s+9),height+.45,-s-9);
      camera.rotateZ(slow?.025*Math.sin(time*31):.014*Math.sin(s*.033));
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();if(m instanceof T.InstancedMesh)m.dispose()}});
      sky.dispose();renderer.dispose()
    }
  }
}
