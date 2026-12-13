import {rng} from '../core/random.js';
import {outdoors} from '../content/settlement.js';
import {tree} from './woodland.js';

function animal(ctx,herd,p,mono){
  const goat=herd==='goats',bug=herd==='giant beetles',sheep=herd==='sheep';
  function oval(x,y,w,h,color){
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();ctx.stroke();
  }
  const body=mono||sheep?p.floor:bug?'#577673':goat?'#ceaa7c':'#a86545';
  ctx.lineWidth=.06;
  for(const side of [-1,1]){
    for(const x of bug?[-.31,0,.31]:[-.31,.31]){
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+.09,.39*side);ctx.lineTo(x-.07,.49*side);ctx.stroke();
    }
    if(!bug&&!sheep){
      ctx.beginPath();ctx.moveTo(.5,0);ctx.quadraticCurveTo(.62,.37*side,goat?.16:.7,.34*side);ctx.stroke();
    }
  }
  oval(0,0,.54,.32,body);
  if(sheep)for(let i=0;i<8;i++)oval(Math.cos(i*.785)*.38,Math.sin(i*.785)*.21,.16,.14,body);
  if(bug){ctx.beginPath();ctx.moveTo(-.5,0);ctx.lineTo(.46,0);ctx.stroke();}
  else if(!sheep)oval(-.17,.07,.16,.14,p.floor);
  oval(.52,0,.23,.19,bug||sheep?p.ink:body);
}

