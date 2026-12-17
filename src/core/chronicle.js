import {pasts} from '../content/site-pasts.js';
import {incidents} from '../content/incidents.js';
import {buildSociety} from './society.js';
import {THEMES,CONDITIONS} from '../content/themes.js';
import {rng} from './random.js';
import {writeTown} from './town-stories.js';
import {updateProfile} from '../world/profile.js';

export function storyKey(d){
  const data=[d.name,d.settings.condition,d.environment.state,d.settings.factions,d.settings.familySize,d.clues,d.entrances,d.levels.map(l=>l.name),
    d.connections.map(c=>[c.a,c.b,c.kind,c.access,c.link,c.secret,c.locked,c.path]),
    d.rooms.map(r=>[r.id,r.number,r.level,r.name,r.siteTheme,r.district,r.purpose,r.resident,r.above,r.description,r.discovery,r.feature,r.extraFeatures,r.cells,
      r.assets.map(a=>[a.type,a.x,a.y,a.top?.map(t=>t.type)])])];
  if(d.settings.theme==='settlement')data.push(d.world?.profile,d.settings.trade,d.settings.landscape,d.settings.people);
  return rng(JSON.stringify(data))().toString(36);
}

const ref=r=>'#'+r.number+' '+r.name;
function detail(r){
  const feature=r.extraFeatures?.[0]??r.feature;
  if(feature?.effect)return feature.name+' — '+feature.action+'. '+feature.effect;
  return r.discovery||r.description||r.purpose;
}
export function writeHistory(d,reroll=false){
  const town=d.settings.theme==='settlement';
  const revision=(Number.isSafeInteger(d.storyRevision)?d.storyRevision:0)+(reroll===true?1:0);
  const historyRevision=(Number.isSafeInteger(d.historyRevision)?d.historyRevision:0)+(reroll==='history'?1:0);
  if(town&&reroll===true&&d.world.chronicle){
    if(d.storyKey!==storyKey(d))throw Error('Refresh history after map or profile changes before rerolling rumours.');
    writeTown(d,historyRevision,revision,true);
    d.storyRevision=revision;
    return;
  }
  const {families,factions}=buildSociety(d);
  d.factions=factions;
  d.households=families;
  const control=new Map(factions.flatMap(f=>f.territory.map(id=>[id,f.id])));
  for(const r of d.rooms)r.factionId=control.get(r.id)??null;
  if(town){
    if(d.settings.generationMode==='profile'&&!d.world.profile)updateProfile(d);
    writeTown(d,historyRevision,revision,false);
    d.historyRevision=historyRevision;d.storyRevision=revision;d.storyKey=storyKey(d);
    return;
  }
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
  const main=rng(d.seed+'/leads/'+historyRevision).shuffle(d.rooms.filter(r=>!d.levels[r.level].location&&distances.has(r.id)));
  const target=main.sort((a,b)=>rank(b)-rank(a))[0]??start;
  function rank(r){
    return distances.get(r.id)+(r.extraFeatures?.length?3:0)+(/vault|throne|sanctuary|hoard|archive|study|office|altar|shrine/i.test(r.purpose)?4:0);
  }
  const locals=factions.filter(f=>f.site===d.name);
  const past=rng(d.seed+'/past/'+d.settings.theme+'/'+historyRevision);
  const years=past.int(90,240);
  const places=past.shuffle(main.filter(r=>r!==start&&r!==target)).sort((a,b)=>Number(!!b.extraFeatures?.length)-Number(!!a.extraFeatures?.length));
  const events=incidents(d.settings.theme,past).map((e,i)=>({...e,r:places[i]??target,age:[past.int(55,85),past.int(24,48),past.int(6,19),past.int(1,5)][i]}));
  const origin=theme.natural?'First recorded passage':d.settings.theme==='settlement'?'The first households':'Foundation';
  const oldest=families.slice().sort((a,b)=>b.generation-a.generation)[0];
  const beginning=pasts[d.settings.theme].origin;
  add(years+' years ago · '+origin,beginning+' The oldest approach still leads through '+ref(start)+'.',start);
  const customs={
    war:'After a watch went missing, every new arrival had to learn the route back in darkness. Guides left raised marks at every turn, low enough to feel while crawling.',
    faith:'Petitioners exchanged their names for tokens on arrival. They could speak freely for a night, but at dawn every token had to be accounted for.',
    dead:'Anyone who disturbed a resting place had to keep watch over it until morning. The custodians recorded what each watcher heard.',
    wild:'Trackers agreed to approach from downwind and leave the young undisturbed. A line of stones marked the point beyond which no one could expect a rescue.',
    trade:'Newcomers left a pledge with a trusted neighbour. At the end of the season the pledges were returned before witnesses, making even strangers answerable for their bargains.',
    craft:'An apprentice kept a second set of records. Where the accounts differed, the youngest worker had the right to speak first.',
    water:'Guides cut notches to mark the highest water they had survived. Anyone who saw the last mark disappear had to turn back and warn the next party.',
    deep:'Guides tested the air with a lamp on a cord. On the return journey they knotted the cord at every turn, making maps that could be read in darkness.'
  };
  add((years-4)+' years ago · The first custom',customs[pasts[d.settings.theme].family]+' The oldest record of this practice points to '+ref(target)+'.'+(oldest&&d.settings.theme==='settlement'?' The '+oldest.surname+' household still keeps a copy.':''),target);
  const witnesses=past.shuffle(['Edda Holt','Merin Pike','Venn Gale','Oriel Reed','Tamsin West','Bran Vale','Kest Ash','Sella Marsh']);
  const aftermaths=past.shuffle([
    (n,o,r)=>n+' found '+o+' at '+r+' and sketched the scene. The account ends halfway through a sentence. A different hand supplied the date.',
    (n,o,r)=>'At '+r+', '+n+' took charge of '+o+'. Two witnesses disagreed about where it had been found. Someone later paid both of them to leave the district.',
    (n,o,r)=>'A search led by '+n+' turned up '+o+' at '+r+'. Fearing the find would disappear, the searchers sent a detailed description to a friend. Only the copy was ever made public.',
    (n,o,r)=>n+' refused to remove '+o+' from '+r+'. A visitor subsequently offered a year’s wages for the location alone.',
    (n,o,r)=>'When '+n+' went to examine '+o+' at '+r+', a second party had already been through. The only tracks they left were bare footprints, all the same size.',
    (n,o,r)=>'Afterwards visitors left offerings beside '+o+' at '+r+'. The last person to record the custom, '+n+', noticed that only the gifts of food ever went missing.',
    (n,o,r)=>'Two accounts survive. Both place '+o+' at '+r+', but only the one signed by '+n+' admits that somebody tried to destroy it.',
    (n,o,r)=>n+' made a living leading strangers to see '+o+' at '+r+'. The last visitor paid for the entire party and asked for every name in the guidebook.'
  ]);
  for(const e of events){
    e.recorder=witnesses.pop();
    const record=aftermaths.pop()(e.recorder,e.relic.replace(/^(a|an) /,'the '),ref(e.r));
    add(e.age+(e.age===1?' year ago':' years ago')+' · '+e.title,e.past+' '+record,e.r);
  }
  const dispute=past.pick(events);
  add('Six months ago · The disputed record','A second account of “'+dispute.title+'” surfaced at '+ref(target)+'. It names '+dispute.recorder+' and describes the same '+dispute.relic.replace(/^(a|an) /,'')+', but includes a route back to '+ref(dispute.r)+' that nobody had thought to check. A search party set out to retrace it.',target,dispute.r);
  const groups=new Map();
  for(const r of d.rooms){
    const l=d.levels[r.level],type=r.siteTheme??l.location?.theme;
    if(!type||(!l.location&&type===d.settings.theme))continue;
    const id=l.location?'site-'+l.origin:type+'/'+r.district;
    if(!groups.has(id))groups.set(id,{type,rooms:[]});
    groups.get(id).rooms.push(r);
  }
  const neighbours=[];
  for(const {type,rooms:group} of groups.values()){
    const ids=new Set(group.map(r=>r.id));
    const edge=d.connections.find(c=>ids.has(c.a)!==ids.has(c.b)&&rooms.has(c.a)&&rooms.has(c.b));
    const from=edge&&rooms.get(ids.has(edge.a)?edge.b:edge.a);
    const to=edge&&rooms.get(ids.has(edge.a)?edge.a:edge.b);
    const r=group.find(r=>r.extraFeatures?.length)??to??group[0];
    const site=r.district??d.levels[r.level].name;
    const event=past.pick(incidents(type,past));
    const route=from?' Accounts of the crossing between '+ref(from)+' and '+ref(to)+' mention '+event.relic+'.':'';
    add('Last season · '+site,pasts[type].origin+' '+event.past+route+' '+THEMES[type].truth,...[from,to,r].filter(Boolean));
    neighbours.push({...event,r,recorder:site,age:null});
  }
  add('Last month · A local account','The searchers described '+ref(target)+' in unusually precise detail. '+detail(target)+' The account settled a long-standing dispute. '+theme.truth,target);
  add('Present day',CONDITIONS[d.settings.condition].detail+' '+(locals.length?locals.map(f=>f.leader+' speaks for '+f.name+' at '+ref(rooms.get(f.seat))+'. “'+f.goal+'”').join(' '):'Accounts now circulate beyond the district. Visitors have begun comparing their copies with the surviving marks at '+ref(dispute.r)+'.'),target,...locals.map(f=>rooms.get(f.seat)));
  for(const e of entries)e.section='timeline';
  const stories=random.shuffle([...events,...neighbours]);
  const tellers=random.shuffle(['A travelling cooper','A retired guide','A charcoal burner','A shepherd from the hills','A wandering healer','A carter with a broken axle','A pilgrim','A surveyor']);
  const voices=random.shuffle(['I heard it from someone who was there.','My family tells it differently.','You can laugh, but I believe it.','I was warned about that place.','That’s the version people repeat in public.','I’ve heard three versions of this already.']);
  function tell(title,r,quote,answer,evidence){
    const residents=families.flatMap(f=>f.members).filter(m=>m.room===r.id);
    const local=random.pick(residents)??random.pick(factions.flatMap(f=>f.members).filter(m=>m.room===r.id));
    const speaker=local?local.name+' · '+local.role:tellers.pop()??'A visitor from outside the district';
    entries.push({section:'rumours',era:title,event:'“'+quote+'”',speaker,answer,evidence,roomIds:[r.id]});
  }
  for(const [i,e] of stories.entries()){
    const when=e.age?e.age+(e.age===1?' year ago':' years ago'):'last season';
    const voice=voices.pop();
    const item=e.relic.replace(/^(a|an) /,'the ');
    const evidence='The account associated with '+e.recorder+' mentions '+e.relic+' at '+ref(e.r)+'. ';
    const versions=[
      [e.rumour+' '+(voice??''),e.truth],
      ['They say '+item+' was never here. Someone made up the whole thing to bring in paying visitors.','False. '+e.past],
      ['The old story goes back to '+when+'. '+e.rumour+' My family only believes the first part about '+item+'.',e.truth],
      ['The version I heard puts '+item+' at '+(e.r===start?target:start).name+'. People have been looking in the wrong place.','Misplaced. The oldest local account points to '+ref(e.r)+'. '+e.truth],
      ['I can tell you what people leave out when they talk about '+item+'. '+e.past,'Accurate as far as it goes. '+e.truth.replace(/^[^.]+\. /,'')]
    ];
    const [quote,answer]=versions[((e.age?events.indexOf(e):i)+revision)%versions.length];
    tell(e.title,e.r,quote.trim(),answer,evidence+e.r.discovery);
  }
  const points=main.filter(r=>r.extraFeatures?.length||r.feature?.effect);
  const highlights=random.shuffle(points).sort((a,b)=>Number(!!b.extraFeatures?.length)-Number(!!a.extraFeatures?.length)).slice(0,3);
  for(const r of highlights){
    const feature=r.extraFeatures?.[0]??r.feature;
    const account=random.pick(['I’ve seen it myself.','Nobody notices until they get close.','People walk right past it.']);
    tell(feature.name,r,account+' '+r.discovery,'Local observation. '+feature.effect,feature.action+' at '+ref(r)+'.');
  }
  for(const [i,f] of factions.entries()){
    const incident=events[i%events.length];
    f.origin=f.site===d.name?incident.title+' still shapes local opinion. '+incident.past:pasts[f.type].origin;
    f.connection='At '+ref(rooms.get(f.seat))+', '+f.leader+' maintains that the following is true. '+f.secret;
  }
  d.historyRevision=historyRevision;
  d.history=entries;d.storyRevision=revision;d.storyKey=storyKey(d);
}
