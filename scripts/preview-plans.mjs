// Bake miniature ground plans once so opening the picker never generates a dungeon.
import {writeFileSync} from 'node:fs';
import {generateDungeon} from '../src/core/generator.js';
import {forms} from '../src/content/forms.js';
import {openYard} from '../src/core/geometry.js';

function simplify(points){
  return points.filter(([x,y],i,a)=>{
    if(!i||i===a.length-1)return true;
    const [p,q]=a[i-1],[u,v]=a[i+1];
    return (x-p)*(v-y)!==(y-q)*(u-x);
  });
}
function outline(cells){
  const edges=new Map();
  for(const [x,y] of cells){
    const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
    corners.forEach((a,i)=>{
      const b=corners[(i+1)%4];
      if(!edges.delete(b+';'+a))edges.set(a+';'+b,[a,b]);
    });
  }
  const next=new Map([...edges.values()].map(([a,b])=>[String(a),b]));
  let path='';
  while(next.size){
    let key=next.keys().next().value;
    const points=[];
    while(next.has(key)){
      const b=next.get(key);
      points.push(b);next.delete(key);key=String(b);
    }
    path+='M'+simplify(points).join(' ')+'Z';
  }
  return path;
}
const plans={};
for(const [theme,choices] of Object.entries(forms)){
  for(const [planForm] of choices){
    const map=generateDungeon({theme,planForm,rooms:theme==='settlement'?23:theme==='tower'?24:15,seed:'engraving-'+planForm,entrances:1,river:'none'});
    const rooms=map.rooms.filter(r=>r.level===0);
    const points=rooms.flatMap(r=>r.cells);
    const axes=[0,1].map(i=>points.map(p=>p[i]));
    const [x,y]=axes.map(p=>Math.min(...p));
    const [w,h]=axes.map(p=>Math.max(...p)-Math.min(...p)+1);
    let paths='',floor='',yards='';
    for(const c of map.connections)if(c.level===0&&c.path?.length)paths+='M'+simplify(c.path).join(' ');
    for(const r of rooms)if(openYard(r))yards+=outline(r.cells);else floor+=outline(r.cells);
    plans[theme+'/'+planForm]={x,y,w,h,paths,floor,yards};
  }
}
writeFileSync(new URL('../src/ui/preview-plans.json',import.meta.url),JSON.stringify(plans)+'\n');
console.log(Object.keys(plans).length+' plans');
