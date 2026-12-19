import {isDen} from '../content/dens.js';
export function material(s){
  if(['stone','wood','natural'].includes(s.bridgeMaterial))return s.bridgeMaterial;
  if(isDen(s.theme)||['caves','cavern','glacier','basalt','tide'].includes(s.theme))return 'natural';
  return ['castle','fortress','palace','monastery','temple','watch','prison','tower','library'].includes(s.theme)||
    s.theme==='settlement'&&s.rooms>=32?'stone':'wood';
}
export function deckWidth(s,c){
  return [1,2,3,4,5].includes(+s.bridgeWidth)?+s.bridgeWidth:Math.min(5,Math.max(c.width??1,c.avenue||c.required?3:1));
}
// Integer half-open cross sections, shared by floor tracing and deck art.
// Combine overlapping routes before drawing the coping or rails.
export function crossings(d,level){
  if(!level.rift?.river)return [];
  const {at,axis}=level.rift,limit=axis?level.width:level.height;
  const lanes=[];
  for(const c of [...d.connections,...d.entrances]){
    if(c.level!==level.index||!c.path||c.kind==='secret')continue;
    const q=c.path.find(p=>p[axis]===at);
    if(!q)continue;
    const w=deckWidth(d.settings,c),lo=Math.max(1,Math.min(limit-1-w,q[1-axis]-Math.floor((w-1)/2)));
    lanes.push({lo,hi:lo+w});
  }
  const spans=[];
  for(const lane of lanes.sort((a,b)=>a.lo-b.lo)){
    const last=spans.at(-1);
    if(last&&lane.lo<=last.hi)last.hi=Math.max(last.hi,lane.hi);
    else spans.push(lane);
  }
  return spans;
}

import {rng} from './random.js';
// Keep the whole bend inside the strip reserved by the floor planner.
export function riverCourse(d,level){
  const outside=!!level.riverBank,axis=outside?0:level.rift.axis;
  const at=outside?9.5:level.rift.at+.5;
  const rand=rng(d.seed+'/meander/'+level.index);
  const phase=rand()*6.28,period=5.4+rand()*3.6,phase2=rand()*6.28;
  const center=t=>at+3.6*Math.sin(t/period+phase)+1.06*Math.cos(t/3.65+phase2);
  const radius=t=>1.94+.39*Math.sin(t/3.7+phase2)+.26*Math.sin(t/1.96+phase);
  const point=(t,u=0)=>axis?[t,center(t)+u]:[center(t)+u,t];
  return {point,radius,center,length:axis?level.width:level.height,axis};
}

// A bridge must stay level across the entire bend, including its abutments.
export function bridgeDecks(d,level,{center,radius}){
  if(d.settings.bridgeStyle==='none')return [];
  const spans=crossings(d,level);
  const west=level.riverBank&&d.entrances.find(e=>e.level===level.index&&e.opening?.every(([x])=>x===e.path.at(-1)[0]));
  if(west){
    const e=west,mid=(e.opening[0][1]+e.opening[1][1])/2;
    const half=deckWidth(d.settings,e)/2;
    spans.push({lo:mid-half,hi:mid+half});
  }
  return spans.map(({lo,hi})=>{
    let start=Infinity,end=-Infinity;
    for(let t=lo;t<=hi;t+=.25){
      start=Math.min(start,center(t)-radius(t)-.88);
      end=Math.max(end,center(t)+radius(t)+.88);
    }
    return {lo,hi,start,end};
  });
}

export function channelBanks(rand,length,banks=[[],[]]){
  let drift=0,radius=2.6;
  for(let y=-3;y<length+4;y+=.42+rand()*.66){
    drift=Math.max(-1.9,Math.min(1.9,drift*.84+(rand()-.5)*1.32+Math.sin(y*.28)*.26));
    radius=Math.max(1.18,Math.min(3.75-Math.abs(drift)*.61,radius*.85+.36+rand()-.5));
    for(const i of [0,1])banks[i].push([drift+(i?1:-1)*(radius+rand()*.35),y]);
  }
  return banks;
}

// Signed distance along the crossing axis. Positive values are dry land.
export function bankDistance(d,level){
  const {axis,at,river}=level.rift;
  if(river){
    const {center,radius}=riverCourse(d,level);
    return p=>Math.abs(p[axis]-center(p[1-axis]))-radius(p[1-axis])-.68;
  }
  if(d.settings.theme==='sewer')return p=>Math.abs(p[axis]-at-.5)-3.12;
  const banks=channelBanks(rng(d.seed+'/channel/'+level.index),axis?level.width:level.height);
  return p=>{
    const t=p[1-axis],x=p[axis]-at-.5;
    let lo=0,hi=banks[0].length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(banks[0][mid][1]<t)lo=mid;else hi=mid;
    }
    const u=(t-banks[0][lo][1])/(banks[0][hi][1]-banks[0][lo][1]);
    const edge=b=>b[lo][0]+u*(b[hi][0]-b[lo][0]);
    return Math.max(edge(banks[0])-x,x-edge(banks[1]));
  };
}

// Split long straight walls at both shores, preserving continuous dry sections.
export function openBanks(d,level,walls,visual=false){
  if(!level.rift||!visual&&!['open','none'].includes(d.settings.bridgeStyle))return walls;
  const distance=bankDistance(d,level),{axis,at}=level.rift;
  return walls.flatMap(w=>{
    const {a,b}=w;
    if(w.door||Math.min(a[axis],b[axis])>at+10||Math.max(a[axis],b[axis])<at-9)return [w];
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*5);
    const point=t=>a.map((v,i)=>v+(b[i]-v)*t);
    const dry=p=>distance(p)>.38;
    let start=dry(a)?a:null;
    const parts=[];
    for(let i=1;i<=n;i++){
      if(dry(point(i/n))===!!start)continue;
      let lo=(i-1)/n,hi=i/n;
      for(let k=0;k<10;k++){
        const mid=(lo+hi)/2;
        if(dry(point(mid))===!!start)lo=mid;else hi=mid;
      }
      const cut=point(start?lo:hi);
      if(start){parts.push({...w,a:start,b:cut});start=null;}
      else start=cut;
    }
    if(start)parts.push({...w,a:start,b});
    return parts.filter(s=>Math.hypot(s.a[0]-s.b[0],s.a[1]-s.b[1])>.02);
  });
}
