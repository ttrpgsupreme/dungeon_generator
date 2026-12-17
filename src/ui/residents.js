import {escapeHTML as h} from '../core/random.js';
import {storyKey} from '../core/chronicle.js';
import {residentGroups,residentIndex} from '../world/residents.js';
import {person} from './society.js';
import {relationships} from '../world/network.js';
import {residentMap} from './resident-map.js';
import {portrait} from './portraits.js';
import {workingDossier} from '../world/properties.js';

function node(p,caption){
  return `<button data-resident="${p.id}"><small>${h(caption)}</small><strong>${h(p.m.name)}</strong></button>`;
}

export function residentCard(p,people){
  const {m,room,family,factions,ties}=p;
  const location=(r,label)=>r?`<button data-room="${h(r.id)}">${label} #${r.number} · ${h(r.name)} ↗</button>`:'';
  const property=p.property,contacts=[];
  if(p.job)contacts.push(node(p.work.principal,p.work.public?'Supervisor':'Employer'));
  if(p.tenancy)contacts.push(node(p.tenancy.principal,'Landlord'));
  if(property){
    for(const worker of property.staff)contacts.push(node(worker,worker.job));
    for(const tenant of property.tenants)contacts.push(node(tenant,'Tenant'));
    for(const buyer of property.customers)contacts.push(node(buyer,'Regular customer'));
  }
  const links=new Map(ties);
  for(const other of people){
    if(other===p||links.has(other))continue;
    if(family&&other.family===family)links.set(other,'Same household');
    else if(room&&other.room===room)links.set(other,'Same location');
  }
  const factionLinks=factions.map(f=>{
    const peers=people.filter(other=>other!==p&&other.factions.includes(f));
    const title=(m.name===f.leader&&m.room===f.seat?'Leads':'Member of')+' · '+f.name;
    return peers.length?`<details><summary>${h(title)} (${peers.length} others)</summary>
      <div class="df-peers">${peers.map(q=>node(q,q.m.name===f.leader&&q.m.room===f.seat?'Leader':q.m.role)).join('')}</div></details>`:`<p>${h(title)}</p>`;
  }).join('');
  return `<div class="da-eyebrow">Resident details</div>
    <div class="df-root-person">${portrait({...m,role:p.job??m.role})}<h3>${h(m.name)}</h3>${h([p.job??m.role,m.dossier?.age,m.dossier?.lineage].filter(Boolean).join(' · '))}
      ${location(property?.room??p.work?.room,property?property.public?'In charge of':'Owns':'Works at')}
      ${p.home!==property?.room?location(p.home,p.tenancy?'Rents at':'Lives at'):''}
      ${room!==p.work?.room&&room!==property?.room&&room!==p.home?location(room,'Based at'):''}
      ${location(p.customerOf?.room,'Customer at')}</div>
    ${contacts.length?`<div class="df-branches">${contacts.join('')}</div>`:''}
    ${links.size?`<div class="df-branches">${Array.from(links,([q,label])=>node(q,label)).join('')}</div>`:''}
    ${family?`<h3>${h(family.surname)} household</h3><p>${h(family.pressure??'')}</p>`:''}
    ${factionLinks}
    ${!links.size&&!factions.length&&!contacts.length?'<p>No other connections recorded.</p>':''}
    ${m.dossier?`<details class="df-dossier"><summary>Personal details &amp; GM notes</summary>${person({...workingDossier(p),relatives:[]},undefined,true)}</details>`:''}`;
}



