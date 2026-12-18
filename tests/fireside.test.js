import test from 'node:test';
import assert from 'node:assert/strict';
import {chimneyFor} from '../src/illustration/settlement.js';
import {generateDungeon} from '../src/core/generator.js';
import {fireplaces,furRugs} from '../src/content/inn-goods.js';
import {importDungeon} from '../src/core/validation.js';
import {architecturalPlan,at} from '../src/core/room-space.js';
import {footprint} from '../src/core/footprint.js';

test('flues follow visible hearths on either storey and stay inside the eaves',()=>{
  const base={id:'house',assets:[],cells:Array.from({length:25},(_,i)=>[i%5,Math.floor(i/5)])};
  const loft={id:'loft',assets:[]},upper=new Map([[base.id,loft]]);
  assert.equal(chimneyFor(base,upper),undefined);
  for(const type of ['hearth',...fireplaces]){
    loft.assets=[{type,x:.5,y:2.5}];
    assert.equal(chimneyFor(base,upper).x,1.5);
    loft.assets[0].hidden=true;
    assert.equal(chimneyFor(base,upper),undefined);
  }
  base.assets=[{type:'stonehearth',x:3.5,y:3.5}];
  assert.equal(chimneyFor(base,upper).y,3.5);
});

test('furnished houses generate editable hearths and hides that survive saving',()=>{
  const d=importDungeon(JSON.stringify(generateDungeon({theme:'settlement',rooms:25,condition:'maintained',seed:'fir0'})));
  const assets=d.rooms.flatMap(r=>r.assets);
  assert.ok(assets.some(a=>fireplaces.includes(a.type)&&a.span===2));
  assert.ok(assets.some(a=>furRugs.includes(a.type)&&a.span===2));
  const {windows,openings}=architecturalPlan(d,0);
  for(const r of d.rooms.filter(r=>r.level===0))for(const a of r.assets.filter(a=>fireplaces.includes(a.type))){
    for(const cell of footprint(a))assert.ok(!windows.has(at(cell))&&!openings.has(at(cell)));
  }
});
