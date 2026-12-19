import {locationView} from './location-view.js';
import {outdoors} from '../content/settlement.js';
import {collapsedTunnels,placeWindows} from './site-details.js';
import {crossings,openBanks} from './crossings.js';
import {nearRift} from './rift.js';
import {keepPlan,townWard} from './keep.js';
import {ramparts,groundCells} from './ramparts.js';
import {THEMES as SITE_TYPES} from '../content/themes.js';
import {key, unkey, neighbors} from './random.js';

class Heap {
  data = [];
  push(item) {
    const a = this.data; a.push(item); let i = a.length - 1;
    while (i) { const p = (i-1) >> 1; if (a[p].f <= item.f) break; a[i] = a[p]; i = p; }
    a[i] = item;
  }
  pop() {
    const a = this.data, top = a[0], tail = a.pop();
    if (a.length) {
      let i = 0;
      while (2*i+1 < a.length) {
        let child = 2*i+1;
        if (child+1 < a.length && a[child+1].f < a[child].f) child++;
        if (a[child].f >= tail.f) break;
        a[i] = a[child]; i = child;
      }
      a[i] = tail;
    }
    return top;
  }
}

export function route(start, end, width, height, blocked, existing = new Set(), arc = null, streets = null) {
  const vx=end[0]-start[0],vy=end[1]-start[1],length=Math.hypot(vx,vy);
  const target = key(...end), origin = key(...start), scores = new Map([[origin,0]]);
  const open = new Heap(), previous = new Map();
  open.push({p:start, g:0, f:0});
  while (open.data.length) {
    const {p, g} = open.pop(), id = key(...p);
    if (g !== scores.get(id)) continue;
    if (id === target) {
      const result = [end]; let at = id;
      while (previous.has(at)) { at = previous.get(at); result.push(unkey(at)); }
      return result.reverse();
    }
    const before=previous.has(id)?unkey(previous.get(id)):null;
    for (const next of neighbors(...p)) {
      const [x,y] = next, nk = key(x,y);
      if (x<0 || y<0 || x>=width || y>=height || (blocked.has(nk) && nk!==target)) continue;
      const bend=before&&before[0]!==x&&before[1]!==y;
      // Project onto a bent centreline. Search can leave it to skirt other rooms.
      let drift=0;
      if(arc){
        const u=x-start[0],v=y-start[1];
        const t=Math.max(0,Math.min(1,(u*vx+v*vy)/(length*length)));
        const offset=arc.amplitude*Math.sin(Math.PI*t*arc.waves);
        drift=Math.min(4,Math.abs((vx*v-vy*u)/length-offset))*.92;
      }
      const cost = g + drift + (bend?(streets?.bend??(arc?.13:2)):0) + (streets?(existing.has(nk)?1:streets.get(nk)??9):(existing.has(nk)?2.8:1));
      if (cost >= (scores.get(nk) ?? Infinity)) continue;
      scores.set(nk,cost); previous.set(nk,id);
      open.push({p:next,g:cost,f:cost+Math.abs(x-end[0])+Math.abs(y-end[1])});
    }
  }
  throw new Error(`No corridor route between ${origin} and ${target}`);
}

export function edgeKey(a,b) {
  return [key(...a),key(...b)].sort().join('|');
}

// A widened passage can wrap around a single rock tile or meet another
// tunnel at one point. Resolve those contacts before tracing wall rings.
// Only add floor. Never remove path cells or change authored room outlines.
function smoothCaveFloor(cells,{width,height}){
  const pending=new Set();
  function visit(x,y){
    if(x>0&&y>0&&x<width-1&&y<height-1&&!cells.has(key(x,y)))pending.add(key(x,y));
  }
  for(const id of cells)for(const q of neighbors(...unkey(id)))visit(...q);
  // Set iteration includes additions. Revisit neighbours of each changed
  // tile until the remaining rock has support on at least two sides.
  for(const id of pending){
    pending.delete(id);
    const [x,y]=unkey(id);
    const sides=neighbors(x,y).filter(p=>cells.has(key(...p)));
    if(sides.length<2)continue;
    if(sides.length===2){
      const [[a,b],[u,v]]=sides;
      if(a===u||b===v||cells.has(key(a+u-x,b+v-y)))continue;
    }
    cells.add(id);
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)visit(i,j);
  }
}

