import {clone,key} from './random.js';
import {floorSet} from './geometry.js';
import {reconnect,refit} from './relocate.js';
import {reachable,validateDungeon} from './validation.js';
import {updateFloodRooms} from './generator.js';

const distance=(a,b)=>Math.abs(a.cx-b.cx)+Math.abs(a.cy-b.cy);

// Plan on a copy so cancellation, routing failures and Undo are lossless.
export function planDeletion(model,type,id){
  const d=clone(model),room=type==='room'?d.rooms.find(r=>r.id===id):null;
  const paths=[...d.connections,...d.entrances];
  const removed=paths.filter(c=>room?[c.a,c.b,c.roomId].includes(id):type==='path'&&c.path&&c.id===id);
  if(!room&&!removed.length)throw new Error('Select a room or path first.');
  const level=room?.level??removed[0].level;
  const notes=[],newRoutes=new Set(),touched=new Set();
  const entrances=d.entrances.filter(e=>!removed.includes(e));
  if(!entrances.length)throw new Error('Keep at least one entrance. Move its endpoint to another room first.');
  if(room){
    d.rooms=d.rooms.filter(r=>r!==room);
    if(!d.rooms.some(r=>r.level===level)){
      if(!level||level!==d.levels.length-1)throw new Error('Keep a room on this floor while another floor depends on it.');
      d.levels.pop();
      d.settings.levels=Math.min(d.settings.levels,d.levels.length);
      notes.push('This also removes the empty top floor.');
    }
    if(removed.length)notes.push('This removes '+removed.length+' connected route'+(removed.length===1?'':'s')+', including any attached stairs or entrances.');
    for(const r of d.rooms)if(r.above===id)delete r.above;
    for(const f of d.factions)f.territory=f.territory.filter(v=>v!==id);
    const nearest=d.rooms.slice().sort((a,b)=>Math.abs(a.level-level)-Math.abs(b.level-level)||distance(a,room)-distance(b,room));
    if(d.environment.controlRoomId===id)d.environment.controlRoomId=nearest[0].id;
    for(const clue of d.clues.filter(c=>c.roomId===id)){
      const other=nearest.find(r=>!d.clues.some(c=>c.roomId===r.id&&c.revelationId===clue.revelationId));
      if(other)clue.roomId=other.id;
      else d.clues=d.clues.filter(c=>c!==clue);
    }
    if(d.rooms.length<3)for(const r of d.revelations)r.essential=false;
    d.settings.rooms=d.rooms.filter(r=>!d.levels[r.level].storey).length;
  }
  d.entrances=entrances;
  d.settings.entrances=entrances.length;
  d.connections=d.connections.filter(c=>!removed.includes(c));
  const remaining=d.rooms.filter(r=>r.level===level);
  // Move a lost stair within the same connected building, using the
  // matching rooms on either side of the floor boundary.
  for(const stair of removed.filter(c=>c.kind==='stairs')){
    const landing=d.rooms.find(r=>r.id===(stair.a===id?stair.b:stair.a));
    const wing=reachable(d.rooms,d.connections.filter(c=>c.level===landing.level),landing.id,true);
    const replacement=remaining.find(r=>d.rooms.some(q=>wing.has(q.id)&&
      (q.above===r.id||r.above===q.id)&&r.cx===q.cx&&r.cy===q.cy));
    if(!replacement)continue;
    const other=d.rooms.find(q=>wing.has(q.id)&&(q.above===replacement.id||replacement.above===q.id));
    if(reachable(d.rooms,d.connections,replacement.id,true).has(other.id))continue;
    d.connections.push({...stair,a:stair.a===id?replacement.id:other.id,b:stair.b===id?replacement.id:other.id});
    notes.push('Move the stairs to rooms '+replacement.number+' and '+other.number+'.');
  }
  // Join separate components only when a deletion actually breaks access.
  // Never replace the deleted path with the same pair of endpoints.
  if(remaining.length){
    const publicOnly=reachable(model.rooms,model.connections,model.rooms[0].id,true).size===model.rooms.length;
    const root=entrances[0].roomId;
    while(true){
      const seen=reachable(d.rooms,d.connections,root,publicOnly);
      if(seen.size===d.rooms.length)break;
      let best=Infinity,pair;
      for(const a of remaining)if(seen.has(a.id))for(const b of remaining)if(!seen.has(b.id)){
        if(paths.some(c=>c.a===a.id&&c.b===b.id||c.b===a.id&&c.a===b.id))continue;
        const cost=distance(a,b);
        if(cost<best){best=cost;pair=[a,b];}
      }
      if(!pair||d.levels[level].storey&&pair.some(r=>r.structure!=='keep')&&d.settings.theme!=='monastery')
        throw new Error('This is the only access to another area. Reconnect it first or remove the dependent room.');
      const [a,b]=pair;
      const outdoor=!!d.levels[level].enclosure&&!(a.structure==='keep'&&b.structure==='keep');
      const c={id:'bypass-'+a.id+'-'+b.id,a:a.id,b:b.id,level,kind:'passage',required:true,
        width:d.settings.theme==='mine'?3:1,outdoor,path:[],benefit:'An alternate route links the rooms.'};
      d.connections.push(c);newRoutes.add(c);touched.add(a);touched.add(b);
      notes.push('To keep access, add a path between rooms '+a.number+' and '+b.number+'.');
    }
    if(newRoutes.size){
      reconnect(d,remaining[0],newRoutes);
      for(const r of touched)refit(d,r);
    }
  }
  if(d.lightEdits){
    const floor=d.levels[level]&&floorSet(d,level);
    d.lightEdits=d.lightEdits.filter(l=>l.level!==level||floor&&
      !(room&&(l.anchor===id||l.id==='room:'+id||l.id==='extra:'+id))&&
      !removed.some(c=>l.id.startsWith('path:'+c.id+':'))&&
      (l.removed||l.anchor||floor.has(key(Math.floor(l.x),Math.floor(l.y)))));
  }
  updateFloodRooms(d);
  const numbers=d.environment.affectedRoomIds.map(v=>d.rooms.find(r=>r.id===v).number);
  for(const r of d.rooms)for(const f of [r.feature,...(r.extraFeatures??[])])
    if(f.name==='Sluice wheel')f.effect='Reverse the water level in rooms '+numbers.join(', ')+'.';
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw new Error(d.validation.errors[0]);
  const label=room?'room '+room.number:removed[0].roomId?'entrance':'path';
  return {next:d,label,notes};
}
