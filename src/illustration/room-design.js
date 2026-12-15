import {fitOak,oakDimensions,variantFor} from '../content/furniture-library.js';
import {symbol} from './symbols.js';
import {dimensions,footprint} from '../core/footprint.js';
import {objects} from '../content/composition.js';
import {PALETTES} from '../content/themes.js';

export function underlay(ctx,o,p,room){
  const art=o.dressing;
  if(!o.platform&&!art?.rug&&!art?.wear)return;
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
  const [w,h]=dimensions(o);
  const cloth=art?.rich?'#78435c':'#965744';
  function panel(x,y,w,h,colour,weight=.04){
    ctx.fillStyle=colour;ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=p.ink;ctx.lineWidth=weight;ctx.strokeRect(x,y,w,h);
  }
  if(art?.rug||o.platform){
    ctx.globalAlpha=.82;
    const mono=p.ink===PALETTES.ink.ink;
    let length=h+.18;
    if(o.platform){
      const r=o.rotation*Math.PI/180;
      const tiles=new Set(room.cells.map(String));
      length=.9;
      for(let i=1;i<Math.max(room.w,room.h);i++){
        const x=Math.floor(o.x-Math.sin(r)*i),y=Math.floor(o.y+Math.cos(r)*i);
        if(!tiles.has(x+','+y))break;
        length++;
      }
    }
    panel(-w*.59,-h*.49,w*1.18,length,mono?p.faint:cloth);
    ctx.strokeStyle=mono?p.ink:'#efd39e';ctx.lineWidth=.034;
    ctx.strokeRect(-w*.48,-h*.4,w*.96,length-.18);
    if(['steps','dais'].includes(o.platform)){
      panel(-.74,-.47,1.48,1.1,p.floor);
      for(let i=0;i<(o.platform==='steps'?3:1);i++)
        panel(-.74-i*.09,.63+i*.19,1.48+i*.18,.19,p.floor);
    }
  }
  if(art?.wear){
    ctx.fillStyle=p.ink;
    for(let i=0;i<15;i++){
      ctx.globalAlpha=art.wear==='scraps'?.48:.14;
      const x=Math.sin(i*13)*w*.51,y=.3+Math.cos(i*4)*.25;
      ctx.fillRect(x,y,art.wear==='scraps'?.11:.055,.038);
    }
  }
  ctx.restore();
}

export function surface(ctx,o,set,p){
  if(o.top?.length){
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
    for(const child of o.top){
      ctx.save();ctx.translate(child.u,child.v);ctx.rotate(child.rotation*Math.PI/180);
      if(set==='oak')fitOak(ctx,child.type,child.size);else ctx.scale(child.size,child.size);
      symbol(ctx,child.type,set==='original'?'atlas':set,p,child.variant);
      ctx.restore();
    }
    ctx.restore();return;
  }
  const art=o.dressing;
  if(!art?.prop||!objects.get(o.type)?.surface.includes(art.prop))return;
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
  const [w,h]=dimensions(o),size=Math.min(.49,w*.41,h*.49);
  for(const [i,type] of [art.prop,art.extra].entries()){
    if(!type||!objects.get(o.type).surface.includes(type))continue;
    ctx.save();
    ctx.translate(w*.19*(art.side===1?1:-1)*(i?-1:1),0);ctx.rotate(.13*(art.side===1?1:-1));
    if(set==='oak')fitOak(ctx,type,size);else ctx.scale(size,size);
    symbol(ctx,type,set==='original'?'atlas':set,p,art.variant??0);
    ctx.restore();
  }
  ctx.restore();
}

// The inspector and the gallery share a room-scale view of the actual solution.
export function drawDesign(canvas,r,solution,space,debug={},palette='parchment',set='illustrated'){
  const ctx=canvas.getContext('2d'),p={...(PALETTES[palette]??PALETTES.parchment),illustrated:set==='illustrated'};
  const unit=Math.min(canvas.width/(r.w+1),canvas.height/(r.h+1));
  const x=(canvas.width-unit*r.w)/2,y=(canvas.height-unit*r.h)/2;
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=p.paper;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(unit,0,0,unit,x-r.x*unit,y-r.y*unit);
  ctx.lineJoin='round';ctx.lineCap='round';
  const mask=new Path2D();
  for(const t of space.cells)mask.rect(t.x,t.y,1,1);
  ctx.fillStyle=p.floor;ctx.fill(mask);
  ctx.save();ctx.clip(mask);
  for(const t of space.cells){
    if(debug.zones&&solution.zones){
      const costs=solution.zones.map(z=>Math.hypot(z.u-t.u,z.v-t.v));
      ctx.fillStyle=['#97495650','#35847450','#c5913450','#455e9850','#80499050'][costs.indexOf(Math.min(...costs))];
      ctx.fillRect(t.x,t.y,1,1);
    }
    if(debug.routes&&(space.reserved.has(t.id)||solution.aisle?.includes(t.id))){
      ctx.fillStyle='#12816e61';ctx.fillRect(t.x,t.y,1,1);
    }
  }
  for(const o of solution.assets)underlay(ctx,o,p,r);
  for(const o of solution.assets){
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
    if(o.tucked)ctx.translate(0,.18);
    const [w,h]=dimensions(o);
    if(set==='oak'&&!o.width)ctx.scale(...oakDimensions(o));else ctx.scale(w*.9,h*.9);
    symbol(ctx,o.type,set,p,set==='oak'?variantFor(o,r,{}):o.variant??0,{purpose:r.purpose,rotation:o.rotation,aspect:w/h});
    ctx.restore();surface(ctx,o,set,p);
    if(debug.footprints)for(const [i,j] of footprint(o)){
      ctx.strokeStyle='#b64d2d';ctx.lineWidth=.045;ctx.strokeRect(i+.05,j+.05,.9,.9);
    }
  }
  if(debug.fronts)for(const group of solution.fronts??[])for(const k of group){
    const t=space.floor.get(k);
    ctx.fillStyle='#264594';ctx.fillRect(t.x+.4,t.y+.4,.2,.2);
  }
  ctx.restore();
  for(const t of space.cells){
    for(const side of t.walls){
      ctx.save();ctx.translate(t.x+.5,t.y+.5);ctx.rotate(side*Math.PI/2);
      ctx.strokeStyle=space.doors.includes(t)?'#bb863b':t.window?'#5f929c':p.ink;
      ctx.lineWidth=.12;ctx.beginPath();ctx.moveTo(-.5,-.5);ctx.lineTo(.5,-.5);ctx.stroke();ctx.restore();
    }
    if(debug.anchors&&t.walls.length){
      ctx.fillStyle=t.walls.length>1?'#973d30':'#44342c';ctx.fillRect(t.x+.04,t.y+.04,.13,.13);
    }
  }
  return (u,v)=>[Math.floor((u*canvas.width-x)/unit),Math.floor((v*canvas.height-y)/unit)];
}

