import {rng} from '../core/random.js';
export const templeSettings={auto:'Vary with seed',fields:'Open plains',forest:'Sacred grove',mountains:'Mountain pass',caves:'Rock-cut cavern'};
export const templeStones={auto:'Vary with seed',ivory:'Ivory marble',sand:'Golden sandstone',basalt:'Black basalt',jade:'Jade mosaic',granite:'Mountain granite'};
export const palaceStyles={auto:'Vary with seed',royal:'Crimson velvet & marble',azure:'Sapphire & gold',emerald:'Emerald & ivory'};
const finishes={
  ivory:['marble','ashlar','#fff5de','#996132'],
  sand:['flags','cyclopean','#d99540','#873719'],
  basalt:['slate','cyclopean','#252533','#ecc782'],
  jade:['mosaic','ashlar','#639f85','#18584e'],
  granite:['granite','rock','#758292','#394456'],
  royal:['marble','ashlar','#ffeacf','#852a34'],
  azure:['tiles','ashlar','#a6c4d7','#284674'],
  emerald:['mosaic','ashlar','#fff4db','#165748']
};
export function templeGround(s){
  if(s.templeSetting&&s.templeSetting!=='auto')return s.templeSetting;
  if(s.planForm==='Cliff sanctuary')return 'mountains';
  return rng(s.seed+'/temple-setting').pick(['fields','forest','mountains','caves']);
}
export function grandFinish(s){
  const palace=s.theme==='palace';
  if(!palace&&s.theme!=='temple')return;
  const choice=palace?s.palaceStyle:s.templeStone;
  const [floor,wall,tint,accent]=finishes[choice]??finishes[rng(s.seed+'/finish').pick(Object.keys(palace?palaceStyles:templeStones).slice(1))];
  return {floor,wall,tint,accent};
}
