import {fitOak,oakDimensions,variantFor} from '../content/furniture-library.js';
import {symbol} from './symbols.js';
import {dimensions,footprint} from '../core/footprint.js';
import {objects} from '../content/composition.js';
import {PALETTES} from '../content/themes.js';
import {fixtures} from '../content/fixtures.js';
import {stableBedding} from './stable.js';
import {furRugs} from '../content/inn-goods.js';

export function underlay(ctx,o,p,room){
  const art=o.dressing;
  if(o.zone==='Bar'&&!o.freeform){
    const [w,h]=dimensions(o);
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
    ctx.fillStyle=p.ink;ctx.fillRect(-w/2-.02,-h/2-.02,w+.04,h+.04);
    ctx.fillStyle=p.ink===PALETTES.ink.ink?p.floor:'#95603e';
    ctx.fillRect(-w/2,-h/2+.045,w,h-.09);
    ctx.restore();
  }
  if(!o.freeform&&['Supper','Bar','Bar seating','House specialty','Market stall','Caravan','Encampment','Teamsters'].includes(o.zone)){
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
    const stage=o.type==='minstrel',market=['ridgepole','packcart','marketawning'].includes(o.type);
    const [w,h]=dimensions(o);
    const shadow=ctx.createRadialGradient(0,0,.08,0,0,1);
    shadow.addColorStop(0,'#321a1075');shadow.addColorStop(.52,'#45251726');shadow.addColorStop(1,'#23110600');
    ctx.save();ctx.translate(.055,.09);ctx.scale(w*(market?1.2:.9),h*(market?1.75:1.02));
    ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    if(stage){
      ctx.fillStyle=p.ink;ctx.fillRect(-1.45,-.72,2.9,1.6);
      for(let i=0;i<10;i++){
        ctx.fillStyle=p.ink===PALETTES.ink.ink?p.floor:i%2?'#ab754b':'#c48d59';
        ctx.fillRect(-1.4+i*.28,-.68,.265,1.5);
      }
      ctx.fillStyle=p.ink;ctx.fillRect(-1.4,.68,2.8,.04);
    }
    ctx.restore();
  }
  const hot=['firebox','mouldbench','quenchvat','forge','anvil'].includes(o.type);
  const mat=['bed','canopybed','memorial'].includes(o.type)&&!art?.rug;
  if((hot||mat)&&!o.freeform){
    const mono=p.ink===PALETTES.ink.ink;
    const [w,h]=dimensions(o);
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
    if(hot){
      const wash=ctx.createRadialGradient(0,.24,.15,0,.24,1.48);
      wash.addColorStop(0,mono?'#22222252':o.type==='quenchvat'?'#35666370':'#542c1d85');
      wash.addColorStop(1,'#00000000');ctx.fillStyle=wash;
      ctx.scale(w*.42+.5,1);ctx.fillRect(-1.5,-1.3,3,3.05);
      ctx.fillStyle=p.ink;ctx.globalAlpha=.28;
      for(let i=1;i<=25;i++){
        const a=i*2.4+(o.variant??0),d=.4+i*.032;
        ctx.fillRect(Math.sin(a)*d,Math.cos(a)*d+.23,.05+i%3*.035,.045);
      }
    }else{
      const shrine=o.type==='memorial',width=shrine?w*.86:.85;
      ctx.translate(0,h*.5-.14);
      ctx.globalAlpha=.78;ctx.fillStyle=mono?p.faint:shrine?'#874037':['#8a5940','#43696b','#856335'][o.variant??0];
      ctx.fillRect(-width/2,-.2,width,.84);
      ctx.strokeStyle=mono?p.ink:'#efd3a1';ctx.lineWidth=.032;ctx.strokeRect(-width/2+.075,-.13,width-.15,.69);
      for(let i=0;i<10;i++){
        const x=width*((i+.5)/10-.5);
        ctx.beginPath();ctx.moveTo(x,.64);ctx.lineTo(x,.73);ctx.stroke();
      }
    }
    ctx.restore();
  }
  if(o.zone==='Storage bay'&&!o.freeform){
    const ink=p.ink,mono=ink===PALETTES.ink.ink;
    ctx.save();ctx.translate(o.x,o.y);
    ctx.fillStyle=ink;ctx.globalAlpha=.22;ctx.fillRect(-.47,-.42,1,1);
    ctx.globalAlpha=.86;ctx.fillRect(-.495,-.495,.99,.99);
    for(let i=0;i<5;i++){
      const y=-.46+i*.19;
      ctx.fillStyle=mono?p.floor:i%2?'#b78c61':'#cca278';
      ctx.fillRect(-.47,y,.94,.165);
      ctx.fillStyle=ink;
      for(const x of [-.43,.4])ctx.fillRect(x,y+.065,.036,.036);
    }
    ctx.globalAlpha=.32;ctx.beginPath();ctx.ellipse(.04,.05,.46,.43,0,0,2*Math.PI);ctx.fill();
    ctx.restore();
  }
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
      if(o.storage){
        ctx.save();ctx.globalAlpha=.34;ctx.fillStyle=p.ink;
        ctx.beginPath();ctx.ellipse(.045,.075,child.size*.54,child.size*.48,0,0,Math.PI*2);ctx.fill();ctx.restore();
      }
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
  if(r.purpose==='Stables')stableBedding(ctx,r,p,palette==='ink');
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
  for(const o of solution.assets.slice().sort((a,b)=>Number(furRugs.includes(b.type))-Number(furRugs.includes(a.type)))){
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rotation*Math.PI/180);
    if(o.tucked)ctx.translate(0,o.zone==='Supper'?.26:.09);
    const [w,h]=dimensions(o);
    if((set==='oak'||Object.hasOwn(fixtures,o.type))&&!o.width)ctx.scale(...oakDimensions(o));else ctx.scale(w*.9,h*.9);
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

