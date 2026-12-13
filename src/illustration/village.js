import {rng,key} from '../core/random.js';
import {approachPlan} from '../core/approach.js';
import {riverCourse} from './river.js';
import {tree} from './woodland.js';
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
  const level=d.levels[0],{width:w,height:h}=level,type=d.settings.landscape;
  const rand=rng(d.seed+'/commons'),sites=[],stride=w*2,used=new Uint8Array(stride*h*2);
  const plots=d.rooms.filter(r=>!r.level);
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
    const pad=(c.width??2)/2+.42;
    for(const [x,y] of c.path)box(x+.5,y+.5,pad,pad);
    for(let i=2;i<c.path.length-2;i+=4){
      const [x,y]=c.path[i],[u,v]=c.path[i+1];
      verge.push({x:x+.5,y:y+.5,dx:u-x,dy:v-y,pad});
    }
    if(c.roomId){
      const {x,y,dx,dy,path}=approachPlan(d,c);
      for(const [a,b] of path)box(x+a*dx-b*dy,y+a*dy+b*dx,pad,pad);
    }
  }
  for(const wall of walls)if(wall.perimeter){
    const [x,y]=wall.a,[u,v]=wall.b,n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)*2));
    const pad=wall.door?2.2:1.1;
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,pad,pad);
  }
  if(level.riverBank||level.rift?.river){
    const river=riverCourse(d,level);
    for(let t=-2;t<river.length+2;t+=.5){
      const [x,y]=river.point(t),a=river.radius(t)+1.45;
      box(x,y,a,a);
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
    const choice=yards.find(([re])=>re.test(r.purpose))?.[1]??['bench','bucket','cargo'];
    const kind=r.purpose==='Market Green'?'well':cave&&choice.includes('sundial')?'bench':rand.pick(choice);
    if(rand()<.8||kind==='well'){
      const long=['washing','garden','woodpile','bench'].includes(kind);
      beside(r,cave&&kind==='garden'?'caps':kind,long?1.65:1.04,kind==='well'?1.12:.86,kind==='well'?1.6:.42);
    }
    if(!cave&&(/Farmhouse|Cottage|Pen|Cropland|Stable|Orchard|Inn/.test(r.purpose)||rand()<.18)){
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
  if(type==='fields'){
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
  for(let i=0;i<area/(forest?40:95);i++){
    const x=rand()*w,y=rand()*h;
    const edge=Math.min(x,y,w-x,h-y)<11;
    const rock=(mountains||cave)&&edge;
    const kind=rock?'outcrop':cave?'fungi':'tree';
    if(!edge&&!forest&&rand()<.45)continue;
    for(let j=0;j<(forest?10:rock?7:4);j++){
      const radius=rock?1.4+rand()*2.45:cave?.55+rand()*.7:1.12+rand()*1.38;
      const u=x+rand()*10-5,v=y+rand()*10-5;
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
    if(r.level)continue;
    ctx.save();ctx.translate(r.cx+.5,r.cy+.5);ctx.scale(r.w*.6+3,r.h*.6+3);
    const soil=ctx.createRadialGradient(0,0,.44,0,0,1);
    const tint=mono?p.floor:cave?'#c2b5a7':'#d8b583';
    soil.addColorStop(0,tint);soil.addColorStop(1,tint+'00');
    ctx.fillStyle=soil;ctx.globalAlpha=.65;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
}

function scenery(ctx,site,p,mono,rand,set){
  const {x,y,a,b,angle,kind}=site,r=Math.min(a,b);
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
      const shape=new Path2D();
      shape.moveTo(-a+.6,-b+rand()*1.4);shape.lineTo(a-.4,-b+.4);
      shape.lineTo(a-.4-rand(),b-.6);shape.lineTo(-a+.3,b-.5-rand());shape.closePath();
      ctx.fillStyle=colour(rand.pick(['#c9aa60','#b0b56e','#cebc77']));
      ctx.globalAlpha=.72;ctx.fill(shape);ctx.stroke(shape);
      ctx.save();ctx.clip(shape);ctx.rotate(rand()*.34-.17);
      const rows=rand()<.6;
      ctx.globalAlpha=.46;
      for(let u=-a-1;u<=a+1;u+=.63){
        line(u,-b-3,u,b+3,.08);line(u+.12,-b-3,u+.12,b+3,.03);
        if(rows)for(let v=-b-2;v<b+2;v+=.52){
          line(u-.17,v-.16,u,v,.047);line(u,v,u+.16,v-.2,.047);
        }
      }
      ctx.restore();ctx.globalAlpha=1;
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

export function settlementTerrain(ctx,d,p,desk,floor,walls){
  const {width,height}=d.levels[0],mono=d.settings.palette==='ink';
  const rand=rng(d.seed+'/village-art'),set=setFor(d.settings);
  ctx.save();
  ground(ctx,d,p,rand,mono);
  for(const site of villageSites(d,floor,walls))scenery(ctx,site,p,mono,rand,set);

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

