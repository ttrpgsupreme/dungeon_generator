import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {vegetation,editPlants} from '../src/core/vegetation.js';
import {villageSites} from '../src/illustration/village.js';
import {floorSet,contours} from '../src/core/geometry.js';
import {libraryItems} from '../src/content/furniture-library.js';
import {plants} from '../src/content/plants.js';
import {roomAt} from '../src/illustration/renderer.js';
import {pierPlan} from '../src/core/coast.js';

test('all four coasts link the quay, office, outer wall and street on the same axis',()=>{
  for(const coastSide of ['west','east','north','south'])for(const harbourSize of ['large','grand']){
    const d=importDungeon(JSON.stringify(generateDungeon({theme:'settlement',seed:'sea',river:'coast',
      rooms:22,entrances:3,coastSide,harbourSize,defences:harbourSize==='large'?'curtain':'palisade'})));
    const level=d.levels[0],gate=d.entrances[0];
    assert.equal(level.coastSide,coastSide);
    const {depth,mid,arms,toMap,local}=pierPlan(level,gate.opening);
    assert.ok(arms.length>0);
    const [x,y]=toMap(8,mid+arms[0]);
    assert.equal(roomAt(d,0,x+2,y+2,true).id,gate.roomId);
    assert.equal(contours(d,0).walls.filter(w=>w.perimeter&&w.door).length,3);
    for(const [u,v] of gate.opening)assert.equal(local(u,v)[0],depth+3);
    assert.ok(d.rooms.every(r=>r.level||r.cells.every(([a,b])=>local(a+.5,b+.5)[0]>=depth)));
  }
});

test('waterfront plans reserve the western approach and keep trees out of the sea',()=>{
  for(const river of ['coast','shore'])for(const rooms of [8,22,65,120]){
    const d=importDungeon(JSON.stringify(generateDungeon({theme:'settlement',seed:'sea',rooms,river,levels:2})));
    assert.equal(d.levels[0].coast,river);
    assert.ok(!d.levels[0].rift);
    const e=d.entrances[0];
    assert.equal(e.name,river==='coast'?'Fishing Wharf':'Beach Road');
    assert.equal(e.opening[0][0],23);
    if(river==='coast'){
      const office=roomAt(d,0,7,2+(e.opening[0][1]+e.opening[1][1])/2,true);
      assert.equal(office.id,e.roomId);
      assert.match(office.name,/Harbour Office/);
    }
    assert.ok(d.rooms.every(r=>r.level||r.x>=20));
    const sites=villageSites(d,floorSet(d,0),contours(d,0).walls);
    assert.ok(sites.filter(s=>['tree','bush'].includes(s.kind)).every(s=>s.x-s.a>=20));
  }
});

test('edited foliage overrides generated sites through save, deletion and import',()=>{
  for(const type of Object.keys(plants))assert.ok(libraryItems.find(o=>o.type===type)?.rooms.length);
  const d=generateDungeon({theme:'settlement',seed:'twigs',rooms:12});
  function list(d){
    const v=vegetation(d,0);
    v.add('tree',4,4,1.8);v.add('bush',8,8,.6);
    return v.items();
  }
  const [a,b]=list(d);
  const next=editPlants(d,0,[{...a,x:9,rotation:90},{id:b.id,removed:true},
    {...b,id:'placed/1',type:'deadoak'}]);
  const saved=importDungeon(JSON.stringify(next));
  assert.deepEqual(list(saved).map(o=>[o.type,o.x]),[[a.type,9],['deadoak',8]]);
  assert.equal(list(d)[0].x,4);
  assert.throws(()=>editPlants(d,0,[{...a,x:-1}]));
  assert.throws(()=>editPlants(d,0,[{...a,width:700}]));
});
