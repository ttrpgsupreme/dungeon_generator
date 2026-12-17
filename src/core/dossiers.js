import {rng} from './random.js';
import {ancestry} from '../content/settlement.js';

const kin={
  Partner:'Partner',Sibling:'Sibling',Child:'Parent','Adult child':'Parent',Parent:'Child',
  Cousin:'Cousin',Grandparent:'Grandchild',Grandchild:'Grandparent','Niece or nephew':'Aunt or uncle','Aunt or uncle':'Niece or nephew'
};
function connect(a,b,relation){
  if(!a||!b||a===b)return;
  for(const [person,relative,as] of [[a,b,relation],[b,a,kin[relation]]]){
    if(!person.relatives.some(t=>t.name===relative.name))
      person.relatives.push({name:relative.name,relation:as,room:relative.room});
  }
}

function profile(d,m,lineage,age,origin,affiliation){
  const rand=rng(d.seed+'/person/'+m.room+'/'+m.name);
  const child=age<18,room=d.rooms.find(r=>r.id===m.room);
  const nearby=d.connections.filter(c=>c.a===m.room||c.b===m.room).map(c=>c.a===m.room?c.b:c.a);
  const next=rand.pick(nearby),destination=d.rooms.find(r=>r.id===next)??room;
  const item=rand.pick(child?['painted top','wooden fox','river pebble','tiny clay horse','carved whistle','ribbon kite']:['brass key','worn signet','bone needle','notched tally stick','silver brooch','folded petition','chipped seal','copper locket']);
  const appearance=rand.pick(['a spray of freckles','a pale streak in dark hair','heavy brows','close-cropped curls','a crooked smile','wide grey eyes','an unruly braid','a dimple in one cheek','a gap between the front teeth']);
  const dress=rand.pick(['an ochre scarf','a patched green coat','a blue wool cap','a faded red sash','a long grey cloak','a striped waistcoat','a weathered leather satchel']);
  const voice=rand.pick(['Speaks in a whisper','Laughs between sentences','Pauses before every name','Talks faster when nervous','Repeats questions aloud','Keeps a slow, even cadence','Drops to a murmur when excited','Drawls the last word of each sentence']);
  const habit=rand.pick(['counts on their fingers','checks the nearest exit','tilts their head to listen','rubs a thumb across each knuckle','draws patterns in the dust','keeps glancing over one shoulder']);
  const skill=rand.pick(child?['Recognises birds by song','Remembers every shortcut','Can mimic familiar voices','Can identify tracks in mud','Knows who trades sweets for errands']:['Reads lips across a room','Knows the old property boundaries','Can spot a forged signature','Remembers every face','Knows local weather signs','Can mend delicate mechanisms','Has a gift for settling debts']);
  const desire=rand.pick(child?['Wants to win a race','Hopes to impress the other children','Wants to rescue a stray','Is saving for a festival mask','Wants to learn a grown-up trade']:['Wants to clear an old debt','Needs a reliable apprentice','Hopes to leave before winter','Wants to buy back a family heirloom','Plans to challenge an unfair levy','Wants to reconcile with an old friend','Is saving for a place of their own']);
  const place=destination.name+' (#'+destination.number+')';
  const secret=rand.pick(child?[
    'Found a '+item+' near '+place+' and is afraid to give it back.',
    'Saw someone leave a bundle at '+place+' after dark.',
    'Has been hiding a stray in '+place+'.'
  ]:[
    'Recognised a missing person at '+place+' and promised to stay quiet.',
    'Hid a second set of accounts at '+place+' before the last inspection.',
    'Carries a '+item+' taken from '+place+' and wants to return it unseen.',
    'Saw a local official exchange sealed letters at '+place+'.',
    'Has a private arrangement to meet a courier at '+place+' after sunset.'
  ]);
  return {age,lineage,origin,affiliation,appearance:appearance[0].toUpperCase()+appearance.slice(1)+' and '+dress+'.',
    manner:voice+' and '+habit+'.',trait:rand.pick(['Warm but wary','Generous and impatient','Quietly competitive','Blunt and loyal','Curious and impulsive','Patient and observant','Proud but easily embarrassed']),
    skill:skill+'.',desire:desire+'.',secret,item,
    routine:child?'Spends the morning near '+room.name+' and plays close to home after lunch.':
      rand.pick(['At dawn','After the midday meal','Just before sunset'])+', takes a break from duties at '+room.name+' to visit '+place+'.'};
}

