import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,regenerateContents,regenerateRoom,History,toggleWater,advanceTurn,normalizeSettings} from '../src/core/generator.js';
import {importDungeon,validateDungeon,reachable} from '../src/core/validation.js';
import {wallSegments,floorSet,edgeKey} from '../src/core/geometry.js';
import {compileLevelData,roomOutline,roomJournalHTML,createFoundryDungeon} from '../src/foundry/compiler.js';

test('seed and normalized settings reproduce the complete model',()=>{
  const a=generateDungeon({seed:'The Last Vigil',rooms:35,levels:3});
  assert.deepEqual(a,generateDungeon({seed:'The Last Vigil',rooms:35,levels:3}));
  assert.notDeepEqual(a,generateDungeon({seed:'The Next Vigil',rooms:35,levels:3}));
});
test('illustration and optional adventure settings cannot change geometry',()=>{
  const a=generateDungeon(),b=generateDungeon({palette:'midnight',density:10,clues:false,factions:false});
  assert.deepEqual(a.rooms.map(r=>r.cells),b.rooms.map(r=>r.cells));assert.deepEqual(a.connections,b.connections);
  assert.equal(b.clues.length,0);assert.equal(b.factions.length,0);
});
test('boundary sizes and every theme produce reachable, nonoverlapping floors',()=>{
  for(const theme of ['monastery','fortress','crypt','cavern'])for(const rooms of [5,15,40,80,150])for(const levels of [1,3]){
    const d=generateDungeon({seed:`boundary-${theme}-${rooms}-${levels}`,theme,rooms,levels,entrances:3});
    assert.equal(d.rooms.length,rooms);assert.equal(d.validation.valid,true,JSON.stringify(d.validation));
    assert.equal(reachable(d.rooms,d.connections,d.rooms[0].id,true).size,rooms);
    assert.ok(d.validation.cycles>0);
    for(let l=0;l<d.levels.length-1;l++)assert.equal(d.connections.filter(c=>c.kind==='stairs'&&d.rooms.find(r=>r.id===c.a).level===l).length,2);
  }
});
test('three clue sources are distinct and public; removing one is a validation error',()=>{
  const d=generateDungeon({rooms:5});assert.equal(new Set(d.clues.map(c=>c.roomId)).size,3);
  assert.ok(d.clues.every(c=>!c.checkRequired));d.clues.pop();assert.equal(validateDungeon(d).valid,false);
});
test('locked room edits survive all content regeneration',()=>{
  const d=generateDungeon(),room=d.rooms[0];room.name='Richard’s observatory';room.locked=true;
  const snapshot=structuredClone(room),other=structuredClone(d.rooms[1]);regenerateContents(d);
  assert.deepEqual(room,snapshot);assert.notDeepEqual(d.rooms[1],other);
  const geometry=structuredClone(d.connections);regenerateRoom(d,d.rooms[1].id);assert.deepEqual(d.connections,geometry);
});
test('undo and redo include geometry changes, locks, water and turn proposals',()=>{
  const history=new History(generateDungeon()),original=structuredClone(history.model);
  history.commit(toggleWater);const wet=structuredClone(history.model);assert.notDeepEqual(wet,original);
  history.undo();assert.deepEqual(history.model,original);history.redo();assert.deepEqual(history.model,wet);
  history.commit(advanceTurn);assert.equal(history.model.turn,1);assert.equal(history.model.events.length,2);
  history.undo();assert.equal(history.model.turn,0);history.commit(m=>{m.name='Changed';});assert.equal(history.redo(),false);
});
test('all external floor edges have matching walls except deliberate entrances',()=>{
  const d=generateDungeon(),floor=floorSet(d,0),walls=wallSegments(d,0),units=new Set();
  for(const s of walls.filter(w=>!w.door)){
    const dx=Math.sign(s.b[0]-s.a[0]),dy=Math.sign(s.b[1]-s.a[1]),length=Math.abs(s.b[0]-s.a[0])+Math.abs(s.b[1]-s.a[1]);
    for(let i=0;i<length;i++)units.add(edgeKey([s.a[0]+i*dx,s.a[1]+i*dy],[s.a[0]+(i+1)*dx,s.a[1]+(i+1)*dy]));
  }
  const openings=new Set(d.entrances.map(e=>edgeKey(...e.opening)));
  for(const id of floor){const [x,y]=id.split(',').map(Number);for(const [n,a,b] of [[[x,y-1],[x,y],[x+1,y]],[[x+1,y],[x+1,y],[x+1,y+1]],[[x,y+1],[x,y+1],[x+1,y+1]],[[x-1,y],[x,y],[x,y+1]]]){
    if(!floor.has(n.join(',')))assert.ok(units.has(edgeKey(a,b))||openings.has(edgeKey(a,b)));
  }}
});
test('compiled data uses native v14 levels, aligned walls and public-safe metadata',()=>{
  const d=generateDungeon(),{scene,walls,regions}=compileLevelData(d,0,'storage/dungeon/map.png');
  assert.equal(scene.levels[0].background.src,'storage/dungeon/map.png');assert.equal(scene.grid.size,50);
  assert.equal(scene.levels[0]._id.length,16);
  assert.equal(walls.length,wallSegments(d,0).length);assert.ok(walls.every(w=>w.c.every(n=>n%50===0)));
  assert.ok(walls.some(w=>w.door===2));assert.ok(walls.some(w=>w.door===1));
  assert.equal(regions.length,d.rooms.length);assert.ok(roomOutline(d.rooms[0]).length>=8);
  const json=JSON.stringify({scene,regions});for(const text of [d.revelations[0].text,d.clues[0].text,d.rooms[0].description])assert.equal(json.includes(text),false);
  assert.equal(Object.hasOwn(scene.flags['dungeon-architect'],'model'),false);
});
test('journal content escapes editable HTML and retains route links',()=>{
  const d=generateDungeon();d.rooms[0].description='<img src=x onerror=alert(1)>';
  const html=roomJournalHTML(d,d.rooms[0]);assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img'));assert.ok(html.includes('Routes'));
});
test('portable models round trip and invalid imports cannot reach the renderer',()=>{
  const d=generateDungeon({theme:'cavern',rooms:30,levels:3});assert.deepEqual(importDungeon(JSON.stringify(d)),d);
  for(const patch of [{schemaVersion:99},{rooms:[]},{levels:[{index:0,width:1e9,height:20}]},{connections:[{a:'missing'}]}])assert.throws(()=>importDungeon(JSON.stringify({...d,...patch})));
  const bad=structuredClone(d);bad.rooms[0].assets[0].x=1e8;assert.throws(()=>importDungeon(JSON.stringify(bad)));
});
test('settings clamp hostile, missing and nonfinite numeric inputs',()=>{
  const s=normalizeSettings({rooms:Infinity,levels:300,density:NaN,entrances:-2,theme:'missing',seed:'   '});
  assert.equal(s.rooms,20);assert.equal(s.levels,3);assert.equal(s.density,65);assert.equal(s.entrances,1);assert.equal(s.theme,'monastery');assert.equal(s.seed,'840291');
});

