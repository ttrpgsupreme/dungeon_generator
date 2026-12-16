import {landmarks} from '../content/settlement.js';
import {THEMES} from '../content/themes.js';
import {key,rng} from './random.js';
import {footprint} from './footprint.js';

// Only public routes count toward the walk from the main entrance.
export function deeperRoom(d,rooms,arrival){
  const dist=new Map([[arrival.id,0]]),queue=[arrival.id];
  for(const id of queue)for(const c of d.connections){
    if(c.kind==='stairs'||c.kind==='secret'||c.kind==='locked')continue;
    const other=c.a===id?c.b:c.b===id?c.a:null;
    if(!other||dist.has(other))continue;
    dist.set(other,dist.get(id)+1);queue.push(other);
  }
  const score=r=>(dist.get(r.id)??-1)*1000+Math.hypot(r.cx-arrival.cx,r.cy-arrival.cy);
  return rooms.slice().sort((a,b)=>score(b)-score(a))[0];
}

export function routeStairs(d){
  const dry=r=>THEMES[d.settings.theme].rooms[r.templateIndex]?.[0]!=='Underground Pool';
  for(const level of d.levels){
    const rooms=d.rooms.filter(r=>r.level===level.index);
    const links=d.connections.filter(c=>c.kind==='stairs'&&rooms.some(r=>r.id===c.a));
    if(!links.length||d.settings.theme==='prison'||level.storey||d.settings.theme==='tower'||d.settings.floorPlan==='stacked'||d.settings.theme==='settlement')continue;
    const incoming=d.connections.find(c=>c.kind==='stairs'&&rooms.some(r=>r.id===c.b));
    const start=rooms.find(r=>incoming?r.id===incoming.b:r.number===1)??rooms[0];
    const primary=links[0],end=d.rooms.find(r=>r.id===primary.b);
    let other=links[1];
    if(other){
      const roll=rng(d.seed+'/secondary-stair/'+level.index)();
      const rugged=['mine','caves','cavern','hideout','cellars'].includes(d.settings.theme);
      if(roll<.55){
        // The first link remains mandatory. The service route is optional.
        d.connections.splice(d.connections.indexOf(other),1);
        other=null;
      }else if(roll<(rugged?.94:.76)){
        other.access='ladder';other.benefit='Service ladder between floors.';
      }
    }
    if(['inn','cellars'].includes(d.settings.theme)){
      // Keep both ends of a building stair in the same bay.
      const base=rooms.find(r=>r.plannedRole===2),above=d.rooms.find(r=>r.level===end.level&&r.plannedRole===2);
      if(base&&above&&base.cx===above.cx&&base.cy===above.cy&&base!==start){
        primary.a=base.id;primary.b=above.id;
        if(d.settings.theme==='inn'&&end!==above)[above.templateIndex,end.templateIndex]=[end.templateIndex,above.templateIndex];
      }
      continue;
    }
    const candidates=rooms.filter(r=>!['court','coachYard'].includes(r.structure)&&r.structure!=='openGallery');
    const solid=candidates.filter(r=>r!==start&&dry(r));
    const best=deeperRoom(d,solid.length?solid:candidates.length?candidates:rooms,start);
    primary.a=best.id;
    if(other){
      const spare=rooms.filter(r=>r!==best&&r!==start);
      const preferred=spare.filter(dry);
      other.a=deeperRoom(d,preferred.length?preferred:spare,best)?.id??start.id;
      const next=d.rooms.filter(r=>r.level===end.level&&r!==end&&dry(r));
      other.b=deeperRoom(d,next,end)?.id??other.b;
    }
  }
}

