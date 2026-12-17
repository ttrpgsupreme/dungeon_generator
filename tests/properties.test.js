import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {residentIndex,residentGroups} from '../src/world/residents.js';
import {relationships} from '../src/world/network.js';
import {peopleAt} from '../src/ui/society.js';
import {residentCard} from '../src/ui/residents.js';
import {roomJournalHTML} from '../src/foundry/compiler.js';

const settings={theme:'settlement',generationMode:'profile',seed:'blackwater-001',rooms:12};
test('a smithy and Watch House have distinct operators, staff, and linked homes',()=>{
  const d=generateDungeon(settings);
  const people=residentIndex(d),edges=relationships(people);
  for(const purpose of ['Smithy','Watch House']){
    const boss=people.find(p=>p.property?.room.purpose===purpose);
    assert.ok(boss.home&&boss.home!==boss.room);
    const q=boss.property;
    assert.equal(q.public,purpose==='Watch House');
    if(q.public)assert.equal(q.customers.length,0);
    else{
      assert.ok(q.room.name.includes(boss.family.surname));
      assert.equal(q.customers[0].customerOf,q);
    }
    const worker=q.staff[0];
    assert.ok(worker.m.dossier.age>=18);
    assert.equal(worker.work,q);
    assert.ok(edges.some(e=>e.type==='work'&&e.a===boss&&e.b===worker));
    assert.ok(edges.some(e=>e.type==='rent'&&e.b===boss));
    assert.ok(residentGroups(people,'work',purpose).some(g=>g.members.includes(boss)&&g.members.includes(worker)));
    assert.ok(peopleAt(d,boss.room).includes('data-contact="'+worker.id+'"'));
    assert.ok(residentCard(worker,people).includes('data-room="'+boss.room.id+'"'));
    const journal=roomJournalHTML(d,boss.room);
    assert.ok(journal.includes(worker.m.name));
    assert.doesNotMatch(journal,/data-contact=/);
  }
});

test('property assignments survive save, room renaming and disabled factions',()=>{
  const d=generateDungeon({...settings,rooms:32,factions:false});
  const signature=model=>residentIndex(model).map(p=>[p.m.name,p.work?.room.buildingId,p.job,p.home?.id,p.customerOf?.room.id]);
  const original=signature(d);
  d.rooms.find(r=>r.purpose==='Smithy').name='New shop name';
  const restored=importDungeon(JSON.stringify(d));
  assert.deepEqual(signature(restored),original);
  const people=residentIndex(restored);
  assert.ok(people.some(p=>p.job&&p.work.room.name==='New shop name'));
  assert.ok(people.every(p=>!p.job||p.m.dossier.age>=18&&!p.property));
  assert.ok(people.every(p=>!p.customerOf||p.customerOf!==p.work));
});
