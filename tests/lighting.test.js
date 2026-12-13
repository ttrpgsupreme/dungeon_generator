import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {lightsFor,changeLight,presets} from '../src/core/lighting.js';
import {floorSet,wallSegments} from '../src/core/geometry.js';
import {THEMES} from '../src/content/themes.js';

test('each generated light has an actual furnishing or a matching derived fixture',()=>{
  for(const theme of Object.keys(THEMES)){
    const d=generateDungeon({theme,rooms:10,condition:'maintained'});
    const floor=floorSet(d,0),lights=lightsFor(d,0);
    assert.deepEqual(lights,lightsFor(d,0));
    for(const l of lights){
      assert.ok(floor.has([Math.floor(l.x),Math.floor(l.y)].join()),theme);
      if(l.fixture.asset){
        const room=d.rooms.find(r=>r.id===l.roomId);
        assert.ok(room.assets.some(a=>a.x===l.x&&a.y===l.y&&a.type===l.fixture.asset));
      }else{
        assert.equal(l.fixture.symbol,l.type);
        if(l.type==='torch')assert.ok(l.fixture.mount);
      }
    }
  }
});

test('torch brackets land on solid wall faces',()=>{
  const d=generateDungeon({theme:'monastery',condition:'maintained'});
  const walls=wallSegments(d,0),torches=lightsFor(d,0).filter(l=>l.fixture.symbol==='torch');
  assert.ok(torches.length);
  for(const {fixture:{mount:{x,y}}} of torches){
    const dist=p=>Math.hypot(x-p[0],y-p[1]);
    assert.ok(walls.some(w=>!w.window&&!w.door&&Math.abs(dist(w.a)+dist(w.b)-Math.hypot(w.a[0]-w.b[0],w.a[1]-w.b[1]))<1e-6));
  }
});

test('thematic fixtures follow edited lights, and deletion removes the illustration',()=>{
  for(const [theme,condition,type] of [['crypt','haunted','ghost'],['tower','ritual','wisp'],['cavern','overgrown','spores'],['mine','maintained','lantern'],['glacier','maintained','frost']]){
    const d=generateDungeon({theme,condition,rooms:10});
    const light=lightsFor(d,0).find(l=>l.fixture.symbol===type);
    assert.ok(light,theme);
    const next=changeLight(d,0,light.id,{...light,type:'arcane',...presets.arcane});
    assert.equal(lightsFor(next,0).find(l=>l.id===light.id).fixture.symbol,'arcane');
    assert.ok(!lightsFor(changeLight(next,0,light.id,null),0).some(l=>l.id===light.id));
  }
});
