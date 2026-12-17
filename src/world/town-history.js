import {rng} from '../core/random.js';
import {trades,landscapes} from '../content/settlement.js';
import {projects} from '../content/town-events.js';
import {profileFor} from './profile.js';

export const choices={
  depth:['Standard','Minimal','Detailed','Extensive'],age:['Established','Young','Old','Ancient'],
  turbulence:['Moderate','Peaceful','Turbulent'],magic:['Low','None','Moderate','High'],
  politics:['Moderate','Simple','Complex'],continuity:['On','Off'],
  tone:['Balanced','Mundane','Intriguing','Dark'],hooks:['Medium','Low','High','None'],
  falsehood:['Low','None','Medium','High'],regional:['On','Off'],stories:['On','Off']
};
export function options(input={}){
  const result={region:typeof input?.region==='string'?input.region.trim().slice(0,60):''};
  for(const [key,list] of Object.entries(choices))result[key]=list.includes(input?.[key])?input[key]:list[0];
  for(const [key,min,max] of [['events',5,31],['rumours',1,30]]){
    const n=Number(input?.[key]);
    result[key]=Number.isInteger(n)&&n>=min&&n<=max?n:0;
  }
  return result;
}
const roots={
  farm:['a cattle fair','a winter camp for shepherds','a seed exchange'],
  mining:['a prospectors’ camp','a smelting yard','a refuge for runaway miners'],
  timber:['a sawpit','a charcoal camp','a foresters’ lodge'],
  market:['a caravan stop','a toll station','a fair for itinerant craftspeople'],
  pilgrim:['a pilgrim shelter','a burial ground','a retreat for lay healers']
};
const venues={
  grain:'Granary|Farmhouse',scales:'Trading Post|Assay Office',watch:'Watch House',road:'Road Lodge',
  votes:'Meeting Hall|Town Hall',apprentices:'Smithy|Weaver',burial:'Shrine|Temple',orchard:'Orchard|Farmhouse',
  bells:'Inn|Bakehouse',wool:'Weaver',water:'Well',timber:'Sawmill',lamp:'Smithy',hostel:'Inn|Hostel',
  rescue:'Road Lodge',rent:'Moneychanger',ink:'Meeting Hall',echo:'Shrine'
};
const effects={
  Economic:['supply',-2],Criminal:['trust',-2],Political:['trust',-1],Regional:['access',-2],
  Personal:['supply',-1],Historical:['trust',-1],Supernatural:['trust',-2],'Everyday gossip':['supply',-1]
};
export function planHistory(d,revision=0){
  const s=d.settings,o=options(s.chronicle),roll=rng(d.seed+'/annals/'+revision);
  const p=d.world?.profile,c=p?{...p.generated,...p.overrides}:profileFor(d);
  const years=roll.int(...({Young:[8,35],Established:[60,145],Old:[150,380],Ancient:[400,1200]})[o.age]);
  const origin=roll.pick(roots[s.trade]),culture=roll.pick(['Traditionalist','Mercantile','Frontier','Devout']);
  const relations=roll.pick(['Allied','Dependent','Hostile','Isolated']);
  const identity={years,origin,culture,relations,trade:trades[s.trade],terrain:landscapes[s.landscape],
    government:c.government,prosperity:c.prosperity,security:c.security,faith:c.faith,problem:c.problem,
    magic:o.magic,stability:o.turbulence,population:c.population};
  const initial={supply:({Struggling:-2,Modest:0,Comfortable:1,Prosperous:2})[c.prosperity]??0,
    trust:({Peaceful:3,Moderate:1,Turbulent:-2})[o.turbulence]-(c.corruption==='Entrenched patronage'?1:0),
    access:({Allied:2,Dependent:0,Hostile:-1,Isolated:-2})[relations]};
  const state={...initial};
  const count=o.events||({Minimal:7,Standard:16,Detailed:22,Extensive:31})[o.depth];
  const pool=projects.filter(x=>(o.magic!=='None'||x.type!=='Supernatural')&&
    (o.regional==='On'||x.type!=='Regional')&&(s.landscape!=='caves'||x.id!=='orchard'));
  const lines=[],stages=[];
  // Select the next institution from conditions left by earlier decisions.
  const lastChange={};
  for(let i=0;i<Math.ceil((count-1)/3);i++){
    const weight=x=>{
      const need=state[effects[x.type][0]]<0;
      let w=x.tags.includes(s.trade)||x.tags.includes(s.landscape)?7:1;
      if(x.type==='Political')w*=({Simple:.25,Moderate:1,Complex:6})[o.politics]*(/council/i.test(c.government)?2:1);
      if(x.type==='Supernatural')w*=({Low:.18,Moderate:2,High:10})[o.magic];
      if(x.type==='Criminal'||x.id==='watch')w*=({Peaceful:.12,Moderate:1,Turbulent:6})[o.turbulence];
      if(x.type===({Traditionalist:'Historical',Mercantile:'Economic',Frontier:'Regional',Devout:'Personal'})[culture])w*=3;
      return w*(need&&o.continuity==='On'?3:1);
    };
    const x=pool.map(x=>({x,score:-Math.log(1-roll())/weight(x)})).sort((a,b)=>a.score-b.score)[0].x;
    pool.splice(pool.indexOf(x),1);
    const [axis]=effects[x.type],previous=o.continuity==='On'?lastChange[axis]:null;
    lines.push({key:x.id,axis,previous,venue:venues[x.id]});
    lastChange[axis]=x.id;
    state[axis]++;
  }
  const add=(line,phase,delta)=>{
    const {key,axis,previous}=line;
    const parent=phase===0?(previous?previous+'-0':'origin'):key+'-'+(phase-1);
    stages.push({id:key+'-'+phase,key,phase,parent,axis,delta});
  };
  for(const line of lines)add(line,0,1);
  const affected=roll.shuffle(lines).slice(0,Math.ceil((count-1-lines.length)/2));
  for(const line of affected){
    const x=projects.find(p=>p.id===line.key);
    const loss=effects[x.type][1]-(o.turbulence==='Turbulent'?1:0);
    add(line,1,loss);state[line.axis]+=loss;
  }
  for(const line of roll.shuffle(affected)){
    if(stages.length>=count-1)break;
    const funded=state.supply>0||state.access>0;
    const gain=funded?2:1;
    add(line,2,gain);state[line.axis]+=gain;
    line.backing=funded?'public':'household';
  }
  return {identity,initial,state,lines,stages};
}
export const preferredPurpose=plan=>plan.lines.flatMap(l=>l.venue.split('|')).find(v=>
  ['Granary','Trading Post','Watch House','Meeting Hall','Smithy','Weaver','Bakehouse','Moneychanger'].includes(v));

