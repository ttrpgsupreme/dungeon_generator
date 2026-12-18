import {rng} from '../core/random.js';
import {catalog} from './catalog.js';
import {replacesInlay} from './fixtures.js';
export const landmarks=catalog.landmarks;
export const innCuriosities=Object.fromEntries(landmarks.inn.map(([,id,name])=>[id,name]));


export function musterKind(seed,id){
  return rng(seed+'/muster/'+id)()<.65?'range':'gallows';
}

export function placeLandmarks(d){
  const {theme,curiosity}=d.settings;
  const choices=theme==='inn'&&Object.hasOwn(innCuriosities,curiosity)
    ?landmarks.inn.filter(([,id])=>id===curiosity):landmarks[theme];
  if(!choices)return;
  for(const level of d.levels){
    const random=rng(d.seed+'/landmarks/'+d.settings.theme+'/'+level.index);
    const rooms=d.rooms.filter(r=>r.level===level.index);
    const limit=rooms.length>=10&&random()<.58?2:1;
    const placed=new Set();
    for(const [purpose,motif,name,action,effect] of random.shuffle(choices)){
      if(placed.has(motif))continue;
      const room=rooms.find(r=>!r.extraFeatures?.some(f=>f.motif)&&r.purpose===purpose);
      if(!room)continue;
      const detail={motif,name,action,effect};
      if(replacesInlay(theme,motif))detail.furnished=true;
      if(purpose==='Muster Yard')Object.assign(detail,musterKind(d.seed,room.id)==='range'
        ?{name:'Archery range',action:'Examine the straw targets',effect:'A folded duty roster is tucked behind the middle target.'}
        :{name:'Empty gallows',action:'Read the names carved in the steps',effect:'The last name belongs to a guard still on duty.'});
      (room.extraFeatures??=[]).push(detail);
      placed.add(motif);
      if(placed.size===limit)break;
    }
  }
}

// Reserve whole cells and fit the drawing inside the same envelope. Inn
// curiosities already search the furnished room for their own mounting site.
export function landmarkArea(r){
  if(r.extraFeatures?.some(f=>f.furnished))return;
  const motif=r.extraFeatures?.find(f=>f.motif)?.motif;
  if(!motif||motif.startsWith('inn-')||motif==='drill')return;
  const radius=Math.min(r.w,r.h);
  const elongated=['casting','sluice','tanks','vats','vein','stains','bunks','graves','beds','benches','racks','pens','plots'].includes(motif);
  const extent=n=>Math.max(.5,Math.floor(Math.min(n-2,(elongated?n:radius)*.8)/2-.01)+.5);
  const w=extent(r.w),h=extent(r.h);
  return {x:r.cx+.5-w,y:r.cy+.5-h,width:2*w,height:2*h};
}
