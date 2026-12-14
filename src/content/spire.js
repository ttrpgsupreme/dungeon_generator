import {siteFor} from './catalog.js';

export function describeWonder(room){
  const {scene,action,effect,motif}=siteFor('tower').rooms[room.templateIndex].wonder;
  room.description=scene+' '+room.description;
  const feature={name:room.purpose,action,effect,...(motif?{motif}:{})};
  if(room.feature.name==='Sluice wheel'||motif)room.extraFeatures=[feature];
  else room.feature=feature;
}
