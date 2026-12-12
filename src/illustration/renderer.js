import {drawLandmark,drawWorks} from './landmarks.js';
import {biome,drawBanks,drawChannel,caveFloor} from './biomes.js';
import {trackKind} from '../core/traces.js';
import {drawGrounds} from './grounds.js';
import {illuminate} from './light.js';
import {conditionField,wearRoom,wearRoutes} from './condition.js';
import {architecture} from '../content/architecture.js';
import {THEMES as SITE_TYPES} from '../content/themes.js';
import {setFor,doorFor,symbol,threshold} from './symbols.js';
import {hatch} from './hatch.js';
import {terrain,inlay,pool} from './detail.js';
import {rng,key,unkey} from '../core/random.js';
import {floorSet,contours,openYard} from '../core/geometry.js';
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
// Joint spacing is measured in map squares, independent of export resolution.
function inkWall(ctx,s,random,palette,material,style) {
  const natural=material==='rock'||material==='rubble';
  const [ax,ay]=s.a,[bx,by]=s.b,dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length,nx=-uy,ny=ux;
  if(s.door){
    if(s.door===2){inkWall(ctx,{...s,door:0},random,palette,material,style);return;}
    ctx.save();ctx.translate((ax+bx)/2,(ay+by)/2);ctx.rotate(Math.atan2(dy,dx));
    threshold(ctx,style,palette);
    ctx.restore();return;
  }
  if(length<.22)return;
  const pitch={cyclopean:1.5,brick:.36,ashlar:.76,timber:2,rock:.69,rubble:.44}[material];
  const n=Math.max(1,Math.ceil(length/pitch));
  for(let i=0;i<n;i++){
    const begin=i*length/n+.015,end=(i+1)*length/n-.015,thickness=natural?.14+random()*.08:material==='cyclopean'?.156:.08+random()*.025;
    const point=(t,n)=>[ax+ux*t+nx*n,ay+uy*t+ny*n];
    if(material==='timber'){
      line(ctx,[point(begin,0),point(end,0)],.115,palette.floor);
      polygon(ctx,[point(begin,-.15),point(begin+.2,-.15),point(begin+.2,.15),point(begin,.15)],palette.paper,palette.ink,.055);
    }else if(material==='brick'){
      for(const side of [-1,1]){
        line(ctx,[point(begin,side*.077),point(end,side*.077)],.082,palette.paper);
        const at=side===1?begin:(begin+end)/2;
        line(ctx,[point(at,0),point(at,side*.12)],.032,palette.ink);
      }
    }else if(natural){
      const mid=(begin+end)/2;
      // Taper short stones at each joint. A full-width end face sticks
      // through the next rock on tight bends and at narrow tunnel mouths.
      const span=end-begin,face=Math.min(thickness,span*.45);
      const tip=Math.min(.075,span*.15);
      polygon(ctx,[point(begin,-tip),point(begin,tip),point(mid,face+random()*.055),point(end,tip),point(end,-tip),point(mid,-face)],palette.paper,palette.ink,.027);
      if(span>.38)line(ctx,[point(begin+.06,tip*.65),point(mid,face*.3),point(end-.05,-tip*.6)],.012,palette.ink);
    }else{
      polygon(ctx,[point(begin,-thickness),point(end,-thickness*.9),point(end+.01,thickness),point(begin-.015,thickness*.85)],palette.paper,palette.ink,.044);
      line(ctx,[point(begin+.06,thickness*.55),point(end-.06,thickness*.55)],.009,palette.faint);
      if(material==='cyclopean'){
        line(ctx,[point(begin+.035,-.1),point(end-.035,-.1)],.025,palette.ink);
        line(ctx,[point(begin+.035,.1),point(end-.035,.1)],.025,palette.ink);
      }
      if(random()<.2)line(ctx,[point(begin+.06,-thickness*.5),point(begin+.13,.015),point(begin+.11,thickness*.7)],.011,palette.ink);
    }
  }
}

