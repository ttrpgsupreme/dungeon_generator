import {initializeWorld,indexRooms} from '../world/identity.js';
import {normalizeRoads,classify,traffic} from './roads.js';
import {templeSettings,templeStones,palaceStyles} from '../content/grand-finishes.js';
import {grandSite} from './grand-plan.js';
import {quietDetail} from '../content/quiet-details.js';
import {writeHistory} from './chronicle.js';
import {properties,unpackSites,selectedBuildings,propertyRooms} from './town-sites.js';
import {routeStairs,stairPlan} from './stairs.js';
import {fortSettings,isFort} from './fort.js';
import {innSettings,isPremises,floorName} from './premises.js';
import {roomIndex} from '../content/catalog.js';
import {alignSpire,assignSpire,sharedPath} from './spire.js';
import {townPlan,streetPath,assignTown,describePlot,townName} from './settlement.js';
import {coastSides,harbourSizes,depthFor,coastlineSide,entryFields,entranceSides,facing,frontPlots} from './coast.js';
import {centres,livestock,landscapes,trades,peoples,barriers,outdoors} from '../content/settlement.js';
import {partitionHomes,housePlans} from './houses.js';
import {stackTown,stackSite,extendBuilding} from './storeys.js';
import {dragonTypes,dragonAges,dragonKey,dragonAge} from '../content/dragons.js';
import {compactSite,isDen,denWidth} from '../content/dens.js';
import {widen} from './passage-width.js';
import {placeLandmarks,innCuriosities} from '../content/landmarks.js';
import {riverMode,splitBanks,spanRoute,nearRift} from './rift.js';
import {forms,formFor} from '../content/forms.js';
import {approachPlan} from './approach.js';
import {architecture} from '../content/architecture.js';
import {assignPurposes,plannedName} from './purpose.js';
import {furnishRoom} from './furnish.js';
import {architecturalPlan} from './room-space.js';
import {describeRoom} from '../content/keys.js';
import {rng,key,neighbors,clone} from './random.js';
import {THEMES,CONDITIONS,PALETTES} from '../content/themes.js';
import {growFloor,carve,shapeFloor,keepOutline} from './growth.js';
import {route,doorAt} from './geometry.js';
import {validateDungeon} from './validation.js';

