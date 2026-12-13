import {wilderness} from '../content/wilderness.js';
import {stations} from '../content/stations.js';
import {nestingRooms} from './traces.js';
import {THEMES,CONDITIONS} from '../content/themes.js';
import {key,neighbors} from './random.js';

// Each recipe has a focal piece, repeated working groups, and wall storage.
// A group is accepted in full or retried elsewhere. Coordinates are local
// to an aisle running from the approach (+y) to the far end (-y).
const recipes={
  'Muster Yard':['firepit','camp','crate barrel rope'],
  'Inner Bailey':['well','stores','barrel crate rope'],
  'Cell Block':['drain','cells','basin stool'],
  'Solitary Cell':['bedroll','cells','basin'],
  'Exercise Yard':['well','yard','bench drain'],
  'Extraction Face':['crystal','mining','rope basket workbench'],
  'Ore Sorting Floor':['workbench','mining','basket ingots crate'],
  'Reading Hall':['lectern','writing','bookshelf bookshelf scrolls'],
  'Closed Stacks':['bookshelf','library','scrolls lectern'],
  Observatory:['orrery','observation','desk map crystal'],
  'Summoning Circle':['sigil','ritual','candles scrolls'],
  'Ritual Chamber':['sigil','ritual','altar candles'],
  'Main Sluice':['pump','plumbing','drain drain wheel'],
  'Settling Tank':['vat','washing','drain reeds'],
  'Beacon Chamber':['brazier','signals','coals bell map'],
  'Common Room':['counter','dining','cask hearth jars'],
  'Cargo Cavern':['crate','stores','rope cask chest'],
  'Fermentation Hall':['vat','brew','cask barrel sacks'],
  'Furnace Hall':['forge','smith','ingots coals workbench'],
  'Cave Mouth':['rock','stones','reeds rock'],
  Gatehouse:['counter','watch','rack shields locker brazier'],
  'Guard Hall':['counter','watch','shields rack locker brazier'],
  Cloister:['font','colonnade','statue bench bell'],
  Sanctuary:['altar','worship','lectern font candles shrine'],
  Chapel:['altar','worship','candles lectern shrine'],
  Scriptorium:['lectern','writing','bookshelf scrolls bookshelf'],
  Refectory:['hearth','dining','cask jars counter'],
  'Great Hall':['brazier','dining','statue cask shields'],
  Dormitory:['locker','sleep','chest basin locker'],
  Barracks:['rack','sleep','locker shields chest'],
  Reliquary:['shrine','relics','candles chest niches'],
  Cistern:['well','plumbing','drain basin jars'],
  Washhouse:['basin','washing','drain pump bench'],
  "Abbot’s Study":['desk','library','scrolls map chest chair'],
  Ossuary:['niches','remains','urn bones skull niches'],
  Kitchen:['hearth','cooking','sacks jars barrel counter'],
  'Mess Kitchen':['hearth','cooking','sacks jars cask counter'],
  Pantry:['counter','stores','basket jars sacks'],
  'Provision Store':['locker','stores','cask sacks crate'],
  Infirmary:['basin','medical','jars locker desk'],
  'Throne Hall':['throne','colonnade','brazier statue shields'],
  Forge:['forge','smith','coals ingots rack workbench'],
  Workshop:['workbench','craft','rack ingots locker'],
  Armory:['locker','equipment','chest workbench shields'],
  Treasury:['chest','treasure','locker crate coins'],
  'Sealed Treasury':['chest','treasure','statue urn coins'],
  'Ancestral Vault':['statue','burials','shields candles urn'],
  Brewhouse:['vat','brew','sacks pump cask'],
  'Pump Room':['pump','plumbing','drain workbench barrel'],
  'Mourning Hall':['bier','worship','font candles statue'],
  'Family Vault':['shrine','burials','urn statue candles'],
  'Embalming Room':['basin','embalm','drain jars workbench'],
  'Preparation Room':['counter','embalm','jars drain basin'],
  "Gravekeeper’s Room":['bed','writing','locker chest hearth'],
  'Memorial Gallery':['statue','memorial','niches candles urn'],
  'Bone Well':['well','remains','bones skull niches'],
  'Processional Hall':['statue','colonnade','brazier niches'],
  'Urn Chamber':['niches','urns','candles shrine'],
  'Offering Room':['altar','relics','coins candles urn'],
  Undercroft:['crate','stores','rope barrel jars'],
  'Spore Grotto':['caps','growth','root fungi'],
  'Root Cathedral':['root','roots','caps stalagmite'],
  'Crystal Hollow':['crystal','crystals','geode rock'],
  "Hunter’s Den":['firepit','camp','bones basket rope'],
  'Underground Pool':['reeds','shore','stalagmite rock'],
  'Fossil Gallery':['fossil','fossils','bones rock'],
  'Fungal Nursery':['caps','growth','basket fungi'],
  "Smuggler’s Cache":['chest','stores','rope coins sacks'],
  'Stone Garden':['stalagmite','stones','rock geode'],
  'Echo Chamber':['stalagmite','stones','crystal rock'],
  'Dripstone Hollow':['stalagmite','shore','reeds rock'],
  'Bat Roost':['nest','roots','bones skull'],
  'Harvest Camp':['firepit','camp','basket sacks caps'],
  'Glowcap Grove':['caps','growth','fungi root']
};
const groups={
  cells:'bedroll basin',yard:'bench',mining:'orecart rock',observation:'crystal scrolls',ritual:'candles',signals:'coals',
  watch:'desk chair',writing:'desk chair',library:'bookshelf',sleep:'bed chest',
  dining:'banquet bench bench',worship:'pew',colonnade:'pillar',relics:'chest candles',
  plumbing:'pump drain',washing:'vat basin',remains:'niches bones',cooking:'workbench cauldron',
  stores:'crate sacks barrel',medical:'cot stool',smith:'anvil basin',craft:'workbench stool',
  equipment:'rack',treasure:'chest coins',burials:'sarcophagus urn',brew:'vat cask',
  embalm:'slab jars',memorial:'statue candles',urns:'urn urn',
  growth:'fungi caps fungi',roots:'root fungi',crystals:'crystal geode',camp:'bedroll basket',
  shore:'reeds rock',fossils:'fossil bones',stones:'stalagmite rock'
};
const arranged=new Set(['cells','yard','ritual','sleep','medical','burials','colonnade','worship','memorial','writing','dining','equipment','library','urns']);
const wide=new Set(['banquet','bench','pew','bookshelf','workbench','rack','niches','locker','desk','counter','altar']);
const tall=new Set(['bed','cot','sarcophagus','slab','bedroll','bier']);
const loose=new Set(['bones','fungi','root','fossil','crystal','rock','geode','reeds','stalagmite','caps','nest']);
const small=new Set(['stool','candles','coins','jars','skull','bones','urn','basket','scrolls','chair','drain']);

