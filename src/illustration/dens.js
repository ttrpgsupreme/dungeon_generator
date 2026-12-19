import {rng} from '../core/random.js';

// Draw in the ground clip. Nothing here reveals secret passages or blocks play.
export function denFloor(ctx,d,level,rooms,p,mono){
  const theme=d.settings.theme;
  if(!['wolf','spider','troll','dragon','basilisk','ghoul','kobold'].includes(theme))return;
  ctx.save();
  ctx.lineJoin=ctx.lineCap='round';
  function line(points,colour,width,opacity){
    ctx.globalAlpha=opacity;ctx.strokeStyle=mono?p.ink:colour;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const pt of points.slice(1))ctx.lineTo(...pt);
    ctx.stroke();
  }
  function dot(x,y,w,h,colour,opacity){
    ctx.globalAlpha=opacity;ctx.fillStyle=mono?p.ink:colour;
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
  }
  for(const r of rooms){
    const random=rng(d.seed+'/skin/'+r.id);
    ctx.save();ctx.translate(r.cx+.5,r.cy+.5);
    if(theme==='spider'){
      const n=11;
      const rays=Array.from({length:n},(_,i)=>{
        const a=(i+random()*.45)*2*Math.PI/n;
        return [Math.cos(a)*r.w*.55,Math.sin(a)*r.h*.55];
      });
      for(const [i,[x,y]] of rays.entries()){
        const [a,b]=rays[(i+1)%n];
        line([[x,y],[x*.57+.23,y*.58],[x*.25,y*.25]],'#fffaed',.047,.54);
        for(const t of [.36,.53,.71,.9]){
          const arc=[[x*t,y*t],[(x+a)*.44*t,(y+b)*.44*t],[a*t,b*t]];
          line(arc,'#514052',.087,.15);line(arc,'#fffaed',.046,.65);
        }
      }
    }else if(theme==='ghoul'){
      for(const sign of [-1,1])for(let y=-Math.floor(r.h/2)+1;y<r.h/2;y+=2){
        const x=sign*(r.w*.24);
        line([[x,y],[x+sign*1.65,y]],'#453d46',.94,.32);
        line([[x,y],[x+sign*1.65,y]],'#beb19e',.76,.63);
        line([[x+sign*.33,y-.22],[x+sign*.33,y+.22]],p.ink,.07,.6);
      }
    }else if(theme==='troll'){
      for(let i=0;i<9;i++)dot((random()-.5)*r.w*.48,(random()-.5)*2,r.w*.21,.42+random(),'#486e5d',.18);
    }
    ctx.restore();
  }
  const runs=theme==='kobold'&&!level?[...d.connections,...d.entrances.slice(0,1)]:d.connections;
  for(const c of runs){
    if(c.level!==level||!c.path||c.kind==='secret')continue;
    const random=rng(d.seed+'/run/'+c.id);
    const path=c.path.map(([x,y])=>[x+.5,y+.5]);
    if(theme==='troll'){
      const run=path.map(([x,y],i)=>{
        const nearby=path.slice(Math.max(0,i-2),i+3);
        const mean=k=>nearby.reduce((sum,pt)=>sum+pt[k],0)/nearby.length;
        return [x*.54+mean(0)*.46+.17*Math.sin(i*.7),y*.54+mean(1)*.46+.24*Math.cos(i*.54)];
      });
      line(run,'#59472e',1.53,.29);line(run,'#325f59',1.12,.56);line(run,'#94b999',.75,.45);
    }
    if(theme==='wolf')line(path,'#855329',1.13,.18);
    if(theme==='ghoul')line(path,'#594851',.64,.21);
    for(let i=2;i<path.length-(c.opening?0:2);i++){
      const [x,y]=path[i], [a,b]=path[i+1]??[2*x-path[i-1][0],2*y-path[i-1][1]];
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b-y,a-x));
      if(theme==='kobold'&&(c.required||c.opening)){
        line([[0,-.43],[0,.43]],'#563523',.17,.76);
        for(const s of [-.26,.26]){
          line([[-.55,s],[.55,s]],'#302821',.096,.84);
          line([[-.55,s],[.55,s]],'#f5daaf',.031,.83);
        }
      }else if(theme==='wolf'&&random()<.76){
        ctx.translate(random()*.34,i%2?.2:-.2);
        dot(0,0,.088,.1,p.ink,.55);
        for(const t of [-1,0,1])dot(t?.11:.15,t*.091,.041,.036,p.ink,.6);
      }else if(theme==='dragon'&&random()<.42){
        const s=random()<.5?-1:1;
        const crack=[[-.55,s*.6],[.16,s],[.1,s*1.4],[.65,s*1.82]];
        line(crack,'#5f2824',.44,.23);line(crack,'#762820',.18,.85);
        if(!mono)line(crack,'#ffb541',.079,.96);
      }else if(theme==='troll'&&random()<.45){
        line([[-.25,.1],[0,.15],[.17,.12]],'#dbdfb1',.06,.56);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
