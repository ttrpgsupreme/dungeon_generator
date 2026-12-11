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

export function route(start, end, width, height, blocked, existing = new Set()) {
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
    for (const next of neighbors(...p)) {
      const [x,y] = next, nk = key(x,y);
      if (x<0 || y<0 || x>=width || y>=height || (blocked.has(nk) && nk!==target)) continue;
      const cost = g + (existing.has(nk) ? 2.8 : 1);
      if (cost >= (scores.get(nk) ?? Infinity)) continue;
      scores.set(nk,cost); previous.set(nk,id);
      open.push({p:next,g:cost,f:cost+Math.abs(x-end[0])+Math.abs(y-end[1])});
    }
  }
  throw new Error(`No corridor route between ${origin} and ${target}`);
}

export function roomCells(room) {
  const result = [];
  for (let y=room.y; y<room.y+room.h; y++) for (let x=room.x; x<room.x+room.w; x++) {
    const dx = (x+.5-room.cx)/(room.w/2), dy = (y+.5-room.cy)/(room.h/2);
    if (room.shape === 'round' && dx*dx+dy*dy > 1) continue;
    if (room.shape === 'octagon' && Math.abs(dx)+Math.abs(dy)>1.48) continue;
    // An asymmetric cavern contour, rather than a rectangle with a noisy stroke.
    if (room.shape === 'cave') {
      const angle = Math.atan2(dy,dx);
      const radius = .89 + .1*Math.sin(3*angle+room.contour) + .06*Math.cos(5*angle-room.contour);
      if (dx*dx+dy*dy > radius*radius) continue;
    }
    result.push([x,y]);
  }
  return result;
}

export function edgeKey(a,b) {
  return [key(...a),key(...b)].sort().join('|');
}

export function floorSet(dungeon, level) {
  const cells = new Set();
  for (const room of dungeon.rooms.filter(r=>r.level===level)) for (const p of room.cells) cells.add(key(...p));
  for (const c of dungeon.connections.filter(c=>c.level===level && c.path)) for (const p of c.path) cells.add(key(...p));
  for (const entrance of dungeon.entrances.filter(e=>e.level===level)) for (const p of entrance.path) cells.add(key(...p));
  return cells;
}

// This boundary is the single source for both illustration and Foundry collisions.
export function wallSegments(dungeon, level) {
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
