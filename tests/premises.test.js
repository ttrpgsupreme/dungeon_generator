import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {approachPlan} from '../src/core/approach.js';
import {contours} from '../src/core/geometry.js';
import {inRock,innSettings} from '../src/core/premises.js';

test('coaching inn has a yard, service rooms and aligned gallery stairs',()=>{
  const d=generateDungeon({theme:'inn',planForm:'Galleried coaching inn',rooms:18,seed:'Andover'});
  assert.equal(d.levels.length,2);
  const rooms=new Map(d.rooms.map(r=>[r.id,r]));
  const ground=d.rooms.filter(r=>!r.level).map(r=>r.purpose);
  for(const name of ['Common Room','Inn Yard','Kitchen','Stables','Coach Passage','Taproom','Parlour'])assert.ok(ground.includes(name));
  const gallery=d.rooms.find(r=>r.structure==='openGallery');
  assert.ok(gallery.cells.length<gallery.w*gallery.h);
  assert.ok(d.rooms.some(r=>r.level&&r.purpose==='Guest Quarters'));
  for(const c of d.connections){
    const a=rooms.get(c.a),b=rooms.get(c.b);
    if(c.kind==='stairs')assert.deepEqual([a.cx,a.cy],[b.cx,b.cy]);
    else assert.equal(c.doors.length,c.outdoor?2:1);
  }
  assert.ok(importDungeon(JSON.stringify(d)).validation.valid);
});

test('cellars have a street stair, vaulted bays and service stores in rock',()=>{
  for(const planForm of ['Merchant undercroft','Paired vaults','Household stores']){
    const d=generateDungeon({theme:'cellars',rooms:18,planForm,river:'through',entrances:3});
    assert.ok(inRock(d.settings,0));
    assert.ok(!d.levels[0].riverBank);
    assert.ok(!contours(d,0).walls.some(w=>w.window));
    assert.equal(d.rooms.find(r=>r.id===d.entrances[0].roomId).purpose,'Cellar Steps');
    assert.ok(d.rooms.some(r=>r.purpose==='Vaulted Undercroft'&&r.assets.some(a=>a.type==='pillar')));
    assert.ok(!d.rooms.some(r=>/Mash|Fermentation|Brewhouse/.test(r.purpose)));
    for(const e of d.entrances)assert.equal(approachPlan(d,e).kind,'tunnel');
    assert.ok(importDungeon(JSON.stringify(d)).validation.valid);
  }
});

test('old brewery drafts keep their geometry when reopened as cellars',()=>{
  const d=generateDungeon({theme:'cellars',rooms:12});
  d.settings.theme='brewery';
  const migrated=importDungeon(JSON.stringify(d));
  assert.equal(migrated.settings.theme,'cellars');
  assert.deepEqual(migrated.rooms,d.rooms);
});

test('hideout tunnels keep their rocky entrance',()=>{
  const d=generateDungeon({theme:'hideout',rooms:16});
  assert.ok(d.rooms.some(r=>r.purpose==='Cargo Cavern'&&r.shape==='cave'));
  for(const e of d.entrances)assert.equal(approachPlan(d,e).kind,'tunnel');
});

test('inn settings persist, and original underground inn saves stay underground',()=>{
  for(const innSetting of Object.keys(innSettings)){
    const d=generateDungeon({theme:'inn',innSetting,rooms:16,seed:'Fork'});
    assert.equal(inRock(d.settings,0),innSetting==='caves');
    assert.equal(importDungeon(JSON.stringify(d)).settings.innSetting,innSetting);
    assert.ok(d.rooms.some(r=>r.purpose==='Common Room'));
    assert.ok(d.rooms.some(r=>r.purpose==='Guest Quarters'));
    delete d.settings.innSetting;
    assert.equal(importDungeon(JSON.stringify(d)).settings.innSetting,'caves');
  }
});

