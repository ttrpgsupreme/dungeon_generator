import {escapeHTML as h} from '../core/random.js';
import {businesses,catalogue} from '../content/pf2e-market.js';
import {coins,merchants,quote,shopFor,stockValue,suggestedLevel,terms} from '../world/market.js';
import {portrait} from './portraits.js';

function serviceList(r){
  const list=businesses[r.purpose].services;
  if(!list.length)return '';
  return `<h3>Services</h3><dl class="df-services">${list.map(([label,cost])=>
    `<div><dt>${h(label)}</dt><dd>${cost?coins(cost):'GM quote'}</dd></div>`).join('')}</dl>`;
}

function stockRow(d,r,line){
  const item=catalogue[line.id],sale=quote(d,r,line);
  return `<div class="df-stock-row">
    <div><strong>${h(item.name)}</strong><small>Level ${item.level} · ${item.rarity}${line.access?' · '+h(line.access):''}</small></div>
    <div>${line.qty||'Sold out'}<small>${line.sold} sold</small></div>
    <div class="df-price">${coins(sale.cp)}<small>${h(sale.reason)}</small></div>
    <button data-deal="sell" data-item-id="${item.id}" aria-label="Sell one ${h(item.name)}" ${line.qty?'':'disabled'}>Sell 1</button>
    <details><summary>Edit</summary><form data-market="edit">
      <input type="hidden" name="id" value="${item.id}">
      <label>On hand<input name="qty" type="number" min="0" max="99" required value="${line.qty}"></label>
      <label>Price in cp<input name="price" type="number" min="1" max="10000000" placeholder="Auto" value="${line.price??''}"></label>
      <button>Apply</button>
      <small>Base ${coins(item.base)} · Initial ${line.initial} · Restock to ${line.target}. Changing quantity sets the new target. Clear price to use automatic pricing.</small>
    </form></details></div>`;
}

function inventory(d,r,s){
  const m=d.world.pf2e;
  const options=businesses[r.purpose].items.map(id=>catalogue[id]).filter(i=>i.level<=m.level&&!s.lines.some(l=>l.id===i.id));
  const interval=terms(d,r).local?2:3;
  return `<dl class="df-accounts">
    <div><dt>Cash on hand</dt><dd>${coins(s.cash)}</dd></div>
    <div><dt>Stock at base price</dt><dd>${coins(stockValue(s))}</dd></div>
    <div><dt>Stock budget</dt><dd>${coins(s.budget)}</dd></div>
    </dl>
    <div class="df-market-heading"><h3>Inventory</h3><button data-deal="pricing" aria-pressed="${m.local}">Local prices · ${m.local?'On':'Off'}</button></div>
    <div class="df-stock"><div class="df-stock-row df-stock-head"><span>Item</span><span>Stock</span><span>Unit price</span></div>${s.lines.map(l=>stockRow(d,r,l)).join('')}</div>
    ${options.length?`<details class="df-new-stock"><summary>+ Add catalogue item</summary>
      <form data-market="add"><label>Available stock<select name="id">${options.map(i=>
        `<option value="${i.id}">${h(i.name)} · ${coins(i.base)} · ${i.rarity} ${i.level}</option>`).join('')}</select></label>
      <label>Quantity<input type="number" name="qty" min="1" max="99" required value="1"></label>
      <label>Access note<input name="access" maxlength="150" placeholder="Required for uncommon or rare"></label><button>Add stock</button></form></details>`:''}
    <form data-market="restock"><label>Days elapsed<input name="days" type="number" min="1" max="365" required value="${interval}"></label>
    <button>Restock</button><small>Shop day ${s.day} · One unit per listing every ${interval} days, up to target and budget.</small></form>`;
}

function shopDetails(d,q){
  const r=q.room,s=shopFor(d,r),t=terms(d,r);
  const contact=(p,label)=>`<button data-contact="${p.id}">${portrait({...p.m,role:p.job??p.m.role})}<span>${h(p.m.name)}<small>${h(label)}</small></span></button>`;
  return `<div class="df-market-heading"><div><div class="da-eyebrow">${h(r.purpose)} · ${h(t.wealth)}${t.local?' · Local industry':''}</div>
    <h2>${h(r.name)}</h2></div><button data-room="${h(r.id)}">Room ${r.number} ↗</button></div>
    <div class="df-shopkeepers">${contact(q.principal,'Owner · '+q.principal.m.role)}${q.staff.map(p=>contact(p,p.job)).join('')}</div>
    ${s?inventory(d,r,s):d.world.pf2e?'<button data-deal="setup">Update business list</button>':''}
    ${serviceList(r)}
    ${q.customers.length?`<h3>Regular customers</h3><div class="df-shopkeepers">${q.customers.map(p=>contact(p,p.job??p.m.role)).join('')}</div>`:''}`;
}

export function businessPanel(d,state){
  const list=merchants(d),market=d.world.pf2e;
  if(!list.length)return '<h2>Businesses</h2><p>No staffed shops on this map. Generate a settlement or refresh its history after adding shops.</p>';
  const chosen=list.find(q=>q.room.entityId===state.key)??list.find(q=>q.room.purpose==='Smithy')??list[0];
  state.key=chosen.room.entityId;
  const setup=`<form data-market="setup">
      <label>Settlement level<select name="level">${[0,1,2,3,4,5].map(n=>`<option ${n===suggestedLevel(d)?'selected':''}>${n}</option>`).join('')}</select></label>
      <label><input type="checkbox" name="local"> Local prices</label>
      <button class="da-primary">Create PF2e market</button>
      <small>Generate stock for all businesses. The starter catalogue covers levels 0–5. Local prices adjust goods for prosperity and industry.</small>
    </form>`;
  return `<section class="df-businesses">
    <div class="df-market-heading"><div><div class="da-eyebrow">Pathfinder 2e · ${h(d.name)}</div>
    <h2>Businesses</h2></div><span>${list.length} shops${market?' · Level '+market.level:''}</span></div>
    ${market?'':setup}
    <div class="df-market-grid"><nav aria-label="Business directory">${list.map(q=>`<button data-shop="${q.room.entityId}" aria-pressed="${q===chosen}">
      ${portrait(q.principal.m)}<span>${h(q.room.name)}<small>${h(q.principal.m.name)}</small></span></button>`).join('')}</nav>
    <article>${shopDetails(d,chosen)}</article>
    </div></section>`;
}

export function marketJournal(d,r){
  const s=shopFor(d,r);
  if(!s||!merchants(d).some(q=>q.room.id===r.id))return '';
  const rows=s.lines.map(l=>`<li>${h(catalogue[l.id].name)} · ${l.qty} in stock · ${coins(quote(d,r,l).cp)} each${l.access?' · '+h(l.access):''}</li>`).join('');
  return `<h3>PF2e inventory</h3><p>Cash on hand · ${coins(s.cash)}</p><ul>${rows}</ul>${serviceList(r)}`;
}
