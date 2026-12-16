import {rng} from '../core/random.js';

export function streetMaterial(s){
  return s.roadSurface??(s.landscape==='caves'||s.landscape==='mountains'?'gravel':s.rooms>=32?'stone':'earth');
}
export function streetTint(s,p,material){
  return s.palette==='ink'?p.floor:({stone:'#b3a790',earth:'#d8bb8a',grass:'#a6a161',gravel:'#ba9e7e'})[material];
}

// townStreets shares endpoint objects only at real junctions. Don't blend
// neighbouring streets just because their verges happen to be close.
function paintJoins(ctx,s,p,runs,seed,yards){
  const joins=new Map();
  for(const run of runs){
    const pts=run.points;
    for(const [end,next] of [[pts[0],pts[1]],[pts.at(-1),pts.at(-2)]]){
      if(!joins.has(end))joins.set(end,[]);
      joins.get(end).push({run,angle:Math.atan2(next.y-end.y,next.x-end.x)});
    }
  }
  for(const [{x,y},arms] of joins){
    if(arms.length<2||yards.some(q=>Math.hypot(x-q.x,y-q.y)<q.r))continue;
    arms.sort((a,b)=>b.run.width-a.run.width||a.angle-b.angle);
    const {run:main,angle}=arms[0],tint=streetTint(s,p,main.material);
    const radius=main.width/2,reach=radius+Math.min(1.55,radius+.72);
    const wash=ctx.createRadialGradient(x,y,0,x,y,reach);
    wash.addColorStop(0,tint);
    wash.addColorStop(radius*.87/reach,tint);
    wash.addColorStop(1,tint+'00');
    // Sweep the through material along each arm inside its own banks.
    // The fade follows the curve even when the first bend is close.
    ctx.globalAlpha=1;ctx.strokeStyle=wash;
    for(const {run} of arms){
      ctx.lineWidth=run.width*(run.material===main.material?.94:1.02);
      ctx.stroke(run.road);
    }
    const rand=rng(seed+'/join/'+x+'/'+y);
    ctx.save();ctx.translate(x,y);
    for(const arm of arms){
      const {run}=arm;
      if(run.material===main.material&&run.width>=main.width*.87)continue;
      const w=run.width*.46,length=Math.min(reach,Math.hypot(run.points[0].x-run.points.at(-1).x,run.points[0].y-run.points.at(-1).y));
      if(length<=radius)continue;
      ctx.save();ctx.rotate(arm.angle);
      // The lane now has its own origin. Fade the shoulders in lane coordinates.
      const lip=ctx.createLinearGradient(radius*.5,0,length,0);
      lip.addColorStop(0,tint);
      lip.addColorStop(1,tint+'00');
      for(const side of [-1,1]){
        ctx.save();ctx.scale(1,side);
        const flare=Math.min(.33,w*.76);
        ctx.beginPath();ctx.moveTo(radius*.58,0);
        ctx.lineTo(radius*.58,w+flare);
        ctx.quadraticCurveTo(radius,w*.88,length,w*.93);
        ctx.lineTo(length,0);ctx.closePath();
        ctx.fillStyle=lip;ctx.globalAlpha=.84;ctx.fill();ctx.restore();
      }
      if(main.material==='stone'){
        // The last course breaks up into a few displaced setts in the lane.
        for(let i=0;i<4;i++){
          const u=radius+(.12+i*.21)*Math.min(1,length-radius);
          const v=(i%2?1:-1)*w*(.25+rand()*.32);
          ctx.globalAlpha=.31-i*.048;ctx.fillStyle=i===1?p.ink:tint;
          ctx.beginPath();ctx.ellipse(u,v,.155-i*.016,Math.min(.093,w*.28),rand()*.6-.3,0,Math.PI*2);ctx.fill();
        }
      }
      ctx.restore();
    }
    // Carry paving through the otherwise empty gap between chain ends.
    if(main.material==='stone'){
      ctx.rotate(angle);
      const n=Math.round(main.width/.35);
      for(let j=0;j<n;j++)for(let k=-2;k<2;k++){
        if(rand()<.28)continue;
        ctx.fillStyle=rand()<.56?p.ink:s.palette==='ink'?p.floor:'#fff5dd';
        ctx.globalAlpha=.08+rand()*.16;
        ctx.beginPath();ctx.roundRect(k*.45+(j%2)*.14,(j/n-.5)*main.width*.84,.34+rand()*.06,main.width*.66/n,.055);ctx.fill();
      }
    }
    ctx.restore();
  }
}