export function floorSet(dungeon, level, openings=doorways(dungeon,level),falls=null) {
  const cells = new Set();
  const site=dungeon.levels[level];
  if(site.origin&&site.origin<=level)return floorSet(locationView(dungeon,level),level-site.origin,openings,falls);
  if(site.storey)for(const p of keepPlan(dungeon,level).gallery??[])cells.add(key(...p));
  if(site.enclosure)return groundCells(ramparts(dungeon,level).ring,site);
  for (const room of dungeon.rooms.filter(r=>r.level===level)) for (const p of room.cells) cells.add(key(...p));
  for (const c of dungeon.connections.filter(c=>c.level===level && c.path)) for (const p of [...c.path,...(c.shoulders??[])]) cells.add(key(...p));
  for (const entrance of dungeon.entrances.filter(e=>e.level===level)) for (const p of [...entrance.path,...(entrance.shoulders??[])]) cells.add(key(...p));
  for(const {lo,hi} of crossings(dungeon,site)){
    const {at,axis}=site.rift;
    for(let t=lo;t<hi;t++)for(let u=at-8;u<=at+8;u++)cells.add(axis?key(t,u):key(u,t));
  }
  for(const group of openings.values())if(group.covered)
    for(const slot of group.slots.slice(1))cells.add(key(...slot.outside));
  if(SITE_TYPES[dungeon.settings.theme].natural)smoothCaveFloor(cells,site);
  const debris=collapsedTunnels(dungeon,level,cells);
  if(debris.length&&SITE_TYPES[dungeon.settings.theme].natural)smoothCaveFloor(cells,site);
  if(falls)falls.push(...debris);
  return cells;
}

// Persist overrides by end so the choice follows a moved room. Resolve
// them by physical edge at render time, including a shared threshold.
export function mouthsOf(c,owners){
  const ends=[];
  for(const side of c.roomId?['a']:['a','b']){
    const path=side==='a'?c.path:c.path.slice().reverse(),id=c.roomId??c[side];
    const i=path.findIndex((p,j)=>j>0&&owners.get(key(...path[j-1]))===id&&owners.get(key(...p))!==id);
    if(i<1)continue;
    const inside=path[i-1],outside=path[i],door=doorAt(inside,outside);
    ends.push({side,id,inside,outside,door,edge:edgeKey(door.a,door.b),
      x:(door.a[0]+door.b[0])/2,y:(door.a[1]+door.b[1])/2,index:side==='a'?i:c.path.length-i});
  }
  return ends;
}

// Resolve the available straight wall at each mouth once per contour pass.
// Shared cuts get one physical opening. Do not consume a neighbouring doorway.
export function doorways(d,level){
  const site=d.levels[level],owners=new Map(),groups=new Map(),claimed=new Set();
  for(const r of d.rooms)if(r.level===level&&!(site.enclosure&&openYard(r)))
    for(const p of r.cells)owners.set(key(...p),r.id);
  for(const c of [...d.connections,...d.entrances]){
    if(c.level!==level||!c.path)continue;
    for(const door of c.doors??[])claimed.add(edgeKey(door.a,door.b));
    for(const m of mouthsOf(c,owners)){
      claimed.add(m.edge);
      const group=groups.get(m.edge)??{mouth:m,width:1,slots:[m],covered:false};
      group.width=Math.max(group.width,c.width??1);
      if(c.roomId)group.entrance=true;
      if(c.doorCounts?.[m.side])group.count=c.doorCounts[m.side];
      group.covered||=c.outdoor!==true&&(!site.enclosure||c.outdoor===false);
      groups.set(m.edge,group);
    }
  }
  for(const group of groups.values()){
    const {mouth:m,width,slots}=group;
    const adjacent=owners.get(key(...m.outside));
    if(width===1||adjacent&&!site.partitioned)continue;
    const vertical=m.inside[0]!==m.outside[0];
    const shift=(p,n)=>[p[0]+(vertical?0:n),p[1]+(vertical?n:0)];
    const stopped=new Set();
    for(let step=1;step<width&&slots.length<width;step++)for(const sign of [1,-1]){
      if(stopped.has(sign)||slots.length>=width)continue;
      const inside=shift(m.inside,step*sign),outside=shift(m.outside,step*sign);
      const door=doorAt(inside,outside),edge=edgeKey(door.a,door.b);
      const [x,y]=outside;
      if(owners.get(key(...inside))!==m.id||owners.get(key(x,y))!==adjacent||claimed.has(edge)||
        x<1||y<1||x>=site.width-1||y>=site.height-1||nearRift(site,outside)){
        stopped.add(sign);continue;
      }
      claimed.add(edge);
      slots.push({inside,outside,edge,door});
    }
  }
  for(const group of groups.values()){
    const {slots}=group;
    group.count=Math.min(slots.length,group.count??slots.length);
    group.start=[0,1].map(i=>Math.min(...slots.map(s=>s.door.a[i])));
    group.end=[0,1].map(i=>Math.max(...slots.map(s=>s.door.b[i])));
    group.x=(group.start[0]+group.end[0])/2;
    group.y=(group.start[1]+group.end[1])/2;
  }
  return groups;
}

