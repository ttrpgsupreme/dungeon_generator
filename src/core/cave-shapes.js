// Normalized chamber spines. Each chain grows out from the central pocket.
// Separate fingers can wrap around a spur of uncut rock.
const spines=[
  [[[0,0],[-.44,-.36],[-.62,-.76]],[[0,0],[.48,-.28],[.69,-.68]],[[0,0],[.04,.71]]],
  [[[0,0],[-.46,-.19],[-.68,-.57],[-.35,-.79],[.17,-.81]],[[0,0],[.42,.53],[.78,.4]]],
  [[[0,0],[-.58,-.28],[-.72,.46]],[[0,0],[.53,.15],[.69,-.56]]],
  [[[0,0],[.11,-.57],[.57,-.72]],[[0,0],[-.36,.52],[-.7,.23]],[[0,0],[.71,.57]]],
  [[[0,0],[-.12,-.38],[.43,-.62],[.69,-.34]],[[0,0],[-.24,.4],[-.68,.54]]],
  [[[0,0],[-.58,.12],[-.73,-.51]],[[0,0],[.34,.54],[.68,.49],[.76,-.22]]]
];

export function hollow(room,random,roundness,theme){
  const a=(room.w-1)/2,b=(room.h-1)/2;
  const dragon=theme==='dragon',grotto=theme==='basilisk';
  const flip=random.pick([-1,1]),mirror=random.pick([-1,1]),swap=random()<.5;
  const chains=random.pick(spines);
  const width=room.w,mask=new Uint8Array(width*room.h);
  const index=(x,y)=>(y+b)*width+x+a;
  function pocket(u,v,rx,ry){
    for(let y=Math.max(-b,Math.ceil(v-ry));y<=Math.min(b,v+ry);y++){
      const dx=rx*Math.sqrt(Math.max(0,1-((y-v)/ry)**2));
      for(let x=Math.max(-a,Math.ceil(u-dx));x<=Math.min(a,u+dx);x++)mask[index(x,y)]=1;
    }
  }
  const bulk=dragon?.73:grotto?.49:.31+random()*.22;
  pocket(0,0,Math.max(1.65,(a+.5)*bulk),Math.max(1.65,(b+.5)*bulk));
  for(const chain of chains){
    let x=0,y=0;
    for(const [u,v] of chain.slice(1)){
      const tx=a*flip*((swap?v:u)+random()*.22-.11);
      const ty=b*mirror*((swap?u:v)+random()*.22-.11);
      const n=Math.ceil(Math.hypot(tx-x,ty-y)*1.4);
      const reach=dragon?.38+random()*.23:.21+random()*.2;
      const rx=Math.max(1.26,(a+.5)*reach),ry=Math.max(1.26,(b+.5)*reach);
      for(let i=1;i<=n;i++){
        const t=i/n,k=.69+t*.41;
        pocket(x+t*(tx-x),y+t*(ty-y),Math.max(1.15,rx*k),Math.max(1.15,ry*k));
      }
      x=tx;y=ty;
    }
  }
  // Keep low roundness settings close to a rectangular room.
  if(roundness<50){
    const k=1-roundness/50;
    for(let y=-b;y<=b;y++)for(let x=-a;x<=a;x++)
      if(Math.abs(x)<=k*(a+.5)&&Math.abs(y)<=k*(b+.5))mask[index(x,y)]=1;
  }
  // Retain only the part reached by a four-way walk from the room centre.
  const cells=[[0,0]];
  mask[index(0,0)]=0;
  for(const [x,y] of cells){
    for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
      if(Math.abs(u)>a||Math.abs(v)>b||!mask[index(u,v)])continue;
      mask[index(u,v)]=0;cells.push([u,v]);
    }
  }
  return cells;
}
