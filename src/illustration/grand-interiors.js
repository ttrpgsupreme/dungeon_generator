import {grandFinish} from '../content/grand-finishes.js';

// Inlays are part of the pavement. Clip them to the surviving cells after edits.
export function grandFloors(ctx,d,rooms,palette,mono){
  for(const r of rooms){
    const theme=r.siteTheme??d.settings.theme;
    if(theme!=='palace'&&theme!=='temple')continue;
    const {accent,tint}=grandFinish({...d.settings,theme});
    const ink=mono?palette.ink:accent,gold=mono?palette.floor:'#ffdc8b';
    const mask=new Path2D();
    for(const [x,y] of r.cells)mask.rect(x,y,1,1);
    ctx.save();ctx.clip(mask);
    ctx.translate(r.cx+.5,r.cy+.5);
    const a=r.w/2,b=r.h/2,size=Math.min(a,b);
    const frame=(inset,color,width)=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;
      ctx.strokeRect(inset-a,inset-b,2*(a-inset),2*(b-inset));
    };
    const circle=(radius,color,width)=>{
      ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    };
    const medallion=radius=>{
      circle(radius,ink,.16);circle(radius-.16,gold,.07);
      circle(radius*.45,ink,.09);
      for(let i=0;i<16;i++){
        ctx.rotate(Math.PI/8);
        ctx.beginPath();ctx.moveTo(radius*.28,0);
        ctx.lineTo(radius*.54,-radius*.085);ctx.lineTo(radius*(i%2?.7:.86),0);
        ctx.lineTo(radius*.54,radius*.085);ctx.closePath();
        ctx.fillStyle=i%2?gold:ink;ctx.fill();
      }
    };
    if(!mono){
      ctx.globalAlpha=.34;ctx.fillStyle=tint;ctx.fillRect(-a,-b,r.w,r.h);
    }
    ctx.globalAlpha=mono?.29:.62;
    const landmark=r.extraFeatures?.some(f=>f.motif);
    if(r.purpose==='Private Garden'){
      for(const x of [-1,1])for(const y of [-1,1]){
        ctx.save();ctx.scale(x,y);
        ctx.fillStyle=mono?ink:'#577148';ctx.strokeStyle=mono?ink:'#344b32';ctx.lineWidth=.18;
        ctx.fillRect(.85,.85,a-1.5,b-1.5);ctx.strokeRect(.85,.85,a-1.5,b-1.5);
        ctx.translate(a/2+.1,b/2+.1);medallion(size*.26);ctx.restore();
      }
    }else if(/^(Reception Hall|Throne Hall|Banquet Hall|Royal Suite|Music Room|Chapel)$/.test(r.purpose)){
      frame(.56,ink,.19);frame(.75,gold,.09);frame(.91,ink,.05);
      if(landmark){ctx.restore();continue;}
      if(/^(Reception|Throne|Banquet)/.test(r.purpose)){
        const width=Math.min(1.6,b*.37);
        ctx.fillStyle=ink;ctx.fillRect(-a,-width,r.w,2*width);
        ctx.fillStyle=gold;
        for(const sign of [-1,1]){
          ctx.fillRect(-a,sign*(width-.22)-.04,r.w,.08);
          for(let x=-a+.5;x<a;x+=.5){
            ctx.save();ctx.translate(x,sign*(width-.4));ctx.rotate(Math.PI/4);
            ctx.fillRect(-.065,-.065,.13,.13);ctx.restore();
          }
        }
        circle(width*.57,gold,.08);
      }else medallion(size*.58);
    }else if(/^(Pilgrim Hall|Processional Hall|Inner Sanctum|Oracle Chamber|Offering Room)$/.test(r.purpose)){
      if(r.structure!=='rotunda'){frame(.58,ink,.16);frame(.8,ink,.05);}
      if(!landmark)medallion(size*.72);
    }else if(r.purpose==='Purification Baths'||(d.levels[r.level].planForm==='Water gardens'&&r.purpose==='Cloister')){
      frame(.65,ink,.15);frame(1.1,mono?ink:'#338996',.68);frame(1.5,gold,.09);
    }
    ctx.restore();
  }
}
