import {landmarks} from '../content/settlement.js';
import {drawCentre} from './village-centre.js';
import {rng} from '../core/random.js';
import {bounds} from '../core/footprint.js';

const tau=Math.PI*2;
const courts=['Market Green','Inner Bailey','Muster Yard','Caravan Yard'];
export const isCourt=r=>!!landmarks[r.purpose]||courts.includes(r.purpose)||r.structure==='coachYard';

// Work in local squares. Preserve the street centre lines, the key and any
// furniture added in the editor when finding space for freestanding stalls.
export function pitches(d,r){
  const rand=rng(d.seed+'/stalls/'+r.id),out=[];
  const x=r.cx+.5,y=r.cy+.5,w=r.w/2,h=r.h/2;
  const occupied=(r.assets??[]).map(bounds);
  const roads=[];
  for(const c of [...d.connections,...d.entrances]){
    if(c.level!==r.level||!c.path||c.kind==='secret')continue;
    for(const [u,v] of c.path)if(Math.abs(u-r.cx)<w+3&&Math.abs(v-r.cy)<h+3)
      roads.push([u-r.cx,v-r.cy,(c.width??1)/2]);
  }
  const phase=rand()*tau,limit=rand.int(5,9);
  for(let i=0;i<180&&out.length<limit;i++){
    const t=phase+i*2.39996,rad=.68+rand()*.22;
    const u=(w-.55)*rad*Math.cos(t),v=(h-.55)*rad*Math.sin(t);
    const size=.78+rand()*.33;
    if(Math.hypot(u,v)<2||Math.abs(u)+size>w||Math.abs(v)+size>h)continue;
    if(out.some(p=>Math.hypot(p.u-u,p.v-v)<(p.size+size)*1.26))continue;
    if(occupied.some(b=>x+u+size>b.x&&x+u-size<b.x+b.width&&y+v+size>b.y&&y+v-size<b.y+b.height))continue;
    if(roads.some(([a,b,width])=>Math.hypot(a-u,b-v)<size+width*.76))continue;
    out.push({u,v,size,angle:t+Math.PI/2+(rand()-.5)*.42});
  }
  return out;
}

function stall(ctx,p,mono,rand){
  const ink=p.ink,cloth=mono?p.faint:rand.pick(['#a94d39','#427774','#bb863c','#617347','#80566a']);
  const cream=mono?p.floor:'#f7e4be',wood=mono?p.faint:'#ae7950';
  function paint(path,fill,weight=.055){
    ctx.fillStyle=fill;ctx.fill(path);ctx.strokeStyle=ink;ctx.lineWidth=weight;ctx.stroke(path);
  }
  const canopy=new Path2D('M-1 -.62 Q0 -.48 1 -.62 L1 .43 Q0 .55 -1 .43Z');
  ctx.save();ctx.translate(.1,.16);ctx.fillStyle='rgba(40,26,12,.26)';ctx.fill(canopy);ctx.fillRect(-.92,.47,1.84,.44);ctx.restore();
  const table=new Path2D();table.roundRect(-.91,.2,1.82,.68,.055);paint(table,wood);
  for(let i=0;i<3;i++){
    const x=-.82+i*.56,box=new Path2D();box.rect(x,.46,.52,.35);paint(box,cream,.033);
    const fruit=mono?p.faint:rand.pick(['#b6462b','#d8a540','#849548','#67465a']);
    for(let j=0;j<6;j++){
      const dot=new Path2D();dot.arc(x+.11+(j%3)*.15,.55+Math.floor(j/3)*.14+rand()*.033,.076,0,tau);paint(dot,fruit,.021);
    }
  }
  paint(canopy,cream);
  ctx.save();ctx.clip(canopy);
  for(let i=0;i<7;i+=2){ctx.fillStyle=cloth;ctx.fillRect(-1+i*2/7,-.65,2/7,1.2);}
  ctx.fillStyle='rgba(44,27,15,.19)';ctx.fillRect(-1,-.65,2,.48);
  ctx.restore();
  ctx.lineWidth=.055;ctx.stroke(canopy);
  for(let i=0;i<7;i++){
    const x=-1+i*2/7,y=.41+.06*Math.sin(i*Math.PI/6),flap=new Path2D();
    flap.moveTo(x,y);flap.lineTo(x+2/7,y);flap.quadraticCurveTo(x+1/7,y+.27,x,y);
    paint(flap,i%2?cream:cloth,.034);
  }
  for(const x of [-.97,.97]){
    const cap=new Path2D();cap.arc(x,-.17,.075,0,tau);paint(cap,wood,.044);
  }
  ctx.beginPath();ctx.moveTo(-.92,-.17);ctx.quadraticCurveTo(0,-.09,.92,-.17);ctx.stroke();
}

