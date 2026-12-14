import {rng} from '../core/random.js';

// Continuous beds of rock behind the excavated floor. Neighbouring courses
// share a warped contour so the seams bend together across an entire sheet.
export function bedrock(ctx,d,level,ground,p){
  const random=rng(d.seed+'/strata/'+level.index+'/'+d.illustrationRevision);
  const mono=d.settings.palette==='ink',warm=d.settings.theme==='cellars';
  const dark=mono?p.ink:warm?'#342b27':'#23272a';
  const light=mono?p.floor:warm?'#e2c8a4':'#c4c3b7';
  const base=mono?'#dedbd4':d.settings.palette==='midnight'?'#474758':warm?'#86715d':'#696765';
  ctx.save();
  ctx.fillStyle=base;ctx.fillRect(-2,-2,level.width+4,level.height+4);
  const angle=(random()-.5)*1.4,phase=random()*6;
  const reach=Math.hypot(level.width,level.height)/2+12;
  ctx.save();ctx.translate(level.width/2,level.height/2);ctx.rotate(angle);
  function stroke(path,color,alpha,width){
    ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke(path);
  }
  const seam=(x,y)=>y+1.65*Math.sin(.17*x+.06*y+phase)+.5*Math.sin(.52*x-.21*y)+.2*Math.cos(1.3*x+y*.3);
  for(let y=-reach;y<reach;){
    const height=1.2+random()*3.9;
    const bed=new Path2D();
    bed.moveTo(-reach,seam(-reach,y));
    for(let x=-reach;x<reach;x+=.65)bed.lineTo(x,seam(x,y)+random()*.16);
    for(let x=reach;x>=-reach;x-=.65)bed.lineTo(x,seam(x,y+height));
    ctx.globalAlpha=.025+random()*.105;ctx.fillStyle=random()<.58?dark:light;ctx.fill(bed);
    for(let x=-reach;x<reach;){
      const length=2.5+random()*7;
      const crack=new Path2D();
      crack.moveTo(x,seam(x,y));
      for(let u=0;u<=length;u+=.38+random()*.6)crack.lineTo(x+u,seam(x+u,y)+random()*.27);
      crack.lineTo(x+length,seam(x+length,y));
      if(random()<.57){
        const offset=random()*2-1;
        crack.lineTo(x+length+offset,seam(x+length,y)+height*.36);
        crack.lineTo(x+length+offset*.48,seam(x+length,y)+height*.57);
        crack.lineTo(x+length+offset*1.4,seam(x+length+offset*1.4,y+height));
      }
      stroke(crack,dark,.15+random()*.24,.05);
      ctx.save();ctx.translate(0,.11);stroke(crack,light,.19,.044);ctx.restore();
      x+=length;
    }
    y+=height;
  }
  ctx.restore();
  // Broken plates with a lit upper lip, a shaded face and short pen strokes.
  for(let i=0;i<Math.min(1900,level.width*level.height/8);i++){
    const x=random()*(level.width+4)-2,y=random()*(level.height+4)-2;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle+random()*.75-.38);
    for(let j=0;j<4;j++){
      const r=(.35+random()*1.37)/(1+j*.75);
      ctx.translate(j?random()*2-1:0,j?.42+random()*.43:0);
      const plate=new Path2D(),edge=new Path2D();
      plate.moveTo(-r,0);edge.moveTo(-r,0);
      for(const path of [plate,edge]){
        path.lineTo(-r*.65,-r*.32);path.lineTo(r*.41,-r*.43);path.lineTo(r,0);
      }
      plate.lineTo(r*.34,r*(.2+random()*.25));plate.lineTo(-r*.6,r*.25);plate.closePath();
      ctx.fillStyle=random()<.43?dark:light;ctx.globalAlpha=.08+random()*.26;ctx.fill(plate);
      stroke(plate,dark,.48,.047);stroke(edge,light,.53,.051);
      if(r>.65){
        const marks=new Path2D();
        for(let k=-3;k<=3;k++){marks.moveTo(k*.16*r,.24*r);marks.lineTo((k*.16-.15)*r,.51*r);}
        stroke(marks,dark,.48,.034);
      }
    }
    ctx.restore();
  }
  for(const [w,a] of [[4,.09],[2.4,.19],[1.3,.4],[.64,.65]])stroke(ground,dark,a,w);
  ctx.restore();
}
