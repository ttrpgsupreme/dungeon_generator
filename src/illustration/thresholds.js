import {grandFinish} from '../content/grand-finishes.js';
import {entranceStyle} from '../content/entrances.js';
import {rng} from '../core/random.js';
import {symbol} from './symbols.js';

const colours={marble:'#e1d4b4',rose:'#c89674',stone:'#ad9e88',slate:'#726e70',earth:'#a47c54',sand:'#d1ae77',
  timber:'#975f39',gravel:'#928477',ash:'#695a56',water:'#65969a',sea:'#468a9a',sludge:'#718154',snow:'#dae6e2',ice:'#91c9d3'};
export function entrancePaint(d,e,p){
  const style=entranceStyle(d,e),mono=d.settings.palette==='ink';
  const finish=grandFinish(d.settings);
  const base=mono?p.floor:d.settings.theme==='temple'?finish.tint:colours[style.surface];
  return {...style,base,mono,accent:mono?p.ink:finish?.accent??'#923c32',trim:mono?p.floor:'#f1cd83'};
}

// Local u follows the road, v runs across it. All marks lie below doors and walls.
export function threshold(ctx,d,e,p,plan,half,paint){
  const {accent,trim,mono,surface,detail,left,right}=paint;
  const {depth,path}=plan,rand=rng(d.seed+'/threshold/'+e.id);
  const color=c=>mono?p.ink:c;
  const mid=u=>path[Math.min(depth,Math.max(0,Math.round(u)))][1];
  function stroke(pts,c,w,alpha=1){
    ctx.globalAlpha=alpha;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();
    for(const [x,y] of pts)ctx.lineTo(x,y);
    ctx.stroke();
  }
  function oval(x,y,a,b,c,alpha=1,angle=0){
    ctx.globalAlpha=alpha;ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,Math.PI*2);ctx.fill();
  }
  function prop(type,u,v,size,angle=0){
    ctx.save();ctx.globalAlpha=1;ctx.translate(u,v);ctx.rotate(angle);ctx.scale(size,size);
    symbol(ctx,type,'illustrated',p,Math.floor(rand()*3),{theme:d.settings.theme,condition:d.settings.condition});
    ctx.restore();
  }
  ctx.save();
  let length=Math.min(depth,6);
  const edge=half+.7;
  if(d.settings.theme==='settlement'){
    const approach=path.slice(0,length+1);
    const tint=ctx.createLinearGradient(0,0,length,0);
    tint.addColorStop(0,paint.base);tint.addColorStop(1,paint.base+'00');
    stroke(approach,tint,half*1.88,.54);
    // Leave the gatehouse towers clear on shallow town margins.
    const setback=Math.min(1.7,length*.44);
    ctx.translate(setback,0);length-=setback;
  }
  for(const side of [-1,1]){
    const offset=side*edge;
    const row=Array.from({length:length+1},(_,i)=>[i,mid(i)+offset]);
    if(['hedge','beams','hitch','pools','chains','garden','orchard'].includes(detail)){
      const pool=detail==='pools',green=['hedge','garden','orchard'].includes(detail);
      const rail=row.slice(1);
      stroke(rail,p.ink,pool?1.2:green?.88:.18,.66);
      stroke(rail,color(pool?'#4b9397':green?'#536d39':'#ac7945'),pool?1:green?.76:.11);
      for(let i=1;i<=length;i+=.5){
        const v=mid(i)+offset;
        if(pool)stroke([[i,v-.34],[i+.14,v-.15],[i+.1,v+.11]],'#fff7df',.045,.6);
        if(green){
          oval(i,v-.1,.29,.24,color('#91a853'),.76);
          for(let j=0;j<4;j++)oval(i+rand()*.44-.22,v+rand()*.47-.27,.06,.055,j%2?trim:accent,.9);
        }
        if(!green&&!pool&&i%2===1){
          oval(i,v,.18,.18,p.ink);oval(i,v,.12,.12,color('#c49364'));
        }
      }
    }
    if(detail==='ruts')stroke(path.map(([x,y])=>[x,y+side*half*.56]),p.ink,.11,.34);
    if(detail==='carpet'){
      ctx.save();ctx.lineCap='butt';
      const ribbon=path.slice(0,length+1);
      if(side<0)stroke(ribbon,accent,half*1.3,.86);
      stroke(ribbon.map(([x,y])=>[x,y+side*half*.52]),trim,.073,.92);
      ctx.restore();
    }
    if(detail==='steps')for(let i=.25;i<length*.7;i+=.47){
      const v=mid(i);
      stroke([[i,v],[i,v+side*half]],p.ink,.12,.54);
      stroke([[i+.07,v],[i+.07,v+side*half]],trim,.05,.86);
    }
    if(detail==='web'){
      const point=(i,r)=>[.24+r*Math.cos(i*.26),side*(half+1.65-r*Math.sin(i*.26))];
      for(let i=0;i<=6;i++)stroke([point(i,0),point(i,1.8)],'#fff6df',.045,.82);
      for(let r=.34;r<1.85;r+=.37)stroke(Array.from({length:7},(_,i)=>point(i,r)),'#fff6df',.037,.85);
    }
    if(['cracks','embers','roots','scorch','spores','damp','rubble'].includes(detail)){
      const hot=['embers','scorch'].includes(detail);
      for(let i=0;i<length*2;i++){
        const u=.5+rand()*(length-.5),v=mid(u)+side*(half+rand()*1.15-.35);
        oval(u,v,.2+rand()*.48,.25,color(hot?'#302422':detail==='damp'?'#347783':'#544837'),.29,rand());
        if(detail==='spores'||detail==='rubble')prop(detail==='spores'?'caps':'rock',u,v,.5+rand()*.36);
        else stroke([[u-.3,v],[u,v+.1],[u+.13,v-.11],[u+.35,v]],hot?color('#ff8939'):detail==='cracks'?'#ebffff':p.ink,.054,.8);
      }
    }
    if(detail==='lamps'||detail==='stars'||detail==='banners'){
      for(let i=1;i<length;i+=2){
        const v=mid(i)+offset;
        if(detail!=='banners'){
          const glow=ctx.createRadialGradient(i,v,0,i,v,1.08);
          glow.addColorStop(0,detail==='stars'?'#98edff':'#ffca53');glow.addColorStop(1,'transparent');
          oval(i,v,1.08,1.08,glow,mono?.15:.83);
        }
        prop(detail==='stars'?'crystal':detail==='lamps'?'lantern':'standard',i,v,.83);
      }
    }
    const u=length*(side<0?.38:.76),v=mid(u)+side*(edge+(['pools','hedge','lamps','banners','stars','garden'].includes(detail)?1:0));
    oval(u+.09,v+.14,.58,.38,p.ink,.24);
    prop(side<0?left:right,u,v,1.18,side*.12);
  }
  if(['blood','carcass','bones','tracks','scorch','treasure'].includes(detail)){
    const blood=color('#77261f');
    if(['blood','carcass','treasure'].includes(detail))for(let i=0;i<length*3;i++){
      const u=.3+rand()*(length-.3),v=mid(u)+Math.sin(u*1.3)*half*.44;
      if(detail==='blood'||detail==='carcass'){
        oval(u,v,.2,.06,blood,.65,Math.cos(u)*.54);
        oval(u+rand()*.29,v+rand()*.6-.3,.055,.049,blood,.75);
      }else if(detail==='treasure')oval(u,v+rand()-.5,.085,.077,trim,.98);
    }
    if(detail==='tracks'||detail==='scorch')for(let i=.38;i<depth;i+=.74){
      const v=mid(i)+(Math.floor(i/.74)%2?1:-1)*.21;
      oval(i,v,.14,.15,p.ink,.46);
      for(let j=-1;j<=1;j++)oval(i-.17,v+j*.115,.083,.047,p.ink,.51,j*.36);
    }
    if(['carcass','bones','blood'].includes(detail)){
      ctx.translate(length*.55,mid(length*.55)-half*.65);ctx.rotate(.38);
      if(detail!=='bones')for(let i=0;i<15;i++)oval(rand()*1.45-.72,rand()*.56-.28,.3,.22,blood,.42,rand());
      stroke([[-.86,0],[.62,0]],p.ink,.19);
      stroke([[-.86,0],[.62,0]],'#e6d2aa',.105);
      for(let i=0;i<6;i++)for(const s of [-1,1]){
        const x=i*.13-.32,h=s*(.4-Math.abs(i-2)*.047);
        const rib=[[x,0],[x-.09,h*.65],[x-.04,h]];
        stroke(rib,p.ink,.104);stroke(rib,'#efe1bd',.052);
      }
      prop('skull',.74,0,.87,-1.36);
    }
  }
  ctx.restore();
}

