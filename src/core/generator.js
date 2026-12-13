import {widen} from './passage-width.js';
import {placeLandmarks} from '../content/landmarks.js';
import {riverMode,splitBanks,spanRoute,nearRift} from './rift.js';
import {forms,formFor} from '../content/forms.js';
import {approachPlan} from './approach.js';
import {architecture} from '../content/architecture.js';
import {assignPurposes,plannedName} from './purpose.js';
import {furnishRoom} from './furnish.js';
import {evidence,describeRoom} from '../content/keys.js';
import {rng,key,neighbors,clone} from './random.js';
import {THEMES,CONDITIONS,PALETTES} from '../content/themes.js';
import {growFloor,carve,shapeFloor,keepOutline} from './growth.js';
import {route,doorAt} from './geometry.js';
import {validateDungeon} from './validation.js';

export const VERSION='0.1.0';
export const DEFAULT_SETTINGS={seed:'840291',theme:'monastery',condition:'overgrown',culture:'Dwarven',rooms:20,levels:1,entrances:2,complexity:'labyrinth',space:'varied',roundness:50,defences:'auto',passages:'mixed',secrets:true,locks:true,palette:'ink',iconSet:'atlas',doorStyle:'match',density:65,clues:true,factions:true};
export function normalizeSettings(input={}) {
  const s={...DEFAULT_SETTINGS,...input};
  const bounded=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):fallback;
  s.seed=String(s.seed).trim().slice(0,120)||'840291';
  s.rooms=bounded(s.rooms,5,150,20); s.levels=bounded(s.levels,1,Math.min(3,Math.floor(s.rooms/5)),1);
  s.entrances=bounded(s.entrances,1,3,2); s.density=bounded(s.density,10,100,65);
  if (!Object.hasOwn(THEMES,s.theme)) s.theme='monastery';
  if(!forms[s.theme].some(([name])=>name===s.planForm))s.planForm='auto';
  if (!Object.hasOwn(CONDITIONS,s.condition)) s.condition='abandoned';
  if (!PALETTES[s.palette]) s.palette='parchment';
  if (!['simple','branching','labyrinth'].includes(s.complexity)) s.complexity='labyrinth';
  if(!['auto','square','round','octagon'].includes(s.keepShape))s.keepShape='auto';
  if(!['auto','on','off','through','outside'].includes(s.river))s.river='auto';
  if(!['auto','curtain','palisade'].includes(s.defences))s.defences='auto';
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
  if(room.purpose!==template[0])delete room.extraFeatures;
  // Only repeated spaces need a qualifier. Use a real location instead of
  // implying damage or neglect in an otherwise occupied building.
  const same=dungeon.rooms.filter(r=>r.level===room.level&&r.templateIndex===room.templateIndex);
  const floor=dungeon.levels[room.level];
  const direction=Math.abs(room.cx-floor.width/2)>Math.abs(room.cy-floor.height/2)?
    (room.cx<floor.width/2?'West':'East'):(room.cy<floor.height/2?'North':'South');
  room.name=same.length>1?direction+' '+template[0]+' '+(same.indexOf(room)+1):template[0];
  room.zone=template[1]; room.purpose=template[0];room.revision=revision;
  furnishRoom(dungeon,room,random);
  describeRoom(dungeon,room,random);
}

export function fortification(site,choice){
  if(site!=='castle'&&site!=='watch')return null;
  return ['curtain','palisade'].includes(choice)?choice:site==='castle'?'curtain':'palisade';
}

