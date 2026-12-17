import {assignProperties} from './properties.js';
const key=m=>JSON.stringify([m.room,m.name]);

// Household members are also listed on faction rosters. Object identity is
// lost on JSON round trips, and different sites may share names.
export function residentRoster(d){
  const rooms=new Map(d.rooms.map(r=>[r.id,r])),byKey=new Map(),people=[];
  function add(m,family,faction){
    const id=key(m);
    if(!byKey.has(id)){
      const p={id:people.length,m,family,room:rooms.get(m.room),factions:[],ties:new Map()};
      byKey.set(id,p);
      people.push(p);
    }
    const p=byKey.get(id);
    if(faction&&!p.factions.includes(faction))p.factions.push(faction);
  }
  for(const f of d.households??[])for(const m of f.members)add(m,f);
  for(const f of d.factions??[])for(const m of f.members??[])add(m,null,f);
  return people;
}

export function lineageSummary(people){
  const counts=new Map();
  for(const {m,family} of people){
    const label=m.dossier?.lineage??family?.lineage??'Unknown';
    counts.set(label,(counts.get(label)??0)+1);
  }
  return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([name,n])=>name+' × '+n).join(' · ');
}

export function residentIndex(d){
  const people=residentRoster(d),byKey=new Map(people.map(p=>[key(p.m),p]));
  assignProperties(d,people);
  const leaders=new Map();
  for(const p of people)for(const f of p.factions){
    if(p.m.name===f.leader&&p.m.room===f.seat)leaders.set(f,p);
  }
  for(const p of people){
    const {m,room,family,factions,ties}=p;
    for(const t of m.relatives??[]){
      const relative=byKey.get(key(t));
      if(relative&&relative!==p)ties.set(relative,t.relation);
    }
    for(const f of factions){
      const leader=leaders.get(f);
      if(leader&&leader!==p&&!ties.has(leader))ties.set(leader,'Faction leader');
    }
    p.search=[m.name,m.role,...ties.values(),p.job,p.work?.room.name,p.work?.room.purpose,p.home?.name,
      p.property?.public?'in charge':p.property?'owner':'',p.tenancy?'tenant':'',m.relation,m.dossier?.lineage,room?.number,room?.name,room?.district,
      family?.surname,...factions.map(f=>f.name)].join(' ').toLowerCase();
  }
  return people;
}

export function residentGroups(people,mode,query=''){
  const groups=new Map(),term=query.trim().toLowerCase();
  for(const p of people){
    if(!p.search.includes(term))continue;
    const keys=mode==='faction'?p.factions:mode==='work'?[p.work]:mode==='room'?[p.room]:[p.family];
    for(const group of keys.length?keys:[null]){
      if(!groups.has(group)){
        const label=mode==='work'?group?.room.name??'No assigned workplace':mode==='faction'?group?.name??'Unaffiliated':mode==='room'?
          group?'#'+group.number+' · '+group.name:'Unknown location':
          group?group.surname+' household':'Other contacts';
        groups.set(group,{label,members:[],faction:mode==='faction'?group:null});
      }
      groups.get(group).members.push(p);
    }
  }
  return Array.from(groups.values()).sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true}));
}
