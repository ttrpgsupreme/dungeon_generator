import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,History,regenerateContents} from '../src/core/generator.js';
import {attachLocation,locationName,renameLocation} from '../src/core/locations.js';
import {importDungeon} from '../src/core/validation.js';
import {residentRoster} from '../src/world/residents.js';
import {contours} from '../src/core/geometry.js';

test('house partitions share their household and preserve population, doors and street footprints',()=>{
  const opts={theme:'settlement',rooms:25,levels:1,seed:'test'};
  const base=generateDungeon({...opts,housePlan:'single'});
  const people=d=>residentRoster(d).map(p=>[p.m.name,p.m.room]);
  for(const housePlan of ['two','three','mixed']){
    const d=importDungeon(JSON.stringify(generateDungeon({...opts,housePlan})));
    const parts=d.rooms.filter(r=>r.homeId);
    assert.ok(parts.length);
    assert.deepEqual(people(d),people(base));
    assert.equal(d.world.profile.generated.population,base.world.profile.generated.population);
    const walls=contours(d,0).walls;
    for(const r of parts){
      assert.ok(!r.resident&&r.assets.length);
      assert.ok(d.households.some(f=>f.sites.includes(r.homeId)&&f.sites.includes(r.id)));
      const door=d.connections.find(c=>c.b===r.id).doors[0];
      assert.ok(walls.some(w=>w.door&&w.a.join()===door.a.join()&&w.b.join()===door.b.join()));
    }
    for(const r of base.rooms.filter(r=>['Cottage','Farmhouse'].includes(r.purpose))){
      const family=d.rooms.filter(q=>q.homeId===r.id||q.id===r.id);
      if(housePlan!=='mixed')assert.equal(family.length,housePlan==='two'?2:3);
      assert.deepEqual(new Set(family.flatMap(q=>q.cells.map(p=>p.join()))),new Set(r.cells.map(p=>p.join())));
    }
    regenerateContents(d);
    assert.ok(parts.every(r=>!r.resident));
    importDungeon(JSON.stringify(d));
  }
});

test('renaming a map, room and linked location survives undo and import without changing identities',()=>{
  const base=generateDungeon({theme:'settlement',rooms:12,seed:'names'});
  const id=base.rooms[0].id;
  const {model,entry}=attachLocation(base,id,'caves','interior',5);
  const h=new History(model),level=model.rooms.find(r=>r.id===entry).level;
  h.commit(d=>renameLocation(d,0,'  West Marsh '));
  h.commit(d=>renameLocation(d,0,'Hollow Gate',id));
  h.commit(d=>renameLocation(d,level,'The Deep'));
  h.undo();
  assert.notEqual(locationName(h.model,level),'The Deep');
  h.redo();
  const d=importDungeon(JSON.stringify(h.model));
  assert.equal(d.name,'West Marsh');
  assert.equal(d.world.locationId,model.world.locationId);
  assert.equal(d.rooms.find(r=>r.id===id).name,'Hollow Gate');
  assert.equal(locationName(d,level),'The Deep');
  assert.equal(d.connections.find(c=>c.link).benefit,'Hollow Gate / The Deep');
  assert.throws(()=>renameLocation(d,0,'   '));
});
