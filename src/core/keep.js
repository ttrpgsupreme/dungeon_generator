import {key,rng} from './random.js';

// Build a shared shell from live room footprints. Closing only short
// gaps lets an edited wing detach without stretching a roof over the yard.
export function keepPlan(d,level){
  const plan=keepShell(d,level);
  const mode=d.settings.castleWalls;
  if(level||d.settings.theme!=='settlement'||!['nested','shared'].includes(mode))return plan;
  const rooms=d.rooms.filter(r=>!r.level&&r.siteTheme==='castle');
  if(!rooms.length)return plan;
  const cells=rooms.flatMap(r=>r.cells);
  const box=[0,1].map(i=>[Math.min(...cells.map(p=>p[i]))-5,Math.max(...cells.map(p=>p[i]))+6]);
  const [[x0,x1],[y0,y1]]=box;
  const {width,height}=d.levels[level];
  const others=d.rooms.filter(r=>!r.level&&r.siteTheme!=='castle');
  // Recompute after room edits. Never run a curtain through a neighbour.
  if(x0<3||y0<3||x1>width-3||y1>height-3||others.some(r=>r.cells.some(([x,y])=>
    x>=x0-1&&x<x1+1&&y>=y0-1&&y<y1+1)))return plan;
  const corners=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  return {...plan,corners,castleBox:box};
}

function keepShell(d,level){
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
  return {...result,ward:wardCircuit(d,level,corners),corners};
}

// Use the actual outer circuit, including its projecting towers. The two
// free ends land on the outer wall without drawing a second wall behind it.
export function townWard(d,level,plan,perimeter){
  if(!plan.castleBox)return plan.ward??[];
  const {corners,castleBox}=plan;
  if(d.settings.castleWalls==='shared'&&perimeter.length){
    const others=d.rooms.filter(r=>r.level===level&&r.siteTheme!=='castle');
    for(const [i,axis,sign] of [[1,0,1],[2,1,1],[0,1,-1],[3,0,-1]]){
      const edge=castleBox[axis][sign===1?1:0];
      if(others.some(r=>sign>0?(axis?r.y+r.h:r.x+r.w)>edge:(axis?r.y:r.x)<edge))continue;
      const meet=p=>{
        const j=1-axis;
        let best=Infinity,hit;
        for(const {a,b,door} of perimeter){
          if(a[j]===b[j])continue;
          const t=(p[j]-a[j])/(b[j]-a[j]);
          if(t<0||t>1)continue;
          const u=a[axis]+t*(b[axis]-a[axis]),dist=(u-edge)*sign;
          if(dist<0||dist>=best)continue;
          best=dist;hit=door?null:p.slice();
          if(hit)hit[axis]=u;
        }
        return hit;
      };
      const path=[1,2,3,0].map(k=>corners[(i+k)%4]);
      path[0]=meet(path[0]);path[3]=meet(path[3]);
      if(path[0]&&path[3]){
        // Cut only inside the five-cell setback, leaving both anchors fixed.
        const rand=rng(d.seed+'/ward');
        const outline=[path[0]];
        for(const k of [1,2]){
          const corner=path[k],cut=3+rand()*4;
          const toward=other=>corner.map((v,j)=>v+Math.sign(other[j]-v)*cut);
          outline.push(toward(path[k-1]));
          if(rand()<.5)outline.push(corner.map((v,j)=>v+Math.sign(corners[(i+k+2)%4][j]-v)*cut*.29));
          outline.push(toward(path[k+1]));
        }
        return wardCircuit(d,level,[...outline,path[3]],true);
      }
    }
  }
  const [[l,r],[t,b]]=castleBox,c=4;
  return wardCircuit(d,level,[[l+c,t],[r-c,t],[r,t+c],[r,b-c],[r-c,b],[l+c,b],[l,b-c],[l,t+c]]);
}

function wardCircuit(d,level,corners,open=false){
  const roads=[...d.connections,...d.entrances].filter(c=>c.level===level&&c.path);
  // Measure gates by distance along the circuit, including bends. A gate
  // crossing a vertex replaces its entire span with a single threshold.
  let length=0;
  const edges=(open?corners.slice(0,-1):corners).map((a,i)=>{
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
    spans.push(open?[Math.max(0,mid-half),Math.min(length,mid+half)]:[mid-half,mid+half]);
  }
  const gates=[];
  for(const span of spans.sort((a,b)=>a[0]-b[0])){
    const last=gates.at(-1);
    if(last&&span[0]<=last[1]+.25)last[1]=Math.max(last[1],span[1]);
    else gates.push(span);
  }
  if(!open&&gates.length>1&&gates[0][0]+length<=gates.at(-1)[1]+.25){
    const last=gates.pop();gates[0][0]=last[0]-length;
  }
  const point=t=>{
    if(open&&t===length)return corners.at(-1);
    t=(t+length)%length;
    const e=edges.find(e=>e.start+e.len>t)??edges[0];
    const k=(t-e.start)/e.len;
    return [e.a[0]+k*e.dx,e.a[1]+k*e.dy].map(n=>Math.round(n*1000)/1000);
  };
  const cuts=edges.map(e=>e.start).filter(t=>!gates.some(([u,v])=>
    (open?[t]:[t-length,t,t+length]).some(x=>x>=u-.05&&x<=v+.05))).map(t=>({t,door:0}));
  for(const [u,v] of gates)cuts.push({t:open?u:(u+length)%length,door:1},{t:open?v:v%length,door:0});
  if(open&&gates.at(-1)?.[1]!==length)cuts.push({t:length,door:0});
  cuts.sort((a,b)=>a.t-b.t);
  return (open?cuts.slice(0,-1):cuts).map(({t,door},i)=>({a:point(t),b:point(cuts[(i+1)%cuts.length].t),ward:true,door,...(open?{shared:true}:{})}));
}