export function drawCourt(ctx,d,r,p){
  const rand=rng(d.seed+'/court/'+r.id),mono=d.settings.palette==='ink';
  const market=r.purpose==='Market Green',stone=r.purpose==='Inner Bailey',drill=r.purpose==='Muster Yard';
  const w=r.w/2,h=r.h/2,phase=rand()*tau;
  ctx.save();ctx.translate(r.cx+.5,r.cy+.5);ctx.lineCap='round';ctx.lineJoin='round';
  // Feather the road junction into worn earth with broken, overlapping edges.
  const soil=mono?p.floor:market?'#e8cfa3':stone?'#c4b297':drill?'#d3ae78':'#d6bb90';
  for(let i=0;i<8;i++){
    const patch=new Path2D();
    for(let j=0;j<60;j++){
      const a=tau*j/60,k=(1-i*.057)*(.91+.07*Math.sin(3*a+phase)+.045*Math.cos(5*a-phase)+rand()*.08);
      patch.lineTo(w*k*Math.cos(a),h*k*Math.sin(a));
    }
    patch.closePath();ctx.globalAlpha=.19+i*.047;ctx.fillStyle=soil;ctx.fill(patch);
  }
  for(let i=0;i<w*h*7;i++){
    const a=rand()*tau,t=Math.sqrt(rand()),x=Math.cos(a)*t*w,y=Math.sin(a)*t*h;
    ctx.globalAlpha=.09+rand()*.21;ctx.strokeStyle=p.ink;ctx.lineWidth=.022+rand()*.027;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*.14,y-.04);ctx.stroke();
    if(t>.8&&rand()<.28){
      ctx.strokeStyle=mono?p.ink:'#65713e';ctx.globalAlpha=.55;
      for(let j=-1;j<=1;j++){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+j*.13,y-.11-rand()*.15);ctx.stroke();}
    }
  }
  if(landmarks[r.purpose]){
    ctx.globalAlpha=1;
    drawCentre(ctx,landmarks[r.purpose].kind,Math.min(w,h),p,mono,rand);
    ctx.restore();return;
  }
  // Salvaged cobbles follow arcs, thinning into bare earth near the verge.
  if(r.structure==='coachYard'){
    // Uneven courses of flagstones survive along the coach approach.
    ctx.save();ctx.rotate((rand()-.5)*.26);
    ctx.strokeStyle=p.ink;ctx.lineWidth=.032;
    for(let row=-Math.floor(h*1.7);row<=h*1.7;row++){
      const y=row*.45;
      for(let x=-w+rand()*.65;x<w;){
        const span=.53+rand()*.48;
        const edge=Math.hypot((x+span/2)/w,y/h);
        if(edge<.85&&rand()>.06+edge**3){
          const slab=new Path2D();
          slab.roundRect(x,y-.2+rand()*.04,span-.05,.37,.045+rand()*.06);
          ctx.fillStyle=mono?p.floor:rand.pick(['#e5d1ae','#bfaa8e','#f2e1bf']);
          ctx.globalAlpha=.6;ctx.fill(slab);ctx.globalAlpha=.25;ctx.stroke(slab);
        }
        x+=span;
      }
    }
    ctx.restore();
  }else if(stone||market){
    const radius=Math.min(w,h)*(stone?.84:.51);
    for(let rad=.39;rad<radius;rad+=.34){
      const n=Math.ceil(tau*rad/.6),start=rand()*tau;
      for(let i=0;i<n;i++){
        const a=start+i*tau/n;
        if(rand()<(stone?.05:.21)+.55*(rad/radius)**3+.14*Math.sin(a*3+phase))continue;
        const cobble=new Path2D();
        cobble.arc(0,0,rad+.29,a,a+tau/n-.034/rad);
        cobble.arc(0,0,rad,a+tau/n-.05/rad,a+.02/rad,true);cobble.closePath();
        ctx.globalAlpha=mono?.23:.46;ctx.fillStyle=mono?p.floor:rand.pick(['#f0e1c3','#ad9e89','#dbceb3','#c8baa4']);
        ctx.fill(cobble);ctx.globalAlpha=.29;ctx.strokeStyle=p.ink;ctx.lineWidth=.033;ctx.stroke(cobble);
      }
    }
  }else{
    // Scuffed training circles or paired ruts in the wagon yard.
    for(const side of [-1,1]){
      ctx.globalAlpha=.31;ctx.strokeStyle=mono?p.ink:'#82532f';ctx.lineWidth=.065;
      ctx.setLineDash([.56,.11,.24,.06,1,.34]);ctx.beginPath();
      if(drill)ctx.ellipse(side*w*.43,side*h*.22,w*.32,h*.39,phase*.05,0,tau);
      else for(let i=-h+.3;i<h;i+=.15)ctx.lineTo(side*.48+Math.sin(i*.56)*.32,i);
      ctx.stroke();ctx.setLineDash([]);
    }
  }
  ctx.globalAlpha=1;
  if(market)for(const s of pitches(d,r)){
    ctx.save();ctx.translate(s.u,s.v);ctx.rotate(s.angle);ctx.scale(s.size,s.size);
    stall(ctx,p,mono,rand);ctx.restore();
  }
  ctx.restore();
}
