import {landmarkArea} from '../content/landmarks.js';
import {widen} from './passage-width.js';
import {nearRift,spanRoute} from './rift.js';
import {clone,key,neighbors,unkey} from './random.js';
import {through} from './waypoints.js';
import {doorAt,openYard} from './geometry.js';
import {validateDungeon} from './validation.js';

const at=p=>key(...p);
const shift=([x,y],dx,dy)=>[x+dx,y+dy];
const center=r=>[r.cx,r.cy];
const distance=(p,q)=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]);

// Cheap enough to run at every snapped position. Touching a full tile edge
// fuses the rooms, while diagonal contact leaves their walls independent.
import {footprint,overlaps} from './footprint.js';
export function previewDrop(d,id,dx,dy){
  const source=d.rooms.find(r=>r.id===id);
  if(!source||![dx,dy].every(Number.isInteger))throw new Error('Choose a room and a whole-tile offset.');
  const floor=d.levels[source.level],pad=floor.enclosure?5:1;
  const moved=source.cells.map(p=>shift(p,dx,dy));
  const cells=new Set(moved.map(at)),near=new Set(cells);
  for(const p of moved)for(const n of neighbors(...p))near.add(at(n));
  const hits=d.rooms.filter(r=>r!==source&&r.level===source.level&&r.cells.some(p=>near.has(at(p))));
  const target=hits[0];
  let error;
  if(moved.some(([x,y])=>x<pad||y<pad||x>=floor.width-pad||y>=floor.height-pad))
    error=floor.enclosure?'Leave room for the outer wall.':'Keep the room inside the map.';
  else if(moved.some(p=>nearRift(floor,p)))error='Keep rooms on the banks of the channel.';
  else if(hits.length>1)error='Join one neighbour at a time.';
  else if(target&&floor.enclosure&&openYard(source)!==openYard(target))error='Keep the open yard separate from buildings.';
  else if(target&&d.rooms.length<=3&&d.revelations.some(r=>r.essential))error='The mystery needs three distinct clue rooms.';
  if(target&&!error){
    for(const p of target.cells)cells.add(at(p));
    if(cells.size>600)error='A joined room can cover up to 600 squares.';
  }
  return {dx,dy,target:target?.id,cells:[...cells].map(unkey),error};
}

// Choose a walkable label and routing anchor near the centre of mass.
// Prefer interior tiles even in an elbow or a narrow, offset wing.
function reshape(r,cells){
  const xs=cells.map(p=>p[0]),ys=cells.map(p=>p[1]);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x+1,h=Math.max(...ys)-y+1;
  const set=new Set(cells.map(at)),outside=new Set(),queue=[[x-1,y-1]];
  for(const p of queue){
    for(const n of neighbors(...p)){
      const k=at(n);
      if(n[0]<x-1||n[0]>x+w||n[1]<y-1||n[1]>y+h||outside.has(k)||set.has(k))continue;
      outside.add(k);queue.push(n);
    }
  }
  if(outside.size+set.size!==(w+2)*(h+2))throw new Error('This join encloses a hole. Shift the room a tile.');
  const mean=values=>values.reduce((a,b)=>a+b,0)/cells.length;
  const mx=mean(xs),my=mean(ys);
  let best=Infinity,cx,cy;
  for(const [u,v] of cells){
    const score=Math.hypot(u-mx,v-my)+neighbors(u,v).filter(p=>!set.has(at(p))).length*4;
    if(score<best){best=score;cx=u;cy=v;}
  }
  Object.assign(r,{x,y,w,h,cx,cy,cells,shape:'joined'});
}

