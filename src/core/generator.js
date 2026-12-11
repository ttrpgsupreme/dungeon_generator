import {assignPurposes} from './purpose.js';
import {furnishRoom} from './furnish.js';
import {evidence,describeRoom} from '../content/keys.js';
import {rng,key,neighbors,clone} from './random.js';
import {THEMES,CONDITIONS,PALETTES} from '../content/themes.js';
import {growFloor,carve} from './growth.js';
import {route,doorAt} from './geometry.js';
import {validateDungeon} from './validation.js';

export const VERSION='0.1.0';
export const DEFAULT_SETTINGS={seed:'840291',theme:'monastery',condition:'overgrown',culture:'Dwarven',rooms:20,levels:1,entrances:2,complexity:'labyrinth',space:'varied',roundness:50,passages:'mixed',secrets:true,locks:true,palette:'ink',iconSet:'atlas',doorStyle:'match',density:65,clues:true,factions:true};
export function normalizeSettings(input={}) {
  const s={...DEFAULT_SETTINGS,...input};
  const bounded=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):fallback;
  s.seed=String(s.seed).trim().slice(0,120)||'840291';
  s.rooms=bounded(s.rooms,5,150,20); s.levels=bounded(s.levels,1,Math.min(3,Math.floor(s.rooms/5)),1);
  s.entrances=bounded(s.entrances,1,3,2); s.density=bounded(s.density,10,100,65);
  if (!Object.hasOwn(THEMES,s.theme)) s.theme='monastery';
  if (!Object.hasOwn(CONDITIONS,s.condition)) s.condition='abandoned';
  if (!PALETTES[s.palette]) s.palette='parchment';
  if (!['simple','branching','labyrinth'].includes(s.complexity)) s.complexity='labyrinth';
  s.roundness=bounded(s.roundness,0,100,50);
  if(!['tight','varied','open'].includes(s.space))s.space='varied';
  if(!['direct','mixed','winding'].includes(s.passages))s.passages='mixed';
  s.secrets=Boolean(s.secrets);s.locks=Boolean(s.locks);
  s.culture=String(s.culture).slice(0,80); s.clues=Boolean(s.clues);s.factions=Boolean(s.factions);
  return s;
}

function populateRoom(dungeon,room,revision=0) {
  const random=rng(`${dungeon.seed}/content/${room.id}/${revision}`),theme=THEMES[dungeon.settings.theme];
  const template=theme.rooms[room.templateIndex];
  // Only repeated spaces need a qualifier. Use a real location instead of
  // implying damage or neglect in an otherwise occupied building.
  const same=dungeon.rooms.filter(r=>r.level===room.level&&r.templateIndex===room.templateIndex);
  const floor=dungeon.levels[room.level];
  const direction=Math.abs(room.cx-floor.width/2)>Math.abs(room.cy-floor.height/2)?
    (room.cx<floor.width/2?'West':'East'):(room.cy<floor.height/2?'North':'South');
  room.name=same.length>1?direction+' '+template[0]+' '+(same.indexOf(room)+1):template[0];
  room.zone=template[1]; room.purpose=template[0];room.revision=revision;
  describeRoom(dungeon,room,random);
  furnishRoom(dungeon,room,random);
}

