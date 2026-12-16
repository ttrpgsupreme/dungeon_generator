// Compare with the archived baseline described in docs/street-cases.js.
import {cases} from '../docs/street-cases.js';
import {generateDungeon} from '../src/core/generator.js';
import {layout,planPath} from '../src/core/map-edit.js';
import {generateDungeon as before} from '../tmp/roads-base/src/core/generator.js';
import * as old from '../tmp/roads-base/src/core/map-edit.js';
import assert from 'node:assert/strict';

function audit(s,gen,editor){
  const start=performance.now(),d=gen(s),ms=performance.now()-start;
  assert.ok(d.validation.valid,d.validation.errors.join());
  const g=editor.layout(d,0);
  const path=g.paths.find(p=>p.ends.length===2&&p.c.path.some(p=>!g.owners.has(p.join())));
  const via=path.c.path.find(p=>!g.owners.has(p.join()));
  const t=performance.now();
  for(let i=0;i<5;i++)editor.planPath(d,g,path.c.id,{via});
  const preview=(performance.now()-t)/5;
  // Sample nominal tread on a quarter grid, excluding addresses and the
  // designed communal square. This does not measure art or antialiasing.
  const stride=1600,paint=new Set(),centres=new Set();
  for(const {c} of g.paths){
    const r=(c.roadWidth??c.width)*2;
    for(let i=1;i<c.path.length;i++){
      const [a,b]=c.path[i-1],[x,y]=c.path[i];
      if(!g.owners.has([x,y].join()))centres.add(y*stride+x);
      for(let j=0;j<=4;j++){
        const u=a*4+(x-a)*j,v=b*4+(y-b)*j;
        for(let dx=-Math.ceil(r);dx<r;dx++)for(let dy=-Math.ceil(r);dy<r;dy++){
          if((dx+.5)**2+(dy+.5)**2<=r*r)paint.add((v+dy)*stride+u+dx);
        }
      }
    }
  }
  let area=0,hot=0;
  for(const p of paint)if(!g.owners.has([Math.floor((p%stride+2)/4),Math.floor((Math.floor(p/stride)+2)/4)].join()))area+=1/16;
  for(const p of centres){
    let n=0;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(centres.has(p+i*stride+j))n++;
    if(n>10)hot++;
  }
  return {ms,preview,area,hot,tiles:centres.size};
}
const samples=[0,1,2,3].flatMap(cases),rows=[[],[]];
for(const [i,s] of samples.entries()){
  for(const j of [i%2,1-i%2])rows[j].push(j?audit(s,generateDungeon,{layout,planPath}):audit(s,before,old));
}
for(const row of rows)console.log(Object.fromEntries(Object.keys(row[0]).map(k=>[k,Number((row.reduce((n,o)=>n+o[k],0)/row.length).toFixed(3))])));
