import {THEMES as SITE_TYPES} from '../content/themes.js';
import {setFor,doorFor,symbol,threshold} from './symbols.js';
import {hatch} from './hatch.js';
import {terrain,inlay,pool} from './detail.js';
import {rng,key,unkey} from '../core/random.js';
import {floorSet,contours} from '../core/geometry.js';
import {PALETTES,ASSET_IDS} from '../content/themes.js';

const images=new Map(),inkAssets=new WeakMap();
function inkAsset(image){
  if(inkAssets.has(image))return inkAssets.get(image);
  const tile=document.createElement('canvas');
  tile.width=image.naturalWidth;tile.height=image.naturalHeight;
  const brush=tile.getContext('2d');
  brush.filter='grayscale(100%) contrast(135%)';
  brush.drawImage(image,0,0);
  inkAssets.set(image,tile);
  return tile;
}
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
function inkWall(ctx,s,random,palette,natural,style) {
  const [ax,ay]=s.a,[bx,by]=s.b,dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length,nx=-uy,ny=ux;
  if(s.door){
    if(s.door===2){inkWall(ctx,{...s,door:0},random,palette,natural);return;}
    ctx.save();ctx.translate((ax+bx)/2,(ay+by)/2);ctx.rotate(Math.atan2(dy,dx));
    threshold(ctx,style,palette);
    ctx.restore();return;
  }
  if(length<.22)return;
  const n=Math.max(1,Math.ceil(length/(natural?.65:.5)));
  for(let i=0;i<n;i++){
    const begin=i*length/n+.015,end=(i+1)*length/n-.015,thickness=natural?.14+random()*.08:.08+random()*.025;
    const point=(t,n)=>[ax+ux*t+nx*n,ay+uy*t+ny*n];
    if(natural){
      const mid=(begin+end)/2;
      polygon(ctx,[point(begin,-thickness*.6),point(begin-.04,thickness*.6),point(mid,thickness+random()*.12),point(end+.03,thickness*.5),point(end,-thickness*.5),point(mid,-thickness)],palette.paper,palette.ink,.027);
      line(ctx,[point(begin+.06,thickness*.5),point(mid,thickness*.3),point(end-.05,-thickness*.3)],.012,palette.ink);
    }else{
      polygon(ctx,[point(begin,-thickness),point(end,-thickness*.9),point(end+.01,thickness),point(begin-.015,thickness*.85)],palette.paper,palette.ink,.044);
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
  const set=setFor(dungeon.settings),style=doorFor(dungeon.settings);
  if(set==='original')await preloadAssets();
  const level=dungeon.levels[levelIndex];if(!level)throw new Error('Unknown dungeon floor.');
  const cell=options.cell??28,gm=options.gm??true,palette=PALETTES[dungeon.settings.palette]??PALETTES.parchment;
  const dimensions=levelDimensions(level,cell);canvas.width=dimensions.width;canvas.height=dimensions.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=palette.paper;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.save();ctx.scale(cell,cell);ctx.translate(2,2);ctx.lineCap='round';ctx.lineJoin='round';
  const floor=floorSet(dungeon,levelIndex),random=rng(`${dungeon.seed}/ink/${levelIndex}/${dungeon.illustrationRevision??0}`);
  const mono=dungeon.settings.palette==='ink';
  if(!mono){
  const wash=ctx.createRadialGradient(level.width*.46,level.height*.4,1,level.width*.5,level.height*.5,Math.hypot(level.width,level.height)*.62);
  wash.addColorStop(0,palette.floor);wash.addColorStop(.69,palette.paper);wash.addColorStop(1,palette.faint);
  ctx.fillStyle=wash;ctx.fillRect(-2,-2,level.width+4,level.height+4);
  ctx.fillStyle=palette.ink;ctx.globalAlpha=.13;
  for(let i=0;i<level.width*level.height*3;i++)ctx.fillRect(random()*level.width,random()*level.height,.02+random()*.06,.02);
  }
  const {rings,walls}=contours(dungeon,levelIndex);
  const ground=new Path2D();
  for(const ring of rings){
    ground.moveTo(...ring[0]);
    for(const point of ring.slice(1))ground.lineTo(...point);
    ground.closePath();
  }
  const detail=rng(dungeon.seed+'/detail/'+levelIndex+'/'+dungeon.illustrationRevision);
  ctx.globalAlpha=1;
  if(!mono)terrain(ctx,ground,walls,palette,dungeon.settings,detail);
  hatch(ctx,walls,palette.ink,rng(dungeon.seed+'/hatch/'+levelIndex+'/'+dungeon.illustrationRevision));
  ctx.globalAlpha=1;ctx.fillStyle=palette.floor;ctx.fill(ground,"evenodd");

  ctx.save();ctx.clip(ground,"evenodd");
  for(const [size,opacity] of mono?[[.48,.085]]:[[1.24,.065],[.84,.10],[.56,.16]]){
    ctx.globalAlpha=opacity;
    for(const s of walls)if(s.door!==1)line(ctx,[s.a,s.b],size,palette.ink);
  }
  ctx.globalAlpha=1;
  const natural=SITE_TYPES[dungeon.settings.theme].natural;
  for(const id of floor){const [x,y]=unkey(id),r=random();
    if(r<dungeon.settings.density/114){
      if(natural){
        line(ctx,[[x+.1,y+.35],[x+.28,y+.28],[x+.44,y+.34]],.011,palette.faint);
        for(let i=0;i<3;i++){ctx.fillStyle=palette.faint;ctx.fillRect(x+random(),y+random(),.025,.025);}
      }else{
        const inset=.02+random()*.06;
        polygon(ctx,[[x+inset,y+inset],[x+.96,y+inset-.025],[x+.96,y+.94],[x+inset+.02,y+.96]],null,palette.faint,.012);
        if(r<.045)line(ctx,[[x+.82,y+.12],[x+.63,y+.3],[x+.69,y+.46]],.012,palette.ink);
      }
    }
  }
  const wet=dungeon.environment?.state==='high'?new Set(dungeon.environment.affectedRoomIds):new Set();
  for(const room of dungeon.rooms.filter(r=>r.level===levelIndex)){
    if(!mono&&!natural&&room.w>=5&&room.h>=5)inlay(ctx,room,palette,dungeon.settings.theme,detail);
    if(wet.has(room.id)||(SITE_TYPES[dungeon.settings.theme].rooms[room.templateIndex]?.[3]??room.purpose)==='Underground Pool')pool(ctx,room,rng(dungeon.seed+'/pool/'+room.id),mono);
    for(const asset of room.assets){
      if(set!=='original'||!ASSET_IDS.includes(asset.type)){
        ctx.save();ctx.translate(asset.x,asset.y);ctx.rotate(asset.rotation*Math.PI/180);
        const size=asset.scale*1.54;
        const stretch=asset.span===2?1.84:1;
        ctx.scale(size*(asset.vertical?1:stretch),size*(asset.vertical?stretch:1));
        symbol(ctx,asset.type,set,palette,asset.variant);
        ctx.restore();continue;
      }
      const image=await images.get(`${asset.type}-${asset.variant??0}`);if(!image)continue;
      ctx.save();ctx.translate(asset.x,asset.y);ctx.rotate(asset.rotation*Math.PI/180);const size=asset.scale*1.6;ctx.globalAlpha=.12;ctx.fillStyle=palette.ink;ctx.beginPath();ctx.ellipse(.07,.09,size*.44,size*.34,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      if(asset.span===2)ctx.scale(asset.vertical?1:1.7,asset.vertical?1.7:1);
      const sprite=mono?inkAsset(image):image;
      ctx.drawImage(sprite,-size/2,-size/2,size,size);
      ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.68;
      ctx.drawImage(sprite,-size/2,-size/2,size,size);ctx.restore();
    }
    if(dungeon.connections.some(c=>c.kind==='stairs'&&(c.a===room.id||c.b===room.id)))stairs(ctx,room,palette);
  }
  ctx.restore();
  for(const s of walls){
    if(s.door!==1)line(ctx,[s.a,s.b],natural?.32:.29,palette.ink);
    inkWall(ctx,s,random,palette,natural,style);
  }
  if(options.grid){
    ctx.save();ctx.globalAlpha=.2;
    for(const id of floor){const [x,y]=unkey(id);ctx.strokeStyle=palette.faint;ctx.lineWidth=.01;ctx.strokeRect(x,y,1,1);}ctx.restore();
  }
  if(gm){
    for(const door of walls.filter(s=>s.door===2||s.locked)){
      const x=(door.a[0]+door.b[0])/2,y=(door.a[1]+door.b[1])/2;
      ctx.save();ctx.translate(x,y);
      ctx.beginPath();ctx.arc(0,0,.41,0,Math.PI*2);ctx.fillStyle=palette.ink;ctx.fill();
      ctx.strokeStyle=palette.floor;ctx.lineWidth=.045;ctx.stroke();
      ctx.fillStyle=palette.floor;
      if(door.door===2){
        ctx.font='bold .59px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('S',0,.015);
      }else{
        ctx.lineWidth=.065;ctx.beginPath();ctx.arc(0,-.063,.125,Math.PI,2*Math.PI);ctx.stroke();
        ctx.fillRect(-.19,-.065,.38,.27);
      }
      ctx.restore();
    }
    for(const room of dungeon.rooms.filter(r=>r.level===levelIndex)){
      const selected=room.id===options.selected;
      if(selected){ctx.fillStyle=palette.accent;ctx.globalAlpha=.17;for(const [x,y]of room.cells)ctx.fillRect(x,y,1,1);ctx.globalAlpha=1;}
      const x=room.cx+.5,y=room.cy+.5;
      const badge=room.number>99?.88:.73;
      ctx.beginPath();ctx.arc(x,y,badge,0,Math.PI*2);ctx.fillStyle=selected?palette.accent:palette.ink;ctx.fill();ctx.lineWidth=.07;ctx.strokeStyle=palette.floor;ctx.stroke();
      ctx.font='bold .78px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=palette.floor;ctx.fillText(String(room.number).padStart(2,'0'),x,y+.015);
      if(room.locked){
        ctx.save();ctx.translate(x+badge*.8,y-badge*.8);
        ctx.strokeStyle=palette.floor;ctx.lineWidth=.09;
        ctx.beginPath();ctx.arc(0,-.07,.13,Math.PI,2*Math.PI);ctx.stroke();
        ctx.fillStyle=palette.ink;ctx.fillRect(-.2,-.065,.4,.27);ctx.strokeRect(-.2,-.065,.4,.27);ctx.restore();
      }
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
