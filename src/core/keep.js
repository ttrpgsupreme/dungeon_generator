import {key} from './random.js';

// Build a shared shell from live room footprints. Closing only short
// gaps lets an edited wing detach without stretching a roof over the yard.
export function keepPlan(d,level){
  const rooms=d.rooms.filter(r=>r.level===level);
  const keep=rooms.filter(r=>r.structure==='keep');
  if(!keep.length)return {};
  const cells=keep.flatMap(r=>r.cells),inside=new Set(cells.map(p=>key(...p)));
  const gallery=[];
  for(const [dx,dy] of [[1,0],[0,1]]){
    for(const [x,y] of [...cells,...gallery]){
      if(inside.has(key(x+dx,y+dy)))continue;
      for(let i=2;i<=5;i++){
        if(!inside.has(key(x+i*dx,y+i*dy)))continue;
        for(let j=1;j<i;j++){
          const p=[x+j*dx,y+j*dy];
          inside.add(key(...p));gallery.push(p);
        }
        break;
      }
    }
  }
  const other=rooms.filter(r=>!keep.includes(r)).flatMap(r=>r.cells);
  if(other.some(p=>inside.has(key(...p))))return {};
  const result={gallery};
  if(d.levels[level].planForm!=='Concentric castle')return result;
  const xs=cells.map(p=>p[0]),ys=cells.map(p=>p[1]);
  const x0=Math.min(...xs)-6,x1=Math.max(...xs)+7,y0=Math.min(...ys)-6,y1=Math.max(...ys)+7;
  const {width,height}=d.levels[level];
  // Do not cut another building or the outer defences after a move.
  if(x0<8||y0<8||x1>width-8||y1>height-8||
    other.some(([x,y])=>x>=x0-2&&x<x1+2&&y>=y0-2&&y<y1+2))return result;
  const shape=d.levels[level].keepShape;
  const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=x1-cx,ry=y1-cy;
  let corners=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  if(shape==='octagon'){
    const cut=Math.min(rx,ry)*.55;
    corners=[[x0+cut,y0],[x1-cut,y0],[x1,y0+cut],[x1,y1-cut],
      [x1-cut,y1],[x0+cut,y1],[x0,y1-cut],[x0,y0+cut]];
  }else if(shape==='round'){
    corners=Array.from({length:24},(_,i)=>{
      const t=(i+.5)*Math.PI/12;
      return [cx+rx*Math.cos(t),cy+ry*Math.sin(t)];
    });
  }
  const roads=[...d.connections,...d.entrances].filter(c=>c.level===level&&c.path);
  // Measure gates by distance along the circuit, including bends. A gate
  // crossing a vertex replaces its entire span with a single threshold.
  let length=0;
  const edges=corners.map((a,i)=>{
    const b=corners[(i+1)%corners.length],dx=b[0]-a[0],dy=b[1]-a[1];
    const start=length,len=Math.hypot(dx,dy);
    length+=len;
    return {a,b,dx,dy,start,len};
  });
  const spans=[];
  for(const {a,dx,dy,start,len} of edges)for(const c of roads)for(let j=1;j<c.path.length;j++){
    const p=c.path[j-1],q=c.path[j],u=q[0]-p[0],v=q[1]-p[1];
    const det=dx*v-dy*u;
    if(Math.abs(det)<1e-8)continue;
    const x=p[0]+.5-a[0],y=p[1]+.5-a[1];
    const t=(x*v-y*u)/det,s=(x*dy-y*dx)/det;
    if(t<0||t>1||s<0||s>1)continue;
    const mid=start+t*len,half=Math.max(.6,Math.min(3,c.width??1)/2);
    spans.push([mid-half,mid+half]);
  }
  const gates=[];
  for(const span of spans.sort((a,b)=>a[0]-b[0])){
    const last=gates.at(-1);
    if(last&&span[0]<=last[1]+.25)last[1]=Math.max(last[1],span[1]);
    else gates.push(span);
  }
  if(gates.length>1&&gates[0][0]+length<=gates.at(-1)[1]+.25){
    const last=gates.pop();gates[0][0]=last[0]-length;
  }
  const point=t=>{
    t=(t+length)%length;
    const e=edges.find(e=>e.start+e.len>t)??edges[0];
    const k=(t-e.start)/e.len;
    return [e.a[0]+k*e.dx,e.a[1]+k*e.dy].map(n=>Math.round(n*1000)/1000);
  };
  const cuts=edges.map(e=>e.start).filter(t=>!gates.some(([u,v])=>
    [t-length,t,t+length].some(x=>x>=u-.05&&x<=v+.05))).map(t=>({t,door:0}));
  for(const [u,v] of gates)cuts.push({t:(u+length)%length,door:1},{t:v%length,door:0});
  cuts.sort((a,b)=>a.t-b.t);
  const ward=cuts.map(({t,door},i)=>({a:point(t),b:point(cuts[(i+1)%cuts.length].t),ward:true,door}));
  return {...result,ward,corners};
}
