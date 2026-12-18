import {dimensions} from './footprint.js';
import {supports,tabletop,objects} from '../content/composition.js';
import {supper,smallGoods} from '../content/inn-goods.js';

const office='folio letter scrolls ledger map quill inkpot inkpots keys seal compass globe mapcase letters purse songbook'.split(' ');
const meal=[...supper,...'bread pitcher pie fruitbowl plate mug tankards goblet dice bottle'.split(' ')];
const service='candles taper coins basket chalice skull horn alms perfume'.split(' ');
const craft='mallet tongs flasks mortar jars scalespan retort herbs specimen thread bandage'.split(' ');
const fits={
  vanity:['hairbrush','jewelcase','perfume','candles','letter'],
  desk:[...office,'mug','bottle'],writingtable:[...office,'mug','bottle'],nightstand:['letter','folio','mug','bottle','taper','nightjug','jewelcase'],
  table:[...office,...meal,...craft,...smallGoods],roundtable:[...meal,...office,...smallGoods],banquet:meal,sideboard:meal,
  counter:[...office,...meal,...craft],workbench:[...craft,...office,'mug','bottle','mould'],altar:['folio','scrolls','censer','letter'],
  slab:craft,butcherblock:['mallet','bread','plate'],washstand:['soap','bottle','jars'],chest:[...office,'amenders']
};
const cargo={
  crate:['crate','sacks','basket','jars','rope','bottle','ledger','candles'],
  barrel:['barrel','basket','jars','bottle','mug','candles'],
  cask:['cask','rope','bottle','pitcher','mug']
};
export function compatible(host,type){
  if(host.storage&&Object.hasOwn(cargo,host.type))return cargo[host.type].includes(type);
  return supports.has(host.type)&&tabletop.has(type)&&(service.includes(type)||fits[host.type]?.includes(type)||objects.get(host.type).surface.includes(type));
}
export function toLocal(host,x,y){
  const a=host.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return {u:(x-host.x)*c+(y-host.y)*s,v:(y-host.y)*c-(x-host.x)*s};
}
export function toWorld(host,o){
  const a=host.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return {x:host.x+o.u*c-o.v*s,y:host.y+o.u*s+o.v*c};
}
export function validTop(host,o,items){
  const [w,h]=dimensions(host);
  return Math.abs(o.u)+o.size/2<=w*.46+.001&&Math.abs(o.v)+o.size/2<=h*.46+.001&&
    (host.type!=='roundtable'||Math.hypot(o.u/w,o.v/h)+o.size/(2*Math.min(w,h))<=.46)&&
    items.every(b=>Math.max(Math.abs(b.u-o.u),Math.abs(b.v-o.v))>=(o.size+b.size)/2);
}
// Store surface coordinates in the furniture's own frame. Translation and
// rotation therefore never require synchronising a second world position.
export function topSlot(host,type,aim={u:0,v:0},items=host.top??[],sizes=[.5,.25]){
  if(!compatible(host,type))return;
  const [w,h]=dimensions(host);
  for(const size of sizes){
    let best,cost=Infinity;
    for(let i=-Math.floor(w*2);i<=w*2;i++)for(let j=-Math.floor(h*2);j<=h*2;j++){
      const o={type,u:i/4,v:j/4,size,rotation:0,variant:0};
      const rank=(o.u-aim.u)**2+(o.v-aim.v)**2;
      if(rank<cost&&validTop(host,o,items)){best=o;cost=rank;}
    }
    if(best)return best;
  }
}
export function editTop(model,id,index,child,patch){
  const next=structuredClone(model),host=next.rooms.find(r=>r.id===id).assets[index];
  const list=host.top??=[],old=list[child];
  if(!old)throw Error('Select an object on the furniture.');
  if(!patch)list.splice(child,1);
  else{
    const o={...old,...patch,manual:true,accent:false};
    if(![.25,.5,.75,1].includes(o.size)||!validTop(host,o,list.filter((_,i)=>i!==child)))throw Error('Choose a free spot on this surface.');
    list[child]=o;
  }
  host.fixed=true;
  return next;
}

function accents(host,profile){
  const {family,pattern,name}=profile;
  if(host.type==='nightstand')return ['nightjug','taper','letter','folio','mug','jewelcase'];
  if(host.type==='vanity')return ['hairbrush','jewelcase','perfume','candles'];
  if(['table','roundtable','banquet'].includes(host.type)&&pattern==='dining')return [...supper,'tankards','mug','candles','bread'];
  if(host.type==='desk'&&family==='study')return ['letters','mapcase','quill','letter','ledger','inkpot'];
  if(host.type==='chest'&&name==='Linen Store')return ['amenders'];
  if(host.type==='chest')return family==='throne'?['crown','seal']:pattern==='treasure'?['coins']:[];
  if(host.type==='counter'){
    if(family==='meal'||pattern==='cooking')return ['tankards','bread','bottle','plate'];
    if(family==='passage')return ['keys','ledger','map'];
    return ['ledger','scalespan','keys'];
  }
  if(host.type==='workbench'){
    if(family==='smith')return ['tongs','mallet'];
    if(family==='brew')return ['mug','bottle','jars'];
    if(/lab|bottl|still|mixing/i.test(name))return ['flasks','mortar','retort','herbs'];
    if(pattern==='cooking')return ['jars','herbs','bottle'];
    return ['mallet','tongs','jars'];
  }
  if(['table','roundtable'].includes(host.type)&&family==='hall')return ['ledger','map','letter'];
  return objects.get(host.type).surface;
}

