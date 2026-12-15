import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {contours,openYard} from '../src/core/geometry.js';
import {finishPlan,paintedWalls,paintedDoors} from '../src/illustration/finishes.js';
import {oakDimensions,sizes} from '../src/content/furniture-library.js';

const base={wall:'timber',floor:'boards',door:'batten'};
test('town finishes vary by building, follow storeys, and respect overrides',()=>{
  const d=generateDungeon({theme:'settlement',seed:'Hearth',rooms:22,levels:2});
  const rooms=d.rooms.filter(r=>!r.level),plan=finishPlan(d,rooms,base);
  assert.deepEqual(plan.byRoom,finishPlan(d,[...rooms].reverse(),base).byRoom);
  for(const k of ['wall','door','floor'])assert.ok(new Set([...plan.byRoom.values()].map(p=>p[k])).size>=3);
  for(const r of rooms.filter(openYard))assert.ok(!plan.byRoom.has(r.id));
  const upper=d.rooms.filter(r=>r.above);
  assert.ok(upper.length);
  const upstairs=finishPlan(d,upper,base);
  for(const r of upper){
    const p=upstairs.byRoom.get(r.id),below=plan.byRoom.get(r.above);
    assert.equal(p.wall,below.wall);assert.equal(p.door,below.door);
  }
  const faces=contours(d,0).walls.filter(w=>!w.perimeter&&!w.ward);
  for(const w of faces){
    const p=plan.face(w);
    assert.ok(paintedWalls[p.wall],JSON.stringify(w));assert.ok(paintedDoors[p.door]);
  }
  Object.assign(d.settings,{wallStyle:'brick',floorStyle:'parquet',doorStyle:'twin'});
  const force=finishPlan(d,rooms,{wall:'brick',door:'twin',floor:'boards'});
  for(const p of force.byRoom.values())assert.deepEqual([p.wall,p.door,p.floor],['brick','twin','parquet']);
});
test('large furniture uses character-relative quarter-square defaults inside its reservation',()=>{
  for(const type of ['bed','canopybed','desk','writingtable','workbench','counter','table','chair','bench']){
    const size=oakDimensions({type,span:type==='chair'?1:2,vertical:type.includes('bed')});
    assert.deepEqual(size,sizes[type].map(n=>n/5));
    assert.ok(size.every(n=>Number.isInteger(n*4)));
  }
  assert.equal(oakDimensions({type:'table',span:1})[0],1);
});
