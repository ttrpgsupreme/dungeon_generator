import {rng} from './random.js';

// Each new space grows off a live wall. The parent links are the actual
// critical routes, so a branch survives even when it curls back near its root.
export function growFloor(settings,theme,index,count){
  const random=rng(settings.seed+'/growth/'+index);
  const rooms=[],branches=[],edges=[];

  const persistence=.15+random()*.65;
  const profile=theme.profile;
  const alignment=({keep:.68,ordered:.52,cells:.72,grand:.38,vein:.15,tower:.34,wild:.08})[profile];
  const spread=({keep:5,ordered:6,cells:4,grand:8,vein:11,tower:5,wild:9})[profile];
  for(let i=0;i<count;i++){

    const landmark=!i||i%7===4||random()<.12;
    let w=landmark?random.pick([9,11,13,15]):random.pick([5,7,7,9,11]);
    let h=landmark?random.pick([7,9,11,13]):random.pick([5,5,7,9]);
    if(profile==='cells'&&!landmark){w=Math.min(w,7);h=Math.min(h,7);}
    if(profile==='grand'&&landmark){w=Math.max(w,13);h=Math.max(h,11);}
    if(profile==='tower')w=h=Math.min(13,Math.max(w,h));
    if(settings.space==='tight'){w=Math.max(5,w-2);h=Math.max(5,h-2);}
    if(settings.space==='open'){w=Math.min(15,w+2);h=Math.min(13,h+2);}
    if(random()<.5)[w,h]=[h,w];
    let best={cx:0,cy:0,score:Infinity};
    const tip=random()<persistence?rooms.at(-1):random.pick(rooms);
    for(const branch of branches){
      const {parent,dx,dy}=branch;
      const gap=random.int(3,Math.round(spread));
      const shift=random()<alignment?0:random.int(-8,8);
      const cx=parent.cx+dx*((parent.w+w)/2+gap)+(dx?0:shift);
      const cy=parent.cy+dy*((parent.h+h)/2+gap)+(dy?0:shift);
      if(Math.max(Math.abs(cx),Math.abs(cy))>136)continue;
      const score=Math.hypot(cx*(profile==='vein'?.55:1),cy)+random()*(profile==='tower'?8:24)-(tip===parent?25:0)-branch.momentum;
      if(score>=best.score)continue;
      if(rooms.some(r=>Math.abs(cx-r.cx)<(w+r.w)/2+3&&Math.abs(cy-r.cy)<(h+r.h)/2+3))continue;
      best={cx,cy,score,branch};
    }
    if(i&&!best.branch)throw new Error('Floor exceeded scene bounds');
    const room={cx:best.cx,cy:best.cy,w,h,level:index,locked:false};
    if(best.branch){
      branches.splice(branches.indexOf(best.branch),1);
      edges.push({a:best.branch.parent,b:room,required:true});
    }
    rooms.push(room);
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const straight=dx===best.branch?.dx&&dy===best.branch?.dy;
      branches.push({parent:room,dx,dy,momentum:straight?random()*14:0});
    }
    carve(room,rng(settings.seed+'/outline/'+index+'/'+i),theme.natural,landmark,settings.roundness);
  }
  return {rooms,edges};
}

// Compose overlapping spans around a walkable core. Every horizontal
// slice includes the central axis, keeping the outline closed and hole-free.
export function carve(room,random,natural,landmark,roundness=50,override){
  const a=(room.w-1)/2,b=(room.h-1)/2;
  const cells=[];
  const t=roundness/100;
  const rounded=override?['round','cave'].includes(override):random()<Math.pow(t,natural?.24:landmark?.55:1.45);
  const square=override?override==='rectangle':roundness===0;
  room.corner=override?(rounded?100:0):roundness;
  const symmetry=random()<.6;
  const inset=random.int(1,Math.max(1,a-1));
  const side=random.int(1,Math.max(1,b-1));
  const cuts=Array.from({length:4},()=>[random.int(0,inset),random.int(1,side)]);
  const phase=random()*Math.PI*2;
  for(let y=-b;y<=b;y++){
    const widths=[0,1].map(k=>{
      if(square)return a;
      if(override==='cross')return Math.abs(y)<=Math.floor(b*.42)?a:Math.max(1,Math.floor(a*.48));
      if(rounded){
        const arc=Math.sqrt(1-(y/(b+.5))**2);
        const noise=(override?override==='cave':natural)?.22*Math.sin(y*1.4+phase+3*k)+random()*.19-.1:0;
        return Math.max(1,Math.min(a,Math.round(a*(arc+noise))));
      }
      const [cut,depth]=cuts[(y<0?0:2)+(symmetry?0:k)];
      return Math.abs(y)>b-depth?a-cut:a;
    });
    for(let x=-widths[0];x<=widths[1];x++)cells.push([x,y]);
  }
  room.shape=override??(rounded?(natural?'cave':'vaulted'):cells.length===room.w*room.h?'rectangle':symmetry?'stepped hall':'alcoves');
  room.cells=cells;
}
