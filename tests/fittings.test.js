import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {THEMES} from '../src/content/themes.js';
import {fixtures,workshopTypes,fixtureTypes} from '../src/content/fixtures.js';
import {libraryItems} from '../src/content/furniture-library.js';
import {addItem,transformItem} from '../src/core/map-edit.js';
import {importDungeon} from '../src/core/validation.js';

test('each generator uses reusable furnishings and every new item is represented',()=>{
  const seen=new Set();
  for(const theme of Object.keys(THEMES)){
    const types=new Set();
    for(const seed of ['iris','forge','brass']){
      const d=generateDungeon({theme,seed,rooms:15,levels:1,condition:'maintained'});
      assert.ok(d.validation.valid,theme);
      for(const a of d.rooms.flatMap(r=>r.assets))if(Object.hasOwn(fixtures,a.type)){
        types.add(a.type);seen.add(a.type);
      }
    }
    assert.ok(types.size,theme);
  }
  for(const type of workshopTypes)assert.ok(seen.has(type),type);
  for(const type of fixtureTypes)assert.ok(libraryItems.find(o=>o.type===type)?.rooms.length,type);
});

test('name shrines are separate objects, including when moved to other maps',()=>{
  const d=generateDungeon({theme:'catacomb',seed:'brass',rooms:15,levels:1,condition:'maintained'});
  const hall=d.rooms.find(r=>r.purpose==='Hall of Names');
  const shrines=hall.assets.filter(o=>o.type==='memorial');
  assert.equal(shrines.length,2);
  assert.ok(hall.assets.some(o=>o.type==='votives'));
  assert.notEqual(shrines[0].id,shrines[1].id);
  const inn=generateDungeon({theme:'inn',seed:'forge',rooms:10,levels:1});
  const room=inn.rooms[0];
  const placed=addItem(inn,0,'memorial',room.cx+.5,room.cy+.5,true);
  const moved=transformItem(placed,room.id,room.assets.length,{rotation:90,x:room.cx+1});
  const saved=importDungeon(JSON.stringify(moved.model));
  const item=saved.rooms.find(r=>r.id===room.id).assets[moved.index];
  assert.equal(item.type,'memorial');
  assert.equal(item.rotation,90);
});
