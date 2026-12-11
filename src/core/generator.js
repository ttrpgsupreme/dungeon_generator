import {rng,key,neighbors,clone} from './random.js';
import {THEMES,CONDITIONS,PALETTES} from '../content/themes.js';
import {roomCells,route,doorAt} from './geometry.js';
import {validateDungeon} from './validation.js';

export const VERSION='0.1.0';
export const DEFAULT_SETTINGS={seed:'840291',theme:'monastery',condition:'overgrown',culture:'Dwarven',rooms:20,levels:1,entrances:2,complexity:'labyrinth',palette:'parchment',density:65,clues:true,factions:true};
export function normalizeSettings(input={}) {
  const s={...DEFAULT_SETTINGS,...input};
  const bounded=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):fallback;
  s.seed=String(s.seed).trim().slice(0,120)||'840291';
  s.rooms=bounded(s.rooms,5,150,20); s.levels=bounded(s.levels,1,Math.min(3,Math.floor(s.rooms/5)),1);
  s.entrances=bounded(s.entrances,1,3,2); s.density=bounded(s.density,10,100,65);
  if (!THEMES[s.theme]) s.theme='monastery';
  if (!CONDITIONS[s.condition]) s.condition='abandoned';
  if (!PALETTES[s.palette]) s.palette='parchment';
  if (!['simple','branching','labyrinth'].includes(s.complexity)) s.complexity='labyrinth';
  s.culture=String(s.culture).slice(0,80); s.clues=Boolean(s.clues);s.factions=Boolean(s.factions);
  return s;
}

function populateRoom(dungeon,room,revision=0) {
  const random=rng(`${dungeon.seed}/content/${room.id}/${revision}`),theme=THEMES[dungeon.settings.theme];
  const template=theme.rooms[room.templateIndex];
  const condition=CONDITIONS[dungeon.settings.condition];
  room.name=`${random.pick(['Silent','Forgotten','Cracked','Hollow','Veiled','Faded','Echoing','Sunken'])} ${template[0]}`;
  room.zone=template[1]; room.purpose=template[0];room.revision=revision;
  room.description=`${room.name}. ${condition.detail} ${condition.sensory}`;
  room.discovery=random.pick([
    'A worn relief records the original builders’ promise. Its final name has been carefully scraped away.',
    'Fresh tracks cross older dust. Someone returns here often and takes pains to leave no light.',
    'A small offering rests on a clean patch of stone. The inhabitants still observe an older custom.',
    'A map scratched beneath a loose slab hints at a second way through the complex.',
    'A damaged ledger records an exchange of supplies with a rival group. The arrangement may still hold.']);
  room.feature=random.pick([
    {name:'Resonant stone',action:'Strike the marked stone',effect:'A signal carries into adjacent chambers. The nearest faction sends a cautious scout.'},
    {name:'Counterweighted niche',action:'Replace the missing weight',effect:'An old cache opens. Removing its contents without a replacement rings a distant bell.'},
    {name:'Old ward',action:'Restore the broken inscription',effect:'The occupants offer safe passage, but insist that a rival’s emblem be removed elsewhere.'},
    {name:'Sealed supply recess',action:'Unbar the recess',effect:'Useful tools are recovered; noise alerts the inhabitants of the closest occupied room.'},
    {name:'Whispering memorial',action:'Speak a name from the wall',effect:'A memory reveals a route to the next level, or a forgotten surface exit on the lowest floor.'}]);
  furnishRoom(dungeon,room,[...template[2],...condition.assets],random);
}

function furnishRoom(dungeon,room,objects,random) {
  const reserved=new Set([key(room.cx,room.cy)]);
  const paths=[...dungeon.connections.filter(c=>c.path&&(c.a===room.id||c.b===room.id)).map(c=>c.path),...dungeon.entrances.filter(e=>e.roomId===room.id).map(e=>e.path)];
  for (const path of paths) for (const p of path) {reserved.add(key(...p));for(const q of neighbors(...p))reserved.add(key(...q));}
  const cellSet=new Set(room.cells.map(p=>key(...p)));
  const candidates=random.shuffle(room.cells.filter(([x,y])=>!reserved.has(key(x,y)) && neighbors(x,y).every(p=>cellSet.has(key(...p)))));
  room.assets=[];
  const count=Math.max(1,Math.round(objects.length*dungeon.settings.density/65));
  for(let i=0;i<count && candidates.length;i++) {
    const type=objects[i%objects.length];
    // Storage and beds favor perimeter positions; ceremonial objects favor the center.
    candidates.sort((a,b)=>{
      const dist=p=>Math.abs(p[0]-room.cx)+Math.abs(p[1]-room.cy);
      return ['bed','bookshelf','crate','barrel'].includes(type)?dist(b)-dist(a):dist(a)-dist(b);
    });
    const [x,y]=candidates.shift();
    room.assets.push({id:`${room.id}-asset-${i}`,type,x:x+.5,y:y+.5,rotation:random.pick([0,90,180,270]),scale:1,variant:random.int(0,2)});
    for(let j=candidates.length-1;j>=0;j--)if(Math.abs(candidates[j][0]-x)+Math.abs(candidates[j][1]-y)<2)candidates.splice(j,1);
  }
}