function buildLevel(dungeon,index,count,offset) {
  const random=rng(`${dungeon.seed}/geometry/${index}`),theme=THEMES[dungeon.settings.theme];
  const {rooms,edges:selected}=growFloor(dungeon.settings,theme,index,count);
  const left=Math.min(...rooms.map(r=>r.cx-(r.w-1)/2))-4;
  const top=Math.min(...rooms.map(r=>r.cy-(r.h-1)/2))-4;
  rooms.sort((a,b)=>a.cy-b.cy||a.cx-b.cx);
  rooms.forEach((r,i)=>{
    r.number=offset+i+1;r.id='room-'+r.number;
    r.cx-=left;r.cy-=top;r.x=r.cx-(r.w-1)/2;r.y=r.cy-(r.h-1)/2;
    r.cells=r.cells.map(([x,y])=>[x+r.cx,y+r.cy]);
  });
  const width=Math.max(...rooms.map(r=>r.x+r.w))+4,height=Math.max(...rooms.map(r=>r.y+r.h))+4;
  dungeon.levels.push({id:'level-'+index,index,name:['Upper','Lower','Deep'][index]+(theme.natural?' Hollows':' Halls'),width,height});
  dungeon.rooms.push(...rooms);
  const owners=new Map(),halos=new Map();
  for(const room of rooms)for(const p of room.cells){owners.set(key(...p),room.id);for(const q of [p,...neighbors(...p)]){const id=key(...q);if(!halos.has(id))halos.set(id,new Set());halos.get(id).add(room.id);}}
  const pairs=[];
  for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++)pairs.push({a:rooms[i],b:rooms[j],distance:Math.abs(rooms[i].cx-rooms[j].cx)+Math.abs(rooms[i].cy-rooms[j].cy)+random()*.5});
  pairs.sort((a,b)=>a.distance-b.distance);
  const used=new Set(selected.map(({a,b})=>[a.id,b.id].sort().join('/')));
  const target=Math.round(count*({simple:.1,branching:.22,labyrinth:.4}[dungeon.settings.complexity]));
  for(const pair of pairs){if(selected.length>=count-1+target)break;if(!used.has([pair.a.id,pair.b.id].sort().join('/')))selected.push({...pair,required:false});}
  const existing=new Set();
  for(const [i,pair] of selected.entries()){
    const blocked=new Set([...halos].filter(([,ids])=>[...ids].some(id=>id!==pair.a.id&&id!==pair.b.id)).map(([id])=>id));
    const stream=rng(dungeon.seed+'/passage/'+index+'/'+i);
    const mode=dungeon.settings.passages;
    const curved=mode==='winding'||(mode==='mixed'&&(theme.natural||stream()<(theme.profile==='keep'?.48:.81)));
    const arc=curved?{amplitude:(stream()<.5?-1:1)*(1.2+stream()*2.9),waves:stream()<.28?2:1}:null;
    const path=route([pair.a.cx,pair.a.cy],[pair.b.cx,pair.b.cy],width,height,blocked,existing,arc);
    const doors=[];
    for(let p=1;p<path.length;p++){
      const from=owners.get(key(...path[p-1])),to=owners.get(key(...path[p]));
      if(from!==to && (from||to))doors.push(doorAt(path[p-1],path[p]));
    }
    // Let natural tunnels swell between narrow mouths. Never widen beside
    // a chamber, which would bypass the corresponding door cut.
    const shoulders=[];
    if(curved){
      for(const p of path){
        if(halos.has(key(...p)))continue;
        for(const [x,y] of neighbors(...p)){
          if(x>0&&y>0&&x<width-1&&y<height-1&&!halos.has(key(x,y))&&(theme.natural?stream()<.78:(x>p[0]||y>p[1])))shoulders.push([x,y]);
        }
      }
    }
    const kind=pair.required?'passage':(i%3===0&&dungeon.settings.secrets?'secret':i%3===1&&dungeon.settings.locks?'locked':'shortcut');
    dungeon.connections.push({id:`passage-${index}-${i}`,a:pair.a.id,b:pair.b.id,level:index,kind,required:pair.required,path,doors,shoulders,
      benefit:kind==='secret'?'Concealed approach: bypass the defended main route.':kind==='locked'?'Quiet route: obtain a key or negotiate access.':kind==='shortcut'?'Fast route: exposed to patrols, but shortens the return journey.':'Broad approach: readable landmarks and signs of regular use.'});
    for(const p of path)if(!owners.has(key(...p)))existing.add(key(...p));
  }
  if(index===0){
    const entryRooms=[...rooms].sort((a,b)=>a.cx-b.cx||a.cy-b.cy);
    const choices=[entryRooms[0],entryRooms.at(-1),rooms.find(r=>r!==entryRooms[0]&&r!==entryRooms.at(-1))];
    for(let i=0;i<dungeon.settings.entrances;i++){
      const room=choices[i],end=i===0?[0,room.cy]:i===1?[width-1,room.cy]:[room.cx,0];
      const blocked=new Set([...halos].filter(([,ids])=>[...ids].some(id=>id!==room.id)).map(([id])=>id));
      const path=route([room.cx,room.cy],end,width,height,blocked,existing);
      const opening=i===0?[[0,end[1]],[0,end[1]+1]]:i===1?[[width,end[1]],[width,end[1]+1]]:[[end[0],0],[end[0]+1,0]];
      dungeon.entrances.push({id:`entrance-${i}`,roomId:room.id,level:index,path,opening,name:(theme.natural?['Cave mouth','Side fissure','Upper sinkhole']:['Main entrance','Service entrance','Upper stair'])[i]});
    }
  }
}

