import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {attachLocation} from '../src/core/locations.js';
import {importDungeon} from '../src/core/validation.js';
import {floorSet} from '../src/core/geometry.js';
import {basinRadius,sewerRuns,wetChamber} from '../src/core/sewer.js';
import {key} from '../src/core/random.js';

const make=(theme,rooms)=>generateDungeon({theme,rooms,levels:1,seed:'bays',condition:'maintained'});

test('compact cellars keep a single entrance and stocked bays after import',()=>{
  for(let n=1;n<=4;n++){
    const d=importDungeon(JSON.stringify(make('cellars',n)));
    assert.equal(d.rooms.length,n);
    assert.equal(d.entrances.length,1);
    assert.ok(d.rooms.some(r=>r.assets.filter(o=>o.storage&&o.top?.length).length>=2));
  }
});

test('a cellar attached below an existing room can be a single store',()=>{
  const d=make('sewer',12);
  const {model,entry}=attachLocation(d,d.rooms[0].id,'cellars','down',1);
  assert.equal(model.rooms.length,d.rooms.length+1);
  assert.ok(model.connections.some(c=>c.kind==='stairs'&&c.a===entry));
  assert.ok(model.validation.valid);
});

test('collectors have walkable banks and feed cisterns while leaving dens dry',()=>{
  const d=make('sewer',12),floor=floorSet(d,0),runs=sewerRuns(d,0);
  const dry=new Set(d.rooms.filter(r=>!wetChamber(r)).flatMap(r=>r.cells.map(p=>key(...p))));
  const water=new Set(runs.flatMap(r=>r.path.map(p=>key(...p))));
  assert.ok(d.rooms.some(r=>r.purpose==='Hidden Cache'&&r.assets.some(o=>o.type==='bedroll')));
  for(const id of dry)assert.ok(!water.has(id));
  assert.ok(d.rooms.filter(r=>basinRadius(r)>=4&&water.has(key(r.cx,r.cy))).length>=2);
  assert.ok(d.connections.filter(c=>c.kind!=='secret').every(c=>c.width===5));
  assert.ok(runs.every(r=>r.link.kind!=='secret'));
  const rooms=new Set(d.rooms.flatMap(r=>r.cells.map(p=>key(...p))));
  assert.ok(runs.some(({path})=>path.some(([x,y],i)=>{
    if(!i||rooms.has(key(x,y)))return false;
    const [u,v]=path[i-1];
    return [-2,-1,0,1,2].every(s=>floor.has(key(x+s*(y-v),y-s*(x-u))));
  })));
});
