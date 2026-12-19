import {validArea} from './elevation.js';
import {restoreWorld} from '../world/identity.js';
import {checkChronicle} from '../world/chronicle-check.js';
import {storyKey} from './chronicle.js';
import {validateMarket} from '../world/market.js';
import {roadWidths} from './roads.js';
import {presets} from './lighting.js';
import {THEMES,CONDITIONS} from '../content/themes.js';
import {key,neighbors} from './random.js';
import {floorSet} from './geometry.js';

import {footprint,overlaps,validSize} from './footprint.js';
import {compatible,validTop} from './tabletop.js';
import {curiosityPieces} from '../content/inn-goods.js';
import {curiositySite} from '../illustration/curiosity-site.js';
import {checkPlant} from './vegetation.js';
import {facing,harbourSizes,depthFor} from './coast.js';
export function reachable(rooms,connections,start,publicOnly=false) {
  const seen=new Set(),queue=[start];
  const edges=publicOnly?connections.filter(c=>!['secret','locked'].includes(c.kind)):connections;
  const adjacency=new Map(rooms.map(r=>[r.id,[]]));
  for(const c of edges){adjacency.get(c.a)?.push(c.b);adjacency.get(c.b)?.push(c.a);}
  while(queue.length){const id=queue.shift();if(seen.has(id))continue;seen.add(id);for(const next of adjacency.get(id)??[])if(!seen.has(next))queue.push(next);}
  return seen;
}

