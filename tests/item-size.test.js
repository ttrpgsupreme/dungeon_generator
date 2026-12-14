import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {addItem,moveItem,resizeItem,footprint} from '../src/core/map-edit.js';

function setup(){
  const d=generateDungeon({theme:'inn',rooms:16});
  for(const r of d.rooms.filter(r=>!r.level)){
    if(d.connections.some(c=>c.kind==='stairs'&&[c.a,c.b].includes(r.id)))continue;
    r.assets=[];
    const free=new Set(r.cells.map(String));
    for(const link of [...d.connections,...d.entrances])for(const p of link.path??[])free.delete(String(p));
    free.delete(String([r.cx,r.cy]));
    for(const [x,y] of r.cells)if([0,1,2,3].every(i=>free.has(String([x+i,y])))){
      return {d,id:r.id,x,y};
    }
  }
  throw new Error('Missing test space');
}
test('a counter can grow along one axis and survive a save and reload',()=>{
  const {d,id,x,y}=setup();
  const placed=addItem(d,0,'counter',x,y);
  const large=resizeItem(placed,id,0,3.75,.75);
  const saved=importDungeon(JSON.stringify(large)).rooms.find(r=>r.id===id).assets[0];
  assert.equal(saved.width,3.75);
  assert.equal(saved.depth,.75);
  assert.equal(footprint(saved).length,4);
  assert.throws(()=>addItem(large,0,'font',x+3,y));
  assert.throws(()=>resizeItem(placed,id,0,1.1,1));
  assert.throws(()=>resizeItem(placed,id,0,12,12));
  assert.equal(placed.rooms.find(r=>r.id===id).assets[0].width,1);
});
test('two quarter-sized props can share a square without overlapping',()=>{
  const {d,id,x,y}=setup();
  let m=resizeItem(addItem(d,0,'font',x,y),id,0,.25,.25);
  m=resizeItem(addItem(m,0,'candles',x+1,y),id,1,.25,.25);
  m=moveItem(m,id,1,x+.625,y+.125);
  assert.ok(m.validation.valid);
  assert.throws(()=>moveItem(m,id,1,x+.125,y+.125));
});
