import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {THEMES} from '../src/content/themes.js';

function connected(d,a,b){
  const purpose=new Map(d.rooms.map(r=>[r.id,r.purpose]));
  return d.connections.some(c=>c.required&&(
    (purpose.get(c.a)===a&&purpose.get(c.b)===b)||
    (purpose.get(c.a)===b&&purpose.get(c.b)===a)
  ));
}

test('the cloister connects the gate, sanctuary and two functional wings',()=>{
  for(const seed of ['Mallow','Oak','Vigil','Shale']){
    const d=generateDungeon({theme:'monastery',rooms:16,seed});
    for(const name of ['Gatehouse','Sanctuary','Refectory','Dormitory']){
      assert.ok(connected(d,'Cloister',name),name);
    }
    assert.ok(connected(d,'Refectory','Kitchen'));
    assert.ok(connected(d,'Kitchen','Pantry'));
    const [gate,court,church]=['Gatehouse','Cloister','Sanctuary'].map(name=>d.rooms.find(r=>r.purpose===name));
    assert.equal(gate.cy,court.cy);
    assert.equal(church.cy,court.cy);
    assert.equal(court.x-gate.x-gate.w,1);
    assert.equal(church.x-court.x-court.w,1);
  }
});

test('tower turrets use distinct doors and the primary stair links rotundas',()=>{
  for(const seed of ['Mallow','Oak','Vigil','Shale','Griffon']){
    const d=generateDungeon({theme:'tower',rooms:30,levels:3,seed});
    const centers=d.rooms.filter(r=>r.structure==='rotunda');
    assert.equal(centers.length,3);
    for(const center of centers){
      assert.equal(center.purpose,'Observatory');
      assert.equal(center.shape,'vaulted');
      assert.ok(d.rooms.filter(r=>r.level===center.level&&r!==center).every(r=>r.w<center.w&&r.h<center.h));
      const spokes=d.connections.filter(c=>c.a===center.id&&c.required&&c.path);
      assert.ok(spokes.length>=4);
      assert.equal(new Set(spokes.map(c=>JSON.stringify(c.doors[0]))).size,spokes.length);
    }
    assert.equal(d.connections.filter(c=>c.kind==='stairs'&&[c.a,c.b].every(id=>centers.some(r=>r.id===id))).length,2);
  }
});

test('process layouts put successive workstations on public routes',()=>{
  for(const [theme,line] of Object.entries({
    foundry:['Receiving Bay','Furnace Hall','Casting Floor','Quench Baths'],
    brewery:['Loading Dock','Mash House','Fermentation Hall','Cold Cellar'],
    mine:['Shift Office','Haulage Station','Ore Sorting Floor','Extraction Face'],
    temple:['Pilgrim Hall','Processional Hall','Inner Sanctum'],
    library:['Registry','Reading Hall','Closed Stacks','Restricted Collection'],
    inn:['Entry Counter','Common Room','Kitchen','Pantry'],
    alchemy:['Decontamination Room','Mixing Lab','Distillation Hall','Still Room']
  })){
    const d=generateDungeon({theme,rooms:14,seed:'Copper'});
    for(let i=1;i<line.length;i++)assert.ok(connected(d,line[i-1],line[i]),theme+' '+line[i]);
  }
});

test('all sites vary in geometry and preserve their main arrival role',()=>{
  for(const theme of Object.keys(THEMES)){
    const signatures=new Set();
    for(const seed of ['Cairn','Hearth','Moss']){
      const d=generateDungeon({theme,rooms:16,seed,entrances:3});
      assert.ok(d.validation.valid,theme);
      assert.equal(d.rooms.find(r=>r.id===d.entrances[0].roomId).templateIndex,0);
      signatures.add(JSON.stringify(d.rooms.map(r=>[r.x,r.y,r.w,r.h])));
    }
    assert.ok(signatures.size>=2,theme);
  }
});

test('wide limestone networks stay within the importable scene bounds',()=>{
  const d=generateDungeon({theme:'caves',rooms:150,space:'open',seed:'walk15',passages:'winding',entrances:3});
  assert.ok(importDungeon(JSON.stringify(d)).validation.valid);
});

import {forms} from '../src/content/forms.js';

test('each family can be selected, reproduced, and varied without changing site type',()=>{
  assert.deepEqual(Object.keys(forms).sort(),Object.keys(THEMES).sort());
  for(const [theme,choices] of Object.entries(forms)){
    const outlines=new Set();
    for(const [planForm] of choices){
      const networks=new Set();
      for(const seed of ['Variation-3','Variation-4','Variation-5']){
        const d=generateDungeon({theme,planForm,rooms:18,seed,entrances:3});
        assert.equal(d.levels[0].planForm,planForm);
        assert.ok(d.validation.valid,theme+' '+planForm);
        const names=new Map(d.rooms.map(r=>[r.id,r.purpose]));
        networks.add(d.connections.map(c=>[names.get(c.a),names.get(c.b)].sort().join('-')).sort().join('/'));
        if(seed==='Variation-3'){
          outlines.add(JSON.stringify(d.rooms.map(r=>[r.cx,r.cy,r.w,r.h])));
          assert.deepEqual(generateDungeon(d.settings),d);
        }
      }
      assert.equal(networks.size,3,theme+' '+planForm);
    }
    assert.equal(outlines.size,choices.length,theme);
  }
});

test('layout choice is local to the site and preserves room-shape overrides',()=>{
  const settings={theme:'library',planForm:'Reading rotunda',seed:'Ash',rooms:14};
  const hall=d=>d.rooms.find(r=>r.purpose==='Reading Hall');
  assert.equal(hall(generateDungeon(settings)).shape,'vaulted');
  assert.equal(hall(generateDungeon({...settings,roundness:0})).shape,'rectangle');
  assert.equal(generateDungeon({...settings,theme:'prison'}).settings.planForm,'auto');
});
