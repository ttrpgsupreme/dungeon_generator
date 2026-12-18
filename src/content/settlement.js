import {siteFor} from './catalog.js';
export const livestock={auto:'Local livestock',cattle:'Cattle',sheep:'Sheep',goats:'Goats',horses:'Horses',pigs:'Pigs','giant beetles':'Giant beetles'};
const {rooms,town}=siteFor('settlement');
export const {landscapes,trades,peoples,sizes,specialties,hallmarks}=town;
export const ancestry={dwarves:'Dwarven',elves:'Elven',halflings:'Halfling',goblins:'Goblin',humans:'Human'};
export const householdSizes={auto:'Varied',small:'Small',large:'Extended'};
export const plots=Object.fromEntries(rooms.map(({name,base,plot})=>[name,[base,plot.owner,plot.description]]));
export const outdoors=new Set(rooms.filter(r=>r.plot.outdoors).map(r=>r.name));
export function scaleOf(n){return n<12?'Hamlet':n<24?'Village':n<44?'Town':'Small city';}
export const barriers=n=>n<12?'open':n<32?'palisade':'curtain';

export const centres={auto:'Local landmark (random)',market:'Market Green',well:'Great Well',shaft:'Old Mineshaft',stones:'Standing Stones',tree:'Elder Tree',
  fountain:'Coin Fountain',dial:'Star Dial',theatre:'Sunken Theatre'};
export const farmland=new Set(['Stock Pen','Goat Terrace','Cropland','Orchard','Mushroom Beds']);
export const townCentres=new Set(Object.values(centres).slice(1));
export const landmarks={
  'Coin Fountain':{kind:'fountain',theme:'sewer',access:'well',action:'Plug the four spouts',
    clue:'All the coins have slipped into a narrow channel on the north side. Wet boot prints lead out of the pool.',
    effect:'Water drains into a deep collecting shaft. Iron hoops descend to a brick landing where the night crew sort the coins.'},
  'Star Dial':{kind:'dial',theme:'tower',access:'portal',action:'Turn the black moon to the rising sun',
    clue:'One brass orbit has worn a groove through the stone. It turns freely in the hour before dawn.',
    effect:'The stars align into a winding stair of cold blue light. At its far end someone is hurriedly shutting the observatory shutters.'},
  'Sunken Theatre':{kind:'theatre',theme:'catacomb',access:'portal',action:'Wear a mask and call for an encore',
    clue:'A line of salt divides the front row from the stage. Applause comes from beneath the boards during every rehearsal.',
    effect:'The stage opens on a second audience seated in a burial hall. A figure in the first row holds out a torn ticket.'},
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
  const pool=['market','well','stones','shaft','fountain','dial','theatre'];
  if(s.trade==='market')pool.push('theatre');
  if(s.trade==='pilgrim')pool.push('fountain');
  if(s.landscape==='mountains')pool.push('dial');
  if(s.landscape!=='caves')pool.push('tree');
  if(s.landscape==='forest')pool.push('tree','tree');
  if(s.landscape==='mountains'||s.trade==='mining')pool.push('shaft','shaft');
  if(s.trade==='pilgrim')pool.push('stones','stones');
  if(s.trade==='market')pool.push('market','market');
  return centres[random.pick(pool)];
}
