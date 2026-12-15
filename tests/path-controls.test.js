import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {rotateRoom} from '../src/core/relocate.js';
import {editPath,connectPaths,layout} from '../src/core/map-edit.js';
import {importDungeon} from '../src/core/validation.js';

const d=generateDungeon({theme:'castle',seed:'Griffon',condition:'maintained',rooms:12});
const save=m=>importDungeon(JSON.stringify(m));

test('quarter turn rotates a room and its furniture without changing the source',()=>{
  const r=d.rooms[0],turned=save(rotateRoom(d,r.id)),q=turned.rooms[0];
  assert.deepEqual([q.w,q.h],[r.h,r.w]);
  assert.equal(q.assets[0].rotation,(r.assets[0].rotation+90)%360);
  assert.deepEqual(rotateRoom(turned,r.id,-1).rooms[0].cells,r.cells);
});

test('bends survive subsequent edits and a shared path can take an endpoint',()=>{
  const id=d.connections[0].id;
  const first=editPath(d,id,{via:[17,21]});
  const second=save(editPath(first,id,{via:[19,21]}));
  assert.deepEqual(second.connections[0].bends,[[17,21],[19,21]]);
  const joined=save(editPath(d,id,{side:'a',join:'passage-0-3',point:[12,19]}));
  assert.deepEqual(joined.connections[0].path.slice(0,6),joined.connections[3].path.slice(-6).reverse());
  assert.deepEqual(joined.connections[3].bends,[[12,19]]);
});

test('new paths can start on a wall and end on a wall or a path',()=>{
  const {sides}=layout(d,0);
  for(const end of [sides.at(-1),{id:'passage-0-2',index:5}]){
    const m=save(connectPaths(d,0,sides[0],end));
    const c=m.connections.at(-1);
    assert.equal(c.a,sides[0].id);
    assert.deepEqual(c.doors[0],sides[0].door);
    if(end.edge)assert.deepEqual(c.doors[1],end.door);
    else assert.deepEqual(c.bends,[d.connections[2].path[5]]);
  }
});

test('a shortcut joins two path cells without moving either existing route',()=>{
  const m=save(connectPaths(d,0,{id:'passage-0-0',index:6},{id:'passage-0-2',index:5}));
  assert.equal(m.connections.length,d.connections.length+1);
  for(const i of [0,2]){
    assert.deepEqual(m.connections[i].path,d.connections[i].path);
    assert.ok(m.connections.at(-1).bends.some(p=>p.join()===m.connections[i].bends[0].join()));
  }
});