function buildLevel(dungeon,index,count,offset) {
  const random=rng(`${dungeon.seed}/geometry/${index}`),theme=THEMES[dungeon.settings.theme];
  const {rooms,edges:selected,dense}=growFloor(dungeon.settings,theme,index,count);
  const margin=index?4:rooms.some(r=>r.structure==='keep')?15:['castle','watch'].includes(dungeon.settings.theme)?8:10;
  const rift=splitBanks(dungeon.settings,index,rooms,selected,margin);
  const west=Math.min(...rooms.map(r=>r.cx-(r.w-1)/2))-margin;
  const extent=Math.max(...rooms.map(r=>r.cx+(r.w+1)/2))+margin-west;
  const water=riverMode(dungeon.settings,index);
  const riverBank=!rift&&water&&extent<=280?20:0;
  const left=west-riverBank;
  const top=Math.min(...rooms.map(r=>r.cy-(r.h-1)/2))-margin;
  rooms.sort((a,b)=>a.cy-b.cy||a.cx-b.cx);
  rooms.forEach((r,i)=>{
    r.number=offset+i+1;r.id='room-'+r.number;
    r.cx-=left;r.cy-=top;r.x=r.cx-(r.w-1)/2;r.y=r.cy-(r.h-1)/2;
  });
  const width=Math.max(...rooms.map(r=>r.x+r.w))+margin,height=Math.max(...rooms.map(r=>r.y+r.h))+margin;
  dungeon.levels.push({...(riverBank?{riverBank}:{}),...(rift?{rift}:{}),planForm:formFor(dungeon.settings,index).name,...(dense?{compact:true}:{}),id:'level-'+index,index,name:['Upper','Lower','Deep'][index]+(theme.natural?' Hollows':' Halls'),width,height});
  if(rooms.some(r=>r.structure==='keep')){
    dungeon.levels[index].keepShape=keepOutline(dungeon.settings);
  }
  const {theme:site,defences}=dungeon.settings;
  const enclosure=index===0&&fortification(site,defences);
  if(enclosure)Object.assign(dungeon.levels[index],{enclosure,name:site==='castle'?'Castle grounds':'Outpost grounds'});
  dungeon.rooms.push(...rooms);
  const pairs=[];
  for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++){
    const a=rooms[i],b=rooms[j],dx=Math.abs(a.cx-b.cx),dy=Math.abs(a.cy-b.cy);
    // Prefer links across one shared bay. A room two bays along the
    // same axis is a poor shortcut if it requires bypassing a third room.
    let distance=dx+dy+random()*.5;
    if(dense){
      const xGap=dx-(a.w+b.w)/2,yGap=dy-(a.h+b.h)/2;
      distance=Math.max(0,xGap)+Math.max(0,yGap)+random()*1.4;
      if(xGap>=0&&yGap>=0)distance+=4;
    }else if(site==='tower'){
      distance=Math.hypot(dx,dy)+random()*1.5;
      if(a.structure==='rotunda'||b.structure==='rotunda')distance+=100;
    }
    pairs.push({a,b,distance});
  }
  pairs.sort((a,b)=>a.distance-b.distance);
  const used=new Set(selected.map(({a,b})=>[a.id,b.id].sort().join('/')));
  const target=Math.round(count*({simple:.1,branching:.22,labyrinth:.4}[dungeon.settings.complexity]));
  for(const pair of pairs){if(selected.length>=count-1+target)break;if(!used.has([pair.a.id,pair.b.id].sort().join('/')))selected.push({...pair,required:false});}
  for(const [i,pair] of selected.entries()){
    const kind=pair.required?'passage':(i%3===0&&dungeon.settings.secrets?'secret':i%3===1&&dungeon.settings.locks?'locked':'shortcut');
    dungeon.connections.push({id:`passage-${index}-${i}`,a:pair.a.id,b:pair.b.id,level:index,kind,...(enclosure?{outdoor:true}:{}),required:pair.required,
      benefit:enclosure&&kind==='passage'?'Open yard. Tracks and sight lines connect the buildings.':kind==='secret'?'Concealed approach: bypass the defended main route.':kind==='locked'?'Quiet route: obtain a key or negotiate access.':kind==='shortcut'?'Fast route: exposed to patrols, but shortens the return journey.':'Broad approach: readable landmarks and signs of regular use.'});
  }
  if(index===0){
    const entryRooms=[...rooms].sort((a,b)=>a.cx-b.cx||a.cy-b.cy);
    const main=rooms.find(r=>r.plannedRole===0)??entryRooms[0];
    // Keep secondary doors on exposed walls, with a preference for working
    // rooms. A vault or private suite should not become a public back door.
    const candidates=entryRooms.filter(r=>r!==main&&r.plannedRole!==1);
    function access(r){
      if(enclosure)return 0;
      const name=plannedName(site,r);
      if(/vault|private|treasury|reliquary|family|solitary|royal|sanctum|quarantine|study|restricted|oracle/i.test(name))return -1000;
      return /kitchen|store|guard|supply|loading|dock|workshop|washhouse|stables|pantry|escape|receiving|haulage|pump|vent|inspection/i.test(name)?9:0;
    }
    const service=candidates.slice().reverse().sort((a,b)=>b.cx+access(b)-a.cx-access(a))[0];
    const north=rooms.filter(r=>r!==service&&candidates.includes(r)).sort((a,b)=>a.y-access(a)-b.y+access(b))[0];
    const choices=[main,service,north];
    for(const room of choices.slice(0,dungeon.settings.entrances))dungeon.entrances.push({roomId:room.id});
  }
}

