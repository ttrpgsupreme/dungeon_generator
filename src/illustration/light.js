import {lightsFor,visibility} from '../core/lighting.js';

export function illuminate(ctx,d,index,walls,gm){
  const level=d.levels[index],w=level.width+4,h=level.height+4;
  const mask=document.createElement('canvas'),scale=Math.min(18,Math.floor(2400/Math.max(w,h)));
  mask.width=w*scale;mask.height=h*scale;
  const brush=mask.getContext('2d');
  brush.fillStyle=gm?'#656779':'#464958';brush.fillRect(0,0,mask.width,mask.height);
  brush.scale(scale,scale);brush.translate(2,2);brush.globalCompositeOperation='lighter';
  const sources=lightsFor(d,index);
  for(const l of sources){
    brush.beginPath();
    for(const p of visibility(l,walls))brush.lineTo(...p);
    brush.closePath();
    const wash=brush.createRadialGradient(l.x,l.y,0,l.x,l.y,l.dim/5);
    wash.addColorStop(0,'#ffffff');wash.addColorStop(l.bright/l.dim,l.color+'ca');wash.addColorStop(1,l.color+'00');
    brush.fillStyle=wash;brush.fill();
  }
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=1;
  ctx.drawImage(mask,-2,-2,w,h);
  ctx.globalCompositeOperation='screen';
  for(const l of sources){
    const glow=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,.85);
    glow.addColorStop(0,l.color);glow.addColorStop(1,l.color+'00');
    ctx.fillStyle=glow;ctx.fillRect(l.x-.85,l.y-.85,1.7,1.7);
  }
  ctx.restore();
}
