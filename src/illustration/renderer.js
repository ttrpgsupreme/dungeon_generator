import {hearingFloor} from './civic.js';
import {heightMap} from '../core/elevation.js';
import {relief,gradePath} from './elevation.js';
import {gatehouse} from './gatehouse.js';
import {drawSewer} from './sewer.js';
import {stableBedding} from './stable.js';
import {basinRadius} from '../core/sewer.js';
import {fixtures} from '../content/fixtures.js';
import {isFort,fortGround} from '../core/fort.js';
import {paintStreets} from './streets.js';
import {finishPlan,floorTile} from './finishes.js';
import {sizes,oakDimensions,variantFor,fitOak} from '../content/furniture-library.js';
import {blendThreshold,trailEdge} from './thresholds.js';
import {isDen} from '../content/dens.js';
import {lairBackground,lairFloor} from './lair-terrain.js';
import {denFloor} from './dens.js';
import {templeGround} from '../content/grand-finishes.js';
import {grandFloors} from './grand-interiors.js';
import {bedrock} from './bedrock.js';
import {inRock} from '../core/premises.js';
import {detailedWall,finishFor} from './walls.js';
import {locationView} from '../core/location-view.js';
import {stairPlan} from '../core/stairs.js';
import {drawPassage} from './passages.js';
import {underlay,surface} from './room-design.js';
import {drawCourt,isCourt} from './courts.js';
import {bounds} from '../core/footprint.js';
import {drawRiver,riverCourse} from './river.js';
import {drawBridges,drawRiftArches} from './bridges.js';
import {material as bridgeMaterial,openBanks} from '../core/crossings.js';
import {drawCoast} from './coast.js';
import {onPier} from '../core/coast.js';
import {roomKeys,drawRoomKey} from './room-keys.js';
import {drawLandmark,drawWorks} from './landmarks.js';
import {wallMaterial,floorMaterial} from '../core/site-details.js';
import {drawWindow,drawRockfalls} from './site-details.js';
import {dragonTreasure,biome,drawBanks,drawChannel,caveFloor} from './biomes.js';
import {trackKind} from '../core/traces.js';
import {settlementTerrain} from './village.js';
import {roofscape,townStreets,drawPlots} from './settlement.js';
import {furRugs} from '../content/inn-goods.js';
import {drawTrees} from './woodland.js';
import {vegetation} from '../core/vegetation.js';
import {alive} from '../content/plants.js';
import {drawPlant} from './plants.js';
import {approachPlan} from '../core/approach.js';
import {drawGrounds} from './grounds.js';
import {lightsFor} from '../core/lighting.js';
import {drawFixtures,illuminate} from './light.js';
import {conditionField,wearRoom,wearRoutes} from './condition.js';
import {architecture} from '../content/architecture.js';
import {THEMES as SITE_TYPES} from '../content/themes.js';
import {setFor,doorFor,symbol,threshold} from './symbols.js';
import {hatch} from './hatch.js';
import {terrain,inlay,pool} from './detail.js';
import {rng,key,unkey} from '../core/random.js';
import {floorSet,contours,openYard,doorways,mouthsOf} from '../core/geometry.js';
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
    threshold(ctx,style,palette,length);
    ctx.restore();return;
  }
  if(material==='yardRail'||material==='yardPicket'){
    const iron=material==='yardRail',n=Math.max(1,Math.round(length/(iron?.42:.64)));
    ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(dy,dx));
    const mono=palette.paper==='#faf9f4';
    ctx.fillStyle=mono?palette.floor:iron?'#879093':'#bf9667';
    ctx.strokeStyle=palette.ink;ctx.lineWidth=.052;
    ctx.fillRect(0,-.07,length,.14);
    for(let i=0;i<n;i++){
      const x=(i+.5)*length/n,w=iron?.095:.16;
      ctx.fillRect(x-w,-.22,2*w,.44);ctx.strokeRect(x-w,-.22,2*w,.44);
      ctx.beginPath();ctx.arc(x,0,.042,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();return;
  }
  if(length<.22||detailedWall(ctx,s,material,palette,random))return;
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

export function wallSample(ctx,material,p){
  const {width,height}=ctx.canvas;
  ctx.save();ctx.fillStyle=p.floor;ctx.fillRect(0,0,width,height);
  ctx.translate(14,height/2);ctx.scale(68,68);
  const s={a:[0,0],b:[(width-28)/68,0]};
  line(ctx,[s.a,s.b],material==='cyclopean'?.46:.29,p.ink);
  inkWall(ctx,s,rng('wall-sample'),p,material,'plan');
  ctx.restore();
}

function drawFlight(ctx,s,p,mono,timber){
  if(s.landmark&&s.feature!=='portal')return;
  if(s.feature)return drawPassage(ctx,s,p,mono);
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);
  const oak=mono?p.faint:'#b5804d',light=mono?p.floor:timber?'#ecd09d':'#ece1c9';
  const rect=(x,y,w,h,fill,weight=0)=>{
    ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
    if(weight){ctx.lineWidth=weight;ctx.strokeStyle=p.ink;ctx.strokeRect(x,y,w,h);}
  };
  if(s.ladder){
    // A leaning ladder casts a longer shadow toward the foot. The upper
    // landing looks into a timber-lined shaft with the rungs receding below.
    const long=s.cells.length===2;
    ctx.rotate(-Math.PI/2);
    const len=long?1.72:.87,half=len/2;
    const wood=mono?p.floor:'#c69356',edge=mono?p.faint:'#805136';
    if(!s.up){
      rect(-.44,-half,.88,len,p.ink,.055);
      for(const side of [-1,1]){
        rect(side*.41-.05,-half,.10,len,edge,.038);
        rect(-.46,side*half-.055,.92,.11,wood,.04);
      }
      rect(-.36,-half+.12,.72,.13,edge);
    }
    const ladder=(shadow)=>{
      const n=long?6:3;
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,y=-half+t*len;
        ctx.globalAlpha=shadow?.22:s.up?1:.95-.82*t;
        rect(-.32,y-.046,.64,.092,shadow?p.ink:wood,.032);
        if(!shadow)rect(-.27,y-.03,.54,.018,light);
      }
      for(const x of [-.31,.20]){
        ctx.globalAlpha=shadow?.26:1;
        rect(x,-half-.025,.11,len+.05,shadow?p.ink:edge,.036);
        if(shadow)continue;
        rect(x+.016,-half,.048,len,wood);
        for(const y of [-half+.105,half-.105]){
          rect(x-.016,y-.045,.142,.09,mono?p.faint:'#55534a',.018);
          rect(x+.032,y-.02,.032,.032,light);
        }
      }
    };
    if(s.up){
      ctx.save();ctx.transform(1,0,-.12,1,.09,.045);ladder(true);ctx.restore();
      ctx.transform(1,0,.055,1,-.045,0);
    }
    ladder(false);
  }else if(s.spiral){
    const radius=s.length*.46;
    ctx.scale(radius,radius);
    const circle=(r,fill,stroke)=>{
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
      ctx.lineWidth=stroke;ctx.strokeStyle=p.ink;ctx.stroke();
    };
    circle(1,p.ink,.065);
    const count=6+3*s.length,step=Math.PI*1.8/count;
    // Turn the gap in the handrail toward the room, away from the wall.
    ctx.rotate(-s.side*Math.PI/2+.32);
    for(let i=0;i<count;i++){
      ctx.beginPath();ctx.arc(0,0,.97,0,step);ctx.arc(0,0,.155,step,0,true);ctx.closePath();
      ctx.fillStyle=timber?oak:p.faint;ctx.fill();
      ctx.globalAlpha=(1-i/count)*.68+(s.up?0:.12);
      ctx.fillStyle=p.ink;ctx.fill();ctx.globalAlpha=1;
      ctx.lineWidth=.035;ctx.strokeStyle=p.ink;ctx.stroke();
      line(ctx,[[.23,.028],[.94,.028]],.024,light);
      ctx.rotate(step);
    }
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,1,0,.625);ctx.closePath();
    ctx.fillStyle=s.up?light:p.ink;ctx.fill();
    line(ctx,[[.16,0],[1,0]],.04,p.ink);
    // Interrupted outer stringer leaves the landing open.
    for(const [w,color] of [[.12,p.ink],[.06,light]]){
      ctx.beginPath();ctx.arc(0,0,.94,.62,Math.PI*2-.4);
      ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
    }
    for(const a of [.62,2.36,4.13,Math.PI*2-.4]){
      ctx.save();ctx.rotate(a);ctx.translate(.94,0);
      circle(.068,timber?oak:light,.034);ctx.restore();
    }
    circle(.19,timber?oak:light,.05);circle(.09,p.faint,.025);
  }else{
    ctx.translate(0,-s.side*.085);
    ctx.scale(s.length/2,s.width-.09);
    // A recessed well on the return floor, with the same tread order at both ends.
    rect(-.98,-.46,1.96,.92,p.ink,.055);
    for(let i=0;i<8;i++){
      const x=-.94+i*.235;
      rect(x,-.365,.215,.73,timber?oak:p.faint);
      ctx.globalAlpha=(7-i)*.062+(s.up?0:.15);
      rect(x,-.365,.215,.73,p.ink);
      ctx.globalAlpha=1;
      rect(x+.015,-.35,.037,.70,light);
      rect(x+.15,-.36,.063,.72,'rgba(37,24,19,.24)');
      if(timber)rect(x+.075,-.22+i%3*.09,.014,.29,p.ink);
    }
    for(const y of [-.46,.36]){
      rect(-.97,y,1.94,.1,timber?oak:light,.044);
      for(const x of [-.96,.82])rect(x,y-.025,.14,.15,timber?oak:p.floor,.044);
    }
    if(!s.up)rect(-.93,-.36,.19,.72,p.ink);
  }
  ctx.restore();
}

