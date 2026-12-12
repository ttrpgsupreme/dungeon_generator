import {rng,key} from './random.js';
import {THEMES} from '../content/themes.js';

// Rank once across all floors. Do not depend on furnishing order or re-inking.
export function nestingRooms(d){
  const degree=new Map(),busy=new Set(d.entrances.map(e=>e.roomId));
  for(const c of d.connections)for(const id of [c.a,c.b]){
    degree.set(id,(degree.get(id)??0)+1);
    if(c.kind==='stairs')busy.add(id);
  }
  const random=rng(d.seed+'/brood');
  const candidates=d.rooms.map(r=>{
    const name=THEMES[d.settings.theme].rooms[r.templateIndex]?.[0]??r.purpose;
    const shelter=/roost|nest|cellar|cavern|grotto|store|crypt|larder|hollow|vault|stable|dormitory/i.test(name);
    const score=(busy.has(r.id)?-15:0)+(/Bailey|Yard/.test(name)?-20:0)+(shelter?5:0)
      +Math.min(4,r.cells.length/18)-(degree.get(r.id)??0)+random()*2;
    return {id:r.id,score};
  }).sort((a,b)=>b.score-a.score);
  return new Set(candidates.slice(0,d.rooms.length>=14?2:1).map(r=>r.id));
}

export function trackKind({theme,condition}){
  if(condition==='undead')return 'skeletal';
  if(condition==='nesting')return 'claw';
  if(!['evacuated','camp','outlaws','garrison','maintained'].includes(condition))return null;
  if(['garrison','outlaws'].includes(condition))return 'boot';
  if(['crypt','catacomb'].includes(theme))return 'skeletal';
  if(THEMES[theme]?.natural||theme==='sewer')return 'claw';
  return ['monastery','temple','cult','tower'].includes(theme)||condition==='camp'?'bare':'boot';
}

// Multi-source flood along actual walkable path steps. Shared stretches have
// one direction even when two paths were originally routed in opposite orders.
export function exitTrails(d){
  const nodes=new Map(),queue=[];
  function node(level,[x,y]){
    const id=level+'/'+key(x,y);
    if(!nodes.has(id))nodes.set(id,{level,x,y,links:new Set(),distance:Infinity});
    return nodes.get(id);
  }
  function link(a,b){a.links.add(b);b.links.add(a);}
  const centers=new Map(d.rooms.map(r=>[r.id,node(r.level,[r.cx,r.cy])]));
  for(const c of [...d.entrances,...d.connections]){
    if(['secret','locked'].includes(c.kind)||Object.values(c.doorEnds??{}).some(v=>v==='secret'||v==='locked'))continue;
    if(c.kind==='stairs'){link(centers.get(c.a),centers.get(c.b));continue;}
    let prev;
    for(const p of c.path??[]){
      const n=node(c.level,p);
      if(prev)link(prev,n);
      prev=n;
    }
    if(c.roomId&&prev){
      prev.distance=0;queue.push(prev);
      const [[a,b],[u,v]]=c.opening;
      prev.next={x:(a+u)-prev.x-1,y:(b+v)-prev.y-1,level:c.level};
    }
  }
  for(const n of queue)for(const p of n.links)if(!Number.isFinite(p.distance)){
    p.distance=n.distance+1;p.next=n;queue.push(p);
  }
  const brood=d.settings.condition==='nesting'?nestingRooms(d):null;
  const starts=d.rooms.filter(r=>!brood||brood.has(r.id)).map(r=>centers.get(r.id))
    .filter(n=>n.next).sort((a,b)=>b.distance-a.distance);
  const seen=new Set(),steps=[];
  let count=0;
  for(const start of starts){
    if(seen.has(start))continue;
    for(let n=start;n&&!seen.has(n)&&n.next;n=n.next){
      seen.add(n);
      if(n.level!==n.next.level)continue;
      steps.push({level:n.level,x:n.x,y:n.y,dx:n.next.x-n.x,dy:n.next.y-n.y,distance:n.distance});
    }
    if(++count>=(brood?brood.size:Math.ceil(d.rooms.length/6)))break;
  }
  return steps;
}
