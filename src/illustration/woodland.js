import {rng,key} from '../core/random.js';
import {approachPlan} from '../core/approach.js';
import {surfaceRiver} from '../core/rift.js';

// A crown is drawn as overlapping sprays, with a single outline and a
// bank of short engraved strokes on its shaded edge.
export function tree(ctx,x,y,r,p,mono,rand,tones){
  ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.rotate(rand()*.48-.24);
  const ink=p.ink;
  const crown=new Path2D(),lobes=rand.int(9,14);
  crown.moveTo(.8,0);
  for(let i=0;i<lobes;i++){
    const t=(i+.5)*Math.PI*2/lobes,a=(i+1)*Math.PI*2/lobes;
    const tip=1.04+rand()*.23,base=i===lobes-1?.8:.69+rand()*.16;
    crown.quadraticCurveTo(tip*Math.cos(t),tip*Math.sin(t),base*Math.cos(a),base*Math.sin(a));
  }
  crown.closePath();
  ctx.save();ctx.translate(.12,.19);ctx.globalAlpha=.19;ctx.fillStyle=ink;ctx.fill(crown);ctx.restore();
  ctx.globalAlpha=1;ctx.strokeStyle=ink;ctx.lineWidth=.045;
  ctx.fillStyle=mono?p.floor:tones?.[0]??rand.pick(['#bbc096','#a4b28c','#bdc49e','#c5bf8e']);
  ctx.fill(crown);ctx.stroke(crown);ctx.clip(crown);
  if(p.illustrated||tones){
    // Use the existing crown seed without advancing the scenery stream.
    ctx.save();
    const evergreen=!tones&&lobes<=10;
    for(let i=0;i<9;i++){
      const angle=i*2.4,d=.67-i*.067;
      ctx.beginPath();
      const u=Math.cos(angle)*d,v=Math.sin(angle)*d;
      if(evergreen){
        ctx.moveTo(u*1.7,v*1.7);ctx.lineTo(u*.25-.3,v*.35);ctx.lineTo(u*.25+.3,v*.35);ctx.closePath();
      }else ctx.arc(u,v,.32+i*.009,0,Math.PI*2);
      ctx.globalAlpha=.46;ctx.fillStyle=mono?(i<5?'#aaa':'#eee'):tones?tones[i<5?1:2]:evergreen?'#42735e':i<5?'#627748':'#c4cf83';
      ctx.fill();ctx.lineWidth=.016;ctx.stroke();
    }
    ctx.restore();
  }
  ctx.lineCap='round';ctx.lineJoin='round';
  for(let i=0;i<20;i++){
    const t=i*2.4,s=Math.sqrt(i/20)*.85;
    ctx.save();ctx.translate(Math.cos(t)*s,Math.sin(t)*s);
    ctx.rotate(rand()*1.6-.8);ctx.globalAlpha=.45+rand()*.34;ctx.lineWidth=.033;
    ctx.beginPath();ctx.moveTo(-.17,.06);ctx.quadraticCurveTo(-.15,-.09,-.04,-.04);
    ctx.quadraticCurveTo(.04,-.17,.13,-.04);ctx.stroke();ctx.restore();
  }
  ctx.globalAlpha=.54;ctx.lineWidth=.025;
  for(let i=-12;i<=12;i++){
    const x=i*.076,y=Math.sqrt(1-x*x);
    ctx.beginPath();ctx.moveTo(x,y+.16);ctx.lineTo(x+.15,y-.17-rand()*.21);ctx.stroke();
  }
  ctx.restore();
}

export function treeSites(d,floor,walls,busy){
  if(!surfaceRiver(d.settings.theme))return [];
  const level=d.levels[0],{width,height}=level;
  const rand=rng(d.seed+(busy?'/orchard':'/woodland'));
  const reserved=new Set(busy);
  for(const w of walls){
    const [x,y]=w.a,[u,v]=w.b,n=Math.ceil(Math.hypot(u-x,v-y)*2);
    for(let i=0;i<=n;i++)reserved.add(key(Math.floor(x+(u-x)*i/n),Math.floor(y+(v-y)*i/n)));
  }
  for(const e of d.entrances){
    const {x,y,dx,dy,path}=approachPlan(d,e);
    for(const [a,b] of path)for(let j=-7;j<=7;j++)
      reserved.add(key(Math.floor(x+a*dx-(b+j)*dy),Math.floor(y+a*dy+(b+j)*dx)));
  }
  const density=d.settings.theme==='settlement'?{fields:.58,caves:0,mountains:.38,forest:4}[d.settings.landscape]:1;
  const trees=[],limit=Math.round(density*Math.min(busy?24:65,Math.ceil(width*height/(busy?400:132))));
  function attempt(x,y){
    const r=.94+rand()*1.16,margin=Math.ceil(r+.65);
    if(x<margin||x>=width-margin||y<margin||y>=height-margin)return;
    if(level.riverBank&&x<20||level.rift&&Math.abs([x,y][level.rift.axis]-level.rift.at)<11)return;
    if(trees.some(t=>Math.hypot(t.x-x,t.y-y)<t.r+r+.24))return;
    for(let u=x-margin;u<=x+margin;u++)for(let v=y-margin;v<=y+margin;v++){
      const id=key(u,v);
      if(reserved.has(id)||floor.has(id)!==!!busy)return;
    }
    trees.push({x,y,r});
  }
  for(let i=0;i<limit*16&&trees.length<limit;i++){
    const x=rand.int(2,width-2),y=rand.int(2,height-2);
    const before=trees.length;
    attempt(x,y);
    if(trees.length>before)for(let j=0;j<5&&trees.length<limit;j++)attempt(x+rand.int(-5,5),y+rand.int(-5,5));
  }
  return trees;
}

export function drawTrees(ctx,d,floor,walls,p,busy,plants){
  const rand=rng(d.seed+'/leaves');
  for(const {x,y,r} of treeSites(d,floor,walls,busy))if(!plants?.add('tree',x,y,r))tree(ctx,x,y,r,p,d.settings.palette==='ink',rand);
}

export function meadow(ctx,depth,p,mono,random){
  ctx.save();ctx.scale(depth/8,1);
  const wash=ctx.createRadialGradient(5,0,0,5,0,7.4);
  wash.addColorStop(0,mono?p.floor:'#aec18b');
  wash.addColorStop(.6,mono?p.paper:'#c6cb96');
  wash.addColorStop(1,mono?p.paper+'00':'#c6cb9600');
  ctx.globalAlpha=.8;ctx.fillStyle=wash;ctx.fillRect(-3,-8,16,16);
  ctx.strokeStyle=mono?p.ink:'#52613c';ctx.lineWidth=.041;
  for(let i=0;i<110;i++){
    const x=.3+random()*7.7,y=(random()<.5?-1:1)*(1.6+random()*4.9);
    if(Math.hypot(x-5,y)>6.4)continue;
    ctx.globalAlpha=.36+random()*.48;
    ctx.beginPath();
    for(const t of [-1,0,1]){
      ctx.moveTo(x,y);ctx.quadraticCurveTo(x+t*.04,y-.13,x+t*.17,y-.15-random()*.22);
    }
    ctx.stroke();
  }
  ctx.restore();
}
