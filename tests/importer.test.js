import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {sceneDocument,zip} from '../src/foundry/bundle.js';
import {readBundle,importFloors} from '../src/foundry/importer/archive.js';
import {removeItem} from '../src/core/map-edit.js';
import {importDungeon} from '../src/core/validation.js';

const d=generateDungeon({theme:'castle',levels:2,rooms:20,seed:'Northstar'});
const encode=s=>new TextEncoder().encode(s);
function archive(edit=()=>{}){
  const files=[['README.txt',encode('Test')]];
  for(const {index} of d.levels){
    const base='floor-'+(index+1),path='dungeon-Northstar-11223344/'+base+'.png';
    const data=sceneDocument(d,index,path),png=new Uint8Array(24);
    png.set([137,80,78,71,13,10,26,10]);
    const header=new DataView(png.buffer);
    header.setUint32(16,data.width);header.setUint32(20,data.height);
    edit(data,index);
    files.push([path,png],[base+'.json',encode(JSON.stringify(data))]);
  }
  return zip(files);
}
// Actual PNG decoding is exercised by browser-checks.
async function decode(blob){
  const h=new DataView(await blob.arrayBuffer());
  return {width:h.getUint32(16),height:h.getUint32(20),close(){}};
}

test('each imported scene keeps its own darkness, including daylight',async()=>{
  const files=archive((s,i)=>{s.environment.darknessLevel=i?.94:0;});
  const floors=await readBundle(files,decode);
  assert.deepEqual(floors.map(f=>f.data.environment.darknessLevel),[0,.94]);
  await assert.rejects(readBundle(archive(s=>{s.environment.darknessLevel=2;}),decode));
});

test('item removal is atomic, survives JSON and keeps nearby items',()=>{
  const r=d.rooms.find(r=>r.assets.length>1),before=structuredClone(r.assets);
  const edited=importDungeon(JSON.stringify(removeItem(d,r.id,1)));
  assert.deepEqual(edited.rooms.find(q=>q.id===r.id).assets,before.filter((_,i)=>i!==1));
  assert.deepEqual(r.assets,before);
  assert.throws(()=>removeItem(d,r.id,-1));
  assert.deepEqual(edited.connections,d.connections);
});

test('two floors import in order with native geometry and host-provided paths',async()=>{
  const floors=await readBundle(archive(scene=>{scene.tokens=[{}];scene.regions[0].behaviors=[{}];}),decode);
  const scenes=await importFloors(floors,{isGM:true,randomID:()=>'run',
    upload:async file=>'storage/host/'+file.name,
    create:async data=>({data,async createEmbeddedDocuments(type,docs){this[type]=docs;return docs;}})});
  assert.equal(scenes.length,2);
  for(const [i,s] of scenes.entries()){
    const original=sceneDocument(d,i,'example.png');
    assert.equal(s.data.active,false);
    assert.equal(s.data.levels[0].background.src,'storage/host/dungeon-run-floor-'+(i+1)+'.png');
    assert.equal(s.data.tokens,undefined);
    assert.equal(s.Region[0].behaviors,undefined);
    for(const [a,b] of [[s.Wall,original.walls],[s.AmbientLight,original.lights]])
      assert.deepEqual(a,b.map(({_id,...rest})=>rest));
    assert.deepEqual(s.Region.map(r=>r.shapes),original.regions.map(r=>r.shapes));
  }
});

test('denies non-GMs, catches bad PNG links, dimensions and CRC before creation',async()=>{
  await assert.rejects(importFloors([],{isGM:false}),/GM/);
  await assert.rejects(readBundle(archive(s=>s.levels[0].background.src='elsewhere'),decode),/Missing/);
  await assert.rejects(readBundle(archive(s=>s.width+=50),decode),/dimensions/);
  const damaged=new Uint8Array(await archive().arrayBuffer());
  damaged[40]^=1;
  await assert.rejects(readBundle(new Blob([damaged]),decode),/integrity/);
});

test('a partial import rolls back new scenes and reports persistent images',async()=>{
  const floors=await readBundle(archive(),decode);
  let count=0;
  const deleted=[];
  await assert.rejects(importFloors(floors,{
    isGM:true,randomID:()=>'run',upload:async file=>file.name,
    create:async()=>({id:++count,async delete(){deleted.push(this.id);},
      async createEmbeddedDocuments(type,docs){if(this.id===2&&type==='Region')throw Error('Region failed');return docs;}})
  }),/Region failed.*floor-1.png.*floor-2.png/);
  assert.deepEqual(deleted,[2,1]);
});

test('standalone module registers a GM menu and a single Token Controls importer',async()=>{
  const hooks={},menus=[];
  globalThis.Hooks={once:(event,fn)=>hooks[event]=fn,on:(event,fn)=>hooks[event]=fn};
  globalThis.foundry={applications:{api:{ApplicationV2:class {}}}};
  globalThis.game={user:{isGM:false},modules:new Map(),settings:{registerMenu:(...args)=>menus.push(args)}};
  try{
    await import('../src/foundry/importer/module.js');
    hooks.init();
    assert.equal(menus[0][0],'dungeon-architect-importer');
    assert.equal(menus[0][2].restricted,true);
    const controls={tokens:{tools:{}}};
    hooks.getSceneControlButtons(controls);
    assert.deepEqual(controls.tokens.tools,{});
    game.user.isGM=true;hooks.getSceneControlButtons(controls);
    assert.equal(controls.tokens.tools.architectZip.title,'Import dungeon ZIP');
    game.modules.set('dungeon-architect',{active:true});hooks.init();
    assert.equal(menus.length,1);
  }finally{
    delete globalThis.game;delete globalThis.foundry;delete globalThis.Hooks;
  }
});
