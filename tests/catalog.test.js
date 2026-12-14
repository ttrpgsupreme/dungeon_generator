import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {catalog,compileCatalog,roomIndex,siteFor} from '../src/content/catalog.js';
import {locations} from '../src/content/data/locations.js';
import {generateDungeon} from '../src/core/generator.js';
import {loadDraft,saveDraft} from '../src/ui/drafts.js';

const copy=id=>structuredClone(locations.find(l=>l.id===id));

test('every bundled definition is registered and every room resolves by name or saved slot',()=>{
  const files=readdirSync(new URL('../src/content/data/locations/',import.meta.url));
  assert.deepEqual(files.filter(f=>f.endsWith('.json')).sort(),locations.map(l=>l.id+'.json').sort());
  for(const site of locations){
    const {rooms,byName,byLayout}=siteFor(site.id);
    for(const room of rooms){
      assert.equal(roomIndex(site.id,room.name),room.slot);
      assert.equal(byName.get(room.name),room);
      assert.ok(room.furnishing.focus);
      assert.ok(room.furnishing.group.length);
    }
    for(const form of catalog.forms[site.id])assert.equal(byLayout.get(form[0]),form);
  }
});

test('reordering a location file preserves existing template indexes',()=>{
  const tower=copy('tower');
  tower.rooms.reverse();
  const compiled=compileCatalog([tower]);
  assert.deepEqual(compiled.themes.tower,catalog.themes.tower);
  assert.equal(compiled.sites.get('tower').byName.get('Ward Chamber').slot,0);
});

test('invalid references and duplicate keys fail before generation',()=>{
  for(const [edit,pattern] of [
    [s=>s.rooms[1].name=s.rooms[0].name,/rooms.Ward Chamber/],
    [s=>s.rooms[0].slot=2,/slot/],
    [s=>s.rooms[0].recipe='Unknown',/recipe/],
    [s=>s.layouts[1].name=s.layouts[0].name,/layouts/],
    [s=>s.storeys[1].priority.push('Absent'),/unknown room Absent/],
    [s=>s.repeat=['Ghost'],/unknown room Ghost/],
    [s=>s.layouts[0].changes=[{role:2,parent:200,sides:'E'}],/changes/]
  ]){
    const tower=copy('tower');
    edit(tower);
    assert.throws(()=>compileCatalog([tower]),pattern);
  }
  assert.throws(()=>compileCatalog([copy('castle'),copy('castle')]),/location id castle/);
});

test('fallback drafts keep separate world keys when IndexedDB is unavailable',async t=>{
  const data=new Map();
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
  }});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
  const d=generateDungeon({theme:'castle',seed:'fallback'});
  data.set('world1',JSON.stringify(d));
  assert.equal((await loadDraft('world1')).seed,'fallback');
  const tower=generateDungeon({theme:'tower',seed:'updated'});
  await saveDraft('world1',tower);
  assert.equal((await loadDraft('world1')).seed,'updated');
  assert.equal(await loadDraft('world2'),undefined);
});
