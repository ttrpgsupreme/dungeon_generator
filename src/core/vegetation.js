import {isPlant} from '../content/plants.js';
import {clone,rng} from './random.js';

export function vegetation(d,index){
  const level=d.levels[index],edits=level.plantEdits??[];
  const overridden=new Set(edits.map(o=>o.id)),seen=new Set();
  const plants=[];
  function add(source,x,y,r){
    if(x<0||y<0||x>=level.width||y>=level.height)return false;
    const id=source+'/'+Math.round(x*100)+'/'+Math.round(y*100);
    if(overridden.has(id)||seen.has(id))return true;
    seen.add(id);
    const rand=rng(d.seed+'/'+id),cold=d.settings.landscape==='mountains';
    const dead=['burned','ruined','collapsed'].includes(d.settings.condition);
    const type=source==='orchard'?'appletree':source==='bush'?
      rand.pick(['hazelbush','hazelbush','hazelbush','juniper','bramble','gorsebush','rosebush',dead?'drythorn':'hazelbush']):
      rand()<(dead?.44:.06)?rand.pick(['snag','deadoak']):cold?
        rand.pick(['bluefir','snowpine','blackpine','blackpine','fieldoak']):
        rand.pick(['fieldoak','fieldoak','fieldoak','fieldoak','silverbirch','blackpine','bluefir','goldenmaple','copperbeech']);
    const width=Math.max(.5,Math.round(r*8)/4);
    plants.push({id,x,y,width,depth:width,type,variant:rand.int(0,2),rotation:rand.int(0,359),scale:1,freeform:true});
    return true;
  }
  return {add,items:()=>plants.concat(edits.filter(o=>!o.removed))};
}

export function checkPlant(level,o){
  if(!o||typeof o.id!=='string'||o.id.length>100)throw Error('Invalid plant identifier.');
  if(o.removed===true)return;
  if(!isPlant(o.type)||![o.x,o.y,o.rotation,o.width,o.depth].every(Number.isFinite)||
    o.x<0||o.y<0||o.x>=level.width||o.y>=level.height||
    Math.min(o.width,o.depth)<.25||Math.max(o.width,o.depth)>12)throw Error('Keep plants on the map and between ¼ and 12 squares.');
}

export function editPlants(model,index,updates){
  const next=clone(model),level=next.levels[index];
  const edits=new Map((level.plantEdits??[]).map(o=>[o.id,o]));
  for(const o of updates){
    checkPlant(level,o);
    if(o.removed&&o.id.startsWith('placed/'))edits.delete(o.id);
    else edits.set(o.id,o);
  }
  if(edits.size>4000)throw Error('This floor has reached its planting limit.');
  level.plantEdits=[...edits.values()];
  return next;
}
