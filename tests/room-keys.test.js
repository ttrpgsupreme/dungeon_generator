import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {roomKeys} from '../src/illustration/room-keys.js';
import {importDungeon} from '../src/core/validation.js';

test('even-sized rooms centre the key on the floor instead of the nearest square',()=>{
  const cells=Array.from({length:48},(_,i)=>[i%8,Math.floor(i/8)]);
  const room={level:0,cx:4,cy:3,cells};
  const [badge]=roomKeys({rooms:[room],connections:[]},0);
  assert.deepEqual([badge.x,badge.y],[4,3]);
});

test('room one belongs to the westernmost opening and key numbers stay unique across floors',()=>{
  for(const theme of ['castle','monastery','tower','cavern','mine']){
    for(const entrances of [1,2,3]){
      const d=generateDungeon({theme,entrances,rooms:18,levels:2,seed:'west'+entrances});
      const first=d.entrances.slice().sort((a,b)=>a.opening[0][0]-b.opening[0][0])[0];
      assert.equal(d.rooms.find(r=>r.id===first.roomId).number,1);
      assert.deepEqual(d.rooms.map(r=>r.number).sort((a,b)=>a-b),Array.from({length:18},(_,i)=>i+1));
      assert.deepEqual(importDungeon(JSON.stringify(d)).rooms,d.rooms);
      for(const {room,x,y} of roomKeys(d,0)){
        assert.ok(room.cells.some(([u,v])=>u===Math.floor(x)&&v===Math.floor(y)));
        if(room.shape==='rectangle'&&!d.connections.some(c=>c.kind==='stairs'&&[c.a,c.b].includes(room.id)))
          assert.deepEqual([x,y],[room.x+room.w/2,room.y+room.h/2]);
      }
    }
  }
});
