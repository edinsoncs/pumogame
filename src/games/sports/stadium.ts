/** Draw the stands and pitch once per viewport size. */
export function stadium(w:number,h:number,width:number){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d')!, ground=h*.54, mid=w/2;
  let seed=352;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  function gradient(y:number,end:number,...colors:string[]){
    const g=c.createLinearGradient(0,y,0,end);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
  }
  c.fillStyle=gradient(0,ground,'#101735','#5d6eac','#ffc599');c.fillRect(0,0,w,h);
  const boards=Math.min(h*.443,ground-width*.32-9);
  c.fillStyle=gradient(0,boards,'#141731','#292856','#151a35');c.fillRect(0,h*.125,w,boards);
  const step=Math.max(5,h*.011);
  for(let j=0;j<2;j++){
    const start=h*(.15+j*.15);
    c.fillStyle='#484a79';c.fillRect(0,start-7,w,4);
    for(let y=start;y<start+h*.137;y+=step){
      for(let x=rand()*6;x<w;x+=step*.85){
        if(Math.abs((x-mid)%160)<9)continue;
        const b=y+rand()*step*.45;
        c.fillStyle=['#a02d50','#24234d','#b0bfd8','#794bb4','#edbb54','#465fad'][Math.floor(rand()*6)];
        c.fillRect(x,b,step*.73,step*.72);
        c.fillStyle=['#d2936f','#724135','#f1be92'][Math.floor(rand()*3)];
        c.fillRect(x+step*.16,b-step*.42,step*.39,step*.43);
      }
    }
  }
  c.fillStyle='rgba(12,18,55,.43)';c.fillRect(0,0,w,boards);
  for(const x of [w*.12,w*.88]){
    const y=h*.135;
    const glow=c.createRadialGradient(x,y,0,x,y,h*.32);
    glow.addColorStop(0,'#ffffffcd');glow.addColorStop(.3,'#b1e4ff59');glow.addColorStop(1,'#9ccfff00');
    c.fillStyle=glow;c.fillRect(0,0,w,boards);
    c.fillStyle='white';c.shadowColor='#ddfaff';c.shadowBlur=10;
    for(let i=-5;i<=5;i++)for(let j=0;j<3;j++)c.fillRect(x+i*step,y+j*step,step*.76,step*.68);
    c.shadowBlur=0;
  }
  c.fillStyle=gradient(boards,h,'#135739','#46a443','#237838','#114c33');c.fillRect(0,boards,w,h);
  for(let i=-12;i<12;i+=2){
    c.fillStyle='#c1ff9326';c.beginPath();
    for(const [x,y] of [[i,0],[i+1,0],[i+1,1],[i,1]])c.lineTo(mid+(x-.5)*width*(.12+y*.46),boards+y*(h-boards));
    c.fill()
  }
  for(let i=0;i<w*h*.14;i++){
    c.fillStyle=rand()<.5?'#eeffaf25':'#02281e29';
    c.fillRect(rand()*w,boards+rand()*h*.56,1+rand()*2,1.3);
  }
  c.fillStyle='#cd123b';c.fillRect(0,boards-h*.043,w,h*.043);
  c.textAlign='center';c.font='900 '+h*.032+'px Arial';c.fillStyle='white';
  for(let x=mid%135;x<w;x+=135)c.fillText('PUMO',x,boards-h*.009);
  c.strokeStyle='#ffffffdc';c.lineWidth=2;
  c.beginPath();c.moveTo(0,ground);c.lineTo(w,ground);
  for(const s of [-1,1]){
    c.moveTo(mid+s*width*.8,ground);c.lineTo(mid+s*width*1.14,h*.635);c.lineTo(mid,h*.635)
  }
  c.stroke();
  return canvas
}
