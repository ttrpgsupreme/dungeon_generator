import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,regenerateRoom,editRoom} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {attachLocation} from '../src/core/locations.js';
import {locationView} from '../src/core/location-view.js';
import {contours} from '../src/core/geometry.js';
import {stairPlan} from '../src/core/stairs.js';
import {THEMES} from '../src/content/themes.js';
import {footprint} from '../src/core/footprint.js';

test('linked passages have a clear landing at both ends after import',()=>{
  const base=generateDungeon({theme:'inn',rooms:9,seed:'Winch'});
  const source=base.rooms.find(r=>r.purpose==='Common Room')??base.rooms[0];
  for(const passage of ['well','shaft','shaftUp','portal','rift','ladder','ladderUp']){
    const {model,entry}=attachLocation(base,source.id,'cellars',passage);
    const d=importDungeon(JSON.stringify(model)),link=d.connections.at(-1);
    const plan=stairPlan(d);
    assert.equal(link.passage,passage);
    for(const id of [source.id,entry]){
      const landing=plan.get(id).find(s=>s.connection===link.id);
      assert.equal(landing.feature??(landing.ladder?'ladder':''),passage.replace(/Up$/,''));
      const occupied=new Set(d.rooms.find(r=>r.id===id).assets.flatMap(footprint).map(String));
      assert.ok(landing.cells.every(p=>!occupied.has(String(p))));
      if(passage==='well'&&id===source.id)assert.ok(landing.size>=2);
    }
  }
});

test('town plots retain actual inn and monastery rooms across edits and saves',()=>{
  const d=generateDungeon({theme:'settlement',rooms:14,townSites:'both',seed:'abbey',river:'through'});
  assert.ok(d.validation.valid);
  assert.ok(!d.rooms.some(r=>r.purpose==='Coaching Inn'));
  for(const purpose of ['Common Room','Cloister']){
    const room=d.rooms.find(r=>r.purpose===purpose);
    assert.ok(room.siteTheme);
    assert.ok(regenerateRoom(d,room.id));
    assert.equal(room.purpose,purpose);
  }
  assert.ok(importDungeon(JSON.stringify(d)).validation.valid);
});

test('nested interior and stairs preserve parent map, room purposes and global keys',()=>{
  const town=generateDungeon({theme:'settlement',rooms:8,levels:1});
  const source=town.rooms.find(r=>r.purpose==='Coaching Inn');
  const inn=attachLocation(town,source.id,'inn','interior');
  const nested=attachLocation(inn.model,inn.entry,'cellars','down');
  const d=importDungeon(JSON.stringify(nested.model));
  assert.deepEqual(d.rooms.slice(0,town.rooms.length),JSON.parse(JSON.stringify(town.rooms)));
  assert.equal(new Set(d.rooms.map(r=>r.number)).size,d.rooms.length);
  assert.equal(locationView(d,2).settings.theme,'cellars');
  const stairs=stairPlan(d);
  assert.ok(!stairs.has(source.id));
  assert.equal(stairs.get(inn.entry)[0].up,false);
  assert.equal(stairs.get(nested.entry)[0].up,true);
  assert.ok(editRoom(d,nested.entry,{density:55}).validation.valid);
  assert.throws(()=>attachLocation(d,nested.entry,'caves','down',150),/150 rooms/);
});

test('every generator can be linked to an abbey, reloaded and traced',()=>{
  const base=generateDungeon({theme:'monastery',rooms:7,levels:1});
  for(const name of Object.keys(THEMES)){
    const {model}=attachLocation(base,base.rooms[0].id,name,'up');
    const saved=importDungeon(JSON.stringify(model));
    for(const level of saved.levels.slice(1))assert.ok(contours(saved,level.index).walls.length,name);
  }
});

import {townBuildings} from '../src/core/town-sites.js';
import {forms,layoutHint} from '../src/content/forms.js';

test('each layout has an explanation',()=>{
  for(const [theme,choices] of Object.entries(forms))
    for(const [title] of choices)assert.ok(layoutHint(theme,title),title);
});

test('all exterior sites share a town without duplicate plots or disconnected storeys',()=>{
  const d=generateDungeon({theme:'settlement',seed:'borough',rooms:22,townSites:[...townBuildings,'tower','caves','settlement'],river:'through'});
  assert.deepEqual(d.settings.townSites,townBuildings);
  assert.ok(d.validation.valid,d.validation.errors.join(' '));
  assert.equal(new Set(d.rooms.map(r=>r.number)).size,d.rooms.length);
  for(const theme of townBuildings)assert.ok(d.rooms.some(r=>r.siteTheme===theme&&!r.level),theme);
  assert.equal(new Set(d.rooms.filter(r=>r.siteTheme==='tower').map(r=>r.level)).size,3);
  assert.ok(importDungeon(JSON.stringify(d)).validation.valid);
});

test('custom property sizes and castle gates survive a save in each defense mode',()=>{
  for(const castleWalls of ['nested','shared','town']){
    const townRooms={castle:13,inn:9,library:8};
    const d=saveTown({townSites:Object.keys(townRooms),townRooms,castleWalls});
    for(const [theme,count] of Object.entries(townRooms))
      assert.equal(d.rooms.filter(r=>r.siteTheme===theme).length,count);
    const walls=contours(d,0).walls,ward=walls.filter(w=>w.ward);
    if(castleWalls==='town'){assert.equal(ward.length,0);continue;}
    assert.ok(ward.some(w=>w.door));
    if(castleWalls==='nested')assert.deepEqual(ward[0].a,ward.at(-1).b);
    else for(const [x,y] of [ward[0].a,ward.at(-1).b]){
      assert.ok(walls.some(({a,b,perimeter})=>perimeter&&Math.abs(
        Math.hypot(a[0]-x,a[1]-y)+Math.hypot(b[0]-x,b[1]-y)-Math.hypot(b[0]-a[0],b[1]-a[1]))<.002));
    }
  }
});

function saveTown(opts){
  const d=generateDungeon({theme:'settlement',seed:'trial2',rooms:16,levels:1,defences:'curtain',...opts});
  return importDungeon(JSON.stringify(d));
}

test('open towns use a complete castle wall and room limits are enforced',()=>{
  const opts={townSites:['castle'],castleWalls:'shared',defences:'open'};
  const walls=contours(saveTown(opts),0).walls.filter(w=>w.ward);
  assert.ok(walls.length&&!walls[0].shared);
  assert.throws(()=>saveTown({...opts,townRooms:{castle:145}}),/150-room/);
});