function stairs(ctx,room,palette) {
  ctx.save();ctx.translate(room.cx+.5,room.cy+.5);
  ctx.fillStyle=palette.floor;ctx.fillRect(-.68,-.68,1.36,1.34);
  for(let i=0;i<7;i++)line(ctx,[[-.6+i*.045,-.6+i*.19],[.6-i*.045,-.6+i*.19]],.065+i*.01,palette.ink);
  line(ctx,[[-.6,-.6],[-.33,.54]],.025,palette.ink);line(ctx,[[.6,-.6],[.33,.54]],.025,palette.ink);ctx.restore();
}

export function levelDimensions(level,cell=50){return {width:(level.width+4)*cell,height:(level.height+4)*cell,cell,offset:2*cell};}

// Place garden rows and trampled practice circles only on unused ground.
// The clearance includes hidden approaches so dressing never gives one away.
// The circuit is clockwise. Local negative Y always points out of the yard.
function fortifications(ctx,segments,towers,stone,p){
  ctx.save();
  const wall=segments.filter(s=>!s.door);
  const frame=({a,b},draw)=>{
    ctx.save();ctx.translate(...a);
    ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
    draw(Math.hypot(b[0]-a[0],b[1]-a[1]));
    ctx.restore();
  };
  const stroke=(points,w=.055)=>line(ctx,points,w,p.ink);
  const box=(x,y,w,h,fill=p.floor,weight=.09)=>{
    ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=p.ink;ctx.lineWidth=weight;ctx.strokeRect(x,y,w,h);
  };
  // Continuous underlying strokes keep diagonal joints closed.
  for(const [width,color] of [[stone?1.67:.9,p.ink],[stone?1.28:.63,p.faint],[stone?.99:.44,p.floor]]){
    for(const s of wall)line(ctx,[s.a,s.b],width,color);
  }
  for(const s of wall)frame(s,length=>{
    const count=Math.max(1,Math.round(length/(stone?1.18:.43))),step=length/count;
    for(let i=0;i<count;i++){
      const u=(i+.5)*step;
      if(stone){
        stroke([[u,-.12],[u,.57]],.046);
        box(u-step*.29,-.85,step*.58,.69,p.floor,.117);
        stroke([[u-step*.24,-.31],[u+step*.24,-.31]],.047);
      }else{
        ctx.beginPath();ctx.arc(u,-.17,.235,0,Math.PI*2);
        ctx.fillStyle=i%4?p.floor:p.faint;ctx.fill();ctx.strokeStyle=p.ink;ctx.lineWidth=.085;ctx.stroke();
        stroke([[u-.095,-.18],[u+.055,-.25]],.052);
        if(i%5===0)box(u-.13,.09,.26,.53,p.paper);
      }
    }
  });
  for(const {arc,p:center,radius} of towers){
    const inner=arc.map(q=>q.map((x,i)=>center[i]+(x-center[i])*(1-.97/radius)));
    stroke(inner,.09);
    const a=arc[0],b=arc.at(-1);
    frame({a,b},length=>{
      ctx.translate(length/2,0);
      if(stone){
        // Short flight up to the wall walk.
        box(-.59,-.57,1.18,1.48);
        for(let i=0;i<5;i++)stroke([[-.53,.7-i*.25],[.53,.7-i*.25]],.056+i*.013);
      }else{
        box(-1.08,-1.23,2.16,2.09,p.paper,.14);
        for(let i=-.78;i<1;i+=.33)stroke([[i,-1.2],[i,.84]]);
        for(const k of [-1,1])stroke([[k,-1.17],[-k,.76]],.12);
      }
    });
  }
  for(const gate of segments.filter(s=>s.door))frame(gate,length=>{
    const main=length>2,r=main?1.33:.76;
    if(main){
      box(-.14,-3.8,length+.28,4,p.paper,.13);
      for(let y=-3.49;y<0;y+=.38)stroke([[-.11,y],[length+.11,y]]);
      for(const x of [.11,length-.11])stroke([[x,-3.76],[x,.16]],.14);
    }
    for(const x of [-r,length+r]){
      if(stone){
        for(const [scale,color] of [[1,p.ink],[.86,p.floor],[.64,p.ink],[.55,p.paper]]){
          ctx.beginPath();ctx.arc(x,0,r*scale,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
        }
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5;
          stroke([.6,.94].map(v=>[x+Math.cos(a)*r*v,Math.sin(a)*r*v]),.095);
        }
      }else{
        box(x-r,-r,2*r,2*r,p.paper,.17);
        for(const k of [-1,1])stroke([[x+k*r,-r],[x-k*r,r]],.14);
      }
    }
    box(0,-.22,length,.44,p.floor,.12);
    for(let x=.16;x<length;x+=.32)stroke([[x,-.19],[x,.19]],.086);
    if(main)box(length/2-.1,-.35,.2,.7,p.ink);
  });
  ctx.restore();
}

