import {THEMES} from '../content/themes.js';

// Each assignment is made on the actual accessible graph. Secondary links
// influence traffic, but never make a locked shortcut count as a public route.
const plans={
  monastery:['Gatehouse','Sanctuary','Cloister','Refectory','Dormitory','Kitchen','Scriptorium','Reliquary','Ossuary','Cistern',"Abbot’s Study",'Pantry','Infirmary','Washhouse'],
  fortress:['Guard Hall','Throne Hall','Barracks','Forge','Armory','Great Hall','Treasury','Pump Room','Ancestral Vault','Brewhouse','Mess Kitchen','Provision Store','Infirmary','Workshop'],
  crypt:['Mourning Hall','Chapel','Processional Hall','Family Vault','Embalming Room','Ossuary','Memorial Gallery','Bone Well',"Gravekeeper’s Room",'Sealed Treasury','Urn Chamber','Offering Room','Preparation Room','Undercroft'],
  cavern:['Spore Grotto','Root Cathedral','Underground Pool','Fungal Nursery',"Hunter’s Den",'Crystal Hollow','Fossil Gallery',"Smuggler’s Cache",'Stone Garden','Echo Chamber','Dripstone Hollow','Bat Roost','Harvest Camp','Glowcap Grove']
};
const affinities={
  Cloister:'Sanctuary',Refectory:'Cloister',Dormitory:'Refectory',Kitchen:'Refectory',Pantry:'Kitchen',
  Scriptorium:'Cloister',"Abbot’s Study":'Scriptorium',Reliquary:'Sanctuary',Ossuary:'Reliquary',Washhouse:'Cistern',
  Barracks:'Guard Hall',Armory:'Barracks',Forge:'Barracks',Workshop:'Forge',Treasury:'Throne Hall',
  'Great Hall':'Throne Hall','Mess Kitchen':'Great Hall','Provision Store':'Mess Kitchen',Brewhouse:'Great Hall',
  'Ancestral Vault':'Throne Hall','Processional Hall':'Chapel','Family Vault':'Chapel','Urn Chamber':'Family Vault',
  'Offering Room':'Chapel','Preparation Room':'Embalming Room','Memorial Gallery':'Processional Hall',
  'Fungal Nursery':'Underground Pool','Glowcap Grove':'Fungal Nursery','Harvest Camp':'Fungal Nursery',
  'Dripstone Hollow':'Underground Pool',"Smuggler’s Cache":"Hunter’s Den",'Stone Garden':'Crystal Hollow'
};
const privateRooms=new Set(['Treasury','Sealed Treasury','Reliquary',"Abbot’s Study",'Family Vault','Pantry',"Smuggler’s Cache",'Ancestral Vault','Bat Roost','Dormitory','Urn Chamber']);
const publicRooms=new Set(['Processional Hall','Cloister','Great Hall','Memorial Gallery','Echo Chamber','Refectory']);
export function assignPurposes(d){
  const theme=d.settings.theme,templates=THEMES[theme].rooms;
  const base=name=>templates.find(t=>t[0]===name)?.[3]??name;
  const assigned=new Map();
  const links=new Map(d.rooms.map(r=>[r.id,[]]));
  for(const c of d.connections)if(c.kind!=='secret'&&c.kind!=='locked'){
    links.get(c.a).push(c.b);links.get(c.b).push(c.a);
  }
  const starts=new Set(d.entrances.map(e=>e.roomId));
  const queue=[...starts],depth=new Map(queue.map(id=>[id,0]));
  for(const id of queue)for(const n of links.get(id))if(!depth.has(n)){
    depth.set(n,depth.get(id)+1);queue.push(n);
  }
  for(const floor of d.levels){
    const spaces=d.rooms.filter(r=>r.level===floor.index);
    const free=[...spaces];
    const roles=plans[theme]??templates.map(t=>t[0]),total=free.length;
    const first=floor.index?d.connections.find(c=>c.kind==='stairs'&&free.some(r=>r.id===c.b)).b:d.entrances[0].roomId;
    const repeats=roles.filter(n=>!privateRooms.has(n)&&n!==roles[1]&&n!==roles[0]);
    for(let i=0;i<total;i++){
      const role=roles[i]??repeats[(i-roles.length)%repeats.length];
      const index=templates.findIndex(t=>t[0]===role);
      if(index<0)throw new Error('Unknown room purpose '+role);
      const near=base(role)==='Infirmary'?(theme==='fortress'?'Barracks':'Dormitory'):affinities[base(role)];
      function score(r){
        if(!i)return Number(r.id===first);
        const adj=links.get(r.id),traffic=adj.length,dist=depth.get(r.id);
        const adjacent=adj.some(id=>assigned.get(id)===near);
        let value=adjacent&&near?75:0;
        if(starts.has(r.id))value-=privateRooms.has(role)||i===1?160:15;
        if(i===1)value+=r.cells.length*1.2+Math.min(dist,5)*9;
        else if(role==='Dormitory')value+=r.cells.length*.46-traffic*12;
        else if(privateRooms.has(role))value+=Math.min(dist,8)*4-traffic*28-r.cells.length*.13;
        else if(publicRooms.has(role))value+=traffic*17+r.cells.length*.55;
        else if(['Barracks','Forge','Scriptorium','Kitchen'].includes(role))value+=r.cells.length*.42-traffic*3;
        else value-=r.cells.length*.15;
        return value;
      }
      free.sort((a,b)=>score(b)-score(a));
      const room=free.shift();room.templateIndex=index;assigned.set(room.id,base(role));
    }
    // Reconsider earlier assignments once the complete neighbourhood exists.
    // Keep the arrival room fixed and accept only improvements across both rooms.
    const local=new Map(spaces.map(r=>[r.id,r]));
    const role=r=>templates[r.templateIndex][3]??templates[r.templateIndex][0];
    function utility(r){
      const name=role(r),adj=links.get(r.id);
      let score=0;
      if(privateRooms.has(name))score+=depth.get(r.id)*3-adj.length*18-(starts.has(r.id)?180:0);
      if(publicRooms.has(name))score+=adj.length*11+r.cells.length*.4;
      if(name===base(roles[1]))score+=r.cells.length*1.5+depth.get(r.id)*5-(starts.has(r.id)?160:0);
      if(['Barracks','Dormitory','Scriptorium','Kitchen','Infirmary'].includes(name))score+=r.cells.length*.46;
      const near=name==='Infirmary'?(theme==='fortress'?'Barracks':'Dormitory'):affinities[name];
      if(near&&adj.some(id=>local.has(id)&&role(local.get(id))===near))score+=80;
      return score;
    }
    for(let pass=0;pass<2;pass++)for(const a of spaces){
      if(a.id===first)continue;
      for(const b of spaces){
        if(b.id===first||a.number>=b.number||a.templateIndex===b.templateIndex)continue;
        const affected=[...new Set([a.id,b.id,...links.get(a.id),...links.get(b.id)])].map(id=>local.get(id)).filter(Boolean);
        const total=()=>affected.reduce((sum,r)=>sum+utility(r),0);
        const before=total(),swap=()=>{[a.templateIndex,b.templateIndex]=[b.templateIndex,a.templateIndex];};
        swap();if(total()<=before)swap();
      }
    }
  }
}