export const VERSION='0.1.0';
export const DEFAULT_SETTINGS={seed:'840291',theme:'monastery',condition:'overgrown',culture:'Dwarven',rooms:20,levels:1,entrances:2,complexity:'labyrinth',space:'varied',roundness:50,defences:'auto',passages:'mixed',secrets:true,locks:true,palette:'ink',iconSet:'oak',doorStyle:'match',density:65,clues:true,factions:true};
export function normalizeSettings(input={}) {
  const s={...DEFAULT_SETTINGS,...input};
  const bounded=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):fallback;
  s.seed=String(s.seed).trim().slice(0,120)||'840291';
  if(isFort(s))s.fortSetting=Object.hasOwn(fortSettings,input.fortSetting)?input.fortSetting:'auto';
  else delete s.fortSetting;
  if(s.theme==='dragon'){
    if(!Object.hasOwn(dragonTypes,s.dragonType))s.dragonType='fire';
    if(!Object.hasOwn(dragonAges,s.dragonAge))s.dragonAge='adult';
  }else{delete s.dragonType;delete s.dragonAge;}
  if(s.theme==='brewery')s.theme='cellars';
  delete s.brewerySite;
  if(s.theme==='inn'&&Object.hasOwn(innCuriosities,input.curiosity))s.curiosity=input.curiosity;
  else delete s.curiosity;
  if(s.theme==='inn'){
    if(input.levels==null&&s.rooms>=10)s.levels=2;
    s.innSetting=Object.hasOwn(innSettings,input.innSetting)?input.innSetting:'fields';
  }else delete s.innSetting;
  for(const [key,options] of Object.entries({templeSetting:templeSettings,templeStone:templeStones,palaceStyle:palaceStyles})){
    if(!key.startsWith(s.theme)||!['temple','palace'].includes(s.theme)||!Object.hasOwn(options,s[key]))delete s[key];
  }
  if(s.theme==='civic'){
    s.rooms=input.rooms??7;
    s.levels=input.levels??1;
    s.entrances=input.entrances??1;
    if(input.condition===undefined)s.condition='maintained';
  }
  if(s.theme==='cellars')s.river='off';
  if(s.theme!=='settlement'||!Object.hasOwn(housePlans,s.housePlan))delete s.housePlan;
  if(s.theme!=='settlement'||!Object.hasOwn(centres,s.townCenter)||s.townCenter==='auto')delete s.townCenter;
  if(s.theme!=='settlement'||!Object.hasOwn(livestock,s.livestock)||s.livestock==='auto')delete s.livestock;
  const buildings=selectedBuildings(s.townSites);
  if(s.theme==='settlement'&&buildings.length)s.townSites=buildings;
  else delete s.townSites;
  delete s.townRooms;
  delete s.castleWalls;
  delete s.civicLayout;
  if(s.townSites?.includes('civic')&&forms.civic.some(([name])=>name===input.civicLayout))s.civicLayout=input.civicLayout;
  if(s.townSites){
    s.townRooms=Object.fromEntries(buildings.map(id=>[id,bounded(input.townRooms?.[id],id==='tower'?12:5,150,propertyRooms(id))]));
    if(buildings.includes('castle'))s.castleWalls=['shared','town','nested'].includes(input.castleWalls)?input.castleWalls:'nested';
  }
  if(s.theme==='tower'){
    s.floorPlan='independent';s.levels=3;
    s.rooms=bounded(input.rooms,12,150,21);
  }else if(s.theme==='settlement'){
    s.floorPlan='stacked';
    s.rooms=bounded(input.rooms??32,5,72,32);
    if(s.rooms+Object.values(s.townRooms??{}).reduce((n,v)=>n+v,0)>150)
      throw Error('Reduce building rooms or plots to fit the 150-room map limit.');
    s.levels=bounded(input.levels??(s.rooms>=20?3:1),1,3,3);
    if(!Object.hasOwn(landscapes,s.landscape))s.landscape='fields';
    if(!Object.hasOwn(trades,s.trade))s.trade='market';
    if(!Object.hasOwn(peoples,s.people))s.people='mixed';
    if(input.condition===undefined)s.condition='maintained';
    s.locks=s.secrets=false;
  }else if(s.floorPlan==='stacked'&&['castle','watch','monastery'].includes(s.theme)){
    s.levels=bounded(s.levels,1,3,1);
    s.outbuildingFloors=bounded(s.outbuildingFloors,1,s.levels,1);
    s.rooms=bounded(s.rooms,5,Math.floor(150/s.levels),20);
  }else{
    s.floorPlan='independent';
    s.rooms=bounded(s.rooms,compactSite(s.theme)?1:5,150,20);
    s.levels=bounded(s.levels,1,Math.max(1,Math.min(3,Math.floor(s.rooms/5))),1);
  }
  if(!['auto','open','grand','narrow'].includes(s.entranceStyle))s.entranceStyle='auto';
  s.entrances=compactSite(s.theme)&&s.rooms<5?1:bounded(s.entrances,1,3,2);
  for(const [i,field] of entryFields.entries()){
    if(i>=s.entrances||!Object.hasOwn(facing,s[field])||!i&&s.theme==='settlement'&&['coast','shore'].includes(s.river))delete s[field];
  }
  if(!['auto','straight','spiral'].includes(s.stairStyle))s.stairStyle='auto';
  if(!['compact','standard','large','grand'].includes(s.stairSize))s.stairSize='standard';
  if(!['walled','open','none'].includes(s.bridgeStyle))s.bridgeStyle='walled';
  if(!['wood','stone','natural'].includes(s.bridgeMaterial))s.bridgeMaterial='auto';
  s.bridgeWidth=[1,2,3,4,5].includes(+s.bridgeWidth)?+s.bridgeWidth:'auto';
  s.density=bounded(s.density,10,100,65);
  if (!Object.hasOwn(THEMES,s.theme)) s.theme='monastery';
  if(!forms[s.theme].some(([name])=>name===s.planForm))s.planForm='auto';
  if (!Object.hasOwn(CONDITIONS,s.condition)) s.condition='abandoned';
  if (!PALETTES[s.palette]) s.palette='parchment';
  if (!['simple','branching','labyrinth'].includes(s.complexity)) s.complexity='labyrinth';
  if(!['auto','square','round','octagon'].includes(s.keepShape))s.keepShape='auto';
  if(!['auto','on','off','through','outside'].includes(s.river)&&!(s.theme==='settlement'&&['coast','shore'].includes(s.river)))s.river='auto';
  if(['coast','shore'].includes(s.river)){
    if(!Object.hasOwn(coastSides,s.coastSide))s.coastSide='west';
    if(s.river==='shore'||!Object.hasOwn(harbourSizes,s.harbourSize))s.harbourSize='small';
  }else{delete s.coastSide;delete s.harbourSize;}
  if(!(s.theme==='settlement'&&s.defences==='open')&&!['auto','curtain','palisade'].includes(s.defences))s.defences='auto';
  s.roundness=bounded(s.roundness,0,100,50);
  if(!['tight','varied','open'].includes(s.space))s.space='varied';
  if(!['direct','mixed','winding'].includes(s.passages))s.passages='mixed';
  s.secrets=Boolean(s.secrets);s.locks=Boolean(s.locks);
  s.culture=String(s.culture).slice(0,80); s.clues=Boolean(s.clues);s.factions=Boolean(s.factions);
  if(s.theme==='settlement')s.generationMode=s.generationMode==='map'?'map':'profile';
  else delete s.generationMode;
  normalizeRoads(s);
  return s;
}

function roomContext(d,r){
  return r.siteTheme?{...d,settings:{...d.settings,...d.levels[r.level].location,condition:d.settings.condition,theme:r.siteTheme}}:d;
}

const isCell=r=>[2,4,14,15,16,17].includes(r.plannedRole);

