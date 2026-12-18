import {key} from './random.js';

// The long walls carry two ranks of open stalls. Leave a full cross aisle
// from the entrance to the opposite wall and keep the centre lane clear.
export function stablePlan(r,space,index){
  const across=r.w>=r.h,half=(Math.max(r.w,r.h)-1)/2,side=(Math.min(r.w,r.h)-1)/2;
  const rails=[],bays=[],aisle=new Set();
  const at=(u,v)=>space.floor.get(key(r.cx+(across?u:v),r.cy+(across?v:u)));
  const depth=Math.max(2,side-1);
  for(let u=-half;u<=half;u++){
    for(let v=depth-side;v<=side-depth;v++){
      const p=at(u,v);if(p)aisle.add(p.id);
    }
  }
  for(let v=-side;v<=side;v++){
    const p=at(0,v);if(p)aisle.add(p.id);
  }
  // Offset the dividers to either side of the main stable door.
  const cuts=half<4?[-1,1]:half<6?[-2,2]:[-half+2,-1,1,half-2];
  for(const sign of [1,-1]){
    const turn=across?(sign>0?2:0):(sign>0?1:3);
    for(const u of cuts){
      for(let d=0;d<depth;d+=2){
        const p=at(u,sign*(side-d)),q=at(u,sign*(side-d-1));
        const short=d+1===depth;
        if(!p||space.reserved.has(p.id)||!short&&(!q||space.reserved.has(q.id)))break;
        rails.push({p,turn,short});
      }
    }
    const bounds=[-half-1,...cuts,half+1];
    for(let i=1;i<bounds.length;i++){
      const row=[];
      for(let u=bounds[i-1]+1;u<bounds[i];u++){
        if(u===0)continue;
        const p=at(u,sign*side);
        if(p&&!space.reserved.has(p.id)&&!p.threshold)row.push(p);
      }
      if(row.length)bays.push({row,turn});
    }
  }
  if(index%2)bays.reverse();
  return {rails,bays,aisle};
}

export function stockStalls(plan,place,assets,budget,index){
  const count=()=>assets.filter(o=>o.type!=='stallrail').length;
  const groups=[
    ['hayrack','feedbin','haybales','tackhooks','saddletree','bucket','straw'],
    ['feedbin','hayrack','hayrack','saddletree','haybales','tackhooks','bucket'],
    ['hayrack','tackhooks','haybales','feedbin','bucket','saddletree','straw']
  ];
  const order=groups[index%groups.length];
  for(let pass=0;pass<3;pass++)for(const [i,{row,turn}] of plan.bays.entries()){
    if(count()>=budget)return;
    const type=order[(i+pass*3)%order.length];
    const start=(index+pass)%row.length;
    for(let j=0;j<row.length;j++){
      const tile=row[(start+j)%row.length];
      if(place(type,tile,{turn,range:0,zone:'Stable supplies'}))break;
    }
  }
}
