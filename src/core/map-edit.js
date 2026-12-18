import {through,insertBend} from './waypoints.js';
import {stairPlan} from './stairs.js';
import {widen} from './passage-width.js';
import {spanRoute} from './rift.js';
import {updateFloodRooms} from './generator.js';
import {clone,key,neighbors} from './random.js';
import {doorways,route,doorAt,mouthsOf,openYard,wallSegments,edgeKey} from './geometry.js';
import {validateDungeon,reachable} from './validation.js';
import {refit} from './relocate.js';

const at=p=>key(...p);
const links=d=>[...d.connections,...d.entrances];
const find=(d,id)=>links(d).find(c=>c.id===id&&c.path);
function checked(d){
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw new Error(d.validation.errors[0]);
  return d;
}

export function layout(d,level){
  const rooms=d.rooms.filter(r=>r.level===level),owners=new Map(),sides=[];
  for(const r of rooms)for(const p of r.cells)owners.set(at(p),r.id);
  for(const r of rooms)for(const inside of r.cells)for(const outside of neighbors(...inside)){
    if(owners.has(at(outside)))continue;
    const door=doorAt(inside,outside);
    sides.push({id:r.id,inside,outside,door,edge:edgeKey(door.a,door.b),
      x:(door.a[0]+door.b[0])/2,y:(door.a[1]+door.b[1])/2});
  }
  const paths=links(d).filter(c=>c.level===level&&c.path).map(c=>{
    const ends=mouthsOf(c,owners);
    const start=ends.find(m=>m.side==='a'),end=ends.find(m=>m.side==='b');
    const line=c.path.slice(start?.index??0,end?.index??c.path.length).map(([x,y])=>[x+.5,y+.5]);
    if(start)line.unshift([start.x,start.y]);
    if(end)line.push([end.x,end.y]);
    return {c,ends,line};
  });
  return {owners,paths,sides,rooms};
}

export function doorTypes(d,level){
  return new Map(wallSegments(d,level).filter(s=>s.door).map(s=>[
    s.thresholdEdge??edgeKey(s.a,s.b),s.door===2?'secret':s.locked?'locked':'normal'
  ]));
}

export function setDoorCount(model,id,side,count){
  const d=clone(model),c=find(d,id);
  if(!c)throw new Error('Select a passage.');
  const {paths}=layout(d,c.level);
  const end=paths.find(p=>p.c===c).ends.find(m=>m.side===side);
  const span=end&&doorways(d,c.level).get(end.edge);
  if(!span)throw new Error('Choose a building wall.');
  if(count!==null&&(!Number.isInteger(count)||count<1||count>span.slots.length))
    throw new Error('There is not enough straight wall for that many doors.');
  for(const {c:link,ends} of paths)for(const m of ends)if(m.edge===end.edge){
    if(count===null){
      if(link.doorCounts){
        delete link.doorCounts[m.side];
        if(!Object.keys(link.doorCounts).length)delete link.doorCounts;
      }
    }else (link.doorCounts??={})[m.side]=count;
  }
  return checked(d);
}

export function setDoor(model,id,side,choice){
  if(!['normal','secret','locked','none'].includes(choice))throw new Error('Unknown door type.');
  const d=clone(model),c=find(d,id);
  const {paths,rooms}=layout(d,c.level);
  const end=paths.find(p=>p.c===c).ends.find(m=>m.side===side);
  if(!end||d.levels[c.level].enclosure&&openYard(rooms.find(r=>r.id===end.id)))
    throw new Error('A courtyard has no wall for a door.');
  const current=doorTypes(d,c.level);
  // Capture the other end before changing route classification. Several
  // passages can share one physical wall cut, which must have just one type.
  for(const {c:link,ends} of paths){
    if(!ends.some(m=>m.edge===end.edge))continue;
    const types={};
    for(const m of ends){
      if(m.edge===end.edge)types[m.side]=choice==='none'?false:choice;
      else if(!d.levels[c.level].enclosure||!openYard(rooms.find(r=>r.id===m.id)))
        types[m.side]=current.get(m.edge)??false;
    }
    link.doorEnds=types;
    const values=Object.values(types);
    const kind=values.includes('secret')?'secret':values.includes('locked')?'locked':
      link.roomId?undefined:link.required?'passage':'shortcut';
    if(kind!==link.kind){
      if(kind)link.kind=kind;else delete link.kind;
      if(!link.roomId)link.benefit=kind==='secret'?'A concealed door hides this route.':
        kind==='locked'?'A locked door guards this route.':link.outdoor?'A path crosses the yard.':'A clear passage joins the rooms.';
    }
  }
  return checked(d);
}

