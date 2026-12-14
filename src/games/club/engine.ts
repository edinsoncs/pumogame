import {score as submitScore} from '@/lib/scores';
import {art,collection,pieces,pizza,rules as R} from './config';
import type { Nav } from '@/components/GameHost';

const rand=(n:number)=>Math.floor(Math.random()*n);
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
function shuffle(a:number[]){
  for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a
}
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const near=(a:number,b:number)=>Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3))===1;
const food=(i:number)=>art+'pumocman/ingredients/'+pieces[i]+'.webp';
const pic=(src:string)=>'<img draggable="false" alt="" src="'+src+'">';
const friend=(name:string)=>art+'home/'+name+'.webp';

/** Each game has its own round state and one cancellable animation timer. */
export function mount(root:HTMLElement,nav:Nav,opts?:Record<string,unknown>){
  const [game,title,,,hint,hero,color]=collection.find(c=>'pumo_'+c[0]===opts?.id)!;
  root.style.setProperty('--club',color);
  root.innerHTML=`<main><header><button id="leave" aria-label="Volver a juegos">‹ Juegos</button>
    <b>PUMO</b><button id="reset">Reiniciar</button></header>
    <h1>${title}</h1><p>${hint}</p><output aria-live="polite"></output>
    <section></section><div class="clubEnd" hidden></div></main>`;
  const board=root.querySelector('section')!,out=root.querySelector('output')!,end=root.querySelector<HTMLElement>('.clubEnd')!;
  const say=(text:string)=>{out.textContent=text};
  let timer=0,locked=false,tap:(i:number)=>void=()=>{};
  const later=(ms:number,f:()=>void)=>{clearTimeout(timer);timer=window.setTimeout(f,ms)};
  let cells:HTMLButtonElement[]=[];
  function grid(n:number,cols:number){
    board.style.gridTemplateColumns='repeat('+cols+',1fr)';
    board.replaceChildren();
    cells=range(n).map(i=>{
      const b=document.createElement('button');b.ariaLabel='Casilla '+(i+1);
      b.onclick=()=>{if(!locked)tap(i)};board.append(b);return b
    })
    if(game!=='parejas')table?.deal(cells)
  }
  function finish(msg:string,points:number){
    submitScore(points);
    clearTimeout(timer);locked=true;board.inert=true;end.hidden=false;
    end.innerHTML=`${pic(friend(hero))}<h2>${msg}</h2><button>Otra partida</button><button>Más juegos</button>`;
    const [again,more]=end.querySelectorAll('button');again.onclick=start;more.onclick=()=>nav.go('/juegos');again.focus()
  }
  let table:ReturnType<typeof import('./table').createTable>|undefined;
  let closed=false,disposeGalaxy:(()=>void)|undefined;
  function pairs(){
    grid(R.pairs*2,4);
    const deck=shuffle([...range(R.pairs),...range(R.pairs)]);
    let first=-1,count=0,moves=0;
    const score=()=>say('Parejas '+count+' / '+R.pairs+'   ·   Intentos '+moves);
    score();
    cells.forEach((b,i)=>{
      b.innerHTML=`<span class="tile" aria-hidden="true">
        <span class="cover">${pic(friend('purple_hero'))}<strong>PUMO</strong></span>
        <span class="edge"></span><span class="edge"></span>
        <span class="ingredient">${pic(food(deck[i]))}<i>✓</i></span>
      </span>`;
    });
    table?.deal(cells);
    tap=i=>{
      if(i===first||cells[i].disabled)return;
      cells[i].className='open';cells[i].ariaLabel=pieces[deck[i]];
      if(first<0){first=i;return}
      moves++;
      if(deck[first]===deck[i]){
        for(const j of [first,i]){cells[j].disabled=true;cells[j].className='open found'}
        first=-1;count++;score();
        if(count===R.pairs){locked=true;later(R.peek,()=>finish('¡Todas en '+moves+' intentos!',moves))}
      }else{
        score();locked=true;
        later(R.peek,()=>{
          for(const j of [first,i]){cells[j].className='';cells[j].ariaLabel='Casilla '+(j+1)}
          first=-1;locked=false
        })
      }
    }
  }
  const wins=[0,0];
  function three(){
    if(window.AudioContext){
      audio??=new AudioContext();
      void audio.resume().catch(()=>{})
    }
    const arena=root.querySelector<HTMLElement>('.orbit')!;
    arena.querySelectorAll('em').forEach(e=>e.remove());
    const turn=(side:number)=>root.dataset.turn=String(side);
    turn(1);
    grid(9,3);
    out.insertAdjacentHTML('beforebegin',`<div class="duel">
      <span>${pic(friend('purple_hero'))} Tú <b>${wins[0]}</b></span>
      <strong>VS</strong>
      <span><b>${wins[1]}</b> Brócoli ${pic(friend('broccoli'))}</span></div>`);
    function beam([a,,b]:number[],side:number){
      const xy=(n:number)=>[(n%3)*100+50,Math.floor(n/3)*100+50];
      const [x,y]=xy(a),[u,v]=xy(b);
      board.insertAdjacentHTML('beforeend',`<svg aria-hidden="true" viewBox="0 0 300 300"><path pathLength="1" d="M${x} ${y} L${u} ${v}"/></svg>`);
      wins[side-1]++;
      root.querySelectorAll('.duel b')[side-1].textContent=String(wins[side-1]);
      if(side===1){
        arena.insertAdjacentHTML('beforeend',range(54).map(i=>`<em style="left:${i*37%100}%;animation-delay:${i%11*.06}s;background:${['#ffe873','#87ffff','#ff79dc'][i%3]}"></em>`).join(''))
      }
    }
    const marks=Array(9).fill(0);say('Tu turno · coloca a PUMO');
    function place(i:number,side:number){
      marks[i]=side;cells[i].ariaLabel=side===1?'PUMO':'Brócoli';cells[i].innerHTML=pic(friend(side===1?'purple_hero':'broccoli'));cells[i].disabled=true;
      cells[i].dataset.side=String(side);note(side===1?2:0);
      const win=lines.find(line=>line.every(j=>marks[j]===side));
      if(win||!marks.includes(0)){
        win?.forEach(j=>cells[j].className='lit');locked=true;
        turn(side);
        if(win)beam(win,side);
        say(win?(side===1?'¡Tu línea de energía!':'¡Línea de Brócoli!'):'¡Empate!');
        later(1650,()=>{
          finish(!win?'¡Empate!':side===1?'¡Ganaste!':'Gana Brócoli',!win?1:side===1?3:0);
          end.querySelector('img')!.src=friend(win&&side===2?'broccoli':'purple_hero');
          end.querySelector('h2')!.insertAdjacentHTML('afterend',`<strong>Tú ${wins[0]} · ${wins[1]} Brócoli</strong>`)
        });return true
      }
      return false
    }
    tap=i=>{
      if(marks[i]||place(i,1))return;
      locked=true;turn(2);say('Juega Brócoli');
      later(720,()=>{
        const free=shuffle(range(9).filter(j=>!marks[j]));
        const threat=(side:number)=>free.find(k=>lines.some(l=>l.includes(k)&&l.every(j=>j===k||marks[j]===side)));
        if(!place(threat(2)??threat(1)??free[0],2)){locked=false;turn(1);say('Tu turno · elige una casilla')}
      })
    }
  }
  let audio:AudioContext|undefined;
  function note(index:number){
    if(!audio||audio.state!=='running')return;
    const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    osc.frequency.value=[262,330,392,523][index];
    gain.gain.setValueAtTime(.001,now);
    gain.gain.exponentialRampToValueAtTime(.13,now+.025);
    gain.gain.exponentialRampToValueAtTime(.001,now+.38);
    osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+.4)
  }
  function orders(){
    if(window.AudioContext){
      audio??=new AudioContext();
      void audio.resume().catch(()=>{})
    }
    grid(4,2);cells.forEach((b,i)=>{b.innerHTML=pic(food(i));b.ariaLabel=pieces[i]});
    const order=[rand(4)];let pos=0;
    function show(i:number){
      locked=true;say('Mira · '+order.length+' de '+R.sequence);
      if(i===order.length){pos=0;locked=false;say('Tu turno · repite el pedido');return}
      note(order[i]);const b=cells[order[i]];b.className='lit';
      later(R.flash,()=>{b.className='';later(R.gap,()=>show(i+1))})
    }
    later(R.cpu,()=>show(0));locked=true;say('Prepárate');
    tap=i=>{
      if(i!==order[pos]){locked=true;say('¡Otra pista! Mira de nuevo');later(R.peek,()=>show(0));return}
      note(i);const hit=cells[i];hit.className='lit';window.setTimeout(()=>hit.className='',180);
      pos++;say('Bien · '+pos+' / '+order.length);
      if(pos===order.length){
        if(pos===R.sequence)return finish('¡Pedido perfecto!',order.length);
        locked=true;order.push(rand(4));later(R.cpu,()=>show(0))
      }
    }
  }
  function mosaic(){
    grid(9,3);const tiles=range(9);let hole=8,moves=0;
    function swap(i:number){tiles[hole]=tiles[i];tiles[i]=8;hole=i}
    function draw(){
      tiles.forEach((v,i)=>{
        const b=cells[i];b.disabled=v===8;b.ariaLabel=b.disabled?'Hueco':'Pieza '+(v+1);
        b.style.background=v===8?'#231044':'#fff4d8 url('+pizza+') '+v%3*50+'% '+Math.floor(v/3)*50+'% / 300% 300%';
        b.className=near(hole,i)?'movable':'';
        b.innerHTML=v===8?'':pic(pizza)+'<small>'+(v+1)+'</small>'
      });say('Ordena del 1 al 8 · '+moves+(moves===1?' movimiento':' movimientos'))
    }
    let previous=-1;
    for(let n=0;n<R.scramble;n++){
      const options=range(9).filter(j=>near(hole,j)&&j!==previous);previous=hole;swap(options[rand(options.length)])
    }
    const solved=()=>tiles.every((n,i)=>n===i);
    if(solved())swap(7);draw();
    tap=i=>{
      if(!near(hole,i))return;
      const dest=cells[hole],from=cells[i].getBoundingClientRect(),to=dest.getBoundingClientRect();
      swap(i);moves++;draw();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        dest.animate([{transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px)'},{transform:'none'}],{duration:165,easing:'ease-out'});
      if(solved()){
        locked=true;cells[8].style.background='#fff4d8 url('+pizza+') 100% 100% / 300% 300%';
        later(800,()=>finish('¡Pizza lista en '+moves+' pasos!',moves))
      }
    };
    cells.forEach((b,i)=>{
      b.onpointerdown=e=>b.setPointerCapture(e.pointerId);
      b.onpointerup=e=>{
        if(!locked&&near(hole,i)&&document.elementFromPoint(e.clientX,e.clientY)===cells[hole]){
          tap(i);if(!locked){locked=true;later(200,()=>{locked=false})}
        }
      }
    })
  }
  function ovens(){
    grid(9,3);const on=range(9).map(()=>true);let moves=0;
    function toggle(i:number){cells.forEach((_,j)=>{if(j===i||near(i,j))on[j]=!on[j]})}
    shuffle(range(9)).slice(0,3).forEach(toggle);
    function draw(){
      cells.forEach((b,j)=>{
        b.className=on[j]?'hot':'cold';b.ariaPressed=String(on[j]);b.ariaLabel='Horno '+(j+1);
        b.innerHTML='<span class="oven">'+pic(pizza)+'</span>'
      });say('Encendidos '+on.filter(Boolean).length+' / 9 · Toques '+moves)
    }
    draw();tap=i=>{toggle(i);moves++;draw();if(on.every(Boolean))finish('¡Todo listo en '+moves+' toques!',moves)}
  }
  function odd(){
    let round=0,miss=0;
    function tray(){
      const cols=round<3?3:round<6?4:5;
      grid(cols*cols,cols);const target=rand(cells.length),[a,b]=shuffle(range(pieces.length));
      cells.forEach((cell,j)=>{const v=j===target?a:b;cell.innerHTML=pic(food(v));cell.ariaLabel=pieces[v]});
      say('Inmersión '+(round+1)+' / '+R.rounds);
      tap=i=>{
        if(i!==target){miss++;cells[i].className='cold';cells[i].disabled=true;say('Busca otra burbuja');return}
        cells[i].className='lit';locked=true;
        later(R.cpu,()=>{locked=false;if(++round===R.rounds)finish('¡Lo lograste! Fallos · '+miss,miss);else tray()})
      }
    }
    tray()
  }
  let garden:ReturnType<typeof import('./garden').createGarden>|undefined;
  function harvest(){
    grid(9,3);garden?.deal(cells);let turn=0,score=0;
    function pop(){
      if(turn===R.harvest)return finish('Tomates · '+score+' / '+turn,score);
      turn++;locked=false;const [fruit,chile]=shuffle(range(9));
      cells.forEach((b,j)=>{b.disabled=j!==fruit&&j!==chile;b.className='soil';b.innerHTML=j===fruit?pic(food(0)):j===chile?pic(food(5)):'';b.ariaLabel=j===fruit?'Tomate':j===chile?'Chile':'Tierra'});
      garden?.show(fruit,chile);
      say('Tomates '+score+' · Turno '+turn+' / '+R.harvest);
      tap=i=>{
        if(i!==fruit&&i!==chile)return;
        locked=true;garden?.pick(i===fruit);if(i===fruit)score++;
        cells[i].className=i===fruit?'lit':'cold';say(i===fruit?'¡Tomate recogido!':'¡Cuidado con el chile!');
        later(R.cpu,pop)
      };
      const duration=Math.max(R.minimum,R.period-turn*R.step);
      out.getAnimations({subtree:true}).forEach(a=>a.cancel());
      const bar=document.createElement('i');out.append(bar);
      bar.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration,fill:'forwards'});
      later(duration,pop)
    }
    pop()
  }
  function start(){
    root.querySelector('.duel')?.remove();
    clearTimeout(timer);board.inert=false;locked=false;end.hidden=true;
    ({parejas:pairs,tres:three,pedidos:orders,mosaico:mosaic,hornos:ovens,intruso:odd,huerto:harvest})[game]()
  }
  root.querySelector<HTMLButtonElement>('#leave')!.onclick=()=>nav.go('/juegos');
  root.querySelector<HTMLButtonElement>('#reset')!.onclick=start;
  board.replaceChildren();end.innerHTML=pic(friend(hero))+'<button>Jugar</button>';
  end.hidden=false;end.querySelector('button')!.onclick=start;
  if(game==='parejas'){
    root.querySelector('p')!.textContent='Gira dos cartas y encuentra las seis parejas.';
    start();
    import('./table').then(({createTable})=>{
      if(closed)return;
      table=createTable(root);table.deal(cells)
    }).catch(error=>{table?.dispose();table=undefined;console.warn('Vista alternativa de Parejas',error)})
  }
  if(game!=='parejas'&&game!=='huerto'){
    root.dataset.arcade=game;
    if(game==='tres'){
      root.insertAdjacentHTML('afterbegin','<div class="orbit" aria-hidden="true"><i></i><i></i><i></i></div>');
      import('./galaxy').then(({galaxy})=>{
        if(!closed)disposeGalaxy=galaxy(root,board)
      }).catch(e=>console.warn('Vista alternativa de Tres en raya',e));
      end.querySelector('img')!.outerHTML='<div class="faceoff">'+pic(friend('purple_hero'))+'<strong>VS</strong>'+pic(friend('broccoli'))+'</div>';
    }
    if(game==='intruso'||game==='pedidos'){
      const fx=document.createElement('div');fx.className='clubFx';fx.ariaHidden='true';
      fx.innerHTML=range(42).map(i=>'<i style="--n:'+i+';--size:'+(6+i*19%39)+'px;--delay:-'+(i*7%31)+'.2s"></i>').join('');
      root.prepend(fx)
    }
    end.insertAdjacentHTML('afterbegin','<h2>'+title+'</h2><p class="intro">'+hint+'</p>');
    if(game==='hornos')import('./table').then(({createTable})=>{
      if(closed)return;
      table=createTable(root,game);
      if(cells.length)table.deal(cells)
    }).catch(error=>{table?.dispose();table=undefined;console.warn('Vista alternativa',error)})
  }
  if(game==='huerto'){
    const play=end.querySelector('button')!;
    const reset=root.querySelector<HTMLButtonElement>('#reset')!;
    reset.disabled=play.disabled=true;play.textContent='Preparando…';
    import('./garden').then(({createGarden})=>{
      if(closed)return;
      garden=createGarden(root);
      if(cells.length)garden.deal(cells)
    }).catch(error=>console.warn('Vista alternativa del huerto',error))
      .finally(()=>{reset.disabled=play.disabled=false;play.textContent='Jugar'})
  }
  return ()=>{disposeGalaxy?.();void audio?.close();delete root.dataset.turn;delete root.dataset.arcade;garden?.dispose();closed=true;table?.dispose();clearTimeout(timer);root.replaceChildren()}
}
