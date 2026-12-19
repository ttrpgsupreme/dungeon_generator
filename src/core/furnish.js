import {petrified} from '../content/fixtures.js';
import {dragonType,dragonProfile} from '../content/dragons.js';
import {isDen} from '../content/dens.js';
import {objects,profileFor} from '../content/composition.js';
import {nestingRooms} from './traces.js';
import {CONDITIONS} from '../content/themes.js';
import {key,rng} from './random.js';
import {architecturalPlan,circulation,distance,forward,roomSpace} from './room-space.js';
import {stairPlan} from './stairs.js';
import {setTabletops} from './tabletop.js';
import {wetChamber} from './sewer.js';
import {formFor} from '../content/forms.js';
import {civicOffice,civicSeating} from './civic.js';
import {dressInn,damagedGoods,fitBar} from './taproom.js';
import {stablePlan,stockStalls} from './stables.js';
import {fireplaces,furRugs} from '../content/inn-goods.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const light=['stool','candles','coins','jars','skull','bones','urn','basket','scrolls','chair','drain','tongs','malt'];
const conditionScale={stripped:.28,burned:.5,collapsed:.55,abandoned:.65,ruined:.55,evacuated:.7,maintained:1.1,pristine:1,overcrowded:1.35,garrison:1.12};
const richness={poor:.75,ordinary:1,wealthy:1.15,extravagant:1.32};
const offset=(p,du,dv)=>({u:p.u+du,v:p.v+dv});
const local=(s,o)=>({u:(o.x-s.center.x-.5)*forward[s.turns][1]-(o.y-s.center.y-.5)*forward[s.turns][0],
  v:(o.x-s.center.x-.5)*forward[s.turns][0]+(o.y-s.center.y-.5)*forward[s.turns][1]});
const dist=(p,q)=>Math.hypot(p.u-q.u,p.v-q.v);