function landscape(ctx,dungeon,index,palette,random,floor){
  const {width,height,enclosure}=dungeon.levels[index];
  const busy=new Set();
  function buffer(x,y,n){
    for(let u=x-n;u<=x+n;u++)for(let v=y-n;v<=y+n;v++)busy.add(key(u,v));
  }
  for(const r of dungeon.rooms)if(r.level===index)for(const [x,y] of r.cells)buffer(x,y,1);
  for(const c of [...dungeon.connections,...dungeon.entrances]){
    if(c.level===index&&c.path)for(const [x,y] of c.path)buffer(x,y,1);
  }
  ctx.strokeStyle=palette.ink;ctx.lineWidth=.065;ctx.globalAlpha=.62;
  let count=0;
  for(let i=0;i<120&&count<Math.min(7,Math.ceil(width*height/1300));i++){
    const x=4+Math.floor(random()*(width-8)),y=4+Math.floor(random()*(height-8));
    let clear=true;
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)if(busy.has(key(x+a,y+b))||!floor.has(key(x+a,y+b)))clear=false;
    if(!clear)continue;
    buffer(x,y,5);
    ctx.save();ctx.translate(x,y);ctx.rotate(random()*.15-.075);
    if((count++%2===0)===(enclosure==='curtain')){
      for(const v of [-1.65,0,1.65]){
        ctx.strokeRect(-2.6,v-.52,5.2,1.04);
        for(let j=0;j<7;j++){
          const u=-2.18+j*.72;
          for(let k=0;k<4;k++){
            const angle=k*1.57+random()*.7;
            line(ctx,[[u,v],[u+.3*Math.cos(angle),v+.3*Math.sin(angle)]],.084,palette.ink);
          }
        }
      }
    }else{
      ctx.setLineDash([.32,.17,.5,.09]);ctx.lineWidth=.08;
      ctx.beginPath();ctx.arc(0,0,2.65,0,Math.PI*2);ctx.stroke();
      ctx.setLineDash([]);
      for(let j=0;j<3;j++){
        ctx.rotate(Math.PI*2/3);
        ctx.strokeRect(-.14,1.9,.28,.28);
        for(let k=0;k<7;k++){
          const u=random()-.5,v=.7+random();
          line(ctx,[[u,v],[u+.07,v-.14]],.046,palette.ink);
        }
      }
    }
    ctx.restore();
  }
}

// The drawing includes angled cuts and heavy ink on both sides of
// the wall. Index the actual segments rather than testing tile centres.
export function wallClearance(walls){
  const bins=new Map();
  for(const {a:[x,y],b:[u,v]} of walls){
    const dx=u-x,dy=v-y,sq=dx*dx+dy*dy;
    if(!sq)continue;
    const segment={x,y,dx,dy,sq};
    for(let i=Math.floor(Math.min(x,u))-1;i<=Math.floor(Math.max(x,u))+1;i++)
      for(let j=Math.floor(Math.min(y,v))-1;j<=Math.floor(Math.max(y,v))+1;j++){
        const id=key(i,j);
        if(!bins.has(id))bins.set(id,[]);
        bins.get(id).push(segment);
      }
  }
  return (x,y)=>{
    let distance=1;
    for(const s of bins.get(key(Math.floor(x),Math.floor(y)))??[]){
      const a=x-s.x,b=y-s.y,t=Math.max(0,Math.min(1,(a*s.dx+b*s.dy)/s.sq));
      distance=Math.min(distance,Math.hypot(a-t*s.dx,b-t*s.dy));
    }
    return distance;
  };
}

