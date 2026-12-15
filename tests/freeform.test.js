import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,regenerateContents} from '../src/core/generator.js';
import {addItem,transformItem,resizeItem,footprint} from '../src/core/map-edit.js';
import {importDungeon} from '../src/core/validation.js';
import {landmarkArea} from '../src/content/landmarks.js';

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
test('generated furniture clears foundry features before and after regeneration',()=>{
  const seen=new Set();
  for(let i=0;i<20;i++){
    const d=generateDungeon({theme:'foundry',seed:'mould'+i,rooms:15});
    for(let pass=0;pass<2;pass++){
      if(pass)regenerateContents(d);
      for(const r of d.rooms){
        const area=landmarkArea(r);
        if(!area)continue;
        seen.add(r.extraFeatures.find(f=>f.motif).motif);
        for(const a of r.assets)for(const [x,y] of footprint(a)){
          assert.ok(x<area.x||x>=area.x+area.width||y<area.y||y>=area.y+area.height,r.name+' '+a.type);
        }
      }
    }
  }
  assert.deepEqual([...seen].sort(),['casting','kiln','tanks']);
});
