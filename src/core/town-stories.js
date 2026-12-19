import {annals} from '../content/town-annals.js';
import {oldRoads} from '../content/old-roads.js';
import {projects,ambitions,errands,developments,regionalIncidents} from '../content/town-events.js';
import {THEMES} from '../content/themes.js';
import {rng} from './random.js';
import {options,planHistory} from '../world/town-history.js';
import {residentIndex} from '../world/residents.js';

const ref=r=>'#'+r.number+' '+r.name;
const byKey=new Map(projects.map(x=>[x.id,x]));
const needs={supply:'provisions',trust:'public confidence',access:'traffic from out of town'};
const witnessId=p=>p.room.entityId+'/'+p.m.name;
const voices=d=>residentIndex(d).filter(p=>p.room&&!d.levels[p.room.level].location);
const localRooms=d=>d.rooms.filter(r=>!r.homeId&&!r.above&&!r.siteTheme&&!d.levels[r.level].location);
function sourceAt(people,r,roll){
  const eligible=people.filter(p=>p.room===r||p.work?.room===r);
  const p=roll.pick(eligible.filter(p=>p.m.relation!=='Child'))??roll.pick(eligible)??roll.pick(people);
  return p?{id:witnessId(p),name:p.m.name,role:p.m.role,room:p.room.id,
    interest:p.m.dossier?.desire??'',trait:p.m.dossier?.trait??'',kin:[...p.ties.keys()].map(witnessId)}:
    {id:r.entityId,name:r.resident||'Caretaker of '+r.name,role:r.purpose,room:r.id,kin:[]};
}
function realize(d,revision){
  const roll=rng(d.seed+'/realize/'+revision),o=options(d.settings.chronicle);
  const plan=planHistory(d,revision),{identity,initial,state,lines,stages}=plan;
  const people=voices(d),plots=roll.shuffle(localRooms(d));
  if(!plots.length)plots.push(d.rooms[0]);
  const used=new Set(),events=[],facts=[],arcs=[];
  const occupied=new Map();
  function site(line){
    const matches=r=>line.venue.split('|').some(v=>r.purpose.includes(v));
    const free=plots.filter(r=>!used.has(r));
    const room=free.find(matches)??free[0]??plots.find(matches)??roll.pick(plots);
    used.add(room);occupied.set(line.key,room);
  }
  lines.forEach(site);
  function record(id,months,era,title,text,r,parent=null,change={}){
    events.push({id,months,era,title,text,room:r.id,space:r.entityId,building:r.buildingId,parent,...change});
  }
  const first=plots.find(r=>r.purpose==='Road Lodge')??plots[0];
  const {years,origin,problem}=identity;
  record('origin',years*12,'Foundation','First settlement',d.name+' began as '+origin+'. '+
    roll.pick(['The first families marked their plots with hearthstones. One survives at ','A boundary stone still bears the founders’ marks at ','The original meeting ground lies under '])+ref(first)+'.',first);
  const pressure={...initial};
  for(const [i,s] of stages.entries()){
    const x=byKey.get(s.key),r=occupied.get(s.key),line=lines.find(l=>l.key===s.key);
    const months=Math.floor(years*12*(stages.length-i)/(stages.length+1));
    const phase=['Development','Turning point','Recent history'][s.phase];
    const title=['Establishing ','Trouble over ','Reforming '][s.phase]+x.title;
    const reason=s.phase===0&&pressure[s.axis]<0?'With '+needs[s.axis]+' in short supply, residents pooled what they could. ':'';
    const cost=s.phase===2?(line.backing==='public'?' The public purse covered the cost.':' Each household contributed a day of labour.'):'';
    const text=reason+[x.project,x.crisis,x.response][s.phase]+cost;
    record(s.id,months,phase,title,text,r,s.parent,{axis:s.axis,delta:s.delta,key:s.key});
    pressure[s.axis]+=s.delta;
  }
  function fact(id,event,r,values){
    const source=sourceAt(people,r,roll);
    const other=roll.pick(people.filter(p=>source.kin.includes(witnessId(p))&&p.m.relation!=='Child'))??
      roll.pick(people.filter(p=>witnessId(p)!==source.id));
    const rival=other?{id:witnessId(other),name:other.m.name,role:other.m.role,room:other.room.id,
      tie:other.ties.get(people.find(p=>witnessId(p)===source.id))??'Local contact',trait:other.m.dossier?.trait??'',interest:other.m.dossier?.desire??''}:source;
    facts.push({id,event,room:r.id,space:r.entityId,source,rival,...values});
  }
  for(const line of lines){
    const x=byKey.get(line.key),r=occupied.get(line.key);
    const event=events.filter(e=>e.key===x.id).at(-1);
    if(!event.id.endsWith('-2'))continue;
    const faction=d.factions.find(f=>f.territory.includes(r.id));
    fact(x.id,event.id,r,{title:x.title[0].toUpperCase()+x.title.slice(1),type:x.type,trace:x.trace,truth:x.truth,
      lie:x.lie,next:x.next,faction:faction?.id??null});
  }
  const size=d.settings.rooms;
  const limit=size<9?roll.int(0,1):size<17?roll.int(1,2):size<32?roll.int(2,4):size<48?roll.int(3,6):roll.int(5,10);
  if(o.stories==='On')for(const f of roll.shuffle(facts).slice(0,limit)){
    const group=d.factions.find(g=>g.id===f.faction);
    arcs.push({fact:f.id,cast:[f.source.id,f.rival.id],faction:f.faction,
      stake:group?group.leader+' of '+group.name+' wants a hearing. '+group.goal:f.source.name+' wants a second witness before going public.',
      deadline:roll.pick(['At the next public hearing','When the watch changes','At the end of market day','Before the next rent payment']),
      outcome:developments[f.id]});
  }
  const region=o.region||roll.pick(['Redwater','Highmere','Crow Fell','Alderwick','Nine Fords','Far Harrow']);
  if(o.regional==='On'&&o.region){
    const [title,news,impacts,truth,next]=rng('region/'+region.toLowerCase()).pick(regionalIncidents);
    const impact=impacts[d.settings.trade],r=plots.find(r=>r.purpose==='Road Lodge')??first;
    record('regional',2,'Recent history',title,region+' · '+news+' '+impact,r,'origin',{axis:'access',delta:-1});
    state.access--;
    fact('regional','regional',r,{title,type:'Regional',trace:news,claim:region+' · '+news+' '+impact,truth,next});
  }
  // Connected sites are real places, unlike the unbuilt expeditions below.
  const sites=new Set();
  for(const r of d.rooms){
    const l=d.levels[r.level],theme=r.siteTheme??l.location?.theme;
    if(!theme||theme==='settlement')continue;
    const key=l.location?'level-'+l.origin:theme+'/'+r.district;
    if(sites.has(key))continue;
    sites.add(key);
    const ids=new Set(d.rooms.filter(p=>l.location?d.levels[p.level].origin===l.origin:
      p.siteTheme===theme&&p.district===r.district).map(p=>p.id));
    const edge=d.connections.find(c=>ids.has(c.a)!==ids.has(c.b));
    const entry=edge&&d.rooms.find(p=>p.id===(ids.has(edge.a)?edge.a:edge.b))||r;
    record('site-'+entry.entityId,1,'Recent history',entry.name,ref(entry)+'. '+THEMES[theme].truth,entry,'origin');
  }
  const today=plots[0];
  for(const [i,f] of d.factions.entries()){
    const e=events.find(e=>e.room===f.seat)??events[i%events.length];
    f.origin=e.title+'. '+e.text;
    f.connection=f.leader+' represents '+f.name+' at '+ref(d.rooms.find(r=>r.id===f.seat))+'. '+f.secret;
  }
  const publicLife=d.factions.filter(f=>f.site===d.name).map(f=>f.leader+' speaks for '+f.name+'. '+f.goal).join(' ');
  record('now',0,'Present day','Current affairs',problem+' '+publicLife,today,events.at(-1).id);
  // The custodian receives evidence at the very site responsible for the project.
  const related=facts.slice();
  const roads=roll.shuffle(oldRoads).slice(0,8);
  for(const [i,t] of roads.entries()){
    const parent=related[i%related.length],r=d.rooms.find(p=>p.id===parent.room);
    const plain=o.magic==='None';
    const clue=plain?'a torn waybill for '+THEMES[t.theme].name:roll.pick(t.evidence);
    fact('road-'+t.theme,parent.event,r,{title:plain?'The missing consignment to '+THEMES[t.theme].name:t.title,
      type:'Adventure',destination:t.theme,trace:'At '+r.name+' I found '+clue+' among the records for '+parent.title.toLowerCase()+'. I can show you where it was hidden.',
      claim:plain?'A hired carrier missed the last two deliveries. The family will pay for proof of where the load went.':t.story,
      truth:plain?'The carrier hid the goods to escape a second toll. A second crew has followed the tracks.':t.secret,
      next:plain?'Match the torn edge to the carrier’s copy and look for wheel tracks leaving the road.':
        'Approach by '+roll.pick(t.approach)+'. Watch for '+roll.pick(t.obstacle)+'. The prize is '+roll.pick(t.treasure)+'.'});
  }
  if(o.magic!=='None'){
    for(const [i,a] of roll.shuffle(annals).slice(0,({Low:1,Moderate:2,High:4})[o.magic]).entries()){
      const r=plots[i%plots.length];
      fact('legend-'+i,'now',r,{title:a.title,type:'Supernatural',trace:a.past,claim:a.claim,truth:a.truth,next:'Compare the local account kept at '+ref(r)+' with the testimony of the keeper.'});
    }
  }
  const residents=roll.shuffle(people);
  for(const [i,[goal,action,reason,next]] of ambitions.entries()){
    const member=residents.find(p=>p.m.dossier?.desire?.includes(goal));
    if(!member)continue;
    const {name,dossier}=member.m,r=member.room;
    fact('local-'+i,'now',r,{title:name+' at '+r.name,type:i%2?'Personal':'Everyday gossip',
      subject:witnessId(member),trace:name+' '+action,truth:name+' '+dossier.desire[0].toLowerCase()+dossier.desire.slice(1)+' '+reason,next});
  }
  for(const [i,[type,action,truth,next]] of roll.shuffle(errands).entries()){
    const r=plots[i%plots.length],person=residents.find(p=>p.room===r)??residents[i%residents.length];
    const name=person?.m.name??r.resident??'The local caretaker';
    fact('errand-'+i,'now',r,{title:name+' · '+r.name,type,subject:person?witnessId(person):r.entityId,
      trace:name+' '+action,truth,next,errand:true});
  }
  return {identity,initial,state,region,events,facts,arcs};
}

