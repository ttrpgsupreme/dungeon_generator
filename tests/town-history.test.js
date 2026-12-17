import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {writeHistory} from '../src/core/chronicle.js';
import {importDungeon} from '../src/core/validation.js';
import {checkChronicle} from '../src/world/chronicle-check.js';
import {chroniclePanel} from '../src/ui/chronicle.js';
import {townRecords,traces} from '../src/ui/town-records.js';

test('town causes balance, preserve real witnesses and support independent rerolls',()=>{
  for(const seed of ['audit-town-59','river','a','station']){
    const d=generateDungeon({seed,theme:'settlement',rooms:20,trade:'timber',landscape:'caves'});
    checkChronicle(d);
    const original=structuredClone(d);
    writeHistory(d,true);
    checkChronicle(d);
    assert.deepEqual(d.world,original.world);
    assert.deepEqual(d.rooms,original.rooms);
    assert.deepEqual(d.households,original.households);
    assert.notDeepEqual(d.history,original.history);
    const loaded=importDungeon(JSON.stringify(d));
    assert.deepEqual(loaded.world.chronicle,d.world.chronicle);
    const f=loaded.world.chronicle.facts[0];
    f.event='missing-parent';
    assert.throws(()=>importDungeon(JSON.stringify(loaded)),/Invalid town history/);
  }
});
test('a small young town can request a full mundane table without fantasy or expeditions',()=>{
  for(const events of [5,6,7,9,16,23,31]){
    const d=generateDungeon({theme:'settlement',seed:'young'+events,rooms:5,factions:false,
      chronicle:{age:'Young',magic:'None',falsehood:'None',hooks:'None',regional:'Off',stories:'Off',events,rumours:30}});
    checkChronicle(d);
    const sim=d.world.chronicle;
    assert.equal(sim.events.length,events+1);
    assert.deepEqual(sim.arcs,[]);
    assert.equal(d.history.filter(t=>t.fact).length,30);
    assert.ok(d.history.every(t=>!t.destination&&!['False','Exaggerated'].includes(t.accuracy)&&!['Supernatural','Regional'].includes(t.type)));
  }
});
test('GM notebook, site details, settings and stale map safeguards',()=>{
  const d=generateDungeon({theme:'settlement',seed:'notebook',rooms:24});
  const sim=d.world.chronicle;
  assert.ok(sim.arcs.length>=2);
  assert.ok(d.rooms.some(r=>traces(d,r).includes('Historical traces')));
  for(const html of [townRecords(d,true),chroniclePanel(d,'records')]){
    assert.match(html,/Public rumours/);
    assert.match(html,/NPC knowledge/);
    assert.doesNotMatch(html,/undefined|\[object Object\]/);
  }
  assert.match(chroniclePanel(d,'options'),/Rumour tone/);
  d.rooms[0].name='Edited';d.rooms[0].locked=true;
  assert.throws(()=>writeHistory(d,true),/Refresh history/);
  writeHistory(d,'history');
  checkChronicle(d);
  assert.equal(d.rooms[0].name,'Edited');
  assert.ok(d.rooms[0].locked);
});

test('neighbours share an incident with different trade consequences',()=>{
  const towns=['timber','market'].map(trade=>generateDungeon({seed:trade,theme:'settlement',trade,chronicle:{region:'Grey County'}}));
  const shared=towns.map(d=>{
    checkChronicle(d);
    assert.ok(d.history.some(r=>r.fact==='regional'));
    return d.world.chronicle.events.find(e=>e.id==='regional');
  });
  assert.equal(shared[0].title,shared[1].title);
  assert.equal(shared[0].months,shared[1].months);
  assert.notEqual(shared[0].text,shared[1].text);
});
