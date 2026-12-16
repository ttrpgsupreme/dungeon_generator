import {contours,floorSet} from '../src/core/geometry.js';
import {villageSites} from '../src/illustration/village.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {landmarks} from '../src/content/settlement.js';

test('prison ranges have small dead-end cells and independent service rooms',()=>{
  for(const planForm of ['Inspection wings','Parallel cell blocks','Exercise court']){
    const d=generateDungeon({theme:'prison',rooms:36,levels:2,entrances:3,seed:'bay',planForm});
    assert.ok(d.validation.valid);
    const room=id=>d.rooms.find(r=>r.id===id);
    assert.equal(room(d.entrances[0].roomId).purpose,'Intake Hall');
    for(const purpose of ['Exercise Yard','Mess Hall','Kitchen','Interrogation Room','Solitary Cell'])
      assert.ok(d.rooms.some(r=>r.purpose===purpose));
    const cells=d.rooms.filter(r=>r.purpose==='Cell Block'||r.purpose.endsWith(' Cell'));
    assert.ok(cells.length>=12);
    for(const r of cells){
      assert.equal(r.w,3);
      assert.ok(r.h<=5);
      assert.ok(!d.entrances.some(e=>e.roomId===r.id));
      const links=d.connections.filter(c=>[c.a,c.b].includes(r.id));
      assert.equal(links.length,1);
      assert.equal(room(links[0].a).purpose,'Guard Hall');
      assert.deepEqual(links[0].doorEnds,{a:false,b:true});
    }
    assert.deepEqual(importDungeon(JSON.stringify(d)),d);
  }
});

test('rare geology spans the map without replacing the town landmark',()=>{
  for(const [seed,expected] of [['odd0',undefined],['odd97','springs'],['odd5','basalt']]){
    const d=generateDungeon({theme:'settlement',rooms:14,levels:1,seed});
    const centre=d.rooms.find(r=>r.plannedRole===1);
    assert.equal(d.levels[0].geography,expected);
    assert.equal(centre.oddity,undefined);
    assert.equal(generateDungeon(d.settings).levels[0].geography,expected);
    assert.equal(importDungeon(JSON.stringify(d)).levels[0].geography,expected);
    if(landmarks[centre.purpose])assert.equal(centre.discovery,landmarks[centre.purpose].clue);
    if(!expected)continue;
    const level=d.levels[0],{walls}=contours(d,0);
    const sites=villageSites(d,floorSet(d,0),walls).filter(s=>s.kind===expected);
    const xs=sites.map(s=>s.x);
    assert.ok(Math.max(...xs)-Math.min(...xs)>level.width*.5);
  }
});