export function levelDimensions(level,cell=50){return {width:(level.width+4)*cell,height:(level.height+4)*cell,cell,offset:2*cell};}

// Place garden rows and trampled practice circles only on unused ground.
// The clearance includes hidden approaches so dressing never gives one away.
// The circuit is clockwise. Local negative Y always points out of the yard.
function fortifications(ctx,segments,towers,stone,p,timberTown=false,ward=[]){
  ctx.save();
  const mono=p.paper==='#faf9f4',plank=mono?p.floor:'#ca905a',beam=mono?p.faint:'#85492f';
  const oak=mono?p.floor:'#b47d4c',sapwood=mono?p.paper:'#d8a66c';
  const shared=ward[0]?.shared;
  const anchors=shared?[ward[0].a,ward.at(-1).b]:[];
  const nearJoin=(s,u,margin)=>{
    if(!shared)return false;
    const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],t=u/(Math.hypot(dx,dy)||1);
    return anchors.some(([x,y])=>Math.hypot(x-s.a[0]-dx*t,y-s.a[1]-dy*t)<margin);
  };
  // A timber perimeter stays in front of the stone approach.
  if(shared&&!stone)fortifications(ctx,ward,[],true,p);
  const joined=shared&&stone;
  const runs=joined?[segments,ward]:[segments];
  const all=joined?segments.concat(ward):segments;
  const wall=all.filter(s=>!s.door);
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
  if(segments.length){
    // Lay a two-square paved walk on the courtyard side of the collision line.
    const circuits=runs.map(run=>{
      const path=new Path2D();
      path.moveTo(...run[0].a);
      for(const s of run){
        path.lineTo(...s.a);path.lineTo(...s.b);
      }
      if(!run[0].shared)path.closePath();
      return path;
    });
    ctx.save();ctx.clip(circuits[0]);ctx.lineJoin='round';
    // Paint both outlines before either fill so the walks share one landing.
    // Leave gate thresholds and missing (open) wall spans at ground level.
    const deck=new Path2D();
    if(!stone)for(const s of wall){deck.moveTo(...s.a);deck.lineTo(...s.b);}
    if(!stone){
      // Round plank ends join at bends, but should never bridge an open gate.
      for(const [i,s] of segments.entries()){
        const prev=segments.at(i-1);
        const gap=s.door?s:{a:prev.b,b:s.a};
        const dx=gap.b[0]-gap.a[0],dy=gap.b[1]-gap.a[1],length=Math.hypot(dx,dy);
        if(length<.01)continue;
        const mask=new Path2D(),u=-dy*3/length,v=dx*3/length;
        mask.rect(gap.a[0]-1000,gap.a[1]-1000,2000,2000);
        mask.moveTo(...gap.a);mask.lineTo(...gap.b);
        mask.lineTo(gap.b[0]+u,gap.b[1]+v);mask.lineTo(gap.a[0]+u,gap.a[1]+v);
        mask.closePath();ctx.clip(mask,'evenodd');
      }
    }
    ctx.lineCap='round';
    const layers=stone?[[5.55,p.ink],[5.34,p.faint],[5.02,p.floor]]:
      [[4.52,p.ink],[4.34,beam],[4.07,plank]];
    for(const [width,color] of layers){
      ctx.strokeStyle=color;ctx.lineWidth=width;
      for(const path of circuits){
        ctx.save();ctx.clip(path);ctx.stroke(stone?path:deck);ctx.restore();
      }
    }
    const flights=[];
    for(const s of wall){
      ctx.save();
      if(s.shared)ctx.clip(circuits.at(-1));
      frame(s,len=>{
      if(!stone){
        // Short boards span the stringers, with paired pegs on the uprights.
        const n=Math.max(1,Math.round(len/.47)),step=len/n;
        ctx.save();ctx.globalAlpha=.58;
        ctx.beginPath();
        for(let i=0;i<n;i++){
          const u=i*step;
          ctx.moveTo(u,.42);ctx.lineTo(u,2.04);
          if(i%3===0){ctx.moveTo(u+.15,.78);ctx.lineTo(u+.12,1.49);}
          if(i%4===1){ctx.moveTo(u+.29,1.36);ctx.lineTo(u+.28,1.91);}
        }
        ctx.lineWidth=.034;ctx.strokeStyle=p.ink;ctx.stroke();
        ctx.restore();
        for(let i=1;i<n;i+=5)box(i*step-.1,1.95,.2,.25,beam,.046);
      }else{
      const n=Math.max(1,Math.round(len/1.32));
      ctx.save();ctx.globalAlpha=.38;
      for(let i=0;i<n;i++){
        const t=len*(i+.5)/n;
        stroke([[t,.58],[t,1.54]],.037);
        stroke([[t+.5,1.54],[t+.5,2.52]],.037);
      }
      stroke([[0,1.54],[len,1.54]],.042);
      ctx.restore();
      }
      const x=(s.a[0]+s.b[0])/2,y=(s.a[1]+s.b[1])/2;
      if(len<(s.ward?4.6:10)||flights.some(([u,v])=>Math.hypot(u-x,v-y)<25))return;
      // Leave the narrow lane between two curtain walls clear.
      if(!s.ward&&ward.some(({a,b})=>{
        const dx=b[0]-a[0],dy=b[1]-a[1];
        const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
        return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<5.6;
      }))return;
      flights.push([x,y]);
      // Broad stair parallel to the wall with a narrow stringer on either side.
      ctx.translate(len/2,stone?2.48:2.04);
      box(-2,0,4,1.36,stone?p.floor:plank,.095);
      for(let i=0;i<10;i++){
        const x=-1.92+i*.37;
        stroke([[x,.04],[x,1.32]],.038+.008*i);
      }
      box(-2,-.06,3.1,.14,stone?p.paper:beam,.055);
      box(-2,1.3,4,.14,stone?p.paper:beam,.055);
      });
      ctx.restore();
    }
    ctx.restore();
  }
  // Stroke each masonry layer across the entire junction before the next.
  ctx.lineCap='round';
  for(const [width,color] of [[stone?1.67:1.02,p.ink],[stone?1.28:.81,stone?p.faint:beam],[stone?.99:.54,stone?p.floor:oak]]){
    for(const s of wall)line(ctx,[s.a,s.b],width,color);
  }
  for(const s of wall)frame(s,length=>{
    const count=Math.max(1,Math.round(length/(stone?1.18:.54))),step=length/count;
    for(let i=0;i<count;i++){
      const u=(i+.5)*step;
      if(joined&&nearJoin(s,u,s.ward?1.22:.52))continue;
      if(stone){
        stroke([[u,-.12],[u,.57]],.046);
        box(u-step*.29,-.85,step*.58,.69,p.floor,.117);
        stroke([[u-step*.24,-.31],[u+step*.24,-.31]],.047);
      }else{
        // Bark around the cut end, a broken growth ring and a radial check.
        ctx.beginPath();ctx.arc(u,-.17,.28,0,Math.PI*2);
        ctx.fillStyle=beam;ctx.fill();ctx.strokeStyle=p.ink;ctx.lineWidth=.068;ctx.stroke();
        ctx.beginPath();ctx.arc(u,-.18,.213,0,Math.PI*2);
        ctx.fillStyle=i%4?sapwood:plank;ctx.fill();
        const a=i*2.39;
        ctx.beginPath();ctx.arc(u,-.18,.112,a+.52,a+5.61);
        ctx.lineWidth=.035;ctx.strokeStyle=mono?p.ink:beam;ctx.stroke();
        stroke([[u+.21*Math.cos(a),-.18+.21*Math.sin(a)],[u+.05*Math.cos(a),-.18+.05*Math.sin(a)]],.038);
        if(i%5===0){
          box(u-.14,.09,.28,.55,oak,.064);
          box(u-.14,.33,.28,.13,mono?p.faint:'#555657',.04);
        }
      }
    }
  });
  for(const {arc,p:center,radius} of towers){
    if(timberTown){
      const [x,y]=center;
      ctx.save();ctx.translate(x,y);
      const roof=new Path2D(),n=4,r=radius*.86;
      for(let i=0;i<n;i++)roof.lineTo(r*Math.cos((i+.5)*2*Math.PI/n),r*Math.sin((i+.5)*2*Math.PI/n));
      roof.closePath();
      const side=r/Math.SQRT2;
      for(const face of [oak,beam,mono?p.floor:'#a25e37',mono?p.paper:'#c27e48']){
        polygon(ctx,[[0,0],[-side,-side],[side,-side]],face,p.ink,.075);
        for(let j=1;j<=3;j++){
          const w=j*side/4;
          stroke([[-w,-w],[w,-w]],.04);
        }
        ctx.rotate(Math.PI/2);
      }
      ctx.strokeStyle=p.ink;ctx.lineWidth=.15;ctx.stroke(roof);
      box(-.22,-.22,.44,.44,beam);box(-.09,-.09,.18,.18,sapwood,.035);ctx.restore();continue;
    }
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
        box(-1.08,-1.23,2.16,2.09,oak,.14);
        for(let i=-.78;i<1;i+=.33)stroke([[i,-1.2],[i,.84]]);
        for(const k of [-1,1])stroke([[k,-1.17],[-k,.76]],.12);
      }
    });
  }
  for(const gate of all.filter(s=>s.door))frame(gate,length=>{
    gatehouse(ctx,length,stone,p,gate.ward);
  });
  ctx.restore();
}

