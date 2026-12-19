import {hollow} from './cave-shapes.js';
import {isPremises} from './premises.js';
import {formFor} from '../content/forms.js';
import {sitePlan} from './site-plan.js';
import {dragonSize,dragonAge,dragonType} from '../content/dragons.js';
import {denBanks,isDen} from '../content/dens.js';
import {architecture,framework} from '../content/architecture.js';
import {rng} from './random.js';

// Each new space grows off a live wall. The parent links are the actual
// critical routes, so a branch survives even when it curls back near its root.
export function keepOutline(settings){
  if(settings.keepShape&&settings.keepShape!=='auto')return settings.keepShape;
  return settings.roundness===0?'square':rng(settings.seed+'/keep-outline').pick(['round','square','octagon']);
}

export function growFloor(settings,theme,index,count){
  const building=sitePlan(settings,index,count);
  if(building)return building;
  const random=rng(settings.seed+'/growth/'+index);
  const rooms=[],branches=[],edges=[];

  const {style}=formFor(settings,index);
  const persistence=.15+random()*.65;
  const profile=theme.profile;
  const {alignment,spread,plan}=architecture(settings.theme);
  const element=settings.theme==='dragon'?dragonType(settings):null;
  const surface=!index&&['bailey','stockade'].includes(plan);
  const frame=framework(index&&['bailey','stockade'].includes(plan)?'compact':plan,settings.theme,count,rng(settings.seed+'/frame/'+index),style);
  if(surface&&keepOutline(settings)!=='square'){
    const chambers=frame.slice(0,count).filter(a=>a.kind==='keep');
    // Two columns should span the same distance as two or three rows.
    const full=chambers.length>=5;
    for(const a of chambers){
      const firstColumn=a.parent===1||(a.parent===2&&a.dy!==0);
      a.w=full?(firstColumn?13:15):9;
      if(a.dy)a.h=7;
    }
  }
  for(let i=0;i<count;i++){

    const landmark=!i||i%7===4||random()<.12;
    let w=landmark?random.pick([9,11,13,15]):random.pick([5,7,7,9,11]);
    let h=landmark?random.pick([7,9,11,13]):random.pick([5,5,7,9]);
    if(profile==='cells'&&!landmark){w=Math.min(w,7);h=Math.min(h,7);}
    if(profile==='grand'&&landmark){w=Math.max(w,13);h=Math.max(h,11);}
    if(profile==='tower')w=h=Math.min(13,Math.max(w,h));
    if(settings.theme==='caves'&&!landmark)w=Math.min(15,w+2);
    if(settings.theme==='cavern'&&landmark)h=w;
    if(settings.theme==='glacier'&&!landmark){w=5;h=Math.max(9,h);}
    if(settings.theme==='basalt'&&!landmark){w=Math.max(w,11);h=7;}
    if(settings.theme==='spider'&&!landmark)w=h=Math.min(9,w);
    if(settings.theme==='tide'&&landmark)w=15;
    if(settings.theme==='dragon'&&landmark)h=Math.max(11,h);
    if(settings.theme==='troll'&&!landmark)h=Math.min(h,7);
    const anchor=frame[i];
    if(anchor)({w,h}=anchor);
    if(settings.space==='tight'){w=Math.max(5,w-2);h=Math.max(5,h-2);}
    if(settings.space==='open'){w=Math.min(15,w+2);h=Math.min(13,h+2);}
    if(settings.theme==='dragon')[w,h]=dragonSize(settings,anchor?.role,count,w,h,index,i);
    if(random()<.5&&!anchor)[w,h]=[h,w];
    if(settings.theme!=='dragon'&&w*h>200)h=13;
    let best={cx:0,cy:0,score:Infinity};
    const tip=random()<persistence?rooms.at(-1):random.pick(rooms);
    const entrance=rooms.find(r=>r.plannedRole===0);
    const west=Math.min(0,...rooms.map(r=>r.cx-r.w/2)),east=Math.max(0,...rooms.map(r=>r.cx+r.w/2));
    const north=Math.min(0,...rooms.map(r=>r.cy-r.h/2)),south=Math.max(0,...rooms.map(r=>r.cy+r.h/2));
    for(const branch of branches){
      const {parent,dx,dy}=branch;
      const preferred=anchor&&parent===rooms[anchor.parent]&&dx===anchor.dx&&dy===anchor.dy;
      let gap=preferred&&!theme.natural?3:random.int(3,spread);
      const ward=surface&&style==='concentric';
      if(ward&&(parent.structure==='keep')!==(anchor?.kind==='keep'))gap=10;
      let shift=(preferred&&!theme.natural)||random()<alignment?0:random.int(-8,8);
      if(theme.natural){
        if(style==='fracture'){shift=0;gap=Math.min(6,gap);}
        if(style==='braid'){gap=Math.min(5,gap);shift=Math.round(shift*.6);}
        if(style==='cluster')gap=i%5?3:spread;
        if(style==='terrace'&&dy)shift=dy*4;
        if(['ghoul','spider','dragon','troll'].includes(settings.theme)){
          const burrow=['ghoul','spider'].includes(settings.theme);
          gap=Math.max(3,Math.min(gap,burrow?7:4));
          shift=random.pick([-1,1])*random.int(2,burrow?7:5);
        }
        if(settings.theme==='basilisk'){
          shift=random.pick([-1,1])*random.int(2,6);
          gap=style==='terrace'?3:random.int(4,7);
        }
        if(settings.theme==='kobold'){
          shift=0;
          if(preferred)gap=3+(style==='branch'?2:style==='braid'?0:1);
        }
      }
      if(element==='water'){gap=3;shift=Math.round(shift*.5);}
      if(element==='storm')gap+=3;
      if(element==='frost')shift*=2;
      if(element==='earth'){gap=3;shift=0;}
      const cx=parent.cx+dx*((parent.w+w)/2+gap)+(dx?0:shift);
      const cy=parent.cy+dy*((parent.h+h)/2+gap)+(dy?0:shift);
      // Reserve the surface approach inside the 300-cell scene limit.
      const limit=surface&&['keep','concentric'].includes(style)?134:139;
      if(Math.abs(cx)+(w-1)/2>limit||Math.abs(cy)+(h-1)/2>limit)continue;
      if(surface&&entrance&&cx-w/2<entrance.cx-entrance.w/2-1)continue;
      if(theme.natural&&!index&&count<60&&cx-w/2< -12)continue;
      if(entrance&&cx<entrance.cx&&Math.abs(cy-entrance.cy)<h/2+2)continue;
      const width=Math.max(east,cx+w/2)-Math.min(west,cx-w/2);
      const height=Math.max(south,cy+h/2)-Math.min(north,cy-h/2);
      let score=surface?(preferred?-10000:0)+width+height+Math.abs(width-height*1.36)*.48+
        Math.max(0,-cx)*2+random()*3:(preferred?-1000:0)+Math.hypot(cx*(profile==='vein'?.55:.82),cy*1.21)+Math.abs(width-height*1.44)*.73+random()*(profile==='tower'?8:24)-(tip===parent?25:0)-branch.momentum;
      if(style==='ridge')score+=height*2.8-width*.52;
      if(style==='wards')score+=Math.abs(cx)*.83+Math.abs(cy)*.15+Math.abs(width-height*.71)*1.2;
      if(style==='terrace')score+=Math.abs(cy-cx*.32)*1.6;
      if(style==='branch')score-=branch.momentum*1.55;
      if(style==='braid')score+=Math.abs(width-height)*.8;
      if(style==='fracture')score+=Math.abs(cy)*.72;
      if(style==='cluster')score+=Math.hypot(cx,cy)*.4-12*Number(parent===rooms.at(-1));
      if(score>=best.score)continue;
      if(rooms.some(r=>{
        const clearance=ward&&(r.structure==='keep')!==(anchor?.kind==='keep')?10:3;
        return Math.abs(cx-r.cx)<(w+r.w)/2+clearance&&Math.abs(cy-r.cy)<(h+r.h)/2+clearance;
      }))continue;
      best={cx,cy,score,branch};
    }
    if(i&&!best.branch)throw new Error('Floor exceeded scene bounds');
    const room={cx:best.cx,cy:best.cy,w,h,level:index,locked:false};
    if(anchor?.role!==undefined&&anchor.role<count)room.plannedRole=anchor.role;
    if(anchor?.kind)room.structure=anchor.kind;
    if(best.branch){
      branches.splice(branches.indexOf(best.branch),1);
      edges.push({a:best.branch.parent,b:room,required:true});
    }
    rooms.push(room);
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const straight=dx===best.branch?.dx&&dy===best.branch?.dy;
      branches.push({parent:room,dx,dy,momentum:straight?random()*14:0});
    }
  }
  return {rooms,edges};
}

