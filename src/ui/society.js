import {escapeHTML as h} from '../core/random.js';
import {storyKey} from '../core/chronicle.js';
import {residentIndex} from '../world/residents.js';
import {workingDossier} from '../world/properties.js';
import {farmland,townCentres} from '../content/settlement.js';

export function person(m,link=()=>'',expanded=false){
  const p=m.dossier;
  if(!p)return `<p><strong>${h(m.name)}</strong> · ${h(m.role)}</p>`;
  const title=`<strong>${h(m.name)}</strong> · ${h(p.age)}<br><small>${h(p.lineage)} · ${h(m.role==='Dependent'?'Child':m.role)}${m.relation&&m.role!=='Dependent'?' · '+h(m.relation):''}</small>`;
  const row=(label,value)=>`<p><strong>${label}</strong> · ${h(value)}</p>`;
  const body=`${row('From',p.origin)}${row('Affiliation',p.affiliation)}
    ${row('Appearance',p.appearance)}${row('Playing them',p.trait+'. '+p.manner)}
    ${row('Talent',p.skill)}${row('Carries',p.item)}${row('Daily life',p.routine)}
    ${m.relatives?.length?`<h4>Family ties</h4><ul>${m.relatives.map(t=>`<li>${h(t.relation)} · ${h(t.name)} ${link(t.room)}</li>`).join('')}</ul>`:''}
    ${row('Wants',p.desire)}<div class="df-private">${row('GM secret',p.secret)}</div>`;
  return expanded?`<h4>${title}</h4>${body}`:`<details class="df-person"><summary>${title}</summary>${body}</details>`;
}

function propertyRoster(q,expanded){
  if(!q)return '';
  const row=(p,label)=>{
    const name=expanded?h(p.m.name):`<button data-contact="${p.id}">${h(p.m.name)} ↗</button>`;
    return `<li><strong>${h(label)}</strong> · ${name}</li>`;
  };
  return `<section class="da-key-section df-property"><h3>${h(q.room.purpose)} · Register</h3><ul>
    ${row(q.principal,(q.public?'In charge':'Owner')+' · '+q.principal.m.role)}
    ${q.staff.map(p=>row(p,p.job)).join('')}
    ${q.tenants.map(p=>row(p,'Tenant')).join('')}
    ${q.customers.map(p=>row(p,'Regular customer')).join('')}
  </ul></section>`;
}

export function peopleAt(d,r,expanded=false){
  const town=(r.siteTheme??d.levels?.[r.level]?.location?.theme??d.settings.theme)==='settlement';
  if(town&&townCentres.has(r.purpose))return '';
  const family=d.households?.find(f=>f.sites.includes(r.id));
  const faction=d.factions.find(f=>f.id===r.factionId);
  const occupants=(family?.members??faction?.members??[]).filter(m=>m.room===r.id);
  if(!family&&!occupants.length)return '';
  const link=id=>{
    const room=d.rooms.find(q=>q.id===id);
    return !expanded&&room&&id!==r.id?`<button data-room="${h(id)}">#${room.number}</button>`:'';
  };
  if(town&&farmland.has(r.purpose)){
    if(!family)return '';
    const home=d.rooms.find(q=>q.id===family.sites[0]);
    return `<section class="da-key-section df-property"><h3>Land ownership</h3><p>${h(family.surname)} household · ${h(home?.name??'')}${home?' '+link(home.id):''}</p></section>`;
  }
  const land=family?.sites.map(id=>d.rooms.find(q=>q.id===id)).filter(q=>farmland.has(q?.purpose))??[];
  const people=family?residentIndex(d):[];
  const property=people.find(p=>p.property?.room===r)?.property;
  return propertyRoster(property,expanded)+`<section class="da-key-section df-occupants"><h3>${family?h(family.surname)+' household · '+family.members.length+' members':'Local contacts'}</h3>
    ${family?`<p>${h(r.district??d.name)} · ${h(family.lineage)}</p><p>${h(family.pressure)}</p>`:''}
    ${land.length?`<p>Owns ${land.map(q=>h(q.name)+' '+link(q.id)).join(', ')}</p>`:''}
    ${occupants.map(m=>person(workingDossier(people.find(p=>p.m===m)??{m}),link,expanded)).join('')}</section>`;
}

export function factionNotes(f){
  if(!f.seat)return '';
  return `<p><strong>${h(f.role)} · ${h(f.leader)}</strong> · ${h(f.site)}</p>
    <p>${h(f.voice)}</p><h3>What they know</h3><p>${h(f.secret)} ${h(f.origin)}</p>
    <p>${h(f.connection)} ${h(f.stake)}</p>
    <h3>${f.rival?'Rival · '+h(f.rival):'Local pressure'}</h3>
    <p>${h(f.tension)}</p><p><strong>Next move</strong> · ${h(f.move)}</p>`;
}

export function factionPanel(d){
  const rooms=new Map(d.rooms.map(r=>[r.id,r]));
  const link=id=>{const r=rooms.get(id);return r?`<button data-room="${h(id)}">#${r.number} · ${h(r.name)}</button>`:'';};
  const families=d.households??[];
  const count=families.reduce((n,f)=>n+f.members.length,0);
  const workers=residentIndex(d).filter(p=>p.job);
  const roster=members=>members.map(m=>{
    const worker=workers.find(p=>p.m.name===m.name&&p.m.room===m.room);
    return `<li>${link(m.room)}${person(worker?workingDossier(worker):m,link)}</li>`;
  }).join('');
  return `<div class="da-panel-heading"><div class="da-eyebrow">People &amp; politics</div><h2>Factions &amp; territory</h2>
    <p>${d.factions.length} factions${count?' · '+families.length+' households · '+count+' named residents':''}</p>
    ${d.storyKey!==storyKey(d)?'<p>Refresh history to update local ties and territory.</p><button data-action="refresh-story">Refresh history &amp; factions</button>':''}</div>
    ${families.length?`<details class="da-faction df-people"><summary>Household register · ${families.length} families</summary>
    ${families.map(f=>`<details><summary>${h(f.surname)} · ${h(f.lineage)} · ${f.members.length} residents</summary>
    <p>Originally from ${h(f.origin)} · ${f.generation} ${f.generation===1?'generation':'generations'} here. ${h(f.pressure)}</p><ul>${roster(f.members)}</ul></details>`).join('')}</details>`:''}
    ${d.factions.length?d.factions.map(f=>`<article class="da-faction df-people"><div class="da-eyebrow">${h(f.site??f.leader)} · Morale ${f.morale}/5</div>
      <h2>${h(f.name)}</h2><p>${h(f.goal)}</p>${link(f.seat)}
      ${factionNotes(f)}<h3>At the negotiating table</h3><p>${h(f.bargain)}</p>
      ${f.members?`<details><summary>Contacts · ${f.members.length}</summary><ul>${roster(f.members)}</ul></details>`:''}
      <details><summary>Territory · ${f.territory.filter(id=>rooms.has(id)).length} rooms</summary><div class="da-territory">${f.territory.map(link).join(' ')}</div></details></article>`).join(''):'<p>Rival factions were disabled for this map.</p>'}`;
}
