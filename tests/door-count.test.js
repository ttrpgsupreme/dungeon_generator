import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {doorways,edgeKey,wallSegments} from '../src/core/geometry.js';
import {layout,setDoorCount,setDoor,setPathWidth} from '../src/core/map-edit.js';
import {importDungeon} from '../src/core/validation.js';
import {sceneDocument} from '../src/foundry/bundle.js';

for(const theme of ['monastery','castle','cavern']){
  test(theme+' door counts follow width, preserve locks and leave no duplicate wall in Foundry',()=>{
    const d=generateDungeon({theme,seed:'Griffon',rooms:12});
    const spans=doorways(d,0);
    const {c,ends}=layout(d,0).paths.find(p=>p.ends.some(m=>spans.get(m.edge)?.slots.length>=2));
    const m=ends.find(m=>spans.get(m.edge)?.slots.length>=2);
    const slots=spans.get(m.edge).slots;
    const count=model=>wallSegments(model,0).filter(s=>s.door&&(s.thresholdEdge===m.edge||slots.some(t=>t.edge===edgeKey(s.a,s.b)))).length;
    const locked=setDoor(d,c.id,m.side,'locked');
    assert.equal(count(locked),slots.length);
    const one=setDoorCount(locked,c.id,m.side,1);
    assert.equal(count(one),1);
    const panel=wallSegments(one,0).find(s=>s.thresholdEdge===m.edge);
    assert.deepEqual([panel.a,panel.b],[spans.get(m.edge).start,spans.get(m.edge).end]);
    assert.ok(panel.locked);
    const scene=sceneDocument(one,0,'map.png');
    assert.ok(scene.walls.some(w=>w.door===1&&w.ds===2&&w.c.join()===[...panel.a,...panel.b].map(v=>(v+2)*50).join()));
    assert.equal(count(importDungeon(JSON.stringify(one))),1);
    assert.equal(count(setDoorCount(one,c.id,m.side,null)),slots.length);
    assert.equal(count(setDoor(one,c.id,m.side,'none')),0);
    assert.throws(()=>setDoorCount(one,c.id,m.side,slots.length+1));
    const doc=sceneDocument(locked,0,'map.png');
    for(const {door} of slots){
      const pos=[...door.a,...door.b].map(v=>(v+2)*50).join();
      const walls=doc.walls.filter(w=>w.c.join()===pos);
      assert.equal(walls.length,1);
      assert.equal(walls[0].ds,2);
    }
  });
}

test('automatic and manual counts adapt when narrowing and widening a road',()=>{
  const d=generateDungeon({theme:'castle',seed:'Griffon',rooms:12});
  const {c,ends:[a]}=layout(d,0).paths[0];
  const count=model=>doorways(model,0).get(a.edge).count;
  const narrow=setPathWidth(d,c.id,1);
  assert.equal(count(narrow),1);
  assert.equal(count(setPathWidth(narrow,c.id,3)),3);
  const manual=setDoorCount(d,c.id,'a',2);
  assert.equal(count(setPathWidth(manual,c.id,1)),1);
  assert.equal(count(setPathWidth(setPathWidth(manual,c.id,1),c.id,3)),2);
  manual.connections[0].doorCounts.a=10;
  assert.throws(()=>importDungeon(JSON.stringify(manual)));
});