export function toggleDoor(model,id,side){
  const c=find(model,id);
  const m=layout(model,c.level).paths.find(p=>p.c===c).ends.find(m=>m.side===side);
  return setDoor(model,id,side,doorTypes(model,c.level).has(m.edge)?'none':'normal');
}

import {bounds,dimensions,footprint,overlaps,validSize} from './footprint.js';
import {compatible,topSlot,toLocal,validTop} from './tabletop.js';
import {tabletop} from '../content/composition.js';
export {footprint};

function fit(d,id,index,a){
  const r=d.rooms.find(r=>r.id===id);
  const {floor,busy}=itemSpace(d,id,index,false);
  const cells=footprint(a);
  if(cells.some(p=>!floor.has(at(p))))throw new Error('Keep the item inside the room.');
  if(cells.some(p=>busy.has(at(p))))throw new Error('Keep the room key and walking routes clear.');
  if(r.assets.some((b,i)=>i!==index&&overlaps(a,b)))throw new Error('Another item is in the way.');
  return a;
}
function snapped(a,x,y){
  const {width,height}=bounds(a);
  const snap=(v,n)=>Math.round((v-n/2)*4)/4+n/2;
  return {...a,x:snap(x,width),y:snap(y,height)};
}
function ownerAt(d,level,x,y){
  const {width,height}=d.levels[level];
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=width||y>=height)throw Error('Keep the item on the map.');
  let nearest,dist=Infinity;
  for(const r of d.rooms)if(r.level===level){
    if(r.cells.some(([i,j])=>i===Math.floor(x)&&j===Math.floor(y)))return r;
    const delta=(x-r.cx-.5)**2+(y-r.cy-.5)**2;
    if(delta<dist){nearest=r;dist=delta;}
  }
  return nearest;
}