function buildAdventure(dungeon) {
  const random=rng(`${dungeon.seed}/adventure`),theme=THEMES[dungeon.settings.theme],rooms=dungeon.rooms;
  dungeon.history=[{era:'Foundation',event:theme.natural?`The earliest explorers of these ${theme.name.toLowerCase()} sought ${theme.resource}.`:`${dungeon.settings.culture} builders established this ${theme.name.toLowerCase()} around ${theme.resource}.`},
    {era:'Rupture',event:`${CONDITIONS[dungeon.settings.condition].detail} ${theme.truth}`},
    {era:'Present day',event:dungeon.settings.factions?`Rival groups contest ${theme.resource}.`:CONDITIONS[dungeon.settings.condition].sensory}];
  dungeon.factions=dungeon.settings.factions?theme.factions.map((name,i)=>({id:`faction-${i}`,name,leader:random.pick(['Keeper Veska','Old Halren','Mother Nacre','Foreman Dorr']),goal:i===0?`Protect ${theme.resource}, even at the cost of isolating the lower chambers.`:`Gain control of ${theme.resource} without destroying its usefulness.`,bargain:i===0?'Will trade safe passage for the return of a lost memorial.':'Offers supplies and rumors in return for a route past the defenders.',morale:3,territory:rooms.filter((r,j)=>j%3===i).map(r=>r.id)})):[];
  for(const room of rooms) room.factionId=dungeon.factions.find(f=>f.territory.includes(room.id))?.id??null;
  dungeon.revelations=dungeon.settings.clues?[{id:'truth-1',text:theme.truth,essential:true}]:[];
  const witnesses=random.shuffle(rooms).slice(0,3);
  dungeon.clues=dungeon.settings.clues?witnesses.map((room,i)=>({id:`clue-${i}`,roomId:room.id,revelationId:'truth-1',medium:['Inscription','Physical evidence','Witness testimony'][i],text:(theme.evidence??evidence[dungeon.settings.theme])[i],checkRequired:false})):[];
  dungeon.environment={id:'waterworks',name:'The old waterworks',state:dungeon.settings.condition==='flooded'?'high':'low',controlRoomId:rooms.find(r=>theme.rooms[r.templateIndex][1]==='infrastructure')?.id??rooms.at(-1).id,affectedRoomIds:[]};
  // Water follows the physical graph from its control room instead of isolated random patches.
  const queue=[dungeon.environment.controlRoomId],seen=new Set();
  while(queue.length && seen.size<Math.max(2,Math.floor(rooms.length/4))){const id=queue.shift();if(seen.has(id))continue;seen.add(id);for(const c of dungeon.connections.filter(c=>c.kind!=='stairs'&&(c.a===id||c.b===id)))queue.push(c.a===id?c.b:c.a);}
  dungeon.environment.affectedRoomIds=[...seen];
  dungeon.turn=0;dungeon.events=[];
}

