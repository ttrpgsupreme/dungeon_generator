import {key,rng} from '../core/random.js';
import {openYard} from '../core/geometry.js';

export const FLOORS={match:'Match building',honey:'Honey pine',walnut:'Wide walnut',washed:'Weathered boards',parquet:'Basket weave',limestone:'Limestone',blueslate:'Split slate',terracotta:'Terracotta'};
Object.assign(FLOORS,{sandflags:'Sandstone flags',riverstone:'River cobbles',fracture:'Fractured basalt',dirt:'Packed dirt',mud:'Wet mud',sand:'Rippled sand',moss:'Mossy earth'});
export const floorFor=s=>Object.hasOwn(FLOORS,s.floorStyle)?s.floorStyle:'match';
export const paintedWalls={hewn:'Hewn oak',plaster:'Timber and plaster',sandstone:'Dressed sandstone',greywall:'Grey fieldstone',redbrick:'Fired brick'};
export const paintedDoors={batten:'Battened pine',strap:'Forged straps',panel:'Carved panels',stable:'Braced oak'};

const recipes={
  cottage:['honey hewn batten','washed plaster stable','walnut plaster batten','honey greywall strap','washed hewn stable'],
  trade:['walnut hewn strap','honey plaster panel','terracotta redbrick batten','washed hewn batten'],
  working:['blueslate greywall strap','terracotta redbrick stable','limestone sandstone strap'],
  grand:['parquet plaster panel','limestone sandstone panel','walnut greywall strap','parquet sandstone panel'],
  farm:['washed hewn stable','honey plaster stable','walnut hewn batten']
};
function family(name){
  if(/forge|smith|bake|kiln|brew|kitchen|foundry|butcher|furnace/i.test(name))return 'working';
  if(/manor|temple|shrine|chapel|hall|guild|estate|council/i.test(name))return 'grand';
  if(/stable|granary|barn|shed|mill|farm/i.test(name))return 'farm';
  if(/inn|lodge|shop|post|weaver|tavern|store|market|merchant/i.test(name))return 'trade';
  return 'cottage';
}

// Key the choice to the original building. Upper floors and edited copies of
// the same map retain the finish even when the room purpose changes.
export function finishPlan(d,rooms,base){
  const settings=d.settings,byId=new Map(d.rooms.map(r=>[r.id,r]));
  const village=settings.theme==='settlement',oak=settings.iconSet==='oak';
  const cells=new Map(),byRoom=new Map();
  const autoFloor=floorFor(settings)==='match';
  const defaults={floor:autoFloor?base.floor:settings.floorStyle,wall:base.wall,door:base.door,vertical:false};
  const matchWall=!settings.wallStyle||settings.wallStyle==='match';
  const matchDoor=!settings.doorStyle||settings.doorStyle==='match';
  if(oak&&!village){
    if(matchWall)defaults.wall=({timber:'hewn',brick:'redbrick',ashlar:'sandstone'})[base.wall]??base.wall;
    if(matchDoor)defaults.door=({hewn:'batten',sandstone:'panel',redbrick:'strap'})[defaults.wall]??'strap';
    if(autoFloor&&base.floor==='boards')defaults.floor='honey';
  }
  for(const r of rooms){
    if(openYard(r)||['court','coachYard','openGallery'].includes(r.structure))continue;
    let root=r;
    while(byId.get(root.above)?.level<root.level)root=byId.get(root.above);
    const roll=rng(d.seed+'/house/'+root.id);
    const finish={...defaults};
    if(village){
      const [floor,wall,door]=roll.pick(recipes[family(root.purpose)]).split(' ');
      if(autoFloor)finish.floor=r.level&&['blueslate','terracotta','limestone'].includes(floor)?'walnut':floor;
      if(matchWall)finish.wall=wall;
      if(matchDoor)finish.door=door;
      finish.vertical=roll()<.5;
    }
    if(r.purpose==='Exercise Yard'){
      finish.floor='earth';
      finish.wall=roll()<.5?'yardRail':'yardPicket';
    }
    byRoom.set(r.id,finish);
    for(const cell of r.cells)cells.set(key(...cell),finish);
  }
  function face({a,b}){
    // Boundary segments run on grid edges, so sample both sides. Large
    // door spans use the midpoint rather than a potentially shared jamb.
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
    for(const radius of [.16,.48,.85])for(const dx of [-radius,radius])for(const dy of [-radius,radius]){
      const found=cells.get(key(Math.floor(x+dx),Math.floor(y+dy)));
      if(found)return found;
    }
    return defaults;
  }
  return {cells,byRoom,face,defaults};
}

