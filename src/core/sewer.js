import {key} from './random.js';

export const wetChamber=r=>/^(Outfall|Main Sluice|Settling Tank|Overflow Basin|Filter Beds|Storm Drain|Waste Pit)$/.test(r.purpose);
export const basinRadius=r=>/^(Settling Tank|Overflow Basin)$/.test(r.purpose)?
  Math.max(1,Math.min(r.w,r.h)*.5-2.45):0;

// Follow the edited route. Service rooms finish at a screened outlet, while
// hydraulic rooms carry the water through to the next collector.
export function sewerRuns(d,index){
  const rooms=d.rooms.filter(r=>r.level===index);
  const dry=new Set(rooms.filter(r=>!wetChamber(r)).flatMap(r=>r.cells.map(p=>key(...p))));
  const runs=[];
  for(const link of [...d.connections,...d.entrances]){
    if(link.level!==index||!link.path||link.kind==='secret'||link.width<3)continue;
    let path=[];
    const flush=()=>{
      if(path.length>1)runs.push({path,width:link.width,link});
      path=[];
    };
    for(const p of link.path){
      if(dry.has(key(...p)))flush();
      else path.push(p);
    }
    flush();
  }
  return runs;
}
