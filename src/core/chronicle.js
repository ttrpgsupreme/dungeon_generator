import {incidents} from '../content/incidents.js';
import {buildSociety} from './society.js';
import {THEMES,CONDITIONS} from '../content/themes.js';
import {itemName} from '../content/item-names.js';
import {quests} from '../content/quests.js';
import {rng} from './random.js';

export function storyKey(d){
  const data=[d.name,d.settings.condition,d.environment.state,d.settings.factions,d.settings.familySize,d.clues,d.entrances,d.levels.map(l=>l.name),
    d.connections.map(c=>[c.a,c.b,c.kind,c.access,c.link,c.secret,c.locked,c.path]),
    d.rooms.map(r=>[r.id,r.number,r.level,r.name,r.siteTheme,r.district,r.purpose,r.resident,r.above,r.description,r.discovery,r.feature,r.extraFeatures,r.cells,
      r.assets.map(a=>[a.type,a.x,a.y,a.top?.map(t=>t.type)])])];
  return rng(JSON.stringify(data))().toString(36);
}

const ref=r=>'#'+r.number+' '+r.name;
function detail(r){
  const feature=r.extraFeatures?.[0]??r.feature;
  if(feature?.effect)return feature.name+' — '+feature.action+'. '+feature.effect;
  return r.discovery||r.description||r.purpose;
}
function cache(r,random){
  const host=random.pick(r.assets.filter(a=>a.top?.length))??random.pick(r.assets);
  if(!host)return 'under a loose stone';
  return (host.top?.length?'beside the '+itemName(host.top[0].type)+' on':'behind')+' the '+itemName(host.type);
}
const jobs=[
  ['The missing runner','a torn sleeve caught on a nail','Find the runner before dusk. They saw who carried the evidence away and will testify only if their brother gets safe passage.','A local guide will escort the party out for free.'],
  ['A second copy','a wax impression of a signet','Find the copyist and secure the duplicate before a buyer arrives. The copyist will trade it for a promise to conceal their identity.','The duplicate gives the party leverage even if the original disappears.'],
  ['The last delivery','a brass token stamped with a split moon','Intercept the next handoff. Anyone showing the token can claim the sealed parcel, but the courier insists on a signed receipt.','Inside are travel papers and enough silver for a week of lodging.']
];

