import {indexRooms} from '../world/identity.js';
import {clone} from './random.js';
import {THEMES} from '../content/themes.js';
import {generateDungeon} from './generator.js';
import {validateDungeon} from './validation.js';
import {stairPlan} from './stairs.js';

export function locationName(d,index){
  const level=d.levels[index];
  if(!level.location)return d.name;
  return d.rooms.find(r=>r.level===level.origin)?.district??level.name;
}

export function renameLocation(d,index,value,roomId){
  const name=value.trim();
  if(!name||name.length>160)throw Error('Enter a name of up to 160 characters.');
  const room=roomId&&d.rooms.find(r=>r.id===roomId);
  if(roomId&&!room)throw Error('Room no longer exists.');
  const old=room?room.name:locationName(d,index);
  if(old===name)return false;
  const floor=d.levels[index];
  if(room){
    room.name=name;
    room.locked=true;
  }else if(!floor.location){
    d.name=name;
    for(const f of d.factions??[])if(f.site===old)f.site=name;
  }else{
    for(const l of d.levels)if(l.origin===floor.origin)
      l.name=name+(l.name.startsWith(old+' / ')?l.name.slice(old.length):'');
    for(const r of d.rooms)if(d.levels[r.level].origin===floor.origin)r.district=name;
    for(const f of d.factions??[])if(f.site===old&&d.rooms.some(r=>r.id===f.seat&&d.levels[r.level].origin===floor.origin))f.site=name;
  }
  for(const c of d.connections)if(c.link){
    const [a,b]=[c.a,c.b].map(id=>d.rooms.find(r=>r.id===id));
    if(!a||!b)continue;
    const source=a.level<b.level?a:b,entry=source===a?b:a;
    if(room?source===room:floor.location&&d.levels[entry.level].origin===floor.origin)
      c.benefit=(c.passage?passages[c.passage]+' / ':'')+source.name+' / '+locationName(d,entry.level);
  }
  return true;
}

export const passages={
  down:'Stairs down',up:'Stairs up',interior:'Enter interior',
  ladder:'Ladder down',ladderUp:'Ladder up',well:'Large well',
  shaft:'Mineshaft down',shaftUp:'Mineshaft up',rift:'Rift',portal:'Portal'
};

// A location owns a contiguous run of floors. Room IDs stay global so
// editor selections, journals and connections can cross location boundaries.
export function attachLocation(model,roomId,theme,access='down',rooms=8){
  const source=model.rooms.find(r=>r.id===roomId);
  if(!source||!Object.hasOwn(THEMES,theme)||!Object.hasOwn(passages,access))
    throw Error('Choose a room, location and connection.');
  const passage=access;
  const special=!['down','up','interior'].includes(access);
  if(special)access=['rift','portal'].includes(passage)?'interior':passage.endsWith('Up')?'up':'down';
  const d=clone(model),offset=d.levels.length,prefix='site-'+offset+'-';
  const parent=d.levels[source.level].location??d.settings;
  const child=generateDungeon({theme,rooms,levels:1,entrances:1,
    seed:prefix+roomId+'-'+d.seed,condition:d.settings.condition,culture:d.settings.culture,
    palette:d.settings.palette,iconSet:d.settings.iconSet,landscape:parent.landscape,
    innSetting:parent.landscape??parent.innSetting,density:d.settings.density,
    locks:false,secrets:false,clues:false,factions:false});
  if(offset+child.levels.length>24||d.rooms.length+child.rooms.length>150)
    throw Error('This location needs '+child.rooms.length+' rooms and '+child.levels.length+' floors. Maps support 150 rooms and 24 floors.');
  const firstNew=d.rooms.length;
  const entry=prefix+child.entrances[0].roomId;
  for(const l of child.levels)d.levels.push({...l,id:prefix+l.id,index:offset+l.index,
    location:child.settings,origin:offset,name:child.name+(child.levels.length>1?' / '+l.name:'')});
  let number=Math.max(...d.rooms.map(r=>r.number));
  for(const r of child.rooms)d.rooms.push({...r,level:offset+r.level,number:++number,
    id:prefix+r.id,...(r.above?{above:prefix+r.above}:{}),...(r.homeId?{homeId:prefix+r.homeId}:{}),siteTheme:theme,district:child.name});
  for(const c of child.connections)d.connections.push({...c,id:prefix+c.id,a:prefix+c.a,b:prefix+c.b,
    ...(c.level!=null?{level:c.level+offset}:{})});
  // Walled grounds and interiors retain their gateway. A descent lands
  // inside its first room without cutting another tunnel to the map edge.
  if(passage==='interior'||child.levels[0].enclosure)
    for(const e of child.entrances)d.entrances.push({...e,id:prefix+e.id,roomId:prefix+e.roomId,level:offset});
  d.connections.push({id:prefix+'link',kind:'stairs',required:true,link:access,
    ...(special?{access:passage.replace(/Up$/,''),passage}:{}),
    a:access==='down'?entry:roomId,b:access==='down'?roomId:entry,
    benefit:(special?passages[passage]+' / ':'')+source.name+' / '+child.name});
  if(special){
    const plan=stairPlan(d);
    for(const id of [roomId,entry])if(!plan.get(id)?.some(s=>s.connection===prefix+'link'))
      throw Error('No clear landing in '+d.rooms.find(r=>r.id===id).name+'. Free some floor space or choose another room.');
  }
  indexRooms(d,d.rooms.slice(firstNew));
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw Error(d.validation.errors[0]);
  return {model:d,entry};
}