function candidate(ctx,index,compact=false){
  const {r,space:s,profile,settings,seed,brood,colony,control}=ctx;
  const {a,b,turns,sites,floor,reserved}=s;
  const layout=profile.layouts[index],family=profile.family,formal=settings.symmetry==='formal';
  const random=rng(seed+'/'+index+'/'+compact),walk=circulation(s);
  const assets=[],fixtures=new Map(),missing=[],repairs=[];
  const state=settings.condition,amount=(conditionScale[state]??1)*(richness[settings.wealth]??1);
  const training=r.purpose==='Training Yard',muster=r.purpose==='Muster Yard';
  const cell=profile.pattern==='cells';
  const bay=ctx.cellar&&!/Tally Room|Pump Room|Cistern/.test(r.purpose)||
    profile.pattern==='stores'&&/Pantry|Granary|Supply|Cargo|Provision|Receiving|Storehouse|Warehouse|Trading Post/.test(r.purpose);
  const stable=ctx.inn&&r.purpose==='Stables';
  // Preserve the standard setting, but scale the whole optional allowance.
  // A fixed base count previously swallowed most of the slider's range.
  const level=settings.density;
  const scale=level<=65?level/65:1+(level-65)/50;
  const density=bay?Math.max(.21,profile.density*.13)+.117:.187*profile.density;
  const signature=r.extraFeatures?.some(f=>f.furnished&&!f.motif?.startsWith('inn-'));
  const taproom=ctx.inn&&['Common Room','Taproom','Dining Room'].includes(r.purpose);
  const bedroom=profile.pattern==='sleep'&&!cell&&profile.theme!=='prison';
  const rate=stable?.14:taproom?.345:bedroom?.37:ctx.inn?Math.max(.2,density):density;
  const minimum=signature?8:taproom?12:bedroom?7:4;
  const cap=training?6:ctx.sewer&&wetChamber(r)?7:45;
  const budget=cell||muster?3:clamp(Math.round(Math.max(minimum,s.cells.length*rate*amount)*scale),taproom?6:stable?4:1,cap);
  const mirror=formal||random()<.5?1:-1;
  const zones=layout.zones.map(z=>({...z,u:Math.round(z.x*a)*mirror,v:Math.round(z.y*b)}));
  const [head,left,right,rear,stock]=zones;
  const throne=family==='throne';
  const suite=/Royal Apartments|Royal Suite|Private Suite|^Chamber$/.test(profile.name);
  if(throne){head.u=0;head.v=-b;}
  else if(suite&&settings.anchor==='auto'){head.u=0;head.v=-b;}
  else if(settings.anchor==='center'){head.u=0;head.v=0;}
  else if(settings.anchor==='head'){head.u=0;head.v=-b;}
  else if(settings.anchor==='left'||settings.anchor==='right'){
    head.u=settings.anchor==='left'?-a:a;head.v=0;
  }else if(settings.anchor==='point'){
    const tile=floor.get(key(r.x+settings.fx,r.y+settings.fy));
    if(tile){head.u=tile.u;head.v=tile.v;}
  }
  const aisle=new Set(),taken=new Set();

  // Keep generated furnishings on shore and prefer the dry side of lava flows.
  const bankPenalty=p=>{
    if(!ctx.bankSide)return 0;
    const u=(p.x-r.cx)/r.w,v=(p.y-r.cy)/r.h;
    const [x,y]=ctx.bankSide==='north'?[v,-u]:ctx.bankSide==='south'?[-v,u]:ctx.bankSide==='east'?[-u,-v]:[u,v];
    if(ctx.lake)return Math.hypot((x-.174)/.32,(y-.046)/.438)<1.19?30:0;
    return x>.16||x>-.15&&Math.abs(y-.06)<.12?8:0;
  };
  const inTrack=p=>Math.abs(p.x-r.cx)<r.w*(r.w>=r.h?.4:.28)&&Math.abs(p.y-r.cy)<r.h*(r.w>=r.h?.28:.4);
  const available=p=>p&&(!ctx.lake||!bankPenalty(p))&&(!muster||Math.hypot(p.x-r.cx,p.y-r.cy)>Math.min(3.75,Math.min(r.w,r.h)*.37))&&(!training||!inTrack(p))&&!walk.occupied[p.i]&&!reserved.has(p.id)&&!aisle.has(p.id);
  let alignment=0,pairs=0;
  const limit=(r.shape==='joined'?300:50)-s.fixed.filter(o=>o.freeform).length;
  function record(o,tiles,front){
    assets.push(o);
    for(const p of tiles)walk.occupied[p.i]=1;
    walk.fronts.push(front);
    if(!fixtures.has(o.type))fixtures.set(o.type,o);
  }
  for(const o of s.fixed){
    if(o.freeform)continue;
    const tiles=s.tiles(o);
    if(!tiles.every(Boolean)||tiles.some(t=>reserved.has(t.id)))return {invalid:'Locked item blocks a route',assets:s.fixed};
    record(o,tiles,tiles.flatMap(p=>p.adj));
  }
  function rollback(n){
    while(assets.length>n){
      const o=assets.pop();walk.fronts.pop();
      for(const t of s.tiles(o))walk.occupied[t.i]=0;
      if(fixtures.get(o.type)===o)fixtures.delete(o.type);
    }
  }
  // Find candidate anchors in the intended bay first. Expanding the search
  // repairs collisions locally. Only a compact retry can shorten a fixture.
  function place(type,target,options={}){
    if(assets.length>=limit||!objects.has(type))return;
    if(type==='hearth'&&fireplaces.some(t=>fixtures.has(t)))return;
    const meta=objects.get(type);
    const wall=meta.anchor==='wall'||options.wall;
    const loose=meta.category==='terrain';
    // Give a full dining table two cells when space allows. Keep the
    // small table available in cramped rooms and compact retries.
    if(type==='table'&&!compact&&!options.short&&!options.wide){
      const large=place(type,target,{...options,wide:true});
      if(large)return large;
    }
    const span=options.wide?2:options.short?1:Math.max(...meta.physical),vertical=span===2&&meta.physical[1]===2;
    const choices=[];
    for(const t of sites){
      if(!available(t)||wall&&!t.walls.length)continue;
      if(target.name==='Supper'&&t.walls.length&&['roundtable','draughts'].includes(type))continue;
      if(type==='throne'&&(!t.walls.includes(turns)||t.v>=0))continue;
      const delta=dist(t,target);
      if(delta>(options.range??Infinity))continue;
      if(options.close&&dist(t,options.close)>(options.radius??3))continue;
      const edge=meta.anchor==='edge'&&!options.free;
      const rank=delta+bankPenalty(t)+(t.threshold?3:0)+(edge&&!t.walls.length?1.6:0)
        +(t.window?(type==='desk'||type==='workbench'?-1.5:wall?3:0):0)
        -(wall?Math.min(t.run,5)*.09:0)+(type==='throne'?t.v*2+Math.abs(t.u)*.65:0)
        +random()*(formal?.04:settings.symmetry==='organic'?.95:.34);
      choices.push({t,rank});
    }
    choices.sort((x,y)=>x.rank-y.rank);
    for(const {t} of choices){
      const rotations=options.turn!=null?[options.turn]:wall?t.walls:
        span===2?[...new Set([...t.walls,turns,(turns+1)%4,(turns+2)%4,(turns+3)%4])]:
        [t.walls[0]??turns];
      for(const turn of rotations){
        const [dx,dy]=forward[turn];
        const tiles=[t];
        if(span===2){
          const q=floor.get(key(t.x+(vertical?dx:dy),t.y+(vertical?dy:-dx)));
          if(!available(q)||wall&&!vertical&&!q.walls.includes(turn))continue;
          tiles.push(q);
        }
        if(fireplaces.includes(type)&&tiles.some(p=>p.window||p.threshold))continue;
        if(meta.avoid.length&&assets.some(o=>meta.avoid.includes(o.type)&&tiles.some(p=>Math.hypot(o.x-p.x-.5,o.y-p.y-.5)<1.1)))continue;
        const front=wall||type==='throne'?tiles.map(p=>floor.get(key(p.x+dx,p.y+dy))?.i).filter(i=>i!=null):tiles.flatMap(p=>p.adj);
        if(!front.length)continue;
        const last=tiles.at(-1);
        const o={type,x:(t.x+last.x+1)/2,y:(t.y+last.y+1)/2,rotation:Object.hasOwn(petrified,type)?0:loose?random.int(0,359):turn*90,
          span,vertical,scale:light.includes(type)?.54:t.walls.length||span===2?.64:.76,
          variant:random.int(0,2),zone:target.name??options.zone??left.name,generated:true};
        if(options.decor)o.decor=true;
        record(o,tiles,front);
        if(!walk.check()||!compact&&walk.accessible()<assets.length){rollback(assets.length-1);continue;}
        if(t.walls.length)alignment++;
        if(options.close)pairs++;
        return o;
      }
    }
  }
  function ensure(type,target,opts={}){
    const kept=assets.find(o=>o.type===type&&!taken.has(o));
    let o=kept??place(type,target,opts);
    if(!o&&compact){
      o=place(type,target,{short:!['bed','cot'].includes(type),turn:opts.turn});
      if(o)repairs.push(type);
    }
    if(o)taken.add(o);else missing.push(type);
    return o;
  }
  if(control&&!isDen(profile.theme))ensure('wheel',stock);
  if(brood&&profile.focus!=='nest')ensure('nest',rear);
  if(profile.theme==='civic'&&['Hearing Hall','Council Chamber','Committee Room','Jury Room'].includes(r.purpose)
      &&settings.anchor==='auto'&&!settings.turn&&!compact){
    civicSeating({room:r,space:s,place,density:level,index});
    if(!walk.check()||profile.required.some(type=>assets.filter(a=>a.type===type).length<profile.required.filter(t=>t===type).length))
      return {invalid:'No space for public seating',assets};
    return {index,assets,core:assets.length,score:60+assets.length+random(),compact:false,repairs,zones,aisle:[],
      fronts:walk.fronts.map(f=>f.filter(i=>!walk.occupied[i]).map(i=>s.cells[i].id))};
  }
  const stalls=stable&&stablePlan(r,s,index);
  if(stalls){
    for(const id of stalls.aisle)aisle.add(id);
    for(const {p,turn,short} of stalls.rails)place('stallrail',p,{turn,short,range:0,zone:'Stall divider'});
    if(settings.anchor==='auto'&&stalls.bays.length){
      const {u,v}=stalls.bays[0].row[0];head.u=u;head.v=v;
    }
  }
  const focus=colony&&!brood&&profile.focus==='nest'?'bones':profile.focus;
  const bar=taproom&&focus==='counter'&&!compact&&settings.anchor==='auto'&&
    fitBar({space:s,forward,available,place,assets,rollback,aisle,head,random,budget});
  const primary=bar||ensure(focus,head,{turn:throne?turns:undefined,free:layout.form==='island'||settings.anchor==='center'});
  const anchor=primary?local(s,primary):head;
  if(throne&&primary){
    if(primary.rotation!==turns*90||!s.tiles(primary)[0].walls.includes(turns))missing.push('throne facing entrance');
    for(const p of s.cells)if(p.v>anchor.v&&p.v<=Math.max(1,b)&&
      (p.u===anchor.u||p.v<=anchor.v+2&&Math.abs(p.u-anchor.u)<=1)){
      aisle.add(p.id);
      if(walk.occupied[p.i])missing.push('audience space');
    }
    if(!primary.fixed)primary.platform=index===4?'steps':index===1?'dais':'runner';
  }
  const nearby=(type,o,du=1,dv=0,radius=2.5,more={})=>{
    if(!o)return;
    const q=local(s,o);
    return place(type,offset(q,du,dv),{close:q,radius,range:radius,zone:o.zone,...more});
  };
  function seatAt(table,type='chair'){
    const facing=Math.round(table.rotation/90)%4;
    if(taproom&&['roundtable','draughts'].includes(table.type)){
      const near=assets.filter(o=>o.zone===table.zone&&['chair','stool'].includes(o.type)&&Math.hypot(o.x-table.x,o.y-table.y)<1.5);
      const choices=random.shuffle([0,1,2,3,4,5,6,7]).map(i=>{
        const rad=i*Math.PI/4,x=table.x+Math.round(Math.cos(rad)),y=table.y+Math.round(Math.sin(rad));
        const tile=floor.get(key(Math.floor(x),Math.floor(y)));
        const separation=Math.min(2,...near.map(o=>Math.hypot(o.x-x,o.y-y)));
        return {tile,i,separation};
      }).filter(({tile,separation})=>available(tile)&&!tile.threshold&&separation>1);
      for(const {tile,i} of choices){
        const o=place(type,tile,{range:0,turn:0,zone:table.zone});
        if(!o)continue;
        o.rotation=(i*45+90+random.int(-13,13)+360)%360;
        o.tucked=i%2===1;
        pairs++;return o;
      }
      return;
    }
    const sides=[0,2,1,3];
    for(const side of sides){
      const turn=(facing+side)%4,[x,y]=forward[turn];
      for(const tile of s.tiles(table)){
        const seat=floor.get(key(tile.x+x,tile.y+y));
        if(!available(seat))continue;
        const o=place(type,seat,{range:0,turn:(turn+2)%4,zone:table.zone});
        if(o){o.tucked=(side===0||side===2)&&!['roundtable','draughts','vanity'].includes(table.type);pairs++;return o;}
      }
    }
  }
  function meal(target,required=false){
    const before=assets.length;
    for(const turn of [turns,(turns+1)%4,(turns+2)%4,(turns+3)%4]){
      const table=place('banquet',target,{turn,range:3});
      if(!table)continue;
      const [dx,dy]=forward[turn];
      const first=floor.get(key(Math.floor(table.x-dy*.5),Math.floor(table.y+dx*.5)));
      const ok=[-1,1].every(sign=>{
        const p=floor.get(key(first.x+dx*sign,first.y+dy*sign));
        return p&&place('bench',p,{turn,range:0,zone:target.name});
      });
      if(ok){pairs+=2;return true;}
      rollback(before);
    }
    // When the bar takes the preferred bay, search for a complete dining set.
    if(required&&taproom){
      for(const p of sites)for(const turn of [turns,(turns+1)%4,(turns+2)%4,(turns+3)%4]){
        const [dx,dy]=forward[turn];
        const at=(i,j)=>floor.get(key(p.x+i*dx+j*dy,p.y+i*dy-j*dx));
        if(![-1,0,1].every(i=>available(at(i,0))&&available(at(i,1))))continue;
        const exact=(type,i)=>place(type,at(i,0),{turn,range:0,zone:target.name});
        if(exact('banquet',0)&&exact('bench',-1)&&exact('bench',1)){pairs+=2;return true;}
        rollback(before);
      }
    }
    if(required){
      const table=place('table',target);
      if(!table||!seatAt(table,'stool')){rollback(before);missing.push('table and seating');}
      else repairs.push('small table');
    }
  }
  if(family==='smith'){
    const work=[offset(anchor,0,2),offset(anchor,-Math.sign(anchor.u),1),offset(anchor,1,2),offset(anchor,-2,0),offset(anchor,2,1)][index];
    const anvil=ensure('anvil',work,{close:anchor,radius:3});
    const hot=anvil?local(s,anvil):anchor;
    const trough=ensure('trough',offset(hot,2,0),{close:hot,radius:2.6});
    const finish=trough?local(s,trough):hot;
    ensure('workbench',index===4?right:offset(finish,0,2),{close:finish,radius:3.6});
    ensure('coals',offset(anchor,-1,0),{close:anchor,radius:2.5});
    ensure('ingots',offset(anchor,-2,0),{close:anchor,radius:3});
    ensure('tongs',offset(hot,-1,0),{close:hot,radius:2});
  }else if(family==='brew'){
    const vat=ensure('vat',left);
    const bench=ensure('workbench',offset(anchor,1,1),{close:anchor,radius:3});
    const prep=bench?local(s,bench):anchor;
    ensure('malt',offset(prep,-1,0),{close:prep,radius:2.5});
    ensure('cask',rear,{close:vat?local(s,vat):left,radius:4});
  }else if(profile.pattern==='dining')meal(left,true);
  else{
    for(const [j,type] of profile.required.slice(1).entries()){
      const parent={chair:'desk',stool:'workbench',bandage:'cot',chest:'bed',candles:focus,basin:'bedroll',
        cauldron:'hearth',shields:'rack',flasks:'workbench',mortar:'workbench',retort:'workbench',coins:'chest'}[type];
      const base=fixtures.get(parent)??(type==='chair'?fixtures.get('table'):null);
      if(base&&['chair','stool'].includes(type)&&!assets.some(o=>o.type===type&&!taken.has(o))){
        const seat=seatAt(base,type);
        if(seat)taken.add(seat);else missing.push(type);
      }else if(base){
        const q=local(s,base);
        if(bedroom&&type==='chest'&&base.type==='bed'){
          const [dx,dy]=forward[base.rotation/90];
          ensure(type,local(s,{x:base.x+1.5*dx,y:base.y+1.5*dy}),{close:q,radius:2.6});
        }else ensure(type,offset(q,type==='chair'?0:1,type==='chair'?1:0),{close:q,radius:type==='chair'?1.6:2.6,turn:type==='chair'?(base.rotation/90+2)%4:undefined});
      }else ensure(type,zones[1+j%4]);
    }
  }
  if(compact&&r.homeId&&assets.some(o=>o.type===(r.purpose==='Granary'?'counter':'bed')))missing.length=0;
  if(missing.length)return {assets,missing,invalid:'Missing '+missing.join(', ')};
  const curiosity=r.extraFeatures?.find(f=>f.furnished&&f.motif?.startsWith('inn-'))?.motif;
  if(curiosity&&!s.fixed.some(o=>o.type===curiosity)){
    const wall=['inn-oracle','inn-mirror','inn-whale','inn-anchor','inn-bell','inn-clock','inn-loom'].includes(curiosity);
    const target={u:-mirror*Math.max(1,a-2),v:wall?b:Math.max(1,b-2),name:'Inn curiosities'};
    if(!wall||!place(curiosity,target,{wall:true})){
      place(curiosity,target)??place(curiosity,target,{short:true});
    }
  }
  const core=assets.length;
  function bedside(bed){
    if(!bed||assets.length>=budget||bed.freeform)return;
    const [dx,dy]=forward[Math.round(bed.rotation/90)%4];
    const x=bed.x-dx*.5,y=bed.y-dy*.5;
    for(const sign of [mirror,-mirror]){
      const target=local(s,{x:x+dy*sign,y:y-dx*sign});
      if(place('nightstand',target,{range:.1,turn:bed.rotation/90,zone:'Bedside'}))return;
    }
    nearby('nightstand',bed,1,0,1.85,{zone:'Bedside'});
  }
  if(bedroom){
    const bed=fixtures.get('bed')??fixtures.get('canopybed');
    if(!fixtures.has('nightstand'))bedside(bed);
    if(!/Barracks|Bunk|Dormitory|Hostel|Guard|Soldier|Staff Quarters|Worker Quarters/.test(r.purpose)&&assets.length+2<=budget){
      const vanity=place('vanity',right,{wall:true,zone:'Dressing'});
      if(vanity)seatAt(vanity,'stool');
    }
    if(assets.length+2<=budget&&s.cells.length>=30&&!/Barracks|Dormitory|Hostel/.test(r.purpose)){
      const n=assets.length;
      const table=place(suite?'writingtable':'roundtable',rear,{range:3});
      if(table&&!seatAt(table))rollback(n);
    }
  }
  const domestic=/^(Cottage|Farmhouse|Coaching Inn|Common Room|Taproom|Parlour|Private Suite|Guest Quarters|Great Hall|Throne Room|Dining Room|Road Lodge|Boarding House)$/.test(r.purpose);
  if(domestic&&!(r.purpose==='Common Room'&&ctx.inn==='hearth')&&!compact&&assets.length<budget){
    const hearthRoll=rng(ctx.seed+'/fireside');
    const grand=suite||throne||/Great Hall/.test(r.purpose)||settings.wealth==='wealthy';
    const house=['Cottage','Farmhouse','Road Lodge','Boarding House'].includes(r.purpose);
    const existing=s.fixed.concat(assets).find(o=>o.type==='hearth'||fireplaces.includes(o.type));
    const fire=existing??(hearthRoll()<(house?.88:.55)&&
      place(grand?fireplaces[1]:fireplaces[0],{u:mirror*a,v:0,name:'Fireside'},{wall:true}));
    if(assets.length<budget&&!s.fixed.some(o=>furRugs.includes(o.type))&&hearthRoll()<(fire?.8:.38)){
      const rug=hearthRoll.pick(grand?furRugs:furRugs.slice(0,3));
      if(fire){
        const [dx,dy]=forward[Math.round(fire.rotation/90)%4];
        const spot=local(s,{x:fire.x+dx*2-dy*.5,y:fire.y+dy*2+dx*.5});
        place(rug,spot,{range:1.5,turn:Math.round(fire.rotation/90)%4,zone:'Fireside'});
      }else place(rug,rear,{range:2,zone:'Furs'});
    }
  }
  if(r.purpose==='Linen Store'&&assets.length+2<=budget){
    const n=assets.length;
    const table=place('table',right,{range:3});
    if(table&&!seatAt(table,'stool'))rollback(n);
  }
  const add=(type,target,opts={})=>{
    if(assets.length>=budget||type==='nest'&&colony&&!brood||type==='banquet')return;
    return place(type,target,{range:2.8,...opts});
  };
  const flank=(type,x,y)=>{
    if(assets.length+2>budget)return;
    const n=assets.length;
    if(![-1,1].every(sign=>add(type,{u:sign*x,v:y},{range:formal?1:2})))rollback(n);
  };
  if(throne){
    if(profile.story.includes('crown'))add('chest',{u:-Math.max(2,a-1),v:-b});
    const lane=Math.max(2,Math.round(a*.62));
    if(index===1)for(let v=-b+1;v<=b;v+=3)flank('pillar',lane,v);
    if(index===2){flank('standard',2,anchor.v);flank('shields',a,0);flank('skull',a,1);}
    if(index===3)for(const z of zones.slice(1))add('chair',z,{turn:z.v>0?(turns+2)%4:z.u<0?(turns+3)%4:(turns+1)%4});
    if(index===4){flank('rack',a,b-1);flank('bench',a-1,1);}
    flank('brazier',Math.min(a,2),anchor.v+1);
    if(!index)flank('standard',a,-b);
  }else if(family==='smith'){
    if(index===2){nearby('anvil',primary,-2,2,3);add('crate',stock);}
    if(index===4){add('workbench',left);add('rack',stock);add('chest',rear);}
    nearby('bellows',primary,1,0);
    nearby('bucket',fixtures.get('trough'),1,0,1.5);
    nearby('rack',fixtures.get('workbench'),0,1);
  }else if(family==='brew'){
    if(index===3)add('counter',right);
    if(index===1||index===2)for(const z of zones.slice(2))add('vat',z);
    for(let i=0;i<3&&assets.length<budget;i++)nearby('cask',fixtures.get('cask'),i-1,1);
  }
  // Build outward from the working fixture. Keep the central route for
  // visitors, with wall-mounted pieces facing their accessible side.
  const wallPieces=['memorial','firebox','toolrail','scrollpress','bottlebin','pantryrack','linenpress'];
  const parents={votives:['memorial','altar','shrine'],crucible:['firebox','mouldbench','forge'],
    toolrail:['workbench','anvil'],harvest:['pantryrack','counter'],alembic:['workbench','retort'],
    washbowl:['bed','cot','basin'],slipperchest:['bed','cot'],arrowstand:['rack'],
    fieldkit:['bedroll','rack'],scrollpress:['desk','lectern'],reliquary:['shrine','altar']};
  const menagerie=profile.theme==='basilisk'&&r.purpose==='Stone Menagerie';
  const fittings=menagerie?random.shuffle(profile.fittings.slice()).slice(0,Math.min(7,2+Math.floor(level/20))):profile.fittings;
  if(!stable)for(const [i,type] of fittings.entries()){
    if(bar&&['pantryrack','bottlebin'].includes(type))continue;
    if(assets.length>=budget&&!(signature&&!i))break;
    if(assets.some(o=>o.type===type&&o.fixed))continue;
    const parent=parents[type]?.map(k=>fixtures.get(k)).find(Boolean);
    const wall=wallPieces.includes(type)||type==='washbowl'&&suite;
    const flank=i<2?-mirror:mirror;
    let target=[left,right,rear,stock][i];
    if(isDen(profile.theme)){
      // Position the lair group just inside the room where the details are visible.
      const [u,v]=[[-.46,.25],[.32,-.38],[.46,.29],[-.36,-.35]][i%4];
      target={u:u*a*mirror,v:v*b,name:'Lair'};
      if(menagerie){
        const angle=i*2.4+index*.69,radius=.44+.3*random();
        target={u:a*radius*Math.cos(angle),v:b*radius*Math.sin(angle),name:'Petrified procession'};
      }else if(ctx.lake&&ctx.bankSide){
        const [x,y]=[[-.31,.21],[-.27,-.16]][i%2];
        const [u,v]=ctx.bankSide==='north'?[-y,x]:ctx.bankSide==='south'?[y,-x]:ctx.bankSide==='east'?[-x,-y]:[x,y];
        target={...local(s,{x:r.cx+.5+u*r.w,y:r.cy+.5+v*r.h}),name:'Shore'};
      }else if(profile.theme==='troll'||profile.theme==='dragon'){
        const side=profile.theme==='dragon'?1:-1;
        const px=r.cx+.5+side*(i?1:-1)*a*.51,py=r.cy+.5+side*b*.56;
        target={...local(s,{x:px,y:py}),name:'Lair'};
      }
    }
    if(type==='memorial'||type==='quenchvat'||type==='mouldbench')
      target={u:flank*(wall?a:Math.max(1,a-1)),v:-Math.floor(b/2),name:'Side aisle'};
    if(type==='firebox')target={...anchor};
    if(type==='washbowl'&&suite)target=stock;
    else if(parent){
      const [dx,dy]=forward[Math.round(parent.rotation/90)%4];
      const reach=type==='slipperchest'?1.5:1;
      target=local(s,{x:parent.x+dx*reach,y:parent.y+dy*reach});
    }
    const opts={wall,zone:'Fittings',range:wall?4:2.6};
    const fitted=place(type,target,opts);
    if(!fitted&&(signature&&!i||isDen(profile.theme)))place(type,target,{zone:'Fittings'})??place(type,target,{short:true,zone:'Fittings'});
  }
  if(profile.theme==='civic'&&!compact)civicOffice(r,s,place,level);
  if(stalls)stockStalls(stalls,place,assets,budget,index);
  else if(ctx.inn) dressInn({style:ctx.inn,purpose:r.purpose,a,b,mirror,turns,place,seatAt,assets,budget,random,rollback,local:o=>local(s,o)});
  const group=profile.assembly;
  const kind=profile.furnishings[index%profile.furnishings.length];
  if(!stable&&!taproom&&!cell&&kind&&assets.length<budget&&!(bedroom&&fixtures.has(kind))){
    if(kind==='nightstand'&&fixtures.has('bed'))bedside(fixtures.get('bed'));
    else if(kind==='canopybed'&&!suite&&settings.wealth==='extravagant')add(kind,stock);
    else if(kind==='writingtable'||kind==='roundtable'){
      const station=add(kind,stock);
      if(station&&!seatAt(station))rollback(assets.length-1);
    }else if(kind!=='canopybed'&&(kind!=='butcherblock'||profile.pattern==='cooking'))add(kind,stock);
  }
  function station(z){
    if(assets.length>=budget||throne||['smith','brew'].includes(family))return;
    if(profile.pattern==='dining'){if(assets.length+3<=budget)meal(z);return;}
    const type=group[0];
    if(!type||type==='nest'&&colony&&!brood)return;
    const n=assets.length;
    const main=add(type,z);
    if(!main)return;
    if(bedroom&&type==='bed')bedside(main);
    for(const [i,child] of group.slice(1).entries()){
      if(assets.length>=budget&&child!=='chair')break;
      if(child==='nest'&&colony&&!brood)continue;
      const seat=child==='chair'||child==='stool';
      const item=seat?seatAt(main,child):nearby(child,main,i?-1:1,0,2.1);
      if(!item&&seat){rollback(n);break;}
    }
  }
  if(bay){
    // Group stock in bays. Each placement still has to pass circulation.
    const stockTypes=/Wine|Bottle|Cask|Aging/.test(r.purpose)?['cask','barrel','cask','crate']:
      /Grain|Root|Cold|Salt/.test(r.purpose)?['sacks','crate','basket','barrel']:
      /Cooper|Barrel/.test(r.purpose)?['barrel','cask','barrel','crate']:['crate','barrel','crate','sacks'];
    const side=random.pick([-1,1]);
    for(let step=0;step<=b*2&&assets.length<budget;step++){
      for(let row=0;row<2&&assets.length<budget;row++){
        for(const sign of [side,-side]){
          const u=sign*(a-row),v=mirror*(step%2?1:-1)*(b-Math.floor(step/2));
          if(Math.abs(u)<2||row&&Math.abs(v)<2)continue;
          const type=stockTypes[(index+Math.floor(step/3)+(sign===side?0:2)+row)%4];
          add(type,{u,v,name:'Storage bay'},{range:.6});
        }
      }
    }
  }else if(ctx.sewer&&r.purpose==='Hidden Cache'){
    const table=add('table',left);
    if(table)seatAt(table);
    add('lantern',head);
    add('bedroll',right);
    add('bedroll',rear);
    add('chest',stock);
    for(const z of [stock,rear,right])station(z);
  }else if(taproom){
    if(!fixtures.has('table')&&assets.length+2<=budget){
      const n=assets.length,table=add('table',right);
      if(table&&!seatAt(table))rollback(n);
    }
  }else if(profile.pattern==='dining'&&s.cells.length>=35){
    const n=assets.length;
    const table=add('table',right);
    if(table){
      if(!seatAt(table))rollback(n);
      else seatAt(table);
    }
    for(const z of [rear,stock])station(z);
  }else if(profile.pattern==='memorial'||['Casting Floor','Furnace Hall','Quench Baths'].includes(r.purpose)){
    // A paired work area or a quiet devotional aisle, without repeating
    // the room's primary object in every unused corner.
    if(profile.pattern==='memorial'){
      for(const u of [-1,1])add('bench',{u:u*Math.max(1,a-2),v:1,name:'Mourners'},{turn:(turns+1)%4,range:2});
      add('votives',right);
    }else{
      const work=fixtures.get('firebox')??fixtures.get('mouldbench')??fixtures.get('quenchvat');
      if(work&&assets.length<budget)nearby('anvil',work,0,2,2.7);
      if(!fixtures.has('bucket'))add('bucket',rear);
      if(!fixtures.has('ingots'))add('ingots',stock);
      if(!fixtures.has('workbench'))add('workbench',right);
      if(work&&assets.length<budget)nearby('tongs',work,1,0,1.8);
      if(s.cells.length>=56){
        // Keep incoming material together on the wall across from the pour.
        const supply={u:mirror*(a-1),v:b-1,name:'Receiving'};
        const cart=add('handcart',supply);
        if(cart)for(const [i,type] of ['crate','barrel','sacks'].entries()){
          if(assets.length>=budget)break;
          nearby(type,cart,i===1?-mirror:mirror,i===2?-1:0,1.6,{zone:'Storage bay'});
        }
      }
    }
  }else if(bedroom&&(suite||/Chamber|Lodging|Guest|Apartments|Bedroom|Cottage/.test(r.purpose))){
    if(!suite&&s.cells.length>=42)station(stock);
    const bed=fixtures.get('bed');
    if(bed&&assets.length<budget)nearby('slippers',bed,-1,1,1.9,{zone:'Bedside'});
    if(assets.length<budget)nearby('foldedrobe',fixtures.get('vanity')??bed,1,0,2);
  }else if(suite){
    const desk=add('desk',right);
    if(desk&&!seatAt(desk))rollback(assets.length-1);
  }else if(isDen(profile.theme)){
    // Lairs have one focal group. Cluster small finds around it instead of
    // duplicating an entire assembly in every corner of the chamber.
    const finds=random.shuffle([...new Set([...group,...profile.optional])]);
    for(const [i,type] of finds.slice(0,level>75?4:2).entries()){
      if(!fixtures.has(type))add(type,[rear,left,right,stock][i]);
    }
  }else if(!stable&&!cell&&!muster&&profile.pattern!=='transit'){
    const repeats=family==='wild'||family==='dorm'||family==='store'||family==='meal'||profile.pattern==='library';
    for(const z of zones.slice(1,repeats?5:3))station(z);
    if(repeats&&budget>=16)for(const z of zones.slice(1))station({...z,v:Math.round(z.v*.45),u:Math.round(z.u*.6)});
  }
  for(const [i,type] of profile.optional.slice(group.length,profile.optional.length-profile.furnishings.length).entries()){
    if(['chair','bench','desk','banquet','stool'].includes(type)||assets.length>=budget)continue;
    if(assets.some(o=>objects.get(o.type)?.surface.includes(type)))continue;
    if(['smith','throne','brew'].includes(family)&&fixtures.has(type))continue;
    const related=assets.find(o=>objects.get(o.type)?.compatible.includes(type));
    if(related)nearby(type,related);else add(type,zones[1+i%4]);
  }
  if(level>65&&!stable&&!cell&&!muster&&!training&&!throne&&profile.pattern!=='transit'){
    const extra=random.shuffle([...new Set([...profile.fittings,...profile.furnishings,...profile.optional])]);
    let remaining=Math.ceil((level-65)*s.cells.length/330);
    for(const type of extra){
      if(remaining<=0||assets.length>=budget)break;
      if(['bench','chair','stool','banquet','table','bed','cot','canopybed','throne','nest'].includes(type)||fixtures.has(type))continue;
      if(add(type,random.pick([stock,rear,left,right])))remaining--;
    }
  }
  const story=[...profile.story];
  if(!cell&&family!=='wild'&&profile.pattern!=='transit'&&s.cells.length>=25){
    for(const type of damagedGoods(state,random)){
      if(assets.length>=budget+2)break;
      place(type,random.pick([rear,stock,left]),{decor:true,range:2.5,zone:'Disrepair'});
    }
  }
  const trace=CONDITIONS[state]?.assets;
  if(trace&&r.number%2===0&&!colony)story.unshift(random.pick(trace));
  for(const type of story){
    if(assets.length>=(level<65?budget+Math.floor(level/20):Math.max(core+3,budget+4))||fixtures.has(type)||type==='nest')continue;
    if(assets.some(o=>objects.get(o.type)?.surface.includes(type)))continue;
    const parent=assets.find(o=>objects.get(o.type)?.compatible.includes(type))??primary;
    if(!nearby(type,parent,-1,1,3.5,{decor:true})&&profile.story.includes(type))
      place(type,stock,{decor:true,range:4});
  }
  if(!walk.check())return {invalid:'Inaccessible fixture',assets};
  const reach=walk.reachable();
  const balance=Math.abs(assets.reduce((sum,o)=>sum+local(s,o).u,0))/Math.max(1,a*assets.length);
  const score=25+12*walk.accessible()/assets.length+8*clamp(reach.length/(s.cells.length*.7),0,1)+20*Math.min(1,assets.length/budget)
    +15*Math.min(1,pairs/Math.max(1,assets.length/3))+10*(1-balance)
    +5*Math.min(1,alignment/Math.max(1,assets.length))+5*random()-repairs.length*2;
  return {index,assets,core,score,compact:compact||!!repairs.length,repairs,zones,aisle:[...aisle],
    fronts:walk.fronts.map(f=>f.filter(i=>!walk.occupied[i]).map(i=>s.cells[i].id))};
}


