import test from 'node:test';
import assert from 'node:assert/strict';
import {centres,landmarks,chooseCentre} from '../src/content/settlement.js';
import {generateDungeon} from '../src/core/generator.js';
import {attachLocation} from '../src/core/locations.js';
import {stairPlan} from '../src/core/stairs.js';
import {lightsFor} from '../src/core/lighting.js';
import {rng} from '../src/core/random.js';
import {importDungeon} from '../src/core/validation.js';
import {roomKeys} from '../src/illustration/room-keys.js';

test('local rolls include every centre and avoid trees underground',()=>{
  const roll=landscape=>new Set(Array.from({length:80},(_,i)=>chooseCentre({landscape},rng('site'+i))));
  assert.deepEqual(roll('fields'),new Set(Object.values(centres).slice(1)));
  assert.ok(!roll('caves').has(centres.tree));
});
for(const [purpose,landmark] of Object.entries(landmarks)){
  test(purpose+' has a clear footprint and links to an explorable location',()=>{
    const d=generateDungeon({theme:'settlement',townCenter:landmark.kind,seed:'Hearth',rooms:14,levels:1});
    const r=d.rooms.find(r=>r.purpose===purpose);
    assert.equal(r.discovery,landmark.clue);
    assert.equal(r.feature.effect,landmark.effect);
    assert.equal(r.district,purpose);
    assert.ok(!d.rooms.some(q=>q.purpose==='Market Green'));
    const distance=o=>Math.hypot(o.x-r.cx-.5,o.y-r.cy-.5);
    assert.ok(lightsFor(d,0).every(l=>distance(l)>=4.8));
    assert.ok(distance(roomKeys(d,0).find(k=>k.room===r))>=3.7);
    const {model,entry}=attachLocation(d,r.id,landmark.theme,landmark.access);
    const plan=stairPlan(importDungeon(JSON.stringify(model)));
    const flight=plan.get(r.id)[0];
    if(landmark.kind==='tree')assert.ok(distance(flight)>3);
    else assert.ok(flight.landmark&&distance(flight)===0);
    assert.ok(plan.get(entry).some(s=>s.connection===flight.connection));
  });
}