function overrideDoor(s,choice){
  if(typeof choice!=='string')return s;
  return {...s,door:choice==='secret'?2:1,locked:choice==='locked'};
}

function overrides(d,level,openings){
  const flags=new Map(),extra=[];
  const edited=[...d.connections,...d.entrances].filter(c=>c.level===level&&c.path&&c.doorEnds);
  if(edited.length){
    const owners=new Map(d.rooms.filter(r=>r.level===level).flatMap(r=>r.cells.map(p=>[key(...p),r.id])));
    for(const c of edited)for(const m of mouthsOf(c,owners)){
      const on=c.doorEnds[m.side];
      if(!['normal','secret','locked',true,false].includes(on))continue;
      const group=openings.get(m.edge);
      for(const slot of group?.slots??[m]){
        flags.set(slot.edge,on);
        if(on&&c.roomId)extra.push(overrideDoor({...slot.door,door:1,connectionId:c.id},on));
      }
    }
  }
  return {flags,extra};
}

// This boundary is the single source for both illustration and Foundry collisions.
export function gridSegments(dungeon, level, floor, spans=doorways(dungeon,level)) {
  floor??=floorSet(dungeon,level,spans);
  const segments = [];
  const openings=new Set();
  for(const e of dungeon.entrances)if(e.level===level){
    const [a,b]=e.opening,axis=a[0]===b[0]?1:0;
    for(let i=a[axis];i<b[axis];i++){
      const u=a.slice(),v=a.slice();u[axis]=i;v[axis]=i+1;openings.add(edgeKey(u,v));
    }
  }
  for (const id of floor) {
    const [x,y] = unkey(id);
    const sides = [ [[x,y],[x+1,y],x,y-1], [[x+1,y],[x+1,y+1],x+1,y],
      [[x,y+1],[x+1,y+1],x,y+1], [[x,y],[x,y+1],x-1,y] ];
    for (const [a,b,nx,ny] of sides) if (!floor.has(key(nx,ny)) && !openings.has(edgeKey(a,b))) segments.push({a,b,door:0});
  }
  // Merge adjacent collinear boundaries, retaining individual door segments.
  const groups = new Map();
  for (const s of segments) {
    const vertical = s.a[0]===s.b[0], fixed = s.a[vertical?0:1];
    const k = `${vertical?'v':'h'}:${fixed}`;
    if (!groups.has(k)) groups.set(k,[]);
    groups.get(k).push([s.a[vertical?1:0],s.b[vertical?1:0]]);
  }
  // A door opening onto a yard lies along a continuous facade. Split at
  // both jambs before merging spans so no solid wall survives behind it.
  const pins=new Set();
  for(const c of dungeon.connections)if(c.level===level)for(const door of c.doors??[]){
    pins.add(key(...door.a));pins.add(key(...door.b));
  }
  for(const group of spans.values())for(const slot of group.slots.slice(1)){
    pins.add(key(...slot.door.a));pins.add(key(...slot.door.b));
  }
  const merged = [];
  for (const [id, spans] of groups) {
    spans.sort((a,b)=>a[0]-b[0]);
    const [orientation,fixedString] = id.split(':'), fixed = Number(fixedString);
    let [start,end] = spans[0];
    const emit = () => merged.push({a:orientation==='v'?[fixed,start]:[start,fixed], b:orientation==='v'?[fixed,end]:[end,fixed],door:0});
    for (const [a,b] of spans.slice(1)) { if (a===end&&!pins.has(orientation==='v'?key(fixed,a):key(a,fixed))) end=b; else {emit(); start=a; end=b;} }
    emit();
  }
  const doors = new Map();
  for (const c of dungeon.connections.filter(c=>c.level===level && c.doors)) for (const door of c.doors) {
    const id = edgeKey(door.a,door.b);
    const old = doors.get(id);
    // A shared doorway must remain public if any public route uses it.
    const kind = c.kind==='secret'?2:1;
    if (!old || kind<old.door || (old.locked&&c.kind!=='locked'&&kind===1)) doors.set(id,{...door,door:kind,locked:c.kind==='locked',connectionId:c.id});
  }
  for(const [edge,group] of spans){
    const source=doors.get(edge);
    if(source)for(const slot of group.slots.slice(1))
      doors.set(slot.edge,{...source,...slot.door});
  }
  return [...merged,...doors.values()];
}

