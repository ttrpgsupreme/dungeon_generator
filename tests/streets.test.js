import test from 'node:test';
import assert from 'node:assert/strict';
import {cases} from '../docs/street-cases.js';
import {generateDungeon} from '../src/core/generator.js';
import {layout,editPath,planPath,setPathWidth} from '../src/core/map-edit.js';
import {planDeletion} from '../src/core/delete.js';
import {importDungeon} from '../src/core/validation.js';
import {roadWidths,traffic} from '../src/core/roads.js';
import {crossings} from '../src/core/crossings.js';
import {wallSegments} from '../src/core/geometry.js';
import {roomJournalHTML} from '../src/foundry/compiler.js';

test('all surveyed street plans produce connected addresses and scale-appropriate tracks',()=>{
  const types=new Set(),shapes=new Set();
  for(const fixture of cases(1)){
    const d=generateDungeon({...fixture,seed:'same-borough',townCenter:'well',landscape:'fields',entrances:2});
    const l=d.levels[0];
    assert.equal(l.streetPlan,fixture.settlementPattern);
    assert.ok(d.validation.valid,d.validation.errors.join());
    const g=layout(d,0),served=new Set(),usage=new Map();
    for(const {c,ends} of g.paths){
      types.add(c.roadClass);
      const [low,high]=roadWidths[c.roadClass];
      assert.ok(c.roadWidth>=low&&c.roadWidth<=high);
      assert.equal(ends.length,c.roomId?1:2);
      for(const m of ends)served.add(m.id);
      for(const p of c.path){
        const id=p.join(),owner=g.owners.get(id);
        if(owner)assert.ok([c.a,c.b,c.roomId].includes(owner));
        else usage.set(id,1+(usage.get(id)??0));
      }
    }
    assert.ok(g.rooms.every(r=>served.has(r.id)));
    assert.ok([...usage.values()].some(n=>n>1));
    shapes.add(g.rooms.map(r=>[r.cx,r.cy].join()).join('|'));
    if(fixture.settlementPattern==='riverside'){
      assert.equal(l.rift.axis,1);
      const spans=crossings(d,l);
      assert.ok(spans.length>0&&spans.every(t=>t.hi-t.lo<=3));
    }
  }
  assert.equal(shapes.size,9);
  assert.deepEqual(types,new Set(Object.keys(roadWidths)));
});

test('setback, alleys, surface, street width and automatic terrain respect explicit choices',()=>{
  const opts={...cases(1)[0],alleyFrequency:'none',roadSurface:'gravel'};
  const a=generateDungeon({...opts,roadWidth:'narrow'}),b=generateDungeon({...opts,roadWidth:'wide'});
  assert.deepEqual(a.connections.map(c=>c.path),b.connections.map(c=>c.path));
  assert.ok(a.connections.every((c,i)=>c.roadClass!=='alley'&&c.roadWidth<b.connections[i].roadWidth));
  assert.equal(a.settings.roadSurface,'gravel');
  const c=generateDungeon({...opts,openSpace:'high',buildingSetback:'high',streetIrregularity:'high',roadDensity:'low'});
  assert.notDeepEqual(a.rooms.map(r=>r.cx),c.rooms.map(r=>r.cx));
  const river=generateDungeon({...opts,settlementPattern:'riverside',river:'auto'});
  assert.equal(river.levels[0].rift.axis,1);
  assert.equal(generateDungeon({...opts,settlementPattern:'riverside',river:'off'}).levels[0].rift,undefined);
  assert.equal(generateDungeon({...opts,settlementPattern:'fortified',defences:'open'}).levels[0].enclosure,'open');
});

test('local load deters parallel strips, drops duplicate shortcuts and preserves essential access',()=>{
  const net=traffic(new Map(),new Map(),new Set(),{});
  const path=Array.from({length:9},(_,i)=>[i,4]);
  assert.ok(net.accept({path,required:true}));
  assert.ok(net.get('4,5')>net.get('4,7'));
  assert.equal(net.accept({path,required:false}),false);
  assert.ok(net.accept({path,required:true}));
});

test('street edits retain road data, allow exact manual widths and export doors and journal routes',()=>{
  const d=generateDungeon(cases(1)[0]),g=layout(d,0);
  const {c}=g.paths.find(p=>p.c.avenue);
  const via=c.path.filter(p=>!g.owners.has(p.join()))[3];
  const original=JSON.stringify(d);
  const preview=planPath(d,g,c.id,{via});
  assert.equal(JSON.stringify(d),original);
  const moved=editPath(d,c.id,{via});
  assert.deepEqual(moved.connections.find(q=>q.id===c.id).path,preview.path);
  const changed=setPathWidth(moved,c.id,3);
  const edited=changed.connections.find(q=>q.id===c.id);
  assert.equal(edited.width,3);assert.equal(edited.roadWidth,undefined);
  assert.deepEqual(importDungeon(JSON.stringify(changed)),changed);
  assert.ok(wallSegments(changed,0).some(w=>w.door));
  assert.match(roomJournalHTML(changed,changed.rooms.find(r=>r.id===c.a)),/primary route/);
  const alley=changed.connections.find(q=>q.roadClass==='alley');
  const {next}=planDeletion(changed,'path',alley.id);
  assert.ok(next.validation.valid&&!next.connections.some(q=>q.id===alley.id));
});
