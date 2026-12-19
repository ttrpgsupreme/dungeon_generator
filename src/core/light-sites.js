import {dragonType} from '../content/dragons.js';
import {landmarks} from '../content/settlement.js';
import {siteFor} from '../content/catalog.js';
import {key,neighbors,rng} from './random.js';
import {openYard} from './geometry.js';

const emitters={
  campstove:'hearth',minstrel:'candle',stonehearth:'hearth',castlehearth:'hearth',
  firebox:'hearth',crucible:'hearth',votives:'candle',
  caldera:'hearth',fumarole:'hearth',lavaropes:'hearth',stewpot:'hearth',firepit:'hearth',
  forge:'hearth',hearth:'hearth',brazier:'hearth',coals:'hearth',iceflower:'frost',crystal:'frost',
  spores:'spores',shelfcap:'spores',caps:'spores',scrying:'arcane',candles:'candle',lantern:'lantern',torch:'torch'
};
const anchors={
  ghost:/skull|bone|coffin|tomb|sarcoph|urn|grave|shroud|wreath/,
  wisp:/rune|scroll|orb|book|altar|shrine|lectern|root|reed|basin|pool|scrying/,
  arcane:/rune|orb|altar|lectern|scroll|crystal/,
  spores:/root|moss|reed|cap|pool|basin|stalagmite|rock/,
  frost:/geode|crystal|ice|stalagmite/,
  candle:/altar|shrine|font|lectern|desk|coffin|table/,
  lantern:/desk|bench|crate|rack|winch|counter|cart|post/,
  hearth:/anvil|coal|ingot|rock|cask/
};

function preference(d,r,outdoor,random){
  const {theme,condition}=d.settings;
  const purpose=r?.purpose??'';
  if(['undead','haunted'].includes(condition))return 'ghost';
  if(theme==='dragon')return {water:'wisp',fire:'hearth',earth:'spores',storm:'arcane',frost:'frost'}[dragonType(d.settings)];
  const rule=siteFor(theme).lighting;
  const pick=()=>rule.alternate&&random()>=rule.chance?rule.alternate:rule.type;
  if(rule?.phase==='native')return pick();
  if(condition==='ice')return 'frost';
  if(rule?.phase==='terrain')return pick();
  if(['blighted','roots'].includes(condition))return 'spores';
  if(['ritual','sealed'].includes(condition))return random()<.65?'wisp':'arcane';
  if(['marsh','flooded'].includes(condition))return 'wisp';
  if(rule?.phase==='water')return pick();
  if(outdoor)return 'lantern';
  if(/forge|furnace|kitchen|smelt/i.test(purpose))return 'hearth';
  if(/shrine|chapel|sanctuary|altar|scriptorium/i.test(purpose)||r?.zone==='worship')return 'candle';
  if(rule?.phase==='arcane')return pick();
  if(/summon|arcane|oracle|scry|ritual/i.test(purpose))return random()<.7?'wisp':'arcane';
  if(rule?.phase==='work')return pick();
  if(/workshop|dock|storeroom|office/i.test(purpose))return 'lantern';
  if(condition==='quartz')return 'frost';
  if(rule?.phase==='ambient')return pick();
  if(condition==='overgrown'&&(r?.assets.some(a=>/root|moss|reed|cap/.test(a.type))||random()<.35))return 'spores';
  return 'torch';
}

// Index the actual wall faces once. A torch can only take a bracket on
// a solid face, never on glazing, an open door, or an imaginary room edge.
function faces(walls){
  const bins=new Map();
  for(const w of walls){
    const [x,y]=w.a,[u,v]=w.b;
    const n=Math.ceil(Math.hypot(u-x,v-y));
    for(let i=0;i<=n;i++){
      const a=Math.floor(x+(u-x)*i/n),b=Math.floor(y+(v-y)*i/n);
      for(let j=a-1;j<=a+1;j++)for(let k=b-1;k<=b+1;k++){
        const id=key(j,k);
        if(!bins.has(id))bins.set(id,new Set());
        bins.get(id).add(w);
      }
    }
  }
  return (x,y)=>{
    let mount=null,clearance=Infinity,door=false;
    for(const w of bins.get(key(Math.floor(x),Math.floor(y)))??[]){
      const [a,b]=w.a,dx=w.b[0]-a,dy=w.b[1]-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
      const u=a+t*dx,v=b+t*dy,dist=Math.hypot(x-u,y-v);
      if(w.door&&dist<1.2)door=true;
      if(dist>=clearance)continue;
      clearance=dist;
      mount=!w.door&&!w.window&&dist<=.79&&dist>.24&&t>0&&t<1?{x:u,y:v}:null;
    }
    return {door,mount,clearance};
  };
}

