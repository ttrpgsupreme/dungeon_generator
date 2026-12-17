import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/core/generator.js';
import {residentIndex,residentGroups} from '../src/world/residents.js';
import {relationships,networkLayout,localLayout} from '../src/world/network.js';
import {portrait} from '../src/ui/portraits.js';

test('relationships preserve arrow semantics and parallel family and faction ties',()=>{
  const a={id:0,m:{room:'A',name:'A'},ties:new Map()};
  const b={id:1,m:{room:'B',name:'B'},ties:new Map()};
  const f={leader:'B',seat:'B'};
  a.factions=b.factions=[f];
  a.ties.set(b,'Parent');b.ties.set(a,'Child');
  const edges=relationships([a,b]);
  assert.deepEqual(edges.map(e=>[e.a.id,e.b.id,e.label,e.both]),[[1,0,'Parent of',false],[0,1,'Led by',false]]);
  a.ties.set(b,'Partner');b.ties.set(a,'Partner');
  assert.ok(relationships([a,b])[0].both);
});

test('city layouts include every person once with distinct portraits and bounded positions',()=>{
  const d=generateDungeon({theme:'settlement',rooms:56,seed:'network-city',familySize:'large',factions:true});
  const people=residentIndex(d);
  assert.ok(people.length>100);
  for(const mode of ['family','faction','room']){
    const groups=residentGroups(people,mode);
    for(const aspect of [.55,1.7,3]){
      const {points,width,height}=networkLayout(groups,aspect,mode==='family');
      assert.equal(points.size,people.length);
      const visited=[];
      for(const {x,y} of points.values()){
        assert.ok(x>=33&&y>=33&&x<=width-33&&y<=height-33);
        assert.ok(visited.every(pt=>Math.hypot(x-pt.x,y-pt.y)>68));
        visited.push({x,y});
      }
    }
  }
  const {points,width,height}=localLayout(people[0],people.slice(0,22),1.6);
  assert.equal(points.size,22);
  assert.deepEqual(points.get(people[0]),{x:width/2,y:height/2});
});

test('portraits are stable, reflect occupation and ancestry, and never interpolate authored markup',()=>{
  const m={name:'<script>',room:'r1',role:'Grower',dossier:{age:30,lineage:'Human'}};
  const svg=portrait(m);
  assert.equal(svg,portrait(structuredClone(m)));
  assert.doesNotMatch(svg,/script/);
  assert.notEqual(svg,portrait({...m,role:'Guard'}));
  assert.notEqual(svg,portrait({...m,dossier:{age:30,lineage:'Goblin'}}));
  assert.notEqual(svg,portrait({...m,dossier:{age:70,lineage:'Human'}}));
});
