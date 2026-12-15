import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {forms} from '../src/content/forms.js';
import {grandPlan} from '../src/core/grand-plan.js';
import {rng} from '../src/core/random.js';
import {importDungeon} from '../src/core/validation.js';
import {floorMaterial,wallMaterial} from '../src/core/site-details.js';
import {inRock} from '../src/core/premises.js';

for(const theme of ['temple','palace'])for(const [planForm] of forms[theme]){
  test(theme+' / '+planForm+' keeps a connected plan and editable rooms',()=>{
    const options={theme,planForm,space:'open',complexity:'branching',roundness:80,river:'off',entrances:3};
    for(let count=5;count<=25;count++){
      const plan=grandPlan(options,0,count,planForm,rng('wings'+count));
      assert.equal(plan.edges.filter(e=>e.required).length,count-1);
      assert.equal(new Set(plan.rooms.map(r=>[r.cx,r.cy].join())).size,count);
    }
    const d=generateDungeon({...options,rooms:14});
    assert.equal(d.levels[0].planForm,planForm);
    assert.equal(d.entrances.length,3);
    assert.equal(importDungeon(JSON.stringify(d)).rooms.length,14);
    const hall=d.rooms.find(r=>r.id===d.entrances[0].roomId);
    assert.equal(hall.purpose,theme==='temple'?'Pilgrim Hall':'Reception Hall');
    assert.ok(!hall.assets.some(o=>o.type==='bier'));
    assert.ok(d.connections.some(c=>c.width===3&&(c.a===hall.id||c.b===hall.id)));
  });
}
test('temple stone and landscape can be selected independently',()=>{
  const d=generateDungeon({theme:'temple',rooms:8,templeSetting:'caves',templeStone:'sand'});
  assert.ok(inRock(d.settings));
  assert.equal(floorMaterial(d,0),'flags');
  assert.equal(wallMaterial(d,0),'cyclopean');
  assert.equal(floorMaterial({settings:{...d.settings,templeStone:'jade'}},0),'mosaic');
});