import {stairPlan} from './stairs.js';
export function lightSites(d,level,rooms,cells,floor,walls,presets){
  const stairs=stairPlan(d);
  const landings=new Set(rooms.flatMap(r=>(stairs.get(r.id)??[]).flatMap(s=>s.cells.map(p=>key(...p)))));
  for(const r of rooms)if(landmarks[r.purpose]){
    for(const [x,y] of r.cells)if(Math.hypot(x-r.cx,y-r.cy)<4.9)landings.add(key(x,y));
  }
  const sites=[],near=faces(walls),assets=new Map(),traffic=new Set();
  const tile=p=>key(Math.floor(p.x),Math.floor(p.y));
  for(const r of rooms)for(const a of r.assets)assets.set(tile(a),a);
  const paths=[...d.connections,...d.entrances].filter(c=>c.level===level&&c.path);
  for(const c of paths)for(const p of c.path)traffic.add(key(...p));
  const stream=id=>rng(d.seed+'/lighting/'+level+'/'+id);

  function place(id,type,points,r,first,target){
    const random=stream(id),focus=r?.assets.filter(a=>anchors[type]?.test(a.type))??[];
    let best=Infinity,chosen;
    for(const [u,v] of points){
      const x=u+.5,y=v+.5,cell=key(u,v),face=near(x,y);
      if(first&&Math.hypot(first.x-x,first.y-y)<4)continue;
      let score=random()*.7;
      if(landings.has(cell))score+=1000;
      if(face.door)score+=18;
      if(face.clearance<.41)score+=8;
      if(traffic.has(cell))score+=2;
      if(type==='torch'&&!face.mount)score+=12;
      if(type==='lantern'&&!face.mount)score+=2;
      if(['spores','frost'].includes(type))score+=Math.min(3,Math.abs(face.clearance-1.1)*2);
      if(focus.length)score+=Math.min(8,...focus.map(a=>Math.abs(Math.hypot(a.x-x,a.y-y)-1.1)))*1.6;
      if(r){
        if(Math.hypot(x-r.cx-.5,y-r.cy-.5)<1.6)score+=10;
        for(const a of r.assets)if(Math.hypot(a.x-x,a.y-y)<(a.span===2?1.32:.87))score+=24;
      }
      if(first)score+=Math.abs(Math.hypot(first.x-x,first.y-y)-7)*.5;
      if(target)score+=Math.hypot(x-target[0]-.5,y-target[1]-.5)*1.25;
      if(score<best){best=score;chosen={id,x,y,type:type==='torch'&&!face.mount?'lantern':type};}
    }
    return chosen;
  }
  for(const r of rooms){
    const id='room:'+r.id,random=stream(id);
    const preferred=preference(d,r,openYard(r),random);
    const fixtures=r.assets.filter(a=>Object.hasOwn(emitters,a.type));
    const matching=fixtures.find(a=>emitters[a.type]===preferred);
    const item=matching??(['ghost','wisp'].includes(preferred)?null:fixtures[0]);
    const first=item?{id,x:item.x,y:item.y,type:emitters[item.type]}:place(id,preferred,r.cells,r);
    sites.push(first);
    if(r.cells.length<45||!r.cells.some(([x,y])=>Math.hypot(x+.5-first.x,y+.5-first.y)>presets[first.type].dim/5+1))continue;
    const other=fixtures.find(a=>Math.hypot(a.x-first.x,a.y-first.y)>=4);
    const extra='extra:'+r.id;
    const second=other?{id:extra,x:other.x,y:other.y,type:emitters[other.type]}:place(extra,preferred,r.cells,r,first);
    if(second)sites.push(second);
  }
  for(const c of paths){
    if(c.kind==='secret')continue;
    const run=c.path.filter(p=>!cells.has(key(...p))),n=Math.ceil(run.length/8);
    const outside=c.outdoor||d.levels[level].enclosure&&c.roomId;
    for(let i=0;i<n;i++){
      const id='path:'+c.id+':'+i,mid=Math.floor((i+.5)*run.length/n);
      const options=new Map();
      for(const p of run.slice(Math.max(0,mid-3),mid+4)){
        for(const q of [p,...neighbors(...p)]){
          const k=key(...q);
          if(floor.has(k)&&!cells.has(k)&&!options.has(k))options.set(k,q);
        }
      }
      const l=place(id,preference(d,null,outside,stream(id)),options.values(),null,null,run[mid]);
      if(l&&!near(l.x,l.y).door&&!sites.some(s=>Math.hypot(s.x-l.x,s.y-l.y)<(d.settings.theme==='settlement'?6:2.8)))sites.push(l);
    }
  }
  function fixture(l){
    const item=assets.get(tile(l));
    if(item&&emitters[item.type]===l.type&&Math.hypot(item.x-l.x,item.y-l.y)<.6)return {asset:item.type};
    const mount=['torch','lantern'].includes(l.type)?near(l.x,l.y).mount:null;
    return {symbol:l.type,mount};
  }
  return {sites,fixture};
}
