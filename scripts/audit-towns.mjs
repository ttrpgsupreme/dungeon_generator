import {generateDungeon} from '../src/core/generator.js';
import {checkChronicle} from '../src/world/chronicle-check.js';
const count=Number(process.argv[2]??100);
if(!Number.isInteger(count)||count<1||count>10000)throw Error('Choose 1–10000 towns.');
const patterns=new Map(),origins=new Set(),types={},accuracy={},failures=[],conflicts=new Set();
for(let i=0;i<count;i++){
  const seed='audit-town-'+i;
  try{
    const d=generateDungeon({seed,rooms:5+i%22,theme:'settlement',trade:['farm','market','mining','pilgrim','timber'][i%5],
      landscape:['forest','fields','mountains','caves'][i%4],factions:i%3!==0});
    checkChronicle(d);
    const {events,identity,arcs}=d.world.chronicle;
    const signature=events.filter(e=>e.key&&e.id.endsWith('-0')).map(e=>e.key).sort().join('/');
    patterns.set(signature,(patterns.get(signature)||0)+1);
    origins.add(identity.origin);
    for(const a of arcs)conflicts.add(a.fact);
    for(const t of d.history.filter(e=>e.fact)){
      types[t.type]=(types[t.type]||0)+1;
      accuracy[t.accuracy]=(accuracy[t.accuracy]||0)+1;
    }
  }catch(error){failures.push({seed,error:error.message});}
}
console.log(JSON.stringify({count,failures,origins:origins.size,conflicts:conflicts.size,types,accuracy,
  uniquePatterns:patterns.size,diversity:patterns.size/count,repeated:[...patterns].filter(([,n])=>n>1).slice(0,10)},null,2));
if(failures.length)process.exitCode=1;
