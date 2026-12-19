import {profileFor} from '../world/profile.js';
import {entranceSides,frontPlots,facing} from './coast.js';
import {preferredPurpose,planHistory} from '../world/town-history.js';
import {shopName} from '../world/properties.js';
import {survey} from './roads.js';
import {placeProperties} from './town-sites.js';
import {roomIndex} from '../content/catalog.js';
import {route} from './geometry.js';
import {rng,key} from './random.js';
import {formFor} from '../content/forms.js';
import {THEMES} from '../content/themes.js';
import {chooseCentre,landmarks,plots,trades,specialties,hallmarks,outdoors,scaleOf,farmland,townCentres} from '../content/settlement.js';

const prefixes={humans:'Hart Wren Black Gold Hartwell High West Grey Alder Fair Red Beck',mixed:'Ash Brook Fen Green Oak Mill Thorn Silver Haven Bright',dwarves:'Iron Copper Deep Ember Stone Flint Anvil Brass Coal Rune',elves:'Moon Alder Willow Mist Star Dawn Laurel Elm Silver Birch',halflings:'Apple Berry Honey Clover Barley Little Butter Wheat Bramble Pie',goblins:'Scrap Rust Grub Moss Tangle Tooth Soot Bent Rag Tin'};
export const firstNames={humans:'Ada Bram Clara Ellis Rowan Beatrice Hugh Kit Mabel Cedric Rhea Simon Elin Gareth Willa Nell Hester Tomas Joan Otto Silas Edric Vera Niles Freya Alden Agnes Giles Abel Edith Will Gwen',mixed:'Mara Jory Orin Maud Elis Len Robin Ivo',dwarves:'Dagna Brokk Hild Korr Thora Durn Gilda Bram',elves:'Eryn Thalin Liora Ael Sila Aeris Ilyen Fael',halflings:'Pip Tansy Bess Merrin Milo Poppy Ned Rosie',goblins:'Snik Rattle Puck Zip Bogg Nib Squint Kett'};
const suffixes={fields:['ford','wick','bury','field'],forest:['wood','hollow','grove','vale'],mountains:['crag','pass','ridge','fell'],caves:['deep','vault','delve','halls']};
export function townName(s){
  const rand=rng(s.seed+'/borough');
  return rand.pick(prefixes[s.people].split(' '))+rand.pick(suffixes[s.landscape]);
}

