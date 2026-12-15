// Each position is a bay, indexed by the site's room programme. Adjacent
// bays share an editable wall. The first coordinate runs from gate to rear.
const plans={
  'Garden court':[[0,0],[1,0],[1,-1],[1,1],[2,0],[2,-1],[0,-1],[0,1],[1,-2],[2,-2],[2,1],[0,-2],[0,2],[1,2]],
  'State apartments':[[0,0],[1,0],[1,-1],[2,-1],[2,0],[3,0],[0,-1],[0,1],[1,-2],[2,-2],[3,-1],[0,-2],[1,1],[3,1]],
  'Twin pavilions':[[0,0],[1,0],[1,-1],[1,1],[1,2],[2,2],[1,-2],[0,-2],[2,-1],[2,-2],[0,2],[2,-3],[0,-3],[1,3]],
  'Horseshoe estate':[[0,0],[1,0],[1,-1],[1,1],[1,2],[2,2],[0,-1],[0,1],[0,-2],[-1,-2],[0,2],[1,-2],[-1,2],[2,-2]],
  'Ballroom mansion':[[0,0],[1,0],[2,0],[1,-1],[1,1],[2,1],[2,-1],[0,-1],[3,0],[3,1],[0,1],[3,-1],[0,2],[2,2]],
  'Processional axis':[[0,0],[2,0],[1,0],[1,-1],[0,1],[3,0],[2,-1],[2,1],[1,1],[3,1],[3,-1],[4,1],[4,0],[4,-1]],
  'Transept chapels':[[0,0],[2,0],[1,0],[1,-1],[1,1],[3,0],[1,-2],[1,2],[0,1],[2,2],[2,-2],[0,2],[0,-2],[0,-1]],
  'Pilgrim court':[[0,0],[2,0],[1,0],[0,-1],[0,1],[3,0],[2,-1],[2,1],[1,1],[1,-1],[2,-2],[0,2],[1,2],[2,2]],
  'Sun disc shrine':[[0,0],[2,0],[1,0],[1,-1],[1,1],[2,1],[2,-1],[0,-1],[0,1],[1,-2],[1,2],[2,2],[2,-2],[3,0]],
  'Cliff sanctuary':[[0,0],[2,0],[1,0],[0,-1],[0,-2],[3,0],[3,-1],[4,-1],[1,-2],[2,-2],[4,0],[4,-2],[3,-2],[1,-1]],
  'Water gardens':[[0,0],[2,0],[1,0],[1,-1],[1,1],[2,1],[2,-1],[2,-2],[1,2],[0,2],[3,-2],[1,-2],[0,-2],[2,2]]
};
export const grandSite=s=>s.theme==='temple'||s.theme==='palace';
export function grandPlan(s,level,count,name,rand){
  const temple=s.theme==='temple',mirror=rand.pick([-1,1]);
  const round=name==='Sun disc shrine',long=name==='State apartments'||name==='Processional axis';
  const wide=name==='Ballroom mansion'||name==='Transept chapels';
  const shift=s.space==='open'?2:s.space==='tight'?-2:0;
  const w=new Map(),h=new Map();
  for(let i=-16;i<=16;i++){
    w.set(i,i===1?(round?15:long?17:13)+shift:rand.pick([7,9,9,11])+shift);
    h.set(i,i===0?(round||wide?15:rand.pick([9,11]))+shift:rand.pick([7,7,9])+shift);
  }
  function center(axis,n){
    let v=0;
    for(let i=0;i!==n;i+=Math.sign(n))v+=Math.sign(n)*(axis.get(i)+axis.get(i+Math.sign(n)))/2;
    return v;
  }
  const rooms=[],edges=[],at=new Map(),optional=[];
  const neighbours=(x,y)=>[[x-1,y],[x+1,y],[x,y-1],[x,y+1]];
  function bay(x,y,role){
    const room={cx:center(w,x),cy:mirror*center(h,y),w:w.get(x),h:h.get(y),level,locked:false};
    if(role!==undefined)room.plannedRole=role;
    const a=(room.w-1)/2,b=(room.h-1)/2;
    const curved=s.roundness>0&&((round&&role===2)||(role===1&&temple&&name!=='Cliff sanctuary')||
      (!temple&&[4,6,13].includes(role)&&rand()<s.roundness/100));
    room.tiles=[];
    for(let i=-a;i<=a;i++)for(let j=-b;j<=b;j++){
      if(curved&&Math.hypot(i/(a+.5),j/(b+.5))>1)continue;
      room.tiles.push([i,j]);
    }
    if(curved)room.structure='rotunda';
    const adjacent=neighbours(x,y).map(p=>at.get(String(p))).filter(Boolean);
    const preferred=temple?{1:2,2:0,5:1,6:1,7:1}:{1:0,2:1,4:1,5:4,6:2,8:2,9:8,11:8};
    adjacent.sort((p,q)=>Number(q.plannedRole===preferred[role])-Number(p.plannedRole===preferred[role]));
    for(const [i,parent] of adjacent.entries())(i?optional:edges).push({a:parent,b:room,required:!i});
    rooms.push(room);at.set([x,y].toString(),room);
  }
  const order=temple?[0,2,1]:[0,1,2];
  for(let i=3;i<Math.min(14,count);i++)order.push(i);
  for(const role of order.slice(0,count))bay(...plans[name][role],role);
  while(rooms.length<count){
    let best,score=-Infinity;
    for(const key of at.keys())for(const [x,y] of neighbours(...key.split(',').map(Number))){
      if(at.has([x,y].toString())||Math.abs(x)>10||Math.abs(y)>10||x<0&&!y)continue;
      if(name==='Horseshoe estate'&&x<0&&Math.abs(y)<2)continue;
      if(name==='Cliff sanctuary'&&y>0&&rooms.length<75)continue;
      const links=neighbours(x,y).filter(p=>at.has(String(p))).length;
      const value=rand()*4+links*1.8-Math.abs(x-1)*(wide?2:1)-Math.abs(y)*(long?3:1);
      if(value>score){score=value;best=[x,y];}
    }
    bay(...best);
  }
  const fraction={simple:.1,branching:.35,labyrinth:.65}[s.complexity];
  edges.push(...rand.shuffle(optional).slice(0,Math.ceil(optional.length*fraction)));
  return {rooms,edges,dense:true};
}