function decorate(assets,ctx,revision){
  const {settings,profile,seed}=ctx;
  const random=rng(seed+'/story/'+revision);
  const rich=['wealthy','extravagant'].includes(settings.wealth);
  const decay=['ruined','abandoned','burned','collapsed'].includes(settings.condition);
  const used=new Set();
  for(const o of assets){
    if(o.fixed||o.manual&&o.fixed!==false)continue;
    const meta=objects.get(o.type);
    delete o.dressing;
    if(!meta)continue;
    const candidates=meta.surface.filter(type=>!assets.some(a=>a.type===type));
    const preferred=candidates.filter(t=>profile.story.includes(t)&&!used.has(t));
    const prop=random.pick(preferred)??random.pick(candidates);
    const extra=meta.physical[0]===2?random.pick(preferred.filter(t=>t!==prop)):null;
    used.add(prop);used.add(extra);
    const rug=meta.underlay&&(!decay&&rich||o.type==='throne'||o.type==='bed'&&settings.wealth!=='poor'&&random()<.4);
    const wear=decay?'dust':o.type==='forge'?'soot':o.type==='anvil'?'scraps':null;
    if(rug||wear||prop)o.dressing={rug:!!rug,wear,prop:prop??null,extra:extra??null,side:random()<.5?-1:1,rich,variant:random.int(0,2)};
    if(o.decor)o.variant=random.int(0,2);
  }
}