const woods={honey:['#d6ab78','#e1ba88','#c29667'],washed:['#b7aa93','#c2b6a0','#d0c4aa'],walnut:['#aa7455','#bf8c67','#b48260'],parquet:['#ba8458','#d6aa79','#b9815b']};
const stones={limestone:['#d7c8ac','#cdbda1','#e5d9c3'],blueslate:['#92a0a0','#879594','#a4afaf'],terracotta:['#c38162','#af6f54','#d39a77']};
function tone(p,color){
  if(p.paper!=='#faf9f4')return color;
  const grey=Math.round((parseInt(color.slice(1,3),16)+parseInt(color.slice(3,5),16)+parseInt(color.slice(5),16))/3);
  return 'rgb('+grey+' '+grey+' '+grey+')';
}
function stroke(c,color,width,...points){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.stroke();
}
Object.assign(stones,{sandflags:['#d6b889','#c9a575','#e4c89d'],riverstone:['#929b91','#b3afa1','#838e88'],fracture:['#737882','#878991','#656972']});
const soils={
  dirt:['#ba9066','#775338','#e4be8f'],
  mud:['#856a51','#513e32','#a7b3a1'],
  sand:['#e1c28c','#ad8551','#ffe7b3'],
  moss:['#8b9157','#4a5e37','#c5c975']
};

