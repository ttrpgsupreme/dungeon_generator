import {rollDossiers} from './dossiers.js';
import {rng} from './random.js';
import {THEMES} from '../content/themes.js';
import {plots,trades} from '../content/settlement.js';
import {claims} from '../content/faction-claims.js';
import {firstNames} from './settlement.js';

const ancestry={dwarves:'Dwarven',elves:'Elven',halflings:'Halfling',goblins:'Goblin',humans:'Human'};
const origins={fields:'the floodplain farms',forest:'the old timber camps',mountains:'the high passes',caves:'the deep settlements'};
const problems={fields:'seed grain has been pledged twice',forest:'the woodcutters lost their access rights',mountains:'the pass toll consumes half a load',caves:'lamp oil is being rationed'};
const lean=[
 /hall|guard|shrine|watch|altar|throne|office|study|gate|sanctuary|archive|spring|warden|chapel|abbot|court|granary|den|nest|forge/i,
 /market|trading|caravan|road|store|cell|kitchen|dorm|guest|inn|passage|tunnel|mine|vault|cache|workshop|yard|dock|quay/i,
 /farm|crop|orchard|pen|terrace|mushroom|mill|dairy|stable/i
];

function households(d,rooms,s){
  const families=[],byName=new Map(),byId=new Map(rooms.map(r=>[r.id,r]));
  for(const r of rooms.filter(r=>r.resident)){
    let base=r;
    for(let n=0;n<rooms.length&&byId.has(base.above);n++)base=byId.get(base.above);
    const head=base.resident??r.resident,surname=head.split(' ').at(-1);
    let family=byName.get(surname);
    if(!family){
      const rand=rng(d.seed+'/kin/'+s.seed+'/'+surname);
      const people=s.people==='mixed'?rand.pick(Object.keys(ancestry)):s.people;
      family={surname,lineage:ancestry[people],people,origin:origins[s.landscape],generation:rand.int(1,6),members:[],sites:[]};
      byName.set(surname,family);families.push(family);
    }
    family.sites.push(r.id);
    const existing=family.members.find(m=>m.name===r.resident);
    if(existing)continue;
    family.members.push({name:r.resident,role:plots[r.purpose]?.[1]??r.purpose,room:r.id,
      relation:!family.members.length?'Household head':r.above?'Adult child':'Cousin'});
  }
  for(const f of families){
    const rand=rng(d.seed+'/family/'+s.seed+'/'+f.surname);
    const home=f.sites.map(id=>byId.get(id)).find(r=>/farmhouse|lodging|cottage/i.test(r.purpose));
    const size=s.familySize==="small"?rand.int(1,3):s.familySize==="large"?rand.int(5,8):Math.min(8,rand.int(1,4)+(home?2:0)+(f.sites.length>1?1:0));
    const pool=rand.shuffle(firstNames[f.people].split(' ').filter(n=>!f.members.some(m=>m.name===n+' '+f.surname)));
    const relations=rng(d.seed+"/relations/"+s.seed+"/"+f.surname).pick([
        ['Partner','Child','Child','Parent','Sibling','Niece or nephew','Cousin'],
        ['Sibling','Child','Parent','Child','Partner','Aunt or uncle','Cousin'],
        ['Child','Partner','Parent','Sibling','Child','Grandparent','Cousin']
      ]);
    while(f.members.length<size&&pool.length){
      const relation=relations.shift();
      f.members.push({name:pool.pop()+' '+f.surname,relation,role:relation==='Child'?'Dependent':relation.includes('parent')||relation==='Parent'?'Retired':rand.pick(['Apprentice','Courier','Household steward']),room:home?.id??f.sites[0]});
    }
    f.pressure=f.members.length>=5?'Needs a winter allotment for '+f.members.length+' people.':f.generation===1?'Needs a sponsor for permanent rights.':'Wants its inherited rights recorded before the next levy.';
  }
  return families;
}