function fakeServices({failType,failUpload=false,isGM=true}={}){
  const log=[],documents=[],services={isGM,randomID:()=>`id${String(log.length).padStart(14,'0')}`,notify:()=>{},canvas:()=>({}),renderMap:async()=>{},canvasBlob:async()=>new Blob(['image']),
    FilePicker:{uploadPersistent:async()=>{if(failUpload)throw new Error('Host rejected upload');return {path:'storage/background.png'};}}};
  services.JournalEntry={create:async data=>{
    log.push('journal');const pages=data.pages.map((p,i)=>({...p,id:`page${i}`,uuid:`JournalEntry.journal.JournalEntryPage.page${i}`,getFlag:(_,name)=>p.flags?.['dungeon-architect']?.[name],update:async patch=>log.push('overview')}));
    const doc={id:'journal',pages,updateEmbeddedDocuments:async()=>{},setFlag:async()=>{},delete:async()=>log.push('delete-journal')};documents.push(data);return doc;
  }};
  services.Scene={create:async data=>{log.push('scene');documents.push(data);return {id:'scene',uuid:'Scene.scene',createEmbeddedDocuments:async type=>{log.push(type);if(type===failType)throw new Error('Injected failure');},update:async()=>{},delete:async()=>log.push('delete-scene')};}};
  return {services,log,documents};
}
test('compilation creates the model only in a private journal and never activates a scene',async()=>{
  const {services,log,documents}=fakeServices(),result=await createFoundryDungeon(generateDungeon(),services);
  assert.equal(documents[0].ownership.default,0);assert.ok(documents[0].flags['dungeon-architect'].model);assert.equal(result.scenes.length,1);assert.ok(log.includes('Note'));assert.ok(!log.some(s=>s.startsWith('delete')));assert.equal(documents[1].active,undefined);
});
test('mid-compilation failure rolls back only newly created documents in reverse order',async()=>{
  const {services,log}=fakeServices({failType:'Wall'});
  await assert.rejects(createFoundryDungeon(generateDungeon(),services),/Injected failure.*Uploaded backgrounds remain/);
  assert.deepEqual(log.slice(-2),['delete-scene','delete-journal']);
});
test('upload failure cleans private draft journal; player compilation is rejected before side effects',async()=>{
  const {services,log}=fakeServices({failUpload:true});await assert.rejects(createFoundryDungeon(generateDungeon(),services),/Host rejected upload/);assert.ok(log.includes('delete-journal'));assert.ok(!log.includes('scene'));
  const other=fakeServices({isGM:false});await assert.rejects(createFoundryDungeon(generateDungeon(),other.services),/Only the GM/);assert.equal(other.log.length,0);
});
