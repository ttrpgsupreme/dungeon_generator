import {rng} from '../core/random.js';

function stroke(ctx,points,ink,size,fill){
  ctx.beginPath();
  for(const [x,y] of points)ctx.lineTo(x,y);
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  ctx.lineWidth=size;ctx.strokeStyle=ink;ctx.stroke();
}

export function drawWindow(ctx,s,p,mono){
  const [x,y]=s.a,dx=s.b[0]-x,dy=s.b[1]-y,h=Math.hypot(dx,dy)/2;
  ctx.save();ctx.translate(x+dx/2,y+dy/2);ctx.rotate(Math.atan2(dy,dx));
  const line=(pts,w=.045,c=p.ink)=>stroke(ctx,pts,c,w);
  ctx.fillStyle=p.floor;ctx.fillRect(-h,-.26,h*2,.52);
  ctx.fillStyle=mono?p.floor:s.window==='lead'?'#aec4be':'#c7dbe0';
  ctx.fillRect(-h,-.12,2*h,.24);
  for(const sign of [-1,1]){
    line([[-h,.14*sign],[h,.14*sign]],.064);
    line([[sign*h,-.23],[sign*h,.23]],.12);
    line([[sign*(h-.08),-.19],[sign*(h-.08),.19]],.034);
  }
  if(s.window==='lead'||s.window==='lattice'){
    const n=Math.round(h*6);
    for(let i=0;i<n;i++){
      const x=-h+2*h*i/n,u=h/n;
      const glass=!mono&&s.window==='lead'?(i%2?'#518483':'#efbf69'):null;
      stroke(ctx,[[x,0],[x+u,-.13],[x+2*u,0],[x+u,.13],[x,0]],p.ink,.027,glass);
    }
  }else line([[-h,0],[h,0]],.034);
  if(s.window!=='slit')line([[0,-.16],[0,.16]],.072);
  ctx.restore();
}

export function drawRockfalls(ctx,d,falls,p,mono){
  for(const {cells,dx,dy} of falls){
    const [x,y]=cells.at(-1),rand=rng(d.seed+'/debris/'+x+'/'+y);
    const timber=['mine','hideout','inn'].includes(d.settings.theme);
    ctx.save();ctx.translate(x+.5,y+.5);ctx.rotate(Math.atan2(dy,dx));
    const dark=p.ink,stone=mono?'#c3c1bb':p.paper;
    const line=(pts,w=.04,c=dark)=>stroke(ctx,pts,c,w);
    // Fractures run from the buried face into the surrounding rock.
    for(const k of [-1,1]){
      line([[.23,0],[.67,k*.21],[.94,k*.14],[1.18,k*.46],[1.55,k*.53]],.04);
      line([[.94,k*.14],[1.13,k*.02],[1.29,k*.12]],.026);
    }
    if(timber){
      for(const t of [-2.9,-1.85]){
        for(const side of [-1,1])stroke(ctx,[[t-.12,side*.55],[t+.12,side*.55],[t+.12,side*.31],[t-.12,side*.31]],dark,.04,stone);
      }
      line([[-1.9,-.4],[-1.57,.06],[-1.34,-.08],[-1.06,.44]],.15);
      line([[-1.9,-.4],[-1.57,.06],[-1.34,-.08],[-1.06,.44]],.065,stone);
    }
    for(let i=0;i<42;i++){
      const t=i/42,r=.035+t*.21*rand(),x=.31-(1-t)**2*2.9,y=(rand()-.5)*(.91-r);
      const pts=Array.from({length:5},(_,j)=>{
        const a=j*1.257+.56,k=r*(.72+rand()*.55);
        return [x+k*Math.cos(a),y+k*Math.sin(a)];
      });
      stroke(ctx,pts,dark,.032,rand.pick([stone,p.floor,p.faint]));
      if(r>.11)line([pts[2],[x,y],pts[4]],.022);
    }
    ctx.restore();
  }
}
