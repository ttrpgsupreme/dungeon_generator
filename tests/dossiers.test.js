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

test('families span generations without merging unrelated households or leaving a second parent unlinked',()=>{
  const d=generateDungeon({theme:'settlement',seed:'family-structure',rooms:42,levels:1});
  const families=d.households;
  assert.equal(families.length,d.rooms.filter(r=>r.resident&&!r.above).length);
  assert.equal(new Set(families.map(f=>f.surname)).size,families.length);
  const partnered=families.filter(f=>f.members.some(m=>m.relation==='Partner'));
  assert.ok(partnered.length>families.length*.55&&partnered.length<families.length);
  assert.ok(partnered.filter(f=>f.members.some(m=>m.relation==='Child')).length>families.length*.4);
  for(const f of families){
    const [head]=f.members,partner=f.members.find(m=>m.relation==='Partner');
    for(const m of f.members){
      const mates=m.relatives.filter(t=>t.relation==='Partner');
      assert.ok(mates.length<=1);
      for(const t of mates){
        const mate=f.members.find(q=>q.name===t.name);
        assert.ok(mate.dossier.age>=18&&m.dossier.age>=18);
        assert.ok(mate.relatives.some(q=>q.name===m.name&&q.relation==='Partner'));
      }
      if(m.relation==='Child'){
        const parents=m.relatives.filter(t=>t.relation==='Parent').map(t=>t.name);
        assert.deepEqual(parents,[head.name,...(partner?[partner.name]:[])]);
      }
    }
  }
});

import {residentIndex} from '../src/world/residents.js';
import {profileRows} from '../src/world/profile.js';
import {chroniclePanel} from '../src/ui/chronicle.js';

test('Town life applies to embedded staff and the whole Info directory, independently of founders',()=>{
  for(const [people,lineage] of Object.entries({elves:'Elven',goblins:'Goblin',humans:'Human',halflings:'Halfling',dwarves:'Dwarven'})){
    const d=generateDungeon({theme:'settlement',rooms:16,levels:2,seed:'Hearth',townSites:['inn','monastery'],
      culture:'Unknown',people,trade:'mining',landscape:'mountains',townCenter:'dial',familySize:'large',livestock:'sheep'});
    const roster=residentIndex(d);
    assert.ok(roster.some(p=>p.room.siteTheme==='inn'&&!p.family));
    assert.ok(roster.some(p=>p.room.siteTheme==='monastery'&&!p.family));
    assert.ok(roster.every(p=>p.m.dossier.lineage===lineage));
    assert.ok(d.households.every(f=>f.lineage===lineage&&f.members.length>=5));
    const rows=profileRows(d);
    assert.equal(rows['Recorded ancestry'],lineage+' × '+roster.length);
    assert.equal(rows['Named residents'],roster.length);
    assert.equal(rows['Village centre'],'Star Dial');
    assert.equal(rows.Livestock,'sheep');
    assert.equal(rows.Environment,'Mountains');
    assert.equal(rows['Household size'],'Extended');
    assert.ok(chroniclePanel(d,'profile').includes(rows['Recorded ancestry']));
    const saved=importDungeon(JSON.stringify(d));
    for(const f of saved.factions.filter(f=>f.type==='inn'))for(const m of f.members)m.dossier.lineage='Unknown';
    writeHistory(saved);
    assert.ok(residentIndex(saved).every(p=>p.m.dossier.lineage===lineage));
    writeHistory(saved,true);
    assert.deepEqual(profileRows(saved),rows);
  }
});

test('mixed town contacts roll local ancestry instead of inheriting the founder label',()=>{
  const d=generateDungeon({theme:'settlement',seed:'Hearth',rooms:16,townSites:['inn','monastery'],people:'mixed',culture:'Unknown'});
  const contacts=residentIndex(d).filter(p=>!p.family);
  assert.ok(contacts.length>1);
  assert.ok(contacts.every(p=>p.m.dossier.lineage!=='Unknown'));
  assert.ok(new Set(contacts.map(p=>p.m.dossier.lineage)).size>1);
});
