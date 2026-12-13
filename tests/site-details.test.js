import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {contours,floorSet,edgeKey} from '../src/core/geometry.js';
import {wallMaterial} from '../src/core/site-details.js';
import {reachable} from '../src/core/validation.js';
import {compileLevelData} from '../src/foundry/compiler.js';
import {relocateRoom} from '../src/core/relocate.js';
import {setPathWidth} from '../src/core/map-edit.js';

test('glazing passes light and vision only on surface building facades',()=>{
  for(const theme of ['monastery','castle']){
    const d=generateDungeon({theme,rooms:14,levels:2});
    const glass=contours(d,0).walls.filter(w=>w.window);
    assert.ok(glass.length&&glass.every(w=>!w.door&&!w.perimeter&&!w.ward));
    assert.ok(!contours(d,1).walls.some(w=>w.window));
    const scene=compileLevelData(d,0,'map.webp');
    assert.equal(scene.walls.filter(w=>w.move===20&&!w.sight&&!w.light).length,glass.length);
  }
});

test('rockfalls add dead ends without cutting routes or covering a room',()=>{
  for(const theme of ['cavern','mine','crypt','dragon','monastery']){
    const level=theme==='monastery'?1:0;
    const d=generateDungeon({theme,rooms:14,levels:2});
    const floor=floorSet(d,level),g=contours(d,level);
    const paths=d.connections.filter(c=>c.level===level&&c.path).flatMap(c=>c.path);
    const reserved=new Set([...d.rooms.filter(r=>r.level===level).flatMap(r=>r.cells),...paths].map(String));
    assert.ok(g.falls.length&&!g.walls.some(w=>w.window));
    assert.ok(g.falls.every(f=>f.cells.length>=4&&f.cells.every(p=>!reserved.has(String(p))&&floor.has(String(p)))));
    assert.ok(paths.every(p=>floor.has(String(p))));
    assert.equal(reachable(d.rooms,d.connections,d.entrances[0].roomId,true).size,d.rooms.length);
  }
  assert.equal(contours(generateDungeon({theme:'mine',seed:'trial2'}),0).falls.length,0);
});

test('each monster den has three reproducible wall finishes',()=>{
  for(const theme of ['dragon','spider','troll']){
    const sample=()=>Array.from({length:48},(_,seed)=>wallMaterial({seed,settings:{theme}},0,'rock'));
    assert.equal(new Set(sample()).size,3);
    assert.deepEqual(sample(),sample());
  }
});

for(const planForm of ['Great keep','Concentric castle']){
  test(planForm+' keeps individual rooms, paths and gates editable',()=>{
    const d=generateDungeon({theme:'castle',planForm,rooms:14,entrances:3});
    const chambers=d.rooms.filter(r=>r.structure==='keep');
    assert.ok(chambers.length>=4);
    const path=d.connections.find(c=>c.outdoor===false&&chambers.some(r=>r.id===c.a));
    const wider=setPathWidth(d,path.id,3);
    const moved=relocateRoom(wider,chambers[0].id,1,0);
    for(const model of [d,wider,moved]){
      const g=contours(model,0);
      assert.equal(model.rooms.length,14);
      assert.ok(g.gallery.length);
      assert.equal(g.walls.some(w=>w.ward&&w.door),planForm==='Concentric castle');
      assert.equal(new Set(g.walls.map(w=>edgeKey(w.a,w.b))).size,g.walls.length);
      assert.equal(reachable(model.rooms,model.connections,model.entrances[0].roomId,true).size,14);
    }
  });
}
