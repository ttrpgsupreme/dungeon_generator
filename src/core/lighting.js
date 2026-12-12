import {key,clone} from './random.js';
import {floorSet,wallSegments} from './geometry.js';

// A single source of truth for the map, key and exported ambient lights.
// Coordinates are in map squares. Foundry radii are in feet.
export const presets={
  torch:{name:'Torch',color:'#ffae53',bright:10,dim:25},
  candle:{name:'Candles',color:'#ffd694',bright:5,dim:15},
  hearth:{name:'Fire',color:'#ff793c',bright:15,dim:35},
  lantern:{name:'Lantern',color:'#ffe1a1',bright:15,dim:30},
  arcane:{name:'Arcane',color:'#b18aff',bright:10,dim:30},
  frost:{name:'Cold glow',color:'#7ddcff',bright:10,dim:25},
  spores:{name:'Foxfire',color:'#7df5ba',bright:5,dim:25}
};

function roomLight(d,r){
  const fixtures={caldera:'hearth',fumarole:'hearth',lavaropes:'hearth',stewpot:'hearth',iceflower:'frost',spores:'spores',scrying:'arcane',firepit:'hearth',forge:'hearth',hearth:'hearth',brazier:'hearth',candles:'candle',lantern:'lantern',crystal:'frost',torch:'torch'};
  const site=r.assets.find(a=>Object.hasOwn(fixtures,a.type));
  const type=site?fixtures[site.type]:({haunted:'frost',ritual:'arcane',ice:'frost',overgrown:'spores',blighted:'spores',quartz:'arcane',cultists:'candle'})[d.settings.condition]||
    (r.zone==='worship'?'candle':r.shape==='cave'?'frost':'torch');
  const dist=([x,y])=>Math.hypot(x-r.cx,y-r.cy);
  const target=Math.min(2,Math.floor(Math.min(r.w,r.h)/3));
  const score=p=>Math.abs(dist(p)-target)+Math.abs(p[0]-r.cx)*.1;
  const [x,y]=r.cells.reduce((best,p)=>score(p)<score(best)?p:best);
  return {id:'room:'+r.id,level:r.level,x:site?.x??x+.5,y:site?.y??y+.5,type,...presets[type]};
}

export function lightsFor(d,level){
  const rooms=d.rooms.filter(r=>r.level===level);
  const cells=new Map(rooms.flatMap(r=>r.cells.map(p=>[key(...p),r.id])));
  const sources=rooms.map(r=>roomLight(d,r)),at=p=>cells.get(key(Math.floor(p.x),Math.floor(p.y)));
  for(const [i,r] of rooms.entries()){
    const first=sources[i];
    if(r.cells.length<45||!r.cells.some(([x,y])=>Math.hypot(x+.5-first.x,y+.5-first.y)>first.dim/5+1))continue;
    const candidates=r.cells.filter(([x,y])=>Math.hypot(x+.5-first.x,y+.5-first.y)>=4);
    if(!candidates.length)continue;
    const score=([x,y])=>Math.abs(Math.hypot(x+.5-first.x,y+.5-first.y)-6)+.58*Math.hypot(x-r.cx,y-r.cy);
    const [x,y]=candidates.reduce((a,b)=>score(b)<score(a)?b:a);
    const type=['candle','hearth'].includes(first.type)?'torch':first.type;
    sources.push({id:'extra:'+r.id,level,x:x+.5,y:y+.5,type,...presets[type]});
  }
  for(const c of [...d.connections,...d.entrances]){
    if(c.level!==level||!c.path||c.kind==='secret')continue;
    const run=c.path.filter(p=>!cells.has(key(...p)));
    const n=Math.ceil(run.length/8);
    for(let i=0;i<n;i++){
      const [u,v]=run[Math.floor((i+.5)*run.length/n)],x=u+.5,y=v+.5;
      if(sources.some(p=>!at(p)&&Math.hypot(x-p.x,y-p.y)<3))continue;
      const type=c.outdoor?'lantern':'torch';
      sources.push({id:'path:'+c.id+':'+i,level,x,y,type,...presets[type]});
    }
  }
  const edits=(d.lightEdits??[]).filter(l=>l.level===level);
  const edited=new Map(edits.map(l=>[l.id,l]));
  const floor=edits.length?floorSet(d,level):null;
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
    result.push({...light,roomId:at(light)});
  }
  for(const l of sources)append(l);
  for(const l of edits)if(l.id.startsWith('custom:'))append(l);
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
  for(const {a:[u,v],b:[s,t]} of walls){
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
  const lights=lightsFor(d,level),walls=wallSegments(d,level),coverage=new Map();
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
