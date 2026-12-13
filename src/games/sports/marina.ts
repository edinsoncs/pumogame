import { addBellver,addMills } from '../pumo_delivery/palma';
import * as T from 'three';
import { rules } from './config';

export function marina(scene:T.Scene,bend:(s:number)=>number,level:(s:number)=>number){
  const cube=new T.BoxGeometry(),stone=new T.MeshStandardMaterial();
  const pose=new T.Object3D();
  // Batch a short stretch of waterfront at a time for camera culling.
  for(let start=0;start<rules.length+100;start+=60){
    const row=new T.InstancedMesh(cube,stone,600);
    let count=0;
    function block(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
      row.setMatrixAt(count,pose.matrix);row.setColorAt(count++,new T.Color(color))
    }
    for(let s=start;s<start+60;s+=10){
      if(s>=30&&s<=60||s>=210&&s<=270||s>=530&&s<=610||s>=820&&s<=980)continue;
      const i=s/10,x=bend(s)-19,y=level(s)-1,z=-s;
      const floors=s>=990?1+i%2:2+(i*7%3),height=3*floors;
      block(x,y+height/2-2,z,9,height+4,10.2,['#ffdeb0','#fade95','#f19e73','#fff2d6','#ebbb87'][i%5]);
      block(x,y+height,z,9.5,.45,10.4,'#ae4930');
      block(x-1,y+height+.45,z,7,.55,9,'#c96137');
      for(let f=0;f<floors;f++){
        const top=y+f*3+1.6;
        for(const offset of [-3,0,3]){
          block(x+4.54,top,z+offset,.12,1.9,1.25,'#253f51');
          for(const side of [-1,1])block(x+4.64,top,z+offset+side*.88,.18,1.9,.47,'#207166');
        }
        block(x+4.93,top-1,z,1.12,.18,8.7,'#fff5cd');
        block(x+5.43,top-.46,z,.09,.11,8.7,'#303446');
        for(let j=-4;j<=4;j++)block(x+5.43,top-.72,z+j,.06,.55,.06,'#303446')
      }
    }
    row.count=count;scene.add(row)
  }

  // La Seu, overlooking the opening bend.
  const cathedral=new T.Group();scene.add(cathedral);
  cathedral.position.set(bend(45)-20,level(45)-1,-45);cathedral.rotation.y=.48;
  function part(geo:T.BufferGeometry,x:number,y:number,z:number,color:string){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);cathedral.add(m);return m
  }
  part(new T.BoxGeometry(15,21,21),0,6,0,'#deb379');
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const z=10-i*4;
      part(new T.BoxGeometry(1.3,18,1.4),side*7.6,7,z,'#f5cb91');
      part(new T.ConeGeometry(.85,3,6),side*7.6,17.5,z,'#edc28a');
      if(i<5)part(new T.BoxGeometry(.4,6,1.25),side*7.5,11,z-2,'#345571')
    }
    for(const x of [4.8,6.6]){
      part(new T.BoxGeometry(1.1,22,1.6),side*x,8,11,'#ebc182');
      part(new T.ConeGeometry(.82,3,6),side*x,20.5,11,'#ffd891')
    }
  }
  part(new T.CircleGeometry(3.48,48),0,11,10.53,'#284875');
  for(const r of [1,3.55])part(new T.TorusGeometry(r,.19,8,40),0,11,10.65,'#ffdb98');
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    part(new T.BoxGeometry(.13,2.6,.15),2.2*Math.sin(a),11+2.2*Math.cos(a),10.7,'#ffce87').rotation.z=-a
  }
  part(new T.BoxGeometry(3,6,.25),0,2,10.6,'#54392a');

  // The waterfront changes from El Jonquet to the wooded hill and beach.
  const mills=new T.Group();scene.add(mills);
  const rotors=addMills(mills,0);
  mills.position.set(bend(240)-10,level(240)-1,-323);
  const castle=addBellver(scene,0);
  castle.position.set(bend(570)-31,level(570)-2,-570);
  castle.scale.setScalar(.78);
  const sand=new T.MeshStandardMaterial({color:'#ffdf9e'});
  const pole=new T.CylinderGeometry(.065,.065,3);
  const shade=new T.ConeGeometry(2.4,1.12,12);
  for(let d=820;d<=980;d+=8){
    const beach=new T.Group();scene.add(beach);
    beach.position.set(bend(d)-14,level(d)-.91,-d);
    const dune=new T.Mesh(new T.BoxGeometry(15,4,8.5),sand);dune.position.set(-1,-2,0);beach.add(dune);
    const post=new T.Mesh(pole,stone);post.position.y=1.5;beach.add(post);
    const umbrella=new T.Mesh(shade,new T.MeshStandardMaterial({color:['#ee234a','#ffb520','#00acae'][(d-820)/8%3]}));
    umbrella.position.y=3;beach.add(umbrella);
    const towel=new T.Mesh(cube,umbrella.material);towel.scale.set(3,.05,1.5);towel.position.set(1,.04,2);beach.add(towel)
  }

  const sail=new T.Shape();sail.moveTo(0,0);sail.lineTo(0,7);sail.lineTo(3.6,0);sail.closePath();
  const cloth=new T.ShapeGeometry(sail);
  const boats=Array.from({length:5},(_,i)=>{
    const boat=new T.Group();scene.add(boat);
    function piece(geo:T.BufferGeometry,color:string,y:number){
      const m=new T.Mesh(geo,new T.MeshPhongMaterial({color,side:T.DoubleSide}));
      m.position.y=y;boat.add(m);return m
    }
    piece(new T.CylinderGeometry(1,.68,1,16),'#ffffff',.22).scale.set(4,1,1.4);
    piece(new T.CylinderGeometry(.065,.065,8),'#523d38',4.6);
    piece(cloth,'#fff8df',1.25).position.x=.12;
    piece(cloth,i%2?'#ff453d':'#1261a6',1.25).scale.set(-.82,.81,1);
    return boat
  });
  return (distance:number,time:number)=>{
    rotors.forEach((m,j)=>m.rotation.z=time*(.38+j*.04)+j);
    boats.forEach((boat,i)=>{
      const d=(Math.ceil((distance-20-i*25)/125)*125)+i*25;
      boat.position.set(bend(d)+17+3*Math.sin(d),level(d)-4+.16*Math.sin(time*2+d),-d);
      boat.rotation.set(0,.35*Math.sin(d),.065*Math.sin(time+d))
    });
  }
}