function choices(d,room,ladder,taken,spiral,length,feature){
  const width=spiral?length:length>2?2:1;
  const floor=new Set(room.cells.map(p=>key(...p))),busy=new Set(taken??[]);
  for(const a of room.assets??[])for(const p of footprint(a))busy.add(key(...p));
  const traffic=new Set(),doors=new Set();
  for(const c of [...d.connections,...(d.entrances??[])]){
    if(![c.a,c.b,c.roomId].includes(room.id))continue;
    const path=c.path??[];
    for(const [i,p] of path.entries()){
      traffic.add(key(...p));
      if([path[i-1],path[i+1]].some(q=>q&&!floor.has(key(...q))))doors.add(key(...p));
    }
  }
  const options=[];
  const landmark=landmarks[room.purpose];
  if(landmark){
    const size=landmark.kind==='stones'?3:5;
    const landing=[];
    for(let i=0;i<size;i++)for(let j=0;j<size;j++){
      const x=room.cx+i-(size-1)/2,y=room.cy+j-(size-1)/2,id=key(x,y);
      if(floor.has(id)&&!busy.has(id))landing.push([x,y]);
    }
    if(landmark.access===feature&&landing.length===size*size)
      return [{x:room.cx+.5,y:room.cy+.5,angle:0,cells:landing,score:500,feature,size,landmark:true}];
    for(const [x,y] of room.cells)if(Math.hypot(x-room.cx,y-room.cy)<3.4)busy.add(key(x,y));
  }
  for(const [x,y] of room.cells){
    const id=key(x,y);
    if(busy.has(id))continue;
    const distance=Math.hypot(x-room.cx,y-room.cy);
    const penalty=k=>doors.has(k)?500:traffic.has(k)?30:0;
    if(feature){
      for(const size of [3,2,1]){
        const cells=[];
        let score=size*40-distance;
        for(let i=0;i<size;i++)for(let j=0;j<size;j++){
          const k=key(x+i,y+j);
          if(!floor.has(k)||busy.has(k)||doors.has(k))continue;
          cells.push([x+i,y+j]);
          if(traffic.has(k))score-=8;
        }
        if(cells.length===size*size)options.push({x:x+size/2,y:y+size/2,angle:0,cells,score,feature,size});
      }
      continue;
    }
    if(ladder&&doors.has(id))continue;
    if(ladder)options.push({x:x+.5,y:y+.5,angle:0,ladder:true,cells:[[x,y]],score:distance-penalty(id)-15});
    for(const [dx,dy] of [[1,0],[0,1]]){
      if(ladder){
        const end=key(x+dx,y+dy);
        if(!floor.has(end)||busy.has(end)||doors.has(end))continue;
        const score=Math.min(distance,3)-penalty(id)-penalty(end)+(dy?1:0);
        options.push({x:x+.5+dx/2,y:y+.5+dy/2,angle:dy?Math.PI/2:0,ladder:true,cells:[[x,y],[x+dx,y+dy]],score});
        continue;
      }
      for(const side of [-1,1]){
        if(floor.has(key(x-dy*side,y+dx*side)))continue;
        const cells=[];
        let score=distance;
        for(let i=0;i<length;i++)for(let j=0;j<width;j++){
          const u=x+dx*i+dy*j*side,v=y+dy*i-dx*j*side,k=key(u,v);
          if(!floor.has(k)||busy.has(k)||doors.has(k))continue;
          if(!j&&floor.has(key(u-dy*side,v+dx*side)))continue;
          cells.push([u,v]);score-=penalty(k);
        }
        if(cells.length!==length*width)continue;
        const approach=[key(x-dx,y-dy),key(x+length*dx,y+length*dy)];
        score+=4*approach.filter(k=>floor.has(k)&&!busy.has(k)).length;
        const [u,v]=cells.at(-1);
        options.push({x:(x+u+1)/2,y:(y+v+1)/2,angle:dy?Math.PI/2:0,side,cells,score,spiral,length,width});
      }
    }
  }
  return options.sort((a,b)=>b.score-a.score);
}

// Compute both ends together so aligned storeys share a footprint. Re-evaluate
// after edits instead of storing absolute coordinates that can become stale.
export function stairPlan(d){
  const rooms=new Map(d.rooms.map(r=>[r.id,r])),plan=new Map(),used=new Map();
  for(const c of d.connections){
    const feature=['shaft','well','rift','portal'].includes(c.access)?c.access:null;
    if(c.kind!=='stairs'||(c.link==='interior'&&!feature))continue;
    const pair=[rooms.get(c.a),rooms.get(c.b)].filter(Boolean);
    const settings=d.settings??{};
    const spiral=settings.stairStyle==='spiral'||(settings.stairStyle!=='straight'&&
      (settings.theme==='tower'||['castle','watch','fortress'].includes(settings.theme)&&rng(d.seed+'/spiral/'+c.id)()<.5));
    const aligned=pair.length===2&&pair[0].cx===pair[1].cx&&pair[0].cy===pair[1].cy;
    const signature=s=>key(s.x,s.y)+'/'+(s.spiral?0:s.angle);
    let length=({compact:1,standard:2,large:3,grand:4})[settings.stairSize]??2;
    let lists;
    for(;length>=0;length--){
      const ladder=c.access==='ladder'||!length;
      lists=pair.map(r=>choices(d,r,ladder,used.get(r.id),spiral,length,feature));
      if(ladder||feature)break;
      if(lists.some(list=>!list.length||length>1&&list[0].score< -20))continue;
      if(aligned&&length>1){
        const keys=new Set(lists[0].filter(s=>s.score>=-20).map(signature));
        if(!lists[1].some(s=>s.score>=-20&&keys.has(signature(s))))continue;
      }
      break;
    }
    // Leave space around a nearby flight, even across a shared wall.
    for(const [i,list] of lists.entries()){
      const neighbours=d.rooms.filter(r=>r.level===pair[i].level).flatMap(r=>plan.get(r.id)??[]);
      if(!neighbours.length)continue;
      for(const s of list)for(const other of neighbours)
        s.score-=Math.max(0,6-Math.hypot(s.x-other.x,s.y-other.y))*3;
      list.sort((a,b)=>b.score-a.score);
    }
    const selected=lists.map(list=>list[0]);
    if(aligned&&!feature){
      const matching=new Map(lists[1].map(s=>[signature(s),s]));
      let best=-Infinity;
      for(const a of lists[0]){
        const b=matching.get(signature(a));
        if(b&&a.score+b.score>best&&Math.min(a.score,b.score)>-100){
          best=a.score+b.score;selected[0]=a;selected[1]=b;
        }
      }
    }
    pair.forEach((r,i)=>{
      const s=selected[i];if(!s)return;
      if(!plan.has(r.id)){plan.set(r.id,[]);used.set(r.id,new Set());}
      plan.get(r.id).push({...s,up:r.id===c.a,connection:c.id});
      for(const p of s.cells)used.get(r.id).add(key(...p));
    });
  }
  return plan;
}
