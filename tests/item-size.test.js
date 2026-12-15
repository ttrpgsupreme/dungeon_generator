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

import {editTop,toWorld,validTop} from '../src/core/tabletop.js';
import {regenerateRoom} from '../src/core/generator.js';
test('tabletop drops follow furniture through edits, regeneration and save',()=>{
  const {d,id,x,y}=setup(),parent=m=>m.rooms.find(r=>r.id===id).assets[0];
  const desk=resizeItem(addItem(d,0,'desk',x,y),id,0,2,1);
  let m=addItem(desk,0,'folio',x+.5,y+.5);
  m=addItem(m,0,'inkpot',x+1.5,y+.5);
  assert.deepEqual(parent(m).top.map(t=>t.type),['folio','inkpot']);
  assert.equal(parent(desk).top,undefined);
  m=editTop(m,id,0,1,{size:.25});
  const before=toWorld(parent(m),parent(m).top[0]);
  m=moveItem(m,id,0,x+2,y+.5);
  assert.equal(toWorld(parent(m),parent(m).top[0]).x,before.x+1);
  assert.throws(()=>editTop(m,id,0,1,{u:parent(m).top[0].u,v:0}));
  const saved=structuredClone(parent(m));
  regenerateRoom(m,id);
  assert.deepEqual(parent(importDungeon(JSON.stringify(m))),saved);
  assert.equal(parent(editTop(m,id,0,1,null)).top.length,1);
});

test('generated rooms use distinct, contained tabletop props',()=>{
  const d=generateDungeon({theme:'monastery',seed:'book',rooms:18});
  const writing=d.rooms.find(r=>r.purpose==='Scriptorium');
  assert.ok(writing.assets.some(a=>a.type==='desk'&&a.top?.length));
  assert.ok(!writing.assets.some(a=>['inkpots','quill'].includes(a.type)));
  for(const room of d.rooms)for(const item of room.assets)for(const [i,o] of (item.top??[]).entries())
    assert.ok(validTop(item,o,item.top.slice(0,i)));
});