function buildLevel(dungeon,index,count,offset) {
  const random=rng(`${dungeon.seed}/geometry/${index}`),theme=THEMES[dungeon.settings.theme];
  const cols=Math.ceil(Math.sqrt(count*1.25)),rows=Math.ceil(count/cols),width=cols*14+6,height=rows*14+6;
  const level={id:`level-${index}`,index,name:`${['Upper','Lower','Deep'][index]} ${theme.natural?'Hollows':'Halls'}`,width,height};
  dungeon.levels.push(level);
  const slots=random.shuffle(Array.from({length:cols*rows},(_,i)=>i)).slice(0,count).sort((a,b)=>a-b);
  const rooms=slots.map((slot,i)=>{
    const cx=10+(slot%cols)*14+random.int(-1,1),cy=10+Math.floor(slot/cols)*14+random.int(-1,1);
    const w=random.int(5,9),h=random.int(5,9);
    const room={id:`room-${offset+i+1}`,number:offset+i+1,level:index,cx,cy,w,h,x:cx-Math.floor(w/2),y:cy-Math.floor(h/2),shape:theme.natural?'cave':random.pick(['rectangle','rectangle','octagon','round']),contour:random()*6.28,templateIndex:Math.floor(i*theme.rooms.length/count)%theme.rooms.length,locked:false};
    room.cells=roomCells(room);return room;
  });
  dungeon.rooms.push(...rooms);
  const owners=new Map(),halos=new Map();
  for(const room of rooms)for(const p of room.cells){owners.set(key(...p),room.id);for(const q of [p,...neighbors(...p)]){const id=key(...q);if(!halos.has(id))halos.set(id,new Set());halos.get(id).add(room.id);}}
  const pairs=[];
  for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++)pairs.push({a:rooms[i],b:rooms[j],distance:Math.abs(rooms[i].cx-rooms[j].cx)+Math.abs(rooms[i].cy-rooms[j].cy)+random()*.5});
  pairs.sort((a,b)=>a.distance-b.distance);
  const parents=new Map(rooms.map(r=>[r.id,r.id]));
  const find=id=>{while(parents.get(id)!==id)id=parents.get(id);return id;};
  const selected=[],used=new Set();
  for(const pair of pairs){const a=find(pair.a.id),b=find(pair.b.id);if(a!==b){parents.set(a,b);selected.push({...pair,required:true});used.add(`${pair.a.id}/${pair.b.id}`);}}
  const target=Math.round(count*({simple:.1,branching:.22,labyrinth:.4}[dungeon.settings.complexity]));
  for(const pair of pairs){if(selected.length>=count-1+target)break;if(!used.has(`${pair.a.id}/${pair.b.id}`))selected.push({...pair,required:false});}
  const existing=new Set();
  for(const [i,pair] of selected.entries()){
    const blocked=new Set([...halos].filter(([,ids])=>[...ids].some(id=>id!==pair.a.id&&id!==pair.b.id)).map(([id])=>id));
    const path=route([pair.a.cx,pair.a.cy],[pair.b.cx,pair.b.cy],width,height,blocked,existing);
    const doors=[];
    for(let p=1;p<path.length;p++){
      const from=owners.get(key(...path[p-1])),to=owners.get(key(...path[p]));
      if(from!==to && (from||to))doors.push(doorAt(path[p-1],path[p]));
    }
    const kind=pair.required?'passage':(i%3===0?'secret':i%3===1?'locked':'shortcut');
    dungeon.connections.push({id:`passage-${index}-${i}`,a:pair.a.id,b:pair.b.id,level:index,kind,required:pair.required,path,doors,
      benefit:kind==='secret'?'Concealed approach: bypass the defended main route.':kind==='locked'?'Quiet route: obtain a key or negotiate access.':kind==='shortcut'?'Fast route: exposed to patrols, but shortens the return journey.':'Broad approach: readable landmarks and signs of regular use.'});
    for(const p of path)if(!owners.has(key(...p)))existing.add(key(...p));
  }
  if(index===0){
    const entryRooms=[...rooms].sort((a,b)=>a.cx-b.cx||a.cy-b.cy);
    const choices=[entryRooms[0],entryRooms.at(-1),[...rooms].sort((a,b)=>a.cy-b.cy)[0]];
    for(let i=0;i<dungeon.settings.entrances;i++){
      const room=choices[i],end=i===0?[0,room.cy]:i===1?[width-1,room.cy]:[room.cx,0];
      const blocked=new Set([...halos].filter(([,ids])=>[...ids].some(id=>id!==room.id)).map(([id])=>id));
      const path=route([room.cx,room.cy],end,width,height,blocked,existing);
      const opening=i===0?[[0,end[1]],[0,end[1]+1]]:i===1?[[width,end[1]],[width,end[1]+1]]:[[end[0],0],[end[0]+1,0]];
      dungeon.entrances.push({id:`entrance-${i}`,roomId:room.id,level:index,path,opening,name:['Old processional entrance','Forgotten service approach','Collapsed pilgrim stair'][i]});
    }
  }
}