// Manual edits keep exact coordinates. Ownership only controls the room list and regeneration.
export function transformItem(model,id,index,patch){
  const d=clone(model),source=d.rooms.find(r=>r.id===id);
  const a={...source.assets[index],...patch,freeform:true,fixed:true,manual:true};
  if(!Number.isFinite(a.rotation))throw Error('Enter a valid angle.');
  a.rotation=(a.rotation%360+360)%360;
  delete a.tucked;
  const owner=ownerAt(d,source.level,a.x,a.y);
  source.assets.splice(index,1);
  const target=owner===source?index:owner.assets.length;
  owner.assets.splice(target,0,a);
  return {model:checked(d),id:owner.id,index:target};
}
// Resolve every source before changing indices, then validate the whole drop once.
export function moveItems(model,selection,dx,dy){
  const d=clone(model),rooms=new Map(d.rooms.map(r=>[r.id,r])),moving=new Set();
  const moves=selection.map(({id,index})=>{
    const source=rooms.get(id),a=source?.assets[index];
    if(!a||a.hidden||a.editLocked||moving.has(a))throw Error('Select movable items.');
    moving.add(a);
    Object.assign(a,{x:a.x+dx,y:a.y+dy,freeform:true,fixed:true,manual:true});
    return {source,a,owner:ownerAt(d,source.level,a.x,a.y)};
  });
  const leaving=new Set(moves.filter(m=>m.source!==m.owner).map(m=>m.a));
  for(const r of new Set(moves.map(m=>m.source)))r.assets=r.assets.filter(a=>!leaving.has(a));
  for(const {owner,a} of moves)if(leaving.has(a))owner.assets.push(a);
  return {model:checked(d),selection:moves.map(({owner,a})=>({id:owner.id,index:owner.assets.indexOf(a)}))};
}
export function newItem(d,level,type,x,y,free=false,topSize){
  const r=free?ownerAt(d,level,x,y):d.rooms.find(r=>r.level===level&&r.cells.some(([i,j])=>i===Math.floor(x)&&j===Math.floor(y)));
  if(!r)throw new Error('Drop onto a room floor.');
  const index=r.assets.findIndex(o=>{
    const {u,v}=toLocal(o,x,y),[w,h]=dimensions(o);
    return !o.hidden&&!o.editLocked&&compatible(o,type)&&Math.abs(u)<w/2&&Math.abs(v)<h/2;
  });
  if(index!==-1){
    const host=r.assets[index],aim=toLocal(host,x,y);
    const slot=topSlot(host,type,aim,host.top??[],topSize?[topSize]:undefined);
    if(free&&slot&&validTop(host,{...slot,...aim},host.top??[]))Object.assign(slot,aim);
    if(!slot||(host.top?.length??0)>=40)throw Error('No room on that surface. Move or remove a tabletop item.');
    return {id:r.id,index,asset:host,child:host.top?.length??0,slot};
  }
  if(r.assets.length>=(r.shape==='joined'?300:50))throw new Error('This room is full.');
  const size=tabletop.has(type)?.5:1;
  if(free)return {id:r.id,index:r.assets.length,asset:{type,x,y,rotation:0,variant:0,scale:.56,width:size,depth:size,freeform:true}};
  const inside=value=>Math.max(Math.floor(value)+size/2,Math.min(Math.floor(value)+1-size/2,value));
  const a=snapped({type,variant:0,rotation:0,scale:.56,width:size,depth:size},inside(x),inside(y));
  return {id:r.id,index:r.assets.length,asset:fit(d,r.id,-1,a)};
}
export function addItem(d,level,type,x,y,free=false,topSize){
  const {id,asset,index,slot}=newItem(d,level,type,x,y,free,topSize),next=clone(d);
  const items=next.rooms.find(r=>r.id===id).assets;
  if(slot){
    const host=items[index];
    (host.top??=[]).push({...slot,manual:true});
    host.fixed=true;
  }else items.push({...asset,manual:true,fixed:true});
  return checked(next);
}
export function resizeItem(d,id,index,width,depth,free=false){
  if(!validSize(width)||!validSize(depth))throw new Error('Use quarter squares from 0.25 to 12.');
  const next=clone(d),r=next.rooms.find(r=>r.id===id),a=r.assets[index];
  const b={...a,width,depth,span:1},old=bounds(a),size=bounds(b);
  if(a.top){
    b.top=[];
    for(const child of a.top){
      const slot=validTop(b,child,b.top)?child:topSlot(b,child.type,child,b.top,[child.size]);
      if(!slot)throw Error('Remove or shrink the objects on this surface first.');
      b.top.push({...child,u:slot.u,v:slot.v});
    }
  }
  if(free||a.freeform){
    r.assets[index]={...b,freeform:true,manual:true,fixed:true};
    return checked(next);
  }
  // Anchor one corner to prevent drift during repeated wheel adjustments.
  for(const x of [old.x+size.width/2,old.x+old.width-size.width/2,a.x])
    for(const y of [old.y+size.height/2,old.y+old.height-size.height/2,a.y]){
      try{r.assets[index]=fit(d,id,index,snapped(b,x,y));}
      catch{continue;}
      return checked(next);
    }
  throw new Error('No space for that size. Move the item away from walls or other furniture.');
}

function itemSpace(d,id,index,includeItems=true){
  const r=d.rooms.find(r=>r.id===id);
  const floor=new Set(r.cells.map(at)),busy=new Set([key(r.cx,r.cy)]);
  if(d.connections.some(c=>c.kind==='stairs'&&(c.a===id||c.b===id)))
    for(const s of stairPlan(d).get(id)??[])for(const p of s.cells)busy.add(at(p));
  for(const c of links(d))if([c.roomId,c.a,c.b].includes(id))for(const p of c.path??[])busy.add(at(p));
  if(includeItems)for(const [i,b] of r.assets.entries())if(i!==index)for(const p of footprint(b))busy.add(at(p));
  return {floor,busy};
}

export function freeTiles(d,id,index){
  const {floor,busy}=itemSpace(d,id,index),r=d.rooms.find(r=>r.id===id);
  if(r.assets[index].width)return r.cells.filter(p=>!busy.has(at(p)));
  const [first,second]=footprint(r.assets[index]);
  return r.cells.filter(([x,y])=>{
    if(busy.has(key(x,y)))return false;
    return !second||[-1,1].some(sign=>{
      const adjacent=key(x+sign*(second[0]-first[0]),y+sign*(second[1]-first[1]));
      return floor.has(adjacent)&&!busy.has(adjacent);
    });
  });
}