export function compose(d,r,{stairs,architecture,settings={},preview=false}={}){
  const base=profileFor(d,r);
  const profile=base.theme==='dragon'?dragonProfile(d.settings,base):base;
  const options={condition:d.settings.condition,wealth:'ordinary',symmetry:profile.symmetry,
    density:r.density??d.settings.density,turn:0,anchor:'auto',layout:'auto',...r.design,...settings};
  if(options.condition==='inherit')options.condition=d.settings.condition;
  if(options.symmetry==='inherit')options.symmetry=profile.symmetry;
  const space=roomSpace(d,r,stairs??stairPlan(d).get(r.id)??[],architecture??architecturalPlan(d,r.level),options,profile);
  const colony=d.settings.condition==='nesting';
  const ctx={space,r,profile,settings:options,cellar:(r.siteTheme??d.settings.theme)==='cellars',seed:d.seed+'/design/'+r.id+'/'+(r.revision??0),
    lake:profile.theme==='dragon'&&dragonType(d.settings)==='water',
    bankSide:profile.theme==='dragon'&&/Hoard Vault|Tribute Gallery/.test(r.purpose)&&['fire','water'].includes(dragonType(d.settings))?
      (d.rooms.length===1?d.settings.entranceSide??'west':'west'):null,
    sewer:(r.siteTheme??d.settings.theme)==='sewer',
    inn:profile.theme==='inn'&&formFor({...d.settings,theme:'inn'},0).style,
    colony,brood:colony&&nestingRooms(d).has(r.id),control:d.environment?.controlRoomId===r.id};
  const auto=options.layout==='auto'||!profile.layouts[Number(options.layout)];
  const ids=preview?[0,1,2,3,4]:auto?rng(ctx.seed).shuffle([0,1,2,3,4]):[Number(options.layout)];
  const candidates=[];
  for(const index of ids){
    let plan=candidate(ctx,index);
    if(plan.invalid)plan=candidate(ctx,index,true);
    plan.index=index;
    if(!plan.invalid){
      plan.assets.push(...space.fixed.filter(o=>o.freeform));
      const used=new Set(space.fixed.map(o=>o.id));
      let counter=0;
      for(const o of plan.assets)if(o.generated&&!space.fixed.includes(o)){
        while(used.has(r.id+'-asset-'+counter))counter++;
        o.id=r.id+'-asset-'+counter++;
      }
      decorate(plan.assets,ctx,r.decorationRevision??0);
      for(const o of plan.assets)if(!o.fixed&&(ctx.cellar||profile.pattern==='stores'||o.zone==='Storage bay')&&['barrel','crate','cask','sacks','basket'].includes(o.type)){
        o.scale=.88;
        if(['barrel','crate','cask'].includes(o.type))o.storage=true;
      }
      plan.assets=setTabletops(plan.assets,profile,rng(ctx.seed+'/surfaces/'+(r.decorationRevision??0)),false,options.density);
    }
    candidates.push(plan);
    if(auto&&!preview&&candidates.filter(p=>!p.invalid&&!p.compact).length>=2)break;
  }
  const best=candidates.filter(p=>!p.invalid).sort((a,b)=>b.score-a.score)[0];
  return {best,candidates,space,profile,warning:best?null:candidates[0].invalid};
}

