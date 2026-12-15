import test from 'node:test';
import assert from 'node:assert/strict';
import {profiles,objects} from '../src/content/composition.js';
import {footprint} from '../src/core/footprint.js';
import {generateDungeon} from '../src/core/generator.js';
import {redesign,compose} from '../src/core/furnish.js';
import {importDungeon} from '../src/core/validation.js';
import {fixture,cases} from './design-fixtures.js';
import {catalog} from '../src/content/catalog.js';

test('every template has five usable arrangements with distinct floor plans',()=>{
  assert.equal(profiles.size,[...catalog.sites.values()].reduce((n,s)=>n+s.rooms.length,0));
  for(const p of profiles.values()){
    const {solution}=fixture(p),layouts=new Set();
    assert.equal(p.layouts.length,5);
    for(const plan of solution.candidates){
      assert.ok(!plan.invalid,p.id+' '+plan.invalid);
      const items=plan.assets.flatMap(a=>[a.type,...(a.top??[]).map(o=>o.type)]);
      for(const t of p.required){
        const i=items.indexOf(t);
        assert.ok(i>=0,p.id+' #'+plan.index+' missing '+t);items.splice(i,1);
      }
      layouts.add(plan.assets.filter(o=>!o.decor).map(o=>[o.type,o.x,o.y].join()).sort().join(';'));
    }
    assert.equal(layouts.size,5,p.id+' '+p.name);
  }
});

test('small, angled, rotated and multi-entrance layouts respect walls, stairs and routes',()=>{
  for(const [shape] of Object.entries(cases)){
    for(const p of profiles.values()){
      const {solution}=fixture(p,shape,'Willow');
      assert.ok(solution.best,p.id+' '+shape+' '+solution.warning);
      for(const plan of solution.candidates){
        if(plan.invalid)continue;
        const occupied=new Set(solution.space.reserved);
        for(const o of plan.assets){
          assert.ok(objects.has(o.type));
          for(const cell of footprint(o)){
            assert.ok(solution.space.floor.has(String(cell))&&!occupied.has(String(cell)),p.id+' '+shape+' '+o.type);
            occupied.add(String(cell));
          }
        }
        if(p.family==='throne'){
          const seat=plan.assets.find(a=>a.type==='throne');
          assert.equal(seat.rotation,cases[shape][2]*90);
          assert.ok(plan.aisle.length);
        }
      }
    }
  }
});

test('furnishing changes preserve locks, geometry, prose, and serialized settings',()=>{
  const d=generateDungeon({seed:'Admiral',theme:'castle',rooms:16});
  const r=d.rooms.find(r=>r.assets.length>3);
  const item=r.assets[0];item.fixed=true;
  const before=structuredClone(r);
  const settings={layout:'2',turn:1,wealth:'wealthy',condition:'maintained',density:65};
  redesign(d,r,settings);
  assert.deepEqual(r.assets[0],before.assets[0]);
  for(const k of ['cells','name','description','discovery'])assert.deepEqual(r[k],before[k]);
  const positions=()=>r.assets.map(a=>[a.type,a.x,a.y,a.rotation]);
  const placed=positions();
  redesign(d,r,{...settings,wealth:'poor',condition:'ruined'},true);
  assert.deepEqual(positions(),placed);
  assert.deepEqual(r.assets[0],before.assets[0]);
  assert.deepEqual(importDungeon(JSON.stringify(d)),d);
  assert.deepEqual(compose(d,r).best,compose(d,r).best);
});

test('an unsuitable room reports the missing station without discarding edited items',()=>{
  const d=generateDungeon({theme:'monastery',rooms:8});
  const r=d.rooms[0];
  r.assets=r.cells.map(([x,y])=>({type:'crate',fixed:true,x:x+.5,y:y+.5,rotation:0,scale:.5}));
  const before=structuredClone(r);
  assert.throws(()=>redesign(d,r,{density:55}),/Locked item/);
  assert.deepEqual(r,before);
});

