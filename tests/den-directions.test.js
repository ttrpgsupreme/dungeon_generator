import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {approachPlan} from '../src/core/approach.js';
import {importDungeon} from '../src/core/validation.js';
import {facing} from '../src/core/coast.js';

function checkDirections(d,sides){
  assert.equal(d.entrances.length,sides.length);
  d.entrances.forEach((e,i)=>{
    const {dx,dy}=approachPlan(d,e);
    assert.deepEqual([dx,dy],facing[sides[i]].map(n=>n?-n:0));
  });
}

test('all four grand approaches keep a two-square landing through save and reload',()=>{
  for(const entranceSide of Object.keys(facing)){
    const d=importDungeon(JSON.stringify(generateDungeon({theme:'crypt',rooms:10,seed:'steps',
      entranceSide,entranceStyle:'grand',entrances:1,river:'off'})));
    checkDirections(d,[entranceSide]);
    const e=d.entrances[0], [x,y]=e.path.at(-1), [dx,dy]=facing[entranceSide];
    const floor=new Set([...e.path,...e.shoulders,...d.rooms.flatMap(r=>r.cells)].map(pt=>pt.join()));
    for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
      assert.ok(floor.has([x+i*dy+j*dx,y+i*dx+j*dy].join()),entranceSide);
    }
  }
});

test('independent approaches reserve explicit sides even with an automatic harbour',()=>{
  const opts={seed:'Gables',rooms:16,entrances:3,secondEntranceSide:'west',thirdEntranceSide:'east'};
  for(const theme of ['tower','settlement','spider','castle']){
    const d=generateDungeon({...opts,theme,entranceSide:'south'});
    checkDirections(d,['south','west','east']);
  }
  const d=generateDungeon({...opts,theme:'settlement',river:'coast',coastSide:'auto'});
  assert.ok(['north','south'].includes(d.levels[0].coastSide));
  checkDirections(d,[d.levels[0].coastSide,'west','east']);
});

test('den plans differ in bare geometry and preserve their tunnel scale',()=>{
  const plans=new Set();
  for(const [theme,widths] of Object.entries({spider:[1,2],kobold:[1,3],basilisk:[2,3],wolf:[1,2],ghoul:[1,2,3],dragon:[3,5],troll:[3,4]})){
    const d=generateDungeon({theme,seed:'woven',rooms:9,river:'off',entrances:1,entranceSide:'north'});
    assert.ok(d.validation.valid,theme);
    checkDirections(d,['north']);
    plans.add(JSON.stringify(d.rooms.map(r=>[r.cx,r.cy,r.w,r.h,r.cells.length])));
    for(const c of d.connections.filter(c=>c.required))assert.ok(widths.includes(c.width),theme);
  }
  assert.equal(plans.size,7);
});

test('compact dens retain one entrance and the signature habitat after reload',()=>{
  const purposes={ghoul:'Carrion Court',spider:'Mother Web',troll:'Feasting Cave',dragon:'Hoard Vault',
    wolf:'Pack Hearth',kobold:'Gear Hall',basilisk:'Stone Menagerie'};
  for(const [theme,purpose] of Object.entries(purposes))for(let rooms=1;rooms<=4;rooms++){
    const settings={seed:'Gold',theme,rooms,levels:3,entrances:3,entranceSide:'east'};
    const d=importDungeon(JSON.stringify(generateDungeon(settings)));
    assert.equal(d.rooms.length,rooms);
    assert.equal(d.levels.length,1);
    assert.ok(d.validation.valid,theme);
    checkDirections(d,['east']);
    assert.ok(d.rooms.some(r=>r.purpose===purpose),theme);
  }
});

test('single chambers furnish their own lair pieces without the waterworks wheel',()=>{
  const pieces={ghoul:'breachedtomb',dragon:'tributechest',troll:'bograck',spider:'silkprey'};
  for(const [theme,piece] of Object.entries(pieces)){
    const d=generateDungeon({theme,rooms:1,seed:'Gold',river:'off'});
    const assets=d.rooms[0].assets.map(a=>a.type);
    assert.ok(assets.includes(piece),theme+' '+assets);
    assert.ok(!assets.includes('wheel'));
  }
});
