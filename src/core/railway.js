import {key} from './random.js';

// Only use surveyed, public passage centrelines. Shared segments and
// intersections become a single network, even after a path edit.
export function haulageLine(d,level){
  const rooms=d.rooms.filter(r=>r.level===level);
  const entry=d.entrances.find(e=>e.level===level);
  const stair=d.connections.find(c=>c.kind==='stairs'&&rooms.some(r=>r.id===c.b));
  const landing=rooms.find(r=>r.id===(entry?.roomId??stair?.b))??rooms[0];
  const start=entry?.path.at(-1)??[landing.cx,landing.cy];
  const graph=new Map();
  function node(p){
    const k=key(...p);
    if(!graph.has(k))graph.set(k,{p,links:new Set(),cost:Infinity});
    return graph.get(k);
  }
  for(const c of [...d.connections,...(entry?[entry]:[])]){
    if(c.level!==level||!c.path||['secret','locked'].includes(c.kind)||
      Object.values(c.doorEnds??{}).some(t=>t==='secret'||t==='locked'))continue;
    for(let i=1;i<c.path.length;i++){
      const a=node(c.path[i-1]),b=node(c.path[i]);
      a.links.add(b);b.links.add(a);
    }
  }
  const first=node(start),queue=[first];
  first.cost=0;
  for(const current of queue){
    const prev=current.prev?.p;
    for(const next of current.links){
      const turn=prev&&prev[0]!==next.p[0]&&prev[1]!==next.p[1];
      const cost=current.cost+(turn?5:1);
      if(cost>=next.cost)continue;
      next.cost=cost;next.prev=current;queue.push(next);
    }
  }
  // Prefer industrial destinations, but don't terminate in a nearby office
  // when the mine continues well beyond it.
  let end=first,best=0;
  for(const r of rooms){
    const n=node([r.cx,r.cy]);
    if(r===landing||!Number.isFinite(n.cost))continue;
    const score=n.cost*(/Extraction|Sorting|Haulage|Smelter|Ore Vault/.test(r.purpose)?2.4:1);
    if(score>best){end=n;best=score;}
  }
  const path=[];
  for(let n=end;n;n=n.prev)path.push(n.p);
  return path.reverse();
}

// Round the compressed polyline, then resample at equal distances. Normals
// are shared by both rails, ties and carts so the gauge holds through bends.
export function railSamples(path,entry,floor){
  if(path.length<2)return [];
  const points=path.map(([x,y])=>[x+.5,y+.5]);
  if(entry)points.unshift(entry.opening[0].map((v,i)=>(v+entry.opening[1][i])/2));
  const knots=points.filter((p,i)=>{
    const a=points[i-1],b=points[i+1];
    return !a||!b||(p[0]-a[0])*(b[1]-p[1])!==(p[1]-a[1])*(b[0]-p[0]);
  });
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const curve=[knots[0]];
  for(let i=1;i<knots.length-1;i++){
    const p=knots[i],a=knots[i-1],b=knots[i+1];
    // Use the diagonal inside the turn only when it has been excavated.
    const inner=p.map((v,j)=>Math.floor(v)+Math.sign(a[j]-v)+Math.sign(b[j]-v));
    const reach=Math.min(floor?.has(key(...inner))?1.8:1.04,dist(a,p)*.49,dist(p,b)*.49);
    const u=mix(p,a,reach/dist(a,p)),v=mix(p,b,reach/dist(p,b));
    for(let j=0;j<=16;j++){
      const t=j/16;
      curve.push(mix(mix(u,p,t),mix(p,v,t),t));
    }
  }
  curve.push(knots.at(-1));
  const samples=[curve[0]];
  let step=.1;
  for(let i=1;i<curve.length;i++){
    const a=curve[i-1],b=curve[i],length=dist(a,b);
    for(;step<length;step+=.1)samples.push(mix(a,b,step/length));
    step-=length;
  }
  if(dist(samples.at(-1),curve.at(-1))>.001)samples.push(curve.at(-1));
  return samples.map(([x,y],i)=>{
    const a=samples[i-1]??samples[i],b=samples[i+1]??samples[i];
    return {x,y,angle:Math.atan2(b[1]-a[1],b[0]-a[0])};
  });
}