export function buildSociety(d){
  const groups=new Map(),families=[],factions=[];
  const byId=new Map(d.rooms.map(r=>[r.id,r]));
  for(const r of d.rooms){
    const floor=d.levels[r.level],type=r.siteTheme??floor.location?.theme??d.settings.theme;
    const key=floor.location?'site-'+floor.origin:type!==d.settings.theme?type+'/'+r.district:'root';
    if(!groups.has(key))groups.set(key,{type,rooms:[],settings:floor.location??d.settings,site:key==='root'?d.name:r.district??floor.name});
    groups.get(key).rooms.push(r);
  }
  const adj=new Map(d.rooms.map(r=>[r.id,[]]));
  for(const c of d.connections){adj.get(c.a)?.push(c.b);adj.get(c.b)?.push(c.a);}
  for(const [key,{type,rooms,settings:s,site}] of groups){
    const town=type==='settlement',local=town?households(d,rooms,s):[];
    families.push(...local);
    if(!d.settings.factions||!Object.hasOwn(claims,type))continue;
    const theme=THEMES[type],sides=claims[type].slice(),names=theme.factions.slice();
    if(town&&local.length>=10){
      names.push('League of Smallholders');
      sides.push('Grower|Cancel household arrears before the charter hearing|winter provisions and pack animals');
    }
    const rand=rng(d.seed+'/politics/'+key),used=new Set(),chosen=new Set();
    const list=[];
    for(const [i,spec] of sides.entries()){
      const [role,goal,offer]=spec.split('|');
      const score=r=>(lean[i].test(r.purpose)?10:0)+(r.resident?4:0)+(r.extraFeatures?.length?2:0)-(r.above?3:0);
      const seat=rand.shuffle(rooms.filter(r=>!used.has(r.id)&&!chosen.has(r.resident))).sort((a,b)=>score(b)-score(a))[0];
      if(!seat)break;
      used.add(seat.id);
      if(seat.resident)chosen.add(seat.resident);
      const leader=seat.resident??(type==='wolf'&&!i?'Grey Ear':rand.pick(['Yara','Orren','Rusk','Talla','Pell','Sable','Nessa','Vey'])+' '+rand.pick(['Moss','Stone','Reed','Thorn'])+['ward','fall','brook'][i]);
      const id='faction-'+factions.length;
      const f={id,name:names[i],leader,role:plots[seat.purpose]?.[1]??role,seat:seat.id,site,type,goal:goal+'.',offer,
        morale:rand.int(2,4),territory:[seat.id],members:[],secret:theme.truth,
        stake:town?trades[s.trade]+' is under pressure because '+problems[s.landscape]+'.':seat.discovery};
      list.push(f);factions.push(f);
    }
    // Spread from workplaces through actual links. Keep remote spaces neutral.
    const remaining=new Set(rooms.filter(r=>!used.has(r.id)).map(r=>r.id));
    for(let step=0;step<rooms.length;step++){
      let changed=false;
      for(const f of list){
        const id=f.territory.flatMap(k=>adj.get(k)).find(k=>remaining.has(k));
        if(!id)continue;
        remaining.delete(id);f.territory.push(id);changed=true;
      }
      if(!changed)break;
    }
    for(const [i,f] of list.entries()){
      const rival=list[(i+1)%list.length],seat=byId.get(f.seat);
      const kin=local.find(k=>k.sites.includes(f.seat));
      const members=local.flatMap(k=>k.members.filter(m=>f.territory.includes(m.room)&&m.role!=='Dependent'));
      if(!members.some(m=>m.name===f.leader))members.unshift({name:f.leader,role:f.role,room:f.seat});
      f.members=members;
      const second=byId.get(f.territory[1]);
      if(!town&&second)f.members.push({name:type==='wolf'&&!i?'Thistle':rand.pick(['Ansel','Kiva','Rin','Tove'])+' '+rand.pick(['Grey','Flint','Ash','Birch']),role:rand.pick(['Lookout','Scout','Messenger']),room:second.id});
      f.voice=rand.pick(['Counts out coins while listening and stops at the first lie.','Insists on a witness for every promise.','Repeats the last words of a question before answering.','Offers a seat even to an enemy.','Never uses a rival’s name in public.']);
      f.rival=rival===f?null:rival.name;
      f.bargain='I offer '+f.offer+' if you help us '+f.goal[0].toLowerCase()+f.goal.slice(1);
      f.tension=kin?kin.surname+' family · '+kin.members.length+' people. '+kin.pressure:
        'A second voice within the group wants a truce with '+rival.name+' before the deadline.';
      f.move=f.rival?f.leader+' plans to '+rand.pick(['send a delegation to','demand a public hearing at','post observers outside'])+' '+byId.get(rival.seat).name+' before '+rival.leader+' can act.':'The group is recruiting witnesses at '+seat.name+'.';
      if(kin){
        const source=kin.generation===1?'A recent arrival, '+f.leader+' needs a local sponsor.':f.leader+' speaks for '+kin.generation+' generations of the '+kin.surname+' family.';
        f.stake=source+' '+f.stake;
        if(kin.members.length>=5)f.bargain+=' Guarantee winter stores for my household and I will also vouch for you before the council.';
      }
      f.morale=Math.min(5,f.morale+(f.members.length>=5?1:0));
    }
    for(const family of local){
      const loyalties=list.filter(f=>family.members.some(m=>f.members.includes(m)));
      if(loyalties.length>1)for(const f of loyalties){
        const other=loyalties.find(o=>o!==f);
        const contact=family.members.find(m=>other.members.includes(m));
        f.tension=contact.name+' supports '+other.name+'. The '+family.surname+' household could arrange a private meeting if the party helps them first. '+family.pressure;
      }
    }
  }
  rollDossiers(d,families,factions);
  return {families,factions};
}
