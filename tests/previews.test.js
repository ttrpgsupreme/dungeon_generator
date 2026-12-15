import test from 'node:test';
import assert from 'node:assert/strict';
import {skyline} from '../src/ui/skyline.js';
import plans from '../src/ui/preview-plans.json' with {type:'json'};
import {THEMES,CONDITIONS} from '../src/content/themes.js';
import {forms} from '../src/content/forms.js';

test('picker artwork covers the complete catalogue with separate SVG paint definitions',()=>{
  const ids=new Set(),shapes=new Set();
  function verify(svg){
    assert.doesNotMatch(svg,/undefined|NaN|Infinity/);
    for(const [,id] of svg.matchAll(/ id="([^"]+)"/g)){
      assert.ok(!ids.has(id));ids.add(id);
    }
    for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.has(id));
  }
  for(const theme of Object.keys(THEMES)){
    verify(skyline(theme));
    verify(skyline(theme,'layout','auto'));
    for(const [title] of forms[theme]){
      const plan=plans[theme+'/'+title];
      assert.ok(plan.floor&&plan.paths&&plan.w>0&&plan.h>0,title);
      assert.ok(!shapes.has(plan.floor),title);
      shapes.add(plan.floor);
      verify(skyline(theme,'layout',title));
    }
  }
  for(const id of Object.keys(CONDITIONS))verify(skyline('castle','feature',id));
});