const creatures={'Pack elder':'Wolf','Troll elder':'Troll','Ghoul soloist':'Ghoul','Kobold mechanic':'Kobold','Undead steward':'Undead'};
function contactLineage(d,m){
  if(Object.hasOwn(creatures,m.role))return creatures[m.role];
  const room=d.rooms.find(r=>r.id===m.room);
  const local=d.levels[room.level].location;
  const town=local?.theme==='settlement'?local:d.settings.theme==='settlement'?d.settings:null;
  if(!town)return local?.culture??d.settings.culture;
  // Staff in full town buildings have no household to supply their ancestry.
  // Use a separate stream so changing population doesn't reroll ages or traits.
  if(Object.hasOwn(ancestry,town.people))return ancestry[town.people];
  return rng(town.seed+'/contact-lineage/'+m.room+'/'+m.name).pick(Object.values(ancestry));
}

export function rollDossiers(d,families,factions){
  const affiliations=new Map(factions.flatMap(f=>f.members.map(m=>[m,f.name])));
  for(const f of families){
    const [head]=f.members;
    const partner=f.members.find(m=>m.relation==='Partner');
    const children=f.members.filter(m=>['Child','Adult child'].includes(m.relation));
    const grown=children.some(m=>m.relation==='Adult child')||f.members.some(m=>m.relation==='Niece or nephew');
    const age=rng(d.seed+'/ages/'+head.room+'/'+head.name).int(grown?42:children.length?30:23,50);
    const years={'Household head':[age,age],Partner:[age-3,age+5],Sibling:[age-5,age+6],Parent:[age+24,age+27],
      Child:[2,Math.min(16,age-21)],'Adult child':[18,age-22],Grandparent:[age+45,age+49],'Niece or nephew':[18,Math.max(18,age-23)],'Aunt or uncle':[age+14,age+26],Cousin:[23,57]};
    for(const m of f.members){
      m.relatives=[];
      const n=rng(d.seed+'/age/'+m.room+'/'+m.name).int(...years[m.relation]);
      m.dossier=profile(d,m,f.lineage,n,f.origin,affiliations.get(m)??'Unaffiliated');
      if(m!==head)connect(head,m,m.relation);
    }
    const parents=f.members.filter(m=>m.relation==='Parent');
    const [parent,otherParent]=parents;
    const siblings=f.members.filter(m=>m.relation==='Sibling');
    connect(parent,otherParent,'Partner');
    for(const relative of siblings){
      for(const adult of parents)connect(adult,relative,'Child');
      for(const other of siblings)connect(relative,other,'Sibling');
    }
    connect(parent,f.members.find(m=>m.relation==='Grandparent'),'Parent');
    connect(siblings[0],f.members.find(m=>m.relation==='Niece or nephew'),'Child');
    connect(parent,f.members.find(m=>m.relation==='Aunt or uncle'),'Sibling');
    for(const child of children){
      connect(partner,child,child.relation);
      for(const other of children)connect(child,other,'Sibling');
      for(const adult of parents)connect(adult,child,'Grandchild');
      for(const sibling of siblings)connect(sibling,child,'Niece or nephew');
    }
  }
  for(const f of factions)for(const m of f.members){
    if(m.dossier)continue;
    const rand=rng(d.seed+'/contact/'+m.room+'/'+m.name);
    const lineage=contactLineage(d,m);
    m.dossier=profile(d,m,lineage,rand.int(21,67),f.site,f.name);
    if(f.type==='wolf'&&['Grey Ear','Thistle'].includes(m.name)){
      Object.assign(m.dossier,{lineage:'Wolf',age:rand.int(3,10),appearance:'Silver muzzle and a ragged ear.',manner:'Lowers its head and watches for a response.',skill:'Tracks familiar scents across water.',desire:'Wants the children back at the den.',secret:'Knows a safe trail around the snares.',routine:'Patrols the edge of the den at twilight.',item:'a strip of a child’s scarf'});
    }
  }
}
