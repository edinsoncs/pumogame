/** Print the current round onto the wooden pieces, including the sliding pizza. */
export function drawTile(c:CanvasRenderingContext2D,b:HTMLButtonElement,game:string){
  const img=b.querySelector('img'), number=Number(b.textContent);
  const lit=b.classList.contains('lit'),cold=b.classList.contains('cold');
  c.fillStyle=lit?'#b9ff62':cold?'#69567c':game==='mosaico'&&!number?'#361e28':'#fff4d8';
  c.fillRect(0,0,320,320);
  const ready=img?.naturalWidth;
  if(game==='mosaico'){
    if(!number)return;
    const i=number-1;
    if(ready)c.drawImage(img,-320*(i%3),-320*Math.floor(i/3),960,960);
    c.fillStyle=b.classList.contains('movable')?'#08794f':'#331956';
    c.beginPath();c.arc(61,62,54,0,Math.PI*2);c.fill();
    c.font='900 86px Arial';c.fillStyle='white';c.textAlign='center';c.fillText(String(number),61,92);
    return
  }
  if(game==='hornos'){
    c.fillStyle=cold?'#938799':'#e04b1c';
    c.beginPath();c.roundRect(16,16,288,284,[140,140,26,26]);c.fill();
    c.strokeStyle=cold?'#72687a':'#ffaf3f';c.lineWidth=7;
    for(let i=0;i<=8;i++){
      const a=i*Math.PI/8;c.beginPath();c.moveTo(160,160);c.lineTo(160+143*Math.cos(a),160-143*Math.sin(a));c.stroke()
    }
    const glow=c.createRadialGradient(160,235,20,160,235,178);
    glow.addColorStop(0,'#fff688');glow.addColorStop(.64,'#ff7600');glow.addColorStop(1,'#6e190e');
    c.fillStyle=cold?'#251d34':glow;c.beginPath();c.roundRect(48,55,224,210,[110,110,12,12]);c.fill();
    if(!cold){
      c.fillStyle='#ffef66';c.fill(new Path2D('M110 220 Q75 177 120 135 L122 169 Q160 140 151 85 Q195 114 185 157 L210 127 Q248 200 195 220Z'))
    }
    if(ready)c.drawImage(img,72,172,176,88);
    return
  }
  c.strokeStyle=lit?'#26994c':cold?'#ff8073':'#edc48a';c.lineWidth=9;
  c.beginPath();c.arc(160,160,144,0,Math.PI*2);c.stroke();
  if(ready){
    c.save();c.shadowColor='#461d4055';c.shadowBlur=12;c.shadowOffsetY=9;
    const scale=258/Math.max(img.naturalWidth,img.naturalHeight);
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    c.drawImage(img,160-w/2,160-h/2,w,h);c.restore()
  }
}
