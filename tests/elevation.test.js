import {coastFrame} from '../src/core/coast.js';
import {riverCourse} from '../src/core/crossings.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {importDungeon} from '../src/core/validation.js';
import {changeArea,heightMap,projectedSurface,unproject} from '../src/core/elevation.js';

const box=(x,y,w,h,feet)=>({feet,points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
for(const theme of ['settlement','monastery']){
  test(theme+' elevation preserves foundations, routes, floor isolation and saved shapes',()=>{
    const original=generateDungeon({seed:'bluff',theme,rooms:12,levels:2});
    const r=original.rooms.find(r=>!r.level&&!r.site);
    const area=box(r.x,r.y,r.w,r.h,25);
    const edited=changeArea(original,0,null,area);
    const restored=importDungeon(JSON.stringify(edited));
    assert.deepEqual(restored.levels[0].elevations,[area]);
    assert.deepEqual(edited.connections,original.connections);
    assert.equal(heightMap(original,0),null);
    if(edited.levels.length>1)assert.equal(heightMap(edited,1),null);
    const field=heightMap(restored,0);
    for(const [x,y] of r.cells)assert.equal(field.sample(x+.5,y+.5),25);
    const changed=changeArea(edited,0,0,{...area,feet:-20});
    assert.equal(heightMap(changed,0).sample(...r.cells[0]),-20);
    assert.equal(heightMap(changeArea(changed,0,0,null),0),null);
    for(const bad of [{...area,feet:41},{...area,points:[[2,2]]},box(-1,0,2,2,5)]){
      edited.levels[0].elevations=[bad];
      assert.throws(()=>importDungeon(JSON.stringify(edited)));
    }
  });
}
test('overlapping contours produce smooth grades and invertible parallax',()=>{
  const field=heightMap({rooms:[],levels:[{width:40,height:40,elevations:[box(4,4,32,32,40),box(12,12,16,16,-40)]}]},0);
  assert.equal(field.sample(20,20),-40);
  assert.ok(Math.abs(field.sample(12,18))<35);
  assert.ok(field.sample(8,8)>39);
  const offset={x:.22*field.lift,y:-.97*field.lift};
  for(let x=0;x<40;x+=.37)for(let y=0;y<40;y+=.41){
    const z=field.sample(x,y);
    const [a,b]=unproject(field,offset,x+z*offset.x,y+z*offset.y);
    assert.ok(Math.hypot(x-a,y-b)<.001);
  }
});

test('river bends and every coastline stay at sea level under raised ground',()=>{
  for(const coastSide of ['west','east','north','south',null]){
    const d=generateDungeon({theme:'settlement',seed:'bluff',rooms:10,river:coastSide?'coast':'outside',coastSide:coastSide??'auto'});
    const level=d.levels[0];
    level.elevations=[box(0,0,level.width,level.height,30)];
    const field=heightMap(d,0);
    const coast=coastSide&&coastFrame(level);
    const stream=!coast&&riverCourse(d,level);
    for(let i=3;i<(coast||stream).length-3;i++){
      const p=coast?coast.toMap(8,i):stream.point(i,0);
      assert.equal(field.sample(...p),0);
    }
  }
});

test('nearby opposing heights preserve usable hill lift and rigid foundations',()=>{
  for(const theme of ['settlement','monastery','caves']){
    const d=generateDungeon({theme,seed:'bluff',rooms:24});
    const l=d.levels[0],mid=Math.floor(l.width/2);
    l.elevations=[box(1,2,mid-1,l.height-4,35),box(mid,2,l.width-mid-1,l.height-4,-30)];
    const f=heightMap(d,0),mesh=projectedSurface(f);
    assert.ok(mesh.lift>.08);
    assert.ok(mesh.z.some(z=>z>20));
    for(const pad of f.pads)for(const k of pad)assert.equal(mesh.z[k],mesh.z[pad[0]]);
    for(let i=0;i<f.fixed.length;i++)if(f.fixed[i]===2)assert.equal(Math.abs(mesh.z[i]),0);
    for(const dx of [-.32,.32]){
      const shift={x:mesh.lift*dx,y:-mesh.lift*.95};
      for(let y=1;y<l.height;y+=1.65)for(let x=1;x<l.width;x+=1.35){
        const z=mesh.sample(x,y);
        const [u,v]=unproject(mesh,shift,x+z*shift.x,y+z*shift.y);
        assert.ok(Math.hypot(u-x,v-y)<.002);
      }
    }
  }
});

test('street grades ease the climb through a steep bank',()=>{
  const d={rooms:[],levels:[{width:50,height:50,elevations:[box(25,1,24,48,25)]}],
    connections:[{level:0,path:Array.from({length:46},(_,i)=>[i+2,10]),width:3}]};
  const field=heightMap(d,0);
  const gradient=y=>field.sample(26,y)-field.sample(24,y);
  assert.ok(gradient(10)<gradient(30));
  assert.ok(gradient(10)>0);
});