export function drawPlots(ctx,d,p){
  if(d.settings.theme!=='settlement')return;
  const mono=d.settings.palette==='ink';
  for(const r of d.rooms){
    if(r.level||!outdoors.has(r.purpose))continue;
    const rand=rng(d.seed+'/produce/'+r.id),w=r.w/2-.26,h=r.h/2-.26;
    ctx.save();ctx.translate(r.cx+.5,r.cy+.5);
    ctx.globalAlpha=.92;ctx.lineWidth=.075;ctx.strokeStyle=p.ink;ctx.lineCap='round';
    if(r.purpose==='Market Green'){
      for(let i=0;i<4;i++)for(const side of [-1,1]){
        ctx.save();ctx.rotate(i*Math.PI/2);
        const a=i%2?h:w,b=i%2?w:h;
        ctx.translate(side*a*.52,-b+.25);
        const fabric=mono?p.ink:rand.pick(['#a44430','#50747b','#c89137','#6c7745']);
        for(let j=0;j<7;j++){
          ctx.fillStyle=j%2?p.floor:fabric;
          ctx.fillRect((j-3.5)*a*.1,0,a*.1,1.18);
        }
        ctx.strokeRect(-a*.35,0,a*.7,1.18);ctx.strokeRect(-a*.35,.64,a*.7,.08);
        ctx.fillStyle=p.ink;
        for(let j=0;j<6;j++)ctx.fillRect((j-2.8)*a*.1,1.25,.24,.23);
        ctx.restore();
      }
    }else if(r.herd){
      for(let i=0;i<4;i++){
        ctx.save();ctx.rotate(i*Math.PI/2);
        const a=i%2?h:w,b=i%2?w:h;
        ctx.strokeRect(-a,-b,a-.78,.13);ctx.strokeRect(.78,-b,a-.78,.13);
        ctx.fillStyle=p.ink;
        for(const s of [-1,1])for(let x=.78;x<a;x+=.92)ctx.fillRect(s*x-.1,-b-.05,.2,.24);
        ctx.restore();
      }
      for(let x=-w+1;x<w-.6;x+=2)for(let y=-h+1;y<h-.6;y+=2){
        if(Math.hypot(x,y)<1.25)continue;
        ctx.save();ctx.translate(x,y);ctx.rotate(rand()*6.28);animal(ctx,r.herd,p,mono);ctx.restore();
      }
    }else if(r.purpose==='Orchard'){
      for(let x=-w+1;x<w-.55;x+=2)for(let y=-h+1;y<h-.55;y+=2)tree(ctx,x,y,.88,p,mono,rand);
    }else{
      const fungi=r.purpose==='Mushroom Beds';
      for(let x=-w+.45;x<w-.28;x+=.84){
        ctx.fillStyle=mono?p.floor:fungi?'#9c877e':'#c59e56';
        ctx.fillRect(x-.34,-h,.68,h*2);ctx.strokeRect(x-.34,-h,.68,h*2);
        for(let y=-h+.37;y<h-.2;y+=.54){
          ctx.beginPath();
          if(fungi){
            ctx.fillStyle=mono?p.floor:'#a4c8bf';ctx.arc(x+rand()*.16-.08,y,.12+rand()*.1,0,6.29);ctx.fill();
          }else{
            ctx.moveTo(x-.21,y-.12);ctx.lineTo(x,y+.16);ctx.lineTo(x+.22,y-.16);ctx.moveTo(x,y+.16);ctx.lineTo(x,y-.24);
          }
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
}

// Merge coincident routes before inking them. Junctions and thresholds stay
// fixed while a short moving average softens raster steps between junctions.
export function townStreets(paths){
  const graph=new Map(),runs=[];
  function node(x,y){
    const id=Math.round(x*2)+','+Math.round(y*2);
    if(!graph.has(id))graph.set(id,{x,y,links:new Map()});
    return graph.get(id);
  }
  for(const {pts,width} of paths){
    let a;
    for(const p of pts){
      const b=node(...p);
      if(a&&a!==b){
        const w=Math.max(width,a.links.get(b)??0);
        a.links.set(b,w);b.links.set(a,w);
      }
      a=b;
    }
  }
  const junctions=new Set([...graph.values()].filter(a=>a.links.size!==2||new Set(a.links.values()).size>1));
  for(const start of [...junctions,...graph.values()])while(start.links.size){
    const points=[start],width=start.links.values().next().value;
    let a=start;
    do{
      const b=a.links.keys().next().value;
      a.links.delete(b);b.links.delete(a);
      points.push(b);a=b;
    }while(a.links.size&&!junctions.has(a)&&a!==start);
    const road=new Path2D();
    road.moveTo(start.x,start.y);
    for(let i=1;i<points.length-1;i++){
      const n=Math.min(i,points.length-i-1,3);
      let x=0,y=0;
      for(let j=-n;j<=n;j++){
        x+=points[i+j].x;y+=points[i+j].y;
      }
      road.lineTo(x/(2*n+1),y/(2*n+1));
    }
    road.lineTo(a.x,a.y);runs.push({road,width});
  }
  return runs;
}

export function roofscape(ctx,d,shells,p,mono,reveal){
  const plots=d.rooms.filter(r=>!r.level&&!outdoors.has(r.purpose));
  const upper=new Map(d.rooms.filter(r=>r.above).map(r=>[r.above,r]));
  for(const ring of shells){
    const xs=ring.map(v=>v[0]),ys=ring.map(v=>v[1]);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    const r=plots.find(q=>q.cx>=x&&q.cx<x+w&&q.cy>=y&&q.cy<y+h);
    if(!r||r.id===reveal)continue;
    const rand=rng(d.seed+'/roof/'+r.id),a=Math.max(w,h)/2,b=Math.min(w,h)/2;
    const ridge=rand()<.42?a:Math.max(.32,a-b*.85);
    const civic=/Hall|Temple|Guild|Shrine|Assay/.test(r.purpose);
    const tiles=mono?p.floor:civic?'#7c9292':/Cottage|Stable|Mill|Farm|Barn/.test(r.purpose)?'#c89e65':
      rand.pick(['#b96c4f','#be855e','#97745b','#b87754','#bd926c']);
    const roof=new Path2D();
    for(const point of ring)roof.lineTo(...point);
    roof.closePath();
    ctx.save();ctx.globalAlpha=1;
    const rise=upper.has(upper.get(r.id)?.id)?3:upper.has(r.id)?2:1;
    ctx.save();ctx.translate(.27*rise,.37*rise);ctx.globalAlpha=.29;ctx.fillStyle=p.ink;ctx.fill(roof);ctx.restore();
    ctx.strokeStyle=p.ink;ctx.lineWidth=.48;ctx.stroke(roof);
    ctx.fillStyle=tiles;ctx.fill(roof);ctx.clip(roof);
    ctx.translate(x+w/2,y+h/2);if(h>w)ctx.rotate(-Math.PI/2);
    ctx.globalAlpha=.32;ctx.fillStyle=p.floor;ctx.fillRect(-a,-b,2*a,b);
    ctx.fillStyle=p.ink;ctx.globalAlpha=.17;ctx.fillRect(-a,0,2*a,b);
    ctx.lineWidth=.043;ctx.globalAlpha=.32;ctx.beginPath();
    for(let i=-Math.ceil(b*2);i<=b*2;i++){
      const t=i*.5;
      ctx.moveTo(-a,t);ctx.lineTo(a,t);
      for(let j=-a+(i%2)*.42;j<a;j+=.84){ctx.moveTo(j,t);ctx.lineTo(j,t+.5);}
    }
    ctx.stroke();
    for(const s of [-1,1]){
      ctx.beginPath();ctx.moveTo(s*a,-b);ctx.lineTo(s*ridge,0);ctx.lineTo(s*a,b);
      ctx.globalAlpha=.23;ctx.fillStyle=s<0?p.floor:p.ink;ctx.fill();
      ctx.lineWidth=.1;ctx.globalAlpha=.84;ctx.stroke();
    }
    ctx.fillStyle=p.ink;ctx.fillRect(-ridge,-.14,ridge*2,.28);
    ctx.fillStyle=p.floor;ctx.fillRect(-ridge,-.12,ridge*2,.075);
    if(rand()<.74){
      ctx.translate(a*.47,-b*.54);
      ctx.fillStyle=p.floor;ctx.fillRect(-.42,-.37,.84,.74);ctx.strokeRect(-.42,-.37,.84,.74);
      ctx.fillStyle=p.ink;ctx.fillRect(-.25,-.21,.5,.42);
    }
    ctx.restore();
  }
}
