import {crossings,material} from '../src/core/crossings.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {floorSet,contours} from '../src/core/geometry.js';
import {haulageLine,railSamples} from '../src/core/railway.js';
import {nearRift} from '../src/core/rift.js';
import {importDungeon} from '../src/core/validation.js';

test('mine rails follow one continuous route and stay inside the tunnel at bends',()=>{
  for(const passages of ['mixed','direct','winding']){
    const d=generateDungeon({theme:'mine',rooms:24,levels:2,passages});
    for(const {index} of d.levels){
      const floor=floorSet(d,index),path=haulageLine(d,index);
      assert.ok(path.length>3);
      assert.equal(new Set(path.map(String)).size,path.length);
      if(!index)assert.deepEqual(path[0],d.entrances[0].path.at(-1));
      const samples=railSamples(path,index?null:d.entrances[0],floor);
      for(const {x,y,angle} of samples.slice(1,-1))for(const side of [-.26,.26]){
        assert.ok(floor.has([Math.floor(x-side*Math.sin(angle)),Math.floor(y+side*Math.cos(angle))].join()));
      }
    }
  }
});

test('river courses leave buildings clear, with public spans between banks',()=>{
  for(const theme of ['monastery','castle','watch','caves','cavern','wolf','tower']){
    const options={theme,rooms:16,entrances:3,planForm:theme==='tower'?'Bridge of wonders':'Concentric castle'};
    const d=generateDungeon({...options,river:'through'}),site=d.levels[0];
    assert.ok(site.rift.river);
    const {axis,at}=site.rift;
    assert.equal(new Set(d.rooms.map(r=>[r.cx,r.cy][axis]<at)).size,2);
    assert.ok(d.rooms.filter(r=>!r.level).every(r=>r.cells.every(p=>!nearRift(site,p))));
    const spans=d.connections.filter(c=>c.level===0&&c.required&&c.path.some(p=>p[axis]===at));
    assert.ok(spans.length);
    for(const c of spans){
      const crossing=c.path.filter(p=>nearRift(site,p));
      assert.equal(new Set(crossing.map(p=>p[1-axis])).size,1);
      assert.equal(crossing.length,17);
    }
    assert.ok(d.validation.valid);
    assert.deepEqual(importDungeon(JSON.stringify(d)),d);
    const off=generateDungeon({...options,river:'off'}).levels[0];
    assert.ok(!off.riverBank&&!off.rift?.river);
  }
  const outside=generateDungeon({theme:'castle',river:'outside'});
  assert.ok(outside.levels[0].riverBank&&!outside.levels[0].rift);
});

test('keep shapes control chambers and the gated inner curtain without splitting the building',()=>{
  const outlines=new Set();
  for(const keepShape of ['square','round','octagon']){
    const d=generateDungeon({theme:'castle',rooms:14,river:'through',planForm:'Concentric castle',keepShape});
    const keep=d.rooms.filter(r=>r.structure==='keep'),{axis,at}=d.levels[0].rift;
    const {gallery,walls}=contours(d,0);
    assert.ok(gallery.length&&walls.some(w=>w.ward&&w.door));
    assert.equal(new Set(keep.map(r=>[r.cx,r.cy][axis]<at)).size,1);
    outlines.add(JSON.stringify(keep.map(r=>r.cells.length)));
    assert.equal(generateDungeon({theme:'castle',keepShape}).levels[0].keepShape,keepShape);
  }
  assert.equal(outlines.size,3);
});

test('bridge decks have walkable lanes across the river',()=>{
  for(let w=1;w<=5;w++){
    const d=generateDungeon({theme:'caves',rooms:16,river:'through',bridgeWidth:w,bridgeMaterial:'stone'});
    const l=d.levels[0],floor=floorSet(d,0),spans=crossings(d,l);
    assert.equal(material(d.settings),'stone');
    assert.ok(spans.length);
    for(const {lo,hi} of spans){
      assert.ok(hi-lo>=w);
      for(let i=lo;i<hi;i++)assert.ok(floor.has((l.rift.axis?[i,l.rift.at]:[l.rift.at,i]).join(',')));
    }
  }
});
test('entrance landings retain the chosen width beside a facade',()=>{
  for(const [entranceStyle,width] of [['narrow',1],['open',3],['grand',5]]){
    const d=generateDungeon({theme:'inn',rooms:16,entranceStyle}),floor=floorSet(d,0);
    const [[x,y],[,bottom]]=d.entrances[0].opening;
    assert.equal(bottom-y,width);
    for(let i=y;i<bottom;i++)assert.ok(floor.has([x,i].join(','))&&!floor.has([x-1,i].join(',')));
  }
});

test('open crossings stop map and export walls at the banks',async()=>{
  const {lightsFor}=await import('../src/core/lighting.js');
  const {bankDistance}=await import('../src/core/crossings.js');
  const {wallSegments}=await import('../src/core/geometry.js');
  for(const [theme,seed,river] of [['caves','gap0','through'],['glacier','gap3','off']]){
    for(const bridgeStyle of ['walled','open','none']){
      const d=generateDungeon({theme,seed,river,bridgeStyle,rooms:16});
      const dist=bankDistance(d,d.levels[0]);
      const overGap=wallSegments(d,0).some(({a,b})=>dist(a.map((v,i)=>(v+b[i])/2))<0);
      assert.equal(overGap,bridgeStyle==='walled');
      if(bridgeStyle!=='walled')assert.ok(lightsFor(d,0).every(l=>dist([l.x,l.y])>=.65));
    }
  }
});
