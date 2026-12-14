import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,applyCondition} from '../src/core/generator.js';
import {nestingRooms,exitTrails,trackKind} from '../src/core/traces.js';
import {approachPlan} from '../src/core/approach.js';
import {conditionField} from '../src/illustration/condition.js';
import {floorSet} from '../src/core/geometry.js';
import {THEMES} from '../src/content/themes.js';

test('tracks use local inhabitants with occupation overrides',()=>{
  for(const [theme,expected] of Object.entries({tower:'bare',monastery:'bare',cavern:'claw',crypt:'skeletal',prison:'boot'})){
    assert.equal(trackKind({theme,condition:'evacuated'}),expected);
    assert.equal(trackKind({theme,condition:'undead'}),'skeletal');
    assert.equal(trackKind({theme,condition:'nesting'}),'claw');
  }
});

test('the outward trail follows bends and stairs and ignores secret shortcuts',()=>{
  const d={settings:{condition:'evacuated'},rooms:[
    {id:'hall',level:0,cx:2,cy:2},{id:'foot',level:1,cx:2,cy:2},{id:'end',level:1,cx:4,cy:3}
  ],entrances:[{roomId:'hall',level:0,path:[[2,2],[1,2],[0,2]],opening:[[0,2],[0,3]]}],
  connections:[{a:'hall',b:'foot',kind:'stairs'},
    {level:1,a:'foot',b:'end',path:[[2,2],[2,3],[3,3],[4,3]]},
    {level:1,a:'end',b:'foot',kind:'secret',path:[[4,3],[4,2],[3,2],[2,2]]}]};
  assert.deepEqual(exitTrails(d).map(s=>[s.level,s.x,s.y,s.dx,s.dy]),[
    [1,4,3,-1,0],[1,3,3,-1,0],[1,2,3,0,-1],[0,2,2,-1,0],[0,1,2,-1,0],[0,0,2,-1,0]
  ]);
  d.connections[1].doorEnds={a:'locked'};
  assert.ok(exitTrails(d).every(s=>s.level===0));
});

test('egg props and illustrated clutches agree across the entire site',()=>{
  for(const theme of Object.keys(THEMES))for(const rooms of [8,21]){
    const d=generateDungeon({theme,seed:'Brood',rooms,levels:3});
    applyCondition(d,'nesting');
    const brood=nestingRooms(d);
    assert.equal(brood.size,rooms===8?1:2);
    assert.deepEqual(new Set(d.rooms.filter(r=>r.assets.some(a=>a.type==='nest')).map(r=>r.id)),brood,theme);
    const drawn=d.levels.flatMap(l=>[...conditionField(d,l.index)].filter(([,v])=>v).map(([id])=>id));
    assert.deepEqual(new Set(drawn),brood,theme);
    assert.ok(d.validation.valid);
    assert.ok(exitTrails(d).some(step=>step.distance===0));
  }
});

test('approach roads start at a gate and reach the edge without crossing interiors',()=>{
  const kinds=new Set();
  for(const theme of Object.keys(THEMES)){
    const d=generateDungeon({theme,rooms:15,entrances:3,seed:'Gate',condition:'evacuated'});
    const floor=floorSet(d,0);
    for(const e of d.entrances){
      const {x,y,dx,dy,path,kind}=approachPlan(d,e);
      kinds.add(kind);
      assert.deepEqual([x-dx/2,y-dy/2],e.path.at(-1).map(n=>n+.5));
      for(const [i,v] of path.slice(1)){
        const p=[Math.floor(x+(i-.5)*dx-v*dy),Math.floor(y+(i-.5)*dy+v*dx)];
        assert.ok(!floor.has(String(p)),theme+' '+e.name+' '+p);
      }
    }
    const steps=exitTrails(d);
    assert.equal(new Set(steps.map(s=>[s.level,s.x,s.y].join())).size,steps.length);
    for(const s of steps){
      assert.equal(Math.abs(s.dx)+Math.abs(s.dy),1);
      if(!s.distance)assert.ok(!floor.has([s.x+s.dx,s.y+s.dy].join()));
    }
  }
  assert.ok(kinds.has('tunnel'));
  assert.equal(kinds.size,9);
});

test('woodland clearings vary with the entrance and stay out of frozen or volcanic caves',()=>{
  for(const theme of ['caves','cavern','wolf','glacier','basalt']){
    const d=generateDungeon({theme,rooms:8});
    const choices=new Set(Array.from({length:25},(_,i)=>approachPlan({...d,seed:'grove'+i},d.entrances[0]).grassy));
    assert.ok(choices.has(false));
    assert.equal(choices.has(true),!['glacier','basalt'].includes(theme));
  }
});

test('trees grow in reproducible groups clear of buildings and river channels',async()=>{
  const {treeSites}=await import('../src/illustration/woodland.js');
  const {contours}=await import('../src/core/geometry.js');
  for(const theme of ['castle','monastery','watch','temple']){
    const d=generateDungeon({theme,rooms:12,river:'through',seed:'demo3'});
    const floor=floorSet(d,0),{walls}=contours(d,0);
    const trees=treeSites(d,floor,walls);
    assert.ok(trees.length,theme);
    assert.deepEqual(trees,treeSites(d,floor,walls));
    for(const {x,y,r} of trees){
      const pad=Math.ceil(r);
      for(let u=x-pad;u<=x+pad;u++)for(let v=y-pad;v<=y+pad;v++)
        assert.ok(!floor.has([u,v].join()));
      const {rift}=d.levels[0];
      if(rift)assert.ok(Math.abs([x,y][rift.axis]-rift.at)>=11);
    }
  }
});