test('all inn curiosities survive import, with the key clear of the artwork',async()=>{
  const {curiositySite}=await import('../src/illustration/curiosity-site.js');
  const {innCuriosities}=await import('../src/content/landmarks.js');
  const {roomKeys}=await import('../src/illustration/room-keys.js');
  const profiles=new Set();
  assert.equal(Object.keys(innCuriosities).length,18);
  for(const curiosity of Object.keys(innCuriosities)){
    const d=importDungeon(JSON.stringify(generateDungeon({theme:'inn',curiosity,seed:curiosity,rooms:18})));
    const {room,x,y}=roomKeys(d,0).find(k=>k.room.purpose==='Common Room');
    assert.deepEqual(room.extraFeatures.filter(f=>f.motif).map(f=>f.motif),[curiosity]);
    const spot=curiositySite(d,room);
    const pieces=room.assets.filter(a=>a.type===curiosity);
    assert.equal(pieces.length,1);
    assert.deepEqual([spot.x,spot.y],[pieces[0].x,pieces[0].y]);
    assert.ok(spot.radius>.5,curiosity);
    assert.ok(Math.hypot(x-spot.x,y-spot.y)>spot.radius,curiosity);
    assert.deepEqual(curiositySite(d,room),spot);
    profiles.add(room.projection.profile);
  }
  assert.equal(profiles.size,4);
});

test('older inn paintings become editable once and stay removed after deletion',async()=>{
  const {transformItem,removeItem,addItem}=await import('../src/core/map-edit.js');
  const type='inn-oracle';
  const d=generateDungeon({theme:'inn',curiosity:type,seed:'Pike',rooms:16});
  const r=d.rooms.find(r=>r.purpose==='Common Room');
  r.assets=r.assets.filter(a=>a.type!==type);
  delete r.extraFeatures.find(f=>f.motif===type).furnished;
  const load=d=>importDungeon(JSON.stringify(d));
  const saved=load(load(d)),room=saved.rooms.find(q=>q.id===r.id);
  assert.equal(room.assets.length,r.assets.length+1);
  const moved=transformItem(saved,r.id,room.assets.findIndex(a=>a.type===type),{x:r.cx+.5,y:r.cy+.5,rotation:35});
  const cleared=load(removeItem(moved.model,moved.id,moved.index));
  assert.ok(!cleared.rooms.some(q=>q.assets.some(a=>a.type===type)));
  const placed=load(addItem(cleared,r.level,type,r.cx+.5,r.cy+.5,true));
  assert.ok(placed.rooms.some(q=>q.assets.some(a=>a.type===type)));
});

test('outdoor stables have an unwalled cart lane and a separate loft ladder',()=>{
  for(const [seed,rooms] of [['Andover',18],['Variation-4',18],['inn34',80]]){
    const d=generateDungeon({theme:'inn',levels:2,rooms,seed,innSetting:'forest'});
    const stable=d.rooms.find(r=>r.purpose==='Stables'),loft=d.rooms.find(r=>r.purpose==='Hayloft');
    assert.ok(d.validation.valid);
    assert.deepEqual([stable.cx,stable.cy],[loft.cx,loft.cy]);
    assert.ok(d.connections.some(c=>c.a===stable.id&&c.b===loft.id&&c.access==='ladder'));
    assert.ok(!d.connections.some(c=>c.path&&[c.a,c.b].includes(loft.id)));
    const lane=d.connections.find(c=>c.outdoor&&c.b===stable.id);
    assert.equal(lane.doors.length,2);
    const {walls}=contours(d,0);
    const outside=lane.path.filter(p=>!d.rooms.some(r=>!r.level&&r.cells.some(q=>q[0]===p[0]&&q[1]===p[1])));
    assert.ok(outside.length>=4);
    const [x,y]=outside[Math.floor(outside.length/2)];
    assert.ok(!walls.some(w=>Math.abs(w.a[0]-x-.5)<1.6&&Math.abs(w.a[1]-y-.5)<1.6));
    assert.ok(importDungeon(JSON.stringify(d)).validation.valid);
  }
});
