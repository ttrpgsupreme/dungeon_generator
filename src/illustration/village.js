import {fortGround,isFort} from '../core/fort.js';
import {field} from './field.js';
import {rng,key} from '../core/random.js';
import {approachPlan} from '../core/approach.js';
import {riverCourse} from './river.js';
import {tree} from './woodland.js';
import {coastFrame} from '../core/coast.js';
import {symbol,setFor} from './symbols.js';

const yards=[
  [/Market Green/,['well','handcart','basket']],
  [/Inn|Hostel|Brewhouse|Boarding/,['casks','bench','trough']],
  [/Cottage|Farmhouse|Weaver/,['washing','garden','woodpile']],
  [/Granary|Mill|Cropland|Bakehouse/,['sacks','handcart','straw']],
  [/Pen|Goat|Stable|Dairy/,['trough','bucket','straw']],
  [/Smithy|Smelter|Sawmill|Bowyer/,['woodpile','anvil','planks']],
  [/Trading|Caravan|Lodge/,['handcart','cargo','casks']],
  [/Temple|Shrine|Hall/,['bench','sundial','wreath']],
  [/Pottery|Apothecary|Orchard/,['jars','garden','basket']]
];

// Reserve half-tile patches using the live edited map. No room contents
// or scenery are copied into the save file.
export function villageSites(d,floor,walls){
  const fort=isFort(d.settings);
  const level=d.levels[0],{width:w,height:h}=level,type=fort?fortGround(d.settings):d.settings.landscape;
  const rand=rng(d.seed+'/commons'),sites=[],stride=w*2,used=new Uint8Array(stride*h*2);
  const plots=d.rooms.filter(r=>!r.level);
  const formal=['palace','temple'].includes(d.settings.theme);
  const verge=[];
  function box(x,y,a,b,paint=true){
    const l=Math.max(0,Math.floor((x-a)*2)),r=Math.min(stride,Math.ceil((x+a)*2));
    const t=Math.max(0,Math.floor((y-b)*2)),bottom=Math.min(h*2,Math.ceil((y+b)*2));
    if(!paint&&(x-a<0||y-b<0||x+a>w||y+b>h))return false;
    for(let i=t;i<bottom;i++){
      if(paint)used.fill(1,i*stride+l,i*stride+r);
      else for(let j=l;j<r;j++)if(used[i*stride+j])return false;
    }
    return true;
  }
  function add(kind,x,y,a,b=a,angle=0){
    if(!box(x,y,a,b,false))return false;
    box(x,y,a,b);sites.push({kind,x,y,a,b,angle});return true;
  }
  for(const r of plots)box(r.cx+.5,r.cy+.5,r.w/2+.36,r.h/2+.36);
  for(const c of [...d.connections,...d.entrances]){
    if(c.level!==0||!c.path)continue;
    const pad=Math.max(c.roadWidth??0,c.width??2)/2+.42;
    for(const [x,y] of c.path)box(x+.5,y+.5,pad,pad);
    for(let i=2;i<c.path.length-2;i+=4){
      const [x,y]=c.path[i],[u,v]=c.path[i+1];
      verge.push({x:x+.5,y:y+.5,dx:u-x,dy:v-y,pad});
    }
    if(c.roomId){
      const {x,y,dx,dy,path}=approachPlan(d,c);
      const margin=d.settings.theme==='settlement'?pad:4.5;
      for(const [a,b] of path)box(x+a*dx-b*dy,y+a*dy+b*dx,margin,margin);
    }
  }
  for(const wall of walls)if(wall.perimeter||wall.ward){
    const [x,y]=wall.a,[u,v]=wall.b,n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)*2));
    const pad=wall.door?(wall.ward?2.2:3.85):1.1;
    const deck=wall.perimeter&&!wall.door&&level.enclosure==='palisade';
    const length=Math.hypot(u-x,v-y)||1;
    for(let i=0;i<=n;i++){
      const cx=x+(u-x)*i/n,cy=y+(v-y)*i/n;
      box(cx,cy,pad,pad);
      if(deck){
        const stair=length>=10&&Math.abs(i/n-.5)*length<=2.25;
        const offset=stair?1.75:1.15;
        box(cx-(v-y)*offset/length,cy+(u-x)*offset/length,offset+.1,offset+.1);
      }
    }
  }
  if(level.coast){
    const {toMap,length,depth}=coastFrame(level);
    const [x,y]=toMap(depth/2,length/2);
    const horizontal=['north','south'].includes(level.coastSide);
    box(x,y,horizontal?w/2:depth/2+1,horizontal?depth/2+1:h/2);
  }else if(level.riverBank||level.rift?.river){
    const river=riverCourse(d,level);
    for(let t=-2;t<river.length+2;t+=.5){
      const [x,y]=river.point(t),a=river.radius(t)+1.45;
      box(x,y,a,a);
    }
  }
  // Reserve the exposed stretches of the formation before scattering trees.
  if(level.geography){
    const roll=rng(d.seed+'/outcrops');
    for(const radius of [6.2,3.8,1.75,.87]){
      for(let i=0;i<w*h/9;i++){
        const x=roll()*w,y=roll()*h;
        const distance=Math.abs(y-fault(level,x));
        if(distance>radius+2.8||roll()<distance/(radius+4))continue;
        const r=radius*(.74+.46*roll());
        add(level.geography,x,y,r,r,Math.atan(fault(level,x+.5)-fault(level,x-.5))+roll()*.9-.45);
      }
    }
  }
  const cave=type==='caves',forest=type==='forest',mountains=type==='mountains';
  // Find a clear side yard, align the prop to its wall and leave doors free.
  function beside(r,kind,a,b,reach){
    const sides=rand.shuffle([0,1,2,3]);
    for(let i=0;i<20;i++){
      const side=sides[i%4],vertical=side%2,sign=side<2?1:-1;
      const offset=(vertical?r.w:r.h)/2+b+.65+rand()*reach;
      const along=(rand()-.5)*(vertical?r.h:r.w);
      const x=r.cx+.5+(vertical?sign*offset:along),y=r.cy+.5+(vertical?along:sign*offset);
      if(add(kind,x,y,vertical?b:a,vertical?a:b,side*Math.PI/2))return true;
    }
    return false;
  }
  for(const r of plots){
    const choice=fort?['woodpile','bench','casks']:formal?['garden','bench','sundial']:yards.find(([re])=>re.test(r.purpose))?.[1]??['bench','bucket','cargo'];
    const kind=r.purpose==='Market Green'?'well':cave&&choice.includes('sundial')?'bench':rand.pick(choice);
    if(rand()<.8||kind==='well'){
      const long=['washing','garden','woodpile','bench'].includes(kind);
      beside(r,cave&&kind==='garden'?'caps':kind,long?1.65:1.04,kind==='well'?1.12:.86,kind==='well'?1.6:.42);
    }
    if(!fort&&!formal&&!cave&&(/Farmhouse|Cottage|Pen|Cropland|Stable|Orchard|Inn/.test(r.purpose)||rand()<.18)){
      beside(r,'fence',2.5,.78,3.1);
    }
    if(!cave&&rand()<(forest?.95:.73)){
      const radius=1.16+rand()*.98;
      beside(r,'tree',radius,radius,3.2);
    }
    for(let i=0;i<2;i++)beside(r,cave?'fungi':'bush',.48+rand()*.38,.52,1.9);
  }
  // Broken hedgerows and tufts grow beside long runs, with gaps at junctions.
  for(const {x,y,dx,dy,pad} of rand.shuffle(verge)){
    if(rand()>.43)continue;
    const offset=(rand()<.5?1:-1)*(pad+1.32);
    for(let i=-1;i<=1;i++){
      const u=x+dy*offset+i*dx*1.2,v=y-dx*offset+i*dy*1.2;
      add(cave?'stone':'bush',u,v,.33+rand()*.19);
    }
  }
  // Reserve whole farm lots at the fringe. Furrows never pass underneath
  // buildings, roads, defensive walls or the channel.
  if(!fort&&!formal&&type==='fields'){
    const limit=Math.ceil((w+h)/28);
    for(let i=0,n=0;i<180&&n<limit;i++){
      const side=rand.int(0,3),a=rand.int(5,9),b=rand.int(4,6);
      const x=side<2?rand.int(a,w-a):side===2?a:w-a;
      const y=side>=2?rand.int(b,h-b):side===0?b:h-b;
      if(!floor.has(key(x,y))&&add('field',x,y,a,b))n++;
    }
  }
  // Larger trees and rock outcrops grow in stands. Separate small
  // undergrowth fills pockets along lanes and between buildings.
  const area=w*h;
  if(fort){
    // Small encampment details and waymarkers share the road clearance mask.
    for(const kind of ['well','cairn','cairn','woodpile','cairn']){
      for(let j=0;j<85;j++){
        const x=3+rand()*(w-6),y=3+rand()*(h-6);
        if(floor.has(key(Math.floor(x),Math.floor(y)))!==(kind!=='cairn'))continue;
        if(add(kind,x,y,kind==='woodpile'?1.7:1.45,1.42,rand()*.4-.2))break;
      }
    }
    if(mountains)for(let i=0;i<area/52;i++){
      const x=rand()*w,y=rand()*h;
      for(let j=0;j<4;j++)add('outcrop',x+rand()*5-2.5,y+rand()*3-1.5,.84+rand()*1.52);
    }
    for(let i=0;i<area/48;i++){
      const x=rand()*w,y=rand()*h;
      for(let j=0;j<4;j++)add(type==='heath'?'heather':'bush',x+rand()*4-2,y+rand()*3-1.5,.38+rand()*.56);
    }
  }
  for(let i=0;i<area/(forest?40:95);i++){
    const x=rand()*w,y=rand()*h;
    const edge=Math.min(x,y,w-x,h-y)<11;
    const rock=(mountains||cave)&&edge;
    const kind=rock?'outcrop':cave?'fungi':'tree';
    if(!edge&&!forest&&rand()<.45)continue;
    for(let j=0;j<(forest?10:rock?7:4);j++){
      const radius=rock?1.4+rand()*2.45:cave?.55+rand()*.7:1.12+rand()*1.38;
      const u=x+rand()*10-5,v=y+rand()*10-5;
      if(fort&&type==='heath'&&rand()<.68)continue;
      if(rock&&floor.has(key(Math.floor(u),Math.floor(v))))continue;
      add(kind,u,v,radius);
    }
  }
  for(let i=0;i<area/13;i++){
    const x=rand()*w,y=rand()*h,r=.38+rand()*.52;
    const stone=rand()<(cave||mountains?.48:.12);
    add(stone?'stone':cave?'fungi':'bush',x,y,r);
  }
  return sites;
}