function landscape(ctx,dungeon,index,palette,random,floor,walls,plants){
  const {width,height,enclosure}=dungeon.levels[index];
  const busy=new Set();
  function buffer(x,y,n){
    for(let u=x-n;u<=x+n;u++)for(let v=y-n;v<=y+n;v++)busy.add(key(u,v));
  }
  for(const r of dungeon.rooms)if(r.level===index)for(const [x,y] of r.cells)buffer(x,y,1);
  for(const c of [...dungeon.connections,...dungeon.entrances]){
    if(c.level===index&&c.path)for(const [x,y] of [...c.path,...(c.shoulders??[])])buffer(x,y,c.outdoor?Math.ceil((c.width??1)/2):1);
  }
  ctx.strokeStyle=palette.ink;ctx.lineWidth=.065;ctx.globalAlpha=.62;
  let count=0;
  for(let i=0;dungeon.settings.theme!=='settlement'&&i<120&&count<Math.min(7,Math.ceil(width*height/1300));i++){
    const x=4+Math.floor(random()*(width-8)),y=4+Math.floor(random()*(height-8));
    let clear=!dungeon.levels[index].rift?.river||Math.abs([x,y][dungeon.levels[index].rift.axis]-dungeon.levels[index].rift.at)>10;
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
  drawTrees(ctx,dungeon,floor,walls,palette,busy,plants);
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
    if(a.width||a.freeform)continue;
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

// Measure spacing from the occupied ends of a long symbol, not just
// its centre. Leave placement, hit testing and saved coordinates intact.
export function fitInteriorProps(room,clearance){
  const ends=room.assets.map(a=>{
    const wide=!!a.vertical!==(a.rotation%180===0);
    return (a.span===2?[-.5,0,.5]:[0]).map(t=>[a.x+(wide?t:0),a.y+(wide?0:t)]);
  });
  return room.assets.map((a,i)=>{
    if(a.width||a.freeform)return a;
    let scale=a.scale;
    for(const [x,y] of ends[i]){
      const edge=clearance(x,y);
      scale=Math.min(scale,(edge-.14)/.84);
      for(const [j,points] of ends.entries())if(j!==i){
        for(const [u,v] of points)scale=Math.min(scale,(Math.hypot(u-x,v-y)-.06)/1.74);
      }
    }
    return {...a,scale:Math.max(Math.min(.26,a.scale),scale)};
  });
}

// Clearance for scattered details only. Continuous floor art stays intact
// beneath the true silhouettes of furniture, lights and stairs.
export function detailMasks(props,lights,stairs){
  const layers=[];
  function reserve(x,y,w,h){
    let group=layers.find(g=>g.every(b=>Math.abs(b.x-x)>=w+b.w||Math.abs(b.y-y)>=h+b.h));
    if(!group)layers.push(group=[]);
    group.push({x,y,w,h});
  }
  for(const items of props.values())for(const a of items){
    const wide=!!a.vertical!==((a.rotation??0)%180===0);
    if(a.width){const b=bounds(a);reserve(a.x,a.y,b.width*.48,b.height*.48);continue;}
    const radius=a.scale*.84+.035;
    const extra=a.span===2?a.scale*.69:0;
    reserve(a.x,a.y,radius+(wide?extra:0),radius+(wide?0:extra));
  }
  for(const l of lights)if(l.fixture.symbol)reserve(l.x,l.y,.36,.36);
  for(const s of stairs){
    if(s.spiral){
      const radius=s.length*.46;
      layers.push([{x:s.x,y:s.y,w:radius,h:radius,round:true}]);
    }else for(const [x,y] of s.cells)reserve(x+.5,y+.5,.49,.49);
  }
  return layers;
}

function drawRoads(ctx,dungeon,palette,streets,town,heights){
  const runs=town?townStreets(streets):streets;
  function lanes(d){
    paintStreets(ctx,d,palette,runs);
    if(heights)for(const {width,points} of runs)gradePath(ctx,heights,points,width,palette,d.settings.palette==='ink');
  }
  if(isFort(dungeon.settings)){
    const settings={...dungeon.settings,landscape:fortGround(dungeon.settings)};
    if(settings.theme==='castle')settings.roadSurface??='stone';
    return lanes({...dungeon,settings});
  }
  if(town&&dungeon.settings.theme==='settlement')return lanes(dungeon);
  // Ink all verges before the pale beds so intersections remain open.
  const roadColour=dungeon.settings.palette==='ink'?palette.floor:dungeon.settings.landscape==='caves'?'#d3c4a9':'#ead4a9';
  const layers=town?[[.72,.055,palette.ink],[.34,.13,palette.ink],[.1,1,roadColour]]:
    [[.32,.21,palette.ink],[.12,1,palette.floor],[-.14,.045,palette.ink]];
  for(const [offset,opacity,color] of layers){
    ctx.globalAlpha=opacity;ctx.strokeStyle=color;
    for(const {road,width} of runs){ctx.lineWidth=width+offset;ctx.stroke(road);}
  }
  if(town){
    // A few short wheel ruts and flecks break up wide, flat areas of dirt.
    ctx.strokeStyle=palette.ink;ctx.globalAlpha=.14;
    for(const {road,width} of runs){
      ctx.setLineDash([.14,.44,.06,1.25,.27,.73]);ctx.lineWidth=.063;ctx.stroke(road);
      if(width<2)continue;
      ctx.setLineDash([.62,1.33,.19,1.57]);ctx.globalAlpha=.09;
      for(const side of [-1,1]){
        ctx.save();ctx.translate(side*.26,side*.29);ctx.stroke(road);ctx.restore();
      }
      ctx.globalAlpha=.14;
    }
  }
}

function stableLane(ctx,d,palette){
  const lanes=d.connections.filter(c=>c.outdoor&&c.level===0&&c.path&&c.kind!=='secret');
  if(!lanes.length)return;
  const owners=new Map(d.rooms.filter(r=>!r.level).flatMap(r=>r.cells.map(p=>[p.join(','),r.id])));
  const spans=doorways(d,0),streets=[];
  for(const c of lanes){
    const [a,b]=mouthsOf(c,owners);
    if(!a||!b)continue;
    const pts=c.path.slice(a.index,b.index).map(([x,y])=>[x+.5,y+.5]);
    for(const m of [a,b]){
      const {x,y}=spans.get(m.edge)??m;
      const i=m===a?0:pts.length-1;
      if(pts[i]){
        const axis=m.inside[0]===m.outside[0]?0:1;
        pts[i][axis]=[x,y][axis];
      }
      if(m===a)pts.unshift([x,y]);else pts.push([x,y]);
    }
    streets.push({pts,width:c.width??2});
  }
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  drawRoads(ctx,d,palette,streets,true);
  ctx.restore();
}

function drawYard(ctx,dungeon,levelIndex,palette,floor,walls,ground,buildings,plants,heights){
  // Dust, tufts of grass and the worn tracks between thresholds.
  const yard=rng(dungeon.seed+'/yard');
  const useStreets=isFort(dungeon.settings)||dungeon.settings.theme==='settlement';
  const town=dungeon.settings.theme==='settlement';
  ctx.save();
  if(!town){ctx.fillStyle=palette.ink;ctx.globalAlpha=isFort(dungeon.settings)?.046:.12;ctx.fill(ground);}
  ctx.fillStyle=palette.ink;
  if(!town)for(const id of floor){
    const [x,y]=unkey(id);
    ctx.globalAlpha=.36;
    if(yard()<.12){
      const u=x+yard(),v=y+yard();
      line(ctx,[[u-.18,v-.18],[u,v],[u+.1,v-.21]],.032,palette.ink);
      line(ctx,[[u,v],[u-.03,v-.28]],.024,palette.ink);
    }
    for(let i=0;i<3;i++)ctx.fillRect(x+yard(),y+yard(),.058,.045);
  }
  const streets=[],spans=doorways(dungeon,levelIndex);
  const owners=new Map(dungeon.rooms.filter(r=>r.level===levelIndex&&!openYard(r)).flatMap(r=>r.cells.map(p=>[p.join(','),r.id])));
  for(const c of [...dungeon.connections,...dungeon.entrances]){
    if(c.level!==levelIndex||!c.path||c.kind==='secret'||c.outdoor===false)continue;
    const road=new Path2D(),pts=c.path.map(([x,y])=>useStreets?[x+.5,y+.5]:[x+.46+yard()*.08,y+.46+yard()*.08]);
    // Align the road on both sides of each facade with the actual opening.
    for(const m of mouthsOf(c,owners)){
      const span=spans.get(m.edge);
      if(!span||span.slots.length===1)continue;
      const axis=m.inside[0]!==m.outside[0]?1:0;
      for(const i of [m.index-1,m.index])pts[i][axis]=axis?span.y:span.x;
    }
    if(town&&c.roomId){
      const {x,y,dx,dy,path}=approachPlan(dungeon,c);
      for(const [a,b] of path)pts.push([x+a*dx-b*dy,y+a*dy+b*dx]);
      pts.push([x+dx*(path.length+2),y+dy*(path.length+2)]);
    }
    if(useStreets){
      const drive=c.roadWidth?new Set():null;
      if(c.roadWidth)for(let i=1;i<c.path.length;i++){
        if(owners.has(c.path[i-1].join())||owners.has(c.path[i].join()))drive.add(i);
      }
      streets.push({pts,width:c.roadWidth??c.width??2,drive});continue;
    }
    road.moveTo(...pts[0]);
    for(let i=1;i<pts.length-1;i++){
      const [x,y]=pts[i],[u,v]=pts[i+1];
      road.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2);
    }
    road.lineTo(...pts.at(-1));
    const major=c.name==='Main gate'||[c.a,c.b].some(id=>dungeon.rooms.some(r=>r.id===id&&r.plannedRole===0));
    streets.push({road,width:c.width??(major?2.65:c.required?1.72:1.2)});
  }
  drawRoads(ctx,dungeon,palette,streets,useStreets,heights);
  if(heights&&town)relief(ctx,heights,dungeon.settings.palette==='ink',palette.ink,dungeon.seed,false);
  if(town)drawGrounds(ctx,dungeon,levelIndex,palette,plants);
  if(!town&&!isFort(dungeon.settings))landscape(ctx,dungeon,levelIndex,palette,yard,floor,walls,plants);
  ctx.restore();
  for(const r of dungeon.rooms)if(r.level===levelIndex&&isCourt(r))drawCourt(ctx,dungeon,r,palette);
  drawPlots(ctx,dungeon,palette,plants);
  ctx.save();ctx.translate(.34,.46);ctx.globalAlpha=.19;
  // Inner rings are open courts. Preserve the terrain beneath them.
  const shell=outlinePath(buildings);
  ctx.fillStyle=palette.ink;ctx.fill(shell,'evenodd');
  ctx.restore();
  ctx.fillStyle=palette.floor;ctx.fill(shell,'evenodd');

}

function outlinePath(rings){
  const path=new Path2D();
  for(const ring of rings){
    path.moveTo(...ring[0]);
    for(const point of ring.slice(1))path.lineTo(...point);
    path.closePath();
  }
  return path;
}

// Render only the open air and building silhouettes. Never downsample a
// finished lower map, which could expose keys, furniture or secret doors.
function paintPlants(ctx,plants,p,set,options={}){
  const items=plants.items();
  let moving=0;
  for(const a of items){
    if(a.hidden)continue;
    const field=options.terrain,at=field?.sample;
    const onHill=at&&(at(a.x,a.y)||at(a.x-a.width/2,a.y)||at(a.x+a.width/2,a.y)||
      at(a.x,a.y-a.depth/2)||at(a.x,a.y+a.depth/2));
    if(onHill){
      ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.width,a.depth);
      const shadow=ctx.createRadialGradient(.13,.18,.1,.13,.18,.63);
      shadow.addColorStop(0,'#24180e77');shadow.addColorStop(1,'#24180e00');
      ctx.fillStyle=shadow;ctx.fillRect(-.5,-.46,1.3,1.3);ctx.restore();
    }
    if(options.raisedPlants&&onHill||options.sway&&alive(a.type)&&moving++<72){
      options.motion?.push(a);
      continue;
    }
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.rotation*Math.PI/180);ctx.scale(a.width,a.depth);
    drawPlant(ctx,a.type,p,a.variant,set,a.id);ctx.restore();
  }
  options.onPlants?.(items);
}
function drawBelow(ctx,d,p,mono,desk){
  const plants=vegetation(d,0);
  const level=d.levels[0],floor=floorSet(d,0);
  const {rings,buildings,walls,towers}=contours(d,0);
  const ground=outlinePath(rings);
  ctx.save();ctx.globalAlpha=1;
  const town=d.settings.theme==='settlement';
  const fort=isFort(d.settings);
  if(town||fort)settlementTerrain(ctx,d,p,desk,floor,walls,plants);
  else if(!mono)terrain(ctx,ground,walls,p,d.settings,rng(d.seed+'/detail/0/'+d.illustrationRevision));
  if(!town&&!fort)drawTrees(ctx,d,floor,walls,p,undefined,plants);
  if(!town)drawGrounds(ctx,d,0,p,plants);
  if(!level.coast&&(level.riverBank||(!town&&level.rift?.river)))drawRiver(ctx,d,level,p,mono);
  if(buildings){
    ctx.save();
    if(!town){ctx.clip(ground,'evenodd');if(!fort){ctx.fillStyle=p.floor;ctx.fill(ground,'evenodd');}}
    drawYard(ctx,d,0,p,floor,walls,ground,buildings,plants);
    if(level.rift?.river)drawRiver(ctx,d,level,p,mono);
    ctx.restore();
  }
  if(level.coast)drawCoast(ctx,d,level,p,mono);
  paintPlants(ctx,plants,p,setFor(d.settings));
  drawWorks(ctx,d,level,p,mono,floor);
  if(level.rift?.river&&bridgeMaterial(d.settings)==='natural')drawBridges(ctx,d,level,riverCourse(d,level),p,mono);
  if(buildings){
    const stone=level.enclosure==='curtain';
    const ward=walls.filter(w=>w.ward);
    fortifications(ctx,walls.filter(w=>w.perimeter),towers,stone,p,!stone&&d.settings.theme==='settlement',ward);
    if(ward.length&&!ward[0].shared)fortifications(ctx,ward,[],true,p);
  }
  const courts=d.rooms.filter(r=>!r.level&&(openYard(r)||r.purpose==='Cloister'));
  const shells=buildings??rings;
  const roof=outlinePath(shells);
  for(const r of courts){
    if(r.purpose==='Cloister'){
      // Keep the open garden visible through the centre of an abbey.
      for(const [x,y] of r.cells)roof.rect(x,y,1,1);
      ctx.fillStyle=p.floor;ctx.fillRect(r.x,r.y,r.w,r.h);
    }
    if(r.extraFeatures?.some(f=>f.motif))drawLandmark(ctx,d,r,p,mono);
  }
  ctx.save();ctx.clip(roof,'evenodd');
  ctx.fillStyle=mono?p.floor:'#b6a18b';ctx.fillRect(-2,-2,level.width+4,level.height+4);
  // Staggered courses of tiles clipped to the outer roof, with a darker
  // eave. No room boundaries are used to lay out the shingles.
  ctx.strokeStyle=p.ink;ctx.globalAlpha=.46;ctx.lineWidth=.05;
  ctx.beginPath();
  for(let j=0;j<level.height*2;j++){
    const y=j*.5;
    ctx.moveTo(0,y);ctx.lineTo(level.width,y);
    for(let x=j%2*.47;x<level.width;x+=.94){ctx.moveTo(x,y);ctx.lineTo(x,y+.5);}
  }
  ctx.stroke();
  // Shade the roof planes of detached buildings. Each ridge follows the
  // long axis of its own exterior, even on a round or chamfered tower.
  if(buildings)for(const ring of shells){
    const xs=ring.map(v=>v[0]),ys=ring.map(v=>v[1]);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    const a=Math.max(w,h)/2,b=Math.min(w,h)/2,ridge=Math.max(0,a-b);
    ctx.save();ctx.clip(outlinePath([ring]));
    ctx.translate(x+w/2,y+h/2);if(h>w)ctx.rotate(-Math.PI/2);
    ctx.globalAlpha=.18;
    polygon(ctx,[[-a,b],[a,b],[ridge,0],[-ridge,0]],p.ink);
    ctx.globalAlpha=.24;
    polygon(ctx,[[-a,-b],[a,-b],[ridge,0],[-ridge,0]],p.floor);
    ctx.globalAlpha=.64;
    for(const sign of [-1,1]){
      line(ctx,[[sign*a,-b],[sign*ridge,0],[sign*a,b]],.085,p.ink);
    }
    if(ridge)line(ctx,[[-ridge,0],[ridge,0]],.16,p.ink);
    ctx.restore();
  }
  const edge=outlinePath(shells);
  ctx.lineWidth=.42;ctx.globalAlpha=.34;ctx.stroke(edge);
  ctx.restore();
  ctx.strokeStyle=p.ink;ctx.lineWidth=.11;ctx.stroke(edge);
  ctx.fillStyle=p.paper;ctx.globalAlpha=.33;
  ctx.fillRect(-2,-2,level.width+4,level.height+4);
  ctx.restore();
}