function populateRoom(dungeon,room,revision=0,stairs=stairPlan(dungeon),architecture) {
  dungeon=roomContext(dungeon,room);
  const random=rng(`${dungeon.seed}/content/${room.id}/${revision}`),theme=THEMES[dungeon.settings.theme];
  const template=theme.rooms[room.templateIndex];
  if(room.purpose!==template[0])delete room.extraFeatures;
  // Only repeated spaces need a qualifier. Use a real location instead of
  // implying damage or neglect in an otherwise occupied building.
  const same=dungeon.rooms.filter(r=>r.siteTheme===room.siteTheme&&r.level===room.level&&r.templateIndex===room.templateIndex);
  const floor=dungeon.levels[room.level];
  const direction=Math.abs(room.cx-floor.width/2)>Math.abs(room.cy-floor.height/2)?
    (room.cx<floor.width/2?'West':'East'):(room.cy<floor.height/2?'North':'South');
  room.name=same.length>1?direction+' '+template[0]+' '+(same.indexOf(room)+1):template[0];
  room.zone=template[1]; room.purpose=template[0];room.revision=revision;
  if(dungeon.settings.theme==='sewer')room.name=room.name.replace('Hidden Cache','Smugglers’ Den').replace('Settling Tank','Settling Cistern');
  furnishRoom(dungeon,room,random,stairs.get(room.id)??[],architecture);
  describeRoom(dungeon,room,random);
  if(dungeon.settings.theme==='settlement')describePlot(dungeon,room);
  quietDetail(dungeon,room);
  if(dungeon.settings.theme==='dragon'&&dungeon.settings.dragonAge)dragonKey(dungeon.settings,room);
}

export function fortification(site,choice,count=32){
  if(site==='settlement')return ['curtain','palisade','open'].includes(choice)?choice:barriers(count);
  if(site!=='castle'&&site!=='watch')return null;
  return ['curtain','palisade'].includes(choice)?choice:site==='castle'?'curtain':'palisade';
}

