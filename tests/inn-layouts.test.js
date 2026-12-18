import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {forms} from '../src/content/forms.js';
import {goods,tavernStyles} from '../src/content/inn-goods.js';
import {libraryItems,oakDimensions} from '../src/content/furniture-library.js';
import {validTop} from '../src/core/tabletop.js';

test('specialist inns have distinct footprints, working bars and their advertised furnishings',()=>{
  const footprints=new Set();
  for(const [planForm,style] of forms.inn.filter(([,k])=>tavernStyles[k])){
    const d=importDungeon(JSON.stringify(generateDungeon({theme:'inn',planForm,seed:'brass',rooms:18,levels:2,condition:'maintained'})));
    const room=name=>d.rooms.find(r=>r.purpose===name);
    const hall=room('Common Room');
    assert.ok(room(tavernStyles[style].hall));
    footprints.add([hall.w,hall.h].join());
    assert.ok(hall.assets.some(a=>a.type==='tapbar'));
    const focus=style==='caravan'?room('Inn Yard'):hall;
    const asset={song:'minstrel',dice:'draughts',hearth:'hearth',caravan:'packcart'}[style];
    assert.ok(focus.assets.some(o=>o.type===asset),planForm);
    const suite=room('Private Suite');
    for(const type of ['nightstand','vanity'])assert.ok(suite.assets.some(o=>o.type===type&&o.top?.length));
    assert.ok([suite,room('Guest Quarters')].some(r=>r.assets.some(a=>['writingtable','roundtable'].includes(a.type))));
    for(const a of d.rooms.flatMap(r=>r.assets))for(const [i,o] of (a.top??[]).entries())
      assert.ok(validTop(a,o,a.top.slice(0,i)),a.type+' '+o.type);
  }
  assert.equal(footprints.size,4);
});

test('inn props are reusable library objects with physical dimensions',()=>{
  for(const type of Object.keys(goods)){
    const item=libraryItems.find(o=>o.type===type);
    assert.ok(item?.rooms.length&&item.size.every(n=>n>0),type);
  }
  assert.deepEqual(oakDimensions({type:'bed',span:2,vertical:true}),[1,2]);
  assert.deepEqual(oakDimensions({type:'chair',span:1}),[.75,.75]);
});
