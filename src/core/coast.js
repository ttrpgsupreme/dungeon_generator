import {rng} from './random.js';

export const coastSides={auto:'Vary with seed',west:'West',north:'North',east:'East',south:'South'};
export const harbourSizes={small:'Fishing pier',large:'Trading port',grand:'Grand harbour'};
export const depthFor=size=>({large:26,grand:32}[size]??20);
export function coastlineSide(s){
  if(!['coast','shore'].includes(s.river))return 'west';
  if(s.coastSide!=='auto')return s.coastSide??'west';
  const reserved=entryFields.slice(1,s.entrances??1).map(field=>s[field]);
  return rng(s.seed+'/seaward').pick(['west','east','north','south'].filter(side=>!reserved.includes(side)));
}
export const facing={west:[1,0],east:[-1,0],north:[0,1],south:[0,-1]};
export const approaches={west:['west','east','north'],north:['north','south','east'],east:['east','west','south'],south:['south','north','west']};
export function frontPlots(rooms,side){
  const [dx,dy]=facing[side];
  return rooms.slice().sort((a,b)=>dx*(a.cx-b.cx)+dy*(a.cy-b.cy)||
    Math.abs(a.cy*dx+a.cx*dy)-Math.abs(b.cy*dx+b.cx*dy));
}

// Local x points inland, local y runs along the beach. The same transform
// drives the painted shoreline, item exclusions, wall anchors and hit tests.
export function coastFrame(level){
  const {width,height,coastSide='west',harbourSize='small'}=level;
  const [dx,dy]=facing[coastSide];
  const swap=!!dy,x=dx<0?width:0,y=dy<0?height:0;
  const length=swap?width:height;
  const toMap=(u,v)=>[x+dx*u+Math.abs(dy)*v,y+dy*u+Math.abs(dx)*v];
  const local=(a,b)=>[dx*(a-x)+dy*(b-y),swap?a:b];
  const depth=level.riverBank??20;
  const reach=harbourSize==='grand'?30:harbourSize==='large'?18:0;
  return {length,depth,toMap,local,reach,transform:[dx,dy,Math.abs(dy),Math.abs(dx),x,y]};
}

export function pierPlan(level,opening){
  const frame=coastFrame(level);
  const [[x,y],[u,v]]=opening;
  const [end,mid]=frame.local((x+u)/2,(y+v)/2);
  const low=Math.max(5,mid-frame.reach)-mid,high=Math.min(frame.length-5,mid+frame.reach)-mid;
  const arms=[];
  for(const sign of [-1,1])for(let i=12;i<=(sign<0?-low:high)-2;i+=11)arms.push(sign*i);
  return {...frame,end,mid,low,high,arms};
}
export function onPier(level,opening,x,y){
  const {local,depth,mid,low,high,arms,reach}=pierPlan(level,opening);
  const [u,v]=local(x,y),s=u-depth+20,t=v-mid;
  return s>=4&&s<18&&Math.abs(t)<=(s<6.4?5.6:1.15)||
    reach>0&&(s>=14&&s<=23&&t>=low&&t<=high||
      arms.some(a=>Math.abs(t-a)<=1.3&&u>=2&&s<16));
}

// Reserve explicit choices before filling Automatic slots. The quay is itself
// a surface entrance, so its compass side belongs to the waterfront setting.
export const entryFields=['entranceSide','secondEntranceSide','thirdEntranceSide'];
export function entranceSides(settings){
  const coast=['coast','shore'].includes(settings.river);
  const sides=entryFields.map((key,i)=>i<settings.entrances&&Object.hasOwn(facing,settings[key])?settings[key]:null);
  if(coast)sides[0]=coastlineSide(settings);
  const used=new Set();
  for(let i=0;i<sides.length;i++){
    if(used.has(sides[i]))sides[i]=null;
    if(sides[i])used.add(sides[i]);
  }
  for(let i=0;i<sides.length;i++){
    if(sides[i])continue;
    const defaults=approaches[sides[0]??'west'];
    sides[i]=[defaults[i],...defaults,...Object.keys(facing)].find(s=>!used.has(s));
    used.add(sides[i]);
  }
  return sides;
}