export function furnishRoom(d,r,random,stairs,architecture){
  const {best,warning,space}=compose(d,r,{stairs,architecture});
  r.assets=best?.assets??space.fixed;
  r.composition=best?{index:best.index,score:Math.round(best.score),compact:best.compact}:{warning};
}

export function redesign(d,r,settings,decorOnly=false){
  const profile=profileFor(d,r);
  if(r.locked)throw Error('Unlock this room before changing its contents.');
  if(decorOnly){
    r.decorationRevision=(r.decorationRevision??0)+1;
    const policy={...r.design,wealth:settings.wealth,condition:settings.condition};
    r.design=policy;
    decorate(r.assets,{profile,settings:{...policy,condition:policy.condition==='inherit'?d.settings.condition:policy.condition},
      seed:d.seed+'/design/'+r.id+'/'+(r.revision??0)},r.decorationRevision);
    setTabletops(r.assets,profile,rng(d.seed+'/surfaces/'+r.id+'/'+r.decorationRevision),true,settings.density??r.density??d.settings.density);
    return;
  }
  const next={...r,design:settings,density:settings.density,revision:(r.revision??0)+1};
  furnishRoom(d,next);
  if(next.composition.warning)throw Error(next.composition.warning+'. Try another layout, unlock furniture or enlarge the room.');
  Object.assign(r,next);
}
