import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,addStorey,editRoom} from '../src/core/generator.js';
import {canBuildAbove} from '../src/core/storeys.js';
import {importDungeon,validateDungeon} from '../src/core/validation.js';
import {contours} from '../src/core/geometry.js';

test('keep outlines, interior links and stairs register across storeys',()=>{
  for(const planForm of ['Great keep','Concentric castle','auto'])for(const keepShape of ['round','square','octagon']){
    const d=generateDungeon({theme:'castle',seed:planForm+keepShape,rooms:14,planForm,keepShape,
      levels:3,floorPlan:'stacked',outbuildingFloors:2});
    assert.ok(d.validation.valid,d.validation.errors.join());
    assert.equal(d.rooms.filter(r=>!r.level).length,14);
    const keep=d.rooms.filter(r=>!r.level&&r.structure==='keep');
    assert.ok(keep.length>1);
    assert.equal(d.rooms.filter(r=>r.level===2).length,keep.length);
    assert.ok(d.rooms.some(r=>r.level===1&&r.structure!=='keep'));
    for(const r of d.rooms.filter(r=>r.level)){
      const below=d.rooms.find(q=>q.id===r.above);
      assert.equal(below.level,r.level-1);
      assert.deepEqual(r.cells,below.cells);
      assert.notEqual(r.cells,below.cells);
      assert.notEqual(below.structure,'court');
    }
    for(const c of d.connections.filter(c=>c.kind==='stairs'))assert.equal(d.rooms.find(r=>r.id===c.b).above,c.a);
    for(const l of [1,2]){
      const {walls}=contours(d,l);
      assert.ok(walls.some(w=>w.door));
      assert.ok(!walls.some(w=>w.perimeter||w.ward));
    }
    assert.deepEqual(importDungeon(JSON.stringify(d)).rooms,d.rooms);
  }
});

test('individual storeys preserve existing edits and require a way down',()=>{
  for(const theme of ['watch','castle','palace']){
    const d=generateDungeon({theme,rooms:12});
    const source=d.rooms.find(r=>canBuildAbove(d,r)&&r.structure!=='keep');
    source.name='Saved name';
    const next=addStorey(d,source.id);
    assert.equal(d.levels.length,1);
    assert.deepEqual(next.rooms.slice(0,d.rooms.length),d.rooms);
    assert.equal(next.rooms.length,d.rooms.length+1);
    const upper=next.rooms.at(-1);
    assert.ok(!canBuildAbove(next,source));
    const edited=editRoom(next,upper.id,{density:10});
    assert.deepEqual(edited.rooms.find(r=>r.id===source.id),source);
    const third=addStorey(next,upper.id);
    assert.equal(third.levels.length,3);
    assert.ok(!canBuildAbove(third,third.rooms.at(-1)));
    third.connections=third.connections.filter(c=>c.kind!=='stairs');
    assert.equal(validateDungeon(third).valid,false);
  }
});

test('abbey walks connect the wings on both floors and leave the central court open',()=>{
  for(const seed of ['Mallow','Oak','Vigil','Shale']){
    const d=generateDungeon({theme:'monastery',seed,rooms:14,levels:2,floorPlan:'stacked'});
    assert.ok(d.validation.valid);
    const court=d.rooms.find(r=>r.purpose==='Cloister');
    assert.ok(!d.rooms.some(r=>r.above===court.id));
    for(const level of [0,1]){
      const walks=d.connections.filter(c=>c.level===level&&c.arcade);
      assert.equal(walks.length,4);
      assert.ok(walks.every(c=>c.kind==='passage'&&c.doors.length>=2));
    }
    const ground=generateDungeon({theme:'monastery',seed,rooms:14});
    const abbey=addStorey(ground,ground.rooms.find(r=>r.purpose==='Dormitory').id);
    assert.ok(abbey.rooms.filter(r=>r.level===1).length>=4);
  }
});
