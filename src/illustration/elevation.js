import {rng} from '../core/random.js';

// Light from the upper left. Use the same samples at every preview/export zoom.
export function relief(ctx,field,mono,ink,seed,details=true){
  const {w,h,z,roads,fixed}=field;
  if(details!=='banks'){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d'),image=c.createImageData(w,h);
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;
      if(fixed[i])continue;
      const dx=z[i+1]-z[i-1],dy=z[i+w]-z[i-w],slope=Math.hypot(dx,dy);
      // Trace a short horizon for soft contact shadows at the toe of each bank.
      let shade=0;
      for(let j=1;j<=Math.min(15,y);j++){
        const u=x-Math.round(j*.65);
        if(u<0)break;
        shade=Math.max(shade,(z[i-j*w+u-x]-z[i]-j*2.1)/(j+2));
      }
      const sun=(.54*dx+.84*dy)/(slope+5);
      const light=.57*sun-.27*shade/(shade+2)-.12*slope/(slope+8)+.0032*z[i];
      const tint=mono?(light>0?[255,255,255]:[15,15,15]):
        light>0?[255,244,183]:[51,33,29];
      const alpha=Math.min(mono?.38:.64,Math.abs(light))*(roads[i]?.76:1);
      image.data.set(tint,i*4);image.data[i*4+3]=255*alpha;
    }
    c.putImageData(image,0,0);
    ctx.save();ctx.imageSmoothingEnabled=true;
    ctx.drawImage(canvas,-2.25,-2.25,w/2,h/2);
    ctx.restore();
  }
  if(details){
    const rand=rng(seed+'/hills');
    ctx.save();
    ctx.lineCap='round';ctx.lineJoin='round';
    for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
      const i=y*w+x;
      if(fixed[i]||roads[i]||fixed[i-1]||fixed[i+1]||fixed[i-w]||fixed[i+w])continue;
      const dx=z[i-1]-z[i+1],dy=z[i-w]-z[i+w],s=Math.hypot(dx,dy);
      if(s<1.7||rand()>.27*Math.min(1,s/5))continue;
      const u=(x-4)*.5+rand()*.45,v=(y-4)*.5+rand()*.45;
      ctx.save();ctx.translate(u,v);ctx.rotate(Math.atan2(-dx,dy));
      const rock=s>4&&rand()<.22;
      ctx.scale(.52+rand()*.76,.52+rand()*.76);
      if(rock){
        // Broken shelves of exposed earth, capped with a sunlit edge.
        const stones=1+Math.floor(rand()*3);
        for(let k=0;k<stones;k++){
          ctx.save();
          ctx.translate((k-(stones-1)/2)*.55,rand()*.15);
          ctx.rotate((rand()-.5)*.32);
          const width=.27+rand()*.29,depth=.2+rand()*.38;
          ctx.globalAlpha=.28;ctx.fillStyle=ink;
          ctx.beginPath();ctx.ellipse(0,depth*.82,width*1.18,depth*.72,0,0,2*Math.PI);ctx.fill();
          ctx.globalAlpha=.76;ctx.strokeStyle=ink;ctx.lineWidth=.041;
          ctx.fillStyle=mono?'white':rand()<.5?'#a88b64':'#ad966e';
          ctx.beginPath();ctx.moveTo(-width,0);ctx.lineTo(-width*.58,-.09);
          ctx.lineTo(width*.53,-.05);ctx.lineTo(width,.045);
          ctx.lineTo(width*.72,depth*.74);ctx.lineTo(-width*.23,depth);
          ctx.lineTo(-width*.84,depth*.62);ctx.closePath();ctx.fill();ctx.stroke();
          ctx.fillStyle=mono?'white':'#e0c791';
          ctx.beginPath();ctx.moveTo(-width,0);ctx.lineTo(-width*.56,-.12);
          ctx.lineTo(width*.6,-.095);ctx.lineTo(width,.045);
          ctx.lineTo(width*.25,.09);ctx.lineTo(-width*.45,.05);ctx.closePath();ctx.fill();ctx.stroke();
          ctx.beginPath();ctx.moveTo(-width*.45,.05);ctx.lineTo(-width*.23,depth);ctx.stroke();
          ctx.globalAlpha=.23;ctx.fillStyle=ink;ctx.beginPath();
          ctx.moveTo(width*.25,.09);ctx.lineTo(width,.045);ctx.lineTo(width*.72,depth*.74);
          ctx.lineTo(width*.19,depth*.86);ctx.fill();
          ctx.restore();
        }
      }else{
        ctx.globalAlpha=.24;ctx.strokeStyle=ink;ctx.lineWidth=.037;
        ctx.beginPath();
        for(let k=-1;k<=1;k++){
          ctx.moveTo(k*.105,rand()*.07);
          ctx.lineTo(k*.145+.035,.12+rand()*.24);
        }
        ctx.stroke();
        ctx.strokeStyle=mono?'white':'#fff7be';ctx.globalAlpha=.51;
        ctx.beginPath();ctx.moveTo(-.18,.02);ctx.quadraticCurveTo(0,-.06,.14,.01);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

// Sample by distance along the smoothed lane, so the stone courses turn with
// the road and face downhill on both sides of a crest.
export function gradePath(ctx,field,points,width,p,mono){
  if(width<.55||points.length<2)return;
  const {sample}=field;
  let next=.44;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y);
    if(length<.01)continue;
    const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
    for(;next<length;next+=.41){
      const x=a.x+dx*next,y=a.y+dy*next;
      const grade=sample(x+dx*.6,y+dy*.6)-sample(x-dx*.6,y-dy*.6);
      if(Math.abs(grade)<2.4||i===points.length-1&&length-next<.36)continue;
      const steep=Math.abs(grade)>4.2;
      const half=width*(steep?.43:.37);
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx)+(grade>0?Math.PI:0));
      ctx.globalAlpha=steep?.5:.22;
      ctx.fillStyle=p.ink;ctx.fillRect(.015,-half,.108,2*half);
      ctx.fillStyle=mono?p.floor:'#ead7ac';ctx.fillRect(-.08,-half,.102,2*half);
      ctx.strokeStyle=p.ink;ctx.lineWidth=.032;
      ctx.beginPath();ctx.moveTo(.03,-half);ctx.lineTo(.03,half);
      if(steep){
        for(let j=-half;j<=half;j+=.55){ctx.moveTo(-.12,j);ctx.lineTo(.035,j)}
        ctx.moveTo(-.13,-half);ctx.lineTo(.06,-half);
        ctx.moveTo(-.13,half);ctx.lineTo(.06,half);
      }
      ctx.stroke();ctx.restore();
    }
    next-=length;
  }
  ctx.restore();
}
