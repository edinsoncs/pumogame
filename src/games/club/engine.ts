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
  }
  function finish(msg:string,points:number){
    submitScore(points);
    clearTimeout(timer);locked=true;board.inert=true;end.hidden=false;
    end.innerHTML=`${pic(friend(hero))}<h2>${msg}</h2><button>Otra partida</button><button>Más juegos</button>`;
    const [again,more]=end.querySelectorAll('button');again.onclick=start;more.onclick=()=>nav.go('/juegos');again.focus()
  }
  let table:ReturnType<typeof import('./table').createTable>|undefined;
  let closed=false;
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
  function three(){
    grid(9,3);const marks=Array(9).fill(0);say('Tu turno · coloca a PUMO');
    function place(i:number,side:number){
      marks[i]=side;cells[i].innerHTML=pic(friend(side===1?'purple_hero':'broccoli'));cells[i].disabled=true;
      const win=lines.find(line=>line.every(j=>marks[j]===side));
      if(win||!marks.includes(0)){
        win?.forEach(j=>cells[j].className='lit');locked=true;
        later(R.cpu,()=>finish(!win?'¡Empate!':side===1?'¡Ganaste!':'Gana Brócoli',!win?1:side===1?3:0));return true
      }
      return false
    }
    tap=i=>{
      if(marks[i]||place(i,1))return;
      locked=true;say('Juega Brócoli');
      later(R.cpu,()=>{
        const free=shuffle(range(9).filter(j=>!marks[j]));
        const threat=(side:number)=>free.find(k=>lines.some(l=>l.includes(k)&&l.every(j=>j===k||marks[j]===side)));
        if(!place(threat(2)??threat(1)??free[0],2)){locked=false;say('Tu turno')}
      })
    }
  }
  function orders(){
    grid(4,2);cells.forEach((b,i)=>{b.innerHTML=pic(food(i));b.ariaLabel=pieces[i]});
    const order=[rand(4)];let pos=0;
    function show(i:number){
      locked=true;say('Mira · '+order.length+' de '+R.sequence);
      if(i===order.length){pos=0;locked=false;say('Tu turno · repite el pedido');return}
      const b=cells[order[i]];b.className='lit';
      later(R.flash,()=>{b.className='';later(R.gap,()=>show(i+1))})
    }
    later(R.cpu,()=>show(0));locked=true;say('Prepárate');
    tap=i=>{
      if(i!==order[pos]){locked=true;say('¡Otra pista! Mira de nuevo');later(R.peek,()=>show(0));return}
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
        b.innerHTML=v===8?'':'<small>'+(v+1)+'</small>'
      });say('Ordena del 1 al 8 · '+moves+(moves===1?' movimiento':' movimientos'))
    }
    let previous=-1;
    for(let n=0;n<R.scramble;n++){
      const options=range(9).filter(j=>near(hole,j)&&j!==previous);previous=hole;swap(options[rand(options.length)])
    }
    const solved=()=>tiles.every((n,i)=>n===i);
    if(solved())swap(7);draw();
    tap=i=>{if(near(hole,i)){swap(i);moves++;draw();if(solved())finish('¡Pizza lista en '+moves+' pasos!',moves)}}
  }
  function ovens(){
    grid(9,3);const on=range(9).map(()=>true);let moves=0;
    function toggle(i:number){cells.forEach((_,j)=>{if(j===i||near(i,j))on[j]=!on[j]})}
    shuffle(range(9)).slice(0,3).forEach(toggle);
    function draw(){
      cells.forEach((b,j)=>{
        b.className=on[j]?'hot':'cold';b.ariaPressed=String(on[j]);b.ariaLabel='Horno '+(j+1);
        b.innerHTML='<span class="oven">'+pic(pizza)+'</span>'
      });say('Encendidos '+on.filter(Boolean).length+' / 9')
    }
    draw();tap=i=>{toggle(i);moves++;draw();if(on.every(Boolean))finish('¡Todo listo en '+moves+' toques!',moves)}
  }
  function odd(){
    let round=0,miss=0;
    function tray(){
      const cols=round<3?3:round<6?4:5;
      grid(cols*cols,cols);const target=rand(cells.length),[a,b]=shuffle(range(pieces.length));
      cells.forEach((cell,j)=>{const v=j===target?a:b;cell.innerHTML=pic(food(v));cell.ariaLabel=pieces[v]});
      say('Bandeja '+(round+1)+' / '+R.rounds);
      tap=i=>{
        if(i!==target){miss++;cells[i].className='cold';say('Busca otro ingrediente');return}
        cells[i].className='lit';locked=true;
        later(R.cpu,()=>{locked=false;if(++round===R.rounds)finish('¡Lo lograste! Fallos · '+miss,miss);else tray()})
      }
    }
    tray()
  }
  function harvest(){
    grid(9,3);let turn=0,score=0;
    function pop(){
      if(turn===R.harvest)return finish('Tomates · '+score+' / '+turn,score);
      turn++;locked=false;const [fruit,chile]=shuffle(range(9));
      cells.forEach((b,j)=>{b.className='soil';b.innerHTML=j===fruit?pic(food(0)):j===chile?pic(food(5)):'';b.ariaLabel=j===fruit?'Tomate':j===chile?'Chile':'Tierra'});
      say('Tomates '+score+' · Turno '+turn+' / '+R.harvest);
      tap=i=>{
        if(i!==fruit&&i!==chile)return;
        locked=true;if(i===fruit)score++;
        cells[i].className=i===fruit?'lit':'cold';say(i===fruit?'¡Tomate recogido!':'¡Cuidado con el chile!');
        later(R.cpu,pop)
      };
      later(Math.max(R.minimum,R.period-turn*R.step),pop)
    }
    pop()
  }
  function start(){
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
  return ()=>{closed=true;table?.dispose();clearTimeout(timer);root.replaceChildren()}
}
