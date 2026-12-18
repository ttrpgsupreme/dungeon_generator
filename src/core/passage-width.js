import {key,neighbors} from './random.js';
import {nearRift} from './rift.js';

// Build the extra floor squares from the centreline. Door jambs and bridge
// landings must stay narrow. Yard roads are painted over an open floor.
export function widen(d,c,width,owners){
  if(!Number.isInteger(width)||width<1||width>5)throw new Error('Choose a path width of 1 to 5 squares.');
  const level=d.levels[c.level];
  c.width=width;
  c.shoulders=[];
  if(width===1||level.enclosure&&c.outdoor!==false)return;
  owners??=new Set(d.rooms.filter(r=>r.level===c.level).flatMap(r=>r.cells.map(p=>key(...p))));
  const seen=new Set(c.path.map(p=>key(...p)));
  const pad=level.enclosure?3:1;
  const drain=d.settings?.theme==='sewer'&&width>=3;
  // Even widths put the extra square on the south/east side, independent
  // of traversal direction. Grow from reachable squares only.
  let frontier=c.path.filter(p=>!owners.has(key(...p))&&!nearRift(level,p));
  for(let step=1;step<=Math.floor(width/2);step++){
    const next=[];
    for(const [x,y] of frontier){
      const low=step*2===width?0:-1;
      for(let dx=low;dx<=1;dx++)for(let dy=low;dy<=1;dy++){
        const u=x+dx,v=y+dy,id=key(u,v);
        if(seen.has(id)||u<pad||v<pad||u>=level.width-pad||v>=level.height-pad)continue;
        if(dx&&dy&&!seen.has(key(x,v))&&!seen.has(key(u,y)))continue;
        const p=[u,v];
        if(owners.has(id)||!drain&&neighbors(u,v).some(q=>owners.has(key(...q)))||nearRift(level,p))continue;
        // Taper the outer band before it can wrap around a short facade.
        if(!drain&&step>1&&neighbors(u,v).some(q=>neighbors(...q).some(t=>owners.has(key(...t)))))continue;
        if(c.roomId){
          const [endX,endY]=c.path.at(-1);
          if(c.opening[0][0]===c.opening[1][0]?(u-endX)*(c.opening[0][0]===endX?-1:1)>0:v<endY)continue;
        }
        seen.add(id);next.push(p);
      }
    }
    c.shoulders.push(...next);
    frontier=next;
  }
  // Keep the full main threshold clear even where the route tapers near a room.
  if(c.roomId && c.opening[0][0]===c.path.at(-1)[0] && c.opening[1][0]===c.opening[0][0]){
    const [[x,y],[,bottom]]=c.opening;
    for(let v=y;v<bottom;v++)for(let u=x;u<=x+1;u++){
      if(!seen.has(key(u,v))&&!owners.has(key(u,v)))c.shoulders.push([u,v]);
    }
  }
}