export function generateDungeon(input={}) {
  const settings=normalizeSettings(input),random=rng(`${settings.seed}/identity`),theme=THEMES[settings.theme];
  const dungeon={schemaVersion:1,generatorVersion:VERSION,id:`dungeon-${settings.seed.replace(/[^a-z0-9_-]/gi,'-')}`,seed:settings.seed,name:random.pick(theme.names),settings,levels:[],rooms:[],connections:[],entrances:[],illustrationRevision:0};
  let offset=0;
  for(let i=0;i<settings.levels;i++){const count=Math.floor(settings.rooms/settings.levels)+(i<settings.rooms%settings.levels?1:0);buildLevel(dungeon,i,count,offset);offset+=count;}
  for(let l=0;l<settings.levels-1;l++){
    const upper=dungeon.rooms.filter(r=>r.level===l),lower=dungeon.rooms.filter(r=>r.level===l+1);
    for(let i=0;i<2;i++){const a=upper[i===0?1:upper.length-2],b=lower[i===0?1:lower.length-2];dungeon.connections.push({id:`stairs-${l}-${i}`,a:a.id,b:b.id,kind:'stairs',required:true,benefit:i===0?'Broad public stair.':'Secondary maintenance stair: an alternative vertical approach.'});}
  }
  assignPurposes(dungeon);
  buildAdventure(dungeon);
  for(const room of dungeon.rooms)populateRoom(dungeon,room);
  dungeon.validation=validateDungeon(dungeon);return dungeon;
}

export function regenerateRoom(dungeon,roomId) {
  const room=dungeon.rooms.find(r=>r.id===roomId);if(!room||room.locked)return false;
  populateRoom(dungeon,room,(room.revision??0)+1);dungeon.validation=validateDungeon(dungeon);return true;
}
export function regenerateContents(dungeon) {for(const room of dungeon.rooms)regenerateRoom(dungeon,room.id);return dungeon;}
export function toggleWater(dungeon) {
  dungeon.environment.state=dungeon.environment.state==='high'?'low':'high';
  const high=dungeon.environment.state==='high';
  dungeon.events.unshift({turn:dungeon.turn,text:high?'The sluice closes. Water rises through connected chambers; the wet route becomes difficult.':'The sluice opens. Lower rooms drain, opening a dry approach; inhabitants can now use it too.'});
  dungeon.events=dungeon.events.slice(0,50);
}
export function advanceTurn(dungeon) {
  dungeon.turn++;const random=rng(`${dungeon.seed}/turn/${dungeon.turn}`),faction=random.pick(dungeon.factions);
  const state=CONDITIONS[dungeon.settings.condition];
  const text=dungeon.turn%3===0&&state.event?state.event:faction?`${faction.name}: ${random.pick(['a cautious patrol checks a neighboring corridor.','a messenger offers a temporary truce.','supplies are moved deeper into their territory.','the leader requests news of the rival faction.'])}`:'A distant sound travels through the passages. Its source remains uncertain.';
  dungeon.events.unshift({turn:dungeon.turn,text});dungeon.events=dungeon.events.slice(0,50);return text;
}
export class History {
  constructor(model){this.model=clone(model);this.past=[];this.future=[];}
  commit(mutator){const before=clone(this.model);const result=mutator(this.model);if(result===false)return false;this.past.push(before);if(this.past.length>30)this.past.shift();this.future=[];return true;}
  undo(){if(!this.past.length)return false;this.future.push(clone(this.model));this.model=this.past.pop();return true;}
  redo(){if(!this.future.length)return false;this.past.push(clone(this.model));this.model=this.future.pop();return true;}
}