function fuse(d,source,target,cells,dx,dy){
  const anchors=[...(target.anchors??[center(target)]),
    ...(source.anchors??[center(source)]).map(p=>shift(p,dx,dy))];
  reshape(target,cells);
  target.anchors=[...new Set(anchors.map(at))].map(unkey);
  const replace=id=>id===source.id?target.id:id;
  const remap=ids=>[...new Set(ids.map(replace))];
  d.rooms=d.rooms.filter(r=>r!==source);
  d.settings.rooms=d.rooms.filter(r=>!d.levels[r.level].storey).length;
  for(const r of d.rooms)if(r.above===source.id)r.above=target.id;
  for(const e of d.entrances)e.roomId=replace(e.roomId);
  for(const f of d.factions)f.territory=remap(f.territory);
  d.environment.controlRoomId=replace(d.environment.controlRoomId);
  d.environment.affectedRoomIds=remap(d.environment.affectedRoomIds);
  for(const clue of d.clues){
    if(clue.roomId!==source.id)continue;
    const used=new Set(d.clues.filter(c=>c.revelationId===clue.revelationId&&c!==clue).map(c=>c.roomId));
    const spare=d.rooms.filter(r=>!used.has(r.id)).sort((a,b)=>
      (a.level!==target.level)-(b.level!==target.level)||distance(center(a),center(target))-distance(center(b),center(target)));
    clue.roomId=used.has(target.id)?spare[0]?.id??target.id:target.id;
  }
  // Collapse parallel links created by the join, favouring public routes.
  const links=new Map();
  const priority=c=>c.required?3:['secret','locked'].includes(c.kind)?1:2;
  for(const c of d.connections){
    c.a=replace(c.a);c.b=replace(c.b);
    if(c.a===c.b)continue;
    const pair=JSON.stringify([c.a,c.b].sort());
    if(!links.has(pair)||priority(c)>priority(links.get(pair)))links.set(pair,c);
  }
  d.connections=[...links.values()];
  const join=(a,b,sep=' ')=>a===b?a:[a,b].filter(Boolean).join(sep);
  target.name=join(target.name,source.name,' & ');
  target.description=join(target.description,source.description,'\n\n');
  target.discovery=join(target.discovery,source.discovery,'\n\n');
  const features=[target.feature,...(target.extraFeatures??[]),source.feature,...(source.extraFeatures??[])];
  target.extraFeatures=features.filter((f,i)=>i&&features.findIndex(v=>v.action===f.action&&v.effect===f.effect)===i);
  target.purpose=join(target.purpose,source.purpose,' & ');
  if(target.name.length>20000||target.description.length>20000||target.discovery.length>20000||target.purpose.length>20000)
    throw new Error('These room notes are too long to combine. Shorten them first.');
  target.factionId??=source.factionId;
  target.assets.push(...source.assets);
  // Stable numbers preserve handwritten notes elsewhere in the dungeon.
  for(const r of d.rooms){
    const update=text=>text.replace(/(room )([0-9]+)\b/gi,(all,prefix,n)=>+n===source.number?prefix+target.number:all);
    if(!r.locked)r.discovery=update(r.discovery);
    for(const feature of [r.feature,...(r.extraFeatures??[])]){
      feature.effect=feature.name==='Sluice wheel'
        ?'Reverse the water level in rooms '+d.environment.affectedRoomIds.map(id=>d.rooms.find(r=>r.id===id)?.number).join(', ')+'.'
        :update(feature.effect);
    }
  }
  target.locked=true;
}

