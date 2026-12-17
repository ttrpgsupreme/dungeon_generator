import {THEMES,CONDITIONS,PALETTES} from '../content/themes.js';
import {propertyRooms,selectedBuildings} from '../core/town-sites.js';
import {forms,layoutHint} from '../content/forms.js';
import {escapeHTML as h,clone} from '../core/random.js';
import {skyline} from './skyline.js';

import {groups,environments} from '../content/catalog.js';
const paths={
  locations:'M3 20h18M5 20V9h14v11M3 9l9-6 9 6M10 20v-6a2 2 0 0 1 4 0v6',
  terrain:'M2 19 9 6l4 8 3-5 6 10ZM6 12l3 1 2-2M16 4h.1',
  layout:'M3 3h7v7H3zM14 14h7v7h-7zM7 10v7h7M14 6h6v5',
  features:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
  presets:'M6 3h12v18l-6-4-6 4Z',
  edit:'m4 16-1 5 5-1L21 7l-4-4ZM14 6l4 4',
  style:'M12 3a9 9 0 1 0 0 18c4 0-1-6 4-6h2c6 0 3-12-6-12ZM7 11h.1M10 7h.1M15 8h.1M7 15h.1',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  settings:'M3 7h5m4 0h9M3 17h9m4 0h5M8 4h4v6H8zM12 14h4v6h-4z',
  shuffle:'M3 6h3c6 0 6 12 12 12h3M3 18h3c2 0 3-1 4-3M14 9c1-2 2-3 4-3h3m-3-3 3 3-3 3m0 6 3 3-3 3',
  copy:'M8 8h12v13H8zM4 15V3h12',close:'M5 5l14 14M19 5 5 19'
};
export const mark=id=>`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
const panels={locations:'Locations',layout:'Layout',features:'Features',presets:'Presets'};
export const rail=icon=>`<nav class="df-rail" aria-label="Design tools">
 ${Object.entries(panels).map(([id,name])=>`<button data-library="${id}">${mark(id)}${name}</button>`).join('')}
 ${Object.entries({chronicle:'History',residents:'Residents',businesses:'Businesses',factions:'Factions'}).map(([id,label])=>`<button data-tab="${id}">${icon[id]}${label}</button>`).join('')}
