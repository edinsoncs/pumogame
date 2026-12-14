import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';
export function terrace(root:HTMLElement, rink=false, beach=false){
  const renderer=new T.WebGLRenderer({antialias:true});
  const canvas=renderer.domElement;
  root.prepend(canvas);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.05,60);
  scene.background=new T.Color(0xffc270);
  scene.fog=new T.Fog(0xffe6c6,18,108);
  scene.add(new T.HemisphereLight(0xfffaff,0xffab90,1.76));
  const sun=new T.DirectionalLight(0xffedc3,2.1);
  sun.position.set(-5,9,4);scene.add(sun);
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,24,16);
  const mats=new Map<string,T.MeshStandardMaterial>();
  function mesh(parent:T.Object3D,g:T.BufferGeometry,color:string,x:number,y:number,z:number){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color}));
    const m=new T.Mesh(g,mats.get(color));m.position.set(x,y,z);parent.add(m);return m
  }
  function box(parent:T.Object3D,c:string,x:number,y:number,z:number,w:number,h:number,d:number){
    const m=mesh(parent,cube,c,x,y,z);m.scale.set(w,h,d);return m
  }
  const red='#e52c3b',cream='#fff0c1',plum='#412041';
  // Fit the photograph above the terrace without stretching the skyline.
  const palma=new T.TextureLoader().load('/games/pumo_disco/palma.webp',fitSky);
  palma.wrapS=T.MirroredRepeatWrapping;palma.colorSpace=T.SRGBColorSpace;
  scene.background=palma;
  function fitSky(){
    if(!palma.image)return;
    const ratio=camera.aspect*palma.image.height/palma.image.width;
    const zoom=beach?1.55:rink?1.86:1.48;
    palma.repeat.set(rink||beach?Math.min(1.48,ratio*zoom):ratio*zoom,zoom);
    palma.offset.set((1-palma.repeat.x)/2+.04,1-palma.repeat.y+.075);palma.updateMatrix();
  }
  const floor=document.createElement('canvas');floor.width=floor.height=1024;
  const ctx=floor.getContext('2d')!;
  let seed=105;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  ctx.fillStyle='#775340';ctx.fillRect(0,0,1024,1024);
  for(let i=0;i<8;i++){
    const y=i*128;
    ctx.fillStyle=['#a46039','#b87347','#ac6541','#bc784b'][i%4];
    ctx.fillRect(0,y,1024,125);
    ctx.fillStyle='#ffda9577';ctx.fillRect(0,y,1024,2);
    for(let j=0;j<390;j++){
      const x=random()*1024,t=y+random()*124;
      ctx.fillStyle=random()>.5?'#51210e21':'#ffe6b626';
      ctx.fillRect(x,t,random()*200,random()*1.8)
    }
    const joint=(i*371)%1024;
    ctx.fillStyle='#602f20';ctx.fillRect(joint,y,3,128);
    for(const x of [joint-12,joint+12])for(const v of [22,102]){
      ctx.beginPath();ctx.arc(x,y+v,3,0,Math.PI*2);ctx.fill()
    }
  }
  const grain=new T.CanvasTexture(floor);grain.colorSpace=T.SRGBColorSpace;
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(10,5);grain.anisotropy=8;
  const deck=box(scene,'#ffe9d4',0,-2.55,-4,30,.2,15);
  deck.visible=!beach;deck.material.map=grain;deck.receiveShadow=true;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:8,bottom:-8,far:40});
  sun.shadow.normalBias=.018;
  sun.position.set(-9,8,-12);sun.target.position.set(0,0,-6);scene.add(sun.target);
  const iron='#263039';
  if(!beach){
  for(let i=-12;i<=12;i++)box(scene,iron,i*1.2,-1.92,-11,.065,1.12,.065);
  for(const y of [-2.27,-2.04,-1.81,-1.58])box(scene,iron,0,y,-11,30,.021,.021);
  box(scene,'#994929',0,-1.35,-11,30,.12,.17);
  }
  for(const sign of [-1,1]){
    const x=sign*5.45;
    mesh(scene,new T.CylinderGeometry(.63,.42,1.04,32),'#b65130',x,-1.93,-8);
    mesh(scene,new T.CylinderGeometry(.68,.68,.15,32),'#dd7442',x,-1.46,-8);
    mesh(scene,new T.CylinderGeometry(.11,.23,4.9,14),'#714332',x,.94,-8);
    const crown=new T.Group();scene.add(crown);
    for(let j=0;j<20;j++){
      const a=j*2.4,r=1.3+random()*.55;
      const h=.55+random()*1.08;
      const shape=new T.PlaneGeometry(1,1,32,8);
      const points=shape.attributes.position;
      for(let v=0;v<points.count;v++){
        const t=points.getX(v)+.5,w=points.getY(v);
        const length=r*t*1.25,width=w*.68*Math.sin(Math.PI*t)**.62*(v%2?.63:1);
        points.setXYZ(v,x+length*Math.cos(a)+width*Math.sin(a),3.29+h*t*2.2-2.37*t*t-Math.abs(width)*.61,-8+length*Math.sin(a)-width*Math.cos(a))
      }
      shape.computeVertexNormals();
      mesh(crown,shape,['#487c27','#859e32','#215231'][j%3],0,0,0)
    }
    bake(crown);((crown.children[0] as T.Mesh).material as T.Material).side=T.DoubleSide;
  }
  scene.traverse(o=>{if(o instanceof T.Mesh && o!==deck)o.castShadow=true});
  function oval(parent:T.Object3D,c:string,x:number,y:number,z:number,a:number,b:number,d:number){
    const m=mesh(parent,ball,c,x,y,z);m.scale.set(a,b,d);return m
  }
  // Bake static coloured details into one mesh per moving assembly.
  function bake(parent:T.Group,roughness=.58){
    const parts:T.BufferGeometry[]=[];
    for(const obj of parent.children){
      if(!(obj instanceof T.Mesh))continue;
      obj.updateMatrix();
      const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
      geo.applyMatrix4(obj.matrix);geo.deleteAttribute('uv');
      const rgb=new Float32Array(geo.attributes.position.count*3);
      for(let i=0;i<rgb.length;i+=3)obj.material.color.toArray(rgb,i);
      geo.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(geo);
    }
    const model=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness}));
    parent.clear();parent.add(model);model.castShadow=true;model.receiveShadow=true;
    parts.forEach(p=>p.dispose());
  }
  const violet='#7936eb',ink='#221639',white='#fffcf4';
  function mascot(headOnly=false){
    const body=new T.Group();
    oval(body,violet,0,0,0,.53,.52,.52);
    oval(body,'#4a1030',0,-.13,.492,.175,.105,.044);
    oval(body,'#ff5775',0,-.173,.528,.095,.044,.017);
    for(const k of [-1,1]){
      oval(body,white,k*.182,.117,.446,.173,.198,.11);
      oval(body,ink,k*.147,.102,.543,.089,.123,.039);
      oval(body,white,k*.147-.028,.156,.58,.032,.035,.012);
      oval(body,ink,k*.19,.342,.368,.099,.024,.027).rotation.z=k*.16;
      oval(body,'#ee739c',k*.31,-.071,.412,.07,.031,.021);
      if(headOnly)continue;
      oval(body,violet,k*.425,-.303,.35,.127,.142,.16);
      oval(body,'#6326be',k*.223,-.432,.158,.185,.107,.232);
    }
    bake(body,.29);return body
  }
  function pie(){
    const group=new T.Group();
    const crust=new T.TorusGeometry(.441,.061,22,144);
    const pos=crust.attributes.position;
    for(let i=0;i<pos.count;i++){
      const a=Math.atan2(pos.getY(i),pos.getX(i));
      const s=1+.016*Math.sin(7*a)+.008*Math.cos(17*a);
      pos.setXYZ(i,pos.getX(i)*s,pos.getY(i)*s,pos.getZ(i)+.008*Math.cos(13*a))
    }
    crust.computeVertexNormals();
    mesh(group,crust,'#d9893c',0,.017,0).rotation.x=Math.PI/2;
    mesh(group,new T.CylinderGeometry(.445,.435,.059,80),'#b85c22',0,0,0);
    oval(group,'#c12f10',0,.03,0,.421,.022,.421);
    oval(group,'#ffbc47',0,.043,0,.394,.021,.394);
    const bit=new T.SphereGeometry(1,8,6);
    function fleck(c:string,x:number,y:number,z:number,r:number,h:number){
      const o=mesh(group,bit,c,x,y,z);o.scale.set(r,h,r);return o
    }
    for(let i=0;i<230;i++){
      const a=random()*6.28,r=.413+random()*.071;
      const h=.017+Math.sqrt(.061**2-(r-.441)**2)+.008*Math.cos(13*a);
      fleck(i%4?'#a3501e':'#672815',r*Math.cos(a),h-.002,r*Math.sin(a),.002+random()**3*.013,.004)
    }
    for(let i=0;i<76;i++){
      const a=random()*6.28,r=.35*Math.sqrt(random());
      fleck(i%3?'#ffe496':'#df821f',r*Math.cos(a),.058-r*r*.09,r*Math.sin(a),.015+random()*.046,.009)
    }
    const olive=new T.TorusGeometry(.023,.009,8,16);
    for(let i=0;i<12;i++){
      const a=i<8?i*Math.PI/4:(i-8)*Math.PI/2+.24,r=i<8?.303:.129;
      const x=r*Math.cos(a),z=r*Math.sin(a),y=.077-r*r*.09;
      oval(group,'#aa2613',x,y,z,.073,.012,.073);
      oval(group,'#d73c16',x,y+.006,z,.064,.009,.064);
      for(let j=0;j<20;j++){
        const t=random()*6.28,l=random()*.059;
        fleck(j%3?'#912714':'#ffb273',x+l*Math.cos(t),y+.015-l*l*1.25,z+l*Math.sin(t),.002+random()*.004,.002)
      }
      mesh(group,olive,'#332522',r*Math.cos(a+.39),.082,r*Math.sin(a+.39)).rotation.x=1.38;
      if(i%2===0){
        const leaf=oval(group,'#409432',.216*Math.cos(a+.48),.094,.216*Math.sin(a+.48),.073,.012,.032);
        leaf.rotation.set(.28,a,.18)
      }
    }
    bake(group,.53);return group
  }
  // Stone harbour wall and promenade between the boats and the skyline.
  const quay=new T.Group();scene.add(quay);
  box(quay,'#ab744f',0,-1.37,-47,116,1.3,3);
  box(quay,'#e1ba86',0,-.685,-47,116,.15,3.2);
  box(quay,'#624941',0,-1.72,-45.45,116,.2,.11);
  const lamp=new T.CylinderGeometry(.036,.066,1.85,8);
  const lantern=new T.CylinderGeometry(.15,.102,.31,6);
  for(let i=-16;i<=16;i++){
    const x=i*3.4;
    mesh(quay,lamp,iron,x,.28,-46);
    mesh(quay,lantern,'#fff0bb',x,1.32,-46);
    mesh(quay,new T.ConeGeometry(.21,.17,6),iron,x,1.55,-46);
    for(const k of [-1,1]){
      box(quay,'#634438',x+k*.81,-.297,-46,.97,.048,.045);
      box(quay,iron,x+k*1.29,-.46,-46,.055,.34,.06)
    }
    box(quay,'#895a45',x,-1.16,-45.49,.045,.93,.04)
  }
  bake(quay);
  const boats=[-1,1].map(k=>{
    const boat=new T.Group();scene.add(boat);
    oval(boat,white,0,0,0,1.58,.22,.46);
    box(boat,iron,0,1.44,0,.034,2.88,.034);
    for(const side of [-1,1]){
      const sail=new T.Shape();sail.moveTo(side*.055,.28);sail.lineTo(side*1.21,.31);sail.lineTo(side*.055,side===1?2.36:2.86);sail.closePath();
      mesh(boat,new T.ExtrudeGeometry(sail,{depth:.014,bevelEnabled:false}),side===k?'#ffebc5':'#fffdf9',0,0,0)
    }
    bake(boat);boat.position.set(13*k,-1.7,-26);boat.scale.setScalar(.78);
    return boat
  });
  // Project the distant bay onto a subdivided sea surface, with moving ripples.
  const sea=new T.Mesh(new T.PlaneGeometry(140,46,96,64),new T.ShaderMaterial({
    uniforms:{photo:{value:palma},crop:{value:palma.matrix},clock:{value:0}},
    vertexShader:`
      uniform float clock;
      varying vec4 clip;
      varying vec2 p;
      void main(){
        p=position.xy;
        vec3 v=position;
        v.z+=.028*sin(p.x*3.+clock)*cos(p.y*4.+clock);
        clip=projectionMatrix*modelViewMatrix*vec4(v,1.);
        gl_Position=clip;
      }`,
    fragmentShader:`
      uniform sampler2D photo;
      uniform mat3 crop;
      uniform float clock;
      varying vec4 clip;
      varying vec2 p;
      void main(){
        vec2 uv=clip.xy/clip.w*.5+.5;
        float rip=sin(p.y*22.+clock*2.+sin(p.x*6.+clock))*sin(p.x*3.-clock+p.y*7.);
        float blend=smoothstep(.03,.13,.5-uv.y);
        vec2 q=(crop*vec3(uv,1.)).xy;
        ${rink?'q.y=min(q.y,.407);':''}
        vec3 c=texture2D(photo,q+vec2(.004,.003)*rip*blend).rgb;
        gl_FragColor=vec4(c+vec3(.8,.58,.3)*smoothstep(.955,1.,rip)*blend,1.);
        #include <colorspace_fragment>
      }`
  }));
  sea.rotation.x=-Math.PI/2;sea.position.set(0,-1.8,-34.5);scene.add(sea);
  function animateBay(now:number){
    sea.material.uniforms.clock.value=now*.001;
    boats.forEach((boat,i)=>{
      boat.rotation.z=.034*Math.sin(now*.0016+i);
      boat.position.y=-1.77+.05*Math.sin(now*.002+i);
      boat.position.x=(i?1:-1)*12+1.9*Math.sin(now*.00014+i)
    });
  }
  function dispose(){
    scene.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}});
    mats.forEach(m=>m.dispose());sun.shadow.dispose();palma.dispose();renderer.dispose();root.replaceChildren()
  }
  return {renderer,canvas,scene,camera,mesh,box,oval,ball,red,cream,plum,mascot,pie,bake,white,violet,fitSky,animateBay,dispose}
}