// Keep each prop on its assigned tile. Nudge edge props into the room
// before reducing the ink footprint, including on previously saved maps.
export function fitCaveProps(room,clearance){
  const props=room.assets.map(a=>({...a}));
  for(const a of props){
    if(a.span===2){
      const horizontal=!!a.vertical!==(a.rotation%180===0);
      const ends=[-.5,0,.5].map(t=>clearance(a.x+(horizontal?t:0),a.y+(horizontal?0:t)));
      a.scale=Math.min(a.scale,Math.max(.22,Math.min(...ends)-.24));
      continue;
    }
    const x=a.x,y=a.y;
    let best=-Infinity;
    for(const [dx,dy] of [[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18],[.14,.14],[-.14,.14],[.14,-.14],[-.14,-.14]]){
      const u=x+dx,v=y+dy;
      let space=Math.min(.49,clearance(u,v)-.24,Math.hypot(u-room.cx-.5,v-room.cy-.5)-.8);
      for(const other of props)if(other!==a){
        const wide=other.span===2&&!!other.vertical!==(other.rotation%180===0);
        const ax=Math.max(0,Math.abs(u-other.x)-(wide?.5:0));
        const ay=Math.max(0,Math.abs(v-other.y)-(other.span===2&&!wide?.5:0));
        space=Math.min(space,(Math.hypot(ax,ay)-.06)/2);
      }
      if(space>best){a.x=u;a.y=v;best=space;}
      if(best>=.49)break;
    }
    a.scale=Math.min(a.scale,Math.max(.24,best));
  }
  return props;
}

