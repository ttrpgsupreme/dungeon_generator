import {musterKind} from '../content/landmarks.js';
import {streetMaterial,streetTint} from './streets.js';
import {landmarks} from '../content/settlement.js';
import {drawCentre} from './village-centre.js';
import {rng} from '../core/random.js';
import {bounds} from '../core/footprint.js';

const tau=Math.PI*2;
const courts=['Market Green','Inner Bailey','Training Yard','Muster Yard','Caravan Yard'];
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
  const market=r.purpose==='Market Green',training=['Inner Bailey','Training Yard'].includes(r.purpose),drill=r.purpose==='Muster Yard';
  const w=r.w/2,h=r.h/2,phase=rand()*tau;
  ctx.save();ctx.translate(r.cx+.5,r.cy+.5);ctx.lineCap='round';ctx.lineJoin='round';
  if(training){
    ridingLanes(ctx,w,h,p,mono,rand);
    ctx.restore();return;
  }
  // Feather the road junction into worn earth with broken, overlapping edges.
  const centre=drill?musterKind(d.seed,r.id):landmarks[r.purpose]?.kind;
  const tint=drill?(mono?p.floor:'#dec397'):streetTint(d.settings,p,streetMaterial(d.settings));
  const soil=centre||market?tint:mono?p.floor:'#d6bb90';
  if(!drill)for(let i=0;i<8;i++){
    const patch=new Path2D();
    for(let j=0;j<60;j++){
      const a=tau*j/60,k=(1-i*.057)*(.91+.07*Math.sin(3*a+phase)+.045*Math.cos(5*a-phase)+rand()*.08);
      patch.lineTo(w*k*Math.cos(a),h*k*Math.sin(a));
    }
    patch.closePath();ctx.globalAlpha=centre?.036+i*.011:market?.096+i*.026:.19+i*.047;ctx.fillStyle=soil;ctx.fill(patch);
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
  if(centre){
    ctx.globalAlpha=1;
    // Follow the strongest actual approach, even after a path edit.
    const entries=[];
    for(const c of d.connections){
      if(!c.path||c.level!==r.level||c.outdoor===false||![c.a,c.b].includes(r.id))continue;
      const path=c.a===r.id?c.path:[...c.path].reverse();
      const at=path.find(([x,y])=>Math.hypot(x-r.cx,y-r.cy)>=4);
      if(at)entries.push({angle:Math.atan2(at[1]-r.cy,at[0]-r.cx),width:c.roadWidth??c.width??1});
    }
    entries.sort((a,b)=>b.width-a.width);
    drawCentre(ctx,centre,Math.min(w,h),p,mono,rand,entries,tint);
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
  }else if(market){
    const radius=Math.min(w,h)*.51;
    for(let rad=.39;rad<radius;rad+=.34){
      const n=Math.ceil(tau*rad/.6),start=rand()*tau;
      for(let i=0;i<n;i++){
        const a=start+i*tau/n;
        if(rand()<.21+.55*(rad/radius)**3+.14*Math.sin(a*3+phase))continue;
        const cobble=new Path2D();
        cobble.arc(0,0,rad+.29,a,a+tau/n-.034/rad);
        cobble.arc(0,0,rad,a+tau/n-.05/rad,a+.02/rad,true);cobble.closePath();
        ctx.globalAlpha=mono?.23:.46;ctx.fillStyle=mono?p.floor:rand.pick(['#f0e1c3','#ad9e89','#dbceb3','#c8baa4']);
        ctx.fill(cobble);ctx.globalAlpha=.29;ctx.strokeStyle=p.ink;ctx.lineWidth=.033;ctx.stroke(cobble);
      }
    }
  }else{
    // Paired ruts in the wagon yard.
    for(const side of [-1,1]){
      ctx.globalAlpha=.31;ctx.strokeStyle=mono?p.ink:'#82532f';ctx.lineWidth=.065;
      ctx.setLineDash([.56,.11,.24,.06,1,.34]);ctx.beginPath();
      for(let i=-h+.3;i<h;i+=.15)ctx.lineTo(side*.48+Math.sin(i*.56)*.32,i);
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


// The rail follows the long axis, leaving both ends open for turning.
function ridingLanes(c,w,h,p,mono,rand){
  if(h>w)c.rotate(Math.PI/2);
  const half=Math.max(w,h)*.68,scale=Math.min(1,Math.min(w,h)/5);
  c.scale(scale,scale);
  const length=half/scale,n=Math.ceil(length/1.25);
  const dust=groundWash(c);
  const earth=mono?p.floor:'#d9b685',rut=mono?p.faint:'#996c42';
  dust(0,0,length*1.42,4.65,earth,.56);
  for(const side of [-1,1]){
    const track=x=>side*(1.36+.12*Math.sin(1.4*x+side));
    for(let x=-length;x<=length;x+=.56){
      const y=track(x);
      dust(x,y,1.6,1.3+rand()*.7,earth,.34);
      dust(x,y+rand()*.46-.23,1.12,.53+rand()*.56,rut,.17+rand()*.12);
      for(let i=0;i<12;i++){
        const u=x+rand()-.5,v=y+(rand()-.5)*2.4;
        c.globalAlpha=.1+rand()*.2;c.fillStyle=rand()<.52?p.ink:p.floor;
        c.beginPath();c.ellipse(u,v,.025+rand()*.085,.026,rand()-.5,0,tau);c.fill();
      }
      if(rand()<.55){
        c.globalAlpha=.42;c.strokeStyle=mono?p.ink:'#66733e';c.lineWidth=.036;
        const v=y+side*(.87+rand()*1.12);
        for(let j=-1;j<=1;j++){
          c.beginPath();c.moveTo(x,v);c.lineTo(x+j*.14,v-.08-rand()*.17);c.stroke();
        }
      }
    }
    c.strokeStyle=p.ink;c.lineWidth=.04;
    for(let i=0;i<length*4;i++){
      const x=(i*.5-length+rand()*.21)*side;
      c.globalAlpha=(.13+rand()*.32)*Math.min(1,length-Math.abs(x)+.3);
      c.beginPath();c.arc(x,track(x)+(i%2?-.23:.16)+rand()*.18,.083,side>0?-2:1,side>0?2:5);c.stroke();
    }
  }
  c.globalAlpha=1;
  const oak=mono?p.faint:'#94603b',gold=mono?p.floor:'#edbf61';
  function board(x,y,a,b,color){
    c.fillStyle=color;c.fillRect(x,y,a,b);
    c.strokeStyle=p.ink;c.lineWidth=.053;c.strokeRect(x,y,a,b);
  }
  c.fillStyle='#38251750';c.fillRect(-length+.12,.09,2*length,.27);
  board(-length,-.1,2*length,.2,oak);
  for(let i=0;i<=n;i++){
    const x=length*(2*i/n-1);
    board(x-.16,-.16,.32,.32,mono?p.floor:'#d8ab71');
    if(i!==0&&i!==n)continue;
    c.save();c.translate(x,0);if(i)c.rotate(Math.PI);
    const flag=new Path2D('M0 0L.18 -.91L.49 -.65L.88 -.83L.69 -.41L1 -.17Z');
    c.fillStyle=mono?p.faint:i?'#385c75':'#a44338';c.fill(flag);c.stroke(flag);
    c.fillStyle=gold;c.beginPath();c.arc(.39,-.38,.115,0,tau);c.fill();
    c.restore();
  }
}


function groundWash(c){
  // Build wear from translucent patches so the local terrain shows through.
  return function dust(x,y,rx,ry,color,alpha){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const fade=c.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,color);fade.addColorStop(1,color+'00');
    c.globalAlpha=alpha;c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore();
  };
}