export function setTabletops(assets,profile,random,decorateOnly=false,density=65){
  const stacks=assets.filter(a=>a.storage&&Object.hasOwn(cargo,a.type)&&!a.fixed);
  for(const [i,host] of stacks.entries()){
    if(host.top)host.top=host.top.filter(o=>!o.accent);
    if(host.top?.length||i&&random()<1-density*.00985)continue;
    const goods=cargo[host.type],stack=i===0||random()<.38;
    const type=stack?goods[0]:random.pick(goods.slice(1));
    const slot=topSlot(host,type,{u:0,v:0},[],stack?[.75]:[.5]);
    if(!slot)continue;
    host.top=[{...slot,accent:true,variant:random.int(0,2),rotation:random.int(-17,17)}];
  }
  const hosts=assets.filter(a=>supports.has(a.type)&&!a.fixed);
  for(const host of hosts){
    if(host.top)host.top=host.top.filter(o=>!o.accent);
  }
  const moved=new Set();
  if(!decorateOnly){
    for(const item of assets){
      if(!item.generated||item.fixed||!tabletop.has(item.type))continue;
      const score=h=>Math.hypot(h.x-item.x,h.y-item.y)+(h.top?.length??0)*1.2-
        (objects.get(h.type).surface.includes(item.type)?5:0);
      for(const host of hosts.filter(h=>compatible(h,item.type)).sort((a,b)=>score(a)-score(b))){
        const aim=toLocal(host,item.x,item.y);
        const slot=topSlot(host,item.type,aim);
        if(!slot)continue;
        (host.top??=[]).push({...slot,variant:item.variant,rotation:random.pick([0,0,90,270])});
        moved.add(item);break;
      }
    }
  }
  for(const host of hosts){
    const art=host.dressing;
    const pool=accents(host,profile);
    const candidates=[...random.shuffle(profile.story.filter(t=>compatible(host,t))),...[art?.prop,art?.extra].filter(t=>pool.includes(t)),...random.shuffle(pool)];
    const laid=profile.pattern==='dining'&&['table','roundtable','banquet'].includes(host.type);
    const [w,h]=dimensions(host),base=laid?4:Math.min(5,Math.max(1,Math.ceil(w*h)));
    const max=density<25?1:density<50?Math.min(2,base):density>=85?base+1:base;
    if(host.type==='table'&&profile.name==='Linen Store')candidates.unshift('amenders','thread');
    if(host.type==='roundtable'&&profile.pattern==='sleep')candidates.unshift(random.pick(['tea','letters','songbook','purse','pastries']));
    if(host.type==='nightstand')candidates.unshift(random.pick(['nightjug','taper','letter','folio','mug','jewelcase']));
    if(host.type==='vanity')candidates.unshift('hairbrush',random.pick(['perfume','jewelcase']));
    if(laid){
      const special=profile.theme==='inn'&&host.type==='roundtable';
      candidates.unshift(random.pick(profile.theme==='inn'?[...supper,'songbook','pipes','purse']:supper));
      if(special)candidates.splice(1,0,random.pick(['mug','candles','tankards','goblet']));
    }
    for(const type of candidates){
      if(!type||host.top?.some(o=>o.type===type)||(host.top?.length??0)>=max)continue;
      const round=laid&&host.type==='roundtable';
      const aim={u:random.pick([-1,1])*w*.23,v:round?random.pick([-1,1])*.2:0};
      let slot;
      if(round){
        // Offset the main platter so a cup and light fit on the other side.
        for(const [u,v,size] of [[-.15,0,.5],[.25,-.16,.25],[.25,.16,.25]]){
          const candidate={type,u,v,size,rotation:0,variant:0};
          if(compatible(host,type)&&validTop(host,candidate,host.top??[])){slot=candidate;break;}
        }
      }else slot=laid?topSlot(host,type,aim,host.top??[],[.5]):topSlot(host,type,aim);
      if(slot)(host.top??=[]).push({...slot,accent:true,variant:random.int(0,2)});
    }
    if(art){art.prop=null;art.extra=null;}
  }
  return assets.filter(o=>!moved.has(o));
}
