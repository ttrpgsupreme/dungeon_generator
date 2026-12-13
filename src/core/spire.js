import {rng,key,neighbors} from './random.js';
import {formFor} from '../content/forms.js';
import {THEMES} from '../content/themes.js';

// Cut the storey out of one masonry shell. Each square belongs to exactly
// one room. Keep the stair and exterior fixed across all three floors.
export function spirePlan(s,level,count){
  const rand=rng(s.seed+'/spire/'+level),base=rng(s.seed+'/shell');
  const style=formFor(s,0).style,capacity=Math.ceil(s.rooms/3);
  const wings=style==='drum'?0:Math.min(style==='twin'?2:1,Math.max(0,capacity-5));
  const core=count-wings;
  const scale=s.space==='tight'?55:s.space==='open'?99:79;
  const radius=Math.round(Math.sqrt((capacity-wings)*scale/Math.PI));
  const half=Math.min(6,Math.floor(radius*.42));
  const rooms=[],edges=[],owner=new Map();
  const bounds=(cells,i)=>{
    const v=cells.map(p=>p[i]);
    return [Math.min(...v),Math.max(...v)];
  };
  function place(cells,structure='chamber',anchor){
    const [l,r]=bounds(cells,0),[t,b]=bounds(cells,1);
    const score=([x,y])=>(2*x-l-r)**2+(2*y-t-b)**2;
    const [cx,cy]=anchor??cells.reduce((a,b)=>score(a)<=score(b)?a:b);
    const w=2*Math.max(r-cx,cx-l)+1,h=2*Math.max(b-cy,cy-t)+1;
    const room={cx,cy,w,h,level,structure,locked:false,tiles:cells.map(([x,y])=>[x-cx,y-cy])};
    for(const p of cells)owner.set(String(p),room);
    rooms.push(room);
    return room;
  }
  // Leave straight bearing walls through the middle. The outer rooms
  // inherit the curved facade and may be subdivided into adjoining suites.
  const hall=[],west=[],east=[],north=[],south=[];
  const vertical=Math.floor(s.rooms/3)-wings>=5&&base()<.5;
  for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
    const bay=wings&&(style==='bridge'?x>0&&Math.abs(y)<=6:Math.abs(x)<=6&&(wings===2||y>0));
    if(!bay&&s.roundness&&x*x+y*y>(radius+.42)**2)continue;
    const side=x<0?west:east,cap=y<0?north:south;
    const part=Math.abs(x)>half&&(vertical||Math.abs(y)<=half)?side:Math.abs(y)>half?cap:hall;
    part.push([x,y]);
  }
  if(core===4)hall.push(...east.splice(0));
  const hub=place(hall,'rotunda',[0,0]);
  hub.drumRadius=radius;
  const pieces=[west,east,north,south].filter(p=>p.length);
  while(pieces.length<core-1){
    const scores=pieces.map(p=>p.length*(.9+rand()*.2));
    const i=scores.indexOf(Math.max(...scores)),cells=pieces.splice(i,1)[0];
    const length=i=>{const [a,b]=bounds(cells,i);return b-a+1;};
    const axis=length(0)>length(1)?0:1;
    const [lo,hi]=bounds(cells,axis);
    const cut=Math.floor((lo+hi)/2)+(hi-lo>12?rand.int(-1,1):0);
    pieces.push(cells.filter(p=>p[axis]<=cut),cells.filter(p=>p[axis]>cut));
  }
  for(const p of pieces)place(p);
  const gate=owner.get([-radius,0].toString());
  gate.plannedRole=0;
  // Project occupied bays directly from the facade. A river can separate
  // one bay, in which case the same threshold becomes a covered bridge.
  for(let i=0;i<wings;i++){
    const side=style==='bridge',sign=i?-1:1;
    const cells=[];
    for(let j=1;j<=11;j++)for(let k=-6;k<=6;k++){
      if(s.roundness&&j+Math.abs(k)>14)continue;
      cells.push(side?[radius+j,k]:[k,sign*(radius+j)]);
    }
    place(cells,'spire');
  }
  const touches=new Map();
  for(const [id,a] of owner){
    const [x,y]=id.split(',').map(Number);
    for(const p of [[x+1,y],[x,y+1]]){
      const b=owner.get(String(p));
      if(!b||a===b)continue;
      const k=[rooms.indexOf(a),rooms.indexOf(b)].sort().join('/');
      if(!touches.has(k))touches.set(k,{a,b,length:0});
      touches.get(k).length++;
    }
  }
  const choices=[...touches.values()].filter(e=>e.length>=2);
  // Prefer broad shared walls and direct access to the stair hall.
  const seen=new Set([hub]);
  while(seen.size<count){
    const candidates=choices.filter(e=>seen.has(e.a)!==seen.has(e.b));
    const edge=rand.shuffle(candidates).sort((a,b)=>priority(b)-priority(a))[0];
    function priority(e){return e.length+([e.a,e.b].includes(hub)?20:0);}
    if(!edge)throw Error('Missing tower partition');
    const {a,b}=edge;
    edges.push({a,b,required:true});seen.add(a);seen.add(b);
  }
  const extra=rand.shuffle(choices.filter(e=>!edges.some(c=>c.a===e.a&&c.b===e.b)&&![e.a,e.b].some(r=>r.structure==='spire')));
  const target=Math.round(count*({simple:.1,branching:.22,labyrinth:.4}[s.complexity]));
  for(const {a,b} of extra.slice(0,target))edges.push({a,b,required:false});
  return {rooms,edges,dense:true};
}