export function validateDungeon(dungeon) {
  const errors=[],warnings=[],{rooms,connections}=dungeon;
  const ids=new Set(rooms.map(r=>r.id));
  if(ids.size!==rooms.length)errors.push('Duplicate room IDs.');
  if(rooms.length && reachable(rooms,connections,rooms[0].id,true).size!==rooms.length){
    const publicBeforeEdits=connections.filter(c=>!['secret','locked'].includes(c.kind)||
      [c.doorEnds?.a,c.doorEnds?.b].some(v=>v==='secret'||v==='locked'));
    if(reachable(rooms,publicBeforeEdits,rooms[0].id).size===rooms.length)
      warnings.push('Some rooms require finding a secret door or opening a lock.');
    else errors.push('A mandatory room depends on a secret or locked route.');
  }
  for(const c of connections)if(!ids.has(c.a)||!ids.has(c.b))errors.push(`Broken connection ${c.id}.`);
  let floorCells=0;
  for(const level of dungeon.levels){
    if(!rooms.some(r=>r.level===level.index)){errors.push('Empty floor.');continue;}
    const occupied=new Set();
    for(const r of rooms.filter(r=>r.level===level.index)){
      const set=new Set(r.cells.map(p=>key(...p)));
      if(!set.has(key(r.cx,r.cy)))errors.push(`Room ${r.number} has no traversable center.`);
      for(const [x,y] of r.cells){const id=key(x,y);if(occupied.has(id))errors.push(`Room overlap at ${id}.`);occupied.add(id);if(x<0||y<0||x>=level.width||y>=level.height)errors.push(`Room ${r.number} outside map bounds.`);}
      const reserved=new Set();
      for(const c of connections.filter(c=>c.path&&(c.a===r.id||c.b===r.id)))for(const p of c.path)reserved.add(key(...p));
      for(const e of dungeon.entrances.filter(e=>e.roomId===r.id))for(const p of e.path)reserved.add(key(...p));
      const furniture=new Map();
      for(const a of r.assets){
        if(['hidden','editLocked'].some(k=>a[k]!==undefined&&typeof a[k]!=='boolean')||
          a.group!==undefined&&(typeof a.group!=='string'||a.group.length>56)||a.artVariant!==undefined&&![0,1,2].includes(a.artVariant))errors.push('Invalid item metadata.');
        if(a.top!==undefined&&(!Array.isArray(a.top)||a.top.length>40||a.top.some((o,i)=>
          !o||!compatible(a,o.type)||![.25,.5,.75,1].includes(o.size)||
          ![o.u,o.v,o.rotation].every(Number.isFinite)||![0,1,2].includes(o.variant)||
          !validTop(a,o,a.top.slice(0,i)))))errors.push('Invalid tabletop in room '+r.number+'.');
        if((a.width!==undefined||a.depth!==undefined)&&(!validSize(a.width)||!validSize(a.depth))){
          errors.push('Invalid item size.');continue;
        }
        if(a.freeform===true){
          if(![a.x,a.y,a.rotation].every(Number.isFinite)||a.x<0||a.y<0||a.x>=level.width||a.y>=level.height)
            errors.push('Manual item outside the map.');
          continue;
        }
        for(const p of footprint(a)){
          const id=key(...p),others=furniture.get(id)??[];
          if(!set.has(id)||reserved.has(id)||others.some(b=>overlaps(a,b)))errors.push('Invalid furnishing footprint in room '+r.number+'.');
          others.push(a);furniture.set(id,others);
        }
      }
    }
    const floor=floorSet(dungeon,level.index);floorCells+=floor.size;
    const first=rooms.find(r=>r.level===level.index),queue=[[first.cx,first.cy]],seen=new Set();
    // Detached upper floors connect through the storey below. The public
    // graph check above still requires a route from the entrance to each.
    if(level.storey||rooms.some(r=>r.level===level.index&&r.structure==='hayloft')){
      queue.length=0;
      for(const c of connections)if(c.kind==='stairs'){
        const a=rooms.find(r=>r.id===c.a),b=rooms.find(r=>r.id===c.b);
        if(a?.level===level.index&&b?.level===level.index-1)queue.push([a.cx,a.cy]);
        if(b?.level===level.index&&a?.level===level.index-1)queue.push([b.cx,b.cy]);
      }
    }
    while(queue.length){const p=queue.pop(),id=key(...p);if(seen.has(id)||!floor.has(id))continue;seen.add(id);for(const q of neighbors(...p))if(!seen.has(key(...q)))queue.push(q);}
    if(seen.size!==floor.size)errors.push(`Floor ${level.index+1} has disconnected geometry.`);
    for(const c of connections.filter(c=>c.level===level.index&&c.path)){
      for(let i=1;i<c.path.length;i++)if(Math.abs(c.path[i][0]-c.path[i-1][0])+Math.abs(c.path[i][1]-c.path[i-1][1])!==1)errors.push(`Discontinuous path ${c.id}.`);
    }
  }
  for(const revelation of dungeon.revelations??[]){
    const clues=(dungeon.clues??[]).filter(c=>c.revelationId===revelation.id);
    if(revelation.essential&&(new Set(clues.map(c=>c.roomId)).size<3||clues.some(c=>c.checkRequired)))errors.push('Essential revelation lacks three independently available clues.');
  }
  const cycles=connections.length-rooms.length+1;
  if(cycles<1)warnings.push('No alternate exploration circuit. Increase route complexity.');
  if(dungeon.entrances.length<2)warnings.push('Only one surface approach.');
  return {valid:errors.length===0,errors:[...new Set(errors)],warnings,rooms:rooms.length,levels:dungeon.levels.length,cycles,entrances:dungeon.entrances.length,floorCells};
}

