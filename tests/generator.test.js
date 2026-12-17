import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,regenerateContents,regenerateRoom,History,toggleWater,advanceTurn,normalizeSettings} from '../src/core/generator.js';
import {importDungeon,validateDungeon,reachable} from '../src/core/validation.js';
import {wallSegments,gridSegments,floorSet,edgeKey} from '../src/core/geometry.js';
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
    for(let l=0;l<d.levels.length-1;l++){
      const links=d.connections.filter(c=>c.kind==='stairs'&&d.rooms.find(r=>r.id===c.a).level===l);
      assert.ok(links.length===1||links.length===2);
      assert.ok(links.some(c=>c.access!=='ladder'));
    }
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
  const d=generateDungeon(),floor=floorSet(d,0),walls=gridSegments(d,0),units=new Set();
  for(const s of walls.filter(w=>!w.door)){
    const dx=Math.sign(s.b[0]-s.a[0]),dy=Math.sign(s.b[1]-s.a[1]),length=Math.abs(s.b[0]-s.a[0])+Math.abs(s.b[1]-s.a[1]);
    for(let i=0;i<length;i++)units.add(edgeKey([s.a[0]+i*dx,s.a[1]+i*dy],[s.a[0]+(i+1)*dx,s.a[1]+(i+1)*dy]));
  }
  const openings=new Set();
  for(const {opening:[a,b]} of d.entrances){
    const dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);
    for(let i=0;i<Math.hypot(b[0]-a[0],b[1]-a[1]);i++)
      openings.add(edgeKey([a[0]+dx*i,a[1]+dy*i],[a[0]+dx*(i+1),a[1]+dy*(i+1)]));
  }
  for(const edge of openings)assert.ok(!units.has(edge));
  for(const id of floor){const [x,y]=id.split(',').map(Number);for(const [n,a,b] of [[[x,y-1],[x,y],[x+1,y]],[[x+1,y],[x+1,y],[x+1,y+1]],[[x,y+1],[x,y+1],[x+1,y+1]],[[x-1,y],[x,y],[x,y+1]]]){
    if(!floor.has(n.join(',')))assert.ok(units.has(edgeKey(a,b))||openings.has(edgeKey(a,b)));
  }}
});
test('compiled data uses native v14 levels, aligned walls and public-safe metadata',()=>{
  const d=generateDungeon(),{scene,walls,regions}=compileLevelData(d,0,'storage/dungeon/map.png');
  assert.equal(scene.levels[0].background.src,'storage/dungeon/map.png');assert.equal(scene.grid.size,50);
  assert.equal(scene.levels[0]._id.length,16);
  assert.equal(walls.length,wallSegments(d,0).length);assert.deepEqual(walls.map(w=>w.c),wallSegments(d,0).map(w=>[...w.a,...w.b].map(n=>Math.round((n+2)*50))));
  assert.ok(walls.some(({c})=>c[0]!==c[2]&&c[1]!==c[3]));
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

test('fresh seeds grow distinct floor outlines with independent approaches',()=>{
  const outlines=new Set();
  for(let i=0;i<24;i++){
    const d=generateDungeon({seed:'growth-'+i,rooms:16,entrances:3});
    assert.equal(new Set(d.entrances.map(e=>e.roomId)).size,3);
    assert.equal(d.connections.filter(c=>c.required).length,15);
    outlines.add(JSON.stringify(d.rooms.map(r=>[r.cx,r.cy,r.w,r.h])));
    for(const room of d.rooms){
      const outline=roomOutline(room,1);
      let twiceArea=0;
      for(let j=0;j<outline.length;j+=2){
        const k=(j+2)%outline.length;
        twiceArea+=outline[j]*outline[k+1]-outline[k]*outline[j+1];
      }
      assert.equal(Math.abs(twiceArea),2*room.cells.length);
    }
  }
  assert.equal(outlines.size,24);
});

test('cave passage widening survives export and contributes to collision geometry',()=>{
  const d=generateDungeon({theme:'cavern'});
  const floor=floorSet(importDungeon(JSON.stringify(d)),0);
  const widened=d.connections.flatMap(c=>c.shoulders);
  assert.ok(widened.length);
  assert.ok(widened.every(([x,y])=>floor.has(x+','+y)));
});

test('angled walls close the contour except at entrances and leave all room centres inside',async()=>{
  const {contours}=await import('../src/core/geometry.js');
  for(const theme of ['fortress','monastery','crypt','cavern']){
    for(let i=0;i<8;i++){
      const d=generateDungeon({seed:'arcs-'+i,theme,rooms:18,entrances:3});
      const {rings,walls}=contours(d,0);
      const boundary=new Set(walls.map(w=>edgeKey(w.a,w.b)));
      for(const e of d.entrances){
        assert.ok(!boundary.has(edgeKey(...e.opening)));
        boundary.add(edgeKey(...e.opening));
      }
      for(const ring of rings)ring.forEach((p,j)=>assert.ok(boundary.has(edgeKey(p,ring.at(j-1)))));
      for(const room of d.rooms){
        const x=room.cx+.5,y=room.cy+.5;
        let inside=false;
        for(const ring of rings)ring.forEach(([a,b],j)=>{
          const [c,f]=ring.at(j-1);
          if((b>y)!==(f>y)&&x<a+(c-a)*(y-b)/(f-b))inside=!inside;
        });
        assert.ok(inside);
      }
    }
  }
});

test('room shape extremes preserve centres, and local edits are atomic',async()=>{
  const {editRoom}=await import('../src/core/generator.js');
  for(const theme of ['fortress','monastery','cavern','crypt']){
    const d=generateDungeon({theme,rooms:14,roundness:0,passages:'winding',secrets:false,locks:false});
    assert.ok(d.rooms.every(r=>r.cells.length===r.w*r.h));
    assert.ok(!d.connections.some(c=>['locked','secret'].includes(c.kind)));
    const round=generateDungeon({theme,rooms:14,roundness:100});
    assert.deepEqual(round.rooms.map(r=>[r.cx,r.cy]),d.rooms.map(r=>[r.cx,r.cy]));
    assert.ok(round.rooms.every(r=>['vaulted','cave'].includes(r.shape)));
    const r=d.rooms[0];r.locked=true;r.name='Remember this';
    const saved=structuredClone(d);
    const edited=editRoom(d,r.id,{w:5,h:5,shape:'cross',density:20,templateIndex:1});
    assert.deepEqual(d,saved);assert.equal(edited.rooms[0].name,'Remember this');
    assert.deepEqual(edited.rooms.slice(1),d.rooms.slice(1));
    assert.equal(edited.rooms[0].shape,'cross');
    assert.deepEqual(importDungeon(JSON.stringify(edited)),edited);
    assert.throws(()=>editRoom(d,r.id,{w:15,h:15}));assert.deepEqual(d,saved);
  }
});
test('extended props cover the generated inventory and shared tables have benches',async()=>{
  const {details}=await import('../src/illustration/details-icons.js');
  const {ASSET_IDS}=await import('../src/content/themes.js');
  for(const theme of ['monastery','crypt','fortress','cavern']){
    const d=generateDungeon({rooms:14,theme});
    assert.equal(new Set(d.rooms.map(r=>r.purpose)).size,14);
    assert.equal(d.rooms.find(r=>r.id===d.entrances[0].roomId).templateIndex,0);
    for(const r of d.rooms){
      assert.ok(r.assets.every(a=>ASSET_IDS.includes(a.type)||Object.hasOwn(details,a.type)));
      for(const a of r.assets.filter(a=>a.type==='banquet')){
        assert.equal(r.assets.filter(b=>b.type==='bench'&&Math.hypot(a.x-b.x,a.y-b.y)===1).length,2);
      }
    }
  }
});

test('every site has a functional programme, evidence, furnishings and a valid saved model',async()=>{
  const {THEMES,CONDITIONS,ASSET_IDS}=await import('../src/content/themes.js');
  const {details}=await import('../src/illustration/details-icons.js');
  for(const [theme,site] of Object.entries(THEMES)){
    const d=generateDungeon({theme,rooms:14,seed:'catalogue'});
    assert.equal(new Set(d.rooms.map(r=>r.purpose)).size,14,theme);
    assert.ok(d.clues.every(c=>c.text.length>10));
    assert.ok(d.rooms.every(r=>r.assets.every(a=>ASSET_IDS.includes(a.type)||Object.hasOwn(details,a.type))));
    assert.deepEqual(importDungeon(JSON.stringify(d)),d);
  }
  const base=generateDungeon({theme:'prison',rooms:12});
  for(const [condition,state] of Object.entries(CONDITIONS)){
    const d=generateDungeon({theme:'prison',rooms:12,condition});
    assert.deepEqual(d.connections,base.connections);
    assert.ok(d.rooms.some(r=>r.assets.some(a=>state.assets.includes(a.type))),condition);
    for(let i=0;i<3;i++)advanceTurn(d);
    assert.equal(d.events[0].text,state.event);
  }
});

test('site architecture produces distinct floor plans and preserves shape controls',async()=>{
  const {THEMES}=await import('../src/content/themes.js');
  const {architecture}=await import('../src/content/architecture.js');
  const signatures=new Set();
  for(const theme of Object.keys(THEMES)){
    const style=architecture(theme);
    assert.ok(style.floor&&style.wall&&!style.description.includes('undefined'),theme);
    const d=generateDungeon({seed:'Westmarch',theme,rooms:12});
    signatures.add(JSON.stringify(d.rooms.map(r=>[r.cx,r.cy,r.w,r.h,r.cells.length])));
    assert.ok(d.rooms.every(r=>![r.description,r.discovery,r.feature.effect].some(s=>s.includes('@')||s.includes('undefined'))));
    const square=generateDungeon({seed:'Westmarch',theme,rooms:12,roundness:0});
    assert.ok(square.rooms.every(r=>r.cells.length===r.w*r.h),theme);
  }
  assert.equal(signatures.size,Object.keys(THEMES).length);
});

test('fortified grounds have gated perimeters, open yards, closed buildings and indoor lower floors',async()=>{
  const {contours,openYard}=await import('../src/core/geometry.js');
  for(const theme of ['castle','watch']){
    const d=generateDungeon({seed:'March',theme,rooms:24,levels:2,entrances:3});
    const {walls,buildings}=contours(d,0),level=d.levels[0];
    const land=floorSet(d,0);
    assert.ok(land.size<level.width*level.height);
    assert.ok(walls.some(s=>s.perimeter&&s.a[0]!==s.b[0]&&s.a[1]!==s.b[1]));
    for(const r of d.rooms.filter(r=>!r.level))assert.ok(r.cells.every(p=>land.has(String(p))));
    assert.equal(walls.filter(s=>s.perimeter&&s.door).length,3);
    assert.equal(d.rooms.filter(openYard).length,1);
    assert.ok(buildings.length>=3);
    assert.ok(!d.levels[1].enclosure);
    assert.ok(d.connections.some(c=>c.outdoor));
    if(theme==='castle'){
      assert.ok(d.connections.some(c=>c.outdoor===false));
      const gate=d.rooms.find(r=>r.purpose==='Gatehouse'&&!r.level);
      assert.equal(gate.id,d.entrances[0].roomId);
      const towers=d.rooms.filter(r=>r.structure==='tower');
      assert.equal(towers.length,2);
      assert.ok(towers.every(r=>r.cx===gate.cx));
    }
    const ids=walls.map(s=>edgeKey(s.a,s.b));
    assert.equal(new Set(ids).size,ids.length);
    for(const s of walls.filter(s=>s.door)){
      for(const p of [s.a,s.b])assert.ok(walls.some(w=>w!==s&&[w.a,w.b].some(q=>q[0]===p[0]&&q[1]===p[1])));
    }
    assert.deepEqual(contours(importDungeon(JSON.stringify(d)),0).walls,walls);
  }
});

test('condition changes preserve locked keys, geometry and play progress',async()=>{
  const {applyCondition}=await import('../src/core/generator.js');
  const {conditionField}=await import('../src/illustration/condition.js');
  const d=generateDungeon({theme:'castle',rooms:18,condition:'maintained'});
  advanceTurn(d);
  d.rooms[0].locked=true;
  const before=structuredClone(d);
  applyCondition(d,'flooded');
  assert.equal(d.environment.state,'high');
  assert.deepEqual(d.rooms[0],before.rooms[0]);
  assert.deepEqual(d.events,before.events);
  assert.deepEqual(d.connections,before.connections);
  assert.deepEqual(d.rooms.map(r=>r.cells),before.rooms.map(r=>r.cells));
  applyCondition(d,'burned');
  assert.equal(d.environment.state,'low');
  assert.ok(d.validation.valid);
  assert.ok(d.rooms.flatMap(r=>r.assets).length<before.rooms.flatMap(r=>r.assets).length);
  const field=conditionField(d,0);
  assert.equal(field.size,d.rooms.length);
  assert.ok(new Set(field.values()).size>1);
  assert.deepEqual(conditionField(importDungeon(JSON.stringify(d)),0),field);
});

test('mixed plans follow room use and leave natural passages open',()=>{
  for(const seed of ['Silverhall','Tarn','Marble','Lark']){
    const tower=generateDungeon({theme:'tower',rooms:12,seed});
    const shape=name=>tower.rooms.find(r=>r.purpose===name).shape;
    for(const name of ['Observatory','Summoning Circle'])assert.equal(shape(name),'vaulted');
    for(const name of ['Kitchen','Apprentice Quarters'])assert.equal(shape(name),'rectangle');
    const cave=generateDungeon({theme:'caves',rooms:12,seed,secrets:false,locks:false});
    assert.ok(cave.rooms.every(r=>r.shape==='cave'));
    assert.ok(cave.rooms.some(r=>{
      const cells=new Set(r.cells.map(String));
      return r.cells.some(([x,y])=>!cells.has(String([2*r.cx-x,y])));
    }));
    assert.ok(wallSegments(cave,0).every(w=>!w.door));
  }
});

test('sleeping quarters align bed heads to walls',()=>{
  const directions=[[0,-1],[1,0],[0,1],[-1,0]];
  for(const seed of ['Silverhall','Tarn','Marble','Lark']){
    const room=generateDungeon({theme:'tower',rooms:12,seed}).rooms.find(r=>r.purpose==='Apprentice Quarters');
    const beds=room.assets.filter(a=>a.type==='bed');
    assert.ok(beds.length);
    const cells=new Set(room.cells.map(String));
    for(const bed of beds){
      const [dx,dy]=directions[bed.rotation/90];
      const inside=n=>cells.has(String([Math.floor(bed.x+n*dx),Math.floor(bed.y+n*dy)]));
      assert.ok(inside(.5)&&inside(-.5)&&!inside(1.5));
    }
  }
});

test('fort circuits close through their gates and contain every route',async()=>{
  const {contours}=await import('../src/core/geometry.js');
  for(const theme of ['castle','watch'])for(const defences of ['curtain','palisade']){
    for(const [i,rooms] of [5,9,16,28].entries()){
      const d=generateDungeon({theme,defences,seed:'Ward-'+i,rooms,entrances:1+i%3});
      const {rings:[ring],walls,towers}=contours(d,0),land=floorSet(d,0);
      assert.equal(d.levels[0].enclosure,defences);
      assert.ok(towers.length);
      const border=walls.filter(w=>w.perimeter);
      assert.equal(border.length,ring.length);
      assert.equal(border.filter(w=>w.door).length,d.entrances.length);
      for(const [j,w] of border.entries()){
        assert.deepEqual(w.a,ring.at(j-1));assert.deepEqual(w.b,ring[j]);
        assert.notDeepEqual(w.a,w.b);
      }
      for(const e of d.entrances)assert.ok(border.some(w=>w.door&&edgeKey(w.a,w.b)===edgeKey(...e.opening)));
      for(const c of [...d.connections,...d.entrances])assert.ok(c.path.every(p=>land.has(String(p))));
    }
  }
});

import {previewDrop,relocateRoom} from '../src/core/relocate.js';

test('moving and joining rooms reroutes doors, preserves keys and round trips',()=>{
  const model=generateDungeon({seed:'Griffon',theme:'castle',rooms:12,condition:'maintained'});
  const [a,b]=model.rooms;
  const initial=structuredClone(model);
  const move=relocateRoom(model,a.id,-2,0);
  assert.equal(move.rooms[0].cx,a.cx-2);
  assert.deepEqual(move.rooms[0].cells,a.cells.map(([x,y])=>[x-2,y]));
  assert.equal(move.rooms.length,12);
  assert.throws(()=>relocateRoom(model,a.id,-100,0));
  const dx=b.cx-a.cx-6,dy=b.cy-a.cy;
  const plan=previewDrop(model,a.id,dx,dy);
  assert.equal(plan.target,b.id);
  const next=relocateRoom(model,a.id,dx,dy),joined=next.rooms.find(r=>r.id===b.id);
  assert.equal(next.rooms.length,11);
  assert.equal(joined.assets.length,a.assets.length+b.assets.length);
  assert.ok(joined.locked&&joined.description.includes(a.description)&&joined.description.includes(b.description));
  assert.ok(joined.cells.length>b.cells.length&&joined.cells.length<a.cells.length+b.cells.length);
  assert.ok(roomJournalHTML(next,joined).includes(a.feature.name));
  assert.ok(roomOutline(joined).length>8);
  assert.ok(next.connections.every(c=>c.a!==a.id&&c.b!==a.id&&c.a!==c.b));
  for(const c of next.connections){
    assert.deepEqual(c.path[0],[next.rooms.find(r=>r.id===c.a).cx,next.rooms.find(r=>r.id===c.a).cy]);
  }
  assert.deepEqual(importDungeon(JSON.stringify(next)),next);
  assert.deepEqual(model,initial);
});

test('joins remap stairs, clues, water, factions and the entrance on a two-floor map',()=>{
  const d=generateDungeon({seed:'Hearth',theme:'monastery',levels:2,rooms:16});
  const stair=d.connections.find(c=>c.kind==='stairs');
  const a=d.rooms.find(r=>r.id===stair.a),b=d.rooms.find(r=>r.purpose==='Sanctuary'&&!r.level);
  d.clues[0].roomId=a.id;d.clues[1].roomId=b.id;d.clues[2].roomId=d.rooms.find(r=>r!==a&&r!==b).id;
  d.environment.controlRoomId=a.id;
  d.environment.affectedRoomIds=[a.id,b.id];
  const next=relocateRoom(d,a.id,b.cx-a.cx,b.cy-a.cy);
  assert.equal(next.environment.controlRoomId,b.id);
  assert.deepEqual(next.environment.affectedRoomIds,[b.id]);
  assert.equal(new Set(next.clues.map(c=>c.roomId)).size,3);
  assert.ok(next.connections.some(c=>c.kind==='stairs'&&c.a===b.id));
  assert.ok(next.factions.every(f=>!f.territory.includes(a.id)));
  assert.ok(next.entrances.every(e=>e.roomId!==a.id));
  assert.ok(next.validation.valid);
});

test('open cave mouths have no dangling partitions, rock slivers or clipped props',async()=>{
  const {contours}=await import('../src/core/geometry.js');
  const {neighbors,unkey}=await import('../src/core/random.js');
  const {fitCaveProps,wallClearance}=await import('../src/illustration/renderer.js');
  for(const theme of ['caves','cavern'])for(const seed of ['Checks2','Checks4','Checks18']){
    const d=generateDungeon({theme,rooms:12,seed,condition:'overgrown',secrets:false,locks:false});
    const {rings,walls}=contours(d,0),floor=floorSet(d,0);
    const boundary=new Set(rings.flatMap(r=>r.map((p,i)=>edgeKey(p,r.at(i-1)))));
    assert.ok(walls.every(s=>boundary.has(edgeKey(s.a,s.b))));
    for(const id of floor)for(const p of neighbors(...unkey(id))){
      if(!floor.has(String(p)))assert.ok(neighbors(...p).filter(q=>floor.has(String(q))).length<3);
    }
    const clearance=wallClearance(walls);
    for(const room of d.rooms){
      const props=fitCaveProps(room,clearance);
      assert.equal(props.length,room.assets.length);
      for(const a of props){
        const wide=!!a.vertical!==(a.rotation%180===0);
        for(const t of a.span===2?[-.5,0,.5]:[0]){
          assert.ok(clearance(a.x+(wide?t:0),a.y+(wide?0:t))>=a.scale+.21,a.type+' touches the wall in '+seed);
        }
      }
    }
  }
});

test('natural openings retain deliberate doors and reject clipped or crowded caps',async()=>{
  const {fitsCap}=await import('../src/illustration/condition.js');
  const d=generateDungeon({theme:'cavern',seed:'Checks4',rooms:20,secrets:true,locks:true});
  const doors=wallSegments(d,0).filter(w=>w.door);
  const expected=gridSegments(d,0).filter(w=>w.locked||w.door===2);
  assert.ok(expected.length>0);
  assert.deepEqual(doors,expected);
  const room={cx:4,cy:4,assets:[]},cells=new Set(['0,0','0,1','1,0','1,1']);
  assert.ok(fitsCap(cells,room,1,1,.25,[]));
  assert.ok(!fitsCap(cells,room,.24,1,.25,[]));
  assert.ok(!fitsCap(cells,room,1,1,.25,[{x:1.1,y:1,radius:.2}]));
});

import {layout,toggleDoor,editPath,moveItem} from '../src/core/map-edit.js';

test('door overrides persist across JSON and cut openings in each wall system',()=>{
  for(const theme of ['monastery','castle','caves']){
    const d=generateDungeon({theme,seed:'Griffon',rooms:12});
    const {c,ends}=layout(d,0).paths[0];
    const has=(model,m)=>wallSegments(model,0).some(s=>s.door&&edgeKey(s.a,s.b)===m.edge);
    const next=importDungeon(JSON.stringify(toggleDoor(d,c.id,'a')));
    assert.equal(has(next,ends[0]),!has(d,ends[0]));
    assert.equal(has(next,ends[1]),has(d,ends[1]));
    assert.ok(!wallSegments(next,0).some(s=>!s.door&&edgeKey(s.a,s.b)===ends[0].edge));
    assert.equal(has(toggleDoor(next,c.id,'a'),ends[0]),has(d,ends[0]));
  }
});

test('dragging endpoints changes graph neighbours, protects routes and preserves the other end',()=>{
  const d=generateDungeon({theme:'castle',seed:'Griffon',condition:'maintained',rooms:12});
  const g=layout(d,0),{c,ends}=g.paths[0];
  const target=g.sides.find(t=>t.x===40&&t.y===8.5);
  const next=editPath(d,c.id,{side:'a',target});
  assert.equal(next.connections[0].a,target.id);
  assert.deepEqual(next.connections[0].doors[1],ends[1].door);
  assert.ok(importDungeon(JSON.stringify(next)).validation.valid);
  assert.deepEqual(next.connections.slice(1),d.connections.slice(1));
  assert.throws(()=>editPath(d,c.id,{side:'a',target:ends[1]}),/different rooms/);
  assert.throws(()=>editPath(d,c.id,{via:ends[0].inside}),/clear ground/);
  const bent=editPath(d,c.id,{via:[18,22]});
  assert.ok(bent.connections[0].path.some(p=>p.join()==='18,22'));
  assert.deepEqual(bent.connections[0].doors,c.doors);
});

test('items keep their footprint, stay within the room and respect traffic',()=>{
  const d=generateDungeon({theme:'castle',seed:'Griffon',condition:'maintained',rooms:12});
  const r=d.rooms[0],a=r.assets[0];
  const original=structuredClone(a);
  const moved=moveItem(d,r.id,0,27.5,13);
  assert.deepEqual([moved.rooms[0].assets[0].x,moved.rooms[0].assets[0].y],[27.5,13]);
  assert.deepEqual(a,original);
  assert.throws(()=>moveItem(d,r.id,0,r.cx+.5,r.cy+.5));
  assert.throws(()=>moveItem(d,r.id,0,0,0));
  const index=r.assets.findIndex(item=>item.span===1);
  const single=r.assets[index];
  const rotated=moveItem(d,r.id,index,single.x,single.y,true);
  assert.equal(rotated.rooms[0].assets[index].rotation,(single.rotation+90)%360);
  assert.deepEqual(rotated.connections,d.connections);
});

import {setDoor,doorTypes} from '../src/core/map-edit.js';
import {lightsFor,changeLight,presets} from '../src/core/lighting.js';
import {sceneDocument} from '../src/foundry/bundle.js';
import {visibility} from '../src/core/lighting.js';

test('door selections affect one physical threshold in the drawing and v14 export',()=>{
  for(const theme of ['monastery','castle','caves']){
    let d=generateDungeon({theme,seed:'Griffon',rooms:12});
    const {c,ends:[a,b]}=layout(d,0).paths[0],other=doorTypes(d,0).get(b.edge);
    for(const [choice,door] of [['secret',2],['normal',1],['locked',1],['none',undefined]]){
      d=importDungeon(JSON.stringify(setDoor(d,c.id,'a',choice)));
      assert.equal(doorTypes(d,0).get(b.edge),other);
      const doc=sceneDocument(d,0,'map.png');
      const pos=[...a.door.a,...a.door.b].map(v=>(v+2)*50).join();
      const wall=doc.walls.find(w=>w.c.join()===pos);
      assert.equal(wall?.door,door);
      if(wall)assert.equal(wall.ds,choice==='locked'?2:0);
    }
  }
});

test('Foundry bundles include aligned lights, separate room regions and no private journal data',()=>{
  const d=generateDungeon({rooms:20,levels:2});
  for(const level of d.levels){
    const doc=sceneDocument(d,level.index,'map.png'),lights=lightsFor(d,level.index);
    assert.equal(doc.regions.length,d.rooms.filter(r=>r.level===level.index).length);
    assert.equal(doc.lights.length,lights.length);
    assert.ok(doc.lights.every(l=>l.walls&&l.levels[0]===doc.initialLevel&&l.config.bright<l.config.dim));
    assert.ok(d.rooms.filter(r=>r.level===level.index).every(r=>lights.some(l=>l.roomId===r.id)));
    assert.ok(!JSON.stringify(doc).includes(d.rooms[0].description));
  }
  const l=lightsFor(d,0)[0];
  const next=changeLight(d,0,l.id,{...l,...presets.arcane,type:'arcane',dim:55});
  const doc=sceneDocument(importDungeon(JSON.stringify(next)),0,'map.png');
  assert.equal(doc.lights[0].config.dim,55);
  assert.equal(doc.lights[0].config.color,presets.arcane.color);
  assert.ok(!lightsFor(changeLight(next,0,l.id,null),0).some(p=>p.id===l.id));
  const polygon=visibility({x:2,y:2,dim:25},[{a:[3,-4],b:[3,9]}]);
  assert.ok(polygon.every(([x])=>x<=3.00001));
});

test('settlement profile appears only in GM journal, with persistent scene and region references',async()=>{
  const {services,documents}=fakeServices();
  const d=generateDungeon({theme:'settlement',seed:'profile',rooms:12,levels:1,generationMode:'profile'});
  d.world.profile.overrides.problem='A <missing> receipt';
  await createFoundryDungeon(d,services);
  const [journal,scene]=documents;
  assert.equal(journal.ownership.default,0);
  assert.match(journal.pages[0].text.content,/A &lt;missing&gt; receipt/);
  assert.doesNotMatch(JSON.stringify(scene),/receipt/);
  assert.equal(scene.flags['dungeon-architect'].locationId,d.world.locationId);
  const data=compileLevelData(d,0,'test.png');
  const flags=data.regions[0].flags['dungeon-architect'];
  const room=d.rooms.find(r=>r.id===flags.roomId);
  assert.equal(flags.entityId,room.entityId);
  assert.equal(flags.buildingId,room.buildingId);
});
