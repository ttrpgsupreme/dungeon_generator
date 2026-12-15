import {escapeHTML as h} from '../core/random.js';
import {storyKey} from '../core/chronicle.js';

const sections={timeline:'Timeline',rumours:'Rumours'};
export function chroniclePanel(d,current){
  const legacy=!d.history.some(e=>e.section);
  if(legacy)current='timeline';
  const records=d.history.filter(e=>(e.section??'timeline')===current);
  const changed=d.storyKey!==storyKey(d);
  return `<header class="da-panel-heading"><div class="da-eyebrow">Site history</div><h2>${h(d.name)}</h2></header>
    <nav class="df-history-tabs" aria-label="History sections">${Object.entries(sections).map(([key,name])=>
      `<button data-story="${key}" aria-pressed="${key===current}" ${legacy&&key!=='timeline'?'disabled':''}>${name}</button>`).join('')}</nav>
    <div class="df-history-actions">
    ${legacy?'<p>Refresh this saved history to build a timeline and rumours.</p>':changed?'<p>The map has changed. Refresh to include your edits.</p>':''}
    <button data-action="refresh-story">Refresh history</button>
    <button data-action="roll-story">New rumours</button>
    <button data-action="roll-past" title="Rewrite the past and local rumours">New timeline</button></div>
    <div class="${current==='timeline'?'da-timeline':'df-story-list'}">${records.map(e=>{
      const [date,...title]=e.era.split(' · ');
      return `<article>${current==='timeline'&&title.length?`<div class="da-eyebrow">${h(date)}</div><h3>${h(title.join(' · '))}</h3>`:`<h3>${h(e.era)}</h3>`}
      ${e.speaker?`<small>${h(e.speaker)}</small>`:""}<p>${h(e.event)}</p>${e.answer?`<details><summary>GM truth &amp; evidence</summary><p>${h(e.answer)}</p><p>${h(e.evidence??"")}</p></details>`:''}
      ${d.rooms.filter(r=>Array.isArray(e.roomIds)&&e.roomIds.includes(r.id)).map(r=>`<button data-room="${h(r.id)}">#${r.number} · ${h(r.name)}</button>`).join(' ')}</article>`;
    }).join('')}</div>`;
}