// JSON is untrusted. Enforce the bounded, versioned model before drawing or compiling it.
export function importDungeon(text) {
  if(text.length>12_000_000)throw new Error('Dungeon file exceeds 12 MB.');
  const d=JSON.parse(text);
  const fail=()=>{throw new Error('Invalid or unsupported Delve Forge file.');};
  if(!d||d.schemaVersion!==1||typeof d.seed!=='string'||typeof d.name!=='string'||!d.settings)fail();
  if(!Array.isArray(d.rooms)||d.rooms.length<1||d.rooms.length>150||!Array.isArray(d.levels)||d.levels.length<1||d.levels.length>24)fail();
  if(!Array.isArray(d.connections)||d.connections.length>700||!Array.isArray(d.entrances)||d.entrances.length>26)fail();
  for(const name of ['factions','history','clues','revelations','events'])if(!Array.isArray(d[name])||d[name].length>500)fail();
  const roster=a=>Array.isArray(a)&&a.length<=1200&&a.every(m=>m&&typeof m.name==='string'&&typeof m.room==='string'&&
    (m.relatives===undefined||(Array.isArray(m.relatives)&&m.relatives.length<=150&&m.relatives.every(t=>t&&typeof t.name==='string'&&typeof t.room==='string'))));
  if(d.households!==undefined&&(!Array.isArray(d.households)||d.households.length>150||
    d.households.some(f=>!f||!roster(f.members)||!Array.isArray(f.sites)||f.sites.length>150)))fail();
  if(d.factions.some(f=>!f||!Array.isArray(f.territory)||(f.members!==undefined&&!roster(f.members))))fail();
  const point=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=300);
  // Keep the original art, labels and authored geometry of legacy maps.
  if(d.settings.theme==='brewery'){
    d.settings.theme='cellars';delete d.settings.brewerySite;
    d.settings.planForm='auto';
  }
  // Older inn maps predate the selector and were exclusively underground.
  if(d.settings.theme==='inn'&&d.settings.innSetting===undefined)d.settings.innSetting='caves';
  if(!Object.hasOwn(THEMES,d.settings.theme)||!Object.hasOwn(CONDITIONS,d.settings.condition))fail();
  for(const [i,l] of d.levels.entries())if(l.origin!==undefined||l.location!==undefined){
    if(!Number.isInteger(l.origin)||l.origin<1||l.origin>i||d.levels[l.origin].origin!==l.origin||
      !Object.hasOwn(THEMES,l.location?.theme)||typeof l.location.seed!=='string')fail();
  }
  for(const r of d.rooms)if(r.siteTheme!==undefined&&(!Object.hasOwn(THEMES,r.siteTheme)||!THEMES[r.siteTheme].rooms[r.templateIndex]))fail();
  for(const l of d.levels)if(l.darknessLevel!==undefined&&(!Number.isFinite(l.darknessLevel)||l.darknessLevel<0||l.darknessLevel>1))fail();
  for(const l of d.levels)if(l.drum){
    const {x,y,radius}=l.drum;
    if(!point([x,y])||!Number.isInteger(radius)||radius<1||x-radius<0||y-radius<0||x+radius>=l.width||y+radius>=l.height)fail();
  }
  for(const l of d.levels){
    if(l.coast!==undefined&&(!['coast','shore'].includes(l.coast)||!Object.hasOwn(facing,l.coastSide??'west')||
      !Object.hasOwn(harbourSizes,l.harbourSize??'small')||l.riverBank!==depthFor(l.harbourSize)))fail();
    if(!l.coast&&(l.coastSide!==undefined||l.riverBank!==undefined&&l.riverBank!==20))fail();
  }
  for(const l of d.levels)if(l.elevations!==undefined){
    if(!Array.isArray(l.elevations)||l.elevations.length>64||!l.elevations.every(a=>validArea(l,a)))fail();
  }
  for(const l of d.levels)if(l.plantEdits!==undefined){
    if(!Array.isArray(l.plantEdits)||l.plantEdits.length>4000)fail();
    for(const o of l.plantEdits)checkPlant(l,o);
  }
  for(const l of d.levels)if(l.rift&&(![0,1].includes(l.rift.axis)||!Number.isInteger(l.rift.at)||l.rift.at<5||l.rift.at>=(l.rift.axis?l.height:l.width)-5))fail();
  for(const [i,l] of d.levels.entries())if(l.index!==i||!Number.isInteger(l.width)||!Number.isInteger(l.height)||l.width<1||l.height<1||l.width>300||l.height>300)fail();
  for(const r of d.rooms){
    if(typeof r.id!=='string'||!d.levels[r.level]||!Number.isInteger(r.number)||!point([r.cx,r.cy])||!Array.isArray(r.cells)||r.cells.length>((d.levels[r.level].location?.theme??d.settings.theme)==='dragon'||r.shape==='joined'||d.levels[r.level].partitioned||d.levels[r.level].drum?600:200)||!r.cells.every(point)||!Array.isArray(r.assets)||r.assets.length>(r.shape==='joined'?300:50))fail();
    for(const prop of ['name','description','purpose','zone','discovery'])if(typeof r[prop]!=='string'||r[prop].length>20000)fail();
    if(r.anchors!==undefined&&(!Array.isArray(r.anchors)||r.anchors.length>150||!r.anchors.every(point)))fail();
    if(r.extraFeatures!==undefined&&(!Array.isArray(r.extraFeatures)||r.extraFeatures.length>150||
      r.extraFeatures.some(f=>!f||!['name','action','effect'].every(k=>typeof f[k]==='string'))))fail();
    if(!r.feature||!['name','action','effect'].every(k=>typeof r.feature[k]==='string'))fail();
    for(const a of r.assets)if(typeof a.type!=='string'||![a.x,a.y,a.rotation,a.scale].every(Number.isFinite)||a.scale<.1||a.scale>3)fail();
  }
  for(const c of [...d.connections,...d.entrances]){
    if(c.bends!==undefined&&(!Array.isArray(c.bends)||c.bends.length>32||!c.bends.every(point)))fail();
    if(c.roadClass!==undefined&&!Object.hasOwn(roadWidths,c.roadClass))fail();
    if(c.roadWidth!==undefined&&(!Number.isFinite(c.roadWidth)||c.roadWidth<.25||c.roadWidth>5))fail();
    if(c.width!==undefined&&(!Number.isInteger(c.width)||c.width<1||c.width>5))fail();
    if(c.shoulders!==undefined&&(!Array.isArray(c.shoulders)||c.shoulders.length>12000||!c.shoulders.every(point)))fail();
    if(c.doorCounts!==undefined&&(!c.doorCounts||typeof c.doorCounts!=='object'||Array.isArray(c.doorCounts)||
      Object.entries(c.doorCounts).some(([side,n])=>!['a','b'].includes(side)||!Number.isInteger(n)||n<1||n>5)))fail();
    if(c.doorEnds===undefined)continue;
    if(!c.doorEnds||typeof c.doorEnds!=='object'||Array.isArray(c.doorEnds)||
      Object.entries(c.doorEnds).some(([k,v])=>!['a','b'].includes(k)||![true,false,'normal','secret','locked'].includes(v)))fail();
  }
  for(const c of d.connections){
    if(typeof c.id!=='string'||typeof c.a!=='string'||typeof c.b!=='string'||!['passage','shortcut','locked','secret','stairs'].includes(c.kind))fail();

    if(c.kind!=='stairs'&&(!Array.isArray(c.path)||c.path.length>3000||!c.path.every(point)||!Array.isArray(c.doors)||c.doors.length>10||!c.doors.every(p=>point(p.a)&&point(p.b))))fail();
  }
  for(const e of d.entrances)if(!Array.isArray(e.path)||e.path.length>3000||!e.path.every(point)||!Array.isArray(e.opening)||e.opening.length!==2||!e.opening.every(point))fail();
  if(d.lightEdits!==undefined){
    if(!Array.isArray(d.lightEdits)||d.lightEdits.length>3000)fail();
    for(const l of d.lightEdits){
      if(!l||typeof l.id!=='string'||!Number.isInteger(l.level)||!d.levels[l.level])fail();
      if(l.removed===true)continue;
      if(!Object.hasOwn(presets,l.type)||!/^#[a-f0-9]{6}$/i.test(l.color)||
        ![l.x,l.y,l.bright,l.dim].every(Number.isFinite)||l.bright<0||l.dim<=l.bright||l.dim>120||
        (l.anchor&&![l.dx,l.dy].every(Number.isFinite)))fail();
    }
  }
  if(!d.environment||!Array.isArray(d.environment.affectedRoomIds)||!['high','low'].includes(d.environment.state))fail();
  restoreWorld(d,fail);
  if(d.world.chronicle!==undefined)checkChronicle(d,d.storyKey===storyKey(d));
  if(d.world.pf2e!==undefined)validateMarket(d.world.pf2e);
  d.validation=validateDungeon(d);if(!d.validation.valid)throw new Error(d.validation.errors.join(' '));
  // Older inns painted the attraction over the completed map. Keep its
  // location and leave the rest of the saved furniture untouched.
  for(const r of d.rooms){
    const f=r.extraFeatures?.find(f=>Object.hasOwn(curiosityPieces,f.motif));
    if(!f||f.furnished||r.assets.length>=(r.shape==='joined'?300:50))continue;
    const spot=curiositySite(d,r);
    if(!spot)continue;
    const [,w,h]=curiosityPieces[f.motif];
    const depth=w>5&&spot.radius<.95?.75:1;
    r.assets.push({type:f.motif,x:spot.x,y:spot.y,rotation:Math.round(spot.angle*180/Math.PI+360)%360,
      width:depth*w/h,depth,scale:.76,variant:0,zone:'Inn curiosities',generated:true,freeform:true});
    f.furnished=true;
  }
  return d;
}