export function doorAt(p,q) {
  const dx=q[0]-p[0], dy=q[1]-p[1];
  if (dx) { const x=Math.max(p[0],q[0]); return {a:[x,p[1]],b:[x,p[1]+1]}; }
  const y=Math.max(p[1],q[1]); return {a:[p[0],y],b:[p[0]+1,y]};
}

// In a compound the space between buildings is one continuous outdoor floor.
// Trace each building envelope on its own layer, keeping threshold endpoints
// pinned. The resulting cuts are shared by the illustration and Foundry.
export function openYard(room){
  return outdoors.has(room.purpose)||['Inner Bailey','Training Yard'].includes(room.purpose)||room.purpose==='Muster Yard';
}
function compound(dungeon,level,spans){
  const {width,height}=dungeon.levels[level];
  const buildings=dungeon.rooms.filter(r=>r.level===level&&!openYard(r));
  const inside=new Set(buildings.flatMap(r=>r.cells.map(p=>key(...p))));
  const plan=keepPlan(dungeon,level);
  const {gallery=[]}=plan;
  const shellFloor=new Set([...inside,...gallery.map(p=>key(...p))]);
  const passages=[];
  for(const c of [...dungeon.connections,...dungeon.entrances]){
    if(c.level!==level||!c.path)continue;
    const doors=[];
    for(let i=1;i<c.path.length;i++){
      const p=c.path[i-1],q=c.path[i];
      if(inside.has(key(...p))!==inside.has(key(...q))||shellFloor.has(key(...p))!==shellFloor.has(key(...q)))doors.push(doorAt(p,q));
    }
    const covered=c.outdoor===false&&[c.a,c.b].every(id=>buildings.some(r=>r.id===id));
    passages.push({id:c.id,level,kind:c.kind,doors:covered&&(c.siteTheme||buildings.some(r=>r.homeId&&r.id===c.b))?c.doors:doors,shoulders:c.shoulders,path:covered?c.path:undefined});
  }
  if(gallery.length)passages.push({level,path:gallery,doors:[]});
  const shell=traceContours({...dungeon,rooms:buildings,entrances:[],connections:passages,
    levels:dungeon.levels.map(l=>({...l,enclosure:null}))},level,spans);
  const cuts=new Set(shell.walls.filter(s=>s.door).map(s=>edgeKey(s.a,s.b)));
  const {flags}=overrides(dungeon,level,spans);
  const facades=shell.walls.filter(s=>s.door?flags.get(edgeKey(s.a,s.b))!==false:!cuts.has(edgeKey(s.a,s.b)))
    .map(s=>s.door?overrideDoor(s,flags.get(edgeKey(s.a,s.b))):s);
  const {ring,walls,towers}=ramparts(dungeon,level,plan);
  const ward=townWard(dungeon,level,plan,walls);
  return {rings:[ring],buildings:shell.rings,towers,gallery,walls:[...walls,...facades,...ward]};
}

