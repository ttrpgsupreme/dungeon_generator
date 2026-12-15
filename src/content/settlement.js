import {siteFor} from './catalog.js';
export const livestock={auto:'Local livestock',cattle:'Cattle',sheep:'Sheep',goats:'Goats',horses:'Horses',pigs:'Pigs','giant beetles':'Giant beetles'};
const {rooms,town}=siteFor('settlement');
export const {landscapes,trades,peoples,sizes,specialties,hallmarks}=town;
export const plots=Object.fromEntries(rooms.map(({name,base,plot})=>[name,[base,plot.owner,plot.description]]));
export const outdoors=new Set(rooms.filter(r=>r.plot.outdoors).map(r=>r.name));
export function scaleOf(n){return n<12?'Hamlet':n<24?'Village':n<44?'Town':'Small city';}
export const barriers=n=>n<12?'open':n<32?'palisade':'curtain';

export const centres={auto:'Local landmark (random)',market:'Market Green',well:'Great Well',shaft:'Old Mineshaft',stones:'Standing Stones',tree:'Elder Tree'};
export const landmarks={
  'Great Well':{kind:'well',theme:'caves',access:'well',action:'Turn the west drum',
    clue:'The west rope is dry and smells of lamp oil. Its length is marked in door heights.',
    effect:'The bucket catches on a ledge. A draft coming through a cut doorway makes the rope sway.'},
  'Old Mineshaft':{kind:'shaft',theme:'mine',access:'shaft',action:'Ring the shift bell',
    clue:'The tally of brass shift tags has one more name than the village register.',
    effect:'Three knocks answer from below the flooded level. The cage eases upward by a foot.'},
  'Standing Stones':{kind:'stones',theme:'temple',access:'portal',action:'Sight along the paired notches',
    clue:'Lichen has been scraped from the inward face of every stone at exactly the same height.',
    effect:'Through the two notches the gap between the stones opens onto a long, torchlit colonnade.'},
  'Elder Tree':{kind:'tree',theme:'caves',access:'down',action:'Lift the mat of roots',
    clue:'Small muddy handprints mark the underside of a root, facing out from the trunk.',
    effect:'A flight of steps winds down between the roots. A fresh strip of wedding cloth is caught on the third step.'}
};
export function chooseCentre(s,random){
  if(s.townCenter&&s.townCenter!=='auto'&&Object.hasOwn(centres,s.townCenter))return centres[s.townCenter];
  const pool=['market','well','stones','shaft'];
  if(s.landscape!=='caves')pool.push('tree');
  if(s.landscape==='forest')pool.push('tree','tree');
  if(s.landscape==='mountains'||s.trade==='mining')pool.push('shaft','shaft');
  if(s.trade==='pilgrim')pool.push('stones','stones');
  if(s.trade==='market')pool.push('market','market');
  return centres[random.pick(pool)];
}