export function furnishRoom(d,r,random){
  const purpose=THEMES[d.settings.theme].rooms[r.templateIndex][3]??r.purpose;
  const state=CONDITIONS[d.settings.condition];
  const wild=wilderness[d.settings.theme]?.rooms[r.templateIndex][1].split(' ');
  const [original,pattern,extra]=wild?[wild[0],'stones','']:recipes[r.purpose]??recipes[purpose];
  const colony=d.settings.condition==='nesting';
  const brood=colony&&nestingRooms(d).has(r.id);
  const focus=colony&&!brood&&original==='nest'?'bones':original;
  const cells=new Set(r.cells.map(p=>key(...p)));
  const reserved=new Set([key(r.cx,r.cy)]);
  // Orient the room from a real threshold. Prefer the public approach and
  // avoid putting the focal wall directly over a second door.
  const paths=d.entrances.filter(e=>e.roomId===r.id).map(e=>e.path);
  for(const c of d.connections)if(c.path&&(c.a===r.id||c.b===r.id))paths.push(c.a===r.id?c.path:c.path.slice().reverse());
  const thresholds=[];
  for(const path of paths){
    for(const [i,p] of path.entries()){
      if(!cells.has(key(...p)))continue;
      reserved.add(key(...p));
      if(path[i+1]&&!cells.has(key(...path[i+1])))thresholds.push(p);
    }
  }
  const ceremonial=['worship','colonnade','memorial','dining'].includes(pattern);
  const directions=[[0,1],[-1,0],[0,-1],[1,0]];
  function orientation([dx,dy]){
    const length=dx?r.w:r.h,breadth=dx?r.h:r.w;
    let score=arranged.has(pattern)?(length-breadth)*.7:0;
    for(const [i,[x,y]] of thresholds.entries()){
      const along=(x-r.cx)*dx+(y-r.cy)*dy,cross=Math.abs((x-r.cx)*dy-(y-r.cy)*dx);
      if(along>cross)score+=i===0?12:3;
      if(along<0&&cross<2)score-=ceremonial?14:4;
    }
    return score;
  }
  const scores=directions.map(orientation),turns=scores.indexOf(Math.max(...scores));
  const horizontal=turns%2===1;
  const point=(u,v)=>[r.cx+[u,-v,-u,v][turns],r.cy+[v,u,-v,-u][turns]];
  // A partition can be an even number of tiles wide. Always sample whole
  // tiles around the routing anchor, including its longer side.
  const rx=Math.max(r.cx-r.x,r.x+r.w-1-r.cx),ry=Math.max(r.cy-r.y,r.y+r.h-1-r.cy);
  const [a,b]=horizontal?[ry,rx]:[rx,ry];
  const sites=[];
  for(let v=-b;v<=b;v++)for(let u=-a;u<=a;u++){
    const p=point(u,v),id=key(...p);
    if(!cells.has(id)||reserved.has(id))continue;
    const wall=neighbors(...p).some(q=>!cells.has(key(...q)));
    const nearDoor=thresholds.some(([x,y])=>Math.abs(p[0]-x)+Math.abs(p[1]-y)<=1);
    sites.push({u,v,wall,nearDoor,jitter:random()});
  }
  const occupied=new Set(reserved);
  // Paths are reserved for walking. Keep the walkable component connected
  // to each fixture even when later groups fill in around an earlier one.
  const adjacency=new Map(r.cells.map(([x,y])=>[key(x,y),neighbors(x,y).map(q=>key(...q)).filter(id=>cells.has(id))]));
  const solid=new Set(),access=[];
  function reachable(taken,fixtures){
    const seen=new Set([key(r.cx,r.cy)]);
    for(const id of seen)for(const next of adjacency.get(id)){
      if(!taken.has(next)&&!solid.has(next))seen.add(next);
    }
    const accessible=edges=>edges.some(id=>seen.has(id));
    return access.every(accessible)&&fixtures.every(accessible);
  }
  r.assets=[];
  const amount=({stripped:.23,burned:.51,collapsed:.58,abandoned:.68,ruined:.59,evacuated:.72,blighted:.68,roots:.74,overgrown:.79,maintained:1.15,camp:1.2,garrison:1.12})[d.settings.condition]??1;
  const max=Math.min(['Inner Bailey','Muster Yard'].includes(r.purpose)?7:45,Math.max(4,Math.round(r.cells.length*(.085+(r.density??d.settings.density)*.00165)*amount)));
  const pool=purpose==='Underground Pool';
  const group=wild?wild.slice(1):groups[pattern].split(' ');
  const side=random()<.5?-1:1;
  // Local plans specify the first occupied square and the direction of the
  // object. Try an entire arrangement before committing any of its pieces.
  const piece=(type,u,v,angle=0)=>({type,u,v,angle});
  function install(plan){
    if(r.assets.length+plan.length>max)return false;
    const pending=[],taken=new Set(),fixtures=[];
    for(const {type,u,v,angle} of plan){
      const length=wide.has(type)||tall.has(type)?2:1;
      const across=angle%180?tall.has(type):wide.has(type);
      const tiles=[];
      for(let k=0;k<length;k++){
        const tx=u+(across?k:0),ty=v+(across?0:k);
        const p=point(tx,ty),id=key(...p);
        if(!cells.has(id)||occupied.has(id)||taken.has(id)||(pool&&Math.hypot(tx/a,ty/b)<.8))return false;
        taken.add(id);tiles.push(p);
      }
      if(!loose.has(type)&&!small.has(type)&&type!=='banquet'){
        fixtures.push(tiles.flatMap(p=>adjacency.get(key(...p))));
      }
      const [px,py]=tiles[0],last=tiles.at(-1);
      const inside=tiles.every(tile=>adjacency.get(key(...tile)).length===4);
      pending.push({type,x:(px+last[0]+1)/2,y:(py+last[1]+1)/2,
        rotation:(turns*90+angle)%360,scale:small.has(type)?.56:inside&&length===1?.76:.64,
        span:length,vertical:tall.has(type)});
    }
    if(!reachable(taken,fixtures))return false;
    access.push(...fixtures);
    for(const id of taken){occupied.add(id);solid.add(id);}
    for(const asset of pending){
      if(loose.has(asset.type))asset.rotation=random.int(0,359);
      r.assets.push({...asset,variant:random.int(0,2),id:r.id+'-asset-'+r.assets.length});
    }
    return true;
  }
  function againstWall(type,u,v){
    const wallAngle=directions.findIndex(([dx,dy])=>!cells.has(key(...point(u-dx,v-dy))));
    return piece(type,u,v,Math.max(0,wallAngle)*90);
  }
  function nearby(x,y,range,plan,wall=false){
    const candidates=[];
    for(const site of sites){
      const {u,v,nearDoor,jitter}=site;
      const dist=Math.hypot(u-x,v-y);
      if(dist>range||wall&&!site.wall||occupied.has(key(...point(u,v))))continue;
      candidates.push({u,v,cost:dist+jitter*.28+(nearDoor?4:0)});
    }
    candidates.sort((l,h)=>l.cost-h.cost);
    return candidates.find(({u,v})=>install(plan(u,v)));
  }
  const wallItem=(type,x,y,range)=>nearby(x,y,range,(u,v)=>[againstWall(type,u,v)],true);
  if(brood&&focus!=='nest')wallItem('nest',-a,b,2*(a+b));
  const natural=['growth','roots','crystals','shore','fossils','stones'].includes(pattern);
  const kitchen=pattern==='cooking';
  const builtIn=['hearth','forge','locker','niches','rack','counter','bookshelf','workbench'].includes(focus);
  const focalX=wide.has(focus)?-1:0;
  const focusY=['sigil','orrery','firepit'].includes(focus)?-1:builtIn||natural?-b:1-b;
  if(d.environment.controlRoomId===r.id)wallItem('wheel',a,-b,a+b);
  const focused=(u,v)=>[piece(focus,u,v)];
  const deskSet=(u,v)=>[piece('desk',u,v),piece('chair',u,v+1,180)];
  let anchor;
  if(focus==='desk')anchor=nearby(-1,focusY,a+1,deskSet);
  if(!anchor)anchor=builtIn||natural?wallItem(focus,focalX,focusY,a+b):nearby(focalX,focusY,a+1,focused);
  if(!anchor){
    const fallback={altar:'shrine',desk:'lectern',bed:'bedroll',counter:'chair',rack:'shields',locker:'chest',niches:'urn',bier:'urn'};
    const type=fallback[focus]??focus;
    anchor=nearby(0,focusY,a+b,(u,v)=>[piece(type,u,v)]);
  }
  const fx=anchor?.u??0,fy=anchor?.v??focusY;
  // Equip the focal station before filling spare bays. Reserve space for
  // paired seating and sleeping groups in the smallest rooms.
  const tools=stations[d.settings.theme]?.[r.purpose]??stations.shared[r.purpose];
  if(tools){
    const limit=arranged.has(pattern)?Math.max(0,max-r.assets.length-(pattern==='dining'?3:2)):2;
    for(const type of tools.split(' ').slice(0,limit)){
      nearby(fx,fy,3,(u,v)=>[piece(type,u,v)]);
    }
  }
  if(anchor&&['throne','altar','shrine'].includes(focus)&&a>=3){
    const kind=focus==='throne'?'brazier':'candles';
    const end=fx+(wide.has(focus)?1:0);
    for(const gap of [2,1])if(install([piece(kind,fx-gap,fy),piece(kind,end+gap,fy)]))break;
  }

  function row(sign,y,lane){
    const x=sign*lane-(sign<0&&wide.has(group[0])?1:0);
    if(pattern==='dining')return [piece('banquet',x,y),piece('bench',x,y-1),piece('bench',x,y+1)];
    if(pattern==='writing')return deskSet(x,y);
    if(pattern==='sleep'||pattern==='medical'||pattern==='cells'){
      // Headboards against opposite walls, feet facing the middle aisle.
      const edge=sign*a;
      return [piece(group[0],edge-(sign>0?1:0),y,sign>0?90:270),piece(group[1],edge,y+1)];
    }
    if(pattern==='burials')return [piece('sarcophagus',x,y),piece('urn',x+sign,y)];
    if(pattern==='memorial')return [piece('statue',x,y),piece('candles',x,y+1)];
    return [piece(group[0],x,y)];
  }
  // Large rooms can afford one condition prop without sacrificing a pair.
  const trace=colony?(brood?'nest':'bones'):state.assets[r.number%state.assets.length];
  const addTrace=()=>{if((!colony||brood||r.number%5===0)&&!r.assets.some(o=>o.type===trace)&&r.assets.length<max)wallItem(trace,-side*a,b,a+b);};
  if(max>=8&&r.number%3===0)addTrace();
  if(arranged.has(pattern)){
    const sleeping=['sleep','medical','cells'].includes(pattern);
    const spacing=pattern==='dining'?4:['worship','writing','library','equipment','ritual','urns'].includes(pattern)?2:3;
    const start=-b+(pattern==='worship'?3:pattern==='dining'?2:1);
    const lane=Math.max(1,Math.min(a-Number(wide.has(group[0])),Math.round(a*.55)));
    const unpaired=[],lines=[];
    const fitsLine=v=>lines.every(n=>Math.abs(n-v)>=spacing-1);
    for(let y=start;y<=b;y+=spacing){
      let placed=false;
      for(const shift of [0,1,-1]){
        const v=y+shift;
        if(v<start-1||v>b||!fitsLine(v))continue;
        const left=row(-1,v,lane),right=row(1,v,lane);
        if(install([...left,...right])){lines.push(v);placed=true;break;}
        if(sleeping&&install([left[0],right[0]])){lines.push(v);placed=true;break;}
      }
      if(!placed)unpaired.push(y);
    }
    // Fill a free bay beside a door without shifting a row across the aisle.
    if(!['colonnade','ritual'].includes(pattern)){
      for(const y of unpaired.filter(fitsLine))for(const sign of [side,-side]){
        const bay=row(sign,y,lane);
        if(!install(bay)&&sleeping)install([bay[0]]);
      }
    }
    if(sleeping&&!r.assets.some(o=>o.type===group[0]))wallItem('bedroll',a,0,a+b);
    if(pattern==='dining'&&!r.assets.some(o=>o.type==='banquet')){
      nearby(side,0,3,(u,v)=>[piece('table',u,v),piece('stool',u,v+1)]);
    }
  }else if(natural){
    // Grow patches from ledges instead of spacing rocks like furniture.
    const patches=[[fx,fy],[-side*(a-1),b-1],[side*a,1]];
    for(const [i,[x,y]] of patches.entries()){
      if(i&&r.cells.length<35)break;
      for(const type of group)nearby(x,y,2.4,(u,v)=>[piece(type,u,v)]);
    }
  }else if(['stores','treasure','brew','remains','relics'].includes(pattern)){
    for(const sign of [side,-side]){
      for(const y of [-b,b]){
        const x=sign*a;
        nearby(x,y,2.1,(u,v)=>group.map((type,i)=>piece(type,u-(i===1?sign:0),v+(i===2?-Math.sign(y):0))));
      }
    }
  }else if(pattern==='watch'){
    nearby(side,fy+2,3,deskSet);
  }else if(pattern==='camp'){
    for(const sign of [-1,1])nearby(fx+sign*2,fy,2,(u,v)=>[piece('bedroll',u,v),piece('basket',u+sign,v)]);
  }else{
    // Keep craft and service pairs within a few steps of their supply.
    const x=fx+side,y=fy+2;
    if(kitchen){
      nearby(fx,fy,1.5,(u,v)=>[piece('cauldron',u,v)]);
      nearby(x,y,2.5,(u,v)=>[piece('workbench',u,v)]);
    }else if(pattern==='craft'){
      nearby(fx,fy+1,1,(u,v)=>[piece('stool',u,v)]);
      if(a>=4)nearby(-side*(a-2),1,2,(u,v)=>[piece('workbench',u,v),piece('stool',u,v+1)]);
    }else if(pattern==='plumbing'&&focus==='pump'){
      nearby(fx,fy+1,1.5,(u,v)=>[piece('drain',u,v)]);
    }else nearby(x,y,3,(u,v)=>group.map((type,i)=>piece(type,u,v+i)));
  }
  if(pattern==='observation')nearby(-a,b-1,3,deskSet);
  // Keep supplies with their station. A missing prop is preferable to a
  // stool against a random wall or coal on the other side of a kitchen.
  addTrace();
  const station=new Set(['coals','cauldron','ingots','jars','scrolls','map','candles','coins','pump','drain','cask']);
  for(const type of extra.split(' ').filter(Boolean)){
    if(r.assets.length>=max)break;
    if((type==='drain'&&r.assets.some(o=>o.type==='drain'))||type==='chair'||(type==='desk'&&r.assets.some(o=>o.type==='desk')))continue;
    if(type==='desk'){nearby(-a,b-1,3,deskSet);continue;}
    if(station.has(type)||natural){
      nearby(fx,fy,2.8,(u,v)=>[piece(type,u,v)]);
    }else wallItem(type,side*a,-b,Math.max(a,b)+1);
  }
}
