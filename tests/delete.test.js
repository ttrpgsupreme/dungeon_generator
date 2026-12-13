import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,addStorey} from '../src/core/generator.js';
import {planDeletion} from '../src/core/delete.js';
import {importDungeon,reachable} from '../src/core/validation.js';

test('deleting a route leaves the original intact and reconnects separated rooms',()=>{
  const d=generateDungeon({theme:'castle',rooms:12,complexity:'simple',seed:'Griffon'});
  const original=structuredClone(d);
  const bridge=d.connections.find(c=>reachable(d.rooms,d.connections.filter(q=>q!==c),c.a,true).size<d.rooms.length);
  const {next,notes}=planDeletion(d,'path',bridge.id);
  assert.deepEqual(d,original);
  assert.ok(notes.length);
  assert.ok(!next.connections.some(c=>c.id===bridge.id));
  assert.equal(reachable(next.rooms,next.connections,next.rooms[0].id,true).size,next.rooms.length);
  assert.ok(importDungeon(JSON.stringify(next)).validation.valid);
});

test('deleted rooms leave no dangling clues, lights, routes or faction claims',()=>{
  const d=generateDungeon({theme:'monastery',rooms:12});
  const id=d.clues[0].roomId;
  d.lightEdits=[{id:'room:'+id,level:0,removed:true}];
  d.environment.controlRoomId=id;
  const {next}=planDeletion(d,'room',id);
  assert.ok(!next.rooms.some(r=>r.id===id));
  assert.ok(!next.connections.some(c=>c.a===id||c.b===id));
  assert.ok(!next.entrances.some(c=>c.roomId===id));
  assert.ok(!next.clues.some(c=>c.roomId===id));
  assert.ok(!next.factions.some(f=>f.territory.includes(id)));
  assert.notEqual(next.environment.controlRoomId,id);
  assert.equal(next.lightEdits.length,0);
  assert.ok(importDungeon(JSON.stringify(next)).validation.valid);
});

test('preserves the only entrance and removes an emptied top storey',()=>{
  const d=generateDungeon({theme:'watch',entrances:1});
  assert.throws(()=>planDeletion(d,'path',d.entrances[0].id),/entrance/);
  const upper=addStorey(d,d.rooms.find(r=>r.purpose==='Barracks').id);
  const next=planDeletion(upper,'room',upper.rooms.at(-1).id).next;
  assert.equal(next.levels.length,1);
  assert.ok(!next.connections.some(c=>c.kind==='stairs'));
  assert.ok(next.validation.valid);
});
