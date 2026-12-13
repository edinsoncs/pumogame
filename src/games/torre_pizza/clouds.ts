// Bake a shallow volume once. Heights and radii are in units of texture height.
const banks = [
  [[-.65,.62,.20],[-.39,.51,.31],[-.09,.49,.32],[.16,.43,.37],[.44,.55,.26],[.69,.64,.19],[0,.66,.23]],
  [[-.67,.69,.14],[-.42,.58,.23],[-.19,.44,.36],[.12,.59,.22],[.36,.62,.19],[.62,.68,.13]],
  [[-.62,.64,.17],[-.32,.56,.27],[.02,.58,.22],[.32,.49,.32],[.62,.65,.16]],
  [[-.71,.7,.12],[-.44,.63,.18],[-.13,.58,.24],[.14,.6,.21],[.42,.57,.23],[.69,.68,.14]]
];

/** Render sunlight, soft self-shadowing and translucent wisps into a reusable cloud texture. */
export function cumulus(w:number,h:number,variant:number) {
  let seed=14781+variant;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const lattice=Float32Array.from({length:65536},()=>rand()-.5);
  function noise(x:number,y:number) {
    const i=Math.floor(x),j=Math.floor(y),k=(i&255)+256*(j&255);
    let u=x-i,v=y-j; u*=u*(3-2*u);v*=v*(3-2*v);
    return (1-v)*(lattice[k]*(1-u)+lattice[(k+1)&65535]*u)
      +v*(lattice[(k+256)&65535]*(1-u)+lattice[(k+257)&65535]*u);
  }
  const depth=new Float32Array(w*h), grain=new Float32Array(w*h);
  const rgba=new Uint8ClampedArray(w*h*4);
  function puff(cx:number,cy:number,r:number,z:number){
    const rx=r*h*1.14,ry=r*h;
    for(let y=Math.max(0,Math.floor(cy-ry));y<Math.min(h,cy+ry);y++){
      const dy=(y-cy)/ry;
      for(let x=Math.max(0,Math.floor(cx-rx));x<Math.min(w,cx+rx);x++){
        const dx=(x-cx)/rx,d=1-dx*dx-dy*dy;
        if(d>0) depth[y*w+x]=Math.max(depth[y*w+x],z+r*Math.sqrt(d));
      }
    }
  }
  for(const [x,y,r] of banks[variant]){
    const cx=w/2+x*h,cy=y*h;
    puff(cx,cy,r,0);
    for(let j=0;j<68;j++){
      const a=rand()*Math.PI*2,t=Math.sqrt(rand())*.95;
      const radius=r*(.08+rand()*.28);
      puff(cx+Math.cos(a)*t*r*h*1.1,cy+Math.sin(a)*t*r*h*.87,radius,
        r*(Math.sqrt(1-t*t)-.26)-radius*.2);
    }
  }
  const surface=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,u=x/h,v=y/h;
    const n=noise(u*15,v*15)+.48*noise(u*36,v*36)+.24*noise(u*88,v*88)+.12*noise(u*176,v*176);
    const sx=Math.round(x+h*n*.046),sy=Math.round(y+h*.045*noise(17+u*24,v*24)+h*n*.018);
    grain[i]=n;
    if(sx>=0&&sx<w&&sy>=0&&sy<h) surface[i]=depth[sy*w+sx]+n*.032;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,d=surface[i];
    if(d<=.018) continue;
    let shadow=0;
    for(let s=2;s<h*.48;s*=1.6){
      const dx=Math.round(s*.7),dy=Math.round(s);
      if(dx>x||dy>y) break;
      shadow=Math.max(shadow,(surface[i-dy*w-dx]-d)*h/(s+h*.035));
    }
    const shade=Math.min(1,.68*shadow+.42*y/h+.13*grain[i]);
    const edge=Math.min(1,x/(w*.06),(w-1-x)/(w*.06),y/(h*.08),(h-1-y)/(h*.14));
    const a=Math.min(1,(d-.018)*10)*edge;
    rgba.set([268-81*shade,262-69*shade,250-26*shade,255*a*a*(3-2*a)],i*4);
  }
  return rgba;
}
