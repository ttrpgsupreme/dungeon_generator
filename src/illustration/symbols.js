import {paintedDoors,paintedDoor} from './finishes.js';
import {drawOak} from './oak.js';
import {details} from './details-icons.js';
import {illustrated,paints,wash} from './illustrated.js';
export const SETS={
  illustrated:'Illustrated',oak:'Painted oak',
  atlas:'Cartographer',keep:'Ironhold',chapel:'Cathedral',grove:'Wildwood',
  tomb:'Catacombs',arcane:'Astral',plain:'Minimal',original:'Original ink'
};
export const DOORS={...paintedDoors,classic:'Outline',oak:'Planked oak',iron:'Ironbound',twin:'Double door',rune:'Wardstone',plan:'Swing arc'};
export const defaultDoor={oak:'batten',illustrated:'oak',atlas:'classic',keep:'iron',chapel:'twin',grove:'oak',tomb:'iron',arcane:'rune',plain:'plan',original:'classic'};
export function setFor(settings){
  return Object.hasOwn(SETS,settings.iconSet)?settings.iconSet:'atlas';
}
export function doorFor(settings){
  return Object.hasOwn(DOORS,settings.doorStyle)?settings.doorStyle:defaultDoor[setFor(settings)];
}

// Dimensions are in a 32-unit square. Use strong exterior strokes and lighter
// incisions so the silhouette survives a small grid and high-resolution export.
export function symbol(ctx,type,set,p,variant=0,context){
  if(Object.hasOwn(details,type)&&typeof details[type]==='function')return details[type](ctx,type,p,variant,set);
  if(set==='oak'){if(drawOak(ctx,type,variant))return;set='illustrated'}
  ctx.save();ctx.scale(1/32,1/32);
  const paint=set==='illustrated'?paints(type,p,variant%3,context):null;
  const ink=p.ink,base=paint?.base??p.floor,shade=paint?.pigment('stone')??p.faint;
  const simple=set==='plain',iron=set==='keep',wood=set==='grove',magic=set==='arcane',holy=set==='chapel',dead=set==='tomb';
  ctx.lineCap='round';ctx.lineJoin='round';
  if(paint&&illustrated(ctx,type,variant%3,p,paint)){ctx.restore();return;}
  // Use the object's profile for a small cast shadow and an engraved
  // lower edge. Never add a rectangular backing to round or broken props.
  let first=true;
  function draw(path,fill=base,w=iron?2.7:2.23,color=ink){
    if(typeof path==='string')path=new Path2D(path);
    const profile=first&&fill&&!simple;
    if(profile){
      ctx.save();ctx.translate(paint?paint.dx:1.2,paint?paint.dy:1.85);ctx.globalAlpha*=.25;
      ctx.fillStyle=ink;ctx.fill(path);ctx.strokeStyle=ink;ctx.lineWidth=2.3;ctx.stroke(path);
      ctx.restore();
    }
    if(fill){ctx.fillStyle=fill;ctx.fill(path);first=false;}
    if(profile&&paint)wash(ctx,path,paint,16);
    if(profile){
      ctx.save();ctx.clip(path);
      ctx.translate(-1.65,-2.15);ctx.globalAlpha*=iron?.34:.22;
      ctx.strokeStyle=ink;ctx.lineWidth=3.4;ctx.stroke(path);
      ctx.restore();
    }
    if(w){ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke(path);}
  }
  const cut=(d,w=1.45)=>draw(d,null,w);
  function disk(x,y,r,fill=base,w=2.16){
    const d=new Path2D();d.arc(x,y,r,0,Math.PI*2);draw(d,fill,w);
  }
  function slab(x,y,w,h,fill=base,weight){
    const d=new Path2D(),c=Math.min(w/3,h/3,iron||magic?3:dead?2:0);
    if(wood||holy)d.roundRect(x,y,w,h,Math.min(w,h)*.24);
    else{
      d.moveTo(x+c,y);d.lineTo(x+w-c,y);d.lineTo(x+w,y+c);d.lineTo(x+w,y+h-c);
      d.lineTo(x+w-c,y+h);d.lineTo(x+c,y+h);d.lineTo(x,y+h-c);d.lineTo(x,y+c);d.closePath();
    }
    draw(d,fill,weight);
  }
  function seal(size=1){
    ctx.save();ctx.scale(size,size);
    if(holy)cut('M0 -6V6M-4 -2H4',2.4);
    else if(wood){draw('M-4 5Q-8 -5 6 -7Q8 5 -4 5Z',shade,1.4);cut('M-6 7L2 -3');}
    else if(magic)draw('M0 -8L2 -2L7 0L2 2L0 8L-2 2L-7 0L-2 -2Z',ink,1);
    else if(dead){draw('M-3 5V2C-10 -3 -4 -8 0 -7C6 -7 9 -1 3 2V5Z',base,1.6);for(const x of [-2,2])disk(x,-1,1.4,ink,0);}
    else if(iron)draw('M0 -6L6 0L0 6L-6 0Z',shade,2);
    else disk(0,0,3,shade,1.5);
    ctx.restore();
  }
  function studs(x,y){
    for(const a of [-x,x])for(const b of [-y,y])disk(a,b,iron?1.5:1,ink,0);
  }
  function boards(w,h){
    if(simple)return;
    for(const y of [-h/3,h/3])cut('M'+(-w)+' '+y+'h'+(2*w),1);
    if(wood)cut('M-8 -4q4 -2 8 0t7 0M-6 4q5 -2 12 0',.85);
  }
  // Dedicated top-down fixtures. Keep the masonry, water and coals legible at map scale.
  if(type==='forge'||type==='hearth'){
    const warm=paint&&!paint.mono;
    draw('M-14 13V-8L-9 -14H9L14 -8V13H8V9H-8V13Z',shade);
    draw('M-9 7V-6L-5 -9H5L9 -6V7Z',ink,1);
    cut('M-14 -3H-9M9 -3H14M-14 5H-9M9 5H14M-5 -14V-9M5 -14V-9M-12 -10L-8 -7M12 -10L8 -7',1.25);
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      disk(-6+j*4+(i%2),5-i*4-j%2,2.15,warm?['#bc4024','#eb762a','#ffbd41'][(j+i)%3]:shade,.65);
    }
    draw('M-4 5Q-9 1 -4 -6L-2 -2Q2 -5 0 -10Q7 -5 5 3Q2 8 -4 5Z',warm?'#fc9030':p.floor,1.1);
    draw('M-2 5Q-4 2 1 -3Q5 5 -2 5Z',warm?'#fff2a2':shade,0);
    if(type==='forge'){
      slab(-8,8,16,5,paint?.pigment('iron')??base,1.4);
      cut('M-6 9V12M-3 9V12M0 9V12M3 9V12M6 9V12',1);
    }
    ctx.restore();return;
  }
  if(type==='font'){
    const water=paint&&!paint.mono;
    draw('M-6 -14H6L14 -6V6L6 14H-6L-14 6V-6Z',shade);
    for(let i=0;i<8;i++){
      ctx.rotate(Math.PI/4);cut('M-5 -13L-3 -9',1.2);
    }
    disk(0,0,11,water?'#ece1be':base,1.3);
    disk(0,0,8.4,water?'#549397':shade,1.4);
    draw('M-7 0Q0 -3 7 -1Q5 8 -2 7Q-6 6 -7 0',water?'#91c9bf':base,0);
    draw('M-6 -2Q-4 -6 1 -6M0 5Q4 5 5 2',null,1.5,water?'#f6ffe7':ink);
    disk(0,0,2.2,paint?.pigment('gold')??base,1);
    for(const x of [-9,9])for(const y of [-9,9])disk(x,y,1.05,ink,0);
    ctx.restore();return;
  }
  if(type==='counter'){
    const oak=paint?.pigment('wood')??base,ratio=Math.max(1,Math.min(12,context?.aspect??1));
    const depth=ratio>1?13:10;
    ctx.scale(1,depth/10);
    slab(-15,-10,30,20,oak,1.65);
    slab(-14,6,28,3,paint?.pigment('gold')??shade,.95);
    cut('M-14 -5H14M-14 1H14',.9);
    const sections=Math.ceil(ratio/1.6);
    for(let i=0;i<sections;i++){
      ctx.save();ctx.translate(-15+(i+.5)*30/sections,0);ctx.scale(1/sections,1);
      cut('M-12 -9V6M12 -9V6M-8 -2Q-3 -3 5 -2M-2 4H9',.8);
      for(const x of [-12,12])disk(x,7.5,.85,ink,0);
      ctx.restore();
    }
    ctx.restore();return;
  }
  if(Object.hasOwn(details,type)){
    const [outline,lines,solid]=details[type];
    draw(outline,base,iron?2.8:simple?2.1:2.24);
    if(!simple){
      ctx.save();ctx.clip(new Path2D(outline));
      ctx.globalAlpha*=paint?.18:.34;
      const step=wood?4:iron?3:5;
      for(let i=-26;i<26;i+=step){
        const y=wood?2:holy?-24:24;
        cut('M'+i+' -12l'+y+' 24',.72);
      }
      ctx.restore();
    }
    if(lines)cut(lines,paint?1.14:iron?1.95:simple?1.24:1.55);
    if(solid)draw(solid,ink,0);
    ctx.restore();return;
  }
  switch(type){
    case 'table':
      if(holy||magic||wood)disk(0,0,13);else slab(-14,-9,28,18);
      boards(11,9);
      if(!simple){if(set==='atlas'){disk(-6,0,4);disk(-6,0,2.4,base,.9);disk(6,3,2.1);cut('M3 -4h6M8 -4v2');}else seal(.85);}
      break;
    case 'bed':
      slab(-11,-14,22,28,shade);
      draw('M-8 -11Q0 -13 8 -11L7 -6Q0 -4 -7 -6Z',base,1.4);
      draw('M-10 -4Q-2 -2 10 -4V12H-10Z',base,1.55);
      cut('M-9 0Q0 2 9 0M-8 10H8',1.38);
      if(!simple)cut(variant%2?'M-9 7L-4 2M9 4L6 7':'M-9 6L-6 3M8 9L3 3',1.13);
      if(holy||magic||dead){ctx.translate(0,5);seal(.58);}break;
    case 'bookshelf':
      slab(-14,-8,28,16,shade);
      for(let i=0;i<4;i++){
        const x=-12+i*4,y=-6+((i+variant)%3);
        slab(x,y,3.8,6-y,base,1.32);
        if(!simple)cut('M'+x+' '+(y+2.7)+'h3.5',.93);
      }
      draw('M4 -4L8 -6L12 4L8 6Z',base,1.42);
      if(iron||holy)cut('M-13 -7H13M-13 7H13',2.5);
      if(wood||magic||dead){disk(0,0,6,base,1.4);seal(.66);}break;
    case 'barrel':
      disk(0,0,13,shade);disk(0,0,10,base,1.35);boards(9,11);
      if(holy||wood||magic||dead){disk(0,0,7,base,1.2);seal(.76);}
      else disk(4,-4,1.8,ink,0);break;
    case 'crate':
      slab(-12,-12,24,24);boards(11,12);cut('M-10 -10L10 10M-10 10L10 -10',iron?3.3:2);
      if(!simple)studs(10,10);
      if(!simple&&set!=='atlas'){disk(0,0,6);seal(.67);}break;
    case 'chest':
      slab(-13,-9,26,18,base);cut('M-12 0H12M-8 -8V8M8 -8V8',iron?3:1.8);
      if(holy||magic||dead||wood){disk(0,0,6);seal(.68);}
      else{slab(-3,-2,6,6,shade,1.4);disk(0,1,1,ink,0);}break;
    case 'altar':
      slab(-14,-10,28,20,shade);slab(-12,-8,24,16,base,1.3);
      seal();if(!simple)studs(9,5);break;
    case 'sarcophagus':
      draw(wood?'M0 -14Q12 -14 9 -3L6 13H-6L-9 -3Q-12 -14 0 -14Z':'M-5 -14H5L10 -7L6 14H-6L-10 -7Z');
      if(set==='atlas'||simple)cut('M0 -8V9M-5 -3H5',2);
      else{seal();cut('M-4 10H4M-4 -10H4');}break;
    case 'pillar':
      if(iron||dead)slab(-12,-12,24,24,shade);else disk(0,0,13,shade);
      disk(0,0,9,base,1.5);if(!simple)seal(.92);break;
    case 'statue':
      slab(-11,-11,22,22,shade);draw('M-12 3Q-13 -7 0 -6Q13 -7 12 3L5 9H-5Z');
      disk(0,-3,6);if(!simple)cut('M-4 -3H4M0 -3V2',1.5);break;
    case 'forge':
      slab(-13,-12,26,24,shade);slab(-9,-9,18,18,ink,1);
      draw('M0 8Q-9 7 -5 -4L-2 0L2 -9Q2 -5 6 0Q9 7 0 8Z',base,0);
      if(!simple)studs(10,9);break;
    case 'anvil':
      slab(-8,-10,16,20,shade);draw('M-14 -5H5L15 0L5 5H-14L-11 0Z');cut('M4 -4V4');disk(-7,0,1.3,ink,0);break;
    case 'fungi':
      for(const [x,y,r] of [[-6,-4,7],[6,-5,5],[4,6,7],[-8,7,4]].slice(0,simple?2:4)){
        disk(x,y,r,wood?shade:base,1.65);
        if(!simple){
          ctx.save();ctx.translate(x,y);ctx.scale(r/7,r/7);
          cut('M-5 1Q-4 6 2 5M-4 3l2 -1M0 5V3',1.1);
          disk(-2,-2,1.4,ink,0);disk(2,1,1,ink,0);disk(3,-3,.86,ink,0);
          ctx.restore();
        }
      }break;
    case 'root':
      ctx.rotate((variant-1)*.42);
      draw('M-12 13Q-7 2 -2 1L2 -9L1 -14L5 -9L1 0Q7 -2 12 -8L10 -2L0 4Z',shade,1.5);
      cut('M-8 7L-9 -2L-13 -6M-9 -2L-6 -9M-1 3L5 8L12 7M5 8L7 13',1.65);
      if(!simple){
        draw('M-6 -7Q-12 -9 -9 -14Q-4 -13 -6 -7Z',shade,1.35);
        draw('M7 8Q9 2 15 4Q14 10 7 8Z',shade,1.35);
      }break;
    case 'rock':
      ctx.rotate(variant*.6);draw('M-13 -2L-6 -12L5 -11L12 -5L10 6L1 12L-9 9Z',shade);
      if(!simple)draw('M-12 -2L-4 -5L4 -3L5 5L-9 8Z',base,1.2);break;
    case 'skull':
      draw('M-6 13V8Q-14 5 -12 -5Q-10 -14 0 -13Q11 -14 12 -4Q14 5 6 8V13Z');
      for(const x of [-5,5])disk(x,0,3.3,ink,0);
      cut('M-2 13V9M2 13V9M0 4V6',1.6);break;
    case 'throne':
      slab(-10,-10,20,22);slab(-13,-13,26,6,shade);
      for(const x of [-13,8])slab(x,-6,5,14,shade);
      ctx.translate(0,2);if(!simple)seal(.94);break;
    case 'wheel':
      for(let i=0;i<(simple?4:8);i++){ctx.rotate(Math.PI/(simple?4:8));cut('M0 -14V14',1.45);}
      draw('M11 0A11 11 0 1 1 -11 0A11 11 0 1 1 11 0',null,2.6);disk(0,0,5,shade);if(!simple)seal(.5);break;
  }
  ctx.restore();
}

