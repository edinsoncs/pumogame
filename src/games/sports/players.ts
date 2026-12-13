import { clubs } from '../pumo_futbol/clubs';

export const teams=clubs.filter(c=>c.code!=='PUM');
const striped=['BAR','ATM','ATH','BET','RSO','GIR','ESP'];

export function mascot(keeper:boolean,away:boolean,n:number){
  if(keeper)return away?'cauliflower':'broccoli';
  const position=[10,7,9,11,8].indexOf(n);
  return ['pumo','carrot','eggplant','broccoli','cauliflower'][(position+(away?1:0))%5];
}
export const colours:Record<string,string>={pumo:'#9326f4',broccoli:'#9bdd32',carrot:'#ff8121',eggplant:'#8b31c9',cauliflower:'#ffefca'};

/** Articulated figure, with the hips as pivot for dives and kicks. */
export function player(g:CanvasRenderingContext2D,club:typeof teams[number],x:number,y:number,height:number,keeper:boolean,pose:number,angle:number,number:number,away:boolean){
  const kind=mascot(keeper,away,number),skin=colours[kind];
  const base=keeper?(away?'#ff9520':'#14e0ab'):club.main;
  const trim=keeper?'#132842':club.accent;
  const ink=keeper||['#ffffff','#ffdf00','#ffe338'].includes(base)?'#111735':'white';
  const pants=keeper?'#152135':club.code==='RMA'?'white':club.code==='BAR'?'#102880':'#141831';
  g.save();g.translate(x,y);g.scale(height/200,height/200);g.rotate(angle);
  function limb(x1:number,y1:number,x2:number,y2:number,d:number,c:string){
    g.save();g.translate(x1,y1);g.rotate(Math.atan2(y2-y1,x2-x1));
    const shade=g.createLinearGradient(0,-d/2,0,d/2);
    shade.addColorStop(0,'#0006');shade.addColorStop(.42,'#fff2');shade.addColorStop(1,'#0005');
    g.beginPath();g.moveTo(0,0);g.lineTo(Math.hypot(x2-x1,y2-y1),0);
    g.lineCap='round';g.lineWidth=d;g.strokeStyle=c;g.stroke();g.strokeStyle=shade;g.stroke();g.restore()
  }
  function text(s:string,top:number,size:number){
    g.font='900 '+size+'px Arial';g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
    g.lineWidth=2;g.strokeStyle=ink==='white'?'#181634':'#fff';g.strokeText(s,0,top);g.fillText(s,0,top)
  }
  for(const side of [-1,1]){
    const swing=side>0?pose:-pose*.32;
    const knee=side*(keeper?28:16)+swing*10,foot=side*(keeper?40:19)+swing*22;
    const fy=keeper?86-13*pose*(side+1):94-Math.abs(swing)*36;
    limb(side*12,6,knee,48,18,skin);limb(side*12,4,knee*.82,28,25,pants);
    limb(knee,48,foot,fy,14,base);limb(knee,51,knee*.9+foot*.1,55,15,trim);
    limb(foot-4,fy,foot+side*7,fy+3,12,'#11192e');
    limb(foot-5,fy+4,foot+side*8,fy+6,3,'#fadb4a');
    const elbow=side*(keeper?43:32+pose*15),ey=keeper?-26-50*pose:-32-10*pose;
    const hand=side*(keeper?55-34*pose:38+pose*37),hy=keeper?-12-95*pose:-6-28*pose;
    limb(elbow,ey,hand,hy,12,keeper?base:skin);
    limb(side*21,-58,elbow,ey,16,base);limb(elbow,ey,elbow*.95,ey-2,16,trim);
    limb(hand,hy,hand+side*3,hy+(keeper?-9:6),keeper?17:10,keeper?'#fff':skin);
    if(keeper)limb(hand,hy,hand,hy+2,15,'#152033')
  }
  limb(0,-65,0,-80,15,skin);
  g.save();g.beginPath();g.moveTo(-26,-62);g.quadraticCurveTo(0,-73,26,-62);
  g.lineTo(21,-10);g.lineTo(24,7);g.lineTo(-24,7);g.lineTo(-21,-10);g.closePath();g.clip();
  g.fillStyle=base;g.fillRect(-28,-70,56,80);
  g.fillStyle=trim;
  if(!keeper&&striped.includes(club.code))for(let i=-2;i<=2;i++)g.fillRect(i*16-4,-70,8,80);
  else for(const i of [-1,1])g.fillRect(i*23-4,-70,8,80);
  const shade=g.createLinearGradient(-24,0,24,0);
  shade.addColorStop(0,'#0006');shade.addColorStop(.35,'#ffffff25');shade.addColorStop(1,'#0005');
  g.fillStyle=shade;g.fillRect(-28,-70,56,80);
  text(keeper?'PUMO':club.code,-51,10);text(String(number),-29,31);
  if(!keeper)text('PUMO',-6,11);
  g.restore();
  limb(-9,-66,9,-66,5,trim);
  limb(0,-92,0,-94,62,skin);
  for(const s of [-1,1]){
    limb(s*11,-97,s*11,-91,18,'white');
    limb(s*10,-95,s*10,-92,10,'#241334');
    limb(s*10-2,-96,s*10-2,-96.5,4,'white');
    if(kind==='broccoli'||kind==='cauliflower'){
      const crown=kind==='broccoli'?'#159633':'#fff9e6';
      limb(s*22,-115,s*13,-122,28,crown);limb(0,-124,0,-128,29,crown)
    }else if(kind!=='pumo')limb(0,-121,s*14,kind==='carrot'?-143:-123,11,'#40af32')
  }
  limb(-6,-80,6,-80,9,'#440e34');limb(-3,-77,3,-77,4,'#ff4978');
  g.restore()
}
