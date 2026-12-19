import {rng} from '../core/random.js';

export const dragonTypes={auto:'Vary with seed',fire:'Fire',water:'Water',frost:'Frost',storm:'Storm',earth:'Earth'};
export const dragonAges={wyrmling:'Wyrmling',young:'Young',adult:'Adult',ancient:'Ancient'};
export const dragonAge=s=>Object.keys(dragonAges).indexOf(s.dragonAge??'adult');
export function dragonType(s){
  if(!s.dragonType)return rng(s.seed+'/volcano')()<.72?'fire':'earth';
  if(s.dragonType!=='auto'&&Object.hasOwn(dragonTypes,s.dragonType))return s.dragonType;
  return rng(s.seed+'/dragon-type').pick(Object.keys(dragonTypes).slice(1));
}

// Keep the biggest rooms under 600 squares. Reserve the most space for the
// flight path, water chambers and sleeping shelf, even in a one-room lair.
export function dragonSize(s,role,count,w,h,level=0,ordinal=0){
  const age=dragonAge(s),type=dragonType(s);
  const great=count===1||role===1||role===2||role===4;
  const size=[9,13,17,21][age];
  const delta=(s.space==='open'?2:s.space==='tight'?-2:0)+(great&&type==='water'?2:0);
  const side=Math.min(25,Math.max(7,size+delta));
  const rand=rng(s.seed+'/dragon-size/'+level+'/'+ordinal);
  const limit=great?side:Math.min(count>80?11:count>50?13:21,side-2);
  const [dx,dy]=rand.pick([[2,-2],[0,0],[-2,2],[2,-4],[-4,2],[0,-2],[-2,0]]);
  const min=great?Math.max(7,side-4):Math.min(limit,[5,7,11,15][age]);
  const dimension=(change,span)=>Math.max(min,Math.min(25,limit+change-(great?0:span<9?2:0)));
  let x=dimension(dx,w),y=dimension(dy,h);
  if(x*y>600)y=23;
  return [x,y];
}

const habitat={
  water:['Flooded Maw','Tidal Chimney','Ripples spread across the underground lake. A low shelf vanishes beneath the water, worn smooth by passing scales.'],
  fire:['Scorched Maw','Smoke Flue','Heat shimmers above a basalt lip. Slag and melted coins mark the reach of the last lava flow.'],
  frost:['Rime Gate','Ice Chimney','Blue ice climbs the walls. Deep claw marks score the frozen floor beside the tribute.'],
  storm:['Thunder Gate','Wind Shaft','The air tastes of copper. Lightning has fused the grit into branching seams of black glass.'],
  earth:['Buried Maw','Quartz Shaft','Great mineral spires lean over the hoard. Gold dust lies in the seams of the broken rock.']
};
export function dragonKey(s,room){
  const type=dragonType(s),[maw,shaft,detail]=habitat[type];
  room.name=room.name.replace('Scorched Maw',maw).replace('Smoke Flue',shaft);
  if(room.purpose==='Hoard Vault'){
    const age=dragonAges[s.dragonAge].toLowerCase();
    room.description=(age.startsWith('a')?'An ':'A ')+age+' '+type+' dragon keeps its hoard here. '+detail+' '+room.description;
  }
}

export function dragonProfile(s,profile){
  if(!s.dragonType)return profile;
  const substitutes={
    water:{scorch:'kelp',fumarole:'reeds',cinders:'scales'},
    frost:{scorch:'iceflower',fumarole:'crystal',cinders:'iceflower'},
    storm:{scorch:'crystal',fumarole:'crystal',cinders:'talons'},
    earth:{scorch:'rock',fumarole:'spar',cinders:'rock'}
  }[dragonType(s)];
  if(!substitutes)return profile;
  const replace=id=>substitutes[id]??id;
  const result={...profile,focus:replace(profile.focus)};
  for(const key of ['required','assembly','optional','fittings'])result[key]=profile[key].map(replace);
  return result;
}