const weights={'Everyday gossip':25,Economic:15,Personal:15,Political:10,Historical:10,Regional:10,Criminal:5,Supernatural:5};
function reports(d,simulation,revision){
  const o=options(d.settings.chronicle),roll=rng(d.seed+'/reports/'+revision);
  const {facts,arcs,events,region}=simulation;
  const count=o.rumours||Math.min(20,8+Math.floor(d.settings.rooms/4));
  const leads=Math.min(count,({None:0,Low:roll()<.3?1:0,Medium:Math.max(1,Math.round(count*.06)),High:6})[o.hooks]);
  const roads=roll.shuffle(facts.filter(f=>f.destination)).slice(0,o.tone==='Mundane'&&o.magic!=='None'?0:leads);
  const local=facts.filter(f=>!f.destination&&(o.tone!=='Mundane'||f.type!=='Supernatural'));
  const deck=[];
  for(const f of local){
    const active=arcs.some(a=>a.fact===f.id);
    const factor=({Dark:['Criminal','Supernatural'],Mundane:['Everyday gossip','Personal'],Intriguing:['Historical','Political']})[o.tone]?.includes(f.type)?4:1;
    const score=-Math.log(1-roll())/(weights[f.type]*factor)+(f.errand?0.11:f.subject?0.06:0);
    deck.push({f,score:f.id==='regional'?-2:active?-1:score,view:'witness'});
    if(f.lie)deck.push({f,score:score+.08,view:'second'});
    if(f.event!=='now')deck.push({f,score:score+.16,view:'past'});
  }
  const chosen=deck.sort((a,b)=>a.score-b.score).slice(0,count-roads.length);
  for(const f of roads)chosen.push({f,view:'witness'});
  return chosen.map(({f,view})=>{
    const r=d.rooms.find(r=>r.id===f.room),e=events.find(e=>e.id===f.event);
    const second=view==='second',past=view==='past',p=second||f.subject===f.source.id?f.rival:f.source;
    const falseRate=({None:0,Low:.12,Medium:.35,High:.75})[o.falsehood];
    const falseClaim=!second&&!past&&f.lie&&roll()<falseRate;
    const accuracy=falseClaim?'False':past||f.subject?'Accurate':f.claim?'Partially accurate':second?'Accurate':
      o.falsehood!=='None'&&roll()<.22?'Exaggerated':'Partially accurate';
    const place=f.type==='Regional'?'The last cart from '+region+' stopped at '+r.name+'. ':roll.pick([
      'Have a look at '+r.name+'. ','I was at '+r.name+' before breakfast. ','Ask at '+r.name+' if you doubt it. ']);
    let quote=place+f.trace;
    if(f.subject)quote=f.trace;
    else if(falseClaim)quote+=' '+f.lie;
    else if(past)quote=roll.pick(['I checked the old account. ','My copy says something different. '])+e.text+' '+f.trace;
    else if(f.claim)quote=f.destination?f.claim+' '+f.trace:f.claim;
    else if(second)quote=f.source.name+' left something out about '+r.name+'. '+f.truth;
    else if(accuracy==='Exaggerated')quote+=' Half the town has been up all night arguing about it.';
    else quote+=' '+f.truth.split('. ')[0].replace(/\.$/,'')+'.';
    const bias=falseClaim?(/loyal|protective/i.test(p.trait)?'Protecting a neighbour':'Repeating an unverified accusation'):
      past?'Read the record':second?'Compared accounts with '+f.source.name:'Saw the evidence';
    return {section:'rumours',era:f.title,event:'“'+quote+'”',speaker:p.name+' · '+p.role,person:p.id,
      fact:f.id,cause:f.event,type:past?'Historical':f.type,accuracy,bias,
      answer:f.truth,evidence:ref(r)+' · '+f.next,roomIds:[...new Set([r.id,p.room])],
      ...(f.destination?{destination:f.destination,siteName:THEMES[f.destination].name}:{})};
  });
}

export function writeTown(d,historyRevision,revision,reuse){
  const sim=reuse&&d.world.chronicle?d.world.chronicle:realize(d,historyRevision);
  d.world.chronicle=sim;
  const timeline=sim.events.map(e=>{
    const years=Math.floor(e.months/12);
    const date=years&&sim.identity.years>=sim.events.length?years+' year'+(years===1?'':'s'):e.months+' month'+(e.months===1?'':'s');
    return {section:'timeline',id:e.id,phase:e.era,era:e.months?date+' ago · '+e.title:'Present day',
      event:e.text,roomIds:[e.room]};
  });
  d.history=[...timeline,...reports(d,sim,revision)];
}

