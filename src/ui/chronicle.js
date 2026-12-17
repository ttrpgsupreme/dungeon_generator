import {fields,profileRows,namedResidents} from '../world/profile.js';
import {escapeHTML as h} from '../core/random.js';
import {storyKey} from '../core/chronicle.js';
import {THEMES} from '../content/themes.js';
import {historyOptions,townRecords} from './town-records.js';

const sections={timeline:'Timeline',rumours:'Rumours'};
export function chroniclePanel(d,current){
  const legacy=!d.history.some(e=>e.section);
  const town=d.settings.theme==='settlement',profile=d.world?.profile;
  if(current==='profile'&&!profile||legacy&&current!=='profile')current='timeline';
  const tabs=profile?{profile:'Settlement profile',...sections}:sections;
  const sim=d.world?.chronicle;
  if(town){
    if(sim)tabs.records='GM notebook';
    tabs.options='History & rumours';
    if(!Object.hasOwn(tabs,current))current='timeline';
  }
  const records=d.history.filter(e=>(e.section??'timeline')===current);
  const journeys=records.filter(e=>e.destination).length;
  const changed=d.storyKey!==storyKey(d);
  return `<header class="da-panel-heading"><div class="da-eyebrow">Site history</div><h2>${h(d.name)}</h2></header>
    <nav class="df-history-tabs" aria-label="History sections">${Object.entries(tabs).map(([key,name])=>
      `<button data-story="${key}" aria-pressed="${key===current}" ${legacy&&key==='rumours'?'disabled':''}>${name}</button>`).join('')}</nav>
    ${town&&!profile?'<button data-action="add-profile">Add settlement profile to this map</button>':''}
    ${current==='profile'?profileEditor(d):current==='options'?historyOptions(d):current==='records'?townRecords(d):`<div class="df-history-actions">
    ${legacy?'<p>Refresh this saved history to build a timeline and rumours.</p>':changed?'<p>The map has changed. Refresh to include your edits.</p>':''}
    <button data-action="refresh-story">Refresh history</button>
    <button data-action="roll-story" ${town&&(changed||!sim)?'disabled title="Refresh history first"':''}>New rumours</button>
    <button data-action="roll-past" title="Rewrite the past and local rumours">New timeline</button></div>
    ${journeys?`<div class="df-rumour-filters"><button data-tales="all" aria-pressed="true">All · ${records.length}</button><button data-tales="road" aria-pressed="false">Adventure seeds · ${journeys}</button><button data-tales="town" aria-pressed="false">In town · ${records.length-journeys}</button></div>`:''}
    <div class="${current==='timeline'?'da-timeline':'df-story-list'}">${records.map(e=>{
      const [date,...title]=e.era.split(' · ');
      const cause=e.cause??sim?.events.find(v=>v.id===e.id)?.parent;
      const prior=sim?.events.find(v=>v.id===cause);
      const destination=Object.hasOwn(THEMES,e.destination)?e.destination:null;
      return `<article data-tale="${destination?'road':'town'}">${destination?`<div class="da-eyebrow">Adventure seed · ${h(THEMES[destination].name)}</div>`:''}${current==='timeline'&&title.length?`<div class="da-eyebrow">${h(date)}</div><h3>${h(title.join(' · '))}</h3>`:`<h3>${h(e.era)}</h3>`}
      ${e.phase||e.type?`<small>${h(e.phase||e.type)} · </small>`:''}${e.speaker?`<small>${h(e.speaker)}</small>`:""}<p>${h(e.event)}</p>${e.answer?`<details><summary>GM truth &amp; evidence</summary>${e.accuracy?`<strong>${h(e.accuracy)} · ${h(e.bias)}</strong>`:''}<p>${h(e.answer)}</p><p>${h(e.evidence??"")}</p></details>`:''}
      ${prior?`<small>From ${h(prior.title)}</small> `:''}
      ${d.rooms.filter(r=>Array.isArray(e.roomIds)&&e.roomIds.includes(r.id)).map(r=>`<button data-room="${h(r.id)}">#${r.number} · ${h(r.name)}</button>`).join(' ')}
      ${destination&&d.rooms.some(r=>r.id===e.roomIds?.[0])?`<button data-plan-site="${h(destination)}" data-start-site="${h(e.roomIds[0])}">Plan ${h(THEMES[destination].name)} ↗</button>`:''}</article>`;
    }).join('')}</div>`}`;
}

function profileEditor(d){
  const {generated,overrides}=d.world.profile;
  const facts=Object.entries(profileRows(d)).filter(([k])=>!Object.values(fields).includes(k));
  return `<form class="df-profile">
    <dl>${facts.map(([key,value])=>`<div><dt>${h(key)}</dt><dd>${h(String(value))}</dd></div>`).join('')}</dl>
    <p>Population includes unnamed residents. Editing this profile leaves the map and households in place.</p>
    <div class="df-profile-fields">${Object.entries(fields).map(([key,label])=>{
      const value=h(String(overrides[key]??generated[key]));
      return `<label>${label}${Object.hasOwn(overrides,key)?' · GM edit':''}
        ${key==='problem'?`<textarea name="problem" rows="3" maxlength="300">${value}</textarea>`:
          `<input name="${key}" ${key==='population'?`type="number" min="${Math.max(1,namedResidents(d))}" max="10000000"`:'maxlength="300"'} value="${value}">`}</label>`;
    }).join('')}</div>
    <p>Reroll keeps GM edits. Clear a field and save to return it to generation.</p>
    <div class="df-history-actions"><button type="submit" value="save">Save profile</button>
    <button type="submit" value="reroll">Reroll unedited fields</button></div></form>`;
}