// Rasterise the boundaries between irregular wards. Only the finished
// plots and editable routes are persisted, never a second decorative map.
export function townPlan(s,count,lots=[]){
  const rand=rng(s.seed+'/wards'),{style}=formFor(s,0);
  const {pattern,spacing:size,field,offset}=survey(s,style,rand),sites=[],angle=rand()*6.28;
  for(let i=0;i<3;i++){
    const a=angle+i*Math.PI*2/3;
    sites.push([Math.cos(a)*12,Math.sin(a)*12]);
  }
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
    const x=(i+rand()*.7-.35)*size,y=(j+rand()*.7-.35)*size;
    if(Math.hypot(x,y)>22)sites.push([x,y]);
  }
  const setback=({low:0,high:2})[s.buildingSetback]??1;
  const reserve=new Set(),bins=new Map();
  // Index the jittered ward seeds once per block instead of scanning the map per tile.
  function nearby(x,y){
    const i=Math.round(x/size),j=Math.round(y/size),id=key(i,j);
    if(!bins.has(id))bins.set(id,sites.map(([a,b],k)=>[a,b,k]).filter(([a,b])=>Math.abs(a-i*size)<size*2.25&&Math.abs(b-j*size)<size*2.25));
    return bins.get(id);
  }
  const road=new Map(),wards=new Map(),candidates=[];
  const radius=Math.min(113,Math.ceil(Math.sqrt(count)*10)+35);
  for(let x=-radius;x<=radius;x++)for(let y=-radius;y<=radius;y++){
    const [avenue,cost]=field(x,y);
    let first=Infinity,next=Infinity,ward;
    for(const [a,b,k] of nearby(x,y)){
      const d=(a-x)**2+(b-y)**2;
      if(d<first){next=first;first=d;ward=k;}
      else if(d<next)next=d;
    }
    const distance=(Math.sqrt(next)-Math.sqrt(first))*.56;
    const gap=Math.min(distance,avenue),id=key(x,y);
    if(avenue<1.1+setback)reserve.add(id);
    if(gap<2.5)road.set(id,avenue<.71?1:avenue<1.45?2:gap<.76?3:gap<1.5?5:8);
    wards.set(id,ward);
    if(gap<2.55||gap>10||x%2||y%2)continue;
    const jitter=s.streetIrregularity==='low'?1:s.streetIrregularity==='high'?9:5;
    candidates.push({cx:x,cy:y,ward,cost:cost+Math.min(12,Math.abs(avenue-5-setback))*.85+rand()*jitter});
  }
  candidates.sort((a,b)=>a.cost-b.cost);
  const market={cx:0,cy:0,w:11,h:11,level:0,locked:false,plannedRole:1};
  const rooms=[market],edges=[];
  // Reserve the east frontage before infill. The lobby faces west onto the
  // market. Oversized properties use the general plot search instead.
  const hall=lots.find(l=>l.site.settings.theme==='civic'&&l.w<=60&&l.h<=60);
  if(hall){
    const front=hall.site.rooms.find(r=>r.id===hall.site.entrances[0].roomId);
    hall.cx=(hall.w+market.w)/2+5;
    hall.cy=(hall.h-1)/2-(front.cy-hall.top);
  }
  const green=({low:1,high:5})[s.openSpace]??(s.landscape==='forest'||['woodland','agricultural'].includes(pattern)?3:2);
  for(const {cx,cy,ward} of candidates){
    if(rooms.length>=count)break;
    if(hall&&Math.abs(hall.cx-cx)<(hall.w+9)/2+4&&Math.abs(hall.cy-cy)<(hall.h+9)/2+4)continue;
    if(rooms.some(r=>Math.abs(r.cx-cx)<(r.w+5)/2+green&&Math.abs(r.cy-cy)<(r.h+5)/2+green))continue;
    const large=s.space==='open'||s.space!=='tight'&&rand()<.64;
    const sizes=large?[[9,9],...rand.shuffle([[9,7],[7,9]]),[7,7]]:[];
    sizes.push(...rand.shuffle([[7,5],[5,7]]),[5,5]);
    for(const [w,h] of sizes){
      if(rooms.some(r=>Math.abs(r.cx-cx)<(r.w+w)/2+green&&Math.abs(r.cy-cy)<(r.h+h)/2+green))continue;
      let fits=true;
      for(const dx of [-1,1])for(const dy of [-1,1]){
        const k=key(cx+dx*(w-1)/2,cy+dy*(h-1)/2);
        if(wards.get(k)!==ward||(road.get(k)??10)<=setback+2)fits=false;
      }
      for(let x=cx-(w-1)/2;fits&&x<=cx+(w-1)/2;x++)
        for(let y=cy-(h-1)/2;y<=cy+(h-1)/2;y++)if(reserve.has(key(x,y))){fits=false;break;}
      if(!fits)continue;
      rooms.push({cx,cy,w,h,level:0,locked:false,ward});
      break;
    }
  }
  if(rooms.length<count)throw Error('Insufficient space for settlement plots.');
  const gate=frontPlots(rooms.slice(1),entranceSides(s)[0])[0];
  gate.plannedRole=0;
  // Anchor the busiest route to the market, then link neighbours across
  // each block. A block crossing is cheaper than cutting behind the block.
  edges.push({a:market,b:gate,required:true});
  for(const r of rooms.slice(1)){
    if(r===gate)continue;
    const cost=a=>Math.hypot(a.cx-r.cx,a.cy-r.cy)+(a.ward===r.ward?4:0);
    const parent=rooms.slice(0,rooms.indexOf(r)).reduce((a,b)=>cost(a)<cost(b)?a:b);
    edges.push({a:parent,b:r,required:true});
  }
  // Serve outer addresses on each spoke directly from the centre.
  if(pattern==='radial'||pattern==='crossroads'||pattern==='fortified'){
    const spokes=pattern==='radial'?6:4;
    for(let n=0;n<spokes;n++){
      const angle=n*2*Math.PI/spokes-(spokes===6?offset:0);
      const score=r=>{
        const along=r.cx*Math.cos(angle)+r.cy*Math.sin(angle);
        return along-1.45*Math.abs(r.cx*Math.sin(angle)-r.cy*Math.cos(angle));
      };
      const address=rooms.slice(1).sort((a,b)=>score(b)-score(a))[0];
      if(score(address)<7||edges.some(e=>e.a===market&&e.b===address))continue;
      edges.find(e=>e.b===address).a=market;
    }
  }
  if(hall){
    rooms.push(hall);
    edges.push({a:market,b:hall,required:true});
  }
  placeProperties(rooms,lots.filter(l=>l!==hall),edges,rand);
  const original=new Map(rooms.map(r=>[r,[r.cx,r.cy]]));
  function streets(level){
    // splitBanks can translate a whole district across a river.
    const offsets=rooms.map(r=>[r.cx-original.get(r)[0],r.cy-original.get(r)[1]]);
    const base=[0,1].map(i=>Math.min(...offsets.map(p=>p[i])));
    const shift=[0,1].map(i=>Math.max(...offsets.map(p=>p[i]))-base[i]);
    const bank=level.rift;
    const costs=new Map();
    for(let x=0;x<level.width;x++)for(let y=0;y<level.height;y++){
      const far=bank&&[x,y][bank.axis]>bank.at;
      const value=road.get(key(x-base[0]-(far?shift[0]:0),y-base[1]-(far?shift[1]:0)));
      if(value)costs.set(key(x,y),value);
    }
    level.streetPlan=pattern;
    return costs;
  }
  return {rooms,edges,dense:true,streets,pattern};
}

