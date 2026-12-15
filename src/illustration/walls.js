import {paintedWalls,paintedWall} from './finishes.js';
// Wall finishes are ink treatments only. The underlying contour never moves.
export const WALLS={
  match:'Match location',...paintedWalls,ashlar:'Cut stone',cyclopean:'Granite blocks',brick:'Brickwork',
  timber:'Post and beam',rock:'Raw rock',rubble:'Rubble masonry',
  fieldstone:'Dry stone',stockade:'Log stockade',knot:'Dwarven braid',
  basalt:'Basalt columns',roots:'Twisted roots',engraved:'Engraved ink'
};
export const finishFor=settings=>Object.hasOwn(WALLS,settings.wallStyle)?settings.wallStyle:'match';

const pitch={fieldstone:.58,stockade:.34,knot:.94,basalt:.56,roots:1.45,engraved:.19};

export function detailedWall(ctx,s,material,p,random){
  if(paintedWall(ctx,s,material,p,random))return true;
  if(!Object.hasOwn(pitch,material))return false;
  const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],len=Math.hypot(dx,dy);
  const count=Math.max(1,Math.round(len/pitch[material])),step=len/count;
  ctx.save();ctx.translate(...s.a);ctx.rotate(Math.atan2(dy,dx));ctx.lineJoin='round';ctx.lineCap='round';
  const line=(points,w=.04,c=p.ink,fill)=>{
    ctx.beginPath();for(const v of points)ctx.lineTo(...v);
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
  };
  const disc=(x,y,r,fill)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
    ctx.lineWidth=.045;ctx.strokeStyle=p.ink;ctx.stroke();
  };
  for(let i=0;i<count;i++){
    const x=i*step,b=x+step,m=(x+b)/2;
    if(material==='fieldstone'){
      for(const sign of [-1,1]){
        const seam=x+step*(sign===1 ? .35 : .68),h=sign*(.17+.085*random());
        for(const [l,r] of [[x,seam],[seam,b]]){
          const k=(r-l)*.18;
          line([[l,.4*h],[l+k,.04*h],[r-k,0],[r,.55*h],[r-k,h],[l+k,h]],.032,p.ink,random()<.28?p.faint:p.paper);
        }
      }
    }else if(material==='stockade'){
      const radius=Math.min(.19,step*.53);
      disc(m,0,radius,p.paper);
      disc(m+.015,-.012,radius*.51,p.floor);
      line([[m,-.02],[m+radius*.8,radius*.49]],.025);
      if(i%4===0)line([[m-.04,-.21],[m+.04,-.21],[m+.04,.21],[m-.04,.21]],.037,p.ink,p.faint);
    }else if(material==='basalt'){
      const h=.23+random()*.11,w=step*.24;
      const pts=[[x,0],[x+w,-h],[b-w,-h],[b,0],[b-w,h],[x+w,h]];
      line(pts,.045,p.ink,p.faint);
      line([pts[0],pts[1],pts[2],pts[3],[m,.08]],.024,p.ink,p.paper);
      line([[m,.08],pts[4]],.028);
    }else if(material==='knot'){
      const a=x+step*.25,c=b-step*.25;
      for(const side of [-1,1]){
        line([[x,side*.19],[b,side*.19]],.08);
        line([[x,side*.19],[b,side*.19]],.031,p.paper);
        const strand=[[x,0],[a,side*.115],[c,-side*.115],[b,0]];
        line(strand,.12);line(strand,.057,p.floor);
      }
      if(step>.45)disc(m,0,.067,p.paper);
    }else if(material==='roots'){
      for(const sign of [-1,1]){
        const strand=Array.from({length:17},(_,j)=>[x+step*j/16,sign*.127*Math.sin(j*Math.PI/8)]);
        line(strand,.19);line(strand,.1,sign===1?p.faint:p.paper);
        if(step>.7){
          const u=m+sign*step*.22;
          line([[m,0],[u,sign*.26],[u+sign*.18,sign*.34]],.043);
          line([[u,sign*.26],[u-sign*.12,sign*.34],[u-sign*.14,sign*.23]],.026,p.ink,p.faint);
        }
      }
    }else{
      line([[x,-.16],[b,-.16]],.075);
      line([[x,.16],[b,.16]],.075);
      line([[x,-.117],[b,.117]],.039,p.floor);
    }
  }
  ctx.restore();return true;
}
