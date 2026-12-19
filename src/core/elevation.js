import {coastFrame} from './coast.js';
import {approachPlan} from './approach.js';
import {bridgeDecks,riverCourse} from './crossings.js';
import {locationView} from './location-view.js';
import {openYard} from './geometry.js';
import {clone} from './random.js';

export function validArea(level,a){
  return Number.isInteger(a?.feet)&&Math.abs(a.feet)<=40&&a.feet%5===0&&
    Array.isArray(a.points)&&a.points.length>=3&&a.points.length<=256&&
    a.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&
      p[0]>=0&&p[0]<=level.width&&p[1]>=0&&p[1]<=level.height);
}

export function changeArea(model,index,id,area){
  const next=clone(model),level=next.levels[index],areas=level.elevations??=[];
  if(!area)areas.splice(id,1);
  else {
    if(!validArea(level,area))throw Error('Draw an area inside the map.');
    if(id===null)areas.push(area);
    else areas[id]=area;
  }
  if(areas.length>64)throw Error('This floor already has 64 elevation areas.');
  if(!areas.length)delete level.elevations;
  return next;
}

// Scanline fill, sampled twice per square. Later outlines set absolute heights.
export function heightMap(d,index){
  const level=d.levels[index];
  if(!level.elevations?.length)return null;
  const w=2*level.width+9,h=2*level.height+9,n=w*h;
  let z=new Float32Array(n),work=new Float32Array(n);
  for(const {points,feet} of level.elevations){
    for(let j=4;j<h-4;j++){
      const y=(j-4)/2,xs=[];
      for(let i=0,k=points.length-1;i<points.length;k=i++){
        const [a,b]=points[k],[c,e]=points[i];
        if((b>y)!==(e>y))xs.push(4+Math.ceil(2*(a+(c-a)*(y-b)/(e-b))));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i<xs.length;i+=2)z.fill(feet,j*w+xs[i],j*w+xs[i+1]);
    }
  }
  // Flat foundations include wall edges. Open sites and passages follow the land.
  const fixed=new Uint8Array(n),roads=new Uint8Array(n),pads=[];
  const local=locationView(d,index),floor=local.levels[index-(level.origin??0)];
  // Ease the transition on approaches and across the entire carriageway.
  for(const route of [...(d.connections??[]),...(d.entrances??[])]){
    if(route.level!==index||!route.path||route.kind==='secret')continue;
    const radius=Math.ceil(Math.min(10,(route.roadWidth??route.width??2)+2));
    const path=route.path.slice();
    if(route.opening&&route.roomId){
      const {x,y,dx,dy,path:approach}=approachPlan(d,route);
      for(const [a,b] of approach)path.push([Math.floor(x+a*dx-b*dy),Math.floor(y+a*dy+b*dx)]);
    }
    for(const [x,y] of path){
      const a=x*2+5,b=y*2+5;
      for(let j=Math.max(0,b-radius);j<=Math.min(h-1,b+radius);j++){
        const span=Math.floor(Math.sqrt(radius*radius-(j-b)**2));
        roads.fill(1,j*w+Math.max(0,a-span),j*w+Math.min(w,a+span+1));
      }
    }
  }
  // Hold navigable water, quays and bridge decks at their original datum.
  if(level.coast||level.riverBank||level.rift?.river){
    const coast=level.coast&&coastFrame(level);
    const stream=!coast&&riverCourse(local,floor);
    const decks=coast?[]:bridgeDecks(local,floor,stream);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/2-2,y=j/2-2,t=stream.axis?x:y;
      const wet=coast?coast.local(x,y)[0]<=coast.depth-2:
        Math.abs((stream.axis?y:x)-stream.center(t))<=stream.radius(t)+1;
      const u=stream.axis?y:x;
      if(wet||decks.some(b=>t>=b.lo-.5&&t<=b.hi+.5&&u>=b.start-.4&&u<=b.end+.4)){
        fixed[j*w+i]=2;z[j*w+i]=0;
      }
    }
  }
  for(const r of d.rooms){
    if(r.level!==index||r.site||openYard(r)||!r.cells.length)continue;
    const cells=r.cells.map(([x,y])=>(2*y+5)*w+2*x+5);
    const values=cells.map(i=>z[i]).sort((a,b)=>a-b);
    const pad=values[Math.floor(values.length/2)];
    const group=[];
    pads.push(group);
    for(const i of cells)for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
      const k=i+v*w+u;
      if(!fixed[k])group.push(k);
      fixed[k]=1;z[k]=pad;
    }
  }
  // Diffuse only the surrounding terrain. Keep a flat frame at the map edge.
  for(let pass=0;pass<64;pass++){
    for(let i=w+1;i<n-w-1;i++){
      if(i%w===0||i%w===w-1)continue;
      if(fixed[i])work[i]=z[i];
      else{
        const average=(z[i-w]+z[i+w]+z[i-1]+z[i+1])/4;
        // Let broad slopes settle, then retain the profile off the road.
        work[i]=pass<22||pass>=59||roads[i]?z[i]*.38+average*.62:z[i];
      }
    }
    [z,work]=[work,z];
  }
  for(let i=0;i<n;i++){
    const nearest=Math.round(z[i]/5)*5;
    if(Math.abs(nearest-z[i])<.03)z[i]=nearest;
  }
  return {...surface(w,h,z),fixed,roads,pads};
}

