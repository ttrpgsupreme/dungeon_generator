import {chroniclePanel} from '../src/ui/chronicle.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,History} from '../src/core/generator.js';
import {storyKey,writeHistory} from '../src/core/chronicle.js';
import {THEMES} from '../src/content/themes.js';
import {attachLocation} from '../src/core/locations.js';

test('each site generates a replayable history after furnishing',()=>{
  for(const theme of Object.keys(THEMES)){
    const d=generateDungeon({theme,seed:'bargain',rooms:10});
    assert.equal(d.storyKey,storyKey(d));
    const initial=structuredClone(d);
    for(const section of ['timeline','rumours']){
      const html=chroniclePanel(d,section);
      assert.ok(html.includes('data-room='));
      assert.equal(html.includes('GM truth'),section==='rumours');
      assert.doesNotMatch(html,/Side quests|Reroll adventure/);
    }
    writeHistory(d);
    assert.deepEqual(d,initial);
    const text=d.history.map(e=>e.event).join(' ');
    assert.ok(text.includes(theme==='settlement'?d.world.chronicle.identity.problem:THEMES[theme].truth),theme);
    assert.doesNotMatch(text,/undefined|\[object Object\]/);
    assert.ok(d.history.every(e=>e.roomIds.every(id=>d.rooms.some(r=>r.id===id))));
    writeHistory(d,true);
    const timeline=x=>x.history.filter(e=>e.section==='timeline');
    assert.deepEqual(timeline(d),timeline(initial));
    assert.equal(timeline(d).at(-1).era,'Present day');
    assert.notDeepEqual(d.history,initial.history);
    assert.ok(d.history.filter(e=>e.section==='rumours'&&e.answer&&e.evidence).length>=4);
    writeHistory(d,'history');
    assert.notDeepEqual(timeline(d),timeline(initial));
    const rewritten=structuredClone(d.history);
    writeHistory(d);assert.deepEqual(d.history,rewritten);
    assert.deepEqual(d.rooms,initial.rooms);
  }
});
test('refresh follows nested locations, preserves edits and supports undo',()=>{
  const d=generateDungeon({theme:'settlement',seed:'roads',factions:false,clues:false});
  const inn=attachLocation(d,d.rooms[0].id,'inn','interior');
  const {model}=attachLocation(inn.model,inn.entry,'cellars','down');
  model.rooms.find(r=>r.id===inn.entry).name='The Copper Goose';
  assert.notEqual(model.storyKey,storyKey(model));
  const h=new History(model);
  h.commit(m=>writeHistory(m));
  const text=h.model.history.map(e=>e.event).join(' ');
  for(const s of ['The Copper Goose',THEMES.inn.truth,THEMES.cellars.truth])assert.ok(text.includes(s));
  assert.equal(h.model.storyKey,storyKey(model));
  h.undo();assert.deepEqual(h.model,model);
});

import {incidents} from '../src/content/incidents.js';
import {rng} from '../src/core/random.js';
test('every location offers varied complete historical scenarios',()=>{
  const titles=new Set();
  for(const theme of Object.keys(THEMES)){
    const sets=new Set();
    for(let seed=0;seed<1024;seed++){
      const events=incidents(theme,rng(theme+seed));
      assert.equal(new Set(events.map(e=>e.title)).size,4);
      sets.add(events.map(e=>e.title).sort().join('/'));
      for(const e of events){
        titles.add(e.title);
        assert.ok(e.past&&e.relic&&e.rumour&&e.truth);
      }
    }
    assert.ok(sets.size>=100,theme);
  }
  assert.ok(titles.size>=70);
});

import {oldRoads} from '../src/content/old-roads.js';
import {annals} from '../src/content/town-annals.js';

test('town tables cover every other generator with over 500 distinct authored outcomes',()=>{
  assert.deepEqual(new Set(oldRoads.map(r=>r.theme)),new Set(Object.keys(THEMES).filter(t=>t!=='settlement')));
  const outcomes=new Set(annals.map(e=>e.past));
  for(const site of oldRoads){
    assert.ok(site.title&&site.story&&site.secret);
    for(const table of [site.approach,site.obstacle,site.treasure,site.evidence]){
      assert.equal(table.length,4);
      for(const entry of table){assert.ok(entry);outcomes.add(entry);}
    }
  }
  assert.ok(outcomes.size>=500);
  const d=generateDungeon({theme:'settlement',seed:'hooks',rooms:20,chronicle:{hooks:'High'}});
  const dates=d.history.filter(e=>e.section==='timeline').map(e=>parseInt(e.era)).filter(Number.isFinite);
  assert.ok(dates.length>=14);
  assert.deepEqual(dates,[...new Set(dates)].sort((a,b)=>b-a));
  const roads=d.history.filter(e=>e.destination);
  assert.equal(new Set(roads.map(e=>e.destination)).size,6);
  for(const lead of roads){
    assert.ok(lead.event.length>130&&lead.answer&&lead.evidence);
    assert.ok(lead.event.includes(d.rooms.find(r=>r.id===lead.roomIds[0]).name));
  }
  assert.ok(d.history.filter(e=>e.localTale).every(t=>d.history.some(e=>e.section==='timeline'&&e.era.endsWith(t.era))));
  assert.match(chroniclePanel(d,'rumours'),/data-plan-site/);
});
