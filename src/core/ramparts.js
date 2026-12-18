import {keepPlan} from './keep.js';
import {pierPlan} from './coast.js';
import {rng,key} from './random.js';

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);

// Stretch a circuit around the occupied land, with an apron for the wall walk.
function hull(points){
  points.sort(([x,y],[u,v])=>x-u||y-v);
  function chain(list){
    const out=[];
    for(const p of list){
      while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  }
  return chain(points).concat(chain(points.reverse()));
}

export function ramparts(d,level,plan=keepPlan(d,level)){
  const {width,height,enclosure}=d.levels[level],stone=enclosure==='curtain';
  const rand=rng(d.seed+'/ramparts/'+level);
  const gates=d.entrances.filter(e=>e.level===level).map(e=>e.opening);
  // Older plans place gates right on the scene boundary.
  const inset=gates.some(g=>g.some(([x,y])=>!x||!y||x===width))?0:3;
  const {corners:wardCorners=[]}=plan;
  const points=[];
  const {riverBank=0,coastSide='west',coast}=d.levels[level];
  function pin(x,y){
    points.push([Math.max(inset+(coastSide==='west'?riverBank:0),Math.min(width-inset-(coastSide==='east'?riverBank:0),x)),
      Math.max(inset+(coastSide==='north'?riverBank:0),Math.min(height-inset-(coastSide==='south'?riverBank:0),y))]);
  }
  if(coast==='coast'&&gates.length&&enclosure!=='open'){
    const {reach,mid,low,high,end,toMap}=pierPlan(d.levels[level],gates[0]);
    if(reach)for(const t of [low-2,high+2])pin(...toMap(end,mid+t));
  }
  for(const [x,y] of wardCorners)for(const dx of [-5,5])for(const dy of [-5,5])pin(x+dx,y+dy);
  for(const room of d.rooms.filter(r=>r.level===level)){
    const pad=rand.int(stone?4:3,5),bevel=rand.int(2,pad+1);
    if(room.shape==='joined'){
      for(const [x,y] of room.cells)for(const dx of [-1,1])for(const dy of [-1,1]){
        pin(x+.5+dx*(pad+.5),y+.5+dy*(pad+.5-bevel));
        pin(x+.5+dx*(pad+.5-bevel),y+.5+dy*(pad+.5));
      }
      continue;
    }
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const x=room.cx+.5+dx*(room.w/2+pad),y=room.cy+.5+dy*(room.h/2+pad);
      pin(x-dx*bevel,y);pin(x,y-dy*bevel);
    }
  }
  for(const c of [...d.connections,...d.entrances]){
    if(c.level!==level||!c.path)continue;
    for(const [x,y] of c.path)for(const u of [-2,3])for(const v of [-2,3])pin(x+u,y+v);
  }
  for(const [a,b] of gates){
    const axis=a[0]===b[0]?1:0;
    for(const [p,k] of [[a,-4],[b,4]]){
      const q=p.slice();q[axis]+=k;pin(...q);
    }
  }
  const boundary=hull(points),ring=[],walls=[],towers=[];
  if(enclosure==='open')return {ring:boundary,walls,towers};
  const radius=inset?(stone?2.45:2.05):1.35;
  const pitch=d.settings.theme==='settlement'?40:rand.int(stone?17:14,stone?23:20);
  const reserved=gates.flat();
  // Put projections at substantial changes in direction first. Keep the
  // entrance flanks clear and add intermediate towers along long curtains.
  const corners=new Set();
  const clear=p=>reserved.every(q=>dist(p,q)>radius*2+3.5);
  for(const [i,p] of boundary.entries()){
    const a=boundary.at(i-1),b=boundary[(i+1)%boundary.length];
    if(Math.min(dist(a,p),dist(b,p))<radius+.4||!clear(p))continue;
    if(cross(a,p,b)<.32*dist(a,p)*dist(b,p))continue;
    corners.add(p);reserved.push(p);
  }
  function project(a,p,b){
    const start=mix(p,a,radius/dist(a,p)),end=mix(p,b,radius/dist(b,p));
    const angle=q=>Math.atan2(q[1]-p[1],q[0]-p[0]);
    const sweep=(angle(end)-angle(start)+Math.PI*2)%(Math.PI*2);
    const steps=stone?Math.round(sweep*3.3):4;
    const arc=[start];
    for(let i=1;i<steps;i++){
      const t=angle(start)+sweep*i/steps,r=radius*(!stone&&i===2?1.32:1);
      arc.push([p[0]+Math.cos(t)*r,p[1]+Math.sin(t)*r]);
    }
    arc.push(end);
    ring.push(...arc);towers.push({p,arc,radius});
  }
  for(const [i,a] of boundary.entries()){
    const b=boundary[(i+1)%boundary.length];
    if(corners.has(a))project(boundary.at(i-1),a,b);else ring.push(a);
    const events=[];
    for(const gate of gates){
      if(gate.every(q=>!cross(a,b,q)&&dist(a,q)+dist(q,b)<=dist(a,b)+.001))
        for(const q of gate)events.push({q});
    }
    const spans=Math.max(corners.size<3&&dist(a,b)>13?2:1,Math.round(dist(a,b)/pitch));
    for(let j=1;j<spans;j++){
      const q=mix(a,b,j/spans);
      if(clear(q)){events.push({q,tower:true});reserved.push(q);}
    }
    for(const {q,tower} of events.sort((u,v)=>dist(a,u.q)-dist(a,v.q))){
      if(tower)project(a,q,b);else ring.push(q);
    }
  }
  for(const [i,b] of ring.entries()){
    const a=ring.at(i-1);
    const gate=gates.find(g=>g.includes(a)&&g.includes(b));
    if(gate===gates[0]&&gate&&d.settings.entranceStyle==='open')continue;
    walls.push({a,b,door:gate?1:0,perimeter:true});
  }
  return {ring,walls,towers};
}

// Sample cell centres using the same ring as the map and scene wall compiler.
export function groundCells(ring,{height,width}){
  const result=new Set();
  for(let y=0;y<height;y++){
    const xs=[];
    for(const [i,[x,v]] of ring.entries()){
      const [a,b]=ring.at(i-1);
      if((v>y+.5)!==(b>y+.5))xs.push(x+(a-x)*(y+.5-v)/(b-v));
    }
    xs.sort((a,b)=>a-b);
    for(let i=0;i<xs.length;i+=2)
      for(let x=Math.max(0,Math.ceil(xs[i]-.5));x<width&&x+.5<xs[i+1];x++)result.add(key(x,y));
  }
  return result;
}