export async function renderMap(canvas,dungeon,levelIndex=0,options={}) {
  const set=setFor(dungeon.settings),style=doorFor(dungeon.settings);
  if(set==='original')await preloadAssets();
  const level=dungeon.levels[levelIndex];if(!level)throw new Error('Unknown dungeon floor.');
  const cell=options.cell??28,gm=options.gm??true,palette=PALETTES[dungeon.settings.palette]??PALETTES.parchment;
  const dimensions=levelDimensions(level,cell);canvas.width=dimensions.width;canvas.height=dimensions.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.clearRect(0,0,canvas.width,canvas.height);
  if(!options.desk){ctx.fillStyle=palette.paper;ctx.fillRect(0,0,canvas.width,canvas.height);}
  ctx.save();ctx.scale(cell,cell);ctx.translate(2,2);ctx.lineCap='round';ctx.lineJoin='round';
  const floor=floorSet(dungeon,levelIndex),paperNoise=rng(dungeon.seed+'/paper/'+levelIndex),random=rng(`${dungeon.seed}/ink/${levelIndex}/${dungeon.illustrationRevision??0}`);
  const mono=dungeon.settings.palette==='ink';
  if(!mono&&!options.desk){
  const wash=ctx.createRadialGradient(level.width*.46,level.height*.4,1,level.width*.5,level.height*.5,Math.hypot(level.width,level.height)*.62);
  wash.addColorStop(0,palette.floor);wash.addColorStop(.69,palette.paper);wash.addColorStop(1,palette.faint);
  ctx.fillStyle=wash;ctx.fillRect(-2,-2,level.width+4,level.height+4);
  ctx.fillStyle=palette.ink;ctx.globalAlpha=.13;
  for(let i=0;i<level.width*level.height*3;i++)ctx.fillRect(paperNoise()*level.width,paperNoise()*level.height,.02+paperNoise()*.06,.02);
  }
  const {rings,walls,buildings,towers}=contours(dungeon,levelIndex);
  const ground=new Path2D();
  for(const ring of rings){
    ground.moveTo(...ring[0]);
    for(const point of ring.slice(1))ground.lineTo(...point);
    ground.closePath();
  }
  const detail=rng(dungeon.seed+'/detail/'+levelIndex+'/'+dungeon.illustrationRevision);
  ctx.globalAlpha=1;
  if(!mono)terrain(ctx,ground,walls,palette,dungeon.settings,detail);
  if(!buildings)hatch(ctx,walls,palette.ink,rng(dungeon.seed+'/hatch/'+levelIndex+'/'+dungeon.illustrationRevision));
  drawGrounds(ctx,dungeon,levelIndex,palette);
  const tones=biome(dungeon.settings.theme,mono);
  const rock=tones?{...palette,paper:tones[2],ink:tones[3]}:palette;
  ctx.globalAlpha=1;
  drawBanks(ctx,walls,tones,rng(dungeon.seed+'/banks/'+levelIndex),dungeon.settings.theme,level);
  drawChannel(ctx,dungeon,level,tones);
  ctx.fillStyle=tones?.[0]??palette.floor;ctx.fill(ground,"evenodd");

  ctx.save();ctx.clip(ground,"evenodd");
  if(buildings){
    // Dust, tufts of grass and the worn tracks between thresholds.
    const yard=rng(dungeon.seed+'/yard');
    ctx.save();ctx.fillStyle=palette.ink;ctx.globalAlpha=.12;ctx.fill(ground);
    for(const id of floor){
      const [x,y]=unkey(id);
      ctx.globalAlpha=.36;
      if(yard()<.12){
        const u=x+yard(),v=y+yard();
        line(ctx,[[u-.18,v-.18],[u,v],[u+.1,v-.21]],.032,palette.ink);
        line(ctx,[[u,v],[u-.03,v-.28]],.024,palette.ink);
      }
      for(let i=0;i<3;i++)ctx.fillRect(x+yard(),y+yard(),.058,.045);
    }
    const streets=[];
    for(const c of [...dungeon.connections,...dungeon.entrances]){
      if(c.level!==levelIndex||!c.path||c.kind==='secret'||c.outdoor===false)continue;
      const road=new Path2D(),pts=c.path.map(([x,y])=>[x+.46+yard()*.08,y+.46+yard()*.08]);
      road.moveTo(...pts[0]);
      for(let i=1;i<pts.length-1;i++){
        const [x,y]=pts[i],[u,v]=pts[i+1];
        road.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2);
      }
      road.lineTo(...pts.at(-1));
      const major=c.name==='Main gate'||[c.a,c.b].some(id=>dungeon.rooms.some(r=>r.id===id&&r.plannedRole===0));
      streets.push({road,width:major?2.65:c.required?1.72:1.2});
    }
    // Ink all verges before the pale beds so intersections remain open.
    for(const [offset,opacity,color] of [[.32,.21,palette.ink],[.12,1,palette.floor],[-.14,.045,palette.ink]]){
      ctx.globalAlpha=opacity;ctx.strokeStyle=color;
      for(const {road,width} of streets){ctx.lineWidth=width+offset;ctx.stroke(road);}
    }
    landscape(ctx,dungeon,levelIndex,palette,yard,floor);
    ctx.restore();
    ctx.save();ctx.translate(.34,.46);ctx.globalAlpha=.19;
    for(const ring of buildings)polygon(ctx,ring,palette.ink);
    ctx.restore();
    for(const ring of buildings)polygon(ctx,ring,palette.floor);
  }
  for(const [size,opacity] of mono?[[.48,.085]]:[[1.24,.065],[.84,.10],[.56,.16]]){
    ctx.globalAlpha=opacity;
    for(const s of walls)if(s.door!==1)line(ctx,[s.a,s.b],size,palette.ink);
  }
  ctx.globalAlpha=1;
  const natural=SITE_TYPES[dungeon.settings.theme].natural;
  const building=architecture(dungeon.settings.theme);
  const surface=rng(dungeon.seed+'/paving/'+levelIndex);
  const paving=buildings?new Set(dungeon.rooms.filter(r=>r.level===levelIndex&&!openYard(r)).flatMap(r=>r.cells.map(p=>key(...p)))):floor;
  ctx.save();
  ctx.strokeStyle=palette.ink;ctx.fillStyle=palette.ink;ctx.lineWidth=.027;
  ctx.globalAlpha=.19;
  for(const id of paving){
    const [x,y]=unkey(id),material=building.floor;
    const roll=surface();
    const mark=(...points)=>line(ctx,points.map(([u,v])=>[x+u,y+v]),.028,palette.ink);
    if(material==='earth'||material==='gravel'){
      if(roll<.36)mark([.18,.36],[.33,.29],[.45,.33]);
      if(material==='gravel'&&roll<.54)mark([.5,.74],[.57,.62],[.72,.67],[.69,.76],[.5,.74]);
      for(let i=0;i<3;i++)ctx.fillRect(x+surface(),y+surface(),.046,.046);
    }else if(material==='granite'||material==='slate'||material==='boards'){
      const rows=material==='boards'?3:material==='slate'?2:1;
      for(let i=0;i<rows;i++){
        const v=i/rows;
        mark([0,v],[1,v]);
        if((x+y+i)%(material==='boards'?4:2)===0)mark([0,v],[0,v+1/rows]);
        if(material==='boards'&&roll<.54)mark([.1,v+.15],[.64,v+.17]);
      }
    }else if(material==='marble'||material==='mosaic'){
      mark([0,.5],[.5,0],[1,.5],[.5,1],[0,.5]);
      if(material==='mosaic'&&(x+y)%2===0)mark([.5,.15],[.58,.42],[.85,.5],[.58,.58],[.5,.85],[.42,.58],[.15,.5],[.42,.42],[.5,.15]);
    }else if(material==='tiles'){
      ctx.strokeRect(x+.02,y+.02,.96,.96);
      if((x+y)%2===0)ctx.fillRect(x+.91,y+.91,.18,.18);
    }else{
      const t=.02+roll*.07;
      mark([t,t],[.97,t],[.94,.96],[t,.97],[t,t]);
      if(roll<.11)mark([.78,.08],[.57,.24],[.64,.37]);
    }
  }
  ctx.restore();
  drawWorks(ctx,dungeon,level,palette,mono);
  const stairRooms=new Set(dungeon.connections.filter(c=>c.kind==='stairs').flatMap(c=>[c.a,c.b]));
  const field=conditionField(dungeon,levelIndex);
  const clearance=wallClearance(walls);
  // Footprints continue beyond the door onto the uncovered approach.
  const outsideTracks=trackKind(dungeon.settings);
  if(outsideTracks)ctx.restore();
  wearRoutes(ctx,dungeon,levelIndex,field,palette,mono,clearance);
  if(outsideTracks){ctx.save();ctx.clip(ground,'evenodd');}
  const wet=dungeon.environment?.state==='high'?new Set(dungeon.environment.affectedRoomIds):new Set();
  for(const room of dungeon.rooms.filter(r=>r.level===levelIndex)){
    ctx.save();
    if(room.shape==='joined'){
      const clip=new Path2D();
      for(const [x,y] of room.cells)clip.rect(x,y,1,1);
      ctx.clip(clip);
    }
    const condition=dungeon.settings.condition;
    // Keep the main floor design readable. Never stack two rugs or diagrams.
    const landmark=room.extraFeatures?.some(f=>f.motif);
    if(!landmark&&!mono&&!natural&&!openYard(room)&&room.w>=5&&room.h>=5&&!wet.has(room.id)&&
      ['maintained','abandoned','evacuated','haunted','outlaws','undead','ruined'].includes(condition)&&
      !(condition==='maintained'&&['authority','worship','defense','knowledge'].includes(room.zone)&&Math.min(room.w,room.h)>=7)){
      inlay(ctx,room,palette,dungeon.settings.theme,detail,condition!=='maintained');
    }
    if(landmark)drawLandmark(ctx,dungeon,room,palette,mono);
    else caveFloor(ctx,dungeon,room,tones);
    if(wet.has(room.id)||(SITE_TYPES[dungeon.settings.theme].rooms[room.templateIndex]?.[3]??room.purpose)==='Underground Pool')pool(ctx,room,rng(dungeon.seed+'/pool/'+room.id),mono,condition);
    wearRoom(ctx,dungeon,room,palette,mono,field.get(room.id));
    ctx.restore();
    for(const asset of natural?fitCaveProps(room,clearance):room.assets){
      if(set!=='original'||!ASSET_IDS.includes(asset.type)){
        ctx.save();ctx.translate(asset.x,asset.y);ctx.rotate(asset.rotation*Math.PI/180);
        const size=asset.scale*1.66;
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
    if(stairRooms.has(room.id))stairs(ctx,room,palette);
  }
  ctx.restore();
  if(buildings)fortifications(ctx,walls.filter(s=>s.perimeter),towers,level.enclosure==='curtain',palette);
  // Ink the continuous backing first. Otherwise the round cap of
  // each new segment paints a black disc over the previous stone.
  const faces=walls.filter(s=>!s.perimeter);
  for(const s of faces)if(s.door!==1)line(ctx,[s.a,s.b],building.wall==='cyclopean'?.46:natural?.32:.29,rock.ink);
  for(const s of faces)if(!s.door)inkWall(ctx,s,random,rock,building.wall,style);
  for(const s of faces)if(s.door)inkWall(ctx,s,random,palette,building.wall,style);
  if(options.grid){
    ctx.save();ctx.globalAlpha=.2;
    for(const id of floor){const [x,y]=unkey(id);ctx.strokeStyle=palette.faint;ctx.lineWidth=.01;ctx.strokeRect(x,y,1,1);}ctx.restore();
  }
  if(options.lit){
    ctx.save();ctx.clip(ground,'evenodd');
    illuminate(ctx,dungeon,levelIndex,walls,gm);
    ctx.restore();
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
      if(selected){ctx.fillStyle=palette.accent;ctx.globalAlpha=.09;for(const [x,y]of room.cells)ctx.fillRect(x,y,1,1);ctx.globalAlpha=1;}
      const x=room.cx+.5,y=room.cy+.5;
      const badge=options.desk?Math.min(1.04,Math.max(.7,(options.labelSize??.78))):room.number>99?.88:.73;
      ctx.save();
      if(stairRooms.has(room.id)){
        const near=new Set(room.cells.map(p=>key(...p)));
        const clearance=([dx,dy])=>{
          const u=x+dx,v=y+dy;
          if(!near.has(key(Math.floor(u),Math.floor(v))))return -10;
          return Math.min(2,...room.assets.map(a=>Math.hypot(a.x-u,a.y-v)));
        };
        const offsets=[[0,-1.78],[1.78,0],[0,1.78],[-1.78,0],[1.3,-1.3],[-1.3,-1.3],[1.3,1.3],[-1.3,1.3]];
        ctx.translate(...offsets.sort((a,b)=>clearance(b)-clearance(a))[0]);
      }
      ctx.beginPath();ctx.arc(x,y,badge,0,Math.PI*2);ctx.fillStyle=selected&&options.desk?'#9a4826':selected?palette.accent:palette.ink;ctx.fill();ctx.lineWidth=.07;ctx.strokeStyle=palette.floor;ctx.stroke();
      ctx.font='bold '+(badge*(room.number>99?.86:1.08))+'px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=palette.floor;ctx.fillText(String(room.number).padStart(2,'0'),x,y+.015);
      if(room.locked){
        ctx.save();ctx.translate(x+badge*.8,y-badge*.8);
        ctx.strokeStyle=palette.floor;ctx.lineWidth=.09;
        ctx.beginPath();ctx.arc(0,-.07,.13,Math.PI,2*Math.PI);ctx.stroke();
        ctx.fillStyle=palette.ink;ctx.fillRect(-.2,-.065,.4,.27);ctx.strokeRect(-.2,-.065,.4,.27);ctx.restore();
      }
      ctx.restore();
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
