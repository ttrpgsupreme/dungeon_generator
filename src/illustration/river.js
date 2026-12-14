import {drawBridges} from './bridges.js';
import {rng} from '../core/random.js';

import {riverCourse} from '../core/crossings.js';
export {riverCourse};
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
  if(level.riverBank)drawBridges(ctx,d,level,riverCourse(d,level),p,mono);
  ctx.restore();
}
