import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCamera} from '../src/ui/camera.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const tile=(view,x,y)=>[(x-view.left)/view.scale,(y-view.top)/view.scale];

test('fit centres the floor and allows dragging without scrollbars',()=>{
  const c=mapCamera(),v=c.resize(900,600,60,30);
  near(v.width,882);
  near(v.top*2+v.height,600);
  const p=c.pan(45,-32);
  near(p.left,v.left+45);
  near(p.top,v.top-32);
  assert.deepEqual(c.fit(),v);
});

test('wheel zoom keeps the same tile under the cursor through scale limits',()=>{
  const c=mapCamera();
  c.resize(800,600,64,52);
  const [x,y]=tile(c.view(),370,285);
  for(const factor of [.5,1.35,4,1000,2,.0001,.1]){
    const [a,b]=tile(c.zoomBy(factor,370,285),370,285);
    near(x,a);near(y,b);
  }
});

test('pinch follows the moving midpoint and resize preserves the manual centre',()=>{
  const c=mapCamera(),v=c.resize(800,600,60,60);
  const [x,y]=tile(v,345,233);
  c.zoomBy(1.65,345,233);
  const p=c.pan(21,-12);
  const [a,b]=tile(p,366,221);
  near(x,a);near(y,b);
  const resized=c.resize(600,480,60,60);
  near(resized.scale,p.scale);
  tile(resized,300,240).forEach((value,i)=>near(value,tile(p,400,300)[i]));
  c.fit();
  assert.deepEqual(c.resize(800,600,60,60),v);
});

test('room focus accounts for the map border and pan cannot lose the map',()=>{
  const c=mapCamera();
  c.resize(700,400,60,40);
  const [x,y]=tile(c.focus({x:9,y:12,w:6,h:4},true),350,200);
  near(x,14);near(y,16);
  const p=c.pan(1e6,-1e6);
  assert.ok(p.left<700 && p.top+p.height>0);
});