const colours={
  heath:['#c2ae91','#8e835e','#a77865'],
  fields:['#c2c58a','#909c56','#d2af60'],forest:['#a1b37a','#618454','#a8aa55'],
  mountains:['#c2bd9d','#7e915b','#957f69'],caves:['#999490','#656576','#648d83']
};

function ground(ctx,d,p,rand,mono){
  const {width:w,height:h}=d.levels[0],type=d.settings.landscape,cave=type==='caves';
  const [base,green,dry]=colours[type];
  ctx.globalAlpha=1;ctx.fillStyle=p.floor;ctx.fillRect(-2,-2,w+4,h+4);
  ctx.globalAlpha=mono?.045:.52;ctx.fillStyle=mono?p.ink:base;ctx.fillRect(-2,-2,w+4,h+4);
  // Drifts of grass, bare earth and wildflowers share a centre and grain.
  for(let i=0;i<w*h/26;i++){
    const x=rand()*(w+4)-2,y=rand()*(h+4)-2,r=3+rand()*6;
    const tint=mono?p.ink:rand.pick([green,green,dry,p.floor]);
    const patch=ctx.createRadialGradient(x,y,0,x,y,r);
    patch.addColorStop(0,tint);patch.addColorStop(1,tint+'00');
    ctx.globalAlpha=mono?.045:.13+rand()*.23;ctx.fillStyle=patch;ctx.fillRect(x-r,y-r,r*2,r*2);
    const bloom=rand()<.13;
    ctx.strokeStyle=mono?p.ink:cave?'#48424a':'#525a33';ctx.lineWidth=.047;
    ctx.globalAlpha=.46;ctx.beginPath();
    for(let k=0;k<18;k++){
      const a=rand()*6.28,t=rand()*r*.78,u=x+Math.cos(a)*t,v=y+Math.sin(a)*t*.65;
      const size=.09+rand()*.2;
      if(cave||k%3===0){
        ctx.moveTo(u,v);ctx.lineTo(u+size*.6,v-size*.27);ctx.lineTo(u+size,v);
      }else{
        ctx.moveTo(u-size*.6,v-size*.6);ctx.lineTo(u,v);ctx.lineTo(u+size*.5,v-size*.84);
        ctx.moveTo(u,v);ctx.lineTo(u-size*.13,v-size);
      }
      if(bloom&&k%2===0){
        ctx.fillStyle=mono?p.floor:cave?'#91e3ce':k%4?'#fff6cb':'#d68a42';
        ctx.fillRect(u-.075,v-size-.08,.15,.15);
      }
    }
    ctx.stroke();
  }
  // Small patches of exposed soil surround the actual doorways and lots.
  for(const r of d.rooms){
    if(r.level||r.purpose==='Muster Yard')continue;
    ctx.save();ctx.translate(r.cx+.5,r.cy+.5);ctx.scale(r.w*.6+3,r.h*.6+3);
    const soil=ctx.createRadialGradient(0,0,.44,0,0,1);
    const tint=mono?p.floor:cave?'#c2b5a7':'#d8b583';
    soil.addColorStop(0,tint);soil.addColorStop(1,tint+'00');
    ctx.fillStyle=soil;ctx.globalAlpha=.65;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
}

function scenery(ctx,site,p,mono,rand,set,canGrow){
  const {x,y,a,b,angle,kind}=site,r=Math.min(a,b);
  if(kind==='springs'||kind==='basalt'){
    formation(ctx,site,p,mono,rand,canGrow);return;
  }
  if(kind==='tree'){tree(ctx,x,y,r*.92,p,mono,rand);return;}
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.globalAlpha=1;ctx.strokeStyle=p.ink;ctx.lineWidth=.065;
  const colour=c=>mono?p.floor:c;
  function line(x,y,u,v,width=.06){
    ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function box(x,y,w,h,c){
    ctx.fillStyle=colour(c);ctx.fillRect(x,y,w,h);ctx.lineWidth=.057;ctx.strokeRect(x,y,w,h);
  }
  function icon(name,x,y,size,rotation=0){
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(size,size);
    symbol(ctx,name,set,p);ctx.restore();
  }
  function shrub(x,y,r){
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    const c=rand.pick(['#788d4e','#849b65','#a1a658','#637d4d']);
    ctx.fillStyle=colour(c);ctx.lineWidth=.078;
    ctx.beginPath();
    for(let i=0;i<8;i++){
      const t=i*.785;
      ctx.moveTo(.59*Math.cos(t)+.36,.59*Math.sin(t));
      ctx.arc(.59*Math.cos(t),.59*Math.sin(t),.36,0,6.29);
    }
    ctx.moveTo(.65,0);ctx.arc(0,0,.65,0,6.29);
    ctx.stroke();ctx.fill();
    ctx.fillStyle=mono?p.ink:'#e6da86';ctx.globalAlpha=.83;
    for(let i=0;i<11;i++){
      const t=rand()*6.28,l=rand()*.66;
      ctx.beginPath();ctx.ellipse(l*Math.cos(t)-.14,l*Math.sin(t)-.14,.13,.075,t,0,6.29);ctx.fill();
    }
    ctx.restore();
  }
  if(!['field','stone','outcrop'].includes(kind)){
    ctx.save();ctx.scale(Math.max(a,b),r);
    const soil=ctx.createRadialGradient(0,0,0,0,0,1.35);
    soil.addColorStop(0,p.ink);soil.addColorStop(1,p.ink+'00');
    ctx.fillStyle=soil;ctx.globalAlpha=.23;ctx.fillRect(-1.35,-1.35,2.7,2.7);ctx.restore();
  }
  switch(kind){
    case 'fence':
      for(const v of [-.06,.08])line(-2.3,v,2.3,v,.075);
      for(let i=-2;i<=2;i++)box(i*1.14-.11,-.12,.22,.26,'#a78157');
      for(let i=-2;i<=2;i++)if(rand()<.7)shrub(i*.88,.38,.28+rand()*.12);
      break;
    case 'cairn':
      for(let j=0;j<3;j++)for(let i=0;i<6-j;i++){
        const t=i*6.283/(6-j)+j*.6;
        ctx.beginPath();ctx.ellipse(Math.cos(t)*(.83-j*.26),Math.sin(t)*(.72-j*.23)-j*.12,.48-j*.055,.31,t+1.57,0,6.29);
        ctx.fillStyle=colour(['#948d7e','#aca591','#cec3a7'][j]);ctx.lineWidth=.066;ctx.fill();ctx.stroke();
      }
      box(-.13,-.91,.26,1.37,'#94623d');box(-.64,-.75,1.28,.29,'#c49d6e');
      break;
    case 'heather':
      shrub(0,0,r*.9);
      for(let i=0;i<12;i++){
        ctx.fillStyle=colour(i%2?'#b78ba0':'#875471');
        ctx.beginPath();ctx.arc((rand()-.5)*r,(rand()-.5)*r,.074,0,6.29);ctx.fill();
      }
      break;
    case 'bush':
      shrub(-r*.32,r*.21,.6*r);shrub(r*.35,-r*.26,.56*r);shrub(-r*.18,-r*.34,.48*r);break;
    case 'stone':case 'outcrop':{
      for(const [u,v,s] of [[.48,.37,.33],[-.49,.35,.32],[-.12,-.17,.71]]){
        ctx.save();ctx.translate(u*r,v*r);ctx.scale(s*r,s*r);ctx.rotate(rand()*.8);
        const rock=new Path2D('M-.98 -.13L-.47 -.86L.34 -.8L.94 -.16L.58 .72L-.44 .91Z');
        ctx.fillStyle=colour(rand.pick(['#b1a99a','#acaa9c','#979382']));ctx.fill(rock);
        ctx.lineWidth=.08/r;ctx.stroke(rock);
        ctx.fillStyle=p.floor;ctx.globalAlpha=.58;
        ctx.fill(new Path2D('M-.98 -.13L-.47 -.86L.34 -.8L-.04 -.21L-.44 .91Z'));
        ctx.globalAlpha=.59;line(-.44,.91,-.04,-.21,.05/r);line(-.04,-.21,.94,-.16,.04/r);
        for(let i=0;i<5;i++)line(.1+i*.1,.13,.02+i*.1,.42,.035/r);
        ctx.restore();
      }
      break;
    }
    case 'field':{
      field(ctx,a,b,p,mono,rand);
      for(let u=-a+1;u<a-1;u+=.76)if(rand()<.86)shrub(u,b-.6-rand()*.32,.38+rand()*.25);
      break;
    }
    case 'washing':
      line(-1.44,0,1.44,0);
      for(const u of [-1.44,1.44])box(u-.1,-.1,.2,.2,'#945e37');
      for(let i=0;i<4;i++)box(-1.23+i*.63,-.12,.5,.43+rand()*.35,i===1?'#a66349':i===3?'#72898c':'#fff7dc');
      break;
    case 'woodpile':
      for(let i=0;i<5;i++){
        const u=-1.4+rand()*.29,v=-.7+i*.27;
        box(u,v,2.47+rand()*.22,.27,'#ab7e51');line(u+.26,v+.1,u+1.62,v+.13,.029);
      }
      for(const u of [-.82,.8])line(u,-.68,u,.64,.09);
      break;
    case 'garden':
      box(-1.53,-.73,3.06,1.46,'#b98959');
      for(let i=-2;i<=2;i++)for(const v of [-.34,.34])shrub(i*.58,v,.27);
      break;
    case 'cargo':case 'casks':
      icon(kind==='cargo'?'crate':'barrel',-.45,-.26,1);icon('barrel',.43,.25,.96);break;
    case 'fungi':icon('fungi',0,0,r*1.82,rand()*2);break;
    default:icon(kind,0,0,kind==='bench'?2.65:r*1.8,rand()*.22-.11);
  }
  ctx.restore();
}

export function settlementTerrain(ctx,d,p,desk,floor,walls,plants){
  const {width,height}=d.levels[0],mono=d.settings.palette==='ink';
  const rand=rng(d.seed+'/village-art'),set=setFor(d.settings);
  ctx.save();
  if(isFort(d.settings))d={...d,settings:{...d.settings,landscape:fortGround(d.settings)}};
  ground(ctx,d,p,rand,mono);
  if(d.levels[0].geography)strata(ctx,d,p,mono);
  for(const site of villageSites(d,floor,walls)){
    const {kind,x,y,a,b}=site;
    if((kind==='tree'||kind==='bush')&&plants?.add(kind,x,y,Math.min(a,b)*.94))continue;
    scenery(ctx,site,p,mono,rand,set,d.settings.landscape!=='caves');
  }

  // Feather the paper into the editor desk at the sheet edge.
  if(desk){
    ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;
    for(const [x,y] of [[width+4,0],[0,height+4]]){
      const edge=ctx.createLinearGradient(-2,-2,x-2,y-2);
      const t=Math.min(.25,7/(x+y));
      edge.addColorStop(0,'black');edge.addColorStop(t,'transparent');
      edge.addColorStop(1-t,'transparent');edge.addColorStop(1,'black');
      ctx.fillStyle=edge;ctx.fillRect(-2,-2,width+4,height+4);
    }
  }
  ctx.restore();
}


// Continue the same stratum beneath roads, plots and the town wall.
function fault({width,height,geography},x){
  const t=x/width;
  return height*(.5+(geography==='springs'?1:-1)*(.64*(t-.5)+.105*Math.sin(t*9)))+1.5*Math.cos(x*.17);
}
function strata(c,d,p,mono){
  const level=d.levels[0],springs=level.geography==='springs';
  const rand=rng(d.seed+'/seam');
  c.save();c.strokeStyle=mono?p.ink:springs?'#93a78a':'#857e6c';
  c.globalAlpha=mono?.008:.037;
  const ridge=new Path2D();
  for(let x=-4;x<level.width+6;x+=.5)ridge.lineTo(x,fault(level,x));
  for(let i=1;i<=14;i++){c.lineWidth=i*1.65;c.stroke(ridge);}
  if(springs){
    c.strokeStyle=p.floor;
    for(const width of [4.2,6.6,9.7]){
      c.globalAlpha=.12;c.lineWidth=.07;
      for(const sign of [-1,1]){
        c.beginPath();
        for(let x=-4;x<level.width+6;x+=.25)
          c.lineTo(x,fault(level,x)+sign*(width+.41*Math.cos(x*.7+width)+.14*Math.sin(x*2)));
        c.stroke();
      }
    }
  }
  for(let i=0;i<level.width*11;i++){
    const x=rand()*level.width,y=fault(level,x)+(rand()+rand()-1)*10;
    c.globalAlpha=rand()*.21;c.fillStyle=rand()<.5?p.ink:p.floor;
    c.beginPath();c.ellipse(x,y,.07+rand()*.29,.03+rand()*.09,rand()-.5,0,Math.PI*2);c.fill();
  }
  c.restore();
}

function formation(c,{x,y,a,angle,kind},p,mono,rand,canGrow){
  // Match the scale of the etched outlines on nearby trees and fieldstones.
  const tau=Math.PI*2,ink=p.ink,unit=1/Math.max(1.8,a),springs=kind==='springs';
  c.save();c.translate(x,y);c.rotate(angle);c.scale(a*.93,a*.93);
  c.lineJoin='round';c.lineCap='round';
  function polygon(points){
    const path=new Path2D();
    for(const pt of points)path.lineTo(...pt);
    path.closePath();return path;
  }
  function paint(path,color,width=.054,alpha=1){
    c.save();c.globalAlpha=alpha;c.fillStyle=color;c.fill(path);
    if(width){c.strokeStyle=ink;c.lineWidth=width*unit;c.stroke(path);}
    c.restore();
  }
  function mark(x,y,u,v,color=ink,alpha=.5,width=.037){
    c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width*unit;
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();c.restore();
  }
  function bank(u,v,r,phase){
    const pts=[];
    for(let i=0;i<56;i++){
      const t=tau*i/56,k=r*(.9+.095*Math.sin(3*t+phase)+.052*Math.sin(5*t)+.034*Math.cos(9*t+phase)+rand()*.025);
      pts.push([u+k*Math.cos(t),v+k*.74*Math.sin(t)]);
    }
    return pts;
  }
  function pebble(u,v,r){
    const rock=polygon([[u-r,v],[u-r*.54,v-r*.68],[u+r*.4,v-r*.73],[u+r,v],[u+r*.38,v+r*.7],[u-r*.46,v+r*.58]]);
    paint(rock,mono?p.floor:rand.pick(['#b1a99a','#aba993','#979382']),.04);
    mark(u-r*.68,v,u+r*.28,v-r*.57,p.floor,.87,.058);
  }
  const halo=c.createRadialGradient(0,0,0,0,0,1.14);
  halo.addColorStop(0,ink);halo.addColorStop(1,ink+'00');
  paint(new Path2D('M-1.2 -1.2H1.2V1.2H-1.2Z'),halo,0,.27);
  const fringe=bank(0,0,.99,rand()*tau);
  for(const [u,v] of fringe){
    if(rand()<.32)pebble(u,v,.024+rand()*.048);
    else if(rand()<.65)for(let i=-1;i<=1;i++)
      mark(u,v,u+.033*i,v-.022-rand()*.08,mono?ink:'#5f693d',.74,.042);
  }
  if(springs){
    function pool(u,v,r){
      const rim=bank(u,v,r,rand()*tau);
      const contour=(k,dy)=>polygon(rim.map(([x,y])=>[u+(x-u)*k,v+(y-v)*k+dy]));
      paint(contour(1,.082*r),ink,0,.19);
      paint(contour(1,.041*r),mono?p.faint:'#a39b7f');
      paint(contour(1,0),mono?p.floor:'#d7c7a6',.06);
      paint(contour(.86,0),mono?p.faint:'#859b83',.049);
      paint(contour(.78,-.01*r),mono?p.floor:'#8baca1',0);
      paint(contour(.62,-.045*r),mono?p.faint:'#668e86',0,mono?.22:.81);
      paint(contour(.49,-.09*r),mono?p.faint:'#547674',0,.44);
      for(const [x,y] of rim){
        const dx=x-u,dy=y-v;
        if(dy>0)mark(x,y,x-.018*r,y+.046*r,ink,.48,.028);
        if(rand()<.48)mark(x-dx*.04,y-dy*.04,x-dx*.12,y-dy*.12,ink,.44,.032);
        if(rand()<.2)pebble(x,y,r*(.026+rand()*.063));
      }
      for(let i=0;i<17;i++){
        const x=u+(rand()-.52)*r*.78,y=v+(rand()-.5)*r*.55;
        mark(x,y,x+r*(.04+rand()*.1),y-.012*r,mono?ink:p.floor,mono?.25:.75,.043);
      }
    }
    const big=rand()*.25+.62;
    pool(-.91+big,0,big);
    if(a>2){
      const side=rand()<.5?1:-1;
      pool(.52,side*.27,.24+rand()*.21);
      if(rand()<.65)pool(.24,-side*.45,.24+rand()*.19);
    }
  }else{
    const slope=rand()*.35-.175;
    for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){
      const u=(i+(j%2)*.5)*.232,v=j*.19+u*slope;
      if(Math.abs(v)+Math.abs(u)*.36>.49+rand()*.14)continue;
      if(a<1.4&&(Math.abs(u)>.35||Math.abs(v)>.22))continue;
      const radius=.13+rand()*.049,h=.045+rand()*.14+.12*(1-Math.abs(u)),turn=rand()*.41-.2;
      const pts=Array.from({length:6},(_,i)=>{
        const t=i*tau/6+turn,r=radius*(.88+rand()*.23);
        return [u+r*Math.sin(t),v+r*Math.cos(t)*.86-h];
      });
      const faces=[pts[4],pts[5],pts[0],pts[1],pts[2]];
      paint(polygon([...faces,...faces.slice().reverse().map(([x,y])=>[x+.026,y+h])]),mono?p.faint:'#827d6f');
      for(const [x,y] of faces)mark(x,y,x+.026,y+h,ink,.88,.044);
      for(let k=0;k<5;k++){
        const x=u+.023*k;
        mark(x,v-h+.11,x+.026,v+.076,ink,.53,.031);
      }
      paint(polygon(pts),mono?p.floor:rand.pick(['#ada899','#a29f90','#999787','#b5ae9a']));
      paint(polygon([pts[4],pts[3],pts[2],[u,v-h],pts[5]]),p.floor,0,.42);
      mark(...pts[5],u,v-h,ink,.48);
      mark(u,v-h,...pts[2],ink,.37);
      if(rand()<.55)mark(u,v-h,...pts[0],ink,.41);
    }
  }
  // Low scrub rooted in the same soil as the surrounding canopy.
  if(canGrow&&a>2&&rand()<.85)tree(c,.56,-.46,.19+rand()*.12,p,mono,rand);
  c.restore();
}