function buildAdventure(dungeon) {
  const random=rng(`${dungeon.seed}/adventure`),theme=THEMES[dungeon.settings.theme],rooms=dungeon.rooms;
  dungeon.history=[{era:'Foundation',event:`${dungeon.settings.culture} builders established a ${theme.name.toLowerCase()} around ${theme.resource}.`},
    {era:'Rupture',event:`${CONDITIONS[dungeon.settings.condition].name} changed the complex. ${theme.truth}`},
    {era:'Reoccupation',event:`New inhabitants contest ${theme.resource}; original room functions remain visible beneath their alterations.`}];
  dungeon.factions=dungeon.settings.factions?theme.factions.map((name,i)=>({id:`faction-${i}`,name,leader:random.pick(['Keeper Veska','Old Halren','Mother Nacre','Foreman Dorr']),goal:i===0?`Protect ${theme.resource}, even at the cost of isolating the lower chambers.`:`Gain control of ${theme.resource} without destroying its usefulness.`,bargain:i===0?'Will trade safe passage for the return of a lost memorial.':'Offers supplies and rumors in return for a route past the defenders.',morale:3,territory:rooms.filter((r,j)=>j%3===i).map(r=>r.id)})):[];
  for(const room of rooms) room.factionId=dungeon.factions.find(f=>f.territory.includes(room.id))?.id??null;
  dungeon.revelations=dungeon.settings.clues?[{id:'truth-1',text:theme.truth,essential:true}]:[];
  const witnesses=[rooms[0],rooms[Math.floor(rooms.length/2)],rooms.at(-1)];
  dungeon.clues=dungeon.settings.clues?witnesses.map((room,i)=>({id:`clue-${i}`,roomId:room.id,revelationId:'truth-1',medium:['Inscription','Physical evidence','Witness testimony'][i],text:[`An unhidden dedication names the founder and describes the original purpose: ${theme.truth}`,`Marks beneath later repairs corroborate the account: ${theme.truth}`,`A wary survivor or lingering echo confirms the motive: ${theme.truth}`][i],checkRequired:false})):[];
  dungeon.environment={id:'waterworks',name:'The old waterworks',state:dungeon.settings.condition==='flooded'?'high':'low',controlRoomId:rooms.find(r=>r.zone==='infrastructure')?.id??rooms.at(-1).id,affectedRoomIds:[]};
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
  for(const room of dungeon.rooms)populateRoom(dungeon,room);
  buildAdventure(dungeon);dungeon.validation=validateDungeon(dungeon);return dungeon;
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
  const text=faction?`${faction.name}: ${random.pick(['a cautious patrol checks a neighboring corridor.','a messenger offers a temporary truce.','supplies are moved deeper into their territory.','the leader requests news of the rival faction.'])}`:'A distant sound travels through the passages. Its source remains uncertain.';
  dungeon.events.unshift({turn:dungeon.turn,text});dungeon.events=dungeon.events.slice(0,50);return text;
}
export class History {
  constructor(model){this.model=clone(model);this.past=[];this.future=[];}
  commit(mutator){const before=clone(this.model);const result=mutator(this.model);if(result===false)return false;this.past.push(before);if(this.past.length>30)this.past.shift();this.future=[];return true;}
  undo(){if(!this.past.length)return false;this.future.push(clone(this.model));this.model=this.past.pop();return true;}
  redo(){if(!this.future.length)return false;this.past.push(clone(this.model));this.model=this.future.pop();return true;}
}
