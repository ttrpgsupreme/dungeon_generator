import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,editRoom} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {contours,openYard} from '../src/core/geometry.js';
import {specialties,centres,farmland,townCentres} from '../src/content/settlement.js';
import {residentRoster} from '../src/world/residents.js';
import {peopleAt} from '../src/ui/society.js';

test('settlement scale controls defences, trades, fields and lodging',()=>{
  for(const [rooms,landscape,trade,crop,wall] of [
    [8,'fields','farm','Cropland','open'],[16,'forest','timber','Orchard','palisade'],
    [32,'mountains','pilgrim','Goat Terrace','curtain'],[56,'caves','mining','Mushroom Beds','curtain']
  ]){
    const d=generateDungeon({theme:'settlement',rooms,levels:3,landscape,trade,people:'dwarves',seed:'burgh'+rooms});
    assert.ok(d.validation.valid,d.validation.errors.join());
    assert.equal(d.levels[0].enclosure,wall);
    assert.equal(contours(d,0).walls.some(s=>s.perimeter),wall!=='open');
    const ground=d.rooms.filter(r=>!r.level);
    assert.equal(ground.length,rooms);
    assert.equal(ground.filter(r=>Object.values(centres).includes(r.purpose)).length,1);
    for(const name of [crop,'Coaching Inn',specialties[trade][0]])assert.ok(ground.some(r=>r.purpose===name),name);
    assert.ok(ground.some(r=>r.herd));
    const roster=residentRoster(d);
    for(const r of d.rooms){
      assert.ok(r.district);
      if(!farmland.has(r.purpose)&&!townCentres.has(r.purpose)){assert.ok(r.resident);continue;}
      assert.ok(!r.resident&&!roster.some(p=>p.room===r));
      const owners=d.households.filter(f=>f.sites.includes(r.id));
      if(farmland.has(r.purpose)){
        assert.equal(owners.length,1);
        assert.ok(owners[0].members.some(m=>m.room===owners[0].sites[0]));
        assert.match(peopleAt(d,r),/Land ownership/);
      }else{
        assert.equal(owners.length,0);
        assert.equal(peopleAt(d,r),'');
        assert.ok(!r.factionId);
      }
    }
    assert.ok(d.rooms.some(r=>r.purpose==='Guest Rooms'&&r.above));
    if(rooms>=44)assert.ok(ground.some(r=>r.purpose==='Town Hall'));
    for(const r of d.rooms.filter(r=>r.level)){
      const lower=d.rooms.find(q=>q.id===r.above);
      assert.ok(!openYard(lower));
      assert.deepEqual(lower.cells,r.cells);
      assert.equal(lower.district,r.district);
    }
    assert.deepEqual(importDungeon(JSON.stringify(d)),d);
  }
});

test('street plans leave public routes outside unrelated buildings and align gate aprons',()=>{
  for(const planForm of ['Market borough','High street','Hillside terraces']){
    const opts={theme:'settlement',planForm,seed:'city35',rooms:32,river:'through',entrances:3};
    const d=generateDungeon(opts);
    assert.ok(d.validation.valid,d.validation.errors.join());
    assert.deepEqual(d,generateDungeon(opts));
    const owners=new Map(d.rooms.filter(r=>!r.level&&!openYard(r)).flatMap(r=>r.cells.map(p=>[p.join(),r.id])));
    const usage=new Map();
    for(const c of [...d.connections,...d.entrances].filter(c=>c.path)){
      for(const p of c.path){
        const k=p.join(),id=owners.get(k);
        if(id)assert.ok([c.a,c.b,c.roomId].includes(id));
        else usage.set(k,(usage.get(k)??0)+1);
      }
    }
    assert.ok([...usage.values()].some(n=>n>=3));
    for(const e of d.entrances){
      const fixed=e.opening[0][0]===e.opening[1][0]?1:0;
      assert.ok(e.path.slice(-5).every(p=>p[fixed]===e.path.at(-1)[fixed]));
    }
    const inn=d.rooms.find(r=>r.purpose==='Coaching Inn');
    const changed=editRoom(d,inn.id,{density:40});
    assert.equal(changed.rooms.find(r=>r.id===inn.id).resident,inn.resident);
    assert.ok(changed.validation.valid);
  }
});

