import {score as submitScore} from '@/lib/scores';
import { createPark } from './park';
import { createMatch } from './match';
import {player,teams} from './players';
import { stadium } from './stadium';
import { rules as R } from './config';
import type { Nav } from '@/components/GameHost';

/** Shared controls and animation loop for the two short sports games. */
export function mount(root:HTMLElement,nav:Nav,opts?:Record<string,unknown>){
  const water=opts?.sport==='water', name=water?'Parque Acuático':'Penaltis';
  const base='/games/pumocman/home/';
  const key='pumo.sports.'+opts?.sport;
  const read=(id:string)=>{try{return Number(localStorage.getItem(key+id))||0}catch{return 0}};
  const save=(id:string,n:number)=>{try{localStorage.setItem(key+id,String(n))}catch{}};
  let easy=read('.easy')?1:0, muted=!!read('.mute');
  root.classList.toggle('water',water);
  root.innerHTML=`<canvas aria-label="PUMO ${name}"></canvas>
    <header><a href="/juegos">PUMO</a><output></output><button data-do="sound" aria-label="Sonido"></button><button data-do="pause" aria-label="Pausa">&#xE671;</button></header>
    <div class="prompt" role="status"></div><footer>${['Izquierda','Centro','Derecha'].map((l,i)=>`<button data-do="${i}">${l}</button>`).join('')}</footer>
    <div class="veil"><article></article></div>`;
  const el=(q:string)=>root.querySelector<HTMLElement>(q)!;
  const canvas=root.querySelector('canvas')!,g=canvas.getContext('2d')!,panel=el('article');
  let match:ReturnType<typeof createMatch>|undefined;
  let park:ReturnType<typeof createPark>|undefined;
  {
    const view=document.createElement('canvas');
    try{
      if(water)park=createPark(view);
      else match=createMatch(view);
      view.setAttribute('aria-label','PUMO '+name);
      if(water){
        canvas.style.cssText='position:absolute;inset:0;pointer-events:none';
        canvas.before(view);
      }else{canvas.hidden=true;canvas.after(view)}
    }catch(error){console.warn('Vista 2D activa',error)}
  }
  const img=(id:string)=>{const a=new Image();a.src=base+id+'.webp';return a};
  const hero=img('purple_hero'),veg=img('broccoli'),pizza=img('pizza_slice_small');
  const names=['Tomate','Queso','Pepperoni','Champiñón','Albahaca'];
  let collected=0;
  let audio:AudioContext|undefined;
  function tone(hz:number){
    if(muted||!audio)return;
    const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
    o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*1.45,t+.15);
    v.gain.value=.09;v.gain.exponentialRampToValueAtTime(.001,t+.22);
    o.connect(v).connect(audio.destination);o.start();o.stop(t+.23);
  }
  let w=1,h=1,time=0,mode='menu',last=0,frame=0;
  let turn=0,me=0,cpu=0,phase='choose',timer=0,shot=0,dive=0,target=0,result='';
  let lane=0,x=0,distance=0,rival=0,stars=0,boost=0,slow=0,next=1;
  let course:number[]=[];
  const attack=()=>turn%2===0;
  const randomLane=()=>Math.floor(Math.random()*3)-1;
  function message(s:string){const p=el('.prompt');if(p.textContent!==s)p.textContent=s}
  function soundIcon(){el('[data-do=sound]').textContent=muted?'\uE69A':'\uE699'}
  let home=teams[read('.home')]||teams[0], away=teams[read('.away')]||teams[1];
  if(home===away)away=teams.find(t=>t!==home)!;
  let randomOpponent=!read('.manual');
  function selectors(){
    return '<div class="clubPair">'+[home,away].map((club,i)=>`<label><span>${i?'Rival · CPU':'Tu equipo'}</span><i style="background:linear-gradient(90deg,${club.accent} 22%,${club.main} 22% 78%,${club.accent} 78%)"></i><select aria-label="${i?'Rival':'Tu equipo'}" data-side="${i}">${i?'<option value="-1" '+(randomOpponent?'selected':'')+'>Aleatorio</option>':''}${teams.map((c,j)=>`<option value="${j}" ${club===c&&(!i||!randomOpponent)?'selected':''}>${c.name}</option>`).join('')}</select></label>`).join('')+'</div>';
  }
  const instructions=water?'Recoge estrellas para acelerar. Evita las boyas rojas y llega antes que Brócoli.':'Elige dónde chutar o sigue la pista para parar. Cada gol o parada tuya añade un ingrediente. ¡Con 5 ganas un segundo extra para defender!';
  function modal(title:string,text:string){
    el('.veil').hidden=false;
    const menu=mode==='menu', pause=mode==='pause', best=read('.best'+easy);
    panel.innerHTML=`<img src="${base}${water?'emblem':'purple_hero'}.webp" alt=""><h1><b>PUMO</b>${title}</h1>${menu&&!water?selectors():''}<p>${text}</p>
    ${menu?`<div class="modes"><button data-do="easy" aria-pressed="${!!easy}">Peques</button><button data-do="normal" aria-pressed="${!easy}">Normal</button></div>`:''}
    ${best?`<p>Récord · ${best} ${water?'estrellas':'goles'}</p>`:''}
    <button class="go" data-do="${pause?'resume':'play'}">${pause?'Seguir':menu?'Jugar':'Otra partida'}</button>
    ${menu?'<a href="/juegos">Volver a los juegos</a>':'<button data-do="menu">Menú</button>'}`;
    panel.querySelector<HTMLElement>('.go')?.focus({preventScroll:true});
  }
  function menu(){mode='menu';modal(name,instructions)}
  function resetTurn(){
    phase='choose';timer=0;target=randomLane();shot=dive=0;
    message(attack()?(turn===0?'Tu tiro · Rival: '+away.name:'Tu tiro · Elige dónde chutar'):'¡Defiende! '+['Izquierda','Centro','Derecha'][target+1]);
  }
  function play(){
    if(!water && randomOpponent){
      const pool=teams.filter(c=>c!==home && c!==teams[read('.previous')-1]);
      away=pool[Math.floor(Math.random()*pool.length)];
      save('.previous',teams.indexOf(away)+1);
    }
    collected=0;
    mode='play';el('.veil').hidden=true;
    turn=me=cpu=lane=x=distance=rival=stars=boost=slow=0;next=1;
    course=Array.from({length:Math.ceil(R.length/R.interval)},randomLane);
    resetTurn();if(water)message('Recoge estrellas · Evita las boyas');tone(430);
  }
  function finish(win:boolean){
    mode='end';tone(win?750:170);
    submitScore(water?stars:me);
    const k='.best'+easy;save(k,Math.max(read(k),water?stars:me));
    modal(win?'¡Victoria!':water?'Gana Brócoli':'Gana '+away.name,water?`${stars} estrellas · ${Math.floor(distance)} m recorridos`:`${home.name} ${me} – ${cpu} ${away.name} · Pizza PUMO ${collected}/5`);
  }
  function choose(n:number){
    if(mode!=='play')return;
    if(water){lane=n;return}
    if(phase!=='choose')return;
    if(attack()){
      shot=n;dive=Math.random()<R.saveChance[easy]?shot:([-1,0,1].filter(i=>i!==shot)[Math.floor(Math.random()*2)]);
    }else{shot=target;dive=n}
    phase='flight';timer=0;message(attack()?'¡Chutaste!':'¡A por ella!');
  }
  function football(dt:number){
    timer+=dt;
    if(phase==='flight' && timer-dt<R.flight*.46 && timer>=R.flight*.46)tone(210);
    if(phase==='choose'&&!attack()&&timer>=R.read[easy]+(collected===5?1:0))choose(2);
    else if(phase==='flight'&&timer>=R.flight){
      const goal=shot!==dive;
      if(goal){if(attack())me++;else cpu++}
      result=goal?'¡Gol de '+(attack()?home:away).name+'!':'¡Paradón de '+(attack()?away:home).name+'!';
      if(goal===attack() && collected<names.length){
        result+=' +'+names[collected++];
        if(collected===5)result='¡Pizza PUMO completa! Defensa +1 s';
      }
      message(result);tone(goal===attack()?740:155);phase='feedback';timer=0;
    }else if(phase==='feedback'&&timer>=R.feedback){
      turn++;
      if(turn>=R.rounds*2&&turn%2===0&&me!==cpu)finish(me>cpu);
      else resetTurn();
    }
  }
  function race(dt:number){
    x+=(lane-x)*(1-Math.exp(-dt*R.steering));boost=Math.max(0,boost-dt);slow=Math.max(0,slow-dt);
    distance+=dt*(slow?R.slowed:boost?R.boosted:R.speed);rival+=dt*R.opponent[easy];
    if(distance>=next*R.interval&&next<course.length){
      if(Math.abs(x-course[next])<R.reach){
        if(next%3===0){slow=R.slowTime;boost=0;tone(125)}
        else{stars++;boost=R.boostTime;slow=0;tone(660)}
      }next++;
    }
    message(slow?'¡Boya! Pierdes velocidad':boost?'¡Turbo! +1 estrella':distance<90?'Recoge estrellas · Evita las boyas':distance>=rival?'¡Vas primero!':'Brócoli va delante');
    if(Math.max(distance,rival)>=R.length){distance=Math.min(distance,R.length);finish(distance>=rival)}
  }
  function rect(color:string,a:number,b:number,c:number,d:number){g.fillStyle=color;g.fillRect(a,b,c,d)}
  function oval(color:string,a:number,b:number,c:number,d=c){g.fillStyle=color;g.beginPath();g.ellipse(a,b,c,d,0,0,Math.PI*2);g.fill()}
  function label(s:string,a:number,b:number,size:number,color='#fff'){
    g.font='900 '+size+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(s,a,b)
  }
  function sprite(pic:HTMLImageElement,a:number,b:number,size:number){
    if(pic.naturalWidth)g.drawImage(pic,a-size/2,b-size/2,size,size)
  }
  function sky(bottom:string){
    const fill=g.createLinearGradient(0,0,0,h*.6);fill.addColorStop(0,'#3088ea');fill.addColorStop(1,bottom);g.fillStyle=fill;g.fillRect(0,0,w,h);
    oval('#fff1aa',w*.78,h*.18,h*.075);
    for(let i=0;i<6;i++)for(let j=-1;j<=1;j++)oval('#ffffffba',(i*w*.35+time*8)%(w+150)-75+j*31,h*(.12+i%3*.065),41,26-Math.abs(j)*9)
  }
  let backdrop:HTMLCanvasElement|undefined;
  function sphere(a:number,b:number,r:number,light:string,dark:string){
    const fill=g.createRadialGradient(a-r*.35,b-r*.48,r*.06,a,b,r);
    fill.addColorStop(0,light);fill.addColorStop(1,dark);
    g.fillStyle=fill;g.beginPath();g.arc(a,b,r,0,Math.PI*2);g.fill();
  }
  function pitch(){
    if(match){
      const progress=phase==='choose'?0:phase==='feedback'?1:Math.min(1,timer/R.flight);
      match.draw(attack()?home:away,attack()?away:home,[10,7,9,11,8][Math.floor(turn/2)%5],shot,dive,progress,time,phase==='feedback'?timer:0,attack());
      return
    }
    const width=Math.min(w*.91,h*.88),left=(w-width)/2,ground=h*.54,high=width*.32;
    backdrop??=stadium(w,h,width);g.drawImage(backdrop,0,0);
    const t=phase==='choose'?0:phase==='feedback'?1:Math.min(1,timer/R.flight);
    const kicked=Math.max(0,(t-.35)/.65),dx=dive===2?0:dive;
    const shake=phase==='feedback'&&shot!==dive?Math.sin(timer*25)*Math.exp(-timer*5)*high*.06:0;
    const back=ground-high*.12+shake,netWidth=width*.91;
    g.strokeStyle='#ffffff83';g.lineWidth=1;
    g.beginPath();
    for(let i=0;i<=36;i++){
      const a=i/36-.5;
      g.moveTo(w/2+a*width,ground-high);g.lineTo(w/2+a*netWidth,back-high*.77);g.lineTo(w/2+a*netWidth,back);
    }
    for(let i=0;i<=12;i++){
      const y=back-i/12*high*.77;
      g.moveTo(left,ground-i/12*high);g.lineTo(w/2-netWidth/2,y);g.lineTo(w/2+netWidth/2,y);g.lineTo(left+width,ground-i/12*high)
    }
    g.stroke();
    g.lineWidth=Math.max(5,width*.013);g.strokeStyle='#fff';g.shadowBlur=5;g.shadowColor='#121331';
    g.beginPath();g.moveTo(left,ground);g.lineTo(left,ground-high);g.lineTo(left+width,ground-high);g.lineTo(left+width,ground);g.stroke();g.shadowBlur=0;
    if(phase==='choose')for(let i=0;i<3;i++){
      const a=w/2+(i-1)*width/3,active=!attack()&&target===i-1;
      oval(active?'#ffcd25':'#171639be',a,ground-high*.8,high*.095);
      label(String(i+1),a,ground-high*.8,high*.12,active?'#351450':'white')
    }
    const diveT=Math.sin(kicked*Math.PI/2),reach=Math.abs(dx)*diveT;
    const keeperX=w/2+dx*width*.213*diveT;
    const jump=Math.sin(kicked*Math.PI)*.17;
    oval('#06191a72',keeperX,ground,high*(.21+.19*reach),high*.04);
    player(g,attack()?away:home,keeperX,ground-high*(.34+jump-.06*reach)+Math.sin(time*5)*2,
      high*.76,true,reach,dx*diveT*1.28,1,attack());
    const spot=Math.min(h*.766,h-89),start=Math.min(high*1.09,h*.245);
    oval('#fff',w/2,spot,high*.113,high*.025);
    const kick=Math.min(1,t/.35),follow=Math.sin(kicked*Math.PI);
    const sx=w/2-start*(.97-.77*kick),sy=spot+start*(.36-.29*kick);
    oval('#06191a66',sx,sy,start*.24,start*.052);
    player(g,attack()?home:away,sx,sy-start*.49,start,false,kick*.65+follow*.35,
      -.13*kick,[10,7,9,11,8][Math.floor(turn/2)%5],!attack());
    const bx=w/2+shot*width/3*kicked,r=high*(.108-.054*kicked);
    const floor=spot+(ground-spot)*kicked;
    const by=floor-r-high*(.28*kicked+.32*Math.sin(kicked*Math.PI));
    oval('#10251670',bx,floor,r,.3*r);
    sphere(bx,by,r,'#ffffff','#a6b0bd');
    g.save();g.translate(bx,by);g.rotate(kicked*6);
    for(let i=0;i<6;i++){
      g.save();if(i){g.rotate(i*Math.PI*.4);g.translate(0,-r*.855);g.scale(.83,.45)}
      g.beginPath();for(let j=0;j<5;j++)g.lineTo(Math.sin(j*Math.PI*.4)*r*.35,-Math.cos(j*Math.PI*.4)*r*.35);
      g.closePath();g.fillStyle='#141e31';g.fill();g.restore()
    }
    g.restore();
    if(phase==='feedback'&&shot!==dive)for(let i=0;i<48;i++)rect(['#ffcc2a','#fd2863','#fff'][i%3],(i*137)%w,h*(timer*.62+(i%7)*.07),6,10)
  }
  function slide(){
    sky('#fff2bc');
    rect('#11bebf',0,h*.32,w,h);
    for(let i=0;i<42;i++)rect('#aaffee88',(i*157+time*11)%w,h*(.34+i%16*.04),27,2);
    const span=Math.min(w*.92,h*1.28);
    function point(d:number,l:number){
      const t=1/(1+d/33), width=span*(.09+.91*t);
      const bend=Math.sin((distance+d)*.033)*span*.21*(1-t);
      return {a:w/2+bend+l*width/3,b:h*(.23+.52*t),s:width}
    }
    for(let i=0;i<6;i++){
      const a=i%2?w*.95:w*.05,b=h*(.41+i*.09),s=h*.12;
      oval('#fcc673',a,b,s,s*.3);rect('#9b5736',a-5,b-s,10,s);
      for(let j=0;j<7;j++){g.save();g.translate(a,b-s);g.rotate(j*.9);oval(j%2?'#128352':'#52bc54',s*.34,0,s*.42,s*.11);g.restore()}
    }
    for(let i=110;i>=-10;i--){
      const p=point(i,0),q=point(i-1,0);
      for(const [l,r,c] of [[-1.7,1.7,'#7236d2'],[-1.62,1.62,'#ffb930'],[-1.51,1.51,'#f8fffe'],[-1.45,1.45,Math.floor((i+distance)/4)%2?'#1fb5f5':'#24c3fc'],[-.52,-.48,'#acfaff'],[.48,.52,'#acfaff']] as const){
        g.fillStyle=c;g.beginPath();g.moveTo(p.a+p.s*l/3,p.b-1);g.lineTo(p.a+p.s*r/3,p.b-1);g.lineTo(q.a+q.s*r/3,q.b);g.lineTo(q.a+q.s*l/3,q.b);g.fill()
      }
    }
    for(let i=0;i<12;i++){
      const d=(i*9+108-distance%108)%108,p=point(d,i%2?1.31:-1.31);
      oval('#fff9',p.a,p.b,p.s*.014,p.s*.006)
    }
    const finishLine=R.length-distance;
    if(finishLine<110){const p=point(finishLine,0);for(let i=0;i<20;i++)rect(i%2?'#fff':'#3e175c',p.a-p.s/2+p.s*i/20,p.b,p.s/20+1,9)}
    for(let i=Math.min(course.length-1,next+5);i>=next;i--){
      const d=i*R.interval-distance;if(d>110)continue;
      const p=point(d,course[i]),r=p.s*.071;
      oval('#104a9266',p.a,p.b,r,r*.3);
      if(i%3===0){
        oval('#fb2541',p.a,p.b-r*.68,r);oval('#fff',p.a,p.b-r*.6,r*1.03,r*.28);
        oval('#bc0f38',p.a,p.b-r*1.5,r*.46,r*.2)
      }else{
        g.beginPath();for(let j=0;j<10;j++){const a=j*Math.PI/5,b=r*(j%2?.56:1.13);g.lineTo(p.a+Math.sin(a)*b,p.b-r-Math.cos(a)*b)}
        g.closePath();g.strokeStyle='#e48100';g.lineWidth=3;g.stroke();g.fillStyle='#ffec29';g.fill()
      }
    }
    const gap=rival-distance;
    if(gap>0 && gap<95){
      const other=point(gap,Math.sin(rival*.044)),size=Math.min(other.s*.17,h*.12);
      g.save();g.globalAlpha=Math.min(.94,gap/8,(95-gap)/18);
      oval('#7819bb',other.a,other.b,size*.72,size*.3);
      sprite(veg,other.a,other.b-size*.48,size);g.restore();
    }
    const player=point(0,x),size=Math.min(player.s*.21,h*.17);
    for(let i=0;i<24;i++){
      const a=(time*2+i/24)%1;
      oval('#ffffffbb',player.a+(i%2?1:-1)*size*(.6+a*.4),player.b+size*a*.74,size*.05*(1-a))
    }
    oval('#832954',player.a,player.b,size*.71,size*.31);oval('#ff3458',player.a,player.b-5,size*.72,size*.3);
    sprite(hero,player.a,player.b-size*.49+Math.sin(time*6)*3,size);
    label('PUMO',player.a,player.b+1,size*.19);
    progressBar()
  }
  function progressBar(){
    const bar=w*.72;
    rect('#30196a',w*.14,h*.236,bar,8);
    for(const [pic,n,offset] of [[hero,distance,-8],[veg,rival,10]] as const){
      sprite(pic,w*.14+bar*n/R.length,h*.236+offset,30)
    }
    sprite(pizza,w*.88,h*.236,28)
  }
  function loop(now:number){
    const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
    if(mode==='play'){time+=dt;if(water)race(dt);else football(dt)}
    if(mode==='menu')time+=dt;
    if(mode==='play'&&water)root.querySelectorAll('footer button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===lane+1)));
    el('output').title=water?name:home.name+' vs '+away.name;
    const score=water?`★ ${stars} · ${Math.floor(distance)} / ${R.length} m`:
      `${home.code} ${me} – ${cpu} ${away.code}\n${turn>=2*R.rounds?'Desempate':'Ronda '+(1+Math.floor(turn/2))+' de '+R.rounds}`;
    if(el('output').textContent!==score)el('output').textContent=score;
    if(park){
      park.draw(distance,x,rival,time,course,next,boost,slow);
      g.clearRect(0,0,w,h);
      if(h>500)progressBar()
    }
    else if(water)slide();else pitch();
    frame=requestAnimationFrame(loop)
  }
  function resize(){
    backdrop=undefined;
    w=root.clientWidth;h=root.clientHeight;
    const scale=Math.min(2,window.devicePixelRatio||1);
    park?.resize(w,h);match?.resize(w,h);canvas.width=w*scale;canvas.height=h*scale;g.setTransform(scale,0,0,scale,0,0)
  }
  function pause(){if(mode==='play'){mode='pause';modal('Pausa',instructions)}}
  function action(id:string){
    if(!audio&&window.AudioContext)audio=new AudioContext();
    if(audio?.state==='suspended')void audio.resume();
    if(id==='play')play();
    else if(id==='pause')pause();
    else if(id==='resume'){mode='play';el('.veil').hidden=true}
    else if(id==='sound'){muted=!muted;save('.mute',+muted);soundIcon();tone(500)}
    else if(id==='menu')menu();
    else if(id==='normal'||id==='easy'){easy=Number(id==='easy');save('.easy',easy);menu()}
    else choose(Number(id)-1)
  }
  const controller=new AbortController(), options={signal:controller.signal};
  panel.addEventListener('change',e=>{
    const field=e.target as HTMLSelectElement;
    if(field.dataset.side==='1'){
      randomOpponent=field.value==='-1';save('.manual',Number(!randomOpponent));
      if(randomOpponent){el('.clubPair').outerHTML=selectors();return}
    }
    const choice=teams[Number(field.value)];
    if(field.dataset.side==='0'){if(choice===away)away=home;home=choice}
    else {if(choice===home)home=away;away=choice}
    save('.home',teams.indexOf(home));save('.away',teams.indexOf(away));
    el('.clubPair').outerHTML=selectors();
    panel.querySelector<HTMLSelectElement>('[data-side="'+field.dataset.side+'"]')?.focus()
  },options);
  root.addEventListener('click',e=>{
    const t=e.target as HTMLElement;
    if(t.closest('a')){e.preventDefault();nav.go('/juegos');return}
    const b=t.closest('button');
    if(b?.dataset.do)action(b.dataset.do);
    else if(t instanceof HTMLCanvasElement){
      const span=water?w:Math.min(w*.91,h*.88);
      choose(Math.max(-1,Math.min(1,Math.round((e.clientX-w/2)*3/span))))
    }
  },options);
  window.addEventListener('keydown',e=>{
    if(e.repeat)return;
    if(e.key==='Escape'){action(mode==='pause'?'resume':'pause');return}
    if(mode!=='play')return;
    const keys:Record<string,string>={ArrowLeft:'0',ArrowDown:'1',ArrowUp:'1',ArrowRight:'2','1':'0','2':'1','3':'2',a:'0',s:'1',d:'2'};
    if(keys[e.key]){e.preventDefault();action(keys[e.key])}
  },options);
  window.addEventListener('blur',pause,options);
  window.addEventListener('resize',resize,options);
  resize();soundIcon();menu();frame=requestAnimationFrame(loop);
  return ()=>{controller.abort();park?.dispose();match?.dispose();cancelAnimationFrame(frame);void audio?.close();root.replaceChildren()}
}
