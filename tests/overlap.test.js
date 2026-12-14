import test from 'node:test';
import assert from 'node:assert/strict';
import {detailMasks,fitInteriorProps} from '../src/illustration/renderer.js';
import {stairPlan} from '../src/core/stairs.js';
import {roomKeys} from '../src/illustration/room-keys.js';

test('floor cutouts cover rotated furniture and separate intersecting holes',()=>{
  const item={x:4,y:6,span:2,vertical:true,rotation:90,scale:.6};
  const masks=detailMasks([[item]],[{x:4.8,y:6,fixture:{symbol:'torch'}}],[]);
  assert.equal(masks.length,2);
  assert.ok(masks[0][0].w>.9&&masks[0][0].h<.6);
  const [vertical]=detailMasks([[{...item,rotation:0}]],[],[]);
  assert.equal(vertical[0].h,masks[0][0].w);
});

test('a long item fits its near end against a wall without modifying the saved item',()=>{
  const a={x:3,y:3,span:2,vertical:true,rotation:90,scale:.65};
  const [fit]=fitInteriorProps({assets:[a]},x=>x-2);
  assert.ok(fit.scale<.45);
  assert.equal(a.scale,.65);
  assert.equal(a.x,fit.x);
});

test('stair key leaves space for both stairs and the door lock',()=>{
  const cells=Array.from({length:49},(_,i)=>[i%7,Math.floor(i/7)]);
  const room={id:'a',level:0,cx:3,cy:3,cells};
  const connections=[{a:'a',b:'b',kind:'stairs'},{a:'a',b:'c',doors:[{a:[3,0],b:[4,0]}]}];
  const [key]=roomKeys({rooms:[room],connections},0);
  const [flight]=stairPlan({rooms:[room],connections}).get(room.id);
  assert.equal(flight.cells.length,2);
  for(const [x,y] of flight.cells){
    assert.ok(x===0||x===6||y===0||y===6);
    assert.ok(Math.hypot(key.x-x-.5,key.y-y-.5)>=key.limit+.6);
  }
  assert.ok(Math.hypot(key.x-3.5,key.y)>=key.limit+.46);
});
