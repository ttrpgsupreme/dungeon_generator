import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {pitches} from '../src/illustration/courts.js';

test('market pitches are stable and leave street centres and neighbouring stalls clear',()=>{
  const d=generateDungeon({theme:'settlement',levels:1,rooms:18,seed:'reed',townCenter:'market',condition:'maintained'});
  const r=d.rooms.find(room=>room.purpose==='Market Green');
  const plan=pitches(d,r);
  assert.ok(plan.length>=3);
  assert.deepEqual(pitches(d,r),plan);
  for(const s of plan){
    for(const other of plan)if(s!==other)
      assert.ok(Math.hypot(s.u-other.u,s.v-other.v)>s.size+other.size);
    for(const c of [...d.connections,...d.entrances]){
      if(c.level!==r.level||c.kind==='secret')continue;
      for(const [x,y] of c.path??[])
        assert.ok(Math.hypot(x-r.cx-s.u,y-r.cy-s.v)>s.size);
    }
  }
});
