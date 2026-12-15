import {route} from './geometry.js';
const key=p=>p.join(',');

// Reserve later stops and completed legs to avoid doubling back through a bend.
export function through(start,end,points,width,height,blocked,existing){
  if(!points.length)return route(start,end,width,height,blocked,existing);
  const stops=[start,...points,end].filter((p,i,a)=>!i||key(p)!==key(a[i-1]));
  function trace(sequence){
    const avoid=new Set(blocked),path=[sequence[0]];
    for(let i=1;i<sequence.length;i++){
      if(avoid.has(key(sequence[i])))throw Error('Obstructed bend.');
      const obstacles=new Set(avoid);
      for(const p of sequence.slice(i+1))obstacles.add(key(p));
      const leg=route(sequence[i-1],sequence[i],width,height,obstacles,existing);
      path.push(...leg.slice(1));
      for(const p of leg.slice(0,-1))avoid.add(key(p));
    }
    return path;
  }
  try{return trace(stops);}catch{return trace(stops.reverse()).reverse();}
}

export function insertBend(c,point,atIndex){
  const points=(c.bends??[]).slice();
  const index=p=>c.path.findIndex(q=>key(p)===key(q));
  const next=points.findIndex(p=>index(p)>=atIndex);
  if(!points.some(p=>key(p)===key(point)))points.splice(next<0?points.length:next,0,point);
  return points;
}