// The caller clips this to the actual floor. Fade along the inward normal
// rather than painting individual tiles, which leaves seams at narrow bends.
export function blendThreshold(ctx,d,e,p,{x,y,dx,dy,kind}){
  const {base,surface,mono}=entrancePaint(d,e,p);
  const [[a,b],[u,v]]=e.opening,width=Math.hypot(a-u,b-v);
  const length=Math.min(4.5,Math.max(2,e.path.length-1));
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
  const wash=ctx.createLinearGradient(0,0,-length,0);
  wash.addColorStop(0,base);wash.addColorStop(1,base+'00');
  const cut=kind!=='scree'&&['stone','marble','rose','slate','timber'].includes(surface);
  ctx.globalAlpha=cut?.82:1;ctx.fillStyle=wash;
  ctx.fillRect(-length,-width/2,length,width);
  if(cut){
    for(let i=0;i<width;i++){
      const t=i-width/2;
      ctx.fillStyle=base;ctx.globalAlpha=.95;ctx.fillRect(-.36,t,.36,1);
      ctx.strokeStyle=p.ink;ctx.globalAlpha=.64;ctx.lineWidth=.036;
      ctx.strokeRect(-.36,t,.36,1);
      ctx.fillStyle=mono?p.ink:'#fff5d9';ctx.globalAlpha=.49;
      ctx.fillRect(-.1,t+.055,.052,.89);
    }
  }else if(!['water','sea','sludge','ice'].includes(surface)){
    const random=rng(d.seed+'/sill/'+e.id);
    for(let i=0;i<width*15;i++){
      ctx.globalAlpha=.14+random()*.25;ctx.fillStyle=i%3?p.ink:base;
      ctx.beginPath();ctx.ellipse(-(random()**2)*length,(random()-.5)*width,.036+random()*.09,.033,random()*3,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}

export function trailEdge(ctx,d,e,p,{x,y,dx,dy}){
  const {base}=entrancePaint(d,e,p);
  const [[a,b],[u,v]]=e.opening,half=Math.hypot(a-u,b-v)/2;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
  const tint=ctx.createLinearGradient(-1.16,0,1.16,0);
  tint.addColorStop(0,base+'00');tint.addColorStop(.5,base);tint.addColorStop(1,base+'00');
  ctx.fillStyle=tint;ctx.fillRect(-1.16,-half,2.32,half*2);
  const random=rng(d.seed+'/trail-edge/'+e.id);
  for(let i=0;i<half*28;i++){
    ctx.fillStyle=i%2?p.ink:'#ffebbc';ctx.globalAlpha=.09+random()*.21;
    ctx.beginPath();ctx.ellipse(random()*2-1,(random()*2-1)*half,.05+random()*.16,.035+random()*.04,random()-.5,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