export function placeItem(d,id,index,x,y,turn=false){
  const r=d.rooms.find(r=>r.id===id),a={...r.assets[index]};
  if(turn)a.rotation=(a.rotation+(turn===-1?270:90))%360;
  if(a.width)return fit(d,id,index,snapped(a,x,y));
  const wide=a.span===2,horizontal=!!a.vertical!==(a.rotation%180===0);
  const snap=(v,even)=>even?Math.round(v):Math.floor(v)+.5;
  a.x=snap(x,wide&&horizontal);a.y=snap(y,wide&&!horizontal);
  const {floor,busy}=itemSpace(d,id,index);
  if(turn&&wide){
    // A two-cell object pivots about either occupied square. Try both
    // directions before declaring a wall-side rotation impossible.
    for(const [i,j] of footprint(r.assets[index]))for(const sign of [1,-1]){
      const option={...a,x:i+.5+(horizontal?sign*.5:0),y:j+.5+(horizontal?0:sign*.5)};
      if(footprint(option).every(p=>floor.has(at(p))&&!busy.has(at(p))))return option;
    }
    throw new Error('No room to rotate here. Move the item into a wider space.');
  }
  const tiles=footprint(a);
  if(tiles.some(p=>!floor.has(at(p))))throw new Error('Keep the whole item inside its room.');
  if(tiles.some(p=>busy.has(at(p))))throw new Error('Leave room for furniture, the room key and walking routes.');
  return a;
}

export function removeItem(model,id,index){
  const d=clone(model),room=d.rooms.find(r=>r.id===id);
  if(!Number.isInteger(index)||index<0||!room?.assets[index])throw new Error('Select an item to remove.');
  room.assets.splice(index,1);
  return checked(d);
}

export function moveItem(model,id,index,x,y,turn=false){
  const a=placeItem(model,id,index,x,y,turn),d=clone(model);
  delete a.tucked;
  d.rooms.find(r=>r.id===id).assets[index]=a;
  return checked(d);
}

