import {rng,key} from './random.js';

const names={
  caves:'Natural arch across an underground river',cavern:'Tangled root bridge over a spore ravine',
  mine:'Timber trestle across an open stope',fortress:'Stone bridge over a deep gorge',
  sewer:'Service crossing above the interceptor',hideout:'Smugglers’ gangway across a hidden inlet',
  glacier:'Ice bridge over an open crevasse',basalt:'Basalt arch over flowing lava',tide:'Rock causeway over a tidal channel'};
export function splitBanks(settings,index,rooms,edges,margin){
  if(!Object.hasOwn(names,settings.theme))return;
  // Independent of art revisions, furnishing rolls and plan selection.
  if(rng(settings.seed+'/rift/'+settings.theme+'/'+index)()>=1/3)return;
  const random=rng(settings.seed+'/fault/'+index);
  let best;
  for(const axis of [0,1]){
    const center=r=>axis?r.cy:r.cx,half=r=>((axis?r.h:r.w)-1)/2;
    const sorted=[...rooms].sort((a,b)=>center(a)-center(b));
    const min=Math.min(...rooms.map(r=>center(r)-half(r))),max=Math.max(...rooms.map(r=>center(r)+half(r)));
    const n=rooms.length;
    for(let k=Math.ceil(n*.24);k<=n*.76;k++){
      if(center(sorted[k])===center(sorted[k-1]))continue;
      const left=sorted.slice(0,k),right=sorted.slice(k);
      const bank=Math.max(...left.map(r=>center(r)+half(r)))+1;
      const gap=Math.min(...right.map(r=>center(r)-half(r)))-bank;
      const shift=Math.max(0,13-gap);
      if(max-min+1+shift+2*margin>300)continue;
      const cut=center(sorted[k]);
      const crossings=edges.filter(({a,b})=>(center(a)<cut)!==(center(b)<cut)).length;
      const cost=shift*.55+Math.abs(k/n-.5)*12+crossings*1.4+random()*6;
      if(!best||cost<best.cost)best={axis,right,shift,at:bank+6-min+margin,cost};
    }
  }
  if(!best)return;
  const {axis,right,shift,at}=best;
  for(const r of right)r[axis?'cy':'cx']+=shift;
  return {axis,at};
}

// Keep a five-square approach on each bank. The router can only cross
// at the chosen span. The same path feeds the drawing and Foundry walls.
export function spanRoute(level,start,end,blocked,connection,theme){
  if(!level.rift)return;
  const {axis,at}=level.rift;
  const cross=(start[axis]<at)!==(end[axis]<at);
  const lane=Math.round((start[1-axis]+end[1-axis])/2);
  const length=axis?level.width:level.height;
  for(let i=0;i<length;i++){
    if(cross&&i===lane)continue;
    for(let j=at-4;j<=at+4;j++)blocked.add(axis?key(i,j):key(j,i));
  }
  if(cross&&connection){
    connection.benefit=names[theme]+'.'+(connection.required?'':' '+connection.benefit);
  }
}
export function nearRift(level,p){
  return level.rift&&Math.abs(p[level.rift.axis]-level.rift.at)<=4;
}