const radial=new Set(['Observatory','Summoning Circle','Ritual Chamber','Cistern','Bone Well','Watchtower','Guard Tower','Beacon Chamber','Settling Tank','Reliquary','Inner Sanctum','Offering Room','Urn Chamber','Overflow Basin']);
const rectangular=new Set(['Apprentice Quarters','Cell Block','Solitary Cell','Barracks','Mess Kitchen','Kitchen','Pantry','Dormitory','Infirmary','Workshop','Forge','Armory','Scriptorium','Closed Stacks','Great Hall','Refectory','Provision Store','Guard Hall','Gatehouse','Muster Yard','Inner Bailey','Training Yard','Cloister']);
const excavated=new Set(['Extraction Face','Cargo Cavern','Underground Pool','Crystal Hollow','Fossil Gallery','Spore Grotto','Dripstone Hollow']);

// Rank candidates together. This keeps a small tower from accidentally
// getting twelve identical rotundas and a prison from getting circular cells.
export function shapeFloor(rooms,theme,settings,level,keepShape){
  const t=settings.roundness/100;
  const {bias}=architecture(settings.theme);
  const ranked=rooms.map(room=>{
    const [name,,,base=name]=theme.rooms[room.templateIndex];
    const random=rng(settings.seed+'/outline/'+level+'/'+room.id);
    const organic=theme.natural||excavated.has(name)||(['mine','hideout'].includes(settings.theme)&&excavated.has(base));
    const round=room.structure==='tower'||room.structure==='rotunda'||radial.has(name)||
      (room.structure==='turret'&&!rectangular.has(name)&&!['Apprentice Quarters','Washhouse'].includes(name));
    const straight=rectangular.has(name)||rectangular.has(base)||room.structure==='court';
    const aspect=Math.min(room.w,room.h)/Math.max(room.w,room.h);
    const score=(round?4:straight?-2:0)+aspect*1.8+random()*1.35;
    return {room,name,random,organic,round,straight,score};
  });
  const built=ranked.filter(r=>!r.organic).sort((a,b)=>b.score-a.score);
  const fraction=Math.pow(t,1.65-bias*.95);
  const count=Math.round(fraction*built.length);
  const circular=new Set(built.slice(0,count));
  for(const entry of ranked){
    const {room,name,random,organic,round,straight}=entry;
    if(isPremises(settings)){
      carve(room,random,'rectangle');
      room.cells=room.cells.map(([x,y])=>[room.cx+x,room.cy+y]);
      if(room.projection){
        const {depth,side,profile}=room.projection;
        const a=(room.w-1)/2,b=(room.h-1)/2;
        room.cells=room.cells.filter(([x,y])=>{
          const j=(y-room.cy)*side-b+depth;
          if(j<=0)return true;
          const t=j/(depth+.5),u=Math.abs(x-room.cx);
          if(profile==='cross')return j<=depth/2?u<=a-1:u<=a;
          if(profile==='turret')return u<=Math.max(1,Math.round(Math.min(a,depth)*Math.sqrt(1-t*t)));
          return u<=Math.max(1,Math.round(a*(profile==='bow'?Math.sqrt(1-t*t):1-.8*t)));
        });
        room.shape='joined';
      }
      if(room.structure==='openGallery'){
        room.cells=room.cells.filter(([x,y])=>Math.abs(x-room.cx)>=(room.w-3)/2||Math.abs(y-room.cy)>=(room.h-3)/2);
        room.cx=room.x+1;room.shape='gallery';
      }
      continue;
    }
    if(room.tiles){
      room.cells=room.tiles.map(([x,y])=>[room.cx+x,room.cy+y]);
      delete room.tiles;
      const xs=room.cells.map(p=>p[0]),ys=room.cells.map(p=>p[1]);
      room.x=Math.min(...xs);room.y=Math.min(...ys);
      room.w=Math.max(...xs)-room.x+1;room.h=Math.max(...ys)-room.y+1;
      room.shape=t&&['rotunda','spire'].includes(room.structure)?'vaulted':'rectangle';
      room.corner=0;
      continue;
    }
    let shape='rectangle';
    if(t>0){
      if(organic)shape='cave';
      else if(t===1||(round&&t>=.35)||(circular.has(entry)&&(!straight||t>.65)))shape='round';
      else if(!straight&&t>.16&&Math.min(room.w,room.h)>=7){
        if(['Chapel','Sanctuary','Processional Hall'].includes(name))shape='cross';
        else if(random()<.56)shape='recessed';
      }
    }
    if(settings.theme==='prison'||room.structure==='keep')shape='rectangle';
    if(t&&settings.theme==='hideout'&&/Escape Tunnel|Lookout|Hidden Dock|Cargo Cavern/.test(name))shape='cave';

    carve(room,random,shape,settings.roundness,settings.theme);
    if(settings.theme==='dragon'&&dragonAge(settings)>=2){
      // A broad central shelf connects the mouths of adult flight tunnels.
      const occupied=new Set(room.cells.map(pt=>pt.join()));
      const a=Math.floor(room.w*.26),b=Math.floor(room.h*.26);
      for(let y=-b;y<=b;y++)for(let x=-a;x<=a;x++)if(!occupied.has([x,y].join()))room.cells.push([x,y]);
    }
    if(shape==='round')room.shape='vaulted';
    room.cells=room.cells.map(([x,y])=>[room.cx+x,room.cy+y]);
  }
  if(keepShape==='round'||keepShape==='octagon'){
    const chambers=rooms.filter(r=>r.structure==='keep');
    const bounds=axis=>{
      const values=chambers.flatMap(r=>r.cells.map(p=>p[axis]));
      const lo=Math.min(...values),hi=Math.max(...values);
      return [(lo+hi)/2,(hi-lo+1)/2];
    };
    const [x,rx]=bounds(0),[y,ry]=bounds(1);
    // Carve one envelope across all chambers before doors are routed.
    // Internal partitions and the gallery remain independent editable rooms.
    for(const r of chambers){
      r.cells=r.cells.filter(([u,v])=>{
        const a=Math.abs(u-x)/rx,b=Math.abs(v-y)/ry;
        return keepShape==='round'?a*a+b*b<=1:a+b<=1.42;
      });
      if(r.cells.length<r.w*r.h)r.shape='vaulted';
      r.corner=keepShape==='round'?95:65;
    }
  }
}