// Give every address one frontage. Reusing the same approach lets a street
// continue past a house without making the house a public thoroughfare.
export function streetPath(level,a,b,end,blocked,existing,network,streets,side){
  const occupied=new Set(blocked);
  for(const r of [a,b])if(r&&r.plannedRole!==1)for(const p of r.cells)occupied.add(key(...p));
  function approach(r){
    const start=[r.cx,r.cy];
    if(r.plannedRole===1)return [start];
    const saved=network.frontages.get(r);
    if(saved&&!saved.some(p=>blocked.has(key(...p))))return saved;
    const sides=[[0,1],[0,-1],[1,0],[-1,0]];
    const distance=([x,y])=>{
      for(let i=Math.ceil((x?r.w:r.h)/2);i<12;i++){
        const id=key(r.cx+x*i,r.cy+y*i);
        if(occupied.has(id))return 100;
        if(existing.has(id))return i-2;
        if(streets.has(id))return i+streets.get(id)*.67;
      }
      return 50;
    };
    for(const [dx,dy] of sides.sort((a,b)=>distance(a)-distance(b))){
      const path=[start];
      for(let i=1;i<=Math.ceil((dx?r.w:r.h)/2)+1;i++){
        const next=[r.cx+dx*i,r.cy+dy*i];
        if(blocked.has(key(...next)))break;
        path.push(next);
        if(!occupied.has(key(...next))){
          const extra=[next[0]+dx,next[1]+dy];
          if(!streets.has(key(...next))&&!occupied.has(key(...extra)))path.push(extra);
          network.frontages.set(r,path);
          return path;
        }
      }
    }
    return null;
  }
  const from=approach(a),to=b?approach(b):[end];
  if(!b){
    // Approach a gate perpendicular to the wall, even if the nearest lane
    // parallels the curtain. Leave the entry apron free of switchbacks.
    const [dx,dy]=facing[side];
    for(let i=1;i<=6;i++){
      const p=[end[0]+i*dx,end[1]+i*dy];
      if(occupied.has(key(...p)))break;
      to.push(p);
    }
  }
  if(from&&to){
    const middle=route(from.at(-1),to.at(-1),level.width,level.height,occupied,existing,null,network);
    // Erase short retraces where a driveway lands on an existing junction.
    const path=[],seen=new Map();
    for(const p of [...from.slice(0,-1),...middle,...to.slice(0,-1).reverse()]){
      const id=key(...p);
      if(seen.has(id)){
        while(path.length>seen.get(id)+1)seen.delete(key(...path.pop()));
      }else{seen.set(id,path.length);path.push(p);}
    }
    return path;
  }
  return route([a.cx,a.cy],end,level.width,level.height,blocked,existing,null,network);
}

