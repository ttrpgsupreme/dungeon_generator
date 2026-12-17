// Rebuild the property register from the saved roster. No second copy of an
// NPC, room name or edited building is persisted.
const trades=new Map(Object.entries({
  Smithy:['Smith’s apprentice','Journeyman smith'], 'Watch House':['Town guard','Watch clerk'],
  'Coaching Inn':['Inn server','Cook'], Bakehouse:['Baker’s assistant'], 'Trading Post':['Shop clerk'],
  Brewhouse:['Brewer’s assistant'], Mill:['Mill hand'], Dairy:['Dairy hand'],
  'Livery Stable':['Stable hand'], 'Caravan Yard':['Porter'], Smelter:['Foundry worker'],
  Sawmill:['Mill hand'], Bowyer:['Apprentice bowyer'], Apothecary:['Herb gatherer'],
  Moneychanger:['Counting clerk'], Pottery:['Potter’s assistant'], Weaver:['Spinner'],
  'Boarding House':['Housekeeper'], 'Road Lodge':['Road guard'], Granary:['Porter'],
  'Pilgrim Hostel':['Hostel attendant']
}));
const civic=new Set(['Watch House','Road Lodge','Granary','Pilgrim Hostel']);
const dwellings=new Set(['Cottage','Farmhouse','Family Lodging','Boarding House','Guest Rooms']);
const priority=['Smithy','Watch House'];
export function shopName(purpose,surname){
  return trades.has(purpose)&&!civic.has(purpose)&&purpose!=='Coaching Inn'?surname+' '+purpose:null;
}

export function assignProperties(d,people){
  const sites=new Map();
  for(const p of people){
    if(!p.family||!p.room)continue;
    const origin=d.levels?.[p.room.level]?.origin??0;
    if(!sites.has(origin))sites.set(origin,[]);
    sites.get(origin).push(p);
  }
  for(const locals of sites.values())assignSite(locals);
}

function assignSite(locals){
  const properties=[],homes=[],families=new Map();
  for(const p of locals){
    if(!families.has(p.family))families.set(p.family,[]);
    families.get(p.family).push(p);
    const r=p.room;
    if(r.resident!==p.m.name)continue;
    if(dwellings.has(r.purpose))homes.push(r);
    if(!trades.has(r.purpose)&&!['Cottage','Farmhouse'].includes(r.purpose))continue;
    const property={room:r,principal:p,public:civic.has(r.purpose),staff:[],customers:[],tenants:[]};
    properties.push(property);
    p.property=property;
    if(trades.has(r.purpose))p.work=property;
  }
  const jobs=properties.filter(q=>q.principal.work);
  const pool=locals.filter(p=>!p.property&&p.m.dossier?.age>=18&&
    ['Apprentice','Courier','Household steward'].includes(p.m.role)&&p.room.resident!==p.m.name);
  // Fill one slot per workplace before adding a second shift. Give the two
  // specialist buildings first choice of available adults.
  const order=jobs.slice().sort((a,b)=>Number(priority.includes(b.room.purpose))-Number(priority.includes(a.room.purpose)));
  for(let shift=0;shift<2;shift++)for(const q of order){
    const job=trades.get(q.room.purpose)[shift];
    if(!job||!pool.length)continue;
    const i=pool.findIndex(p=>p.family===q.principal.family);
    const [p]=pool.splice(i<0?0:i,1);
    p.work=q;p.job=job;q.staff.push(p);
  }
  const landlord=new Map(properties.map(q=>[q.room,q]));
  const lodging=homes.filter(r=>landlord.has(r)).flatMap(r=>Array(r.purpose==='Boarding House'?3:1).fill(r));
  const first=members=>Math.max(...members.map(p=>priority.includes(p.work?.room.purpose)?p.property?2:1:0));
  for(const members of [...families.values()].sort((a,b)=>Number(first(b))-Number(first(a)))){
    const own=members.find(p=>homes.includes(p.room))?.room;
    const home=own??(members.some(p=>p.work)?lodging.shift():undefined);
    for(const p of members){
      p.home=home;
      const q=landlord.get(home);
      if(q&&q.principal.family!==p.family){
        p.tenancy=q;q.tenants.push(p);
      }
    }
  }
  const buyers=locals.filter(p=>p.m.dossier?.age>=18);
  for(const q of jobs){
    if(q.public)continue;
    const i=buyers.findIndex(p=>p.work!==q&&p.family!==q.principal.family&&p.home!==q.room);
    if(i<0)continue;
    const [customer]=buyers.splice(i,1);
    customer.customerOf=q;q.customers.push(customer);
  }
}

export function workingDossier(p){
  if(!p.job)return p.m;
  const site=p.work.room;
  const duty=site.purpose==='Watch House'?'Reports for duty at ': 'Works at ';
  const routine=duty+site.name+' (#'+site.number+').'+(p.home?' Returns to '+p.home.name+' after the shift.':'');
  return {...p.m,role:p.job,dossier:{...p.m.dossier,routine}};
}
