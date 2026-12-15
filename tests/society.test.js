import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {attachLocation} from '../src/core/locations.js';
import {writeHistory} from '../src/core/chronicle.js';
import {THEMES} from '../src/content/themes.js';
import {factionPanel} from '../src/ui/society.js';
import {roomJournalHTML} from '../src/foundry/compiler.js';

test('each site gives rivals different stakes, real seats and linked history',()=>{
  for(const theme of Object.keys(THEMES)){
    const d=generateDungeon({theme,seed:'parley',rooms:12});
    assert.ok(d.factions.length>=2,theme);
    assert.equal(new Set(d.factions.map(f=>f.goal)).size,d.factions.length);
    for(const f of d.factions){
      const seat=d.rooms.find(r=>r.id===f.seat);
      assert.equal(seat.factionId,f.id);
      assert.ok(f.members.some(m=>m.name===f.leader));
      assert.ok(f.territory.every(id=>d.rooms.some(r=>r.id===id&&r.factionId===f.id)));
      assert.equal(f.secret,THEMES[theme].truth);
      assert.ok(roomJournalHTML(d,seat).includes('Next move'));
    }
    assert.ok(d.factions.some(f=>d.history.some(e=>e.section==='adventure'&&e.event.includes(f.leader))));
    assert.doesNotMatch(factionPanel(d),/undefined|\[object Object\]/);
  }
});
test('family size affects local politics without redrawing the town',()=>{
  const town={seed:'plough',theme:'settlement',rooms:26,levels:3,people:'elves',landscape:'forest'};
  const small=generateDungeon({...town,familySize:'small'}),big=generateDungeon({...town,familySize:'large'});
  assert.deepEqual(small.rooms.map(r=>r.cells),big.rooms.map(r=>r.cells));
  assert.ok(big.households.every(f=>f.lineage==='Elven'&&f.members.length>=5));
  assert.ok(big.households.flatMap(f=>f.members).length>small.households.flatMap(f=>f.members).length);
  for(const f of big.factions)assert.equal(f.leader,big.rooms.find(r=>r.id===f.seat).resident);
  for(const r of big.rooms.filter(r=>r.above))assert.ok(big.households.some(f=>f.sites.includes(r.above)&&f.sites.includes(r.id)));
  assert.ok(big.factions.length===3);
});
test('refresh adds independent politics to a nested site',()=>{
  const town=generateDungeon({theme:'settlement',rooms:12});
  const {model}=attachLocation(town,town.rooms[0].id,'inn','interior');
  writeHistory(model);
  assert.equal(model.factions.filter(f=>f.type==='inn').length,2);
  const seats=model.factions.map(f=>f.seat);
  writeHistory(model,true);
  assert.deepEqual(model.factions.map(f=>f.seat),seats);
});
