import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,regenerateContents} from '../src/core/generator.js';
import {addItem,transformItem,resizeItem,moveItems} from '../src/core/map-edit.js';
import {importDungeon} from '../src/core/validation.js';
import {landmarkArea} from '../src/content/landmarks.js';

test('group drops preserve spacing and selection across rooms and reject invalid moves atomically',()=>{
  let d=generateDungeon({theme:'foundry',rooms:14});
  const [r,t]=d.rooms,i=r.assets.length;
  d=addItem(d,0,'counter',r.cx+.25,r.cy+.25,true);
  d=addItem(d,0,'chair',r.cx+.75,r.cy+.5,true);
  const refs=[{id:r.id,index:i+1},{id:r.id,index:i}];
  const before=JSON.stringify(d);
  assert.throws(()=>moveItems(d,refs,-r.cx-.5,0));
  assert.equal(JSON.stringify(d),before);
  const moved=moveItems(d,refs,t.cx-r.cx,t.cy-r.cy);
  const back=moveItems(importDungeon(JSON.stringify(moved.model)),moved.selection,.25,0);
  const [chair,desk]=back.selection.map(({id,index})=>{
    assert.equal(id,t.id);
    return back.model.rooms[1].assets[index];
  });
  assert.deepEqual([chair.type,desk.type,chair.x-desk.x,chair.y-desk.y,desk.x],['chair','counter',.5,.25,t.cx+.5]);
  assert.equal(JSON.stringify(d),before);
});

test('freeform drops, overlap, arbitrary angles, room transfers and exterior edits survive import and refurnishing',()=>{
  const d=generateDungeon({theme:'foundry',rooms:14});
  const [r,t]=d.rooms;
  const placed=addItem(d,0,'counter',r.cx+.318,r.cy+.722,true);
  const i=r.assets.length;
  assert.equal(placed.rooms[0].assets[i].x,r.cx+.318);
  const resized=resizeItem(placed,r.id,i,3.25,.75,true);
  const move=transformItem(resized,r.id,i,{rotation:-17.25,x:t.cx+.1201,y:t.cy+.25});
  assert.equal(move.id,t.id);
  const other=addItem(move.model,0,'font',t.cx+.1201,t.cy+.25,true);
  const saved=importDungeon(JSON.stringify(other));
  regenerateContents(saved);
  const a=saved.rooms[1].assets.find(o=>o.freeform&&o.type==='counter');
  assert.deepEqual([a.rotation,a.x,a.width],[342.75,t.cx+.1201,3.25]);
  const outside=transformItem(saved,t.id,saved.rooms[1].assets.indexOf(a),{x:.33,y:.54});
  assert.ok(importDungeon(JSON.stringify(outside.model)).validation.valid);
  assert.throws(()=>transformItem(resized,r.id,i,{x:-1}));
});
test('new foundries use editable equipment and legacy inlays still reserve floor space',()=>{
  const seen=new Set();
  const equipment={casting:'mouldbench',kiln:'firebox',tanks:'quenchvat'};
  for(let i=0;i<20;i++){
    const d=generateDungeon({theme:'foundry',seed:'mould'+i,rooms:15});
    for(let pass=0;pass<2;pass++){
      if(pass)regenerateContents(d);
      for(const r of d.rooms){
        const feature=r.extraFeatures?.find(f=>f.motif);
        if(!feature)continue;
        seen.add(feature.motif);
        assert.ok(feature.furnished);
        assert.equal(landmarkArea(r),undefined);
        assert.ok(r.assets.some(a=>a.type===equipment[feature.motif]&&a.id),r.name);
        assert.ok(landmarkArea({...r,extraFeatures:[{motif:feature.motif}]}));
      }
    }
  }
  assert.deepEqual([...seen].sort(),['casting','kiln','tanks']);
});