</nav>
<aside class="df-library"><div class="df-lib-head"><h2>Locations</h2><button data-close-drawer aria-label="Close library">${mark('close')}</button></div>
<label class="df-search">${mark('search')}<input type="search" aria-label="Filter library" placeholder="Search locations…"></label>
<div class="df-groups"></div><div class="df-results"></div></aside>`;

const recipes=[
  ['Silent abbey','monastery','abandoned',12,'simple'],
  ['The flooded vaults','crypt','flooded',24,'branching'],
  ['Among the spores','cavern','overgrown',18,'labyrinth'],
  ['The frozen descent','glacier','nesting',16,'branching'],
  ['Beyond the walls','castle','ruined',32,'labyrinth'],
  ['The gilded maw','dragon','abandoned',10,'simple']
];

export function library(root,listen,update,notify,storageKey){
  const el=root.querySelector('.df-library'),field=el.querySelector('input'),list=el.querySelector('.df-results'),filters=el.querySelector('.df-groups');
  const form=()=>root.querySelector('.da-config');
  const key=storageKey+':presets';
  let saved=[],current='locations',group='';
  try{
    const raw=JSON.parse(localStorage.getItem(key)??'[]');
    if(Array.isArray(raw))saved=raw.filter(v=>v&&typeof v.name==='string'&&Object.hasOwn(THEMES,v.settings?.theme)).slice(0,20);
  }catch{/* Presets are optional. */}
  function filter(){
    const term=field.value.trim().toLowerCase();
    let count=0;
    for(const b of list.querySelectorAll('[data-pick]')){
      b.hidden=!(b.textContent.toLowerCase().includes(term)&&(!group||(groups[group]??environments[group]).has(b.dataset.pick)));
      if(!b.hidden)count++;
    }
    list.querySelector('.df-empty').hidden=!!count;
  }
  function sync(){
    const f=form();
    if(!f)return;
    const s=f.elements;
    for(const row of list.querySelectorAll('[data-pick]')){
      const id=row.dataset.pick;
      const active=current==='locations'?id===s.theme.value:current==='layout'?id===s.planForm.value:
        current==='features'?id===s.condition.value:false;
      row.setAttribute('aria-pressed',String(active));
    }
    const seed=f.querySelector('[data-seed-lock]');
    seed.setAttribute('aria-pressed',String(root.dataset.seedLocked==='true'));
    f.querySelector('[data-action="new-seed"] span').textContent=root.dataset.seedLocked==='true'?'Build from seed':'Generate';
    f.querySelector('.df-density').textContent=s.density.value+'%';
  }
  function render(){
    const f=form(),id=f.elements.theme.value;
    el.querySelector('h2').textContent=panels[current];
    field.placeholder='Search '+panels[current].toLowerCase()+'…';
    filters.innerHTML=current==='locations'?'<select aria-label="Filter by environment or location type"><option value="">All locations</option>'+[['Environment',environments],['Location type',groups]].map(([label,set])=>`<optgroup label="${label}">${Object.keys(set).map(g=>`<option ${g===group?'selected':''}>${g}</option>`).join('')}</optgroup>`).join('')+'</select>':'';
    const rows=[];
    const add=(value,title,caption,theme,art)=>rows.push(`<button data-pick="${h(value)}" ${current==='layout'?`title="${h(caption)}"`:''}><span class="df-art" data-scene="${theme??''}">${art??skyline(theme)}</span><span>${h(title)}<small>${h(caption)}</small></span></button>`);
    if(current==='locations'){
      add('settlement','Towns & cities','Hamlets, villages and small cities','settlement');
      for(const [theme,t] of Object.entries(THEMES))if(theme!=='settlement')add(theme,t.name,t.group,theme);
    }
    if(current==='layout'){
      add('auto','Vary with seed',layoutHint(id,'auto'),id,skyline(id,'layout','auto'));
      for(const [title] of forms[id])add(title,title,layoutHint(id,title),id,skyline(id,'layout',title));
    }
    if(current==='features')for(const [value,c] of Object.entries(CONDITIONS))add(value,c.name,c.group,null,skyline(id,'feature',value));
    if(current==='presets'){
      for(const [i,v] of saved.entries())add('saved-'+i,v.name,'Saved · '+v.settings.rooms+' rooms',v.settings.theme);
      for(const [i,[title,theme,condition,n]] of recipes.entries())add(String(i),title,CONDITIONS[condition].name+' · '+n+' rooms',theme);
    }
    list.innerHTML=(current==='presets'?'<button class="df-save-preset">+ Save current settings</button>':'')+rows.join('')+'<p class="df-empty" hidden>No matches. Try a different search.</p>';
    list.scrollTop=0;filter();sync();
    root.querySelectorAll('[data-library]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.library===current)));
  }
  function open(id){
    current=id;field.value='';group='';render();
  }
  listen(field,'input',filter);
  listen(filters,'change',e=>{group=e.target.value;filter();});
  listen(el,'click',e=>{
    const b=e.target.closest('button');if(!b)return;

    const f=form(),s=f.elements;
    if(b.matches('.df-save-preset')){
      if(!f.reportValidity())return;
      const data=new FormData(f),settings=Object.fromEntries(data);
      settings.townSites=data.getAll('townSites');
      for(const field of ['locks','secrets','clues','factions'])settings[field]=s[field].checked;
      const next=[{name:THEMES[s.theme.value].name+' · '+CONDITIONS[s.condition.value].name,settings},...saved].slice(0,20);
      try{localStorage.setItem(key,JSON.stringify(next));saved=next;open('presets');notify('Preset saved on this device.');}
      catch{notify('Could not save this preset.',true);}
      return;
    }
    if(!b.hasAttribute('data-pick'))return;
    const id=b.dataset.pick;

    if(current==='locations'){
      s.theme.value=id;
      if(id==='inn'&&group==='Underground')s.innSetting.value='caves';
      if(id==='inn'&&group==='Above ground'&&s.innSetting.value==='caves')s.innSetting.value='fields';
      if(id==='settlement'&&group==='Underground')s.landscape.value='caves';
      if(id==='settlement'&&group==='Above ground'&&s.landscape.value==='caves')s.landscape.value='fields';
    }
    if(current==='layout')s.planForm.value=id;
    if(current==='features')s.condition.value=id;
    if(current==='presets'){
      const [,theme,condition,rooms,complexity]=recipes[Number(id)]??[];
      const values=theme?{theme,condition,rooms,complexity,levels:1,planForm:'auto'}:saved[Number(id.slice(6))].settings;
      if(values.theme==='brewery')values.theme='cellars';
      s.theme.value=values.theme;update();
      const buildings=selectedBuildings(values.townSites);
      for(const field of f.querySelectorAll('[name=townSites]')){
        field.checked=buildings.includes(field.value);
        s.namedItem('rooms-'+field.value).value=propertyRooms(field.value);
      }
      s.castleWalls.value='nested';
      for(const [name,v] of Object.entries(values)){
        if(name==='townSites')continue;
        const input=s.namedItem(name);
        if(input?.type==='checkbox')input.checked=v;
        else if(input&&name!=='seed')input.value=v;
      }
    }
    update();sync();
    root.classList.remove('df-browse');root.classList.add('da-side-open');
    if(current==='features'){s.condition.closest('details').open=true;s.condition.scrollIntoView({block:'nearest'});}
    else f.querySelector('.da-settings-scroll').scrollTop=0;
    notify('Settings updated. Generate to build a new map.');
  });
  return {open,sync,refresh(){if(current==='layout')render();else sync();}};
}

// Keep full snapshots in memory, including manual edits and GM notes.
// A thumbnail is taken from the rendered map, never a second generation.
export function variations(root,listen,restore){
  const tray=root.querySelector('.df-tray'),strip=tray.querySelector('.df-strip');
  const entries=[];
  let active;
  function capture(d,canvas){
    if(!active||active.model.id!==d.id||active.model.seed!==d.seed||active.model.settings.theme!==d.settings.theme){
      active={model:null,preview:document.createElement('canvas')};
      entries.unshift(active);
      if(entries.length>6)entries.pop();
    }
    active.model=clone(d);
    const c=active.preview;c.width=224;c.height=136;
    const s=Math.min(c.width/canvas.width,c.height/canvas.height);
    const w=canvas.width*s,height=canvas.height*s;
    const ctx=c.getContext('2d');ctx.fillStyle=PALETTES[d.settings.palette].paper;ctx.fillRect(0,0,c.width,c.height);
    ctx.drawImage(canvas,(c.width-w)/2,(c.height-height)/2,w,height);
    strip.replaceChildren();
    for(const [i,entry] of entries.entries()){
      const b=document.createElement('button');
      b.dataset.variation=i;b.title=entry.model.name+' · '+entry.model.seed;
      b.setAttribute('aria-pressed',String(entry===active));b.setAttribute('aria-label',b.title);
      b.append(entry.preview);strip.append(b);
    }
    tray.querySelector('output').textContent=entries.length;
  }
  listen(strip,'click',event=>{
    const b=event.target.closest('button');if(!b||root.classList.contains('da-busy'))return;
    const item=entries[Number(b.dataset.variation)];
    if(item===active)return;
    active=item;restore(clone(item.model));
  });
  return {capture,fresh(){active=null;}};
}
