import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,normalizeSettings} from '../src/core/generator.js';
import {dragonTypes,dragonAges,dragonType} from '../src/content/dragons.js';
import {importDungeon} from '../src/core/validation.js';
import {material,crossings,bridgeDecks,riverCourse} from '../src/core/crossings.js';
import {floorSet} from '../src/core/geometry.js';

test('every elemental vault grows with its occupant and round trips above 200 tiles',()=>{
  for(const type of Object.keys(dragonTypes).slice(1)){
    let area=0;
    for(const dragonAge of Object.keys(dragonAges)){
      const d=generateDungeon({seed:'Moon',theme:'dragon',dragonType:type,dragonAge,rooms:1,river:'off'});
      const restored=importDungeon(JSON.stringify(d));
      const [room]=restored.rooms;
      assert.equal(dragonType(restored.settings),type);
      assert.equal(restored.settings.dragonAge,dragonAge);
      assert.ok(room.description.includes(dragonAge+' '+type));
      assert.ok(room.cells.length>area);
      area=room.cells.length;
      assert.equal(room.purpose,'Hoard Vault');
    }
    assert.ok(area>200);
  }
});

test('ancient water dragons have open flight paths, dry furniture and no fire fittings',()=>{
  const d=generateDungeon({theme:'dragon',dragonAge:'ancient',dragonType:'water',seed:'Moon',rooms:7,river:'off'});
  assert.ok(d.validation.valid);
  assert.ok(d.connections.filter(c=>c.required).every(c=>c.width===5));
  assert.ok(d.rooms.some(r=>r.name.includes('Flooded Maw')));
  assert.ok(!d.rooms.flatMap(r=>r.assets).some(a=>['scorch','cinders','fumarole'].includes(a.type)));
  const vault=d.rooms.find(r=>r.purpose==='Hoard Vault');
  for(const o of vault.assets)assert.ok(Math.hypot(((o.x-vault.cx-.5)/vault.w-.174)/.32,((o.y-vault.cy-.5)/vault.h-.046)/.438)>1,o.type);
  assert.equal(normalizeSettings({...d.settings,theme:'wolf'}).dragonType,undefined);
});

test('natural arches share the bridge floor and respect overrides',()=>{
  for(const theme of ['caves','dragon','spider','troll']){
    const d=generateDungeon({theme,rooms:8,river:'through',seed:'Rill',bridgeWidth:3});
    const l=d.levels[0],floor=floorSet(d,0);
    assert.equal(material(d.settings),'natural');
    assert.ok(crossings(d,l).length);
    for(const {lo,hi} of crossings(d,l))for(let i=lo;i<hi;i++)
      assert.ok(floor.has((l.rift.axis?[i,l.rift.at]:[l.rift.at,i]).join()));
    for(const bridgeMaterial of ['wood','stone'])assert.equal(material({...d.settings,bridgeMaterial}),bridgeMaterial);
    d.settings.bridgeStyle='none';
    assert.deepEqual(bridgeDecks(d,l,riverCourse(d,l)),[]);
  }
});
