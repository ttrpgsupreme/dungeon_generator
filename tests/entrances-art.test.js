import test from 'node:test';
import assert from 'node:assert/strict';
import {approaches,entranceStyle} from '../src/content/entrances.js';
import {THEMES,ASSET_IDS} from '../src/content/themes.js';
import {details} from '../src/illustration/details-icons.js';
import {entrancePaint} from '../src/illustration/thresholds.js';

test('every location rolls five distinct, supported entrance treatments without repeating gates',()=>{
  for(const theme of Object.keys(THEMES)){
    const variants=approaches[theme];
    assert.equal(new Set(variants.map(v=>v.surface+'/'+v.detail)).size,5,theme);
    const d={settings:{theme},entrances:[{},{},{}]},rolled=new Set();
    for(let i=0;i<60;i++){
      d.seed=String(i);
      const styles=d.entrances.map(e=>entranceStyle(d,e));
      assert.equal(new Set(styles).size,3);
      assert.deepEqual(styles,d.entrances.map(e=>entranceStyle(d,e)));
      rolled.add(styles[0]);
      assert.match(entrancePaint(d,d.entrances[0],{}).base,/^#[a-f0-9]{6}$/i);
    }
    assert.equal(rolled.size,5,theme);
    for(const v of variants)for(const type of [v.left,v.right])assert.ok(details[type]||ASSET_IDS.includes(type),type);
  }
});