// Each turret leaves the rotunda through its own opening. A conventional
// shortest path from centre to centre can send two spokes through one door.
function spoke(a,b){
  const axis=Math.abs(a.cx-b.cx)>Math.abs(a.cy-b.cy)?0:1;
  const cross=1-axis,point=[a.cx,a.cy],end=[b.cx,b.cy],path=[[...point]];
  function walk(i,target){
    while(point[i]!==target){
      point[i]+=Math.sign(target-point[i]);
      path.push([...point]);
    }
  }
  const shift=end[cross]-point[cross];
  const offset=Math.min(Math.abs(shift),Math.floor(a.w*.36));
  walk(cross,point[cross]+Math.sign(shift)*offset);
  walk(axis,end[axis]);
  walk(cross,end[cross]);
  return path;
}

// Architectural decisions need the assigned uses and traffic graph. Route only
// after carving so doors and shoulders follow the final outlines.
function routeLevel(dungeon,level){
  const {index,width,height,enclosure}=level;
  const theme=THEMES[dungeon.settings.theme],style=architecture(dungeon.settings.theme);
  const rooms=dungeon.rooms.filter(r=>r.level===index);
  shapeFloor(rooms,theme,dungeon.settings,index,level.keepShape);
  const owners=new Map(),halos=new Map();
  for(const room of rooms)for(const p of room.cells){owners.set(key(...p),room.id);for(const q of [p,...neighbors(...p)]){const id=key(...q);if(!halos.has(id))halos.set(id,new Set());halos.get(id).add(room.id);}}
  const existing=new Set();
  const byId=new Map(rooms.map(r=>[r.id,r]));
  const form=formFor(dungeon.settings,index).style;
  const routes=dungeon.connections.filter(c=>c.level===index);
  for(const [i,c] of routes.entries()){
    const pair={a:byId.get(c.a),b:byId.get(c.b),required:c.required};
    const blocked=level.compact
      ?new Set([...owners].filter(([,id])=>id!==c.a&&id!==c.b).map(([p])=>p))
      :new Set([...halos].filter(([,ids])=>[...ids].some(id=>id!==pair.a.id&&id!==pair.b.id)).map(([id])=>id));
    spanRoute(level,[pair.a.cx,pair.a.cy],[pair.b.cx,pair.b.cy],blocked,c,dungeon.settings.theme);
    const stream=rng(dungeon.seed+'/passage/'+index+'/'+i);
    const mode=dungeon.settings.passages;
    const plannedAxis=pair.required&&pair.a.plannedRole!==undefined&&pair.b.plannedRole!==undefined;
    const curved=mode==='winding'||(mode==='mixed'&&form!=='fracture'&&
      (form==='braid'||(stream()<style.bends&&(!plannedAxis||theme.natural))));
    const arc=curved?{amplitude:(stream()<.5?-1:1)*(1.2+stream()*2.9),waves:stream()<.28?2:1}:null;
    const radial=dungeon.settings.theme==='tower'&&c.required&&pair.a.structure==='rotunda'?spoke(pair.a,pair.b):null;
    const path=radial&&!radial.some(p=>blocked.has(key(...p)))?radial:route([pair.a.cx,pair.a.cy],[pair.b.cx,pair.b.cy],width,height,blocked,existing,arc);
    const doors=[];
    for(let p=1;p<path.length;p++){
      const from=owners.get(key(...path[p-1])),to=owners.get(key(...path[p]));
      if(from!==to && (from||to))doors.push(doorAt(path[p-1],path[p]));
    }
    const gallery=style.plan==='spine'&&pair.required&&pair.a.cy===pair.b.cy&&mode!=='winding';
    const roll=rng(dungeon.seed+'/width/'+c.id)();
    const breadth=c.kind==='secret'?1:gallery?3:theme.natural?
      (roll<.22?1:roll<.6?2:roll<.92?3:4):
      c.required?(roll<.48?1:roll<.84?2:3):(roll<.8?1:2);
    Object.assign(c,{path,doors});
    const haulage=dungeon.settings.theme==='mine'&&c.kind!=='secret';
    widen(dungeon,c,haulage?3:breadth,owners);
    for(const p of path)if(!owners.has(key(...p)))existing.add(key(...p));
  }
  if(enclosure==='curtain'){
    // Keep the flanking towers and rear wings connected to their own block.
    // Never put a roof over a crossing yard path.
    const rear=rooms.find(r=>r.plannedRole===1);
    for(const c of routes){
      const parent=rooms.find(r=>r.id===c.a),child=rooms.find(r=>r.id===c.b);
      if(parent.structure==='keep'||child.structure==='keep'){
        if(parent.structure===child.structure&&c.path.filter(p=>!owners.has(key(...p))).length<=7){
          c.outdoor=false;
          c.benefit='A stone gallery links the keep chambers.';
        }
        continue;
      }
      const inKeep=rear&&parent.cx>=rear.cx&&child.cx>=rear.cx;
      const sameAxis=parent.cx===child.cx||parent.cy===child.cy;
      if(!c.required||!sameAxis||(!inKeep&&parent.plannedRole!==0)||child.structure==='court')continue;
      const gap=c.path.filter(p=>!owners.has(key(...p)));
      if(!gap.length||gap.length>7||gap.some(([x,y])=>parent.cx===child.cx?x!==parent.cx:y!==parent.cy))continue;
      const crosses=routes.some(other=>other!==c&&other.path.some(([x,y])=>gap.some(([u,v])=>Math.abs(x-u)+Math.abs(y-v)<=1)));
      if(crosses)continue;
      c.outdoor=false;
      c.benefit='A covered passage joins the two wings.';
    }
  }
  if(enclosure)for(const c of routes){
    const main=[c.a,c.b].some(id=>byId.get(id).plannedRole===0);
    widen(dungeon,c,c.outdoor===false?c.width:main?3:c.required?2:1,owners);
  }
  if(index===0){
    // End the covered passage near the facade. Keep a broad clear strip
    // outside the door, including when a wing projects past the main hall.
    const built=[...rooms.flatMap(r=>r.cells),...routes.flatMap(c=>[...c.path,...c.shoulders])];
    for(let i=0;i<dungeon.settings.entrances;i++){
      const room=byId.get(dungeon.entrances[i].roomId);
      let inset=3+(i===0?(level.riverBank??0):0);
      if(!enclosure){
        inset=i===2?room.cy:i===0?room.cx:width-1-room.cx;
        for(const [x,y] of built){
          if(Math.abs(i===2?x-room.cx:y-room.cy)>8)continue;
          inset=Math.min(inset,(i===2?y:i===1?width-1-x:x)-2);
        }
        inset=Math.max(6,inset);
      }
      const end=i===0?[inset,room.cy]:i===1?[width-1-inset,room.cy]:[room.cx,inset];
      const blocked=level.compact?new Set([...owners].filter(([,id])=>id!==room.id).map(([p])=>p)):
        new Set([...halos].filter(([,ids])=>[...ids].some(id=>id!==room.id)).map(([id])=>id));
      spanRoute(level,[room.cx,room.cy],end,blocked);
      const path=route([room.cx,room.cy],end,width,height,blocked,existing);
      const x=i===1?width-inset:inset,extra=enclosure&&i===0?1:0;
      const opening=i===2?[[end[0],inset],[end[0]+1,inset]]:[[x,end[1]-extra],[x,end[1]+1+extra]];
      Object.assign(dungeon.entrances[i],{id:`entrance-${i}`,roomId:room.id,level:index,path,opening,name:(enclosure?['Main gate','Postern','Side gate']:theme.natural?['Cave mouth','Side fissure','Upper sinkhole']:['Main entrance','Service entrance','Side entrance'])[i]});
      const entry=dungeon.entrances[i];
      widen(dungeon,entry,dungeon.settings.theme==='mine'?3:i===0?(enclosure?3:2):1,owners);
      if(!enclosure)entry.name+=' — '+approachPlan(dungeon,entry).name;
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
  dungeon.environment={id:'waterworks',name:'The old waterworks',state:dungeon.settings.condition==='flooded'?'high':'low',controlRoomId:rooms.find(r=>/pump|sluice|cistern|reservoir|well|underground pool/i.test(r.purpose))?.id??rooms.find(r=>theme.rooms[r.templateIndex][1]==='infrastructure')?.id??rooms.at(-1).id,affectedRoomIds:[]};
  updateFloodRooms(dungeon);
  dungeon.turn=0;dungeon.events=[];
}

export function updateFloodRooms(dungeon){
  const rooms=dungeon.rooms;
  // Water follows the physical graph from its control room instead of isolated random patches.
  const queue=[dungeon.environment.controlRoomId],seen=new Set();
  while(queue.length && seen.size<Math.max(2,Math.floor(rooms.length/4))){const id=queue.shift();if(seen.has(id))continue;seen.add(id);for(const c of dungeon.connections.filter(c=>c.kind!=='stairs'&&(c.a===id||c.b===id)))queue.push(c.a===id?c.b:c.a);}
  dungeon.environment.affectedRoomIds=[...seen];
}

function siteName(site,names,random){
  const forms={
    castle:['Castle #','# Keep','# Citadel'],watch:['Fort #','# Watch','# Redoubt'],
    monastery:['# Abbey','# Priory'],fortress:['# Hold','The Halls of #'],
    crypt:['The Tombs of #','# Necropolis'],cavern:['# Grotto','The Roots of #'],
    prison:['# Gaol','The Pits of #'],palace:['# Palace','The Court of #'],
    temple:['# Temple','The Oracle of #'],cult:['The Order of #','The Shrine at #'],
    catacomb:['# Catacombs','Beneath #'],library:['# Archives','The Codex of #'],
    tower:['# Tower','The Spire of #'],alchemy:['# Laboratory','The Glassworks at #'],
    mine:['# Mines','# Deep'],foundry:['# Ironworks','# Foundry'],
    sewer:['The Drains of #','# Culverts'],brewery:['# Brewery','The Cellars at #'],
    hideout:['# Landing','The Den at #'],inn:['The # Arms','# Lodge'],
    glacier:['# Icefall','The Ice of #'],basalt:['# Caldera','The Fires of #'],tide:['# Reef','The Teeth of #'],
    dragon:['The Wyrm of #','# Hoard'],spider:['The Webs of #','# Weaver Nest'],troll:['The Trolls of #','# Den'],
    caves:['# Caverns','The Mouth of #']
  };
  if(!forms[site]||random()<.24)return random.pick(names);
  const root=random.pick(['Ash','Black','Briar','Crow','Dusk','Elder','Flint','Grey','Hart','Iron','Kings','Moon','Raven','Red','Silver','Thorn','White','Wolf']);
  const suffix=random.pick(['barrow','bridge','brook','cliff','crag','crest','fall','fen','ford','gate','haven','hurst','mere','moor','reach','rock','vale','wick','wood']);
  return random.pick(forms[site]).replace('#',root+suffix);
}

// Measure the quickest public approach from any entrance. Passage costs
// use routed squares, so a winding tunnel counts more than a short door.
function placeHoard(d){
  const templates=THEMES.dragon.rooms;
  const vault=templates.findIndex(([name])=>name==='Hoard Vault');
  const landing=templates.findIndex(([name])=>name==='Sleeping Ledge');
  const cost=new Map(d.rooms.map(r=>[r.id,Infinity]));
  const pending=new Set(cost.keys());
  for(const e of d.entrances)cost.set(e.roomId,0);
  while(pending.size){
    let id;
    for(const next of pending)if(!id||cost.get(next)<cost.get(id))id=next;
    pending.delete(id);
    for(const c of d.connections){
      if(c.kind==='locked'||c.kind==='secret'||(c.a!==id&&c.b!==id))continue;
      const to=c.a===id?c.b:c.a;
      const distance=cost.get(id)+(c.kind==='stairs'?1:c.path.length-1);
      if(distance<cost.get(to))cost.set(to,distance);
    }
  }
  const last=d.levels.length-1;
  for(const r of d.rooms)if(r.level!==last&&r.templateIndex===vault)r.templateIndex=landing;
  const rooms=d.rooms.filter(r=>r.level===last);
  const old=rooms.find(r=>r.templateIndex===vault);
  const far=rooms.sort((a,b)=>cost.get(b.id)-cost.get(a.id)||b.cells.length-a.cells.length)[0];
  old.templateIndex=far.templateIndex;
  far.templateIndex=vault;
}

export function generateDungeon(input={}) {
  const settings=normalizeSettings(input),random=rng(`${settings.seed}/identity`),theme=THEMES[settings.theme];
  const dungeon={schemaVersion:1,generatorVersion:VERSION,id:`dungeon-${settings.seed.replace(/[^a-z0-9_-]/gi,'-')}`,seed:settings.seed,name:siteName(settings.theme,theme.names,random),settings,levels:[],rooms:[],connections:[],entrances:[],illustrationRevision:0};
  let offset=0;
  for(let i=0;i<settings.levels;i++){const count=Math.floor(settings.rooms/settings.levels)+(i<settings.rooms%settings.levels?1:0);buildLevel(dungeon,i,count,offset);offset+=count;}
  for(let l=0;l<settings.levels-1;l++){
    const upper=dungeon.rooms.filter(r=>r.level===l),lower=dungeon.rooms.filter(r=>r.level===l+1);
    const tower=settings.theme==='tower';
    const landing=rooms=>rooms.find(r=>r.structure==='rotunda');
    const arrival=tower?landing(lower):lower.find(r=>r.plannedRole===0)??lower[1];
    const departure=tower?landing(upper):upper[1];
    const secondary=lower.filter(r=>r!==arrival).at(-2);
    const back=tower?upper.find((r,i)=>i>0&&r!==departure):upper.at(-2);
    for(const [i,[a,b]] of [[departure,arrival],[back,secondary]].entries()){
      dungeon.connections.push({id:`stairs-${l}-${i}`,a:a.id,b:b.id,kind:'stairs',required:true,
        benefit:i===0?'Broad public stair.':'Secondary maintenance stair: an alternative vertical approach.'});
    }
  }
  assignPurposes(dungeon);
  for(const level of dungeon.levels)routeLevel(dungeon,level);
  if(settings.theme==='dragon')placeHoard(dungeon);
  // Assign the first key by the actual opening, after all routes are
  // carved. Do not change IDs, seeded layout order or graph references.
  const west=dungeon.entrances.reduce((a,b)=>b.opening[0][0]<a.opening[0][0]?b:a);
  const arrival=dungeon.rooms.find(r=>r.id===west.roomId);
  dungeon.rooms[0].number=arrival.number;
  arrival.number=1;
  buildAdventure(dungeon);
  for(const room of dungeon.rooms)populateRoom(dungeon,room);
  placeLandmarks(dungeon);
  dungeon.validation=validateDungeon(dungeon);return dungeon;
}

// Apply a new occupation or condition without resetting play, geometry or edits.
export function applyCondition(dungeon,condition){
  if(!Object.hasOwn(CONDITIONS,condition))throw new Error('Unknown condition.');
  const old=dungeon.settings.condition;
  if(old===condition)return false;
  dungeon.settings.condition=condition;
  const state=CONDITIONS[condition];
  if(old==='flooded'||condition==='flooded')dungeon.environment.state=condition==='flooded'?'high':'low';
  for(const entry of dungeon.history){
    if(entry.era==='Rupture')entry.event=state.detail+' '+THEMES[dungeon.settings.theme].truth;
    if(entry.era==='Present day'&&!dungeon.settings.factions)entry.event=state.sensory;
  }
  for(const room of dungeon.rooms)if(!room.locked)populateRoom(dungeon,room,room.revision);
  dungeon.validation=validateDungeon(dungeon);
  return true;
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
      carve(r,rng(d.seed+'/edit/'+id),shape);
      r.cells=r.cells.map(([x,y])=>[x+r.cx,y+r.cy]);
    }
    if(r.cells.some(p=>nearRift(floor,p)))throw new Error('Leave the channel open. Try a smaller room.');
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
      if(c.width)widen(d,c,c.width,owners);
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
    const saved={description:r.description,discovery:r.discovery};
    const random=rng(d.seed+'/furniture/'+r.id+'/'+r.revision);
    furnishRoom(d,r,random);
    describeRoom(d,r,random);
    if(r.locked)Object.assign(r,saved);
  }
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw new Error(d.validation.errors[0]);
  return d;
}