export function paintStreets(ctx,d,p,runs){
  const s=d.settings,mono=s.palette==='ink',surface=streetMaterial(s);
  const rand=rng(d.seed+'/verges');
  // A yard is a broad patch of worn ground. Fade the incoming tracks
  // before their centre lines meet underneath the landmark.
  const yards=d.rooms?.filter(r=>!r.level&&['Training Yard','Muster Yard','Inner Bailey'].includes(r.purpose))
    .map(r=>({x:r.cx+.5,y:r.cy+.5,r:Math.min(r.w,r.h)*.5}))??[];
  function bed(points,color){
    const yard=yards.find(q=>points.some(b=>Math.hypot(q.x-b.x,q.y-b.y)<q.r*1.25));
    if(!yard)return color;
    const {x,y,r}=yard;
    const fade=ctx.createRadialGradient(x,y,r*.36,x,y,r*1.25);
    fade.addColorStop(0,color+'00');fade.addColorStop(1,color);
    return fade;
  }
  ctx.save();
  for(const run of runs){
    run.material=run.width<.75&&s.landscape!=='caves'?'grass':surface==='stone'&&run.width<1.15?'earth':surface;
  }
  // One shared stroke per chain. Keep all wear inside the nominal bed
  // except the translucent last few inches of trampled grass.
  for(const [scale,alpha] of [[1.12,.16],[1,.55],[.81,.93]]){
    for(const {road,width,material,points} of runs){
      ctx.lineWidth=width*scale;
      ctx.globalAlpha=alpha*(material==='grass'?.74:1);
      ctx.strokeStyle=bed(points,scale>1?p.ink:streetTint(s,p,material));
      ctx.stroke(road);
    }
  }
  for(const {road,width,points,material} of runs){
    ctx.strokeStyle=bed(points,p.ink);ctx.lineWidth=.04;ctx.globalAlpha=.2;
    ctx.setLineDash([.21,.75,.04,1.36]);ctx.stroke(road);ctx.setLineDash([]);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.y-a.y);
      const dx=(b.x-a.x)/len,dy=(b.y-a.y)/len;
      if(len<.01||yards.some(q=>Math.hypot(q.x-a.x,q.y-a.y)<q.r*.78))continue;
      const straight=i>1&&i+1<points.length&&len>.68&&
        Math.abs((points[i+1].x-points[i-2].x)*dy-(points[i+1].y-points[i-2].y)*dx)<.42;
      ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(dy,dx));ctx.scale(len,1);
      const w=width*(.93+.13*rand());
      if(straight)for(const side of [-1,1]){
        ctx.fillStyle=streetTint(s,p,material);ctx.globalAlpha=.48;
        ctx.beginPath();ctx.ellipse(.5,side*w*.39,.38,.13*w,0,0,Math.PI*2);ctx.fill();
        if(width>1.5&&material!=='stone'&&rand()<.66){
          ctx.fillStyle=p.ink;ctx.globalAlpha=.12;ctx.fillRect(rand()*.3,side*.24*w,.7,.055);
        }
        if(rand()<.34&&s.landscape!=='caves'){
          ctx.strokeStyle=mono?p.ink:'#556137';ctx.globalAlpha=.52;
          const h=side*w*.5;
          ctx.beginPath();ctx.moveTo(.38,h-.12);ctx.lineTo(.46,h);ctx.lineTo(.49,h-.15);ctx.stroke();
        }
      }
      if(material==='stone'&&straight){
        const n=Math.max(2,Math.round(w/.33));
        for(let j=0;j<n;j++)for(let k=0;k<2;k++){
          if(rand()<.21)continue;
          ctx.fillStyle=rand()<.55?p.ink:mono?p.floor:'#fff5dd';ctx.globalAlpha=.09+rand()*.21;
          ctx.beginPath();ctx.roundRect(.03+k*.5+(j%2)*.13,(j/n-.5)*w*.88,.36+rand()*.09,w*.73/n,.065);ctx.fill();
        }
      }else for(let j=0;j<(material==='gravel'?6:2);j++){
        ctx.fillStyle=rand()<.7?p.ink:mono?p.floor:'#fff1ce';ctx.globalAlpha=.19+rand()*.18;
        ctx.beginPath();ctx.ellipse(rand(),(rand()-.5)*width*.8,.035+rand()*.064,.037,rand()*2,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
  }
  // Fade the end of each lane's wear and paving into the shared surface.
  paintJoins(ctx,s,p,runs,d.seed,yards);
  ctx.restore();
}
