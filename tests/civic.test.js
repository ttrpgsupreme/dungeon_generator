import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';

for(const [planForm,special] of [['Town hall','Charter Archive'],['Magistrate’s court','Witness Room'],['Mayor’s house','Mayor’s Bedchamber']]){
  test(planForm+' has a working gallery and private meeting space',()=>{
    const d=generateDungeon({theme:'civic',rooms:7,seed:'moot',planForm});
    assert.equal(d.levels[0].planForm,planForm);
    assert.equal(d.rooms.find(r=>r.id===d.entrances[0].roomId).purpose,'Petition Lobby');
    assert.ok(d.rooms.some(r=>r.purpose===special));
    assert.ok(d.rooms.some(r=>r.purpose.endsWith('Office')&&r.assets.some(a=>a.type==='desk')));
    const hall=d.rooms.find(r=>r.purpose==='Hearing Hall');
    const seats=hall.assets.filter(a=>a.zone==='Public gallery');
    assert.ok(seats.length>=8);
    assert.ok(seats.every(a=>a.type==='chair'&&a.id&&Math.abs(a.x-hall.cx-.5)>=1));
    assert.equal(new Set(seats.map(a=>a.rotation)).size,1);
    assert.ok(hall.assets.some(a=>a.type==='lectern'));
    assert.ok(d.rooms.some(r=>['Council Chamber','Jury Room'].includes(r.purpose)&&r.assets.some(a=>a.type==='table')));
    assert.ok(importDungeon(JSON.stringify(d)).validation.valid);
  });
  test(planForm+' reserves a public entrance near the town centre',()=>{
    const d=generateDungeon({theme:'settlement',townSites:['inn','civic'],civicLayout:planForm,
      seed:'town meeting',river:'off',rooms:24,levels:1});
    const market=d.rooms.find(r=>r.plannedRole===1);
    const lobby=d.rooms.find(r=>r.siteTheme==='civic'&&r.purpose==='Petition Lobby');
    assert.equal(lobby.district,planForm);
    assert.ok(Math.hypot(lobby.cx-market.cx,lobby.cy-market.cy)<20);
    assert.ok(d.connections.some(c=>c.a===market.id&&c.b===lobby.id||c.b===market.id&&c.a===lobby.id));
    assert.ok(d.rooms.find(r=>r.purpose==='Hearing Hall').assets.some(a=>a.zone==='Public gallery'));
    assert.ok(importDungeon(JSON.stringify(d)).validation.valid);
  });
}
