import {rng} from '../core/random.js';

// Keep the whole bend inside the strip reserved by the floor planner.
export function riverCourse(d,level){
  const outside=!!level.riverBank,axis=outside?0:level.rift.axis;
  const at=outside?9.5:level.rift.at+.5;
  const rand=rng(d.seed+'/meander/'+level.index);
  const phase=rand()*6.28,period=5.4+rand()*3.6,phase2=rand()*6.28;
  const center=t=>at+3.6*Math.sin(t/period+phase)+1.06*Math.cos(t/3.65+phase2);
  const radius=t=>1.94+.39*Math.sin(t/3.7+phase2)+.26*Math.sin(t/1.96+phase);
  const point=(t,u=0)=>axis?[t,center(t)+u]:[center(t)+u,t];
  return {point,radius,center,length:axis?level.width:level.height,axis};
}

export function drawRiver(ctx,d,level,p,mono){
  const {point,radius,length,center}=riverCourse(d,level);
  const rand=rng(d.seed+'/river-art/'+level.index);
  const ink=mono?p.ink:'#344d4b',light=mono?p.floor:'#f1f4da',water=mono?p.floor:'#83b6b0';
  const banks=[[],[]];
  const line=(points,color,size,fill)=>{
    ctx.beginPath();
    for(const q of points)ctx.lineTo(...q);
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
  };
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  for(let t=-4;t<=length+4;t+=.36){
    for(const [i,sign] of [[0,-1],[1,1]])banks[i].push(point(t,sign*(radius(t)+rand()*.19)));
  }
  const ring=banks[0].concat(banks[1].slice().reverse());
  line(ring,ink,1.08,water);
  line(ring,mono?p.paper:'#c0ae80',.93,water);
  line(ring,ink,.13,water);
  ctx.save();ctx.clip();
  for(const side of [-1,1]){
    const bank=banks[side<0?0:1];
    line(bank,mono?p.faint:'#568e88',.82);
    line(bank,ink,.13);
  }
  for(let i=0;i<length*3;i++){
    const t=rand()*length,k=(rand()-.5)*1.83;
    ctx.globalAlpha=.32+rand()*.45;
    line([0,.28,.57,.87].map((v,j)=>point(t+v,k*radius(t+v)+.05*Math.sin(j*2))),i%4?light:ink,.035+rand()*.035);
  }
  ctx.restore();
  for(const side of [-1,1])for(let t=0;t<length;t+=.48+rand()*1.54){
    const [x,y]=point(t,side*(radius(t)+.43+rand()*.54));
    const r=.13+rand()*.24;
    line([[x-r,y],[x-r*.5,y-r],[x+r*.65,y-r*.62],[x+r,y+r*.35],[x,y+r*.64]],ink,.046,mono?p.floor:'#d8cba9');
    if(level.riverBank&&rand()<.57){
      for(let j=-1;j<=1;j++)line([[x,y],[x+j*.24,y-.42],[x+j*.37,y-.64+rand()*.23]],ink,.05);
    }
  }
  if(level.riverBank){
    const e=d.entrances[0],y=(e.opening[0][1]+e.opening[1][1])/2;
    const x=center(y),half=radius(y)+2.1;
    ctx.translate(x,y);
    for(let i=0,n=Math.ceil(half*4);i<n;i++){
      const u=-half+i*2*half/n,v=u+2*half/n;
      line([[u,-1.35],[v,-1.35],[v,1.35],[u,1.35]],p.ink,.054,mono?p.floor:i%3?'#c7a675':'#d4b785');
      line([[u+.14,-.94],[u+.21,.64]],p.ink,.028);
    }
    for(const side of [-1,1]){
      line([[-half,side*1.23],[half,side*1.23]],p.ink,.15);
      for(const u of [-half,0,half]){
        ctx.beginPath();ctx.arc(u,side*1.23,.17,0,Math.PI*2);
        ctx.fillStyle=p.floor;ctx.fill();ctx.lineWidth=.08;ctx.stroke();
      }
    }
  }
  ctx.restore();
}