// Keep unaffected paths exactly as drawn. Rebuild incident connections and
// passages swallowed by the move, with the original entrance mouths pinned.
export function reconnect(d,room,only=null){
  const {width,height,enclosure}=d.levels[room.level];
  const rooms=d.rooms.filter(r=>r.level===room.level),byId=new Map(rooms.map(r=>[r.id,r]));
  const owners=new Map(),near=new Set(),existing=new Set(),pending=[];
  for(const r of rooms)for(const p of r.cells){
    owners.set(at(p),r.id);
    if(r===room)for(const q of [p,...neighbors(...p)])near.add(at(q));
  }
  for(const c of [...d.connections,...d.entrances]){
    if(!c.path||c.level!==room.level)continue;
    if(only?only.has(c):[c.a,c.b,c.roomId].includes(room.id)||[...c.path,...(c.shoulders??[])].some(p=>near.has(at(p))))pending.push(c);
    else for(const p of c.path)if(!owners.has(at(p)))existing.add(at(p));
  }
  for(const c of pending){
    const a=byId.get(c.roomId??c.a),b=byId.get(c.b),blocked=new Set();
    for(const r of rooms)if(r!==a&&r!==b)for(const p of r.cells){
      blocked.add(at(p));if(!d.levels[room.level].compact)for(const q of neighbors(...p))blocked.add(at(q));
    }
    const end=b?center(b):c.path.at(-1);
    if(blocked.has(at(end)))throw new Error('That position would obstruct an entrance.');
    spanRoute(d.levels[room.level],center(a),end,blocked);
    try{c.path=through(center(a),end,c.bends??[],width,height,blocked,existing);}
    catch{throw new Error('No clear route to the remaining rooms. Leave a wider gap.');}
    for(const p of c.path)if(!owners.has(at(p)))existing.add(at(p));
    widen(d,c,c.width??1,owners);
    if(!b)continue;
    c.doors=[];
    for(let i=1;i<c.path.length;i++){
      const p=c.path[i-1],q=c.path[i];
      if(owners.get(at(p))!==owners.get(at(q)))c.doors.push(doorAt(p,q));
    }
    if(c.doors.length>10)throw new Error('The new passage crosses too many walls. Try a smaller move.');
    if(enclosure&&c.outdoor===false&&c.path.filter(p=>!owners.has(at(p))).length>7){
      c.outdoor=true;c.shoulders=[];c.benefit='A path through the yard joins the buildings.';
    }
  }
}

// Keep furniture in its own wing whenever possible. Reserve the entire new
// traffic network first, then move only obstructed objects to nearby tiles.
export function refit(d,r){
  const floor=new Set(r.cells.map(at)),busy=new Set([at(center(r))]);
  const area=landmarkArea(r);
  if(area)for(const [x,y] of r.cells)if(x>=area.x&&x<area.x+area.width&&y>=area.y&&y<area.y+area.height)busy.add(key(x,y));
  for(const c of [...d.connections,...d.entrances]){
    if(c.level===r.level&&[c.a,c.b,c.roomId].includes(r.id))for(const p of c.path??[])busy.add(at(p));
  }
  // Keep a continuous walk to the centre of each former room even when
  // all external doors now happen to be on the same side of the join.
  if(r.anchors){
    const queue=[center(r)],parent=new Map([[at(queue[0]),null]]);
    for(const p of queue)for(const q of neighbors(...p)){
      const id=at(q);
      if(floor.has(id)&&!parent.has(id)){parent.set(id,at(p));queue.push(q);}
    }
    if(parent.size!==floor.size)throw new Error('Both wings need a walkable connection.');
    for(const p of r.anchors)for(let k=at(p);k;k=parent.get(k))busy.add(k);
  }
  const kept=[],retry=[];
  function place(a,x,y){
    const tiles=footprint({...a,x,y}).map(at);
    if(tiles.some(k=>!floor.has(k)||busy.has(k)))return false;
    if(kept.some(b=>overlaps({...a,x,y},b)))return false;
    kept.push({...a,x,y});return true;
  }
  for(const a of r.assets)if(a.freeform)kept.push(a);else if(!place(a,a.x,a.y))retry.push(a);
  for(const a of retry){
    const options=r.cells.map(([x,y])=>[x+a.x%1,y+a.y%1]);
    const wallItem=['bed','cot','bookshelf','locker','rack','workbench','hearth','niches','cabinet'].includes(a.type);
    const angle=a.rotation*Math.PI/180;
    const cost=([x,y])=>{
      const back=a.vertical&&a.span===2?1.5:1;
      const against=!floor.has(key(Math.floor(x+back*Math.sin(angle)),Math.floor(y-back*Math.cos(angle))));
      return Math.hypot(x-a.x,y-a.y)+(wallItem&&!against?4:0);
    };
    options.sort((p,q)=>cost(p)-cost(q));
    if(!options.some(([x,y])=>place(a,x,y)))throw new Error('Too little space for the furnishings. Overlap less of the room.');
  }
  if(kept.length>300)throw new Error('Too many furnishings for one room.');
  r.assets=kept;
}

