import {siteFor} from '../content/catalog.js';
import {rng,key} from './random.js';
import {coastFrame} from './coast.js';

export const surfaceRiver=theme=>siteFor(theme)?.environment.river==='surface';
export const riverSite=theme=>['surface','underground'].includes(siteFor(theme)?.environment.river);
export function riverMode(settings,index){
  const {theme,river}=settings;
  if(!riverSite(theme)||river==='off'||index&&surfaceRiver(theme))return null;
  if(theme==='settlement'&&['coast','shore'].includes(river))return river;
  if(theme==='settlement'&&settings.settlementPattern==='riverside'&&river==='auto')return 'through';
  if(surfaceRiver(theme)&&river==='outside')return 'outside';
  if(river==='through'||river==='outside')return 'through';
  if(river!=='on'&&rng(settings.seed+'/river/'+theme+'/'+index)()>=.28)return null;
  if(!surfaceRiver(theme))return 'through';
  return rng(settings.seed+'/banks/'+theme)()<.5?'through':'outside';
}

const names={
  caves:'Natural arch across an underground river',cavern:'Tangled root bridge over a spore ravine',
  mine:'Timber trestle across an open stope',fortress:'Stone bridge over a deep gorge',
  sewer:'Service crossing above the interceptor',hideout:'Smugglers’ gangway across a hidden inlet',
  glacier:'Ice bridge over an open crevasse',basalt:'Basalt arch over flowing lava',tide:'Rock causeway over a tidal channel'};
export const channelSite=theme=>Object.hasOwn(names,theme);
export function splitBanks(settings,index,rooms,edges,margin,pattern){
  if(settings.theme==='tower'&&!rooms.some(r=>r.structure==='spire'))return;
  const winding=riverMode(settings,index)==='through';
  if(!winding&&(!Object.hasOwn(names,settings.theme)||settings.theme==='caves'&&settings.river==='off'))return;
  // Independent of art revisions, furnishing rolls and plan selection.
  if(!winding&&rng(settings.seed+'/rift/'+settings.theme+'/'+index)()>=1/3)return;
  const random=rng(settings.seed+'/fault/'+index);
  let best;
  for(const axis of [0,1]){
    if(settings.theme==='settlement'&&pattern==='riverside'&&!axis)continue;
    const center=r=>axis?r.cy:r.cx,half=r=>((axis?r.h:r.w)-1)/2;
    const sorted=[...rooms].sort((a,b)=>center(a)-center(b));
    const min=Math.min(...rooms.map(r=>center(r)-half(r))),max=Math.max(...rooms.map(r=>center(r)+half(r)));
    const n=rooms.length;
    const surface=winding&&surfaceRiver(settings.theme);
    const hub=rooms.find(r=>r.drumRadius);
    if(hub&&axis!==(rooms.find(r=>r.structure==='spire').cx>=hub.drumRadius?0:1))continue;
    const padding=rooms.some(r=>r.structure==='keep')?6:0;
    for(let k=surface?1:Math.ceil(n*.24);k<=(surface?n-1:n*.76);k++){
      if(center(sorted[k])===center(sorted[k-1]))continue;
      const left=sorted.slice(0,k),right=sorted.slice(k);
      // Keep the gatehouse and flanking towers together, and never
      // stretch a gallery or the inner curtain across the stream.
      const group=fn=>left.some(fn)&&right.some(fn);
      if(surface&&(group(r=>r.structure==='keep')||
        settings.theme==='castle'&&group(r=>r.structure==='tower'||r.plannedRole===0)))continue;
      if(hub&&group(r=>['rotunda','chamber'].includes(r.structure)))continue;
      const reach=r=>r===hub?hub.drumRadius:half(r);
      const bank=Math.max(...left.map(r=>center(r)+reach(r)))+1;
      const gap=Math.min(...right.map(r=>center(r)-reach(r)))-bank;
      const shift=Math.max(0,(winding?21+padding*2:13)-gap);
      if(max-min+1+shift+2*margin>300)continue;
      const cut=center(sorted[k]);
      const crossings=edges.filter(({a,b})=>(center(a)<cut)!==(center(b)<cut)).length;
      const cloister=surface&&settings.theme==='monastery'&&group(r=>[0,1,2].includes(r.plannedRole));
      const cost=(cloister?100:0)+shift*.55+Math.abs(k/n-.5)*12+crossings*1.4+random()*6;
      if(!best||cost<best.cost)best={axis,right,shift,at:bank+(winding?10+padding:6)-min+margin,cost};
    }
  }
  if(!best)return;
  const {axis,right,shift,at}=best;
  for(const r of right)r[axis?'cy':'cx']+=shift;
  return winding?{axis,at,river:true}:{axis,at};
}

// Keep a five-square approach on each bank. The router can only cross
// at the chosen span. The same path feeds the drawing and Foundry walls.
export function spanRoute(level,start,end,blocked,connection,theme,bridgeStyle,spans){
  if(!level.rift)return;
  const {axis,at}=level.rift,half=level.rift.river?8:4;
  const cross=(start[axis]<at)!==(end[axis]<at);
  let lane=Math.round((start[1-axis]+end[1-axis])/2);
  if(cross&&spans){
    // One public crossing per district, shared by local address routes.
    const near=spans.find(i=>Math.abs(i-lane)<26);
    if(near!==undefined)lane=near;else spans.push(lane);
  }
  const length=axis?level.width:level.height;
  for(let i=0;i<length;i++){
    if(cross&&i===lane)continue;
    for(let j=at-half;j<=at+half;j++)blocked.add(axis?key(i,j):key(j,i));
  }
  if(cross&&connection){
    connection.benefit=(bridgeStyle==='none'?'Unbridged crossing between open banks':level.rift.river?'Bridge across the winding river':names[theme])+'.'+(connection.required?'':' '+connection.benefit);
  }
}
export function nearRift(level,p){
  if(level.coast)return coastFrame(level).local(p[0]+.5,p[1]+.5)[0]<level.riverBank;
  return level.riverBank&&p[0]<level.riverBank||level.rift&&Math.abs(p[level.rift.axis]-level.rift.at)<=(level.rift.river?8:4);
}
