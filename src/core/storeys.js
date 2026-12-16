import {deeperRoom} from './stairs.js';
import {roomIndex} from '../content/catalog.js';
import {clone,rng} from './random.js';
import {THEMES} from '../content/themes.js';
import {outdoors} from '../content/settlement.js';
import {exterior} from './site-details.js';

const purpose=(d,r)=>r.purpose??THEMES[d.settings.theme].rooms[r.templateIndex][0];
function building(d,r){
  if(d.settings.theme==='settlement')return !outdoors.has(purpose(d,r));
  if(r.structure==='keep')return true;
  return r.structure!=='court'&&!/^(Inner Bailey|Training Yard|Muster Yard|Cloister|Courtyard|Garden|Cistern|Well)$/i.test(purpose(d,r));
}

export function canBuildAbove(d,r){
  if(!r||r.siteTheme||r.level&&!d.levels[r.level].storey)return false;
  const next=d.levels[r.level+1];
  return exterior.has(d.settings.theme)&&building(d,r)&&r.level<2&&d.rooms.length<150&&
    (!next||next.storey&&!next.location)&&!d.rooms.some(q=>q.above===r.id);
}

// Detached blocks have independent vertical circulation. Only interior
// connections travel upstairs. A yard road must never become a sky bridge.
function stack(d,base,index){
  const ground=d.levels[0];
  if(!d.levels[index])d.levels.push({index,id:'level-'+index,storey:true,
    width:ground.width,height:ground.height,name:'Storey '+(index+1),
    planForm:ground.planForm,...(ground.keepShape?{keepShape:ground.keepShape}:{}),...(ground.compact?{compact:true}:{})});
  const templates=THEMES[d.settings.theme].rooms;
  const random=rng(d.seed+'/storey/'+index+'/'+base[0].id);
  const candidates=random.shuffle(templates.map((t,i)=>i).filter(i=>
    /apartments|hall|quarters|barracks|armory|chamber|library|study|store|infirmary|dormitory|scriptorium|chapel|treasury|bedroom|gallery|office|archive|laboratory|shrine|tower/i.test(templates[i][0])&&
    !/gate|cistern|forge|yard|court|well|cellar|underground/i.test(templates[i][0])));
  const copies=new Map();
  for(const r of base){
    const number=Math.max(...d.rooms.map(q=>q.number))+1;
    let id='room-'+number;
    while(d.rooms.some(q=>q.id===id))id+='-up';
    const room={id,number,level:index,above:r.id,locked:false,assets:[],
      templateIndex:candidates.find(i=>i!==r.templateIndex)??r.templateIndex};
    if(d.settings.theme==='settlement'){
      const use=purpose(d,r);
      const upstairs=/Inn|Hostel|Boarding|Guest/.test(use)?'Guest Rooms':
        /Guild|Town Hall|Temple/.test(use)?'Guild Archive':
        /Trading|Money|Assay|Meeting/.test(use)?'Counting Room':'Family Lodging';
      room.templateIndex=roomIndex(d.settings.theme,upstairs);
      room.district=r.district;
    }
    if(candidates.length&&d.settings.theme!=='settlement')candidates.push(...candidates.splice(candidates.indexOf(room.templateIndex),1));
    for(const k of ['cx','cy','x','y','w','h','cells','shape','corner','structure','anchors','density'])
      if(r[k]!==undefined)room[k]=clone(r[k]);
    copies.set(r.id,room);
    d.rooms.push(room);
  }
  const links=d.connections.filter(c=>c.path&&copies.has(c.a)&&copies.has(c.b)&&
    (d.settings.theme==='monastery'||c.outdoor===false||base[0].structure==='keep'&&c.required));
  for(const c of links){
    const a=copies.get(c.a),b=copies.get(c.b);
    d.connections.push({...clone(c),id:'upper-'+c.id,a:a.id,b:b.id,level:index,outdoor:false,
      benefit:'Interior passage between upper chambers.'});
  }
  // One aligned stair per connected block, including isolated towers.
  const pending=new Set(copies.keys());
  const arrival=d.rooms.find(r=>r.id===d.entrances[0]?.roomId)??base[0];
  const incoming=d.connections.find(c=>c.kind==='stairs'&&pending.has(c.b));
  const start=base.find(r=>r.id===incoming?.b)??arrival;
  const first=deeperRoom(d,base,start);
  for(const r of [first,...base.filter(q=>q!==first)]){
    if(!pending.delete(r.id))continue;
    const upper=copies.get(r.id);
    d.connections.push({id:'stair-'+upper.id,a:r.id,b:upper.id,kind:'stairs',required:true,
      benefit:'Stairs between floors '+index+' and '+(index+1)+'.'});
    const queue=[r.id];
    for(const id of queue)for(const c of links){
      if(c.kind==='secret'||c.kind==='locked'||(c.a!==id&&c.b!==id))continue;
      const other=c.a===id?c.b:c.a;
      if(pending.delete(other))queue.push(other);
    }
  }
  return [...copies.values()];
}

export function stackTown(d){
  const random=rng(d.seed+'/heights'),s=d.settings;
  const lots=d.rooms.filter(r=>!r.siteTheme&&building(d,r));
  for(const r of lots){
    const name=purpose(d,r);
    const tall=/Inn|Hostel|Boarding|Guildhall|Town Hall/.test(name);
    const low=/Farmhouse|Forge|Smelter|Stable|Mill|Smithy|Sawmill|Granary/.test(name);
    const height=tall?(s.rooms>=24?3:2):low?1:random()<Math.min(.76,s.rooms/64)?(random()<.22?3:2):1;
    let last=r;
    for(let i=1;i<Math.min(height,s.levels)&&d.rooms.length<150;i++)last=stack(d,[last],i)[0];
  }
  for(const l of d.levels.slice(1))l.name='Upper storey '+l.index;
}

export function stackSite(d){
  const ground=d.rooms.filter(r=>building(d,r));
  let main=d.settings.theme==='monastery'?ground:ground.filter(r=>r.structure==='keep');
  if(!main.length)main=[ground.find(r=>r.plannedRole===1)??ground[0]];
  const others=ground.filter(r=>!main.includes(r));
  for(let i=1;i<d.settings.levels;i++){
    main=stack(d,main,i);
    if(i<d.settings.outbuildingFloors)for(const [j,r] of others.entries())others[j]=stack(d,[r],i)[0];
  }
}

export function extendBuilding(d,r){
  if(!canBuildAbove(d,r))throw new Error('No available storey above this room.');
  const base=d.settings.theme==='monastery'?d.rooms.filter(q=>q.level===r.level&&building(d,q)):r.structure==='keep'?d.rooms.filter(q=>q.level===r.level&&q.structure==='keep'):[r];
  if(d.rooms.length+base.length>150)throw new Error('Adding this storey would exceed 150 rooms.');
  if(base.some(q=>!canBuildAbove(d,q)))throw new Error('Part of this building already has a floor above it.');
  return stack(d,base,r.level+1);
}
