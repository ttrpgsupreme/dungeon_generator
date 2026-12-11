// A jittered lattice gives each bundle its own irregular patch. Intersect
// each pen stroke with the perpendicular bisectors of nearby patch centres.
export function hatch(ctx,walls,ink,rand){
  const pitch=.72,sites=new Map(),active=new Set();
  function site(i,j){
    const id=i+','+j;
    if(!sites.has(id))sites.set(id,{i,j,x:(i+rand()*.84)*pitch,y:(j+rand()*.84)*pitch,dist:Infinity});
    return sites.get(id);
  }
  for(const {a,b,door} of walls){
    if(door)continue;
    const dx=b[0]-a[0],dy=b[1]-a[1],sq=dx*dx+dy*dy;
    if(!sq)continue;
    for(let i=Math.floor((Math.min(a[0],b[0])-1.45)/pitch);i<=(Math.max(a[0],b[0])+1.45)/pitch;i++){
      for(let j=Math.floor((Math.min(a[1],b[1])-1.45)/pitch);j<=(Math.max(a[1],b[1])+1.45)/pitch;j++){
        const p=site(i,j),u=p.x-a[0],v=p.y-a[1];
        const t=Math.min(1,Math.max(0,(u*dx+v*dy)/sq));
        p.dist=Math.min(p.dist,Math.hypot(u-t*dx,v-t*dy));
        if(p.dist<1.42)active.add(p);
      }
    }
  }
  ctx.save();ctx.strokeStyle=ink;ctx.fillStyle=ink;
  for(const p of active){
    if(p.dist>.83+rand()*.59)continue;
    const angle=((p.i+p.j)&1)*Math.PI/2+.55+(rand()-.5)*1.12;
    const cos=Math.cos(angle),sin=Math.sin(angle),planes=[];
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      if(!i&&!j)continue;
      const q=site(p.i+i,p.j+j),x=q.x-p.x,y=q.y-p.y;
      planes.push([cos*x+sin*y,cos*y-sin*x,(x*x+y*y)*.5]);
    }
    const step=.095+rand()*.038;
    for(let v=-.82;v<.83;v+=step){
      let lo=-.85,hi=.85;
      for(const [a,b,c] of planes){
        const cut=(c-v*b)/a;
        if(a>0)hi=Math.min(hi,cut);else lo=Math.max(lo,cut);
      }
      lo+=rand()*.055;hi-=rand()*.055;
      if(hi-lo<.09)continue;
      const x=p.x-v*sin,y=p.y+v*cos,m=(lo+hi)*.5;
      ctx.lineWidth=.028+rand()*.021;
      ctx.beginPath();ctx.moveTo(x+lo*cos,y+lo*sin);
      ctx.quadraticCurveTo(x+m*cos+rand()*.06-.03,y+m*sin+rand()*.06-.03,x+hi*cos,y+hi*sin);
      ctx.stroke();
    }
    if(p.dist>.8)for(let i=0;i<4;i++){
      ctx.beginPath();ctx.arc(p.x+rand()*1.3-.65,p.y+rand()*1.3-.65,.016+rand()*.022,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}
