import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {footprint} from '../src/core/footprint.js';
import {importDungeon} from '../src/core/validation.js';

const make=(seed,density,theme='inn')=>generateDungeon({theme,seed,density,rooms:18,condition:'maintained'});
test('stable ranks have timber dividers and keep the centre and entrance aisle open',()=>{
  for(const seed of ['brass','Oak','Andover']){
    for(const density of [10,65,100]){
      const d=importDungeon(JSON.stringify(make(seed,density)));
      const r=d.rooms.find(r=>r.purpose==='Stables');
      const rails=r.assets.filter(a=>a.type==='stallrail');
      assert.ok(rails.length>=2);
      assert.ok(r.assets.some(a=>a.type==='trough'));
      assert.ok(r.assets.some(a=>a.type==='straw'));
      assert.ok(r.assets.some(a=>a.type==='hayrack'||a.type==='haybales'));
      for(const o of r.assets)for(const [x,y] of footprint(o)){
        assert.ok(x!==r.cx&&y!==r.cy,seed+' '+o.type);
      }
    }
  }
});

test('furnishing density changes floor pieces and surface dressing without rebuilding the plan',()=>{
  const count=d=>d.rooms.reduce((n,r)=>n+r.assets.length,0);
  const tops=d=>d.rooms.flatMap(r=>r.assets).reduce((n,a)=>n+(a.top?.length??0),0);
  for(const theme of ['inn','cellars','castle','caves','settlement']){
    const [low,mid,high]=[10,50,100].map(n=>make('brass',n,theme));
    assert.deepEqual(low.rooms.map(r=>r.cells),high.rooms.map(r=>r.cells));
    assert.ok(count(low)<count(mid)&&count(mid)<count(high),theme);
    if(theme==='inn')assert.ok(tops(high)>tops(low));
  }
});
