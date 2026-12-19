import {rng} from './random.js';
import {doorAt} from './geometry.js';
import {roomIndex} from '../content/catalog.js';

export const housePlans={mixed:'Vary by house (1–3 rooms)',single:'One room',two:'Two rooms',three:'Three rooms'};

// Cut a strip from a side clear of the routes into the main room. Keep
// the old street endpoints, the stair centre and the building footprint.
export function partitionHomes(d){
  const {housePlan}=d.settings;
  if(!housePlan||housePlan==='single')return;
  const reserved=new Set([...d.connections,...d.entrances].filter(c=>c.level===0)
    .flatMap(c=>(c.path??[]).map(p=>p.join())));
  for(const home of d.rooms.slice()){
    if(home.siteTheme||home.level||!['Cottage','Farmhouse'].includes(home.purpose))continue;
    const rand=rng(d.seed+'/house/'+home.id);
    const count=Math.min(150-d.rooms.length,({two:1,three:2})[housePlan]??rand.pick([0,1,1,2]));
    if(count<1)continue;
    const center=[home.cx,home.cy],size=[home.w,home.h];
    const choices=rand.shuffle([[0,1],[0,-1],[1,1],[1,-1]]);
    choices.sort(([a],[b])=>size[b]-size[a]);
    for(const [axis,sign] of choices){
      const cross=1-axis,depth=Math.floor(size[axis]/2);
      const strip=home.cells.filter(p=>sign*(p[axis]-center[axis])>0);
      if(strip.length!==depth*size[cross]||strip.some(p=>reserved.has(p.join())))continue;
      const parts=count===1?[strip]:[strip.filter(p=>p[cross]<=center[cross]),strip.filter(p=>p[cross]>center[cross])];
      if(parts.some(part=>part.length<4))continue;
      home.cells=home.cells.filter(p=>sign*(p[axis]-center[axis])<=0);
      if(sign<0)home[axis?'y':'x']+=depth;
      home[axis?'h':'w']-=depth;
      for(const [i,cells] of parts.entries()){
        const x=Math.min(...cells.map(p=>p[0])),y=Math.min(...cells.map(p=>p[1]));
        const w=Math.max(...cells.map(p=>p[0]))-x+1,h=Math.max(...cells.map(p=>p[1]))-y+1;
        const number=d.rooms.length+1,id='room-'+number;
        const inner=[x+Math.floor((w-1)/2),y+Math.floor((h-1)/2)];
        inner[axis]=center[axis]+sign;
        const outer=inner.slice();outer[axis]=center[axis];
        const purpose=i?'Granary':'Family Lodging';
        d.rooms.push({id,number,level:0,homeId:home.id,district:home.district,locked:false,
          purpose,templateIndex:roomIndex('settlement',purpose),assets:[],shape:'rectangle',
          x,y,w,h,cx:depth===2?inner[0]:x+Math.floor(w/2),cy:depth===2?inner[1]:y+Math.floor(h/2),cells});
        d.connections.push({id:'house-'+id,level:0,a:home.id,b:id,kind:'passage',required:true,
          outdoor:false,path:[outer,inner],doors:[doorAt(outer,inner)],benefit:'Interior household door.'});
      }
      break;
    }
  }
}
