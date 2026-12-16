import {rng} from './random.js';

export const isFort=s=>s.theme==='watch'||s.theme==='castle';
export const fortRoadFields=['roadWidth','roadSurface','streetIrregularity'];
export const fortSettings={auto:'Vary with seed',fields:'Meadow',forest:'Forest',mountains:'Rocky upland',heath:'Heather moor'};
export function fortGround(s){
  return s.fortSetting&&s.fortSetting!=='auto'&&Object.hasOwn(fortSettings,s.fortSetting)
    ?s.fortSetting:rng(s.seed+'/fort-ground').pick(['fields','forest','mountains','heath']);
}