export function assignTown(d){
  const s=d.settings,rand=rng(d.seed+'/businesses'),templates=THEMES.settlement.rooms;
  const roll=rng(d.seed+'/geography')();
  if(roll<.04)d.levels[0].geography=roll<.02?'springs':'basalt';
  const market=d.rooms.find(r=>r.plannedRole===1),gate=d.rooms.find(r=>r.plannedRole===0);
  const dist=(a,b)=>Math.hypot(a.cx-b.cx,a.cy-b.cy);
  const free=d.rooms.filter(r=>r!==gate&&r!==market&&!r.site);
  function place(r,name){
    r.templateIndex=roomIndex('settlement',name);
    if(outdoors.has(name))r.structure='court';
  }
  place(gate,'Road Lodge');place(market,chooseCentre(s,rng(d.seed+'/town-centre')));
  const crops={forest:'Orchard',fields:'Cropland',mountains:'Cropland',caves:'Mushroom Beds'};
  const pen=s.landscape==='mountains'?'Goat Terrace':'Stock Pen';
  const essentials=['Coaching Inn',crops[s.landscape],pen,specialties[s.trade][0],hallmarks[s.people],'Cottage','Farmhouse',...specialties[s.trade],'Bakehouse','Trading Post','Wayside Shrine','Smithy','Granary','Meeting Hall','Brewhouse','Weaver','Apothecary','Pottery','Livery Stable'];
  if(s.generationMode==='profile'){
    const civic=profileFor(d);
    const secondary=Object.keys(trades).find(k=>trades[k]===civic.secondary);
    const priorities=[specialties[secondary][0],civic.security==='Standing garrison'?'Watch House':'Meeting Hall',
      civic.prosperity==='Prosperous'?'Moneychanger':'Granary'];
    const venue=preferredPurpose(planHistory(d));
    essentials.splice(5,0,...(s.rooms>=12?['Smithy','Watch House','Cottage','Farmhouse']:[]),...(venue?[venue]:[]),...priorities);
  }
  if(s.rooms>=24)essentials.push('Boarding House','Watch House','Guildhall');
  if(s.rooms>=44)essentials.push('Town Hall','Moneychanger','Temple','Pilgrim Hostel');
  const uses=[...new Set(essentials)].filter(name=>
    (name!=='Coaching Inn'||!s.townSites?.includes('inn'))&&
    (name!=='Meeting Hall'||!s.townSites?.includes('civic')));
  const homes=['Cottage','Cottage','Farmhouse',...specialties[s.trade],'Cottage','Weaver','Bakehouse','Pottery'];
  let farm,inn,artisan;
  const industry=new Set(['Smithy','Smelter','Assay Office','Bowyer','Sawmill','Weaver','Pottery']);
  for(let i=0;free.length;i++){
    const name=uses[i]??(i%12===0?crops[s.landscape]:i%12===1?pen:rand.pick(homes));
    const score=r=>{
      if(industry.has(name)&&artisan)return dist(r,artisan)-(r.ward===artisan.ward?6:0);
      if(name==='Coaching Inn')return dist(r,gate)+dist(r,market)*.3;
      if(name===crops[s.landscape])return -dist(r,market);
      if(farm&&[pen,'Farmhouse','Dairy','Granary','Mill'].includes(name))return dist(r,farm);
      if(inn&&['Livery Stable','Caravan Yard'].includes(name))return dist(r,inn);
      return dist(r,market);
    };
    const r=free.reduce((a,b)=>score(a)<score(b)?a:b);
    free.splice(free.indexOf(r),1);place(r,name);
    if(industry.has(name)&&!artisan)artisan=r;
    if(name===crops[s.landscape])farm=r;
    if(name==='Coaching Inn')inn=r;
  }
  // Name each occupied ward for a prominent neighbour so the key can be
  // searched by district and upper floors inherit the ground address.
  market.ward=-1;
  const names=new Map(),used=new Set();
  for(const r of [market,gate,inn,farm,artisan,...d.rooms]){
    if(!r||r.site||names.has(r.ward))continue;
    const use=templates[r.templateIndex][0];
    const title=r===market?(use==='Market Green'?'Market Square':use):r===gate?(d.levels[0].coast?'Waterfront':'Westgate'):r===farm?'The Holdings':
      r===artisan?'Artisans Row':r===inn?'Coach Lane':use==='Cottage'?'Hearth Row':use+' Ward';
    let name=title;
    while(used.has(name))name=rand.pick(prefixes[s.people].split(' '))+rand.pick([' Walk',' Close',' Row',' Lane',' Hill',' End']);
    names.set(r.ward,name);used.add(name);
  }
  for(const r of d.rooms)r.district=names.get(r.ward);
  d.levels[0].name=scaleOf(s.rooms)+' streets';
}

