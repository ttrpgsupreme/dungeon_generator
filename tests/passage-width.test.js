import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {floorSet,wallSegments} from '../src/core/geometry.js';
import {setPathWidth} from '../src/core/map-edit.js';
import {importDungeon} from '../src/core/validation.js';
import {widen} from '../src/core/passage-width.js';

test('all five widths carve the expected cross section and protect door jambs',()=>{
  const rooms=[4,18].map(x=>({level:0,cells:[[x,9],[x,10],[x,11]]}));
  const d={levels:[{width:24,height:21}],rooms};
  const c={level:0,path:Array.from({length:15},(_,i)=>[i+4,10])};
  for(let width=1;width<=5;width++){
    widen(d,c,width);
    const cells=[...c.path,...c.shoulders];
    assert.equal(cells.filter(([x])=>x===11).length,width);
    assert.equal(cells.filter(([x])=>x===5).length,1);
    assert.equal(cells.filter(([x])=>x===17).length,1);
  }
});

test('changing a passage updates floor and walls, survives saves and leaves routes intact',()=>{
  const d=generateDungeon({theme:'monastery',seed:'corridors'});
  assert.ok(new Set(d.connections.map(c=>c.width)).size>1);
  const c=d.connections.filter(c=>c.path).sort((a,b)=>b.path.length-a.path.length)[0];
  const narrow=setPathWidth(d,c.id,1),wide=setPathWidth(narrow,c.id,5);
  const loaded=importDungeon(JSON.stringify(wide));
  assert.ok(floorSet(loaded,0).size>floorSet(narrow,0).size);
  assert.notDeepEqual(wallSegments(loaded,0),wallSegments(narrow,0));
  assert.deepEqual(loaded.connections.find(p=>p.id===c.id),{...wide.connections.find(p=>p.id===c.id),width:5,path:c.path,doors:c.doors});
  assert.deepEqual(setPathWidth(loaded,c.id,1).connections,narrow.connections);
  assert.throws(()=>setPathWidth(d,c.id,6));
  wide.entrances[0].width=-1;
  assert.throws(()=>importDungeon(JSON.stringify(wide)));
});