// The threshold stays centred on the native wall, regardless of artwork.
export function threshold(ctx,style,p,length=1){
  ctx.save();ctx.scale(1/32,1/32);
  if(paintedDoor(ctx,style,p,length)){ctx.restore();return;}
  if(length>1){
    const half=16*length,w=half-3;
    ctx.fillStyle=p.floor;ctx.fillRect(-half,-8,2*half,16);
    ctx.fillStyle=ctx.strokeStyle=p.ink;
    for(const x of [-half,w])ctx.fillRect(x,-10,3,20);
    if(style==='plan'){
      ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-w,-2*w);ctx.stroke();
      ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(-w,0,2*w,-Math.PI/2,0);ctx.stroke();
    }else{
      ctx.lineWidth=2.5;ctx.strokeRect(-w,-6,w*2,12);
      if(style==='oak'||style==='iron'){
        const step=style==='iron'?12:5;
        for(let x=0;x<w-2;x+=step){
          ctx.fillRect(x,-5,style==='iron'?3:1,10);
          if(x)ctx.fillRect(-x,-5,style==='iron'?3:1,10);
        }
      }
      if(style==='twin')for(const x of [-3,1])ctx.fillRect(x,-5,2,10);
      if(style==='rune'){
        ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(0,-6);ctx.lineTo(6,0);ctx.lineTo(0,6);ctx.closePath();ctx.stroke();
      }
      for(const x of [-w,w-8])ctx.fillRect(x,-1.5,8,3);
    }
    ctx.restore();return;
  }
  ctx.fillStyle=p.floor;ctx.fillRect(-16,-7,32,14);
  ctx.strokeStyle=p.ink;ctx.fillStyle=p.ink;
  for(const x of [-16,13])ctx.fillRect(x,-9,3,18);
  const stroke=(d,w=1.5)=>{ctx.lineWidth=w;ctx.stroke(new Path2D(d));};
  if(style==='plan'){
    stroke('M-13 0V-26',3);stroke('M-13 -26A26 26 0 0 1 13 0',1.3);
  }else{
    ctx.fillStyle=p.faint;ctx.fillRect(-13,2,26,3);
    ctx.fillStyle=p.ink;ctx.lineWidth=2.65;ctx.strokeRect(-13,-5,26,10);
    if(style==='oak')for(let x=-8;x<=8;x+=4)ctx.fillRect(x,-4,1,8);
    if(style==='iron'){for(const x of [-10,-1,8])ctx.fillRect(x,-5,3,10);}
    if(style==='twin')stroke('M-2 -5V5M2 -5V5M-10 0H-7M7 0H10',2);
    if(style==='rune'){stroke('M-6 0L0 -6L6 0L0 6Z',3);ctx.fillRect(-1,-1,2,2);}
  }
  ctx.restore();
}
