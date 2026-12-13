import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {floorSet,contours} from '../src/core/geometry.js';
import {haulageLine,railSamples} from '../src/core/railway.js';
import {nearRift} from '../src/core/rift.js';
import {importDungeon} from '../src/core/validation.js';

test('mine rails follow one continuous route and stay inside the tunnel at bends',()=>{
  for(const passages of ['mixed','direct','winding']){
    const d=generateDungeon({theme:'mine',rooms:24,levels:2,passages});
    for(const {index} of d.levels){
      const floor=floorSet(d,index),path=haulageLine(d,index);
      assert.ok(path.length>3);
      assert.equal(new Set(path.map(String)).size,path.length);
      if(!index)assert.deepEqual(path[0],d.entrances[0].path.at(-1));
      const samples=railSamples(path,index?null:d.entrances[0],floor);
      for(const {x,y,angle} of samples.slice(1,-1))for(const side of [-.26,.26]){
        assert.ok(floor.has([Math.floor(x-side*Math.sin(angle)),Math.floor(y+side*Math.cos(angle))].join()));
      }
    }
  }
});

test('river courses leave buildings clear, with public spans between banks',()=>{
  for(const theme of ['monastery','castle','watch','caves','cavern','wolf','tower']){
    const options={theme,rooms:16,entrances:3,planForm:theme==='tower'?'Bridge of wonders':'Concentric castle'};
    const d=generateDungeon({...options,river:'through'}),site=d.levels[0];
    assert.ok(site.rift.river);
    const {axis,at}=site.rift;
    assert.equal(new Set(d.rooms.map(r=>[r.cx,r.cy][axis]<at)).size,2);
    assert.ok(d.rooms.filter(r=>!r.level).every(r=>r.cells.every(p=>!nearRift(site,p))));
    const spans=d.connections.filter(c=>c.level===0&&c.required&&c.path.some(p=>p[axis]===at));
    assert.ok(spans.length);
    for(const c of spans){
      const crossing=c.path.filter(p=>nearRift(site,p));
      assert.equal(new Set(crossing.map(p=>p[1-axis])).size,1);
      assert.equal(crossing.length,17);
    }
    assert.ok(d.validation.valid);
    assert.deepEqual(importDungeon(JSON.stringify(d)),d);
    const off=generateDungeon({...options,river:'off'}).levels[0];
    assert.ok(!off.riverBank&&!off.rift?.river);
  }
  const outside=generateDungeon({theme:'castle',river:'outside'});
  assert.ok(outside.levels[0].riverBank&&!outside.levels[0].rift);
});

test('keep shapes control chambers and the gated inner curtain without splitting the building',()=>{
  const outlines=new Set();
  for(const keepShape of ['square','round','octagon']){
    const d=generateDungeon({theme:'castle',rooms:14,river:'through',planForm:'Concentric castle',keepShape});
    const keep=d.rooms.filter(r=>r.structure==='keep'),{axis,at}=d.levels[0].rift;
    const {gallery,walls}=contours(d,0);
    assert.ok(gallery.length&&walls.some(w=>w.ward&&w.door));
    assert.equal(new Set(keep.map(r=>[r.cx,r.cy][axis]<at)).size,1);
    outlines.add(JSON.stringify(keep.map(r=>r.cells.length)));
    assert.equal(generateDungeon({theme:'castle',keepShape}).levels[0].keepShape,keepShape);
  }
  assert.equal(outlines.size,3);
});
