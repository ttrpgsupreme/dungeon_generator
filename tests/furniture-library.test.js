import {test} from 'node:test';
import assert from 'node:assert/strict';
import {objects} from '../src/content/composition.js';
import {groups,libraryItems,sizes,studies,variants,variantFor} from '../src/content/furniture-library.js';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {newItem,transformItem} from '../src/core/map-edit.js';

test('every selectable prop has a browser section and physical metadata',()=>{
  assert.deepEqual([...groups.keys()].sort(),[...objects.keys()].sort());
  assert.equal(Object.keys(studies).length,30);
  assert.deepEqual(Object.keys(sizes).sort(),[...objects.keys()].sort());
  for(const id of Object.keys(studies))assert.ok(objects.has(id),id);
  for(const o of libraryItems){
    assert.ok(o.category&&o.section&&o.anchor&&o.collision.every(n=>n>0));
    assert.deepEqual(o.size,o.feet.map(v=>v/5));
    assert.ok(Array.isArray(o.surface)&&Array.isArray(o.themes)&&Array.isArray(o.rooms));
  }
});

test('explicit construction beats condition and local wealth',()=>{
  for(const type of Object.keys(variants)){
    assert.ok(studies[type]);
    const room={design:{wealth:'wealthy'}},settings={theme:'inn'};
    assert.equal(variantFor({type},room,settings),1);
    room.design.condition='ruined';
    assert.equal(variantFor({type},room,settings),2);
    assert.equal(variantFor({type,artVariant:0},room,settings),0);
  }
});

test('map metadata survives movement and JSON import without exposing hidden surfaces',()=>{
  const d=generateDungeon({theme:'inn',seed:'Paint',rooms:8,levels:1,iconSet:'oak'});
  const r=d.rooms.find(r=>r.assets.some(a=>a.type==='table'));
  const i=r.assets.findIndex(a=>a.type==='table'),a=r.assets[i];
  Object.assign(a,{group:'Dining',hidden:true,editLocked:true,artVariant:2});
  assert.equal(newItem(d,0,'mug',a.x,a.y,true).slot,undefined);
  const saved=importDungeon(JSON.stringify(d));
  assert.deepEqual(saved.rooms.find(x=>x.id===r.id).assets[i],a);
  const moved=transformItem(saved,r.id,i,{hidden:false,editLocked:false,rotation:25});
  const copy=moved.model.rooms.find(x=>x.id===moved.id).assets[moved.index];
  assert.equal(copy.group,'Dining');assert.equal(copy.artVariant,2);assert.equal(copy.rotation,25);
});