// Continuous grain across room and passage cells, with no paver joints.
function soilTile(c,x,y,floor,p,seed){
  const random=rng(seed+'/soil/'+x+'/'+y),mono=p.paper==='#faf9f4';
  const [base,dark,light]=soils[floor].map(color=>tone(p,color));
  const grain=(u,v)=>Math.sin(u*1.4+Math.cos(v*.91))+Math.cos(v*1.65-u*.52);
  c.save();c.translate(x,y);
  c.fillStyle=base;c.globalAlpha=mono?.21:.77;c.fillRect(0,0,1,1);
  c.lineCap='round';
  function spot(u,v,w,h,angle,color,alpha){
    c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();c.ellipse(u,v,w,h,angle,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<12;i++){
    const u=random(),v=random(),n=grain(x+u,y+v);
    spot(u,v,.09+random()*.14,.04+random()*.07,n*.28,n>0?light:dark,.045+Math.abs(n)*.049);
    spot(u,v,.014+random()*.032,.015,random(),i%3?p.ink:p.floor,.13+random()*.23);
  }
  if(floor==='mud'&&grain(x+.5,y+.5)>.25){
    const u=.28+random()*.44,v=.27+random()*.46,w=.16+random()*.24;
    c.translate(u,v);c.rotate(random()*.55-.275);
    const pool=new Path2D();
    for(let i=0;i<18;i++){
      const t=i*Math.PI/9,r=w*(.86+random()*.22+.09*Math.sin(3*t));
      pool.lineTo(r*Math.cos(t),r*.48*Math.sin(t));
    }
    pool.closePath();c.globalAlpha=.56;c.fillStyle=light;c.fill();
    c.strokeStyle=dark;c.lineWidth=.035;c.stroke();
    c.globalAlpha=.79;stroke(c,p.floor,.026,-w*.57,-.02,-w*.1,-.02);
    stroke(c,p.floor,.018,w*.04,.04,w*.46,.04);
  }else if(floor==='sand'){
    c.globalAlpha=.43;
    for(let j=0;j<3;j++){
      const v=j/3+.17;
      const wave=u=>v+.104*Math.sin((x+u)*2+y+j*.46);
      for(const [color,dy] of [[dark,0],[light,-.045]]){
        c.strokeStyle=color;c.lineWidth=.027;c.beginPath();
        for(let i=0;i<=10;i++)c.lineTo(i/10,wave(i/10)+dy);
        c.stroke();
      }
    }
  }else if(floor==='moss'){
    for(let j=0;j<4;j++){
      const u=random(),v=random();
      if(grain(x+u,y+v)<-.48)continue;
      for(let i=0;i<9;i++){
        const a=u+(random()-.5)*.32,b=v+(random()-.5)*.28;
        spot(a,b,.078,.053,random(),dark,.48);
        spot(a-.012,b-.028,.048,.029,random(),light,.6);
      }
    }
  }else{
    for(let i=0;i<3;i++){
      const u=random(),v=random(),w=.035+random()*.068;
      spot(u,v,w,w*.59,-.25,dark,.6);
      spot(u-.01,v-.022,w*.7,w*.36,-.25,base,.89);
    }
    if(floor==='dirt'&&random()<.29){
      c.globalAlpha=.52;stroke(c,dark,.021,.19,.51,.34,.47,.46,.55,.61,.49);
      stroke(c,dark,.017,.34,.47,.37,.35,.45,.31);
    }
  }
  c.restore();return true;
}

export function floorTile(c,x,y,{floor,vertical},p,seed){
  if(Object.hasOwn(soils,floor))return soilTile(c,x,y,floor,p,seed);
  const wood=woods[floor],colors=wood??stones[floor];
  if(!colors)return false;
  const mod=(v,n)=>(v%n+n)%n;
  const random=rng(seed+'/grain/'+x+'/'+y);
  c.save();c.translate(x,y);
  if(vertical){c.translate(1,0);c.rotate(Math.PI/2)}
  const u=vertical?y:x,v=vertical?-x-1:y;
  const mono=p.paper==='#faf9f4';
  const edge=mono?'#302b283c':'#40251f50';
  c.globalAlpha=mono?.26:.54;
  function fill(a,b,w,h,i){
    c.fillStyle=tone(p,colors[mod(i,3)]);c.fillRect(a,b,w,h);
    stroke(c,'#fff8de9a',.024,a+.01,b+.02,a+w-.01,b+.02);
    stroke(c,edge,.023,a,b,a+w,b);
  }
  if(floor==='fracture'){
    // Adjacent cells share the same break points along each edge.
    const split=(a,b)=>.22+.56*rng(seed+'/fault/'+a+'/'+b)();
    const t=split(x,y),r=split(x+1,y),b=split(x,y+1),l=split(x,y);
    const m=.3+random()*.4,n=.3+random()*.4;
    for(const pts of [[0,l,0,0,t,0],[t,0,1,0,1,r],[1,r,1,1,b,1],[b,1,0,1,0,l]]){
      c.beginPath();c.moveTo(m,n);
      for(let i=0;i<6;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.fillStyle=tone(p,colors[Math.floor(random()*3)]);c.fill();
      stroke(c,edge,.035,pts[0],pts[1],m,n);
      stroke(c,'#ffffff55',.014,pts[0]+.022,pts[1],m+.022,n);
    }
  }else if(floor==='riverstone'||floor==='sandflags'){
    const cobble=floor==='riverstone',rows=cobble?3:2;
    c.fillStyle=tone(p,colors[2]);c.fillRect(0,0,1,1);
    for(let j=0;j<rows;j++){
      const count=cobble?2+Math.floor(random()*2):1+mod(x+y+j,2);
      let a=0;
      for(let i=1;i<=count;i++){
        const end=i===count?1:(i+random()*.32-.16)/count;
        c.beginPath();c.roundRect(a+.012,j/rows+.012,end-a-.024,1/rows-.024,cobble?.14:.045);
        c.fillStyle=tone(p,colors[Math.floor(random()*3)]);c.fill();
        c.lineWidth=.023;c.strokeStyle=edge;c.stroke();
        stroke(c,'#fff8de99',.021,a+.09,j/rows+.07,end-.09,j/rows+.065);
        a=end;
      }
    }
  }else if(floor==='parquet'){
    if(mod(u+v,2)) {c.translate(1,0);c.rotate(Math.PI/2)}
    for(let i=0;i<4;i++){
      fill(0,i/4,1,.25,u+i-v);
      stroke(c,edge,.012,.16,i/4+.12,.42,i/4+.1,.78,i/4+.13);
    }
    stroke(c,edge,.025,0,0,0,1,1,1,1,0);
  }else if(wood){
    const n=floor==='walnut'?2:floor==='washed'?4:3;
    for(let i=0;i<n;i++){
      const row=v*n+i,b=i/n,h=1/n,run=floor==='washed'?2:3;
      const offset=mod(row*5+Math.floor(row/3),run);
      fill(0,b,1,h,row+Math.floor((u+offset)/run));
      if(!mod(u+offset,run)){
        stroke(c,edge,.026,0,b,0,b+h);
        c.fillStyle=edge;c.fillRect(.064,b+h*.39,.035,.035);
      }
      const k=b+h*(.25+random()*.44);
      stroke(c,'#4a2a2136',.014,.03+random()*.16,k,.42,k+.014,.68,k-.008,.92,k);
      if(random()<.09){
        c.strokeStyle=edge;c.lineWidth=.015;c.beginPath();c.ellipse(.46,k,.09,.03,.12,0,7);c.stroke();
      }
    }
  }else{
    const n=floor==='limestone'?1:2;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const a=i/n,b=j/n,h=1/n;
      fill(a,b,h,h,Math.floor(random()*3));
      stroke(c,edge,.026,a,b,a,b+h);
      stroke(c,'#fff7df99',.017,a+.03,b+h-.09,a+.03,b+.04,a+h-.09,b+.04);
      if(floor==='terracotta'){c.fillStyle=edge;c.fillRect(a+.04,b+.04,.05,.05)}
      else if(random()<.24)stroke(c,edge,.016,a+h*.44,b,a+h*.55,b+.09,a+h*.49,b+.14);
    }
  }
  c.restore();return true;
}
export function floorSample(c,floor,p){
  const unit=c.canvas.width/5;
  c.save();c.fillStyle=p.floor;c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.scale(unit,unit);
  for(let y=0;y<2;y++)for(let x=0;x<5;x++)floorTile(c,x,y,{floor:floor==='match'?['honey','honey','walnut','limestone','limestone'][x]:floor},p,'sample');
  c.restore();
}

export function paintedWall(c,s,type,p,random){
  if(!Object.hasOwn(paintedWalls,type))return false;
  const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],len=Math.hypot(dx,dy);
  c.save();c.translate(...s.a);c.rotate(Math.atan2(dy,dx));
  const timber=type==='hewn'||type==='plaster',brick=type==='redbrick';
  const n=Math.ceil(len/(timber?1.8:brick?.42:type==='greywall'?.54:.84)),w=len/n;
  for(let i=0;i<n;i++){
    const a=i*w,b=a+w;
    if(timber){
      const beam=type==='hewn';
      c.fillStyle=tone(p,beam?'#a56a42':'#d5b991');c.fillRect(a,-.108,w,.216);
      stroke(c,'#fff1c597',.028,a,-.077,b,-.077);
      stroke(c,'#29151e7d',.035,a,.077,b,.077);
      if(beam)stroke(c,'#322025a1',.021,a,0,a+w*.58,.024,b,-.011);
      const post=Math.min(w*.36,.16);
      c.fillStyle=p.ink;c.fillRect(a,-.176,post+.045,.352);
      c.fillStyle=tone(p,beam?'#c28a55':'#875338');c.fillRect(a+.022,-.14,post,.28);
      stroke(c,p.ink,.02,a+.03,-.1,a+post,.09);
    }else{
      const colors=brick?['#bb7351','#af664a','#d98f69']:type==='greywall'?['#85908b','#a89f90','#9da3a1']:['#d1b990','#c1a882','#e1ccaa'];
      const h=type==='greywall'?.1+random()*.038:.112;
      const k=Math.min(.055,w*.18);
      c.fillStyle=tone(p,random.pick(colors));c.beginPath();
      for(const [x,y] of [[a+.014,-h*.6],[a+k,-h],[b-k,-h],[b-.012,-h*.56],[b-.017,h*.73],[b-k,h],[a+k,h],[a+.014,h*.56]])c.lineTo(x,y);
      c.closePath();c.fill();
      stroke(c,'#fff5d693',.026,a+k,-h+.027,b-k,-h+.027);
      stroke(c,'#3524336e',.032,a+k,h-.025,b-k,h-.025);
      if(!brick&&random()<.28)stroke(c,'#4434348a',.019,a+w*.45,-h,a+w*.51,-.02,a+w*.47,.016);
    }
  }
  c.restore();return true;
}