// Only the chronicle and its replay metadata are written. Never reroll room keys or play state.
export function writeHistory(d,reroll=false){
  const {families,factions}=buildSociety(d);
  d.factions=factions;
  d.households=families;
  const control=new Map(factions.flatMap(f=>f.territory.map(id=>[id,f.id])));
  for(const r of d.rooms)r.factionId=control.get(r.id)??null;
  const revision=(Number.isSafeInteger(d.storyRevision)?d.storyRevision:0)+(reroll===true?1:0);
  const random=rng(d.seed+'/chronicle/'+revision),theme=THEMES[d.settings.theme];
  const rooms=new Map(d.rooms.map(r=>[r.id,r])),entries=[];
  const add=(era,event,...sites)=>entries.push({era,event,roomIds:[...new Set(sites.map(r=>r.id))]});
  const start=rooms.get(d.entrances[0]?.roomId)??d.rooms[0];
  const graph=new Map(d.rooms.map(r=>[r.id,[]]));
  for(const c of d.connections){
    if(!rooms.has(c.a)||!rooms.has(c.b))continue;
    graph.get(c.a).push(c.b);graph.get(c.b).push(c.a);
  }
  const distances=new Map([[start.id,0]]);
  for(const [id,n] of distances)for(const next of graph.get(id))if(!distances.has(next))distances.set(next,n+1);
  const historyRevision=(Number.isSafeInteger(d.historyRevision)?d.historyRevision:0)+(reroll==='history'?1:0);
  const main=rng(d.seed+'/leads/'+historyRevision).shuffle(d.rooms.filter(r=>!d.levels[r.level].location&&distances.has(r.id)));
  const target=main.sort((a,b)=>rank(b)-rank(a))[0]??start;
  function rank(r){
    return distances.get(r.id)+(r.extraFeatures?.length?3:0)+(/vault|throne|sanctuary|hoard|archive|study|office|altar|shrine/i.test(r.purpose)?4:0);
  }
  const names=random.shuffle(['Mara Venn','Ivo Reed','Orra Flint','Tess Vale','Perrin Ash','Nell Pike']);
  const locals=factions.filter(f=>f.site===d.name);
  const faction=random.pick(locals);
  const patron=faction?.leader??names[0];
  const witness=locals.find(f=>f!==faction)?.members.at(-1)?.name??names[1];
  const past=rng(d.seed+'/past/'+historyRevision);
  const years=past.int(90,240);
  const [title,task,choice,delay]=quests[d.settings.theme];
  const deadline=random.pick(['before tomorrow’s first light','before the next change of watch','within three days']);
  const places=past.shuffle(main.filter(r=>r!==start&&r!==target));
  const events=incidents(d.settings.theme,past).map((e,i)=>({...e,r:places[i]??target,age:[past.int(55,85),past.int(24,48),past.int(6,19),past.int(1,5)][i]}));
  const origin=theme.natural?'First recorded passage':d.settings.theme==='settlement'?'The first households':'Foundation';
  const oldest=families.slice().sort((a,b)=>b.generation-a.generation)[0];
  const beginning=theme.natural?'The earliest surviving account of '+d.name+' describes an expedition in search of '+theme.resource+'.':
    d.settings.theme==='settlement'?'The first households marked out common ground at '+d.name+' and agreed to share the proceeds of local trade.':
    d.settings.culture+' builders established '+d.name+' to safeguard '+theme.resource+'.';
  add(years+' years ago · '+origin,beginning+' The oldest approach still leads through '+ref(start)+'.',start);
  add((years-4)+' years ago · '+(theme.natural?'A marked trail':'The first agreement'),
    (oldest&&d.settings.theme==='settlement'?'The '+oldest.surname+' family preserves a copy of the original agreement. ':'')+
    (theme.natural?'Guides left paired cuts in the rock to mark a return route from ':'The founders set aside a place for settling claims over '+theme.resource+' at ')+ref(target)+'.',target);
  for(const e of events)add(e.age+(e.age===1?' year ago':' years ago')+' · '+e.title,e.past+' At '+ref(e.r)+', '+e.relic+' survives from that time.',e.r);
  add('Last month · The discovery','A search at '+ref(target)+' brought an old secret to light. '+theme.truth,target);
  add('Present day',CONDITIONS[d.settings.condition].detail+' '+(locals.length?locals.map(f=>f.name+' — '+f.goal).join(' '):'Word has reached neighbouring households. Travellers are coming to see the evidence for themselves.'),target);
  const timelineLength=entries.length;
  const focus=events[(past.int(0,3)+revision)%events.length];
  const {title:era,r:scene,relic,hook}=focus;
  const lead=ref(scene);
  const approaches=[
    ['Recovery','Recover '+relic+' from '+lead+' before a rival takes it.','An interested buyer will pay double for silence.'],
    ['Protection','Escort '+witness+' to '+lead+' to identify '+relic+'.','The witness refuses to speak in front of armed escorts.'],
    ['Investigation','Test the story behind '+relic+' at '+lead+' and bring back independent testimony.','A convincing forgery has already changed hands.'],
    ['Negotiation','Arrange a private meeting at '+lead+' to settle who should keep '+relic+'.','Both claimants insist the other must arrive unarmed.']
  ];
  const [mode,aim,obstacle]=approaches[(past.int(0,3)+revision)%4];
  add(mode+' · '+era,patron+' offers '+random.int(4,15)*10+' silver. “'+aim+' I need an answer '+deadline+'.” '+obstacle,rooms.get(faction?.seat)??start,scene);
  add('The evidence · '+lead,'Look '+cache(scene,random)+' for '+relic+'. '+focus.truth+' '+hook,scene);
  add('Local stakes · '+title,witness+' will help if the party can '+task+'. '+(faction?faction.name+' offers terms. “'+faction.bargain+'”':''),target);
  const clues=random.shuffle(d.clues.filter(c=>rooms.has(c.roomId)));
  const leads=clues.length?clues.map(c=>[rooms.get(c.roomId),c.text]):main.filter(r=>r!==target&&r!==start).slice(0,2).map(r=>[r,null]);
  for(const [i,[r,text]] of leads.entries()){
    const next=leads[i+1]?.[0]??target;
    add('Lead '+(i+1)+' · '+ref(r),[detail(r),text,r===next?'':[
      `A folded drawing ${cache(r,random)} shows ${ref(next)} in ${witness}’s hand.`,
      `Someone has scratched a warning nearby. “Keep away from ${ref(next)}.”`,
      `Ask ${patron} about ${ref(next)}. That is where the testimony can be checked.`
    ][i%3]].filter(Boolean).join(' '),r,next);
  }
  add('The reckoning · '+ref(target),`${detail(target)} ${witness} is waiting for a decision. ${choice} At the deadline — ${delay}`,target);
  // Group by physical site, including town inserts and nested destinations.
  const groups=new Map();
  for(const r of d.rooms){
    const l=d.levels[r.level],key=l.location?'site-'+l.origin:r.siteTheme&&r.siteTheme!==d.settings.theme?r.district??r.siteTheme:'floor-'+r.level;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(r);
  }
  const adventureEnd=entries.length;
  for(const e of random.shuffle(events)){
    const source=families.find(f=>f.sites.includes(e.r.id))?.members[0]?.name??random.pick([patron,witness,...locals.map(f=>f.leader)]);
    add(e.title+' · '+ref(e.r),source+' says, “'+e.rumour+'”',e.r);
    Object.assign(entries.at(-1),{answer:e.truth,hook:e.hook});
  }
  const rumourEnd=entries.length;
  const rewards=random.shuffle(['a week of food and lodging','a letter of introduction to a local patron','a guide through the district','a share of the next caravan’s profits','a favour owed by the local witnesses']);
  for(const e of events.filter(event=>event!==focus)){
    const giver=families.find(f=>f.sites.includes(e.r.id))?.members[0]?.name??random.pick([patron,witness]);
    add('Unfinished business · '+e.title,`${giver} offers ${rewards.pop()} for settling a matter left open ${e.age===1?'last year':e.age+' years ago'}. Start at ${ref(e.r)} with ${e.relic}. ${e.hook}`,e.r);
  }
  const tasks=random.shuffle(jobs);
  for(const group of groups.values()){
    const ids=new Set(group.map(r=>r.id));
    const edge=d.connections.find(c=>ids.has(c.a)!==ids.has(c.b)&&rooms.has(c.a)&&rooms.has(c.b)&&
      distances.get(ids.has(c.a)?c.b:c.a)<distances.get(ids.has(c.a)?c.a:c.b));
    const from=edge&&rooms.get(ids.has(edge.a)?edge.b:edge.a);
    const to=edge&&rooms.get(ids.has(edge.a)?edge.a:edge.b);
    const r=random.shuffle(group).sort((a,b)=>Number(!!b.extraFeatures?.length)-Number(!!a.extraFeatures?.length)||Number(a===target)-Number(b===target))[0];
    const type=Object.hasOwn(quests,r.siteTheme)?r.siteTheme:d.levels[r.level].location?.theme??d.settings.theme;
    const route=from?`From ${ref(from)}, follow the ${edge.access??(edge.link==='interior'?'entrance':edge.kind)} to ${ref(to)}. `:'';
    const site=r.district??d.levels[r.level].name;
    if(type!==d.settings.theme||d.levels[r.level].location){
      const [name,aim,cost,clock]=quests[type];
      add(site+' · '+name,`${route}A local contact directs the party to ${ref(r)}. ${detail(r)} ${THEMES[type].truth} To earn a local witness’s testimony, ${aim}. ${cost} ${clock}`,...[from,to,r].filter(Boolean));
    }else{
      const [name,object,aim,reward]=tasks.shift()??random.pick(jobs);
      add('Side quest · '+name,`${route}At ${ref(r)}, ${patron} spotted ${object} ${cache(r,random)}. ${r.discovery||r.description} ${aim} ${reward}`,...[from,to,r].filter(Boolean));
    }
  }
  for(const f of factions){
    const incident=events[locals.indexOf(f)%events.length];
    f.origin=incident?incident.title+' still shapes local opinion. '+incident.past:'The dispute at '+f.site+' has drawn outside attention.';
    f.connection=f===faction?'Commissioned the party to investigate '+era+'.':f.members.some(m=>m.name===witness)?witness+' can identify the evidence.':'Wants a voice in the settlement before the deadline.';
  }
  entries.forEach((e,i)=>{e.section=i<timelineLength?'timeline':i<adventureEnd?'adventure':i<rumourEnd?'rumours':'hooks';});
  d.historyRevision=historyRevision;
  d.history=entries;d.storyRevision=revision;d.storyKey=storyKey(d);
}