// Carve from the selected wall outward. Separate interior searches keep
// concave rooms from acquiring an unintended second hole in the wall.
// A drag reuses one immutable layout. Cache the other routes for the
// selected address only and let the old layout go after an edit.
const previewRoutes=new WeakMap();
function otherRoutes(graph,c){
  const last=previewRoutes.get(graph);
  if(last?.c===c)return last.existing;
  const existing=new Set();
  for(const q of graph.paths)if(q.c!==c)for(const p of q.c.path)existing.add(at(p));
  previewRoutes.set(graph,{c,existing});
  return existing;
}
export function planPath(d,graph,id,change){
  const {c,ends}=graph.paths.find(p=>p.c.id===id);
  // A junction shares the host's run to a real room. Keep the room graph
  // intact for doors, reachability, journals and exports.
  if(change.join){
    const host=graph.paths.find(p=>p.c.id===change.join&&p.c!==c);
    const point=change.point;
    const index=host?.c.path.findIndex(p=>at(p)===at(point))??-1;
    if(index<0||graph.owners.has(at(point)))throw Error('Choose a path outside a room.');
    let failure;
    const targets=host.ends.slice().sort((a,b)=>Math.abs(index-a.index)-Math.abs(index-b.index));
    for(const target of targets){
      const tail=target.side==='a'?host.c.path.slice(0,index+1):host.c.path.slice(index).reverse();
      try{
        const bends=(c.bends??[]).filter(p=>at(p)!==at(point));
        if(change.side==='a')bends.unshift(point);else bends.push(point);
        const plan=planPath(d,graph,id,{side:change.side,target,bends,tail});
        return {...plan,host:host.c,index};
      }catch(e){failure=e;}
    }
    throw failure??Error('No available junction.');
  }
  const {width,height,enclosure}=d.levels[c.level];
  const get=side=>change.side===side?change.target:ends.find(m=>m.side===side);
  const a=get('a'),b=get('b');
  if(!a||(!b&&!c.roomId))throw new Error('Choose a room wall.');
  if(b&&a.id===b.id)throw new Error('Connect two different rooms.');
  if(b&&!change.tail&&change.side&&d.connections.some(q=>q!==c&&[q.a,q.b].includes(a.id)&&[q.a,q.b].includes(b.id)))
    throw new Error('Those rooms already have a connection.');
  if(b&&(a.id!==c.a||b.id!==c.b)){
    const proposed=d.connections.map(q=>q===c?{...q,a:a.id,b:b.id}:q);
    if(reachable(d.rooms,proposed,d.rooms[0].id).size!==d.rooms.length||
      reachable(d.rooms,proposed,d.rooms[0].id,true).size<reachable(d.rooms,d.connections,d.rooms[0].id,true).size)
      throw new Error('This would cut off a room. Keep a public route to every room.');
  }
  const blocked=new Set(graph.owners.keys()),existing=otherRoutes(graph,c);
  if(!d.levels[c.level].compact)for(const r of graph.rooms)if(r.id!==a.id&&r.id!==b?.id)
    for(const p of r.cells)for(const q of neighbors(...p))blocked.add(at(q));
  const start=a.outside,end=b?.outside??c.path.at(-1);
  const bends=change.bends??(change.via?[...(c.bends??[]),change.via]:c.bends??[]);
  if(bends.length>32)throw Error('Use up to 32 bends per path.');
  spanRoute(d.levels[c.level],start,end,blocked);
  const pad=enclosure?3:0;
  for(const [x,y] of [start,end,...bends]){
    if(x<pad||y<pad||x>=width-pad||y>=height-pad||blocked.has(key(x,y)))
      throw new Error('Choose clear ground away from other walls.');
  }
  if(pad)for(let i=0;i<pad;i++){
    for(let x=0;x<width;x++){blocked.add(key(x,i));blocked.add(key(x,height-i-1));}
    for(let y=0;y<height;y++){blocked.add(key(i,y));blocked.add(key(width-i-1,y));}
  }
  function inside(m){
    if(ends.includes(m)){
      const saved=m.side==='a'?c.path.slice(0,m.index):c.path.slice(m.index).reverse();
      if(saved.every(p=>graph.owners.get(at(p))===m.id))return saved;
    }
    return insideRoute(graph,m);
  }
  let middle;
  try{
    if(change.tail){
      const first=change.side==='a',mouth=first?a:b;
      const shared=change.tail.slice(change.tail.findIndex(p=>at(p)===at(mouth.outside)));
      for(const p of shared.slice(0,-1))blocked.add(at(p));
      middle=first?shared.concat(through(shared.at(-1),end,bends.slice(1),width,height,blocked,existing).slice(1)):
        through(start,shared.at(-1),bends.slice(0,-1),width,height,blocked,existing).concat(shared.reverse().slice(1));
    }else middle=through(start,end,bends,width,height,blocked,existing);
  }catch{throw new Error('No clear route here. Try a different side or bend.');}
  const path=[...inside(a),...middle,...(b?inside(b).reverse():[])];
  return {a,b,path,middle,bends};
}

export function setPathWidth(model,id,width){
  const d=clone(model),c=find(d,id);
  if(!c)throw new Error('Select a path on this floor.');
  widen(d,c,width);
  if(c.roadClass)delete c.roadWidth;
  if(width>1&&(!d.levels[c.level].enclosure||c.outdoor===false)&&!c.shoulders.length)
    {
      const spans=doorways(d,c.level),owners=layout(d,c.level).owners;
      if(!mouthsOf(c,owners).some(m=>spans.get(m.edge)?.slots.length>1))
        throw new Error('No space to widen this passage. Move its bend or separate the rooms.');
    }
  return checked(d);
}

export function editPath(model,id,change){
  const d=clone(model),c=find(d,id),graph=layout(d,c.level);
  const {a,b,path,middle,bends,host,index}=planPath(d,graph,id,change);
  if(host){
    host.bends=insertBend(host,change.point,index);
    if(host.bends.length>32)throw Error('Use up to 32 bends per path.');
  }
  c.bends=bends;
  c.path=path;
  if(c.roomId)c.roomId=a.id;
  else{
    const changed=c.a!==a.id||c.b!==b.id;
    c.a=a.id;c.b=b.id;c.shoulders=[];
    if(changed){
      updateFloodRooms(d);
      const numbers=d.environment.affectedRoomIds.map(id=>d.rooms.find(r=>r.id===id).number);
      for(const r of d.rooms)for(const f of [r.feature,...(r.extraFeatures??[])])
        if(f.name==='Sluice wheel')f.effect='Reverse the water level in rooms '+numbers.join(', ')+'.';
    }
    c.doors=[doorAt(a.inside,a.outside),doorAt(b.inside,b.outside)];
    if(c.outdoor===false&&(middle.length>7||graph.rooms.some(r=>[c.a,c.b].includes(r.id)&&openYard(r)))){
      c.outdoor=true;c.benefit='A path through the yard joins the buildings.';
    }
  }
  widen(d,c,c.width??1,graph.owners);
  for(const r of graph.rooms)if(r.id===a.id||r.id===b?.id)refit(d,r);
  return checked(d);
}