function surface(w,h,z){
  const n=z.length;
  let grade=0;
  for(let i=w;i<n;i++)grade=Math.max(grade,Math.abs(z[i]-z[i-1]),Math.abs(z[i]-z[i-w]));
  // Match the two triangles of each preview quad for keys and inverse hit testing.
  function sample(x,y){
    const u=(x+2)*2,v=(y+2)*2,a=Math.floor(u),b=Math.floor(v);
    if(a<0||b<0||a>=w-1||b>=h-1)return 0;
    const i=b*w+a,s=u-a,t=v-b;
    return s+t<=1?z[i]*(1-s-t)+s*z[i+1]+t*z[i+w]:
      z[i+w+1]*(s+t-1)+(1-s)*z[i+w]+(1-t)*z[i+1];
  }
  return {w,h,z,sample,lift:Math.min(.103,.34/Math.max(1,grade))};
}

// Bound the pitch locally. A cliff beside one door must not flatten a distant hill.
// Each envelope propagates its limit across an entire foundation as one unit.
export function projectedSurface(field){
  const {w,h,z,pads,fixed}=field;
  const step=3.6;
  function envelope(source){
    const a=source.slice();
    for(let pass=0;pass<14;pass++){
      let changed=false;
      for(let i=w+1;i<a.length-w-1;i++){
        if(i%w===0)continue;
        a[i]=Math.max(a[i],a[i-1]-step,a[i-w]-step);
      }
      for(let i=a.length-w-2;i>w;i--){
        if(i%w===w-1)continue;
        a[i]=Math.max(a[i],a[i+1]-step,a[i+w]-step);
      }
      for(const pad of pads){
        let max=0;
        for(const i of pad)max=Math.max(max,a[i]);
        for(const i of pad)if(a[i]<max){a[i]=max;changed=true}
      }
      if(!changed)break;
    }
    return a;
  }
  // Low-pass the preview mesh before limiting its grade. Lock the edges of
  // foundations and water so a building never bends over the crest.
  let smooth=z.slice(),temp=z.slice();
  for(let pass=0;pass<21;pass++){
    for(let i=w+1;i<z.length-w-1;i++){
      if(fixed[i]||i%w===0||i%w===w-1)continue;
      temp[i]=(smooth[i]*2+smooth[i-1]+smooth[i+1]+smooth[i-w]+smooth[i+w])/6;
    }
    [smooth,temp]=[temp,smooth];
  }
  const high=envelope(smooth),low=envelope(smooth.map(v=>-v));
  const bound=envelope(z.map((_,i)=>fixed[i]===2||i<w||i>=z.length-w||i%w===0||i%w===w-1?0:-40));
  const out=high.map((v,i)=>Math.max(bound[i],Math.min(-bound[i],(v-low[i])/2)));
  return surface(w,h,out);
}

export function unproject(field,offset,x,y){
  // The bounded mesh is monotone along the viewing ray. Bisect the height
  // interval so near-vertical approaches cannot oscillate between two cells.
  let low=-40,high=40,height=0;
  for(let i=0;i<19;i++){
    height=(low+high)/2;
    const next=field.sample(x-offset.x*height,y-offset.y*height);
    if(Math.abs(next-height)<.0001)break;
    if(next>height)low=height;
    else high=height;
  }
  return [x-offset.x*height,y-offset.y*height];
}