export function drawMapItem(ctx,asset,set,palette,settings,room,mono){
  if(set!=='original'||!ASSET_IDS.includes(asset.type)){
    ctx.save();ctx.translate(asset.x,asset.y);ctx.rotate(asset.rotation*Math.PI/180);
    if(asset.tucked)ctx.translate(0,asset.zone==='Supper'?.26:.09);
    const large=['table','chair','armchair','bed','canopybed','nightstand','cot','stool','banquet'].includes(asset.type);
    const size=asset.type==='roundtable'&&asset.zone==='Supper'?1.36:Math.max(large?1.06:0,asset.scale*1.66);
    const stretch=asset.span===2?1.84:1;
    if(set==='oak'&&asset.onSurface)fitOak(ctx,asset.type,asset.width);
    else if(set==='oak'&&asset.width)ctx.scale(asset.width,asset.depth);
    else if(asset.width)ctx.scale(asset.width*.94,asset.depth*.94);
    else if((set==='oak'||Object.hasOwn(fixtures,asset.type))&&sizes[asset.type])ctx.scale(...oakDimensions(asset));
    else ctx.scale(size*(asset.vertical?1:stretch),size*(asset.vertical?stretch:1));
    symbol(ctx,asset.type,set,palette,set==='oak'?variantFor(asset,room,settings):asset.variant,{
      theme:room.siteTheme??settings.theme,condition:settings.condition,
      purpose:room.purpose,rotation:asset.rotation,aspect:asset.width?asset.width/asset.depth:1
    });
    ctx.restore();surface(ctx,asset,set,palette);return;
  }
  return (async()=>{
  const image=await images.get(`${asset.type}-${asset.variant??0}`);if(!image)return;
  ctx.save();ctx.translate(asset.x,asset.y);ctx.rotate(asset.rotation*Math.PI/180);if(asset.width)ctx.scale(asset.width,asset.depth);
  const size=asset.width?.94:asset.scale*1.6;
  if(asset.span===2)ctx.scale(asset.vertical?1:1.7,asset.vertical?1.7:1);
  const sprite=mono?inkAsset(image):image;
  ctx.drawImage(sprite,-size/2,-size/2,size,size);ctx.restore();
  surface(ctx,asset,set,palette);
  })();
}