// Coordinates here are in the same 32-unit grid as threshold().
export function paintedDoor(c,type,p,length){
  if(!Object.hasOwn(paintedDoors,type))return false;
  const half=length*16,w=half-2.5;
  c.fillStyle=p.ink;c.fillRect(-half,-6.5,2*half,13);
  const leaves=Math.max(1,Math.round(length)),step=2*w/leaves;
  for(let i=0;i<leaves;i++){
    const a=-w+i*step,b=a+step;
    c.fillStyle=tone(p,({batten:'#d7a96e',strap:'#9b6647',panel:'#8d4736',stable:'#ac794a'})[type]);
    c.fillRect(a+.5,-5,step-1,10);
    for(let j=1;j<4;j++)stroke(c,'#29181c85',.65,a+j*step/4,-5,a+j*step/4,5);
    stroke(c,'#fff2b099',.85,a+1,-4,b-1,-4);
    if(type==='stable')stroke(c,p.ink,1.6,a+2,4,b-2,-4);
    if(type==='panel'){
      c.strokeStyle=tone(p,'#d19c52');c.lineWidth=.85;
      for(const x of [a+2,a+step/2+1])c.strokeRect(x,-3,step/2-3,6);
    }else for(const x of [a+2,b-3.6]){
      c.fillStyle=type==='strap'?p.ink:tone(p,'#79472b');c.fillRect(x,-5,type==='strap'?2.8:1.6,10);
    }
    c.beginPath();c.arc(i%2?a+6:b-6,0,1.52,0,7);c.fillStyle=tone(p,'#edbd62');c.fill();c.strokeStyle=p.ink;c.lineWidth=.7;c.stroke();
  }
  for(const x of [-half,half-2.7]){c.fillStyle=p.ink;c.fillRect(x,-8,2.7,16)}
  return true;
}
