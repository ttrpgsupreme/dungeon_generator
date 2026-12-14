import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {stairPlan} from '../src/core/stairs.js';
import {footprint} from '../src/core/footprint.js';

test('secondary stairs and ladders vary while the main flight stays away from room one',()=>{
  const variants=new Set();
  for(const seed of ['Hearth','reed','hall']){
    const d=generateDungeon({seed,theme:'monastery',levels:2,rooms:16});
    const links=d.connections.filter(c=>c.kind==='stairs'),plan=stairPlan(d);
    variants.add(links.length===1?'single':links[1].access??'double');
    assert.ok(d.validation.valid);
    const first=d.rooms.find(r=>r.number===1);
    assert.notEqual(links[0].a,first.id);
    for(const c of links)for(const id of [c.a,c.b]){
      const r=d.rooms.find(r=>r.id===id),[site]=plan.get(id);
      const occupied=new Set(r.assets.flatMap(footprint).map(String));
      const cells=new Set(r.cells.map(String));
      for(const [x,y] of site.cells){
        assert.ok(!occupied.has(String([x,y])));
        if(!site.ladder)assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>!cells.has(String([x+u,y+v]))));
      }
    }
  }
  assert.equal(variants.size,3);
});

test('an inn ladder and its shaft line up on both floors',()=>{
  const d=generateDungeon({seed:'reed',theme:'inn',levels:2,rooms:16});
  const plan=stairPlan(d),link=d.connections.find(c=>c.access==='ladder');
  const [a]=plan.get(link.a),[b]=plan.get(link.b);
  assert.equal(a.ladder,true);
  assert.deepEqual(a.cells,b.cells);
  assert.notEqual(a.up,b.up);
});

test('straight and spiral sizes reserve room on both storeys and shrink to fit',()=>{
  const room=(id,n)=>({id,cx:4,cy:4,level:id==='a'?0:1,cells:Array.from({length:n*n},(_,i)=>[i%n,Math.floor(i/n)])});
  for(const stairStyle of ['straight','spiral'])for(const [i,stairSize] of ['compact','standard','large','grand'].entries()){
    const d={settings:{stairStyle,stairSize},rooms:[room('a',9),room('b',9)],connections:[{kind:'stairs',a:'a',b:'b'}]};
    const plan=stairPlan(d),[a]=plan.get('a'),[b]=plan.get('b');
    assert.equal(a.length,i+1);
    assert.equal(a.width,a.spiral?i+1:i<2?1:2);
    assert.equal(a.spiral,stairStyle==='spiral');
    assert.deepEqual(a.cells,b.cells);
    assert.equal(a.cells.length,a.width*a.length);
    d.rooms[1]=room('b',2);
    assert.ok(stairPlan(d).get('a')[0].length<=2);
  }
});
