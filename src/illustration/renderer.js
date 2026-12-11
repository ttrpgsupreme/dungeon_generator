import {rng,key,unkey,neighbors} from '../core/random.js';
import {floorSet,wallSegments} from '../core/geometry.js';
import {PALETTES,ASSET_IDS} from '../content/themes.js';

const images=new Map();
export async function preloadAssets() {
  await Promise.all(ASSET_IDS.flatMap(type=>[0,1,2].map(variant=>{
    const id=`${type}-${variant}`;
    if(!images.has(id))images.set(id,new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error(`Missing illustration: ${id}`));
      image.src=new URL(`../../assets/ink/${id}.png`,import.meta.url).href;
    }));
    return images.get(id);
  })));
}

function line(ctx,points,width=.025,color) {
  ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);
  ctx.lineWidth=width;if(color)ctx.strokeStyle=color;ctx.stroke();
}
function polygon(ctx,points,fill,stroke,width=.02) {
  ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function inkWall(ctx,s,random,palette,natural) {
  const [ax,ay]=s.a,[bx,by]=s.b,dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length,nx=-uy,ny=ux;
  if(s.door){
    if(s.door===2){inkWall(ctx,{...s,door:0},random,palette,natural);return;}
    ctx.save();ctx.translate((ax+bx)/2,(ay+by)/2);ctx.rotate(Math.atan2(dy,dx));
    ctx.fillStyle=palette.floor;ctx.fillRect(-.52,-.17,1.04,.34);
    polygon(ctx,[[-.48,-.095],[.48,-.095],[.48,.095],[-.48,.095]],palette.paper,palette.ink,.025);
    for(const x of [-.29,-.1,.1,.29])line(ctx,[[x,-.08],[x,.08]],.012,palette.ink);
    line(ctx,[[-.51,-.2],[-.51,.2]],.055,palette.ink);line(ctx,[[.51,-.2],[.51,.2]],.055,palette.ink);
    for(const x of [-.34,.34]){ctx.beginPath();ctx.arc(x,0,.025,0,Math.PI*2);ctx.fillStyle=palette.ink;ctx.fill();}
    ctx.restore();return;
  }
  const n=Math.max(1,Math.ceil(length/(natural?.65:.5)));
  for(let i=0;i<n;i++){
    const begin=i*length/n+.015,end=(i+1)*length/n-.015,thickness=natural?.22+random()*.12:.12+random()*.035;
    const point=(t,n)=>[ax+ux*t+nx*n,ay+uy*t+ny*n];
    if(natural){
      const mid=(begin+end)/2;
      polygon(ctx,[point(begin,-thickness*.6),point(begin-.04,thickness*.6),point(mid,thickness+random()*.12),point(end+.03,thickness*.5),point(end,-thickness*.5),point(mid,-thickness)],palette.paper,palette.ink,.027);
      line(ctx,[point(begin+.06,thickness*.5),point(mid,thickness*.3),point(end-.05,-thickness*.3)],.012,palette.ink);
    }else{
      polygon(ctx,[point(begin,-thickness),point(end,-thickness*.9),point(end+.01,thickness),point(begin-.015,thickness*.85)],palette.paper,palette.ink,.025);
      line(ctx,[point(begin+.06,thickness*.55),point(end-.06,thickness*.55)],.009,palette.faint);
      if(random()<.2)line(ctx,[point(begin+.06,-thickness*.5),point(begin+.13,.015),point(begin+.11,thickness*.7)],.011,palette.ink);
    }
  }
}

function stairs(ctx,room,palette) {
  ctx.save();ctx.translate(room.cx+.5,room.cy+.5);
  for(let i=0;i<7;i++)line(ctx,[[-.6+i*.045,-.6+i*.19],[.6-i*.045,-.6+i*.19]],.035,palette.ink);
  line(ctx,[[-.6,-.6],[-.33,.54]],.025,palette.ink);line(ctx,[[.6,-.6],[.33,.54]],.025,palette.ink);ctx.restore();
}

export function levelDimensions(level,cell=50){return {width:(level.width+4)*cell,height:(level.height+4)*cell,cell,offset:2*cell};}

export async function renderMap(canvas,dungeon,levelIndex=0,options={}) {
  await preloadAssets();
  const level=dungeon.levels[levelIndex];if(!level)throw new Error('Unknown dungeon floor.');
  const cell=options.cell??28,gm=options.gm??true,palette=PALETTES[dungeon.settings.palette]??PALETTES.parchment;
  const dimensions=levelDimensions(level,cell);canvas.width=dimensions.width;canvas.height=dimensions.height;
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=palette.paper;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.save();ctx.scale(cell,cell);ctx.translate(2,2);ctx.lineCap='round';ctx.lineJoin='round';
  const floor=floorSet(dungeon,levelIndex),random=rng(`${dungeon.seed}/ink/${levelIndex}/${dungeon.illustrationRevision??0}`);
  // Sparse fibers and flecks retain the paper instead of obscuring tactical detail.
  ctx.fillStyle=palette.ink;ctx.globalAlpha=.075;
  for(let i=0;i<level.width*level.height*1.1;i++){const x=random()*level.width,y=random()*level.height;ctx.fillRect(x,y,.012+random()*.018,.008);}
  ctx.globalAlpha=1;
  const halo=new Set();for(const id of floor){const p=unkey(id);for(const q of neighbors(...p))if(!floor.has(key(...q)))halo.add(key(...q));}
  for(const id of halo){const [x,y]=unkey(id);for(let i=0;i<7;i++){
    const px=x+random(),py=y+random();line(ctx,[[px,py],[px+.17,py-.22]],.012,palette.faint);
    if(random()<.15)line(ctx,[[px-.08,py-.11],[px+.16,py+.08]],.008,palette.faint);
  }}
  ctx.fillStyle=palette.floor;for(const id of floor){const [x,y]=unkey(id);ctx.fillRect(x-.004,y-.004,1.008,1.008);}
  const natural=dungeon.settings.theme==='cavern';
  for(const id of floor){const [x,y]=unkey(id),r=random();
    if(r<dungeon.settings.density/250){
      if(natural){
        line(ctx,[[x+.1,y+.35],[x+.28,y+.28],[x+.44,y+.34]],.011,palette.faint);
        for(let i=0;i<3;i++){ctx.fillStyle=palette.faint;ctx.fillRect(x+random(),y+random(),.025,.025);}
      }else{
        const inset=.08+random()*.12;
        polygon(ctx,[[x+inset,y+inset],[x+.85,y+inset-.025],[x+.87,y+.82],[x+inset+.02,y+.85]],null,palette.faint,.012);
        if(r<.045)line(ctx,[[x+.82,y+.12],[x+.63,y+.3],[x+.69,y+.46]],.012,palette.ink);
      }
    }
  }
  const wet=dungeon.environment?.state==='high'?new Set(dungeon.environment.affectedRoomIds):new Set();
  for(const room of dungeon.rooms.filter(r=>r.level===levelIndex)){
    if(wet.has(room.id)){
      ctx.fillStyle=palette.water;ctx.globalAlpha=.37;for(const [x,y]of room.cells)ctx.fillRect(x,y,1,1);ctx.globalAlpha=1;
      for(const [x,y]of room.cells)if(random()<.27){line(ctx,[[x+.12,y+.5],[x+.38,y+.46],[x+.64,y+.51],[x+.84,y+.47]],.012,palette.water);}
    }
    for(const asset of room.assets){
      const image=await images.get(`${asset.type}-${asset.variant??0}`);if(!image)continue;
      ctx.save();ctx.translate(asset.x,asset.y);ctx.rotate(asset.rotation*Math.PI/180);const size=asset.scale*1.6;ctx.drawImage(image,-size/2,-size/2,size,size);ctx.restore();
    }
    if(dungeon.connections.some(c=>c.kind==='stairs'&&(c.a===room.id||c.b===room.id)))stairs(ctx,room,palette);
  }
  for(const s of wallSegments(dungeon,levelIndex))inkWall(ctx,s,random,palette,natural);
  if(options.grid){
    ctx.save();ctx.globalAlpha=.2;
    for(const id of floor){const [x,y]=unkey(id);ctx.strokeStyle=palette.faint;ctx.lineWidth=.01;ctx.strokeRect(x,y,1,1);}ctx.restore();
  }
  if(gm){
    for(const c of dungeon.connections.filter(c=>c.level===levelIndex&&c.kind==='secret')){
      const door=c.doors[0];if(!door)continue;const x=(door.a[0]+door.b[0])/2,y=(door.a[1]+door.b[1])/2;
      ctx.fillStyle=palette.accent;ctx.font='bold .45px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('S',x,y);
    }
    for(const room of dungeon.rooms.filter(r=>r.level===levelIndex)){
      const selected=room.id===options.selected;
      if(selected){ctx.fillStyle=palette.accent;ctx.globalAlpha=.17;for(const [x,y]of room.cells)ctx.fillRect(x,y,1,1);ctx.globalAlpha=1;}
      const x=room.cx+.5,y=room.cy+.5;
      ctx.beginPath();ctx.arc(x,y,.43,0,Math.PI*2);ctx.fillStyle=selected?palette.accent:palette.floor;ctx.fill();ctx.lineWidth=.025;ctx.strokeStyle=palette.ink;ctx.stroke();
      ctx.font='bold .43px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=selected?palette.floor:palette.ink;ctx.fillText(String(room.number).padStart(2,'0'),x,y+.015);
      if(room.locked){ctx.fillStyle=palette.accent;ctx.font='.3px sans-serif';ctx.fillText('◆',x+.55,y-.45);}
    }
  }
  ctx.restore();return dimensions;
}

export function roomAt(dungeon,levelIndex,x,y) {
  const gx=Math.floor(x)-2,gy=Math.floor(y)-2;
  return dungeon.rooms.find(r=>r.level===levelIndex&&r.cells.some(p=>p[0]===gx&&p[1]===gy));
}

export function canvasBlob(canvas,type='image/png') {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('The browser could not encode the map.')),type));
}
