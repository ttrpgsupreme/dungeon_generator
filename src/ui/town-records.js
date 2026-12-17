import {escapeHTML as h} from '../core/random.js';
import {choices,options} from '../world/town-history.js';

const labels={depth:'Historical depth',age:'Settlement age',turbulence:'Turbulence',magic:'Supernatural influence',
  politics:'Political complexity',continuity:'Historical continuity',tone:'Rumour tone',hooks:'Adventure hooks',
  falsehood:'False rumours',regional:'Regional events',stories:'Connected storylines'};
export function historyOptions(d){
  const o=options(d.settings.chronicle);
  const select=k=>'<label>'+labels[k]+'<select name="'+k+'">'+choices[k].map(v=>
    '<option'+(o[k]===v?' selected':'')+'>'+v+'</option>').join('')+'</select></label>';
  const count=(k,label,min,max)=>'<label>'+label+'<input name="'+k+'" type="number" placeholder="Automatic" min="'+min+'" max="'+max+'" value="'+(o[k]||'')+'"></label>';
  return `<form class="df-annal-settings"><h3>Settlement history</h3>
    <div>${['depth','age','turbulence','politics','magic','continuity'].map(select).join('')}${count('events','Dated events · 5–31',5,31)}</div>
    <h3>Rumours</h3><div>${['tone','hooks','falsehood','regional','stories'].map(select).join('')}${count('rumours','Reports · 1–30',1,30)}
    <label>Shared region<input name="region" maxlength="60" value="${h(o.region)}" placeholder="Optional region name"></label></div>
    <p>Use the same region name in neighbouring towns to share a recent event. Each trade remembers its own consequences.</p>
    <p>Leave counts blank for automatic sizing. Rumour changes use the saved history. Changes above the Rumours heading, regional events and storylines rebuild the timeline. Map edits, locked rooms, shop ledgers and profile overrides stay in place.</p>
    <button class="da-primary">Review changes</button></form>`;
}
export function traces(d,r){
  const rows=d.world?.chronicle?.facts.filter(f=>f.space===r.entityId&&f.lie)??[];
  return rows.length?'<h3>Historical traces</h3>'+rows.map(f=>'<p><strong>'+h(f.title)+'</strong> · '+h(f.trace)+'</p>').join(''):'';
}
export function townRecords(d,journal=false){
  const sim=d.world?.chronicle;
  if(!sim)return '';
  const {identity:i,events,arcs,facts,state,region}=sim;
  const reports=d.history.filter(e=>e.section==='rumours');
  const room=id=>{
    const r=d.rooms.find(r=>r.id===id);
    if(!r)return 'Location changed';
    const name='#'+r.number+' '+h(r.name);
    return journal?name:'<button data-room="'+h(id)+'">'+name+'</button>';
  };
  const section=(title,content,open=false)=>journal?'<h2>'+title+'</h2>'+content:
    '<details'+(open?' open':'')+'><summary>'+title+'</summary>'+content+'</details>';
  const level=n=>n<0?'strained':n>1?'strong':'steady';
  const present=events.at(-1);
  return `<div class="df-town-records"><h3>Settlement overview</h3>
    <p>${h(d.name)} began as ${h(i.origin)} ${h(i.years)} years ago. ${h(i.trade)} supports ${h(i.population)} people. ${h(i.government)} governs the settlement.</p>
    <small>${h(i.terrain)} · ${h(i.culture)} · ${h(i.prosperity)} · ${h(i.security)}</small>
    <p>Supplies ${level(state.supply)} · Trust ${level(state.trust)} · Outside trade ${level(state.access)}</p>
    ${options(d.settings.chronicle).regional==='On'?'<p>'+h(region)+' · '+h(i.relations)+'</p>':''}
    ${section('Current affairs','<p>'+h(present.text)+'</p>'+arcs.map(a=>facts.find(f=>f.id===a.fact)).map(f=>'<p>'+room(f.room)+' '+h(f.trace)+'</p>').join(''),true)}
    ${section('Active storylines · '+arcs.length,arcs.map(a=>{
      const f=facts.find(f=>f.id===a.fact),e=events.find(e=>e.id===f.event);
      return `<article><h3>${h(f.title)}</h3>${room(f.room)}<p>${h(f.source.name)} · ${h(f.rival.name)} (${h(f.rival.tie||'Keeper')})</p>
        <p>${h(e.text)} ${h(f.truth)}</p><p>${h(a.stake)}</p><p><strong>Next move</strong> · ${h(f.next)}</p>
        <p>${h(a.deadline)}, ${h(a.outcome)}</p>${reports.filter(t=>t.fact===f.id).map(t=>'<blockquote>'+h(t.event)+'</blockquote>').join('')}</article>`;
    }).join('')||'<p>No active disputes.</p>',true)}
    ${section('Historical locations',facts.filter(f=>f.lie).map(f=>'<p>'+room(f.room)+' '+h(f.trace)+'</p>').join(''))}
    ${section('Public rumours',reports.map(t=>'<p><strong>'+h(t.speaker)+'</strong> '+h(t.event)+'</p>').join(''))}
    ${section('GM secrets',reports.map(t=>'<p><strong>'+h(t.era)+' · '+h(t.accuracy)+'</strong> '+h(t.answer)+' '+h(t.evidence)+'</p>').join(''))}
    ${section('NPC knowledge',reports.map(t=>{
      const f=facts.find(f=>f.id===t.fact),p=f?.source.id===t.person?f.source:f?.rival;
      return '<p><strong>'+h(t.speaker)+'</strong> · '+h(t.bias)+' · '+h(t.era)+'<br>'+h(p?.interest||'')+' '+h(t.event)+'</p>';
    }).join(''))}</div>`;
}
