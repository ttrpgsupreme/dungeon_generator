import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,regenerateContents,editRoom} from '../src/core/generator.js';
import {landmarks} from '../src/content/landmarks.js';
import {roomJournalHTML} from '../src/foundry/compiler.js';
import {importDungeon} from '../src/core/validation.js';
import {nearRift} from '../src/core/rift.js';
import {THEMES} from '../src/content/themes.js';

const scenes=d=>d.rooms.flatMap(r=>(r.extraFeatures??[]).filter(f=>f.motif).map(f=>[r.id,f]));
test('landmarks follow the room programme and appear in the journal across rerolls',()=>{
  for(const [theme,options] of Object.entries(landmarks)){
    const seen=new Set();
    for(const [room] of options)assert.ok(THEMES[theme].rooms.some(([name])=>name===room),room);
    for(let i=0;i<8;i++){
      const d=generateDungeon({theme,rooms:i===0?5:15,seed:'Room'+i});
      const features=scenes(d);
      assert.ok(features.length>=1&&features.length<=2,theme);
      assert.equal(new Set(features.map(([,f])=>f.motif)).size,features.length);
      for(const [id,f] of features){
        const r=d.rooms.find(r=>r.id===id);
        assert.ok(options.some(([purpose,motif])=>purpose===r.purpose&&motif===f.motif));
        assert.ok(roomJournalHTML(d,r).includes(f.name),f.name);
        seen.add(f.name);
      }
      if(!i){
        regenerateContents(d);
        assert.deepEqual(scenes(importDungeon(JSON.stringify(d))),features);
        const [id]=features[0],r=d.rooms.find(r=>r.id===id);
        const next=editRoom(d,id,{templateIndex:r.templateIndex===0?1:0});
        assert.ok(!scenes(next).some(([target])=>target===id));
      }
    }
    assert.ok(seen.size>1,theme);
  }
});

test('underground splits are optional and leave usable public crossings',()=>{
  for(const theme of ['caves','cavern','mine','fortress','hideout','sewer']){
    let splits=0;
    for(let i=0;i<12;i++){
      const d=generateDungeon({theme,seed:'Bridge'+i,rooms:10});
      const l=d.levels[0];
      if(!l.rift)continue;
      splits++;
      assert.ok(d.validation.valid,d.validation.errors.join(', '));
      assert.ok(!d.rooms.some(r=>r.cells.some(p=>nearRift(l,p))));
      assert.ok(d.connections.some(c=>c.required&&c.path.some(q=>q[l.rift.axis]===l.rift.at)));
    }
    assert.ok(splits>0&&splits<12,theme);
  }
});