test('village scenery occupies free ground, with large fields only at the fringe',async()=>{
  const {villageSites}=await import('../src/illustration/village.js');
  const {floorSet}=await import('../src/core/geometry.js');
  const {riverCourse}=await import('../src/illustration/river.js');
  for(const landscape of ['fields','forest','mountains','caves']){
    const d=generateDungeon({theme:'settlement',rooms:16,landscape,river:'through',seed:'demo3'});
    const level=d.levels[0],river=riverCourse(d,level);
    const floor=floorSet(d,0),{walls}=contours(d,0),items=villageSites(d,floor,walls);
    assert.deepEqual(items,villageSites(d,floor,walls));
    assert.ok(items.some(s=>s.kind===(landscape==='caves'?'fungi':'bush')));
    assert.equal(items.some(s=>s.kind==='field'),landscape==='fields');
    if(landscape==='forest')assert.ok(items.some(s=>s.kind==='tree'&&floor.has([Math.floor(s.x),Math.floor(s.y)].join())));
    if(landscape==='caves')assert.ok(!items.some(s=>s.kind==='tree'));
    const paths=[...d.connections,...d.entrances].filter(c=>c.level===0&&c.path);
    for(const {kind,x,y,a,b} of items){
      if(kind==='field')assert.ok(x===a||y===b||x===level.width-a||y===level.height-b);
      for(const r of d.rooms.filter(r=>!r.level))
        assert.ok(Math.abs(r.cx+.5-x)>=a+r.w/2||Math.abs(r.cy+.5-y)>=b+r.h/2,kind);
      for(const c of paths)for(const [u,v] of c.path)
        assert.ok(Math.abs(x-u-.5)>=a+c.width/2||Math.abs(y-v-.5)>=b+c.width/2,kind);
      const [cross,t]=river.axis?[y,x]:[x,y];
      assert.ok(Math.abs(cross-river.center(t))>river.radius(t)+(river.axis?b:a),kind);
    }
  }
});

test('livestock overrides follow the pen through save and reload',()=>{
  for(const livestock of ['horses','pigs','cattle','goats','sheep','giant beetles','auto']){
    const d=generateDungeon({theme:'settlement',rooms:16,landscape:'caves',livestock,seed:'herder'});
    const pen=importDungeon(JSON.stringify(d)).rooms.find(r=>r.herd);
    if(livestock==='auto')assert.ok(['goats','pigs'].includes(pen.herd));
    else assert.equal(pen.herd,livestock);
    assert.ok(pen.description.includes(pen.herd));
  }
});

test('timber wall walks stay inside the collision line and clear of scenery',async()=>{
  const {floorSet}=await import('../src/core/geometry.js');
  const {villageSites}=await import('../src/illustration/village.js');
  for(const theme of ['watch','settlement']){
    const d=generateDungeon({seed:'Hearth',theme,defences:'palisade',rooms:14,levels:1});
    const {walls}=contours(d,0),floor=floorSet(d,0),sites=villageSites(d,floor,walls);
    let samples=0;
    for(const {a:[x,y],b:[u,v],door,perimeter} of walls){
      const length=Math.hypot(u-x,v-y);
      if(!perimeter||door||length<6)continue;
      for(let i=2;i<length-2;i++){
        const a=x+((u-x)*i-(v-y)*1.3)/length,b=y+((v-y)*i+(u-x)*1.3)/length;
        assert.ok(floor.has(Math.floor(a)+','+Math.floor(b)));
        assert.ok(!sites.some(s=>Math.abs(s.x-a)<s.a&&Math.abs(s.y-b)<s.b));
        samples++;
      }
    }
    assert.ok(samples>10);
    assert.ok(walls.some(s=>s.perimeter&&s.door));
  }
});
