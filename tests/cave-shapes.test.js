import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {petrified} from '../src/content/fixtures.js';
import {hollow} from '../src/core/cave-shapes.js';
import {rng} from '../src/core/random.js';

test('branching chambers wrap around rock while keeping every pocket reachable',()=>{
  let split=0;
  for(let i=0;i<40;i++){
    const cells=hollow({w:15,h:13},rng('branch'+i),100,'caves');
    const remaining=new Set(cells.map(p=>p.join()));
    const queue=[[0,0]];
    for(const [x,y] of queue){
      if(!remaining.delete([x,y].join()))continue;
      assert.ok(Math.abs(x)<=7&&Math.abs(y)<=6);
      queue.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
    }
    assert.equal(remaining.size,0);
    const rows=new Map();
    for(const [x,y] of cells){
      if(!rows.has(y))rows.set(y,[]);
      rows.get(y).push(x);
    }
    if([...rows.values()].some(xs=>Math.max(...xs)-Math.min(...xs)+1>xs.length))split++;
  }
  assert.ok(split>=10);
});

test('single-room menageries draw distinct victims from the entire figure collection',()=>{
  const all=new Set();
  for(let i=0;i<8;i++){
    const d=generateDungeon({theme:'basilisk',rooms:1,seed:'test'+i});
    assert.ok(d.validation.valid);
    const figures=d.rooms[0].assets.map(o=>o.type).filter(id=>Object.hasOwn(petrified,id));
    assert.ok(figures.includes('stoneguard')&&figures.length>=3);
    assert.equal(new Set(figures).size,figures.length);
    figures.forEach(id=>all.add(id));
  }
  assert.deepEqual(all,new Set(Object.keys(petrified)));
});

test('ancient vaults vary by seed and retain an uninterrupted central landing',()=>{
  const sizes=new Set();
  for(let i=0;i<10;i++){
    const options={theme:'dragon',rooms:1,seed:'span'+i,river:'off',dragonType:'fire'};
    const [r]=generateDungeon({...options,dragonAge:'ancient'}).rooms;
    const [small]=generateDungeon({...options,dragonAge:'wyrmling'}).rooms;
    sizes.add([r.w,r.h].join());
    assert.ok(r.cells.length>small.cells.length&&r.w*r.h<=600);
    const floor=new Set(r.cells.map(p=>p.join()));
    for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++)assert.ok(floor.has([r.cx+x,r.cy+y].join()));
  }
  assert.ok(sizes.size>=3);
});
