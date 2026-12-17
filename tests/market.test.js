import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,History} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {merchants,editMarket,quote,stockValue,coins} from '../src/world/market.js';
import {catalogue,businesses} from '../src/content/pf2e-market.js';
import {roomJournalHTML} from '../src/foundry/compiler.js';
import {businessPanel} from '../src/ui/businesses.js';

const town=()=>generateDungeon({theme:'settlement',seed:'merchant-v1',rooms:30,trade:'mining'});
test('PF2e stock is reproducible, level gated, staffed and within budget',()=>{
  const d=town(),b=structuredClone(d);
  assert.ok(d.world.profile);
  for(const m of [d,b])editMarket(m,{action:'setup',level:1});
  assert.deepEqual(d.world.pf2e,b.world.pf2e);
  assert.ok(merchants(d).length>=5);
  for(const q of merchants(d)){
    const s=d.world.pf2e.shops[q.room.entityId];
    assert.ok(q.principal&&s.lines.length&&stockValue(s)<=s.budget);
    for(const l of s.lines){
      assert.ok(l.qty>0&&catalogue[l.id].level<=1&&businesses[q.room.purpose].items.includes(l.id));
      assert.equal(catalogue[l.id].rarity,'Common');
      assert.equal(quote(d,q.room,l).cp,catalogue[l.id].base);
    }
  }
  assert.equal(coins(325),'3 gp 2 sp 5 cp');
});
test('sales, GM edits and restock survive undo and JSON round trips',()=>{
  const d=town(),h=new History(d);
  const r=merchants(d).find(q=>q.room.purpose==='Smithy').room;
  const key=r.entityId,id='repair';
  const doIt=(action,data={})=>h.commit(m=>editMarket(m,{action,key,id,...data}));
  doIt('setup',{level:3,local:true});
  const shop=()=>h.model.world.pf2e.shops[key];
  const cash=shop().cash;
  doIt('edit',{qty:1,price:135});
  doIt('sell');
  assert.equal(shop().cash,cash+135);
  assert.throws(()=>doIt('sell'));
  h.undo();assert.equal(shop().lines[0].qty,1);
  h.redo();assert.equal(shop().lines[0].qty,0);
  doIt('restock',{days:1});assert.equal(shop().lines[0].qty,0);
  doIt('restock',{days:1});assert.equal(shop().lines[0].qty,1);
  assert.equal(shop().lines[0].price,135);assert.equal(shop().lines[0].sold,1);
  const saved=importDungeon(JSON.stringify(h.model));
  assert.deepEqual(saved.world.pf2e,h.model.world.pf2e);
  assert.match(roomJournalHTML(saved,r),/1 gp 3 sp 5 cp/);
  assert.match(businessPanel(saved,{key}),/GM override/);
  saved.world.pf2e.shops[key].lines[0].price=-1;
  assert.throws(()=>importDungeon(JSON.stringify(saved)));
});
test('invalid edits are atomic and restricted stock needs GM access',()=>{
  const d=town(),r=merchants(d).find(q=>q.room.purpose==='Smithy').room;
  editMarket(d,{action:'setup',level:1});
  const before=structuredClone(d.world.pf2e);
  const add={action:'add',key:r.entityId,id:'kukri',qty:1};
  for(const args of [{},{id:'minor'},{id:'lever'},{action:'edit',id:'repair',qty:99}])
    assert.throws(()=>editMarket(d,{...add,...args}));
  assert.deepEqual(d.world.pf2e,before);
  editMarket(d,{...add,access:'<import permit>'});
  assert.match(roomJournalHTML(d,r),/&lt;import permit&gt;/);
});
