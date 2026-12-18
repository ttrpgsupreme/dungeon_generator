import {basinRadius,sewerRuns} from '../core/sewer.js';
import {rng,key} from '../core/random.js';

// Paint the whole network one layer at a time. Channels merge at bends
// and confluences without a bank cutting across the neighbouring stream.
export function drawSewer(c,d,level,p,mono){
  const rand=rng(d.seed+'/collectors/'+level.index);
  const runs=sewerRuns(d,level.index),rooms=d.rooms.filter(r=>r.level===level.index);
  const basins=rooms.filter(basinRadius);
  const occupied=new Set(rooms.flatMap(r=>r.cells.map(q=>key(...q))));
  const ink=p.ink,lip=mono?p.floor:'#c6b891',edge=mono?p.faint:'#857d64';
  const deep=mono?p.faint:'#294846',water=mono?p.floor:'#56796a',foam=mono?ink:'#c1d5a3';
  const paths=new Map(),directions=new Map(),samples=new Map();
  c.save();c.lineJoin='round';c.lineCap='round';
  function stroke(path,color,width){c.lineWidth=width;c.strokeStyle=color;c.stroke(path);}
  for(const {path,width} of runs){
    const w=width>=5?2.18:width===4?1.56:.9;
    if(!paths.has(w))paths.set(w,new Path2D());
    const route=paths.get(w);
    for(const [i,[x,y]] of path.entries()){
      if(!i)route.moveTo(x+.5,y+.5);else route.lineTo(x+.5,y+.5);
      const id=key(x,y);
      if(!directions.has(id))directions.set(id,new Set());
      for(const q of [path[i-1],path[i+1]])if(q)directions.get(id).add(key(...q));
      samples.set(id,{x,y,w});
    }
  }
  c.globalAlpha=.26;
  for(const [w,path] of paths)stroke(path,mono?p.faint:'#62715b',w+2.8);
  c.globalAlpha=1;
  for(const [extra,color] of [[.88,ink],[.74,lip],[.43,edge],[.23,ink],[.09,deep],[-.16,water]]){
    for(const [w,path] of paths)stroke(path,color,w+extra);
    for(const r of basins){
      c.fillStyle=color;c.beginPath();c.arc(r.cx+.5,r.cy+.5,basinRadius(r)+extra/2,0,Math.PI*2);c.fill();
    }
  }
  function line(x,y,u,v,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  const crossed=[];
  for(const [id,{x,y,w}] of samples){
    const nears=directions.get(id);
    const horizontal=nears.has(key(x-1,y))&&nears.has(key(x+1,y));
    const vertical=nears.has(key(x,y-1))&&nears.has(key(x,y+1));
    c.save();c.translate(x+.5,y+.5);if(vertical)c.rotate(Math.PI/2);
    c.globalAlpha=.46;
    for(let i=0;i<3;i++){
      const u=rand()*.86-.48,v=(rand()-.5)*(w-.34);
      line(u,v,u+rand()*.34+.08,v+.028,rand()<.56?foam:deep,.024+rand()*.04);
    }
    c.globalAlpha=1;
    if(nears.size===2&&(horizontal||vertical)&&!basins.some(r=>Math.hypot(x-r.cx,y-r.cy)<basinRadius(r)+.6)){
      for(const side of [-1,1]){
        line(0,side*(w/2+.12),0,side*(w/2+.41),ink,.04);
        if(rand()<.24)line(-.36,side*(w/2-.07),-.12,side*(w/2-.09),foam,.041);
      }
      const clear=[-2,-1,1,2].every(i=>{
        const k=key(x+(horizontal?i:0),y+(vertical?i:0));
        return !occupied.has(k)&&directions.get(k)?.size===2;
      });
      if(clear&&!occupied.has(id)&&w>2&&crossed.every(([u,v])=>Math.hypot(u-x,v-y)>10)){
        crossed.push([x,y]);
        const h=w/2+.55;
        const wood=rand()<.72;
        c.fillStyle=ink;c.fillRect(-.66,-h,1.32,h*2);
        if(wood)for(let j=0;j<5;j++){
          const u=-.61+j*.25;
          c.fillStyle=mono?p.floor:j%2?'#b48051':'#c69662';c.fillRect(u,-h+.05,.21,h*2-.1);
          line(u+.07,-.76,u+.09,rand(),ink,.021);
          for(const s of [-1,1])line(u+.09,s*(h-.21),u+.115,s*(h-.21),ink,.056);
        }
        else for(let j=-3;j<=3;j++)line(j*.18,-h+.08,j*.18,h-.08,mono?p.floor:'#8b988a',.085);
        for(const s of [-1,1])line(s*.63,-h,s*.63,h,ink,.09);
      }
    }
    c.restore();
  }
  for(const r of basins){
    const radius=basinRadius(r);
    c.save();c.translate(r.cx+.5,r.cy+.5);
    for(let j=0;j<55;j++){
      const a=rand()*Math.PI*2,dist=.6+rand()*(radius-.56);
      c.globalAlpha=.16+rand()*.42;c.beginPath();c.arc(0,0,dist,a,a+.08+rand()*.54);
      c.strokeStyle=j%3?foam:deep;c.lineWidth=.025+rand()*.055;c.stroke();
    }
    c.globalAlpha=1;
    if(radius>2){
      for(let j=0;j<32;j++){
        const a=j*Math.PI/16;
        c.rotate(Math.PI/16);
        const reach=radius+.35;
        if(samples.has(key(Math.round(r.cx+Math.cos(a+Math.PI/16)*reach),Math.round(r.cy+Math.sin(a+Math.PI/16)*reach))))continue;
        line(radius+.13,0,radius+.4,0,ink,.038);
      }
    }
    c.restore();
  }
  c.restore();
}
