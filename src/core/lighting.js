import {lightSites} from './light-sites.js';
import {key,clone} from './random.js';
import {floorSet,wallSegments} from './geometry.js';

// A single source of truth for the map, key and exported ambient lights.
// Coordinates are in map squares. Foundry radii are in feet.
export function darknessFor(level){
  return Number.isFinite(level.darknessLevel)?Math.max(0,Math.min(1,level.darknessLevel)):.78;
}

export const presets={
  torch:{name:'Torch',color:'#ffae53',bright:10,dim:25},
  candle:{name:'Candles',color:'#ffd694',bright:5,dim:15},
  hearth:{name:'Fire',color:'#ff793c',bright:15,dim:35},
  lantern:{name:'Lantern',color:'#ffe1a1',bright:15,dim:30},
  arcane:{name:'Arcane',color:'#b18aff',bright:10,dim:30},
  frost:{name:'Cold glow',color:'#7ddcff',bright:10,dim:25},
  ghost:{name:'Ghost light',color:'#90e6e3',bright:5,dim:20},
  wisp:{name:'Magic wisp',color:'#bd9cff',bright:5,dim:25},
  spores:{name:'Foxfire',color:'#7df5ba',bright:5,dim:25}
};

export function lightsFor(d,level,walls=wallSegments(d,level),floor=floorSet(d,level)){
  const rooms=d.rooms.filter(r=>r.level===level);
  const cells=new Map(rooms.flatMap(r=>r.cells.map(p=>[key(...p),r.id])));
  const at=p=>cells.get(key(Math.floor(p.x),Math.floor(p.y)));
  const {sites,fixture}=lightSites(d,level,rooms,cells,floor,walls,presets);
  const edits=(d.lightEdits??[]).filter(l=>l.level===level);
  const edited=new Map(edits.map(l=>[l.id,l]));

  const result=[];
  function append(base){
    const edit=edited.get(base.id);
    if(edit?.removed)return;
    const light={...base,...edit};
    if(edit?.anchor){
      const r=rooms.find(r=>r.id===edit.anchor);
      if(!r)return;
      light.x=r.cx+edit.dx;light.y=r.cy+edit.dy;
    }
    if(edit&&!floor.has(key(Math.floor(light.x),Math.floor(light.y))))return;
    result.push({...light,roomId:at(light),fixture:fixture(light)});
  }
  for(const l of sites)append({...l,level,...presets[l.type]});
  // A saved light survives a change in automatic coverage or spacing.
  const generated=new Set(sites.map(l=>l.id));
  for(const l of edits)if(!generated.has(l.id)&&!l.removed){
    if(l.id.startsWith('path:')&&![...d.connections,...d.entrances].some(c=>l.id.startsWith('path:'+c.id+':')))continue;
    if(l.id.startsWith('extra:')&&!rooms.some(r=>l.id==='extra:'+r.id))continue;
    append({...presets[l.type],...l});
  }
  return result;
}

export function changeLight(model,level,id,values){
  const d=clone(model);
  d.lightEdits??=[];
  const index=d.lightEdits.findIndex(l=>l.level===level&&l.id===id);
  if(index>=0)d.lightEdits.splice(index,1);
  if(!values){
    if(!id.startsWith('custom:'))d.lightEdits.push({level,id,removed:true});
    return d;
  }
  const {x,y,type,color,bright,dim}=values;
  if(!Object.hasOwn(presets,type)||!/^#[a-f0-9]{6}$/i.test(color)||!(bright>=0&&dim>bright&&dim<=120))
    throw new Error('Dim range must exceed bright range and be at most 120 ft.');
  const cell=key(Math.floor(x),Math.floor(y));
  if(!floorSet(d,level).has(cell))throw new Error('Place the light on the floor.');
  const r=d.rooms.find(r=>r.level===level&&r.cells.some(p=>key(...p)===cell));
  const anchor=r?{anchor:r.id,dx:x-r.cx,dy:y-r.cy}:{};
  d.lightEdits.push({id,level,x,y,type,color,bright,dim,...anchor});
  return d;
}

// Cast to both sides of nearby wall vertices to preserve narrow shadows
// around jambs. A regular ring of rays rounds out unobstructed areas.
export function visibility(light,walls){
  const {x,y}=light,r=light.dim/5,edges=[];
  const angles=Array.from({length:72},(_,i)=>i*Math.PI/36-Math.PI);
  for(const {a:[u,v],b:[s,t],window:glass} of walls){
    if(glass)continue;
    if(Math.min(u,s)>x+r||Math.max(u,s)<x-r||Math.min(v,t)>y+r||Math.max(v,t)<y-r)continue;
    edges.push([u-x,v-y,s-u,t-v]);
    for(const angle of [Math.atan2(v-y,u-x),Math.atan2(t-y,s-x)])
      angles.push(angle-.00001,angle+.00001);
  }
  return angles.sort((a,b)=>a-b).map(angle=>{
    const dx=Math.cos(angle),dy=Math.sin(angle);
    let reach=r;
    for(const [u,v,s,t] of edges){
      const cross=dx*t-dy*s;
      if(Math.abs(cross)<1e-9)continue;
      const dist=(u*t-v*s)/cross,k=(u*dy-v*dx)/cross;
      if(k>=0&&k<=1&&dist>0&&dist<reach)reach=dist;
    }
    return [x+dx*reach,y+dy*reach];
  });
}

function contains(points,x,y){
  let inside=false,prev=points.at(-1);
  for(const p of points){
    if((p[1]>y)!==(prev[1]>y)&&x<p[0]+(prev[0]-p[0])*(y-p[1])/(prev[1]-p[1]))inside=!inside;
    prev=p;
  }
  return inside;
}

// Count square centres using the same occlusion polygon as the preview.
// Include light spilling in from outside the room through open thresholds.
export function keyLighting(d,level){
  const walls=wallSegments(d,level),lights=lightsFor(d,level,walls),coverage=new Map();
  for(const l of lights){
    const radius=l.dim/5,points=visibility(l,walls);
    for(let x=Math.floor(l.x-radius);x<=l.x+radius;x++)
      for(let y=Math.floor(l.y-radius);y<=l.y+radius;y++){
        const dist=Math.hypot(l.x-x-.5,l.y-y-.5);
        if(dist>=radius||!contains(points,x+.5,y+.5))continue;
        const id=key(x,y);
        coverage.set(id,Math.max(coverage.get(id)??0,dist<=l.bright/5?2:1));
      }
  }
  return {lights,coverage};
}

export function roomCoverage(r,data){
  const counts=[0,0,0];
  for(const p of r.cells)counts[data.coverage.get(key(...p))??0]++;
  return counts;
}

export function lightSummary(d,r,data=keyLighting(d,r.level)){
  const lights=data.lights.filter(l=>l.roomId===r.id),counts=roomCoverage(r,data);
  const summary=counts[2]+' bright, '+counts[1]+' dim, '+counts[0]+' dark squares.';
  const groups=new Map();
  for(const l of lights){
    const custom=l.color!==presets[l.type].color?' '+l.color:'';
    const label=presets[l.type].name+custom+' ('+l.bright+' ft bright / '+l.dim+' ft dim)';
    groups.set(label,(groups.get(label)??0)+1);
  }
  return summary+' '+([...groups].map(([label,n])=>n>1?n+' x '+label:label).join(', ')||'No local light source.');
}
