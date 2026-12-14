import {rng} from '../core/random.js';
import {catalog} from './catalog.js';
export const landmarks=catalog.landmarks;
export const innCuriosities=Object.fromEntries(landmarks.inn.map(([,id,name])=>[id,name]));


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
      (room.extraFeatures??=[]).push({motif,name,action,effect});
      placed.add(motif);
      if(placed.size===limit)break;
    }
  }
}
