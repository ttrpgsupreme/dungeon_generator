import {landmarks} from '../content/settlement.js';
import {stairPlan} from '../core/stairs.js';
import {key} from '../core/random.js';
import {curiositySite} from './curiosity-site.js';

export function roomKeys(dungeon,level,lights){
  const stairs=stairPlan(dungeon);
  return dungeon.rooms.filter(r=>r.level===level).map(room=>{
    const cells=new Set(room.cells.map(p=>key(...p)));
    const xs=room.cells.map(p=>p[0]),ys=room.cells.map(p=>p[1]);
    const midX=(Math.min(...xs)+Math.max(...xs)+1)/2;
    const midY=(Math.min(...ys)+Math.max(...ys)+1)/2;
    let x=room.cx+.5,y=room.cy+.5;
    // Even-sided rooms have a centre between squares. Reject centres that
    // land on a wall or in the hollow of a joined or concave floor plan.
    const clear=[-.65,0,.65].every(dx=>[-.65,0,.65].every(dy=>
      cells.has(key(Math.floor(midX+dx),Math.floor(midY+dy)))));
    if(clear&&!stairs.has(room.id)){x=midX;y=midY;}
    // Score against the entire badge, including the second tile of
    // long props. Keep a stair key away from the threshold and its lock.
    const stair=stairs.has(room.id);
    const blocked=[];
    for(const a of room.assets??[]){
      const wide=!!a.vertical!==(a.rotation%180===0);
      for(const t of a.span===2?[-.5,.5]:[0])
        blocked.push([a.x+(wide?t:0),a.y+(wide?0:t),.46]);
    }
    for(const c of [...dungeon.connections,...(dungeon.entrances??[])]){
      if(![c.a,c.b,c.roomId].includes(room.id))continue;
      for(const door of c.doors??[])blocked.push([(door.a[0]+door.b[0])/2,(door.a[1]+door.b[1])/2,.47]);
    }
    for(const s of stairs.get(room.id)??[])for(const [i,j] of s.cells)blocked.push([i+.5,j+.5,.6]);
    const curiosity=curiositySite(dungeon,room,lights);
    if(curiosity)blocked.push([curiosity.x,curiosity.y,curiosity.radius]);
    const landmark=landmarks[room.purpose];
    if(landmark)blocked.push([room.cx+.5,room.cy+.5,Math.min(3.35,room.w*.3,room.h*.3)]);
    const space=(u,v)=>{
      let radius=1.8;
      for(const [a,b,r] of blocked)radius=Math.min(radius,Math.hypot(u-a,v-b)-r);
      for(let i=Math.floor(u)-2;i<=Math.floor(u)+2;i++)for(let j=Math.floor(v)-2;j<=Math.floor(v)+2;j++){
        if(!cells.has(key(i,j)))radius=Math.min(radius,Math.hypot(Math.max(0,Math.abs(u-i-.5)-.5),Math.max(0,Math.abs(v-j-.5)-.5))-.17);
      }
      return radius;
    };
    if(stair||curiosity||landmark){
      let best=-Infinity,location;
      for(const [i,j] of room.cells){
        const u=i+.5,v=j+.5;
        const score=Math.min(1.1,space(u,v))-.095*Math.hypot(x-u,y-v);
        if(score>best){location=[u,v];best=score;}
      }
      [x,y]=location;
    }
    const limit=Math.max(.48,space(x,y));
    return {room,x,y,limit};
  });
}

// Measure the actual ink at a stable type size. Canvas "middle" centres the
// em box, which includes unused space below lining numerals.
const metrics=new Map();
export function drawRoomKey(ctx,room,x,y,radius,palette,selected){
  const text=String(room.number),ink=selected?'#74381d':palette.ink;
  ctx.save();
  ctx.translate(x,y);ctx.scale(radius/100,radius/100);
  ctx.beginPath();ctx.arc(0,0,97,0,Math.PI*2);
  ctx.fillStyle=ink;ctx.fill();
  ctx.lineWidth=10;ctx.strokeStyle=palette.floor;ctx.stroke();
  if(selected||ctx.getTransform().a*100>=17){
    ctx.beginPath();ctx.arc(0,0,84,0,Math.PI*2);
    ctx.strokeStyle=selected?'#f2c782':palette.paper;ctx.lineWidth=selected?5:3;ctx.stroke();
  }
  ctx.font='bold 120px Georgia, "Times New Roman", serif';
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  if(!metrics.has(text))metrics.set(text,ctx.measureText(text));
  const m=metrics.get(text);
  const w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
  const scale=Math.min(110/h,136/w);
  ctx.save();ctx.scale(scale,scale);
  ctx.fillStyle=selected?'#fff5dc':palette.floor;
  ctx.fillText(text,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
    (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  ctx.restore();
  if(room.locked){
    ctx.translate(78,-78);
    ctx.strokeStyle=palette.floor;ctx.lineWidth=10;
    ctx.beginPath();ctx.arc(0,-7,14,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle=ink;ctx.fillRect(-20,-6,40,27);ctx.strokeRect(-20,-6,40,27);
  }
  ctx.restore();
}

// Draw directly at display resolution to avoid scaling a raster label as
// the camera moves. The same badge painter is used for the GM export.
export function drawKeyLayer(canvas,keys,view,inset,palette,selected){
  const ctx=canvas.getContext('2d'),ratio=window.devicePixelRatio||1;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  for(const key of keys){
    const {room}=key;
    const x=view.left+(key.x+2)*view.scale,y=inset+view.top+(key.y+2)*view.scale;
    const r=Math.min(view.scale*key.limit,Math.max(room.number>99?13:10.5,view.scale*.72));
    if(x+r<0||x-r>w||y+r<0||y-r>h)continue;
    drawRoomKey(ctx,room,x,y,r,palette,room.id===selected);
  }
}
