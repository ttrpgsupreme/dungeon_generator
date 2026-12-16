import {key,rng} from './random.js';
import {isFort,fortRoadFields} from './fort.js';
import {riverMode} from './rift.js';

export const streetOptions={
  settlementPattern:['Street plan',{auto:'Follow layout & terrain',linear:'Linear village',crossroads:'Crossroads',clustered:'Clustered hamlet',radial:'Radial',mining:'Mining terraces',agricultural:'Agricultural',woodland:'Woodland',riverside:'Riverside',fortified:'Fortified town'}],
  roadWidth:['Road width',{standard:'Standard',narrow:'Narrow',wide:'Broad'}],
  roadDensity:['Street density',{standard:'Standard',low:'Sparse',high:'Dense'}],
  streetIrregularity:['Street bends',{standard:'Natural',low:'Straight',high:'Winding'}],
  buildingSetback:['Building setback',{standard:'Standard',low:'At street',high:'Front gardens'}],
  openSpace:['Open space',{standard:'Standard',low:'Close plots',high:'Generous'}],
  alleyFrequency:['Alleys',{standard:'Occasional',none:'None',high:'Frequent'}],
  roadSurface:['Surface',{auto:'Local materials',earth:'Packed earth',gravel:'Gravel',stone:'Cobbles',grass:'Worn grass'}]
};
export function normalizeRoads(s){
  for(const [k,[,options]] of Object.entries(streetOptions)){
    if((s.theme!=='settlement'&&!(isFort(s)&&fortRoadFields.includes(k)))||!Object.hasOwn(options,s[k])||s[k]===Object.keys(options)[0])delete s[k];
  }
}

// Roads and plots share a coordinate field. The guide is a right of way,
// never painted unless an actual editable route uses it.
export function survey(s,style,rand){
  const pattern=s.settlementPattern??(style==='street'?'linear':style==='terrace'?'mining':
    riverMode(s,0)==='through'?'riverside':s.landscape==='forest'?'woodland':
    s.trade==='farm'?'agricultural':s.trade==='mining'||s.landscape==='mountains'?'mining':
    rand.pick(['crossroads','radial','clustered',s.rooms>=32?'fortified':'linear']));
  const bend=({low:0,high:1.65})[s.streetIrregularity]??1;
  const slope=(rand()-.5)*.38*bend,phase=rand()*6.28;
  const spacing=({low:28,high:17})[s.roadDensity]??22;
  const offset=rand()*Math.PI,mod=(t,n)=>Math.abs(t-n*Math.round(t/n));
  function field(x,y){
    const v=y-slope*x-bend*3*(Math.sin(x/15+phase)-Math.sin(phase));
    const u=x-bend*2*Math.sin(y/12);
    const a=Math.abs(u),b=Math.abs(v),r=Math.hypot(u,v);
    switch(pattern){
      case 'linear':return [b,Math.hypot(x/2.6,v*1.4)];
      case 'crossroads':return [Math.min(a,b),r*.64+Math.min(a,b)*.86];
      case 'radial':return [Math.min(mod(r,spacing),r*Math.abs(Math.sin(3*(Math.atan2(v,u)+offset)))/3),r];
      case 'mining':return [Math.min(mod(v,spacing*.83),Math.abs(u+v*.4)),Math.hypot(x*.66,v)+mod(v,spacing*.83)*.4];
      case 'agricultural':return [Math.min(mod(u,spacing*1.4),mod(v,spacing)),Math.hypot(u*.78,v)+Math.min(a,b)*.32];
      case 'woodland':{
        const trail=bend*6*(Math.sin(x/8+phase)-Math.sin(phase));
        return [Math.min(Math.abs(v-trail),Math.abs(u+v*.6)),Math.hypot(x*.85,v-trail*.66)];
      }
      case 'riverside':return [Math.min(Math.abs(y-bend*1.5*Math.sin(x/13)),a),Math.hypot(x*.46,y*1.3)];
      case 'fortified':return [Math.min(a,b,mod(Math.max(a,b),spacing*.85)),Math.max(a,b)+r*.19];
      default:{
        const t=Math.atan2(v,u)+offset;
        return [r*Math.abs(Math.sin(t*1.5))/1.5,r*.78+Math.min(r,20)*(1-Math.cos(t*3))*.44];
      }
    }
  }
  return {pattern,spacing,field,offset};
}

// Approximate tread in five-foot squares. Structural clearance stays integral
// for door slots, bridge decks and Foundry. Width edits supersede the tread.
export const roadWidths={primary:[1.82,2.15],secondary:[1.22,1.48],lane:[.84,1.04],alley:[.58,.71],footpath:[.4,.52],private:[.54,.66]};
export function classify(s,c,a,b){
  const length=b?Math.hypot(a.cx-b.cx,a.cy-b.cy):Infinity;
  const gate=isFort(s)&&b&&c.required&&(a.plannedRole===0||b.plannedRole===0);
  const type=gate||c.avenue||!b?'primary':!c.required?'alley':
    isFort(s)?(length>12?'secondary':'lane'):
    [a,b].some(r=>r.structure==='court'&&r.plannedRole!==1)?'footpath':
    a.plannedRole===1||b.plannedRole===1||length>18||b.siteTheme?'secondary':
    length<(a.w+b.w+a.h+b.h)/4+4?'private':'lane';
  const [lo,hi]=roadWidths[type],scale=({narrow:.8,wide:1.22})[s.roadWidth]??1;
  c.roadClass=type;
  c.roadWidth=Number(((lo+rng(s.seed+'/track/'+c.id)()*(hi-lo))*scale).toFixed(2));
}

// Incremental 5x5 coverage and one-cell verge. Existing tread is always
// cheaper than its shoulders. A perpendicular join pays for one step only.
export function traffic(costs,owners,existing,settings){
  const load=new Map(),verge=new Set(),gardens=new Set();
  // Keep side and rear strips for the scenery pass. Leave surveyed
  // rights of way free, and allow a forced approach on a constrained lot.
  const depth=settings.openSpace==='high'?2:1;
  for(const id of owners.keys()){
    const [x,y]=id.split(',').map(Number);
    for(let n=1;n<=depth;n++)for(const k of [key(x+n,y),key(x-n,y),key(x,y+n),key(x,y-n)]){
      if(!owners.has(k)&&(costs.get(k)??12)>3)gardens.add(k);
    }
  }
  return {
    spans:[],frontages:new Map(),
    bend:({low:4,high:.35})[settings.streetIrregularity]??1,
    get(id){return (costs.get(id)??12)+(gardens.has(id)?8:0)+(verge.has(id)?12:0)+Math.max(0,(load.get(id)??0)-7)*4},
    accept(c){
      const fresh=c.path.filter(p=>!owners.has(key(...p))&&!existing.has(key(...p)));
      if(!c.required&&(fresh.length<3||fresh.some(p=>(load.get(key(...p))??0)>10)))return false;
      for(const [x,y] of fresh){
        existing.add(key(x,y));
        for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
          const id=key(x+i,y+j);
          load.set(id,(load.get(id)??0)+1);
          if(Math.abs(i)+Math.abs(j)===1)verge.add(id);
        }
      }
      return true;
    }
  };
}