// Work on a private copy. Routes keep their centre lines, so adjacent keys,
// stairs and furniture do not move when a chamber is reshaped.
export function editRoom(model,id,change){
  const d=clone(model),r=d.rooms.find(room=>room.id===id);
  if(!r)throw new Error('Select a room first.');
  const templates=THEMES[d.settings.theme].rooms;
  const index=Number(change.templateIndex??r.templateIndex);
  if(!Number.isInteger(index)||!templates[index])throw new Error('Unknown room purpose.');
  const w=Number(change.w??r.w),h=Number(change.h??r.h);
  const shape=change.shape??'keep';
  if(!['keep','rectangle','round','cross','cave'].includes(shape))throw new Error('Unknown room shape.');
  const reshape=w!==r.w||h!==r.h||shape!=='keep';
  if(reshape){
    if(![w,h].every(n=>Number.isInteger(n)&&n>=5&&n<=15&&n%2===1)||w*h>200)
      throw new Error('Use odd widths and heights from 5 to 15, up to 200 squares.');
    const floor=d.levels[r.level],old=clone(r);
    r.x=r.cx-(w-1)/2;r.y=r.cy-(h-1)/2;r.w=w;r.h=h;
    if(r.x<1||r.y<1||r.x+w>=floor.width||r.y+h>=floor.height)throw new Error('This size reaches the edge of the map. Try a smaller room.');
    if(shape==='keep'){
      // Resample the original row spans so an asymmetric alcove stays on
      // the same side. Every span still includes the centre column.
      r.cells=[];
      for(let y=0;y<h;y++){
        const source=old.y+Math.round(y*(old.h-1)/(h-1));
        const row=old.cells.filter(p=>p[1]===source).map(p=>p[0]-old.cx);
        const k=(w-1)/(old.w-1);
        const left=Math.round(Math.min(0,...row)*k),right=Math.round(Math.max(0,...row)*k);
        for(let x=left;x<=right;x++)r.cells.push([r.cx+x,r.y+y]);
      }
    }else{
      carve(r,rng(d.seed+'/edit/'+id),shape==='cave',false,r.corner??50,shape);
      r.cells=r.cells.map(([x,y])=>[x+r.cx,y+r.cy]);
    }
    const near=new Set(),owners=new Map();
    for(const p of r.cells)for(const q of [p,...neighbors(...p)])near.add(key(...q));
    for(const room of d.rooms.filter(room=>room.level===r.level))for(const p of room.cells){
      if(room!==r&&near.has(key(...p)))throw new Error('Too close to room '+room.number+'. Reduce the width or height.');
      owners.set(key(...p),room.id);
    }
    for(const c of [...d.connections,...d.entrances]){
      if(c.level!==r.level||!c.path)continue;
      if(![c.a,c.b,c.roomId].includes(id)){
        if([...c.path,...(c.shoulders??[])].some(p=>near.has(key(...p))))throw new Error('That outline touches another passage. Try a smaller size or a different shape.');
        continue;
      }
      if(c.roomId)continue;
      c.shoulders=(c.shoulders??[]).filter(p=>!near.has(key(...p)));
      c.doors=[];
      for(let i=1;i<c.path.length;i++){
        const a=c.path[i-1],b=c.path[i];
        if(owners.get(key(...a))!==owners.get(key(...b)))c.doors.push(doorAt(a,b));
      }
      if(c.doors.length>10)throw new Error('This outline crosses a passage too many times.');
    }
  }
  const density=Number(change.density??r.density??d.settings.density);
  if(!Number.isFinite(density)||density<10||density>100)throw new Error('Invalid furnishing density.');
  const refurnish=reshape||density!==(r.density??d.settings.density);
  r.density=density;
  if(r.templateIndex!==index){
    const {name,description,discovery}=r;
    r.templateIndex=index;populateRoom(d,r,r.revision);
    if(r.locked)Object.assign(r,{name,description,discovery});
  }else if(refurnish){
    furnishRoom(d,r,rng(d.seed+'/furniture/'+r.id+'/'+r.revision));
  }
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw new Error(d.validation.errors[0]);
  return d;
}
