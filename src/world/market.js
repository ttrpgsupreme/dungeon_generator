import {rng} from '../core/random.js';
import {catalogue,businesses} from '../content/pf2e-market.js';
import {residentIndex} from './residents.js';

export function coins(cp){
  return [Math.floor(cp/100)+' gp',Math.floor(cp/10)%10+' sp',cp%10+' cp']
    .filter(s=>!s.startsWith('0 ')).join(' ')||'0 cp';
}
export function merchants(d){
  return residentIndex(d).filter(p=>p.property&&!p.property.public&&Object.hasOwn(businesses,p.room.purpose))
    .map(p=>p.property).sort((a,b)=>a.room.name.localeCompare(b.room.name));
}
export const suggestedLevel=d=>d.settings.rooms<12?1:d.settings.rooms<24?2:d.settings.rooms<44?3:5;
export const stockValue=s=>s.lines.reduce((sum,l)=>sum+l.qty*catalogue[l.id].base,0);
export function terms(d,r){
  const p=d.world.profile;
  const wealth=p?.overrides.prosperity??p?.generated.prosperity??'Modest';
  const economy=({Struggling:65,Modest:100,Comfortable:125,Prosperous:160})[wealth];
  const local=businesses[r.purpose].industry===(d.levels[r.level].location??d.settings).trade;
  return {wealth,factor:(Number.isInteger(economy)?economy:100)+(local?20:0),local};
}
function makeShop(d,r,level){
  const rand=rng(d.seed+'/pf2e/stock/'+r.entityId+'/'+r.purpose);
  const {factor,local}=terms(d,r);
  const budget=(25+level*16)*factor;
  const shop={purpose:r.purpose,day:0,cash:Math.floor(budget/3),budget,lines:[]};
  const [staple,...other]=businesses[r.purpose].items;
  const slots=4+level+(local?2:0);
  for(const id of [staple,...rand.shuffle(other)]){
    const item=catalogue[id];
    if(item.level>level||item.rarity!=='Common'||shop.lines.length>=slots)continue;
    const qty=Math.min(Math.floor((budget-stockValue(shop))/item.base),
      rand.int(1,item.base>=300?2:5)+(local?1:0));
    if(qty>0)shop.lines.push({id,initial:qty,qty,target:qty,sold:0});
  }
  return shop;
}
export function shopFor(d,r){
  const shop=d.world?.pf2e?.shops[r.entityId];
  return shop?.purpose===r.purpose?shop:null;
}
export function quote(d,r,line){
  const {base}=catalogue[line.id];
  if(line.price!==undefined)return {cp:line.price,reason:'GM override'};
  if(!d.world.pf2e?.local)return {cp:base,reason:'PF2e base'};
  const {wealth,local}=terms(d,r);
  const rate=(wealth==='Struggling'?10:wealth==='Prosperous'?-5:0)-(local?10:0);
  const reason=[wealth==='Struggling'?'Short supply +10%':wealth==='Prosperous'?'Prosperity −5%':'',local?'Local trade −10%':''].filter(Boolean).join(' · ');
  return {cp:Math.max(1,Math.floor((base*(100+rate)+50)/100)),reason:reason||'PF2e base'};
}
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
function check(ok,message='Invalid PF2e market data.'){
  if(!ok)throw Error(message);
}
export function validateMarket(m){
  check(m?.version===1&&integer(m.level,0,5)&&typeof m.local==='boolean'&&m.shops&&
    typeof m.shops==='object'&&!Array.isArray(m.shops)&&Object.keys(m.shops).length<=150);
  for(const [key,s] of Object.entries(m.shops)){
    check(/^space-[1-9]\d*$/.test(key)&&s&&typeof s.purpose==='string'&&Object.hasOwn(businesses,s.purpose));
    check(integer(s.day,0,1e7)&&integer(s.cash,0,1e10)&&integer(s.budget,1,1e8));
    const allowed=businesses[s.purpose].items;
    check(Array.isArray(s.lines)&&s.lines.length<=allowed.length);
    const seen=new Set();
    for(const l of s.lines){
      check(l&&allowed.includes(l.id)&&!seen.has(l.id)&&catalogue[l.id].level<=m.level);
      seen.add(l.id);
      check(integer(l.initial,0,99)&&integer(l.qty,0,99)&&integer(l.target,0,99)&&integer(l.sold,0,1e8));
      check(l.price===undefined||integer(l.price,1,1e7),'Use a positive whole copper price.');
      check(l.access===undefined||typeof l.access==='string'&&l.access.length<=150);
      check(catalogue[l.id].rarity==='Common'||l.access?.trim(),'Record why this shop has access to restricted stock.');
    }
    check(stockValue(s)<=s.budget,'Stock exceeds the shop budget. Reduce the quantity or free up some stock.');
  }
}

// Validate a separate copy so rejected edits never change the live model.
export function editMarket(d,command){
  const {action,key,id}=command;
  const shops=merchants(d);
  const m=structuredClone(d.world.pf2e??{version:1,level:Number(command.level),local:!!command.local,shops:{}});
  if(action==='setup'){
    check(shops.length,'No eligible businesses.');
    check(integer(m.level,0,5));
    const fresh={};
    for(const {room:r} of shops)fresh[r.entityId]=shopFor(d,r)??makeShop(d,r,m.level);
    m.shops=fresh;
  }else if(action==='pricing'){
    m.local=!m.local;
  }else{
    const r=shops.find(q=>q.room.entityId===key)?.room;
    check(r&&shopFor(d,r),'Refresh the market to include this business.');
    const s=m.shops[key],line=s.lines.find(l=>l.id===id);
    if(action==='sell'){
      check(line?.qty>0,'That item is sold out.');
      s.cash+=quote(d,r,line).cp;line.qty--;line.sold++;
    }else if(action==='restock'){
      const days=Number(command.days);
      check(integer(days,1,365),'Enter 1–365 elapsed days.');
      const interval=terms(d,r).local?2:3;
      const deliveries=Math.floor((s.day+days)/interval)-Math.floor(s.day/interval);
      s.day+=days;
      for(const l of s.lines){
        const space=Math.floor((s.budget-stockValue(s))/catalogue[l.id].base);
        l.qty+=Math.max(0,Math.min(l.target-l.qty,deliveries,space));
      }
    }else if(action==='edit'||action==='add'){
      check(action==='edit'?line:!line);
      const qty=Number(command.qty);
      check(integer(qty,action==='add'?1:0,99),'Check the quantity (maximum 99).');
      const l=line??{id,initial:0,sold:0};
      if(!line)s.lines.push(l);
      if(!line||l.qty!==qty)l.target=qty;
      l.qty=qty;
      if(command.price===''||command.price===undefined)delete l.price;
      else l.price=Number(command.price);
      if(command.access!==undefined)l.access=String(command.access).trim();
    }else check(false);
  }
  validateMarket(m);
  d.world.pf2e=m;
}
