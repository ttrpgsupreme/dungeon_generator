import {darknessFor,visibility} from '../core/lighting.js';

// Derived fixtures belong to the light, so moving or removing one never
// leaves a stray prop behind. Furnished sources already have their own art.
export function drawFixtures(ctx,lights,p,mono){
  for(const {x,y,color,fixture:{symbol,mount}} of lights){
    if(!symbol)continue;
    ctx.save();ctx.translate(x,y);ctx.scale(.026,.026);
    ctx.lineJoin='round';ctx.lineCap='round';
    const ink=p.ink,paper=p.floor,tint=mono?paper:color;
    const path=(d,fill,width=1.65,stroke=ink)=>{
      const shape=new Path2D(d);
      if(fill){ctx.fillStyle=fill;ctx.fill(shape);}
      ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(shape);
    };
    const disc=(u,v,r,fill,width=1.55)=>{
      ctx.beginPath();ctx.arc(u,v,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
      ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.stroke();
    };
    if(p.illustrated&&['torch','lantern','candle'].includes(symbol)){
      disc(0,0,12,mono?p.faint:'#96673c',1.4);
      disc(0,0,10,mono?p.floor:'#e1b566',1);
      for(const side of [-1,1])disc(10*side,0,1,paper,.7);
    }
    const flame=()=> {
      path('M-6 3Q-9 -1 -5 -7L-4 -3Q0 -7 -1 -13Q6 -8 5 -3L8 -5Q10 1 5 5Q0 9 -6 3Z',tint);
      path('M-2 3Q-4 0 1 -5Q1 -1 4 1Q3 6 -2 3Z',paper,1);
    };
    if(mount){
      ctx.save();ctx.rotate(Math.atan2(mount.y-y,mount.x-x));
      const length=Math.hypot(mount.y-y,mount.x-x)/.026;
      ctx.scale(length/19,1);
      path('M1 -2H16V-5H19V5H16V2H1Z',paper,2);
      ctx.restore();
    }
    switch(symbol){
      case 'torch':
        disc(0,1,8,ink);disc(0,1,6,paper);flame();break;
      case 'lantern':
        disc(0,-8,3,paper);
        path('M-8 -6L-4 -9H4L8 -6V7L4 10H-4L-8 7Z',tint,2);
        path('M-8 -5H8M-8 6H8M-4 -5V6M4 -5V6M-1 2L1 -2',null,1.5);
        break;
      case 'candle':
        disc(0,0,11,paper);
        for(const [a,b] of [[-5,3],[5,3],[0,-4]]){
          disc(a,b,3.7,tint);path('M'+a+' '+b+'l1 -2',null,1.6);
        }
        break;
      case 'hearth':
        disc(0,0,13,paper);disc(0,0,10,ink);
        path('M-8 5L6 -4L8 -1L-6 8ZM-7 -2L7 5L5 8L-9 1Z',paper,1);
        flame();break;
      case 'spores':
        for(const [u,v,r] of [[4,-5,6],[-6,1,7],[5,6,5]]){
          disc(u,v,r,tint);
          disc(u-2,v-1,1,paper,.9);disc(u+1,v+2,.8,paper,.8);
          path('M'+(u+2)+' '+(v-3)+'l1 1',null,1);
        }
        break;
      case 'frost':
        path('M-5 8L-13 -5L-6 -4L-2 0L0 -13L6 -6L5 2L13 -4L9 8L0 11Z',tint);
        path('M-13 -5L0 11L0 -13M-2 0L0 11L5 2M13 -4L0 11',null,1.1);
        break;
      case 'arcane':
        disc(0,0,11,paper);path('M0 -13L9 0L0 13L-9 0Z',tint);
        path('M-9 0H9M0 -13L-3 0L0 13L3 0Z',paper,1);break;
      case 'ghost':
        path('M-5 7C-15 -2 -2 -4 -4 -12Q2 -9 0 -3Q8 -7 6 -13C15 -4 3 1 7 6Q5 11 -1 9L-7 13L-4 8Z',tint);
        path('M-2 6Q-6 2 3 -3Q1 0 3 4Q3 7 -2 6Z',paper,1.1);
        path('M-11 3Q-15 -3 -9 -8M10 7Q9 3 13 -1',null,1.2);
        break;
      case 'wisp':
        path('M-10 7Q-15 -2 -5 -6Q-2 -7 -2 -13Q3 -9 0 -5C12 -7 10 8 0 7Q-7 6 -10 12Z',tint);
        disc(0,1,3.8,paper,1.1);
        path('M7 -10V-4M4 -7H10M11 4L13 1M-11 -6L-9 -8',null,1.35);
        break;
    }
    ctx.restore();
  }
}

export function illuminate(ctx,d,index,walls,gm,sources){
  const level=d.levels[index],w=level.width+4,h=level.height+4;
  const mask=document.createElement('canvas'),scale=Math.min(18,Math.floor(2400/Math.max(w,h)));
  mask.width=w*scale;mask.height=h*scale;
  const brush=mask.getContext('2d');
  const darkness=darknessFor(level);
  const channels=(gm?[101,103,121]:[70,73,88]).map(v=>Math.round(darkness<=.78?
    255-(255-v)*darkness/.78:v*(1-darkness)/.22));
  brush.fillStyle='rgb('+channels.join(',')+')';brush.fillRect(0,0,mask.width,mask.height);
  brush.scale(scale,scale);brush.translate(2,2);brush.globalCompositeOperation='lighter';

  for(const l of sources){
    brush.beginPath();
    for(const p of visibility(l,walls))brush.lineTo(...p);
    brush.closePath();
    const wash=brush.createRadialGradient(l.x,l.y,0,l.x,l.y,l.dim/5);
    wash.addColorStop(0,'#ffffff');wash.addColorStop(l.bright/l.dim,l.color+'ca');wash.addColorStop(1,l.color+'00');
    brush.fillStyle=wash;brush.fill();
  }
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=1;
  ctx.drawImage(mask,-2,-2,w,h);
  ctx.globalCompositeOperation='screen';ctx.globalAlpha=.68*darkness;
  for(const l of sources){
    const glow=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,.85);
    glow.addColorStop(0,l.color);glow.addColorStop(1,l.color+'00');
    ctx.fillStyle=glow;ctx.fillRect(l.x-.85,l.y-.85,1.7,1.7);
  }
  ctx.restore();
}