export async function renderMap(canvas,dungeon,levelIndex=0,options={}) {
  const fullMap=dungeon,globalLevel=levelIndex;
  const origin=dungeon.levels[levelIndex].origin??0;
  dungeon=locationView(dungeon,levelIndex);
  levelIndex-=origin;
  const set=setFor(dungeon.settings),style=doorFor(dungeon.settings);
  if(set==='original')await preloadAssets();
  const level=dungeon.levels[levelIndex];if(!level)throw new Error('Unknown dungeon floor.');
  const cell=options.cell??28,gm=options.gm??true,palette={...(PALETTES[dungeon.settings.palette]??PALETTES.parchment),illustrated:set==='illustrated'||set==='oak'};
  const dimensions=levelDimensions(level,cell),crop=options.crop;
  canvas.width=crop?.width??dimensions.width;canvas.height=crop?.height??dimensions.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.clearRect(0,0,canvas.width,canvas.height);
  if(!options.desk){ctx.fillStyle=palette.paper;ctx.fillRect(0,0,canvas.width,canvas.height);}
  ctx.save();
  if(crop)ctx.translate(-crop.x,-crop.y);
  ctx.scale(cell,cell);ctx.translate(2,2);ctx.lineCap='round';ctx.lineJoin='round';
  const floor=floorSet(dungeon,levelIndex),paperNoise=rng(dungeon.seed+'/paper/'+levelIndex),random=rng(`${dungeon.seed}/ink/${levelIndex}/${dungeon.illustrationRevision??0}`);
  const mono=dungeon.settings.palette==='ink';
  if(!mono&&!options.desk){
  const wash=ctx.createRadialGradient(level.width*.46,level.height*.4,1,level.width*.5,level.height*.5,Math.hypot(level.width,level.height)*.62);
  wash.addColorStop(0,palette.floor);wash.addColorStop(.69,palette.paper);wash.addColorStop(1,palette.faint);
  ctx.fillStyle=wash;ctx.fillRect(-2,-2,level.width+4,level.height+4);
  ctx.fillStyle=palette.ink;ctx.globalAlpha=.13;
  for(let i=0;i<level.width*level.height*3;i++)ctx.fillRect(paperNoise()*level.width,paperNoise()*level.height,.02+paperNoise()*.06,.02);
  }
  const {rings,walls:physicalWalls,buildings,towers,gallery=[],falls=[]}=contours(dungeon,levelIndex);
  const naturalBridge=level.rift&&bridgeMaterial(dungeon.settings)==='natural'&&dungeon.settings.bridgeStyle!=='none';
  // Preserve the movement boundary, but let the outcrop form the visible edge.
  const walls=naturalBridge?openBanks(dungeon,level,physicalWalls,true):physicalWalls;
  const ground=outlinePath(rings);
  const town=!levelIndex&&dungeon.settings.theme==='settlement';
  if(level.storey)drawBelow(ctx,dungeon,palette,mono,options.desk);
  const detail=rng(dungeon.seed+'/detail/'+levelIndex+'/'+dungeon.illustrationRevision);
  ctx.globalAlpha=1;
  const buried=inRock(dungeon.settings,levelIndex);
  const fort=!levelIndex&&isFort(dungeon.settings);
  const country=!buried&&['inn','palace','temple'].includes(dungeon.settings.theme);
  const plants=vegetation(dungeon,levelIndex);
  const outside=levelIndex&&country?vegetation(dungeon,0):plants;
  const lair=isDen(dungeon.settings.theme)&&!mono;
  const crags=lair&&finishFor(dungeon.settings)==='match';
  const habitat=lair&&(!dungeon.settings.floorStyle||dungeon.settings.floorStyle==='match');
  if(crags)lairBackground(ctx,dungeon,level,walls,options.desk);
  else if(buried)bedrock(ctx,dungeon,level,ground,palette);
  else if(country){
    const landscape=dungeon.settings.theme==='temple'?templeGround(dungeon.settings):dungeon.settings.innSetting??'fields';
    settlementTerrain(ctx,{...dungeon,settings:{...dungeon.settings,landscape}},palette,options.desk,levelIndex?floorSet(dungeon,0):floor,levelIndex?contours(dungeon,0).walls:walls,outside);
  }
  else if(town||fort)settlementTerrain(ctx,dungeon,palette,options.desk,floor,walls,plants);
  else if(!mono)terrain(ctx,ground,walls,palette,dungeon.settings,detail);
  if(!crags&&!buildings&&!level.storey)hatch(ctx,walls,palette.ink,rng(dungeon.seed+'/hatch/'+levelIndex+'/'+dungeon.illustrationRevision));
  if(!levelIndex&&!town&&!fort&&!country&&!buried)drawTrees(ctx,dungeon,floor,walls,palette,undefined,plants);
  if(!town)drawGrounds(ctx,dungeon,country?0:levelIndex,palette,outside);
  if(outside!==plants)paintPlants(ctx,outside,palette,set);
  if(country&&dungeon.settings.theme==='inn')stableLane(ctx,dungeon,palette);
  for(const r of dungeon.rooms)if(r.level===levelIndex&&r.structure==='openGallery'){
    ctx.save();ctx.fillStyle=mono?palette.floor:'#b8a281';ctx.strokeStyle=palette.ink;
    ctx.fillRect(r.x+2,r.y+2,r.w-4,r.h-4);
    ctx.globalAlpha=.32;ctx.lineWidth=.04;
    for(let y=2;y<r.h-2;y++)for(let x=2;x<r.w-2;x++)ctx.strokeRect(r.x+x,r.y+y,1,1);
    ctx.lineWidth=.35;ctx.strokeRect(r.x+2,r.y+2,r.w-4,r.h-4);ctx.restore();
  }
  const tones=biome(dungeon.settings.theme,mono);
  const rock=tones?{...palette,paper:tones[2],ink:tones[3]}:palette;
  ctx.globalAlpha=1;
  const finish=finishFor(dungeon.settings);
  if(!crags&&['match','rock','rubble','basalt'].includes(finish))drawBanks(ctx,walls,buried?biome('caves',mono):tones,rng(dungeon.seed+'/banks/'+levelIndex),dungeon.settings.theme,level);
  const elevationField=options.terrain??heightMap(fullMap,globalLevel);
  if(elevationField)relief(ctx,elevationField,mono,palette.ink,dungeon.seed,town?'banks':true);
  if(level.riverBank||level.rift?.river){
    if(!level.coast&&(!town||level.riverBank))drawRiver(ctx,dungeon,level,palette,mono);
  }else drawChannel(ctx,dungeon,level,tones);
  if(!town&&!fort){ctx.fillStyle=tones?.[0]??palette.floor;ctx.fill(ground,"evenodd");}

  ctx.save();
  if(!town)ctx.clip(ground,"evenodd");
  const lights=lightsFor(fullMap,globalLevel,physicalWalls,floor);
  if(buildings)drawYard(ctx,dungeon,levelIndex,palette,floor,walls,ground,buildings,plants,elevationField);
  if(town&&level.rift?.river)drawRiver(ctx,dungeon,level,palette,mono);
  if(level.coast)drawCoast(ctx,dungeon,level,palette,mono);
  for(const [size,opacity] of mono?[[.48,.085]]:[[1.24,.065],[.84,.10],[.56,.16]]){
    ctx.globalAlpha=opacity;
    for(const s of walls)if(s.door!==1)line(ctx,[s.a,s.b],size,palette.ink);
  }
  ctx.globalAlpha=1;
  const natural=SITE_TYPES[dungeon.settings.theme].natural;
  const building=architecture(dungeon.settings.theme);
  building.floor=floorMaterial(dungeon,levelIndex,building.floor);
  building.wall=finish==='match'?wallMaterial(dungeon,levelIndex,building.wall):finish;
  const rooms=dungeon.rooms.filter(r=>r.level===levelIndex);
  const finishes=finishPlan(dungeon,rooms,{...building,door:style});
  const flights=stairPlan(fullMap);
  const field=conditionField(dungeon,levelIndex);
  const clearance=wallClearance(walls);
  const props=new Map(rooms.map(room=>[room.id,natural?fitCaveProps(room,clearance):fitInteriorProps(room,clearance)]));
  const masks=detailMasks(props,lights,rooms.flatMap(r=>flights.get(r.id)??[]));
  const outsideTracks=trackKind(dungeon.settings);
  ctx.restore();
  ctx.save();ctx.clip(ground,'evenodd');
  const surface=rng(dungeon.seed+'/paving/'+levelIndex);
  const paving=buildings?new Set(dungeon.rooms.filter(r=>r.level===levelIndex&&!openYard(r)).flatMap(r=>r.cells.map(p=>key(...p)))):floor;
  if(buildings)for(const c of dungeon.connections)if(c.level===levelIndex&&c.outdoor===false)
    for(const p of [...c.path,...(c.shoulders??[])])paving.add(key(...p));
  for(const p of gallery)paving.add(key(...p));
  ctx.save();
  ctx.strokeStyle=palette.ink;ctx.fillStyle=palette.ink;ctx.lineWidth=.027;
  ctx.globalAlpha=.19;
  const yard=new Set(rooms.filter(r=>r.structure==='coachYard').flatMap(r=>r.cells.map(p=>key(...p))));
  for(const r of rooms)if(r.structure==='coachYard'){
    ctx.save();const shape=new Path2D();
    for(const [x,y] of r.cells)shape.rect(x,y,1,1);
    ctx.clip(shape);drawCourt(ctx,dungeon,r,palette);ctx.restore();
  }
  // On enclosed maps the ground clip follows the town wall. Trim the
  // square floor tiles to the actual facades, including courtyard holes.
  if(buildings)ctx.clip(outlinePath(buildings),'evenodd');
  for(const id of paving){
    if(yard.has(id))continue;
    const [x,y]=unkey(id),material=building.floor;
    const finish=finishes.cells.get(id)??finishes.defaults;
    if(finish.wall==='yardRail'||finish.wall==='yardPicket'){
      ctx.fillStyle=mono?palette.faint:'#ab8855';ctx.globalAlpha=.32;ctx.fillRect(x,y,1,1);
      ctx.fillStyle=palette.ink;ctx.globalAlpha=.19;
      for(let j=0;j<4;j++)ctx.fillRect(x+surface(),y+surface(),.087,.043);
      continue;
    }
    if(floorTile(ctx,x,y,finish,palette,dungeon.seed))continue;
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

  if(habitat)lairFloor(ctx,dungeon,levelIndex,rooms,floor,walls);
  grandFloors(ctx,dungeon,rooms,palette,mono);
  // Carry the approach surface from the mouth to the first room, fading indoors.
  if(!levelIndex&&!town)for(const e of dungeon.entrances)blendThreshold(ctx,dungeon,e,palette,approachPlan(dungeon,e));
  if(!town&&buildings&&level.rift?.river)drawRiver(ctx,dungeon,level,palette,mono);
  if(!levelIndex)for(const e of dungeon.entrances){
    const {grassy,x,y,dx,dy}=approachPlan(dungeon,e);
    if(!grassy)continue;
    ctx.save();
    ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
    const shade=ctx.createLinearGradient(0,0,-3,0);
    shade.addColorStop(0,mono?palette.faint+'00':'#9da86d00');
    shade.addColorStop(.52,mono?palette.faint:'#9da86d');shade.addColorStop(1,mono?palette.faint+'00':'#9da86d00');
    ctx.fillStyle=shade;ctx.globalAlpha=.65;
    ctx.fillRect(-3,-1.6,3,3.2);
    ctx.restore();
  }
  if(options.grid&&!town){
    ctx.save();ctx.globalAlpha=.2;
    for(const id of floor){const [x,y]=unkey(id);ctx.strokeStyle=palette.faint;ctx.lineWidth=.01;ctx.strokeRect(x,y,1,1);}ctx.restore();
  }
  // The uncovered approach extends beyond the ground clip.
  if(outsideTracks)ctx.restore();
  const freeFloor=(x,y)=>{
    for(const layer of masks)for(const b of layer){
      if(Math.abs(x-b.x)<b.w+.22&&Math.abs(y-b.y)<b.h+.22)return 0;
    }
    return clearance(x,y);
  };
  wearRoutes(ctx,dungeon,levelIndex,field,palette,mono,freeFloor);
  if(outsideTracks){ctx.save();ctx.clip(ground,'evenodd');}
  if(elevationField&&!buildings){
    for(const c of [...dungeon.connections,...dungeon.entrances]){
      if(c.level!==levelIndex||!c.path||c.kind==='secret')continue;
      gradePath(ctx,elevationField,c.path.map(([x,y])=>({x:x+.5,y:y+.5})),c.width??1,palette,mono);
    }
    relief(ctx,elevationField,mono,palette.ink,dungeon.seed,false);
  }
  if(!habitat||['wolf','kobold'].includes(dungeon.settings.theme))denFloor(ctx,dungeon,levelIndex,rooms,palette,mono);
  drawRockfalls(ctx,dungeon,falls,rock,mono);
  if(dungeon.settings.theme!=='mine')drawWorks(ctx,dungeon,level,palette,mono);
  const wet=dungeon.environment?.state==='high'?new Set(dungeon.environment.affectedRoomIds):new Set();
  for(const room of rooms){
    ctx.save();
    if(room.shape==='joined'||room.structure==='keep'||room.shape==='gallery'){
      const clip=new Path2D();
      for(const [x,y] of room.cells)clip.rect(x,y,1,1);
      ctx.clip(clip);
    }
    if(!['Training Yard','Inner Bailey','Muster Yard'].includes(room.purpose)&&(dungeon.settings.theme!=='settlement'||!openYard(room)))wearRoom(ctx,dungeon,room,habitat?{...palette,lair:true,floor:rock.paper,ink:rock.ink}:palette,mono,field.get(room.id));
    const condition=dungeon.settings.condition;
    // Keep the main floor design readable. Never stack two rugs or diagrams.
    const landmark=room.extraFeatures?.some(f=>f.motif);
    if(!['temple','palace','civic'].includes(room.siteTheme??dungeon.settings.theme)&&!['openGallery','coachYard','passage'].includes(room.structure)&&dungeon.settings.theme!=='cellars'&&!landmark&&!mono&&!natural&&!openYard(room)&&room.w>=5&&room.h>=5&&!wet.has(room.id)&&
      ['maintained','abandoned','evacuated','haunted','outlaws','undead','ruined'].includes(condition)&&
      !(condition==='maintained'&&['authority','worship','defense','knowledge'].includes(room.zone)&&Math.min(room.w,room.h)>=7)){
      const fitted=room.assets.some(o=>['bed','canopybed','pantryrack','memorial'].includes(o.type));
      if(!fitted&&room.purpose!=='Stables')inlay(ctx,room,palette,dungeon.settings.theme,detail,condition!=='maintained');
    }
    if(room.purpose==='Hearing Hall'&&(room.siteTheme??dungeon.settings.theme)==='civic')hearingFloor(ctx,room,palette,mono);
    if(room.purpose==='Stables'&&(room.siteTheme??dungeon.settings.theme)==='inn')stableBedding(ctx,room,palette,mono);
    if(landmark){
      drawLandmark(ctx,dungeon,room,palette,mono,lights);
      if(!habitat&&dungeon.settings.theme==='dragon'&&/Hoard|Coin|Tribute|Ransom|Trophy/.test(room.purpose))
        dragonTreasure(ctx,dungeon,room,mono);
    }
    else if(!habitat)caveFloor(ctx,dungeon,room,tones);
    const cistern=dungeon.settings.theme==='sewer'&&basinRadius(room);
    if(wet.has(room.id)||!cistern&&(SITE_TYPES[dungeon.settings.theme].rooms[room.templateIndex]?.[3]??room.purpose)==='Underground Pool')pool(ctx,room,rng(dungeon.seed+'/pool/'+room.id),mono,condition);
    ctx.restore();
  }
  if(dungeon.settings.theme==='sewer')drawSewer(ctx,dungeon,level,palette,mono);
  if(dungeon.settings.theme==='mine')drawWorks(ctx,dungeon,level,palette,mono,floor,lights);
  ctx.restore(); // ground
  if(naturalBridge){
    if(level.rift.river)drawBridges(ctx,dungeon,level,riverCourse(dungeon,level),palette,mono);
    else drawRiftArches(ctx,dungeon,level,palette,mono);
  }
  // Straddle the clip boundary with a single worn patch on rough trails.
  if(!levelIndex&&!town&&!mono)for(const e of dungeon.entrances){
    const plan=approachPlan(dungeon,e);
    if(plan.kind==='scree'||dungeon.settings.theme==='ghoul')trailEdge(ctx,dungeon,e,palette,plan);
  }
  // Cover the path, sleepers and floor shading with the uninterrupted channel.
  if(level.rift && dungeon.settings.bridgeStyle==='none' && !buildings){
    if(level.rift.river)drawRiver(ctx,dungeon,level,palette,mono);
    else drawChannel(ctx,dungeon,level,tones);
  }
  // Generated furnishings stay clipped to floors. Manual items can cross
  // thresholds and sit outdoors, with their own layer above the architecture.
  async function drawFurniture(manual){
    ctx.save();
    if(!manual)ctx.clip(ground,'evenodd');
    for(const room of rooms){
      const items=props.get(room.id).filter(a=>!a.hidden&&(!!a.freeform&&!furRugs.includes(a.type))===manual);
      for(const asset of items)underlay(ctx,asset,palette,room);
      items.sort((a,b)=>Number(furRugs.includes(b.type))-Number(furRugs.includes(a.type)));
      for(const asset of items){
        const pending=drawMapItem(ctx,asset,set,palette,dungeon.settings,room,mono);
        if(pending)await pending;
      }
      if(!manual)for(const s of flights.get(room.id)??[])drawFlight(ctx,s,palette,mono,['inn','mine','settlement','hideout'].includes(dungeon.settings.theme));
    }
    ctx.restore();
  }
  await drawFurniture(false);
  if(buildings){
    const stone=level.enclosure==='curtain';
    const ward=walls.filter(s=>s.ward);
    fortifications(ctx,walls.filter(s=>s.perimeter),towers,stone,palette,!stone&&dungeon.settings.theme==='settlement',ward);
    if(ward.length&&!ward[0].shared)fortifications(ctx,ward,[],true,palette);
  }
  // Ink the continuous backing first. Otherwise the round cap of
  // each new segment paints a black disc over the previous stone.
  const faces=walls.filter(s=>!s.perimeter&&!s.ward);
  const treatments=new Map(faces.map(s=>[s,finishes.face(s)]));
  for(const s of faces)if(s.door!==1)line(ctx,[s.a,s.b],crags?.085:treatments.get(s).wall==='cyclopean'?.46:natural?.32:.29,crags?'#14121b':rock.ink);
  if(!crags)for(const s of faces)if(!s.door&&!s.window)inkWall(ctx,s,random,rock,treatments.get(s).wall,style);
  for(const s of faces)if(s.door)inkWall(ctx,s,random,palette,treatments.get(s).wall,treatments.get(s).door);
  for(const s of faces)if(s.window)drawWindow(ctx,s,palette,mono);



  drawFixtures(ctx,lights,palette,mono);
  await drawFurniture(true);
  if(options.roofs&&buildings&&dungeon.settings.theme==='settlement')roofscape(ctx,dungeon,buildings,palette,mono,options.reveal);
  paintPlants(ctx,plants,palette,set,elevationField?{...options,terrain:elevationField}:options);
  if(town&&options.grid){
    ctx.save();ctx.globalAlpha=.3;ctx.strokeStyle=palette.ink;ctx.lineWidth=.022;
    ctx.beginPath();
    for(let x=-2;x<=level.width+2;x++){ctx.moveTo(x,-2);ctx.lineTo(x,level.height+2);}
    for(let y=-2;y<=level.height+2;y++){ctx.moveTo(-2,y);ctx.lineTo(level.width+2,y);}
    ctx.stroke();ctx.restore();
  }
  if(options.lit){
    ctx.save();if(!town)ctx.clip(ground,'evenodd');
    illuminate(ctx,dungeon,levelIndex,physicalWalls,gm,lights);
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
    }
    if(!options.separateKeys)for(const {room,x,y,limit} of roomKeys(dungeon,levelIndex,lights)){
      drawRoomKey(ctx,room,x,y,Math.min(limit,room.number>99?.88:.73),palette,room.id===options.selected);
    }
  }
  ctx.restore();return dimensions;
}

export function roomAt(dungeon,levelIndex,x,y,includeDock=false) {
  if(includeDock&&dungeon.levels[levelIndex]?.coast==='coast'){
    const e=dungeon.entrances.find(q=>q.level===levelIndex);
    if(e?.opening&&onPier(dungeon.levels[levelIndex],e.opening,x-2,y-2))return dungeon.rooms.find(r=>r.id===e.roomId);
  }
  const gx=Math.floor(x)-2,gy=Math.floor(y)-2;
  return dungeon.rooms.find(r=>r.level===levelIndex&&r.cells.some(p=>p[0]===gx&&p[1]===gy));
}

export function canvasBlob(canvas,type='image/png') {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(!blob)return reject(new Error('The browser could not encode the map.'));
    if(type==='image/webp'&&blob.type!==type)return reject(new Error('This browser cannot export WebP. Try PNG instead.'));
    resolve(blob);
  },type,type==='image/webp' ? .94 : undefined));
}