export function mountResidents(panel,d,personId){
  const people=residentIndex(d),edges=relationships(people);
  const couples=edges.filter(e=>e.type==='partner').length;
  const stale=d.storyKey!==storyKey(d)?'<button data-action="refresh-story">Refresh history &amp; factions</button>':'';
  if(!people.length){
    panel.innerHTML=`<h2>Residents</h2><p>No named residents are recorded here. Generate a town or enable rival factions for local contacts.</p>${stale}`;
    return;
  }
  panel.innerHTML=`<section class="df-residents">
    <div class="df-network-top">
      <button data-net="list" aria-label="Toggle directory" title="Toggle directory">☰</button>
      <div><h2>Residents</h2><small>${h(d.name)} · ${people.length} people${d.households?.length?' · '+d.households.length+' households · '+couples+' couples':''}</small></div>
      <input type="search" aria-label="Search residents" placeholder="Find a name, role or room">
      <label>Group by <select aria-label="Group residents by"><option value="family">Household</option>
        <option value="faction">Faction</option><option value="room">Room</option><option value="work">Workplace</option></select></label>
      <button data-net="all">All residents</button>${stale}
    </div>
    <div class="df-network-side">
      <div class="df-directory">
        <label>Sort by <select aria-label="Sort residents by">${d.households?.length?'<option value="family">Family role</option>':''}<option value="name">Name</option>
        <option value="links">Most ties</option><option value="age">Oldest first</option><option value="role">Occupation</option></select></label>
        <div class="df-roster"></div>
      </div>
      <div class="df-inspect-person" hidden>
        <button data-net="back">← Directory</button>
        <button data-net="local">Isolate ties</button>
        <button data-net="tree">Family tree</button>
        <article class="df-resident-card" aria-live="polite"></article>
      </div>
    </div>
    <div class="df-network-stage">
      <svg class="df-network" tabindex="0" aria-label="Relationship map. Drag or use arrows to pan. Scroll or press plus and minus to zoom. Press 0 to fit."></svg>
      <div class="df-map-hint">Drag to pan · Scroll to zoom · Select a portrait or group</div>
      <div class="df-map-peek" hidden></div>
    </div>
    <div class="df-network-bottom">
      <div class="df-link-types">${[['kin','Family'],['partner','Partners'],['faction','Faction'],['work','Work'],['rent','Tenancy']].map(([key,name])=>
        `<button data-edge="${key}" aria-pressed="true"><span></span>${name}</button>`).join('')}</div>
      <div><button data-net="out" aria-label="Zoom out">−</button><output></output><button data-net="in" aria-label="Zoom in">+</button>
      <button data-net="fit">Fit</button></div>
    </div></section>`;
  const view=panel.querySelector('.df-residents'),get=s=>view.querySelector(s);
  const list=get('.df-roster'),directory=get('.df-directory'),inspect=get('.df-inspect-person'),
    card=get('article'),search=get('input'),mode=get('.df-network-top select'),sort=get('.df-directory select');
  const enabled=new Set(Array.from(view.querySelectorAll('[data-edge][aria-pressed=true]'),b=>b.dataset.edge));
  const degree=new Map(people.map(p=>[p,0]));
  for(const e of edges)for(const p of [e.a,e.b])degree.set(p,degree.get(p)+1);
  const map=residentMap(get('.df-network'),id=>focus(people[id]));
  let active,local=false,tree=false,groups;
  const familyOrder=p=>p.family?.members.indexOf(p.m)??0;
  const compare={
    family:(a,b)=>familyOrder(a)-familyOrder(b),
    name:(a,b)=>a.m.name.localeCompare(b.m.name),
    links:(a,b)=>degree.get(b)-degree.get(a),
    age:(a,b)=>(b.m.dossier?.age??0)-(a.m.dossier?.age??0),
    role:(a,b)=>String(a.job??a.m.role).localeCompare(String(b.job??b.m.role))
  };
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      observer.unobserve(target);
      const p=people[Number(target.dataset.face)];
      target.outerHTML=portrait({...p.m,role:p.job??p.m.role});
    }
  },{root:view,rootMargin:'120px'});
  function roster(){
    observer.disconnect();
    list.innerHTML=groups.map((g,i)=>`<button class="df-group-heading" data-group="${i}">${h(g.label)} · ${g.members.length}</button>${g.members.map(p=>
      `<button data-resident="${p.id}"><i class="df-face" data-face="${p.id}"></i><span><strong>${h(p.m.name)}</strong><small>${h([p.job??p.m.role,p.m.dossier?.lineage,p.m.dossier?.age].filter(Boolean).join(' · '))}</small></span><small title="Connections">${degree.get(p)}</small></button>`).join('')}`).join('')||'<p>No matching residents.</p>';
    for(const face of list.querySelectorAll('[data-face]'))observer.observe(face);
  }
  function render(searchOnly=false){
    let scope=people;
    if(tree&&active)scope=people.filter(p=>p.family===active.family);
    else if(local&&active){
      const near=new Set([active]);
      for(const {a,b,type} of edges)if(enabled.has(type)&&(a===active||b===active)){near.add(a);near.add(b);}
      scope=[...near];
    }
    const previous=groups;
    groups=residentGroups(scope,mode.value,search.value);
    for(const g of groups)g.members.sort(compare[sort.value]);
    if(sort.value!=='name')groups.sort((a,b)=>compare[sort.value](a.members[0],b.members[0]));
    if(searchOnly===true&&previous&&previous.length===groups.length&&groups.every((g,i)=>
      g.label===previous[i].label&&g.members.length===previous[i].members.length&&g.members.every((p,j)=>previous[i].members[j]===p)))return;
    roster();
    map.draw(groups,edges,local?active:null,tree?'tree':mode.value,sort.value==='family');
    map.select(active,enabled);
    get('.df-map-hint').textContent=!groups.length?'No matches. Clear the search to see everyone.':tree?'Roles are relative to the household head':local?'':'Drag to pan · Scroll to zoom · Select a portrait or group';
    get('[data-net=tree]').textContent=tree?'Show town':'Family tree';
    view.classList.toggle('is-tree',tree);
    get('[data-net=local]').textContent=local?'Show town':'Isolate ties';
  }
  function focus(p){
    const reset=tree||local||!!search.value&&p;
    if(!p?.family)tree=false;
    active=p;
    if(!p)local=false;
    if(reset){search.value='';render();}
    directory.hidden=!!p;inspect.hidden=!p;
    if(p){
      view.classList.remove('is-wide');
      get('[data-net=tree]').hidden=!p.family;
      card.innerHTML=residentCard(p,people);
      get('.df-network-side').scrollTop=0;
      if(!local&&!tree)map.show(p);
    }
    map.select(p,enabled);
  }
  function all(){
    search.value='';tree=false;local=false;focus(null);render();
  }
  search.addEventListener('input',()=>{
    const unchangedView=!tree&&!local&&!view.classList.contains('is-wide');
    tree=false;local=false;focus(null);view.classList.remove('is-wide');render(unchangedView);
  });
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&groups.length)focus(groups[0].members[0]);
  });
  mode.addEventListener('change',()=>{tree=false;local=false;render();});
  sort.addEventListener('change',render);
  view.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    const {resident,group,edge,net}=b.dataset;
    if(resident!==undefined)return focus(people[Number(resident)]);
    if(group!==undefined)return map.group(Number(group));
    if(edge){
      if(enabled.has(edge))enabled.delete(edge);else enabled.add(edge);
      b.setAttribute('aria-pressed',String(enabled.has(edge)));
      if(local)render();else map.select(active,enabled);
    }
    if(net==='list'){view.classList.toggle('is-wide');map.fit();}
    if(net==='all')all();
    if(net==='back')focus(null);
    if(net==='local'){tree=false;local=!local;search.value='';render();}
    if(net==='tree'){local=false;tree=!tree;mode.value='family';search.value='';render();}
    if(net==='fit')map.fit();
    if(net==='in'||net==='out')map.zoom(net==='in'?1.25:.8);
  });
  view.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.stopPropagation();all();}
  });
  render();
  if(people[personId])focus(people[personId]);
  return {view,dispose:()=>observer.disconnect()};
}
