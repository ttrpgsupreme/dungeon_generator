import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {writeHistory} from '../src/core/chronicle.js';
import {importDungeon} from '../src/core/validation.js';
import {peopleAt} from '../src/ui/society.js';
import {roomJournalHTML} from '../src/foundry/compiler.js';

test('human settlements have linked dossiers with age-appropriate children',()=>{
  const d=generateDungeon({theme:'settlement',seed:'kin',rooms:24,levels:2,people:'humans',familySize:'large'});
  assert.equal(d.settings.people,'humans');
  const residents=d.households.flatMap(f=>f.members);
  assert.ok(residents.some(m=>m.relation==='Child'));
  for(const f of d.households)for(const m of f.members){
    assert.equal(m.dossier.lineage,'Human');
    const room=d.rooms.find(r=>r.id===m.room);
    assert.ok(peopleAt(d,room).includes(m.name));
    assert.ok(!room.description.includes(m.dossier.secret));
    if(m.relation==='Child'){
      assert.ok(m.dossier.age<18);
      assert.ok(m.relatives.some(t=>t.relation==='Parent'));
      assert.equal(m.dossier.affiliation,'Unaffiliated');
    }
    for(const t of m.relatives){
      const relative=f.members.find(n=>n.name===t.name);
      assert.ok(relative.relatives.some(x=>x.name===m.name&&x.relation));
      if(t.relation==='Parent')assert.ok(relative.dossier.age>=m.dossier.age+18);
    }
  }
  const saved=importDungeon(JSON.stringify(d));
  writeHistory(saved,true);
  assert.deepEqual(saved.households,d.households);
  assert.ok(roomJournalHTML(d,d.rooms[0]).includes('GM secret'));
});
test('dossiers cover non-town contacts and households without factions',()=>{
  for(const d of [generateDungeon({theme:'inn'}),generateDungeon({theme:'settlement',factions:false})]){
    const residents=[...d.factions,...d.households].flatMap(f=>f.members);
    assert.ok(residents.length);
    for(const m of residents)assert.ok(m.dossier.secret&&m.dossier.routine);
  }
});