// Trace closed rings including holes. Preserve the jambs and open entrances
// while cutting back corners along both incident edges in world coordinates.
// Carve the whole span first. Only divide the threshold after courtyard
// walls and shared door overrides have been resolved on the square grid.
export function contours(dungeon,level){
  const origin=dungeon.levels[level].origin;
  if(origin&&origin<=level)return contours(locationView(dungeon,level),level-origin);
  const spans=doorways(dungeon,level);
  const result=traceContours(dungeon,level,spans);
  result.walls=openBanks(dungeon,dungeon.levels[level],result.walls);
  placeWindows(dungeon,level,result);
  const groups=[...spans.values()].filter(g=>g.count<g.slots.length);
  if(!groups.length)return result;
  const doors=new Map(result.walls.filter(w=>w.door&&!w.perimeter).map(w=>[edgeKey(w.a,w.b),w]));
  const remove=new Set(),panels=[];
  for(const {slots,count,mouth,start,end} of groups){
    const leaves=slots.map(s=>doors.get(s.edge));
    if(!leaves.every(Boolean))continue;
    for(const leaf of leaves)remove.add(leaf);
    const point=i=>start.map((v,j)=>v+(end[j]-v)*i/count);
    for(let i=0;i<count;i++)panels.push({...leaves[0],a:point(i),b:point(i+1),thresholdEdge:mouth.edge});
  }
  result.walls=result.walls.filter(w=>!remove.has(w)).concat(panels);
  return result;
}

