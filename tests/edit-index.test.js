import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {layout} from '../src/core/map-edit.js';
import {editEntries} from '../src/ui/edit-index.js';

test('duplicate furnishings retain individual labels, indices and focus points',()=>{
  const assets=[1,3].map(x=>({x,y:5,type:'chest'}));
  const entries=editEntries('items',{rooms:[{id:'r',name:'Vault',number:7,assets}]});
  assert.notEqual(entries[0].title,entries[1].title);
  entries.forEach(({index,id,bounds,detail},i)=>{
    assert.equal(id,'r');
    assert.equal(index,i);
    assert.match(detail,/Room 7.*Vault/);
    assert.equal(bounds.x+bounds.w/2,assets[i].x);
  });
});

test('path index includes entrances and focuses the entire route on each floor',()=>{
  const model=generateDungeon({rooms:24,levels:2,seed:'Emberworks'});
  for(const floor of model.levels){
    const graph=layout(model,floor.index);
    const rows=editEntries('paths',graph);
    assert.equal(rows.length,graph.paths.length);
    for(const {id,title,bounds:b} of rows){
      assert.ok(!title.includes('undefined'));
      assert.ok(graph.paths.find(p=>p.c.id===id).line.every(([x,y])=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h));
    }
  }
});