// A cave is a sequence of overlapping lobes with independent banks and an
// offset pinch point. Every span contains the central walkable strip.
function caveBanks(a,b,random,t){
  const phase=random()*Math.PI*2,drift=random()-.5;
  const neck=random()*.96-.48,frequency=random()*1.25+1.45;
  const banks=[-1,1].map(side=>{
    const offset=random()*Math.PI*2;
    const spans=[];
    for(let y=-b;y<=b;y++){
      const u=y/(b+.5);
      const taper=Math.sqrt(1-u*u);
      const lobe=.2*Math.sin(frequency*Math.PI*u+offset);
      const shift=side*(drift*u*.64+.22*Math.sin(u*3+phase));
      const pinch=.32*Math.exp(-((u-neck)**2)/.067);
      spans.push(.24+.71*taper+lobe+shift-pinch+(random()-.5)*.18);
    }
    const peak=Math.max(...spans);
    return spans.map(n=>Math.max(1,Math.round(a*(1-Math.sqrt(2*t)*(1-n/peak)))));
  });
  return y=>banks.map(bank=>bank[y+b]);
}

export function carve(room,random,shape,roundness=100,theme){
  const a=(room.w-1)/2,b=(room.h-1)/2;
  if(shape==='cave'&&roundness>0&&(['caves','cavern','basilisk','dragon'].includes(theme)||
    (!isDen(theme)&&random()<.54))){
    room.cells=hollow(room,random,roundness,theme);
    room.shape='cave';room.corner=100;
    return;
  }
  const banks=shape==='cave'?denBanks(theme,a,b,random,roundness/100)??caveBanks(a,b,random,roundness/100):null;
  const inset=random.int(1,Math.max(1,Math.floor(a*.48)));
  const depth=random.int(1,Math.max(1,Math.floor(b*.65)));
  const symmetric=random()<.6;
  const cells=[];
  for(let y=-b;y<=b;y++){
    let width=a;
    if(shape==='round')width=Math.max(1,Math.round(a*Math.sqrt(1-(y/(b+.5))**2)));
    if(shape==='cross'&&Math.abs(y)>Math.floor(b*.42))width=Math.max(1,Math.floor(a*.48));
    if(shape==='recessed'&&(symmetric?Math.abs(y):y)>b-depth)width-=inset;
    const [left,right]=banks?banks(y):[width,width];
    for(let x=-left;x<=right;x++)cells.push([x,y]);
  }
  room.shape=shape==='recessed'?'stepped hall':shape;
  room.corner=['round','cave'].includes(shape)?100:0;
  room.cells=cells;
}
