import {field} from './field.js';
import {rng} from '../core/random.js';
import {outdoors} from '../content/settlement.js';
import {tree} from './woodland.js';

// Overhead profiles face right. Keep hooves tucked under the shoulders
// and haunches so the outline is carried by the head, ears and tail.
export function animal(ctx,herd,p,mono,v=0){
  ctx.save();ctx.scale(.015,.015);ctx.lineJoin='round';ctx.lineCap='round';
  const ink=p.ink,white=p.floor,dark=mono?'#555':'#493327';
  function pen(s,fill,w=3){
    const path=typeof s==='string'?new Path2D(s):s;
    if(fill){ctx.fillStyle=fill;ctx.fill(path);}
    if(w){ctx.lineWidth=w;ctx.strokeStyle=ink;ctx.stroke(path);}
  }
  function dot(x,y,r,c){const a=new Path2D();a.arc(x,y,r,0,Math.PI*2);pen(a,c,0)}
  function pair(fn){ctx.save();fn();ctx.scale(1,-1);fn();ctx.restore()}
  if(herd==='giant beetles'){
    pair(()=>pen('M-21 10L-28 23L-23 30M-4 12L-4 33M13 9L23 23L19 30M23 3Q32 16 41 16'));
    pen('M20 -12Q41 0 20 12Q-44 34 -39 0Q-42 -34 20 -12Z',mono?white:'#518079');
    pen('M-39 0H10M11 -15Q4 0 11 15');ctx.restore();return;
  }
  const pig=herd==='pigs',horse=herd==='horses',sheep=herd==='sheep',goat=herd==='goats';
  const coat=mono?white:pig?'#e69e88':sheep?white:horse?['#ad6640','#805039','#c89963'][v]:goat?'#c69f6c':v===1?'#ae6a47':white;
  if(sheep||goat||pig)ctx.scale(.82,.82);
  if(pig)pen('M-30 0C-62 -17 -49 18 -39 6Q-35 -2 -49 0');
  else if(horse)pen('M-24 -6Q-46 -11 -57 6Q-42 1 -51 13Q-36 12 -24 4Z',dark);
  else if(goat||sheep)pen('M-26 -5L-43 -10Q-43 5 -25 6Z',white);
  else {pen('M-27 -1Q-52 -4 -44 17');pen('M-46 13L-40 24L-39 14Z',dark)}
  const outline=new Path2D(sheep?
    'M-33 0Q-41 -13 -27 -16Q-25 -29 -10 -23Q0 -32 12 -22Q27 -28 29 -13Q41 -5 30 7Q34 23 18 21Q7 33 -4 24Q-19 30 -24 20Q-40 18 -33 0Z':
    pig?'M-35 0C-35 -35 24 -33 35 -12L35 12C24 33 -35 35 -35 0Z':
    'M-35 0Q-35 -24 -13 -20Q-3 -16 12 -19Q26 -20 32 -9V9Q26 20 12 19Q-3 16 -13 20Q-35 24 -35 0Z');
  pen(outline,coat);
  ctx.save();ctx.clip(outline);
  if(sheep)pen('M-21 -4q5 -10 13 -5M-9 12q5 -10 13 -4M9 -9q6 -5 10 0',null,1.6);
  else if(!pig&&!horse&&!goat){
    if(v===2)ctx.scale(1,-1);
    pen('M-36 -25L-10 -23Q1 -10 -14 -6Q-20 5 -34 0ZM3 25Q-10 9 7 6Q26 -3 20 21ZM12 -23Q5 -6 33 -9V-22Z',dark,0);
  }else if(pig&&v===1){dot(-16,-6,9,dark);dot(4,11,6,dark)}
  else pen('M-24 -11Q-15 -16 -7 -12',null,1.6);
  ctx.restore();
  if(horse){pen('M12 -12L42 -8V8L12 12',coat,2);pen('M6 -3L36 -5L40 2L12 5L17 1Z',dark,1)}
  pair(()=>{
    if(goat)pen('M34 7Q16 25 4 10Q21 15 32 1Z',white,2);
    else if(!pig&&!sheep&&!horse)pen('M34 8Q33 26 48 27Q30 34 27 10Z',white,2);
    pen(horse?'M32 6L40 16L42 6Z':pig?'M24 7L26 24L40 13Z':'M24 7Q19 23 38 16L38 7Z',sheep?dark:coat,2);
  });
  pen('M29 -10Q38 -16 52 -7L52 7Q38 16 29 10Z',sheep?dark:coat,2.5);
  pen('M46 -8Q59 -12 56 0Q59 12 46 8Z',pig||(!goat&&!horse&&!sheep)?mono?white:'#e5aa90':dark,2);
  pair(()=>{dot(52,3,1.6,ink);dot(40,8,2,sheep?white:ink)});
  ctx.restore();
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
      const nx=Math.max(1,Math.floor(w)),ny=Math.max(1,Math.floor(h)),heading=rand()*Math.PI*2;
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
        const x=w*((2*i+1)/nx-1),y=h*((2*j+1)/ny-1);
        if(Math.hypot(x,y)<1.15&&nx*ny>1)continue;
        ctx.save();ctx.translate(x+(rand()-.5)*.18,y+(rand()-.5)*.18);
        ctx.rotate(heading+(rand()-.5)*2.3+(rand()<.2?Math.PI:0));
        const size=.83+rand()*.14;ctx.scale(size,size);
        animal(ctx,r.herd,p,mono,rand.int(0,2));ctx.restore();
      }
    }else if(r.purpose==='Cropland'){
      field(ctx,w,h,p,mono,rand);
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
