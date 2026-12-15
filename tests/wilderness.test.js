import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {nearRift} from '../src/core/rift.js';
import {THEMES,ASSET_IDS} from '../src/content/themes.js';
import {stations} from '../src/content/stations.js';
import {wildIcons} from '../src/illustration/wild-icons.js';
import {tradeIcons} from '../src/illustration/trade-icons.js';
import {details} from '../src/illustration/details-icons.js';

test('all new items can actually appear in the appropriate rooms',()=>{
  const seen=new Set();
  for(const theme of Object.keys(THEMES)){
    const d=generateDungeon({theme,rooms:18,seed:'Westmarch'});
    for(const r of d.rooms)for(const a of r.assets){
      seen.add(a.type);
      for(const child of a.top??[])seen.add(child.type);
      for(const prop of [a.dressing?.prop,a.dressing?.extra])if(prop){
        assert.ok(ASSET_IDS.includes(prop)||Object.hasOwn(details,prop),prop);
        seen.add(prop);
      }
      assert.ok(ASSET_IDS.includes(a.type)||Object.hasOwn(details,a.type),a.type);
    }
    for(const name of Object.keys(stations[theme]??{}))assert.ok(d.rooms.some(r=>r.purpose===name),name);
  }
  for(const key of [...Object.keys(wildIcons),...Object.keys(tradeIcons)])assert.ok(seen.has(key),key);
});

test('major terrain varies by seed and crosses public passages without consuming rooms',()=>{
  for(const theme of ['glacier','basalt','tide']){
    let splits=0;
    for(let i=0;i<24;i++){
      const d=generateDungeon({theme,rooms:10,seed:'Bank'+i,entrances:3});
      assert.ok(d.validation.valid,d.validation.errors.join(', '));
      const l=d.levels[0];
      if(!l.rift)continue;
      splits++;
      const {at,axis}=l.rift;
      assert.ok(d.rooms.every(r=>r.cells.every(p=>!nearRift(l,p))));
      const spans=d.connections.filter(c=>c.required&&c.path.some(p=>p[axis]===at));
      assert.ok(spans.length>0);
      for(const c of spans){
        const crossing=c.path.filter(p=>nearRift(l,p));
        assert.equal(new Set(crossing.map(p=>p[1-axis])).size,1);
        assert.equal(crossing.length,9);
        assert.match(c.benefit,/bridge|arch|causeway/);
      }
      assert.deepEqual(importDungeon(JSON.stringify(d)),d);
    }
    assert.ok(splits>0&&splits<24);
  }
});
