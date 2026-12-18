import {landmarkArea} from '../content/landmarks.js';
import {contours,doorways} from './geometry.js';
import {key,neighbors} from './random.js';
import {footprint} from './footprint.js';
import {wetChamber,basinRadius} from './sewer.js';

export const forward=[[0,1],[-1,0],[0,-1],[1,0]];
export const at=p=>key(...p);
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// One cache per generation pass. Geometry edits start a fresh pass.
export function architecturalPlan(d,index){
  const openings=new Set(),windows=new Set();
  for(const group of doorways(d,index).values())for(const slot of group.slots){
    openings.add(at(slot.inside));openings.add(at(slot.outside));
  }
  for(const {a,b,window} of contours(d,index).walls)if(window){
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
    for(const side of [-.5,.5])windows.add(key(Math.floor(x+(a[0]===b[0]?side:0)),Math.floor(y+(a[1]===b[1]?side:0))));
  }
  return {openings,windows};
}

export function roomSpace(d,r,stairs,architecture,settings,profile){
  const {openings,windows}=architecture;
  const cells=r.cells.map(([x,y],i)=>({x,y,i,id:key(x,y)}));
  const floor=new Map(cells.map(p=>[p.id,p]));
  const center=floor.get(key(r.cx,r.cy));
  const reserved=new Set([center.id]),doors=[];
  const sewer=(r.siteTheme??d.settings.theme)==='sewer'&&wetChamber(r);
  const basin=sewer&&basinRadius(r);
  if(basin)for(const p of cells)if(Math.hypot(p.x-r.cx,p.y-r.cy)<basin+1)reserved.add(p.id);
  for(const s of stairs)for(const p of s.cells)reserved.add(at(p));
  if(r.purpose==='Common Room')for(const p of cells)if(distance(p,center)<1.5)reserved.add(p.id);
  const routes=[...d.entrances,...d.connections].filter(c=>c.path&&[c.a,c.b,c.roomId].includes(r.id))
    .sort((a,b)=>Number(!!b.roomId)-Number(!!a.roomId)||Number(!!b.required)-Number(!!a.required)||(b.width??1)-(a.width??1));
  for(const c of routes){
    const path=c.b===r.id?c.path.slice().reverse():c.path;
    for(const [i,p] of path.entries()){
      const tile=floor.get(at(p));if(!tile)continue;
      reserved.add(tile.id);
      if(sewer&&c.width>=3&&c.kind!=='secret')for(const q of neighbors(...p)){
        reserved.add(at(q));
        if(c.width===5)for(const t of neighbors(...q))reserved.add(at(t));
      }
      if(path[i+1]&&!floor.has(at(path[i+1])))doors.push(tile);
    }
  }
  for(const p of cells){
    p.adj=neighbors(p.x,p.y).map(at).map(k=>floor.get(k)?.i).filter(i=>i!=null);
    p.walls=forward.flatMap(([x,y],turn)=>floor.has(key(p.x-x,p.y-y))?[]:[turn]);
    p.window=windows.has(p.id);
    if(openings.has(p.id)){reserved.add(p.id);if(!doors.includes(p))doors.push(p);}
  }
  const entry=doors[0]??center;
  const scores=forward.map(([x,y])=>(entry.x-center.x)*x+(entry.y-center.y)*y);
  const main=scores.indexOf(Math.max(...scores));
  const turns=profile.family==='throne'?main:(main+(Number(settings.turn)||0)+4)%4;
  const [dx,dy]=forward[turns];
  let a=1,b=1;
  for(const p of cells){
    p.u=(p.x-center.x)*dy-(p.y-center.y)*dx;
    p.v=(p.x-center.x)*dx+(p.y-center.y)*dy;
    a=Math.max(a,Math.abs(p.u));b=Math.max(b,Math.abs(p.v));
    p.threshold=doors.some(q=>distance(q,p)<=1);
    p.run=p.walls.reduce((max,t)=>{
      const [x,y]=forward[t];let n=1;
      for(const sign of [-1,1])for(let k=1;k<=Math.max(r.w,r.h);k++){
        const q=floor.get(key(p.x+y*sign*k,p.y-x*sign*k));
        if(!q?.walls.includes(t)||openings.has(q.id))break;
        n++;
      }
      return Math.max(max,n);
    },0);
  }
  const point=(u,v)=>floor.get(key(center.x+dy*u+dx*v,center.y-dx*u+dy*v));
  const primary=entry.u;
  if(profile.axis)for(const p of cells)if(p.u===0&&p.v>=0)reserved.add(p.id);
  const fixed=(r.assets??[]).filter(o=>o.fixed||o.manual&&o.fixed!==false);
  const scene=landmarkArea(r);
  if(scene)for(const p of cells)if(p.x>=scene.x&&p.x<scene.x+scene.width&&p.y>=scene.y&&p.y<scene.y+scene.height)reserved.add(p.id);
  for(const o of fixed)if(o.freeform)for(const p of footprint(o))reserved.add(at(p));
  const landings=stairs.map(s=>s.cells.map(at).map(k=>floor.get(k)?.i).filter(i=>i!=null));
  const critical=[...doors.map(p=>[p.i]),...landings];
  const sites=cells.filter(p=>!reserved.has(p.id)&&
    (r.purpose!=='Underground Pool'||Math.hypot(p.u/a,p.v/b)>=.8));
  return {a,b,cells,center,turns,primary,doors,point,sites,floor,reserved,fixed,critical,
    tiles:o=>footprint(o).map(at).map(k=>floor.get(k))};
}

// Trial placements touch only the occupancy array. A failed reachability
// check is rolled back without cloning either the room or the entire map.
export function circulation(space){
  const {cells,center,critical}=space,n=cells.length;
  const occupied=new Uint8Array(n),seen=new Uint32Array(n),queue=new Uint16Array(n);
  const fronts=[];let pass=0;
  function check(){
    if(occupied[center.i])return false;
    pass++;let count=1;queue[0]=center.i;seen[center.i]=pass;
    for(let i=0;i<count;i++)for(const j of cells[queue[i]].adj)if(!occupied[j]&&seen[j]!==pass){
      seen[j]=pass;queue[count++]=j;
    }
    return critical.every(group=>group.some(i=>seen[i]===pass));
  }
  return {occupied,fronts,check,accessible:()=>fronts.filter(group=>group.some(i=>seen[i]===pass)).length,
    reachable:()=>cells.filter(p=>seen[p.i]===pass)};
}

