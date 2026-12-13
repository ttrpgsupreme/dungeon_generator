import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {sceneDocument} from '../src/foundry/bundle.js';
import {floorMaterial,wallMaterial} from '../src/core/site-details.js';

test('a single hoard maximizes distance to the nearest entrance on the last floor',()=>{
  for(const levels of [1,2,3])for(const entrances of [1,2,3])for(const size of [5,11]){
    const d=generateDungeon({theme:'dragon',levels,entrances,rooms:levels*size,seed:'Hoard-'+entrances+'-'+size});
    const vaults=d.rooms.filter(r=>r.purpose==='Hoard Vault');
    assert.equal(vaults.length,1);
    assert.equal(vaults[0].level,levels-1);
    const distances=new Map(d.rooms.map(r=>[r.id,Infinity]));
    for(const e of d.entrances)distances.set(e.roomId,0);
    for(let i=1;i<d.rooms.length;i++)for(const c of d.connections){
      if(['secret','locked'].includes(c.kind))continue;
      const cost=c.path?c.path.length-1:1;
      for(const [a,b] of [[c.a,c.b],[c.b,c.a]])distances.set(b,Math.min(distances.get(b),distances.get(a)+cost));
    }
    const depths=d.rooms.filter(r=>r.level===levels-1).map(r=>distances.get(r.id));
    assert.equal(distances.get(vaults[0].id),Math.max(...depths));
    assert.ok(d.validation.valid);
  }
});

test('mine haulage passages are three squares wide and reserve space beside the rails',()=>{
  for(const seed of ['Tin','Gold','Silver']){
    const d=generateDungeon({theme:'mine',seed,rooms:18});
    const routes=[...d.connections,...d.entrances].filter(c=>c.path&&c.kind!=='secret');
    assert.ok(routes.every(c=>c.width===3));
    assert.ok(routes.some(c=>c.shoulders.length>=2));
    assert.ok(d.validation.valid);
  }
});

test('den sites vary wall and floor finishes independently',()=>{
  for(const theme of ['wolf','kobold','ghoul','basilisk','dragon','troll','spider']){
    for(const material of [floorMaterial,wallMaterial]){
      const choices=new Set(Array.from({length:40},(_,seed)=>material({seed,settings:{theme}},0)));
      assert.ok(choices.size>=2,theme);
    }
  }
});

test('darkness is per scene and older maps retain the previous default',()=>{
  const d=generateDungeon({levels:3,rooms:18});
  d.levels[0].darknessLevel=0;
  d.levels[1].darknessLevel=1;
  assert.deepEqual(d.levels.map(l=>sceneDocument(d,l.index,'map.png').environment.darknessLevel),[0,1,.78]);
});
