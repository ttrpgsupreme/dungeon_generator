import {objects,profileFor} from '../content/composition.js';
import {nestingRooms} from './traces.js';
import {CONDITIONS} from '../content/themes.js';
import {key,rng} from './random.js';
import {architecturalPlan,circulation,distance,forward,roomSpace} from './room-space.js';
import {stairPlan} from './stairs.js';
import {setTabletops} from './tabletop.js';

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
  const budget=cell||muster?3:clamp(Math.round(s.cells.length*(.07+settings.density*.0018)*amount*profile.density),4,training?6:45);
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

  const inTrack=p=>Math.abs(p.x-r.cx)<r.w*(r.w>=r.h?.4:.28)&&Math.abs(p.y-r.cy)<r.h*(r.w>=r.h?.28:.4);
  const available=p=>p&&(!muster||Math.hypot(p.x-r.cx,p.y-r.cy)>Math.min(3.75,Math.min(r.w,r.h)*.37))&&(!training||!inTrack(p))&&!walk.occupied[p.i]&&!reserved.has(p.id)&&!aisle.has(p.id);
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
      if(type==='throne'&&(!t.walls.includes(turns)||t.v>=0))continue;
      const delta=dist(t,target);
      if(delta>(options.range??Infinity))continue;
      if(options.close&&dist(t,options.close)>(options.radius??3))continue;
      const edge=meta.anchor==='edge'&&!options.free;
      const rank=delta+(t.threshold?3:0)+(edge&&!t.walls.length?1.6:0)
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
        if(meta.avoid.length&&assets.some(o=>meta.avoid.includes(o.type)&&tiles.some(p=>Math.hypot(o.x-p.x-.5,o.y-p.y-.5)<1.1)))continue;
        const front=wall||type==='throne'?tiles.map(p=>floor.get(key(p.x+dx,p.y+dy))?.i).filter(i=>i!=null):tiles.flatMap(p=>p.adj);
        if(!front.length)continue;
        const last=tiles.at(-1);
        const o={type,x:(t.x+last.x+1)/2,y:(t.y+last.y+1)/2,rotation:loose?random.int(0,359):turn*90,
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
  if(control)ensure('wheel',stock);
  if(brood&&profile.focus!=='nest')ensure('nest',rear);
  const focus=colony&&!brood&&profile.focus==='nest'?'bones':profile.focus;
  const primary=ensure(focus,head,{turn:throne?turns:undefined,free:layout.form==='island'||settings.anchor==='center'});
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
    for(const side of [0,2,1,3]){
      const turn=(facing+side)%4,[x,y]=forward[turn];
      for(const tile of s.tiles(table)){
        const seat=floor.get(key(tile.x+x,tile.y+y));
        if(!available(seat))continue;
        const o=place(type,seat,{range:0,turn:(turn+2)%4,zone:table.zone});
        if(o){o.tucked=side===0||side===2;pairs++;return o;}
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
        ensure(type,offset(q,type==='chair'?0:1,type==='chair'?1:0),{close:q,radius:type==='chair'?1.6:2.6,turn:type==='chair'?(base.rotation/90+2)%4:undefined});
      }else ensure(type,zones[1+j%4]);
    }
  }
  if(missing.length)return {assets,missing,invalid:'Missing '+missing.join(', ')};
  const core=assets.length;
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
  const group=profile.assembly;
  if(!cell&&profile.furnishings.length&&assets.length<budget){
    const kind=profile.furnishings[index%profile.furnishings.length];
    if(kind==='nightstand'&&fixtures.has('bed'))nearby(kind,fixtures.get('bed'),1,0,1.8);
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
    for(const [i,child] of group.slice(1).entries()){
      if(assets.length>=budget&&child!=='chair')break;
      if(child==='nest'&&colony&&!brood)continue;
      const seat=child==='chair'||child==='stool';
      const item=seat?seatAt(main,child):nearby(child,main,i?-1:1,0,2.1);
      if(!item&&seat){rollback(n);break;}
    }
  }
  if(suite){
    const desk=add('desk',right);
    if(desk&&!seatAt(desk))rollback(assets.length-1);
  }else if(!cell&&!muster&&profile.pattern!=='transit'){
    for(const z of zones.slice(1))station(z);
    if(budget>=16)for(const z of zones.slice(1))station({...z,v:Math.round(z.v*.45),u:Math.round(z.u*.6)});
  }
  for(const [i,type] of profile.optional.slice(group.length,profile.optional.length-profile.furnishings.length).entries()){
    if(['chair','bench','desk','banquet','stool'].includes(type)||assets.length>=budget)continue;
    if(assets.some(o=>objects.get(o.type)?.surface.includes(type)))continue;
    if(['smith','throne','brew'].includes(family)&&fixtures.has(type))continue;
    const related=assets.find(o=>objects.get(o.type)?.compatible.includes(type));
    if(related)nearby(type,related);else add(type,zones[1+i%4]);
  }
  const story=[...profile.story];
  const trace=CONDITIONS[state]?.assets;
  if(trace&&r.number%2===0&&!colony)story.unshift(random.pick(trace));
  for(const type of story){
    if(assets.length>=Math.max(core+3,budget+4)||fixtures.has(type)||type==='nest')continue;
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
  const profile=profileFor(d,r);
  const options={condition:d.settings.condition,wealth:'ordinary',symmetry:profile.symmetry,
    density:r.density??d.settings.density,turn:0,anchor:'auto',layout:'auto',...r.design,...settings};
  if(options.condition==='inherit')options.condition=d.settings.condition;
  if(options.symmetry==='inherit')options.symmetry=profile.symmetry;
  const space=roomSpace(d,r,stairs??stairPlan(d).get(r.id)??[],architecture??architecturalPlan(d,r.level),options,profile);
  const colony=d.settings.condition==='nesting';
  const ctx={space,r,profile,settings:options,seed:d.seed+'/design/'+r.id+'/'+(r.revision??0),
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
      plan.assets=setTabletops(plan.assets,profile,rng(ctx.seed+'/surfaces/'+(r.decorationRevision??0)));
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
    setTabletops(r.assets,profile,rng(d.seed+'/surfaces/'+r.id+'/'+r.decorationRevision),true);
    return;
  }
  const next={...r,design:settings,density:settings.density,revision:(r.revision??0)+1};
  furnishRoom(d,next);
  if(next.composition.warning)throw Error(next.composition.warning+'. Try another layout, unlock furniture or enlarge the room.');
  Object.assign(r,next);
}