export function describePlot(d,r){
  const s=d.settings,rand=rng(s.seed+'/keeper/'+r.id);
  const [,,scene]=plots[r.purpose];
  if(r.homeId){
    delete r.resident;
    if(!['Family Lodging','Granary'].includes(r.purpose)){r.description=scene+' '+r.description;return;}
    const house=d.rooms.find(q=>q.id===r.homeId);
    const pantry=r.purpose==='Granary';
    r.name=(house?.resident?.split(' ').at(-1)??'Family')+' '+(pantry?'Pantry':'Bedroom');
    r.description=pantry?'Crocks of pickled vegetables sit beside sacks of meal. A chalk tally records the household’s winter stores.':
      'A patched coverlet lies folded at the foot of the bed. A pair of muddy boots dries beside the door.';
    return;
  }
  let surname=rand.pick(prefixes[s.people].split(' '))+rand.pick(['bell','stone','leaf','well','foot','lock','brook','wood']);
  const first=rand.pick(firstNames[s.people].split(' '));
  const lower=r.above&&d.rooms.find(q=>q.id===r.above);
  if(lower?.resident)surname=lower.resident.split(' ').at(-1);
  else{
    const used=new Set(d.rooms.filter(q=>q!==r&&!q.above&&q.resident).map(q=>q.resident.split(' ').at(-1)));
    if(used.has(surname)){
      const names=prefixes[s.people].split(' ').flatMap(prefix=>
        ['ford','mere','vale','ridge','field','hill','bank','wood','stone','dale','wick','croft','water','grove','cliff','fall','mark','bridge','haven','marsh'].map(end=>prefix+end));
      surname=rng(s.seed+'/surname/'+r.id).pick(names.filter(n=>!used.has(n)))??surname;
    }
  }
  const taken=new Set(d.rooms.filter(q=>q!==r&&q.resident).map(q=>q.resident));
  const choices=firstNames[s.people].split(' ');
  const available=[first,...choices].find(n=>!taken.has(n+' '+surname));
  if(farmland.has(r.purpose)||townCentres.has(r.purpose))delete r.resident;
  else r.resident=(available??first+' '+r.number)+' '+surname;
  if(r.purpose==='Cottage'||r.purpose==='Farmhouse')r.name=surname+' '+r.purpose;
  if(s.generationMode==='profile')r.name=shopName(r.purpose,surname)??r.name;
  if(r.purpose==='Coaching Inn')r.name='The '+rand.pick(['Brass','Silver','Red','Crooked'])+' '+rand.pick(['Stag','Key','Oak','Lantern']);
  r.description=scene+' '+r.description;
  if(d.levels[r.level].coast==='coast'&&r.plannedRole===0&&r.purpose==='Road Lodge'){
    r.name='Fishing Wharf & Harbour Office';
    r.description=(d.levels[r.level].harbourSize==='small'?'Three skiffs knock against the pilings. ':'Cargo crews roll casks along the quay while fishing boats queue for a berth. ')+'Nets hang from the pier and a line of wet boot prints leads to the harbour office. '+r.description;
    r.discovery=rand.pick([
      'Someone has cut the floats off a net and filled each one with tightly rolled letters.',
      'The landing ledger records a catch from a boat that sank last winter. Its berth is still paid up.',
      'A string of brass bells runs beneath the pier. The line goes taut just before the tide turns.'
    ]);
    r.feature={name:'Wharf tally',action:'Match the brands on the fish boxes to the office ledger',
      effect:'One mark is missing from the book. Its crate has a false bottom with a chart of a cave accessible only at low tide.'};
  }
  delete r.herd;
  if(outdoors.has(r.purpose)){
    if(r.purpose!=='Caravan Yard')r.assets=[];
    r.description=scene;
    r.discovery=r.discovery||'A second set of tracks leads back toward the centre of town.';
    r.feature={name:'Tally board',action:'Check the daily tally',effect:'The last entry records a delivery without a market stamp.'};
    const landmark=landmarks[r.purpose];
    if(landmark){
      r.discovery=landmark.clue;
      r.feature={name:r.purpose,action:landmark.action,effect:landmark.effect};
    }
    if(r.plannedRole===1){
      const region=d.levels[0].geography;
      if(region==='springs')r.description+=' Hot springs rise along a fault beneath the town. White mineral terraces cradle pools of blue water.';
      if(region==='basalt')r.description+=' Ridges of dark basalt run through the settlement. The streets wind between columns of six-sided stone.';
    }
    if(['Stock Pen','Goat Terrace'].includes(r.purpose)){
      const local={caves:['goats','pigs'],mountains:['goats','sheep'],forest:['pigs','sheep','horses']};
      r.herd=s.livestock??(r.purpose==='Goat Terrace'?'goats':rand.pick(local[s.landscape]??['sheep','cattle','horses','pigs']));
      if(r.purpose==='Goat Terrace'&&r.herd!=='goats'){
        r.name='Pasture Terrace';

      }
      r.description+=' The enclosure holds '+r.herd+'.';
    }
  }

}