function buildLevel(dungeon,index,count,offset) {
  const random=rng(`${dungeon.seed}/geometry/${index}`),theme=THEMES[dungeon.settings.theme];
  const town=dungeon.settings.theme==='settlement';
  const {rooms,edges:selected,dense,streets,pattern}=town?townPlan(dungeon.settings,count,properties(dungeon.settings,generateDungeon)):growFloor(dungeon.settings,theme,index,count);
  const sides=entranceSides(dungeon.settings);
  const directed=entryFields.some(k=>dungeon.settings[k]);
  // Rotate organic plans before carving. The original mouth still leads to
  // the same chamber, regardless of which map edge the players enter from.
  if(!index&&theme.natural&&sides[0]!=='west'){
    const [dx,dy]=facing[sides[0]];
    for(const room of rooms){
      const {cx,cy}=room;
      room.cx=dx*cx-dy*cy;room.cy=dy*cx+dx*cy;
      if(dy)[room.w,room.h]=[room.h,room.w];
    }
  }
  const margin=town?15:dungeon.settings.theme==='tower'?18:index?4:rooms.some(r=>r.structure==='keep')?15:['castle','watch'].includes(dungeon.settings.theme)?8:10;
  const rift=splitBanks(dungeon.settings,index,rooms,selected,margin,pattern);
  const west=Math.min(...rooms.map(r=>r.cx-(r.w-1)/2))-margin;
  const extent=Math.max(...rooms.map(r=>r.cx+(r.w+1)/2))+margin-west;
  const water=riverMode(dungeon.settings,index);
  const coast=['coast','shore'].includes(water)?water:null;
  const coastSide=coastlineSide(dungeon.settings),harbourSize=dungeon.settings.harbourSize;
  const riverBank=coast?depthFor(harbourSize):!rift&&water&&extent<=280?20:0;
  const left=west-(coastSide==='west'?riverBank:0);
  const top=Math.min(...rooms.map(r=>r.cy-(r.h-1)/2))-margin-(coastSide==='north'?riverBank:0);
  rooms.sort((a,b)=>a.cy-b.cy||a.cx-b.cx);
  rooms.forEach((r,i)=>{
    r.number=offset+i+1;r.id='room-'+r.number;
    r.cx-=left;r.cy-=top;r.x=r.cx-(r.w-1)/2;r.y=r.cy-(r.h-1)/2;
  });
  const width=Math.max(...rooms.map(r=>r.x+r.w))+margin+(coastSide==='east'?riverBank:0);
  const height=Math.max(...rooms.map(r=>r.y+r.h))+margin+(coastSide==='south'?riverBank:0);
  if(town&&(width>300||height>300))throw Error('The town exceeds 300 squares. Reduce building sizes or plots.');
  dungeon.levels.push({...(riverBank?{riverBank}:{}),...(rift?{rift}:{}),planForm:formFor(dungeon.settings,dungeon.settings.theme==='tower'||isPremises(dungeon.settings)?0:index).name,...(dense?{compact:true}:{}),id:'level-'+index,index,name:['Upper','Lower','Deep'][index]+(theme.natural?' Hollows':' Halls'),width,height});
  if(coast)Object.assign(dungeon.levels[index],{coast,coastSide,harbourSize});
  if(isPremises(dungeon.settings)||grandSite(dungeon.settings)){
    dungeon.levels[index].partitioned=true;
  }
  const title=floorName(dungeon.settings,index);
  if(title)dungeon.levels[index].name=title;
  if(rooms.some(r=>r.structure==='keep')){
    dungeon.levels[index].keepShape=keepOutline(dungeon.settings);
  }
  const {theme:site,defences}=dungeon.settings;
  const enclosure=index===0&&fortification(site,pattern==='fortified'&&defences==='auto'?'curtain':defences,count);
  if(enclosure)Object.assign(dungeon.levels[index],{enclosure,name:site==='castle'?'Castle grounds':'Outpost grounds'});
  dungeon.rooms.push(...rooms);
  const pairs=[];
  for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++){
    if(rooms[i].site||rooms[j].site)continue;
    if(site==='prison'){
      const pair=[rooms[i],rooms[j]];
      if(pair.some(r=>isCell(r))||
        Math.hypot(pair[0].cx-pair[1].cx,pair[0].cy-pair[1].cy)>18)continue;
    }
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
    if(site==='prison')distance+=random()*10;
    pairs.push({a,b,distance});
  }
  pairs.sort((a,b)=>a.distance-b.distance);
  if(site==='monastery'){
    // Join the four wings clockwise. Normal routing hugs the outside of
    // the cloister and cuts real, editable doors into each adjoining wing.
    const ring=[0,4,1,3].map(role=>rooms.find(r=>r.plannedRole===role));
    for(const [i,a] of ring.entries()){
      const b=ring[(i+1)%ring.length];
      if(a&&b&&!selected.some(e=>[e.a,e.b].includes(a)&&[e.a,e.b].includes(b)))
        selected.push({a,b,required:false,arcade:true});
    }
  }
  const coastalGates=[];
  if(town){
    // Establish the through road before routing local traffic so smaller
    // streets can join it. Use the same exposed plots as the gate picker.
    const market=rooms.find(r=>r.plannedRole===1);
    const byX=rooms.filter(r=>r.plannedRole===undefined).sort((a,b)=>a.cx-b.cx||a.cy-b.cy);
    const east=byX.pop(),north=byX.sort((a,b)=>a.y-b.y)[0];
    if(coast||directed)for(const side of sides.slice(1)){
      const plots=rooms.filter(r=>!r.site&&r.plannedRole===undefined&&!coastalGates.includes(r));
      coastalGates.push(frontPlots(plots,side)[0]);
    }
    selected[0].avenue=true;
    for(const address of (coast||directed?coastalGates:[east,north]).slice(0,dungeon.settings.entrances-1)){
      const i=selected.findIndex(e=>e.a===market&&e.b===address);
      if(i>=0)selected.splice(i,1);
      selected.unshift({a:market,b:address,required:true,avenue:true});
    }
  }
  const used=new Set(selected.map(({a,b})=>[a.id,b.id].sort().join('/')));
  const target=Math.round(count*({simple:.1,branching:.22,labyrinth:.4}[dungeon.settings.complexity]));
  if(town){
    // Only buy shortcuts between different blocks with a real detour.
    // A shared wall or a pair already served by the same parent buys nothing.
    const {roadDensity,alleyFrequency}=dungeon.settings;
    const budget=Math.round(count*({low:.04,high:.24}[roadDensity]??.12)*
      ({none:0,high:2}[alleyFrequency]??1));
    const joined=new Set(),adj=new Map(rooms.map(r=>[r,new Set()]));
    for(const {a,b} of selected){adj.get(a).add(b);adj.get(b).add(a);}
    for(const {a,b} of pairs){
      if(joined.size>=budget*2)break;
      if(joined.has(a)||joined.has(b)||a.ward===b.ward||a.plannedRole===1||b.plannedRole===1||
        adj.get(a).has(b)||[...adj.get(a)].some(r=>adj.get(b).has(r))||Math.hypot(a.cx-b.cx,a.cy-b.cy)>16)continue;
      selected.push({a,b,required:false});joined.add(a);joined.add(b);
    }
  }else if(site!=='tower'&&!isPremises(dungeon.settings)&&!grandSite(dungeon.settings))for(const pair of pairs){if(selected.length>=count-1+target)break;if(!used.has([pair.a.id,pair.b.id].sort().join('/')))selected.push({...pair,required:false});}
  for(const [i,pair] of selected.entries()){
    const kind=town||pair.required||pair.arcade?'passage':(i%3===0&&dungeon.settings.secrets?'secret':i%3===1&&dungeon.settings.locks?'locked':'shortcut');
    dungeon.connections.push({id:`passage-${index}-${i}`,a:pair.a.id,b:pair.b.id,level:index,kind,...(pair.arcade?{arcade:true}:{}),...(pair.avenue?{avenue:true}:{}),...(enclosure||pair.stableLane?{outdoor:true}:{}),required:pair.required,
      benefit:town?(pair.avenue?'Main street between the gate and the village centre.':pair.required?'Local street connecting neighbouring plots.':'A side lane offers another way around the block.'):pair.arcade?'Covered cloister walk between adjoining wings.':enclosure&&kind==='passage'?'Open yard. Tracks and sight lines connect the buildings.':kind==='secret'?'Concealed approach: bypass the defended main route.':kind==='locked'?'Quiet route: obtain a key or negotiate access.':kind==='shortcut'?'Fast route: exposed to patrols, but shortens the return journey.':'Broad approach: readable landmarks and signs of regular use.'});
  }
  if(index===0){
    const entryRooms=[...rooms].sort((a,b)=>a.cx-b.cx||a.cy-b.cy);
    const main=rooms.find(r=>r.plannedRole===0)??entryRooms[0];
    // Keep secondary doors on exposed walls, with a preference for working
    // rooms. A vault or private suite should not become a public back door.
    const candidates=entryRooms.filter(r=>(site!=='prison'||!isCell(r))&&!r.site&&r!==main&&r.plannedRole!==1);
    function access(r){
      if(enclosure)return 0;
      const name=plannedName(site,r);
      if(/vault|private|treasury|reliquary|family|solitary|royal|sanctum|quarantine|study|restricted|oracle/i.test(name))return -1000;
      return /kitchen|store|guard|supply|loading|dock|workshop|washhouse|stables|pantry|escape|receiving|haulage|pump|vent|inspection/i.test(name)?9:0;
    }
    const service=candidates.slice().reverse().sort((a,b)=>b.cx+access(b)-a.cx-access(a))[0];
    const north=rooms.filter(r=>r!==service&&candidates.includes(r)).sort((a,b)=>a.y-access(a)-b.y+access(b))[0];
    const choices=[main,service,north];
    if(town&&(coast||directed))choices.splice(1,2,...coastalGates);
    if(isPremises(dungeon.settings)||grandSite(dungeon.settings)){
      choices[1]=candidates.slice().sort((a,b)=>b.cx-a.cx||(grandSite(dungeon.settings)?access(b)-access(a):0)||Math.abs(a.cy-main.cy)-Math.abs(b.cy-main.cy))[0];
      choices[2]=rooms.filter(r=>r!==main&&r!==choices[1]).sort((a,b)=>a.y-b.y||(grandSite(dungeon.settings)?access(b)-access(a):0)||a.cx-b.cx)[0];
    }
    if(directed&&!town){
      const available=entryRooms.filter(r=>site!=='prison'||!isCell(r));
      for(let i=0;i<dungeon.settings.entrances;i++){
        const side=sides[i],[dx,dy]=facing[side];
        const face=r=>dx*r.cx+dy*r.cy-(dx?r.w:r.h)/2;
        if(i||!theme.natural&&side!=='west'){
          const pool=available.filter(r=>!choices.slice(0,i).includes(r));
          choices[i]=pool.sort((a,b)=>face(a)-face(b)||access(b)-access(a))[0]??choices[i];
        }
      }
    }
    for(const room of choices.slice(0,dungeon.settings.entrances))dungeon.entrances.push({roomId:room.id});
  }
  return streets?.(dungeon.levels[index]);
}