function traceContours(dungeon,level,spans){
  if(dungeon.levels[level].enclosure)return compound(dungeon,level,spans);
  // Keep outdoor lanes in the walkable floor, outside the building outlines.
  const yard=dungeon.connections.filter(c=>c.level===level&&c.outdoor===true);
  const shell=yard.length?{...dungeon,connections:dungeon.connections.filter(c=>!yard.includes(c))}:dungeon;
  const falls=[],floor=floorSet(shell,level,spans,falls);
  const raw=gridSegments(dungeon,level,floor,spans),doors=raw.filter(s=>s.door);
  const mouths=dungeon.entrances.filter(e=>e.level===level).map(e=>({a:e.opening[0],b:e.opening[1],open:true}));
  // Close incidental contact between a wide corridor and a room. Keep
  // deliberate threshold edges and the approach from outside traversable.
  const occupied=new Set(dungeon.rooms.filter(r=>r.level===level).flatMap(r=>r.cells.map(p=>key(...p))));
  const free=new Set(doors.map(d=>edgeKey(d.a,d.b)));
  for(const e of dungeon.entrances.filter(e=>e.level===level)){
    for(let i=1;i<e.path.length;i++){
      const {a,b}=doorAt(e.path[i-1],e.path[i]);
      free.add(edgeKey(a,b));
    }
  }
  for(const group of spans.values())if(group.entrance)
    for(const slot of group.slots.slice(1))free.add(slot.edge);
  const partitions=new Map();
  for(const room of dungeon.rooms)if(room.level===level&&(room.homeId||dungeon.levels[level].drum||dungeon.levels[level].partitioned))
    for(const p of room.cells)partitions.set(key(...p),room.id);
  let jambs=[];
  for(const id of occupied){
    const p=unkey(id);
    for(const q of neighbors(...p)){
      const other=key(...q);
      if(!floor.has(other))continue;
      if(occupied.has(other)&&(id>=other||partitions.get(id)===partitions.get(other)))continue;
      const {a,b}=doorAt(p,q);
      if(!free.has(edgeKey(a,b)))jambs.push({a,b,door:0});
    }
  }
  const natural=SITE_TYPES[dungeon.settings.theme].natural;
  const {flags,extra}=overrides(dungeon,level,spans);
  const thresholds=doors.filter(s=>flags.get(edgeKey(s.a,s.b))??(!natural||s.locked||s.door===2))
    .map(s=>overrideDoor(s,flags.get(edgeKey(s.a,s.b))));
  for(const s of extra)if(!doors.some(q=>edgeKey(q.a,q.b)===edgeKey(s.a,s.b)))thresholds.push(s);
  if(natural){
    // A cave has no partition at the imaginary room/corridor boundary.
    // Retain only connected flanks of an actual locked or secret threshold.
    const attached=new Set(thresholds.flatMap(s=>[key(...s.a),key(...s.b)]));
    const edgesAt=new Map();
    for(const s of jambs)for(const p of [s.a,s.b]){
      const id=key(...p);
      if(!edgesAt.has(id))edgesAt.set(id,[]);
      edgesAt.get(id).push(s);
    }
    for(const id of attached)for(const s of edgesAt.get(id)??[]){
      attached.add(key(...s.a));attached.add(key(...s.b));
    }
    jambs=jambs.filter(s=>attached.has(key(...s.a)));
  }
  const pins=new Set([...(natural?thresholds:doors),...mouths,...jambs].flatMap(s=>[key(...s.a),key(...s.b)]));
  const outsideDoors=new Set();
  if(yard.length)for(const door of doors)outsideDoors.add(edgeKey(door.a,door.b));
  const edges=raw.filter(s=>!s.door).concat(mouths),links=new Map();
  for(const edge of edges)for(const p of [edge.a,edge.b]){
    const id=key(...p);
    if(!links.has(id))links.set(id,[]);
    links.get(id).push(edge);
  }
  const cornerAt=new Map();
  for(const room of dungeon.rooms.filter(r=>r.level===level)){
    for(const [x,y] of room.cells)for(const q of [[x,y],[x+1,y],[x,y+1],[x+1,y+1]]){
      cornerAt.set(key(...q),room.corner??dungeon.settings.roundness??50);
    }
  }
  const seen=new Set(),rings=[],walls=[];
  const blend=(a,b,t)=>a.map((x,i)=>Math.round((x+(b[i]-x)*t)*50)/50);
  for(const edge of edges){
    if(seen.has(edge))continue;
    let at=edge.a,next=edge;
    const corners=[];
    while(next){
      corners.push(at);
      seen.add(next);
      at=key(...at)===key(...next.a)?next.b:next.a;
      next=links.get(key(...at)).find(e=>!seen.has(e));
    }
    const ring=[];
    for(let i=0;i<corners.length;i++){
      const p=corners[i],prev=corners.at(i-1),after=corners[(i+1)%corners.length];
      const id=key(...p);
      const rounding=cornerAt.get(id)??(dungeon.settings.roundness===0?0:natural?65:20);
      if(!rounding||pins.has(id)||links.get(id).length!==2){ring.push(p);continue;}
      const cut=q=>{
        const len=Math.hypot(p[0]-q[0],p[1]-q[1]);
        // At a long right angle the old 1.75-tile cut put the midpoint
        // at (.525,.525), directly across the occupied corner tile.
        const reach=natural?1.05:SITE_TYPES[dungeon.settings.theme].profile==='keep'?.66:1.26;
        return blend(p,q,Math.min(natural?.34:.46,reach/len)*Math.min(1,rounding/50));
      };
      const a=cut(prev),b=cut(after);
      ring.push(a);
      if(natural||Math.hypot(a[0]-b[0],a[1]-b[1])>1.5)ring.push(blend(blend(a,b,.5),p,natural?.56:.4));
      ring.push(b);
    }
    rings.push(ring);
    for(let i=0;i<ring.length;i++){
      const a=ring.at(i-1),b=ring[i];
      if(!outsideDoors.has(edgeKey(a,b))&&!mouths.some(m=>edgeKey(m.a,m.b)===edgeKey(a,b)))walls.push({a,b,door:0});
    }
  }
  return {rings,falls,walls:walls.concat(jambs,thresholds)};
}

export function wallSegments(dungeon,level){
  return contours(dungeon,level).walls;
}
