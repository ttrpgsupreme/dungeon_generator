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

export function route(start, end, width, height, blocked, existing = new Set(), arc = null) {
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
      const cost = g + drift + (bend?(arc?.13:2):0) + (existing.has(nk) ? 2.8 : 1);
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

export function floorSet(dungeon, level) {
  const cells = new Set();
  for (const room of dungeon.rooms.filter(r=>r.level===level)) for (const p of room.cells) cells.add(key(...p));
  for (const c of dungeon.connections.filter(c=>c.level===level && c.path)) for (const p of [...c.path,...(c.shoulders??[])]) cells.add(key(...p));
  for (const entrance of dungeon.entrances.filter(e=>e.level===level)) for (const p of entrance.path) cells.add(key(...p));
  return cells;
}

// This boundary is the single source for both illustration and Foundry collisions.
export function gridSegments(dungeon, level) {
  const floor = floorSet(dungeon,level), segments = [];
  const openings = new Set(dungeon.entrances.filter(e=>e.level===level).map(e=>edgeKey(...e.opening)));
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
  const merged = [];
  for (const [id, spans] of groups) {
    spans.sort((a,b)=>a[0]-b[0]);
    const [orientation,fixedString] = id.split(':'), fixed = Number(fixedString);
    let [start,end] = spans[0];
    const emit = () => merged.push({a:orientation==='v'?[fixed,start]:[start,fixed], b:orientation==='v'?[fixed,end]:[end,fixed],door:0});
    for (const [a,b] of spans.slice(1)) { if (a===end) end=b; else {emit(); start=a; end=b;} }
    emit();
  }
  const doors = new Map();
  for (const c of dungeon.connections.filter(c=>c.level===level && c.doors)) for (const door of c.doors) {
    const id = edgeKey(door.a,door.b);
    const old = doors.get(id);
    // A shared doorway must remain public if any public route uses it.
    const kind = c.kind==='secret'?2:1;
    if (!old || kind<old.door) doors.set(id,{...door,door:kind,locked:c.kind==='locked',connectionId:c.id});
  }
  return [...merged,...doors.values()];
}

export function doorAt(p,q) {
  const dx=q[0]-p[0], dy=q[1]-p[1];
  if (dx) { const x=Math.max(p[0],q[0]); return {a:[x,p[1]],b:[x,p[1]+1]}; }
  const y=Math.max(p[1],q[1]); return {a:[p[0],y],b:[p[0]+1,y]};
}

// Trace closed rings including holes. Preserve the jambs and open entrances
// while cutting back corners along both incident edges in world coordinates.
export function contours(dungeon,level){
  const raw=gridSegments(dungeon,level),doors=raw.filter(s=>s.door);
  const mouths=dungeon.entrances.filter(e=>e.level===level).map(e=>({a:e.opening[0],b:e.opening[1],open:true}));
  // Close incidental contact between a wide corridor and a room. Keep
  // deliberate threshold edges and the approach from outside traversable.
  const floor=floorSet(dungeon,level);
  const occupied=new Set(dungeon.rooms.filter(r=>r.level===level).flatMap(r=>r.cells.map(p=>key(...p))));
  const free=new Set(doors.map(d=>edgeKey(d.a,d.b)));
  for(const e of dungeon.entrances.filter(e=>e.level===level)){
    for(let i=1;i<e.path.length;i++){
      const {a,b}=doorAt(e.path[i-1],e.path[i]);
      free.add(edgeKey(a,b));
    }
  }
  const jambs=[];
  for(const id of occupied){
    const p=unkey(id);
    for(const q of neighbors(...p)){
      if(occupied.has(key(...q))||!floor.has(key(...q)))continue;
      const {a,b}=doorAt(p,q);
      if(!free.has(edgeKey(a,b)))jambs.push({a,b,door:0});
    }
  }
  const pins=new Set([...doors,...mouths,...jambs].flatMap(s=>[key(...s.a),key(...s.b)]));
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
  const natural=SITE_TYPES[dungeon.settings.theme].natural;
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
      const rounding=cornerAt.get(id)??50;
      if(!rounding||pins.has(id)||links.get(id).length!==2){ring.push(p);continue;}
      const cut=q=>{
        const len=Math.hypot(p[0]-q[0],p[1]-q[1]);
        const reach=natural?1.75:SITE_TYPES[dungeon.settings.theme].profile==='keep'?.66:1.26;
        return blend(p,q,Math.min(.46,reach/len)*Math.min(1,rounding/50));
      };
      const a=cut(prev),b=cut(after);
      ring.push(a);
      if(natural||Math.hypot(a[0]-b[0],a[1]-b[1])>1.5)ring.push(blend(blend(a,b,.5),p,.4));
      ring.push(b);
    }
    rings.push(ring);
    for(let i=0;i<ring.length;i++){
      const a=ring.at(i-1),b=ring[i];
      if(!mouths.some(m=>edgeKey(m.a,m.b)===edgeKey(a,b)))walls.push({a,b,door:0});
    }
  }
  return {rings,walls:walls.concat(jambs,doors)};
}

export function wallSegments(dungeon,level){
  return contours(dungeon,level).walls;
}
