import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,History,regenerateContents} from '../src/core/generator.js';
import {attachLocation} from '../src/core/locations.js';
import {importDungeon} from '../src/core/validation.js';
import {profileRows,updateProfile,namedResidents} from '../src/world/profile.js';
import {chroniclePanel} from '../src/ui/chronicle.js';

const settings={theme:'settlement',seed:'blackwater-001',trade:'mining',rooms:18,levels:2};
const reload=d=>importDungeon(JSON.stringify(d));

test('legacy towns gain persistent identities without changing room keys or geometry',()=>{
  const old=generateDungeon({...settings,generationMode:'map'});
  delete old.settings.generationMode;
  delete old.world;
  for(const r of old.rooms){delete r.entityId;delete r.buildingId;}
  const d=reload(old);
  assert.equal(d.world.profile,undefined);
  assert.deepEqual(d,reload(old));
  assert.deepEqual(d.rooms.map(({entityId,buildingId,...r})=>r),old.rooms);
  assert.equal(new Set(d.rooms.map(r=>r.entityId)).size,d.rooms.length);
  for(const r of d.rooms.filter(r=>r.above))
    assert.equal(r.buildingId,d.rooms.find(a=>a.id===r.above).buildingId);
  const expanded=attachLocation(d,d.rooms[0].id,'library','interior',8).model;
  assert.equal(new Set(expanded.rooms.map(r=>r.entityId)).size,expanded.rooms.length);
  assert.deepEqual(reload(expanded),expanded);
});

test('profile edits and rerolls preserve authored rooms, links, and GM fields',()=>{
  const history=new History(generateDungeon({...settings,generationMode:'map'})),d=history.model;
  const before=structuredClone(d);
  history.commit(m=>updateProfile(m));
  assert.deepEqual(d.rooms,before.rooms);
  assert.deepEqual(d.connections,before.connections);
  const edits={problem:'<sealed ledger>',population:'846'};
  history.commit(m=>updateProfile(m,edits));
  const form={...d.world.profile.generated,...edits};
  history.commit(m=>updateProfile(m,form,true));
  assert.deepEqual(d.world.profile.overrides,{...edits,population:846});
  assert.equal(d.world.profile.revision,1);
  assert.equal(profileRows(d)['Current problem'],edits.problem);
  assert.equal(profileRows(d)['Estimated population'],846);
  assert.match(chroniclePanel(d,'profile'),/&lt;sealed ledger&gt;/);
  assert.deepEqual(reload(d),d);
  history.undo();assert.equal(history.model.world.profile.revision,0);
  history.redo();assert.equal(history.model.world.profile.revision,1);
  updateProfile(history.model,{problem:''});
  assert.equal(history.model.world.profile.overrides.problem,undefined);
  assert.throws(()=>updateProfile(d,{population:1}));
  assert.deepEqual(d.rooms,before.rooms);
});

test('profile mode is reproducible, distinguishes drafts and keeps named residents within population',()=>{
  const input={...settings,generationMode:'profile'};
  const a=generateDungeon(input,'draft-a'),b=generateDungeon(input,'draft-b');
  assert.notEqual(a.world.locationId,b.world.locationId);
  assert.deepEqual(a.world.profile,b.world.profile);
  assert.ok(a.world.profile.generated.population>=namedResidents(a));
  assert.match(profileRows(a)['Primary industry'],/Mining/);
  assert.notEqual(profileRows(a)['Primary industry'],a.world.profile.generated.secondary);
  const ids=a.rooms.map(r=>r.entityId);
  regenerateContents(a);
  assert.deepEqual(a.rooms.map(r=>r.entityId),ids);
  assert.deepEqual(a.world.profile,b.world.profile);
  a.rooms[1].entityId=a.rooms[0].entityId;
  assert.throws(()=>reload(a));
  b.world.version=99;
  assert.throws(()=>reload(b));
});

import {residentIndex,residentGroups} from '../src/world/residents.js';
import {residentCard} from '../src/ui/residents.js';

test('resident directory joins saved household and faction rosters and follows recorded ties',()=>{
  const d=reload(generateDungeon({...settings,factions:true,familySize:'large'}));
  const people=residentIndex(d);
  assert.equal(people.length,namedResidents(d));
  const head=people.find(p=>p.factions.length&&p.m.relatives.length);
  const relative=head.m.relatives[0];
  const other=people.find(p=>p.m.name===relative.name&&p.m.room===relative.room);
  assert.equal(head.ties.get(other),relative.relation);
  assert.ok(other.ties.has(head));
  for(const mode of ['room','family','faction']){
    const groups=residentGroups(people,mode,head.m.name.toUpperCase());
    assert.ok(groups.some(g=>g.members.includes(head)));
    assert.equal(new Set(residentGroups(people,mode).flatMap(g=>g.members)).size,people.length);
  }
  assert.ok(residentCard(head,people).includes('data-resident="'+other.id+'"'));
  assert.deepEqual(residentGroups(people,'room','no such resident'),[]);
});

test('directory supports standalone contacts, missing rooms and repeated names without merging sites',()=>{
  const people=residentIndex({rooms:[],factions:[{name:'Visitors',members:['a','b'].map(room=>({name:'<Tess>',room}))}]});
  assert.equal(people.length,2);
  assert.match(residentCard(people[0],people),/&lt;Tess&gt;/);
  assert.deepEqual(residentIndex({rooms:[],factions:[]}),[]);
});