export function relocateRoom(model,id,dx,dy){
  const plan=previewDrop(model,id,dx,dy);
  if(plan.error)throw new Error(plan.error);
  const d=clone(model),source=d.rooms.find(r=>r.id===id);
  if(!dx&&!dy)return d;
  const target=d.rooms.find(r=>r.id===plan.target);
  for(const a of source.assets){a.x+=dx;a.y+=dy;}
  if(target){
    const anchored=(d.lightEdits??[]).filter(l=>l.anchor===id||l.anchor===target.id);
    for(const l of anchored){
      const moved=l.anchor===id;
      l.x=(moved?source.cx+dx:target.cx)+l.dx;l.y=(moved?source.cy+dy:target.cy)+l.dy;
      if(l.id==='room:'+id)l.id='custom:joined-'+id;
    }
    fuse(d,source,target,plan.cells,dx,dy);
    for(const l of anchored){l.anchor=target.id;l.dx=l.x-target.cx;l.dy=l.y-target.cy;}
  }
  else Object.assign(source,{cx:source.cx+dx,cy:source.cy+dy,x:source.x+dx,y:source.y+dy,cells:plan.cells});
  if(!target&&source.anchors)source.anchors=source.anchors.map(p=>shift(p,dx,dy));
  reconnect(d,target??source);
  for(const r of d.rooms)if(r.level===source.level)refit(d,r);
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw new Error(d.validation.errors[0]);
  return d;
}

// Rotate around the centre of the keyed square, including joined outlines.
export function rotateRoom(model,id,turn=1){
  const d=clone(model),r=d.rooms.find(q=>q.id===id);
  if(!r||![1,-1].includes(turn))throw Error('Select a room and a quarter turn.');
  const floor=d.levels[r.level],pad=floor.enclosure?5:1;
  const rotate=([x,y])=>[r.cx-turn*(y-r.cy),r.cy+turn*(x-r.cx)];
  const original=new Set(r.cells.map(at));
  const occupied=new Set(d.rooms.filter(q=>q!==r&&q.level===r.level).flatMap(q=>q.cells.map(at)));
  r.cells=r.cells.map(rotate);
  for(const p of r.cells){
    const [x,y]=p;
    if(x<pad||y<pad||x>=floor.width-pad||y>=floor.height-pad||nearRift(floor,p))
      throw Error('Move the room away from the map edge or channel before rotating.');
    if(occupied.has(at(p))||(!floor.partitioned&&!floor.drum&&!original.has(at(p))&&neighbors(x,y).some(q=>occupied.has(at(q)))))
      throw Error('Leave more space beside the room before rotating.');
  }
  r.x=Math.min(...r.cells.map(p=>p[0]));r.y=Math.min(...r.cells.map(p=>p[1]));
  r.w=Math.max(...r.cells.map(p=>p[0]))-r.x+1;r.h=Math.max(...r.cells.map(p=>p[1]))-r.y+1;
  if(r.anchors)r.anchors=r.anchors.map(rotate);
  for(const a of r.assets){
    const [x,y]=rotate([a.x-.5,a.y-.5]);
    a.x=x+.5;a.y=y+.5;a.rotation=(a.rotation+turn*90+360)%360;
  }
  for(const l of d.lightEdits??[])if(l.anchor===id&&!l.removed){
    const [x,y]=rotate([r.cx+l.dx-.5,r.cy+l.dy-.5]);
    l.x=x+.5;l.y=y+.5;l.dx=l.x-r.cx;l.dy=l.y-r.cy;
  }
  if(r.cells.some(p=>!original.has(at(p))))reconnect(d,r);
  for(const q of d.rooms)if(q.level===r.level)refit(d,q);
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw Error(d.validation.errors[0]);
  return d;
}
