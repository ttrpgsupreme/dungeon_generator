import {lightsFor} from '../core/lighting.js';
import {key} from '../core/random.js';

// The radius includes the support and contact shadow. Recompute after
// furniture edits so the illustration and GM badge always agree.
const mounts={
  oracle:['plaque',1.24],clock:['plaque',1],mirror:['plaque',1.1],anchor:['plaque',1.22],
  bell:['beam',1.04],whale:['beam',1.52],loom:['beam',1.18],
  cards:['table',1.06],maze:['table',1.12],hive:['table',1],lens:['table',1.08],
  egg:['coals',1.08],moth:['lantern',.98],tree:['soil',1.55],mushrooms:['soil',1.19],
  tidewell:['stone',1.58],compass:['inlay',1.42],snail:['trail',1.18]
};
import {stairPlan} from '../core/stairs.js';
export function curiositySite(d,r,lights){
  const feature=r.extraFeatures?.find(f=>f.motif?.startsWith('inn-'));
  const motif=feature?.motif;
  if(!motif)return null;
  if(feature.furnished){
    const a=r.assets.find(o=>o.type===motif&&!o.hidden);
    return a?{id:motif.slice(4),x:a.x,y:a.y,radius:Math.max(a.width??a.span??1,a.depth??1)*.56}:null;
  }
  const id=motif.slice(4),[mount,target]=mounts[id]??['inlay',1];
  const wall=['plaque','beam','lantern','coals','soil'].includes(mount);
  const floor=new Set(r.cells.map(q=>key(...q))),avoid=[],traffic=new Set(),neighbours=[];
  for(const light of lights??lightsFor(d,r.level))if(light.fixture?.symbol)avoid.push([light.x,light.y,.48]);
  for(const a of r.assets??[]){
    const horizontal=!!a.vertical!==(a.rotation%180===0);
    for(const t of a.span===2?[-.5,.5]:[0])avoid.push([a.x+(horizontal?t:0),a.y+(horizontal?0:t),.57]);
    if(mount==='table'?['bench','stool','chair','banquet','table'].includes(a.type):
      mount==='coals'||mount==='lantern'?['hearth','candles','brazier','lantern'].includes(a.type):false)neighbours.push(a);
  }
  for(const c of [...d.connections,...d.entrances]){
    if(![c.a,c.b,c.roomId].includes(r.id))continue;
    if(c.kind==='stairs')for(const s of stairPlan(d).get(r.id)??[])avoid.push([s.x,s.y,s.ladder?.75:1.2]);
    for(const q of c.path??[])traffic.add(key(...q));
    for(const door of c.doors??[])avoid.push([(door.a[0]+door.b[0])/2,(door.a[1]+door.b[1])/2,.65]);
  }
  let best;
  for(const [i,j] of r.cells){
    const x=i+.5,y=j+.5;
    let radius=target,angle=0,nearest=Infinity,walk=3;
    for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
      const k=key(i+u,j+v);
      if(traffic.has(k))walk=Math.min(walk,Math.hypot(u,v));
      if(floor.has(k))continue;
      radius=Math.min(radius,Math.hypot(Math.max(0,Math.abs(u)-.5),Math.max(0,Math.abs(v)-.5))-.16);
      if((!u||!v)&&Math.abs(u+v)<nearest){
        nearest=Math.abs(u+v);angle=Math.atan2(v,u)+Math.PI/2;
      }
    }
    for(const [a,b,size] of avoid)radius=Math.min(radius,Math.hypot(x-a,y-b)-size);
    if(radius<=0)continue;
    const centre=Math.hypot(i-r.cx,j-r.cy);
    const near=Math.min(5,...neighbours.map(a=>Math.hypot(a.x-x,a.y-y)));
    const score=radius*9-(radius<=.5?20:0)-(wall?Math.min(4,nearest)*1.9:centre*.36)-near*.5
      -(mount==='inlay'?0:Math.max(0,radius+.46-walk)*2.8);
    if(!best||score>best.score)best={id,mount,x,y,radius,angle:wall?angle:0,score};
  }
  return best;
}