// Architectural decisions need the assigned uses and traffic graph. Route only
// after carving so doors and shoulders follow the final outlines.
function routeLevel(dungeon,level,streets){
  const {index,width,height,enclosure}=level;
  const theme=THEMES[dungeon.settings.theme],style=architecture(dungeon.settings.theme);
  const lots=dungeon.rooms.filter(r=>r.site);
  shapeFloor(dungeon.rooms.filter(r=>r.level===index&&!r.site),theme,dungeon.settings,index,level.keepShape);
  unpackSites(dungeon,lots);
  const rooms=dungeon.rooms.filter(r=>r.level===index);
  const owners=new Map(),halos=new Map();
  for(const room of rooms)for(const p of room.cells){owners.set(key(...p),room.id);for(const q of [p,...neighbors(...p)]){const id=key(...q);if(!halos.has(id))halos.set(id,new Set());halos.get(id).add(room.id);}}
  const existing=new Set();
  const byId=new Map(rooms.map(r=>[r.id,r]));
  const form=formFor(dungeon.settings,index).style;
  const routes=dungeon.connections.filter(c=>c.level===index&&!c.siteTheme);
  const fortNetwork=enclosure&&isFort(dungeon.settings)?traffic(new Map(),owners,existing,dungeon.settings):null;
  const network=streets&&traffic(streets,owners,existing,dungeon.settings);
  if(network||fortNetwork){
    const order=['primary','secondary','lane','footpath','private','alley'];
    for(const c of routes)classify(dungeon.settings,c,byId.get(c.a),byId.get(c.b));
    routes.sort((a,b)=>order.indexOf(a.roadClass)-order.indexOf(b.roadClass));
  }
  const redundant=new Set();
  for(const [i,c] of routes.entries()){
    const pair={a:byId.get(c.a),b:byId.get(c.b),required:c.required};
    const blocked=level.compact
      ?new Set([...owners].filter(([,id])=>id!==c.a&&id!==c.b).map(([p])=>p))
      :new Set([...halos].filter(([,ids])=>[...ids].some(id=>id!==pair.a.id&&id!==pair.b.id)).map(([id])=>id));
    spanRoute(level,[pair.a.cx,pair.a.cy],[pair.b.cx,pair.b.cy],blocked,c,dungeon.settings.theme,dungeon.settings.bridgeStyle,network?.spans);
    const stream=rng(dungeon.seed+'/passage/'+index+'/'+i);
    const mode=dungeon.settings.passages;
    const plannedAxis=pair.required&&pair.a.plannedRole!==undefined&&pair.b.plannedRole!==undefined;
    const curved=dungeon.settings.theme!=='prison'&&(mode==='winding'||(dungeon.settings.theme!=='sewer'&&mode==='mixed'&&dungeon.settings.theme!=='kobold'&&form!=='fracture'&&
      (['ghoul','spider','troll'].includes(dungeon.settings.theme)||form==='braid'||(stream()<style.bends&&(!plannedAxis||theme.natural)))));
    const arc=curved&&!c.arcade?{amplitude:(stream()<.5?-1:1)*(1.2+stream()*2.9),waves:stream()<.28?2:1}:null;
    const shared=level.drum||level.partitioned?sharedPath(pair.a,pair.b,owners):null;
    const cellDoor=dungeon.settings.theme==='prison'&&isCell(pair.b)&&!level.rift;
    // Cross the hall first so each door is centred on its own cell.
    const bay=cellDoor?[pair.b.cx,pair.a.cy]:null;
    const path=bay?[...route([pair.a.cx,pair.a.cy],bay,width,height,blocked,existing,null).slice(0,-1),
      ...route(bay,[pair.b.cx,pair.b.cy],width,height,blocked,existing,null)]:dungeon.settings.theme==='settlement'?streetPath(level,pair.a,pair.b,[pair.b.cx,pair.b.cy],blocked,existing,network,streets):
      shared??route([pair.a.cx,pair.a.cy],[pair.b.cx,pair.b.cy],width,height,blocked,existing,arc,fortNetwork);
    const doors=[];
    for(let p=1;p<path.length;p++){
      const from=owners.get(key(...path[p-1])),to=owners.get(key(...path[p]));
      if(from!==to && (from||to))doors.push(doorAt(path[p-1],path[p]));
    }
    const gallery=style.plan==='spine'&&pair.required&&pair.a.cy===pair.b.cy&&mode!=='winding';
    const roll=rng(dungeon.seed+'/width/'+c.id)();
    const breadth=dungeon.settings.theme==='prison'?1:c.arcade?2:c.kind==='secret'?1:gallery?3:theme.natural?
      dungeon.settings.theme==='dragon'?[2,3,roll<.3?3:5,5][dragonAge(dungeon.settings)]:denWidth(dungeon.settings.theme,roll)??(roll<.22?1:roll<.6?2:roll<.92?3:4):
      c.required?(roll<.48?1:roll<.84?2:3):(roll<.8?1:2);
    Object.assign(c,{path,doors});
    if(cellDoor)c.doorEnds={a:false,b:true};
    if(fortNetwork&&c.kind!=='secret')fortNetwork.accept({...c,required:true});
    if(network&&!network.accept(c)){redundant.add(c);continue;}
    const haulage=dungeon.settings.theme==='mine'&&c.kind!=='secret';
    const channel=dungeon.settings.theme==='sewer'&&c.kind!=='secret';
    if(channel&&c.kind!=='locked')c.doorEnds={a:false,b:false};
    const arch=level.partitioned&&!index&&dungeon.settings.theme==='inn'&&
      [pair.a,pair.b].every(r=>r.plannedRole<=1);
    if(arch)c.doorEnds={a:false,b:false};
    const stableLane=c.outdoor&&dungeon.settings.theme==='inn';
    if(stableLane){
      c.benefit='A cart path leads across the yard to the stables.';
      c.doorCounts={a:1,b:1};
    }
    widen(dungeon,c,channel?5:network?Math.max(1,Math.round(c.roadWidth)):stableLane?2:arch?3:shared&&grandSite(dungeon.settings)&&pair.required&&pair.a.cy===pair.b.cy&&pair.b.plannedRole<=2?3:shared?1:level.drum||haulage?3:breadth,owners);
    for(const p of path)if(!owners.has(key(...p)))existing.add(key(...p));
  }
  if(enclosure==='curtain'&&dungeon.settings.theme!=='settlement'){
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
  if(redundant.size)dungeon.connections=dungeon.connections.filter(c=>!redundant.has(c));
  if(enclosure&&!network)for(const c of routes){
    if(fortNetwork){
      if(c.outdoor===false){delete c.roadClass;delete c.roadWidth;}
      else widen(dungeon,c,Math.max(1,Math.round(c.roadWidth)),owners);
      continue;
    }
    const main=[c.a,c.b].some(id=>byId.get(id).plannedRole===0);
    widen(dungeon,c,c.outdoor===false?c.width:main?3:c.required?2:1,owners);
  }
  if(index===0){
    // End the covered passage near the facade. Keep a broad clear strip
    // outside the door, including when a wing projects past the main hall.
    const built=[...rooms.flatMap(r=>r.cells),...routes.filter(c=>!redundant.has(c)).flatMap(c=>[...c.path,...c.shoulders])];
    for(let i=0;i<dungeon.settings.entrances;i++){
      const room=byId.get(dungeon.entrances[i].roomId);
      const side=entranceSides(dungeon.settings)[i];
      const [dx,dy]=facing[side];
      const distance=(x,y)=>dx>0?x:dx<0?width-1-x:dy>0?y:height-1-y;
      let inset=3+(side===(level.coastSide??'west')?(level.riverBank??0):0);
      if(level.drum){
        const {x,y,radius}=level.drum;
        inset=Math.min(distance(room.cx,room.cy)-(dx?room.w-1:room.h-1)/2,distance(x,y)-radius)-1;
        inset=Math.max(3,Math.floor(inset));
      }else if(!enclosure){
        inset=distance(room.cx,room.cy);
        for(const [x,y] of built){
          if(Math.abs(dy?x-room.cx:y-room.cy)>8)continue;
          inset=Math.min(inset,distance(x,y)-2);
        }
        inset=Math.max(6,inset);
      }
      const end=side==='west'?[inset,room.cy]:side==='east'?[width-1-inset,room.cy]:
        [room.cx,side==='south'?height-1-inset:inset];
      const blocked=level.compact?new Set([...owners].filter(([,id])=>id!==room.id).map(([p])=>p)):
        new Set([...halos].filter(([,ids])=>[...ids].some(id=>id!==room.id)).map(([id])=>id));
      spanRoute(level,[room.cx,room.cy],end,blocked,null,null,null,network?.spans);
      const path=dungeon.settings.theme==='settlement'?streetPath(level,room,null,end,blocked,existing,network,streets,side):
        route([room.cx,room.cy],end,width,height,blocked,existing,null,fortNetwork);
      const {entranceStyle,theme:location}=dungeon.settings;
      const grand=['castle','palace','temple','fortress','monastery','dragon'].includes(location);
      const span=i?1:entranceStyle==='narrow'?1:entranceStyle==='grand'||location==='sewer'?5:
        entranceStyle==='open'?3:location==='dragon'&&dragonAge(dungeon.settings)<2?3:grand?5:enclosure||theme.natural||['inn','mine','tower','foundry'].includes(location)?3:1;
      const x=side==='east'?width-inset:inset,y=side==='south'?height-inset:inset,extra=(span-1)/2;
      const opening=side==='north'||side==='south'?[[end[0]-extra,y],[end[0]+1+extra,y]]:[[x,end[1]-extra],[x,end[1]+1+extra]];
      Object.assign(dungeon.entrances[i],{id:`entrance-${i}`,roomId:room.id,level:index,path,opening,name:(enclosure?['Main gate','Postern','Side gate']:theme.natural?['Cave mouth','Side fissure','Upper sinkhole']:['Main entrance','Service entrance','Side entrance'])[i]});
      const entry=dungeon.entrances[i];
      if(!i&&level.coast)entry.name=level.coast==='coast'?'Fishing Wharf':'Beach Road';
      if(network||fortNetwork){
        classify(dungeon.settings,entry,room);
        (network??fortNetwork).accept({...entry,required:true});
      }
      widen(dungeon,entry,i?(streets?2:location==='mine'?3:1):span,owners);
      if(!enclosure)entry.name+=' — '+approachPlan(dungeon,entry).name;
    }
  }
}

function buildAdventure(dungeon) {
  const random=rng(`${dungeon.seed}/adventure`),theme=THEMES[dungeon.settings.theme],rooms=dungeon.rooms;
  dungeon.factions=[];
  dungeon.revelations=dungeon.settings.clues?[{id:'truth-1',text:theme.truth,essential:rooms.length>=3}]:[];
  const witnesses=random.shuffle(rooms).slice(0,3);
  dungeon.clues=dungeon.settings.clues?witnesses.map((room,i)=>({id:`clue-${i}`,roomId:room.id,revelationId:'truth-1',medium:['Inscription','Physical evidence','Witness testimony'][i],text:theme.evidence[i],checkRequired:false})):[];
  dungeon.environment={id:'waterworks',name:'The old waterworks',state:dungeon.settings.condition==='flooded'?'high':'low',controlRoomId:rooms.find(r=>/pump|sluice|cistern|reservoir|well|underground pool/i.test(r.purpose))?.id??rooms.find(r=>THEMES[r.siteTheme??dungeon.settings.theme].rooms[r.templateIndex][1]==='infrastructure')?.id??rooms.at(-1).id,affectedRoomIds:[]};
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
    sewer:['The Drains of #','# Culverts'],cellars:['# Vaults','The Cellars at #'],
    civic:['# Charter House','# Civic Hall'],hideout:['# Landing','The Den at #'],inn:['The # Arms','# Lodge'],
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
  const vault=roomIndex('dragon','Hoard Vault');
  const landing=roomIndex('dragon','Sleeping Ledge');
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

export function generateDungeon(input={},locationId=undefined) {
  const settings=normalizeSettings(input),random=rng(`${settings.seed}/identity`),theme=THEMES[settings.theme];
  const dungeon={schemaVersion:1,generatorVersion:VERSION,id:`dungeon-${settings.seed.replace(/[^a-z0-9_-]/gi,'-')}`,seed:settings.seed,name:siteName(settings.theme,theme.names,random),settings,levels:[],rooms:[],connections:[],entrances:[],illustrationRevision:0};
  const floors=settings.floorPlan==='stacked'?1:settings.levels;
  let offset=0;
  const streets=[];
  for(let i=0;i<floors;i++){const count=Math.floor(settings.rooms/floors)+(i<settings.rooms%floors?1:0);streets.push(buildLevel(dungeon,i,count,offset));offset+=count;}
  if(settings.theme==='tower')alignSpire(dungeon);
  if(isPremises(settings)){
    const origins=dungeon.levels.map(l=>dungeon.rooms.find(r=>r.level===l.index&&r.plannedRole===0));
    const y=Math.max(...origins.map(r=>r.cy)),height=y+Math.max(...dungeon.levels.map(l=>l.height-origins[l.index].cy));
    const width=Math.max(...dungeon.levels.map(l=>l.width));
    for(const l of dungeon.levels){
      const dx=origins[0].cx-origins[l.index].cx,dy=y-origins[l.index].cy;
      for(const r of dungeon.rooms.filter(r=>r.level===l.index)){r.x+=dx;r.cx+=dx;r.y+=dy;r.cy+=dy;}
      Object.assign(l,{width,height});
    }
  }
  for(let l=0;l<floors-1;l++){
    const upper=dungeon.rooms.filter(r=>r.level===l),lower=dungeon.rooms.filter(r=>r.level===l+1);
    const tower=settings.theme==='tower';
    const landing=rooms=>rooms.find(r=>r.structure==='rotunda');
    const arrival=tower?landing(lower):lower.find(r=>r.plannedRole===0)??lower[1];
    const departure=tower?landing(upper):upper[1];
    const secondary=lower.filter(r=>r!==arrival).at(-2);
    const back=upper.at(-2);
    const landings=[[departure,arrival]];
    if(settings.theme==='prison'){
      const hall=rooms=>rooms.find(r=>r.plannedRole===5);
      landings[0]=[hall(upper),hall(lower)];
    }
    if(isPremises(settings)){
      const roles=settings.theme==='inn'?[0,3]:[0,4];
      for(const [i,role] of roles.entries()){
        landings[i]=[upper.find(r=>r.plannedRole===role),lower.find(r=>r.plannedRole===role)];
      }
    }else if(!tower&&settings.theme!=='prison')landings.push([back,secondary]);
    for(const [i,[a,b]] of landings.entries()){
      dungeon.connections.push({id:`stairs-${l}-${i}`,a:a.id,b:b.id,kind:'stairs',required:true,
        benefit:i===0?'Broad public stair.':'Secondary maintenance stair: an alternative vertical approach.'});
    }
  }
  if(settings.theme==='settlement'){
    dungeon.name=townName(settings);
    assignTown(dungeon);
  }else if(settings.theme==='tower')assignSpire(dungeon);
  else if(!isPremises(settings))assignPurposes(dungeon);
  for(const level of dungeon.levels.slice())routeLevel(dungeon,level,streets[level.index]);
  if(settings.theme==='settlement')stackTown(dungeon);
  else if(settings.floorPlan==='stacked')stackSite(dungeon);

  // Assign the first key by the actual opening, after all routes are
  // carved. Do not change IDs, seeded layout order or graph references.
  const west=entryFields.some(k=>settings[k])?dungeon.entrances[0]:dungeon.entrances.reduce((a,b)=>b.opening[0][0]<a.opening[0][0]?b:a);
  const arrival=dungeon.rooms.find(r=>r.id===west.roomId);
  dungeon.rooms[0].number=arrival.number;
  arrival.number=1;
  routeStairs(dungeon);
  for(const loft of dungeon.rooms.filter(r=>r.structure==='hayloft')){
    const below=dungeon.rooms.find(r=>r.level===loft.level-1&&['stable','hayloft'].includes(r.structure));
    if(below)dungeon.connections.push({id:'loft-'+loft.id,kind:'stairs',access:'ladder',required:true,
      a:below.id,b:loft.id,benefit:'A timber ladder inside the stable block leads to the hayloft.'});
  }
  if(isDen(settings.theme)&&settings.rooms===1)dungeon.rooms[0].templateIndex=roomIndex(settings.theme,plannedName(settings.theme,{plannedRole:1}));
  if(settings.theme==='dragon')placeHoard(dungeon);
  buildAdventure(dungeon);
  for(const r of dungeon.rooms)r.purpose=THEMES[r.siteTheme??settings.theme].rooms[r.templateIndex][0];
  placeLandmarks(dungeon);
  if(settings.theme==='settlement')partitionHomes(dungeon);
  const stairs=stairPlan(dungeon);
  const plans=dungeon.levels.map(l=>architecturalPlan(dungeon,l.index));
  for(const room of dungeon.rooms)populateRoom(dungeon,room,0,stairs,plans[room.level]);
  initializeWorld(dungeon,locationId);
  writeHistory(dungeon);
  dungeon.validation=validateDungeon(dungeon);return dungeon;
}

export function addStorey(model,id){
  const d=clone(model),source=d.rooms.find(r=>r.id===id);
  const added=extendBuilding(d,source);
  indexRooms(d,added);
  for(const room of added)populateRoom(d,room);
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw new Error(d.validation.errors.join(' '));
  return d;
}

// Apply a new occupation or condition without resetting play, geometry or edits.
export function applyCondition(dungeon,condition){
  if(!Object.hasOwn(CONDITIONS,condition))throw new Error('Unknown condition.');
  const old=dungeon.settings.condition;
  if(old===condition)return false;
  dungeon.settings.condition=condition;
  const state=CONDITIONS[condition];
  if(old==='flooded'||condition==='flooded')dungeon.environment.state=condition==='flooded'?'high':'low';
  const landings=stairPlan(dungeon);
  for(const room of dungeon.rooms)if(!room.locked)populateRoom(dungeon,room,room.revision,landings);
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
  const templates=THEMES[r.siteTheme??d.settings.theme].rooms;
  const index=Number(change.templateIndex??r.templateIndex);
  if(!Number.isInteger(index)||!templates[index])throw new Error('Unknown room purpose.');
  if(!r.siteTheme&&d.settings.theme==='settlement'&&outdoors.has(templates[index][0])&&(r.level||d.rooms.some(q=>q.above===r.id)))
    throw new Error('Outdoor plots need a ground site with no rooms above.');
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
    for(const p of r.cells)for(const q of floor.drum||floor.partitioned?[p]:[p,...neighbors(...p)])near.add(key(...q));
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
    const context=roomContext(d,r);
    if(r.design)r.design.density=density;
    furnishRoom(context,r,random);
    describeRoom(context,r,random);
    if(context.settings.theme==='settlement')describePlot(d,r);
    if(r.locked)Object.assign(r,saved);
  }
  d.validation=validateDungeon(d);
  if(!d.validation.valid)throw new Error(d.validation.errors[0]);
  return d;
}