// Route both halves through the middle of their common partition.
export function sharedPath(a,b,owners){
  const cuts=[];
  for(const p of a.cells)for(const q of neighbors(...p))
    if(owners.get(key(...q))===b.id)cuts.push([p,q]);
  if(!cuts.length)return null;
  const [p,q]=cuts[Math.floor(cuts.length/2)];
  function approach(r,target){
    const queue=[[r.cx,r.cy]],prev=new Map([[String(queue[0]),null]]);
    for(const v of queue){
      if(String(v)===String(target))break;
      for(const u of neighbors(...v))if(owners.get(String(u))===r.id&&!prev.has(String(u))){
        prev.set(String(u),v);queue.push(u);
      }
    }
    const path=[];
    for(let v=target;v;v=prev.get(String(v)))path.push(v);
    return path;
  }
  return approach(a,p).reverse().concat(approach(b,q));
}

// Set a common origin after sizing each floor, including any river offset.
export function alignSpire(d){
  const hubs=d.rooms.filter(r=>r.structure==='rotunda');
  const x=Math.max(...hubs.map(r=>r.cx)),y=Math.max(...hubs.map(r=>r.cy));
  const width=x+Math.max(...hubs.map(r=>d.levels[r.level].width-r.cx));
  const height=y+Math.max(...hubs.map(r=>d.levels[r.level].height-r.cy));
  for(const l of d.levels){
    const hub=hubs[l.index],dx=x-hub.cx,dy=y-hub.cy;
    for(const r of d.rooms.filter(r=>r.level===l.index)){
      r.x+=dx;r.cx+=dx;r.y+=dy;r.cy+=dy;
    }
    if(l.index&&d.levels[0].rift){
      const wings=d.rooms.filter(r=>r.structure==='spire');
      for(const r of wings.filter(r=>r.level===l.index)){
        const ground=wings.find(g=>!g.level&&Math.sign(g.cy-y)===Math.sign(r.cy-y));
        r.x+=ground.cx-r.cx;r.y+=ground.cy-r.cy;r.cx=ground.cx;r.cy=ground.cy;
      }
    }
    if(l.rift)l.rift.at+=l.rift.axis?dy:dx;
    l.drum={x,y,radius:hub.drumRadius};
    delete hub.drumRadius;
    Object.assign(l,{width,height,name:['Threshold halls','Arcane workshops','Celestial crown'][l.index]});
  }
}

export function assignSpire(d){
  const templates=THEMES.tower.rooms,rand=rng(d.seed+'/curiosities');
  const index=name=>templates.findIndex(t=>t[0]===name);
  const reserved=new Set();
  function give(r,name){r.templateIndex=index(name);reserved.add(name);}
  for(const l of d.levels){
    const rooms=d.rooms.filter(r=>r.level===l.index);
    const hub=rooms.find(r=>r.structure==='rotunda');
    give(hub,['Hall of Borrowed Faces','Summoning Circle','Observatory'][l.index]);
    const free=rand.shuffle(rooms.filter(r=>r!==hub));
    if(!l.index){
      const gate=free.find(r=>r.plannedRole===0);
      give(gate,'Ward Chamber');free.splice(free.indexOf(gate),1);
    }
    const themes=[['Kitchen','Apprentice Quarters'],['Laboratory','Spell Library',rand.pick(['Hourglass Nursery','Gravity Loom','Clockwork Aviary']),'Study'],rand.shuffle(['Moon Orchard','Gallery of Lost Doors','Storm Bottlery','Whale Choir','Shadow Theatre','Map of Unmade Roads']).slice(0,3)];
    for(const name of themes[l.index])if(free.length)give(free.pop(),name);
  }
  const pool=rand.shuffle(templates.map(t=>t[0]).filter(n=>!reserved.has(n)));
  const more=templates.slice(2).map(t=>t[0]).filter(n=>n!=='Summoning Circle');
  for(const r of d.rooms)if(r.templateIndex===undefined){
    if(!pool.length)pool.push(...rand.shuffle(more));
    give(r,pool.pop());
  }
}