function insideRoute(graph,m){
    const r=graph.rooms.find(r=>r.id===m.id),queue=[[r.cx,r.cy]],prev=new Map([[at(queue[0]),null]]);
    for(const p of queue){
      if(at(p)===at(m.inside)){
        const path=[];
        for(let q=p;q;q=prev.get(at(q)))path.push(q);
        return path.reverse();
      }
      for(const q of neighbors(...p))if(graph.owners.get(at(q))===m.id&&!prev.has(at(q))){
        prev.set(at(q),p);queue.push(q);
      }
    }
    throw new Error('Cannot reach that wall.');
}

export function planConnector(d,graph,from,to){
  const options=({id,index,edge})=>{
    if(edge){
      const m=graph.sides.find(t=>t.edge===edge);
      if(!m)throw Error('Choose a room wall.');
      return [{m,point:m.outside,tail:[...insideRoute(graph,m),m.outside]}];
    }
    const p=graph.paths.find(q=>q.c.id===id);
    const point=p?.c.path[index];
    if(!point||graph.owners.has(at(point)))throw Error('Choose a point outside the room.');
    return p.ends.map(m=>({m,c:p.c,point,index,
      tail:m.side==='a'?p.c.path.slice(0,index+1):p.c.path.slice(index).reverse()}));
  };
  const left=options(from),right=options(to);
  const pairs=left.flatMap(a=>right.filter(b=>(!a.c||a.c!==b.c)&&a.m.id!==b.m.id).map(b=>({a,b,cost:a.tail.length+b.tail.length})));
  const pair=pairs.sort((a,b)=>a.cost-b.cost)[0];
  if(!pair)throw Error('Choose different rooms or paths.');
  const {a,b}=pair,level=d.levels[graph.rooms[0].level];
  const blocked=new Set(graph.owners.keys());
  for(const p of [...(a.c?.path??[]),...(b.c?.path??[])])blocked.add(at(p));
  blocked.delete(at(a.point));blocked.delete(at(b.point));
  if(a.c&&b.c&&at(a.point)===at(b.point))throw Error('These paths already meet here.');
  if(level.enclosure)for(let i=0;i<3;i++){
    for(let x=0;x<level.width;x++){blocked.add(key(x,i));blocked.add(key(x,level.height-i-1));}
    for(let y=0;y<level.height;y++){blocked.add(key(i,y));blocked.add(key(level.width-i-1,y));}
  }
  for(const [x,y] of [a.point,b.point])if(x<0||y<0||x>=level.width||y>=level.height||blocked.has(key(x,y)))throw Error('Choose clear ground inside the map.');
  spanRoute(level,a.point,b.point,blocked);
  const middle=route(a.point,b.point,level.width,level.height,blocked);
  return {a,b,middle};
}

export function connectPaths(model,level,from,to){
  const d=clone(model),graph=layout(d,level);
  const {a,b,middle}=planConnector(d,graph,from,to);
  let number=d.connections.length;
  while(find(d,'connector-'+number))number++;
  const path=[...a.tail.slice(0,-1),...middle,...b.tail.slice(0,-1).reverse()];
  const c={id:'connector-'+number,level,a:a.m.id,b:b.m.id,kind:'passage',required:false,
    benefit:'An extra route between rooms.',width:1,path,shoulders:[],
    doors:[a.m.door,b.m.door],bends:[a,b].filter(end=>end.c).map(end=>end.point)};
  if(d.levels[level].enclosure)c.outdoor=true;
  for(const end of [a,b]){
    if(!end.c)continue;
    end.c.bends=insertBend(end.c,end.point,end.index);
    if(end.c.bends.length>32)throw Error('Use up to 32 bends per path.');
  }
  d.connections.push(c);
  for(const end of [a,b])if(!end.c)refit(d,graph.rooms.find(r=>r.id===end.m.id));
  updateFloodRooms(d);
  return checked(d);
}
