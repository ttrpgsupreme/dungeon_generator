import {grandPlan,grandSite} from './grand-plan.js';
import {isPremises,premisesPlan} from './premises.js';
import {spirePlan} from './spire.js';
import {formFor} from '../content/forms.js';
import {plannedName} from './purpose.js';
import {rng} from './random.js';

// The indices follow the room programme in purpose.js. Each instruction
// places one role beside a related role, with allowable sides in local
// compass order. North/south are mirrored together to keep wings coherent.
// Layout choices are made before carving, routing and furnishing.
const wings={
  // Gate, cloister, sanctuary. The kitchen and pantry serve the refectory.
  monastery:[[2,0,'E'],[1,2,'E'],[3,2,'S'],[4,2,'N'],[5,3,'EW'],[11,5,'ES'],[6,4,'EW'],[7,1,'NE'],[8,7,'ES'],[9,5,'SW'],[10,6,'NE'],[12,4,'NW'],[13,12,'WS']],
  // Audience axis with ceremonial and domestic suites on opposite sides.
  // The front counter serves a common room, kitchen and quieter bedroom wing.
  // The treasury and ancestral vault lie beyond the audience hall.
  fortress:[[5,0,'E'],[1,5,'E'],[2,0,'N'],[3,0,'S'],[4,2,'ES'],[6,1,'E'],[7,3,'S'],[8,6,'EN'],[9,5,'S'],[10,9,'SE'],[11,10,'E'],[12,2,'N'],[13,3,'ES']],
  // Purification at the threshold, offerings before the inner sanctum.
  crypt:[[2,0,'E'],[1,2,'E'],[3,1,'NE'],[4,0,'S'],[5,2,'S'],[6,2,'N'],[7,5,'ES'],[8,0,'N'],[9,3,'E'],[10,6,'NE'],[11,1,'ES'],[12,4,'S'],[13,5,'S']],
  // Hidden approach through the initiation rooms, then the altar and vault.
  cult:[[2,0,'E'],[1,2,'N'],[3,1,'E'],[4,1,'N'],[5,2,'S'],[6,3,'NE'],[7,2,'E'],[8,5,'W'],[9,4,'EN'],[10,5,'E'],[11,10,'S'],[12,9,'N'],[13,6,'E']],
  catacomb:[[1,0,'E'],[2,1,'E'],[3,2,'S'],[4,2,'N'],[5,3,'S'],[6,2,'E'],[7,6,'S'],[8,6,'E'],[9,1,'S'],[10,8,'N'],[11,8,'E'],[12,9,'S'],[13,0,'N']],
  // Supervised intake, cell wing, fenced exercise yard and staff services.
  library:[[1,0,'E'],[2,1,'E'],[3,1,'N'],[4,2,'N'],[5,3,'W'],[6,2,'E'],[7,3,'N'],[8,5,'N'],[9,1,'S'],[10,2,'S'],[11,0,'S'],[12,10,'S'],[13,6,'ES']],
  // Receiving, heat, casting and quenching form a continuous production line.
  foundry:[[1,0,'E'],[2,1,'E'],[3,2,'E'],[4,1,'N'],[5,3,'S'],[6,2,'S'],[7,2,'N'],[8,0,'N'],[9,0,'S'],[10,9,'S'],[11,10,'E'],[12,5,'ES'],[13,3,'E']],
  alchemy:[[2,0,'E'],[1,2,'E'],[3,2,'N'],[4,2,'S'],[5,1,'E'],[6,5,'N'],[7,3,'E'],[8,4,'E'],[9,1,'S'],[10,4,'S'],[11,7,'N'],[12,0,'N'],[13,9,'S']],
  // Trunks carry ore, water or cargo. Subsidiary runs serve the trunk.
  mine:[[3,0,'E'],[2,3,'E'],[1,2,'E'],[4,1,'S'],[5,3,'N'],[6,2,'N'],[7,2,'S'],[8,0,'N'],[9,8,'N'],[10,1,'E'],[11,6,'E'],[12,0,'S'],[13,1,'N']],
  sewer:[[2,0,'E'],[1,2,'E'],[3,1,'N'],[4,2,'S'],[5,1,'E'],[6,4,'S'],[7,3,'NE'],[8,4,'E'],[9,7,'E'],[10,6,'W'],[11,10,'S'],[12,1,'S'],[13,5,'E']],
  hideout:[[2,0,'E'],[1,2,'NS'],[3,2,'S'],[4,1,'E'],[5,4,'N'],[6,3,'SE'],[7,2,'E'],[8,1,'NW'],[9,3,'W'],[10,0,'N'],[11,6,'E'],[12,4,'E'],[13,6,'W']]
};

const offsets={E:[1,0],W:[-1,0],N:[0,-1],S:[0,1]};
const compact=new Set(['monastery','alchemy','library']);
// Bay dimensions belong to the room. A chapel no longer forces every
// storeroom above and below it to have the same width.
function dimensions(theme,role,style,adjust,random){
  const name=plannedName(theme,{plannedRole:role});
  let w=random.pick([5,7,7,9]),h=random.pick([5,7,7,9]);
  if(/hall|chamber|refectory|yard|common room|floor|grotto|cavern|house/i.test(name)){
    w=random.pick([9,11,13]);h=random.pick([7,9,11]);
  }
  if(/passage|cell block|gallery|dormitory|barracks|stacks|haulage|fermentation|drain/i.test(name)){
    w=random.pick([11,13,15]);h=random.pick([5,7]);
    if(style==='comb'||random()<.38)[w,h]=[h,w];
  }
  if(/cistern|pit|shaft|well|vault|niche|store|pantry|solitary/i.test(name)){
    w=random.pick([5,7]);h=random.pick([5,7]);
  }
  if(name==='Cloister'||(style==='fan'&&/reading hall|guard hall|main sluice|distillation hall/i.test(name))){
    w=h=random.pick([11,13]);
  }
  if(/sanctuary|inner sanctum|chapel/i.test(name)){w=11;h=random.pick([7,9,11]);}
  if(role===0){w=random.pick([5,7,9]);h=random.pick([7,9]);}
  if(theme==='sewer'){
    if([1,2,3].includes(role))return [15,13];
    if(role===9)return [13,11];
    if([0,5,7].includes(role))return [11,9];
  }
  return [Math.max(5,Math.min(15,w+adjust)),Math.max(5,Math.min(13,h+adjust))];
}

// Try several positions along each wall. Each family has its own preferred
// distances, direction of growth, and attachment points for later additions.
export function sitePlan(settings,level,count){
  const theme=settings.theme,form=formFor(settings,level);
  const random=rng(settings.seed+'/building/'+theme+'/'+level);
  if(grandSite(settings))return grandPlan(settings,level,count,form.name,random);
  if(theme==='prison')return prisonPlan(level,count,form.style,random);
  if(theme==='tower')return spirePlan(settings,level,count);
  if(isPremises(settings))return premisesPlan(settings,level,count);
  const rules=wings[theme];
  if(!rules)return null;
  const {style,changes}=form;
  const size=role=>dimensions(theme,role,style,adjust,random);
  const mirror=random.pick([-1,1]),dense=compact.has(theme);
  const adjust=settings.space==='tight'?-2:settings.space==='open'?2:0;
  const rooms=[],edges=[],roles=new Map();
  const minGap=theme==='sewer'?(count>48?4:count>24?6:9):dense?1:3;
  const run=random.pick([-1,1]);
  const spread=random.int(2,5);
  const extensions=new Map();
  const center=()=>roles.get(theme==='monastery'?2:1)??rooms[0];
  function place(cx,cy,w,h,role,parent){
    const r={cx,cy,w,h,level,locked:false};
    if(role!==undefined){r.plannedRole=role;roles.set(role,r);}
    if(theme==='library'&&style==='fan'&&role===1)r.structure='rotunda';
    if(parent){
      edges.push({a:parent,b:r,required:true});
      extensions.set(parent,(extensions.get(parent)??0)+1);
    }
    rooms.push(r);
  }
  place(0,0,...size(0),0);

  function extend(role,anchor,sides){
    const preferred=roles.get(anchor);
    const order=random.shuffle([...sides]);
    const [w,h]=size(role);
    const cloister=theme==='monastery'&&[1,2,3,4].includes(role);
    const early=role!==undefined;
    const hub=center();
    const gap=theme==='sewer'?minGap+random.int(0,count>24?1:4):cloister?1:style==='court'?minGap:
      style==='branch'?random.int(4,9):style==='cluster'?random.pick([minGap,minGap,spread+3]):
      style==='fan'||style==='split'?random.int(3,6):random.int(minGap,minGap+2);
    const formal=theme==='sewer'||cloister||style==='axis'||style==='comb'||style==='fan';
    const drift=formal?0:style==='branch'?7:style==='court'?1:4;
    let best;
    function consider(parent,side,dx,dy,space,slide){
      const x=parent.cx+dx*((parent.w+w)/2+space)+(dx?0:slide);
      const y=parent.cy+dy*((parent.h+h)/2+space)+(dy?0:slide);
      if(Math.abs(x)+(w-1)/2>139||Math.abs(y)+(h-1)/2>139)return;
      if(x<0&&Math.abs(y)<h/2+2)return;
      const relX=x-hub.cx,relY=y-hub.cy;
      const dist=Math.hypot(relX,relY);
      const degree=extensions.get(parent)??0;
      const proximity=preferred?Math.hypot(x-preferred.cx,y-preferred.cy):0;
      const align=order.indexOf(side);
      let score=(align<0?0:cloister?500:36-align*8)-proximity*.42;
      score+=random()*10;
      if(style==='court')score-=dist*.62+Math.abs(slide)*1.4;
      if(style==='fan')score+=Math.hypot(parent.cx-hub.cx,parent.cy-hub.cy)*.8-dist*.64-degree*4;
      if(style==='terrace')score-=Math.abs(relY-run*relX*.32)*.85+Math.abs(relX)*.19;
      if(style==='axis'||style==='comb')score-=Math.abs(relY)*(style==='axis'?1.2:.48)+Math.abs(relX)*.18;
      if(style==='split')score-=Math.abs(relX)*.84+Math.abs(relY)*.15+degree*3;
      if(style==='cluster')score+=degree*2-dist*.32;
      if(style==='branch')score+=Math.abs(slide)*.86-dist*.18-degree*7+(parent===rooms.at(-1)?10:0);
      if(!early)score-=dist*.11;
      if(best&&score<=best.score)return;
      if(rooms.some(r=>{
        const gap=r===parent?Math.min(space,minGap):minGap;
        return Math.abs(x-r.cx)<(w+r.w)/2+gap&&Math.abs(y-r.cy)<(h+r.h)/2+gap;
      }))return;
      best={x,y,parent,score};
    }
    function search(parent){
      for(const [side,[dx,dy]] of Object.entries(offsets)){
        const shift=random.int(-drift,drift);
        consider(parent,side,dx,dy*mirror,gap,shift);
        consider(parent,side,dx,dy*mirror,minGap,0);
        if(early&&!formal){
          const corner=Math.floor(((dx?parent.h+h:parent.w+w)-4)/2);
          for(const sign of [-1,1])consider(parent,side,dx,dy*mirror,gap,sign*corner);
        }
      }
    }
    if(preferred)search(preferred);
    if(!best)for(const parent of rooms)search(parent);
    // A compact addition can still fit beside a busy row of long halls.
    if(!best)for(const parent of rooms)for(const [side,[dx,dy]] of Object.entries(offsets)){
      for(let i=-6;i<=6;i++)consider(parent,side,dx,dy,minGap,i);
    }
    if(!best)throw new Error('No free wall for '+theme+' room '+rooms.length);
    place(best.x,best.y,w,h,role,best.parent);
  }
  for(const rule of rules)if(rule[0]<count){
    const choice=changes.find(c=>c[0]===rule[0]&&c[1]<count)??rule;
    extend(...choice);
  }
  while(rooms.length<count)extend(undefined,undefined,'');
  return {rooms,edges,dense};
}


// Each range is a hall with six single-door cells. The intake and service
// rooms stay together even when a larger population needs another range.
function prisonPlan(level,count,style,random){
  const rooms=[],edges=[],flip=random.pick([-1,1]);
  function add(role,cx,cy,w,h,parent){
    if(rooms.length>=count)return;
    const room={cx,cy:cy*flip,w,h,level,locked:false,plannedRole:role};
    rooms.push(room);
    if(parent)edges.push({a:parent,b:room,required:true});
    return room;
  }
  const intake=add(level?5:0,0,0,9,7);
  let hall=add(5,12,0,13,5,intake),slot=0;
  function cell(){
    const i=slot++%6,side=i%2?1:-1;
    const solitary=i===5;
    const role=[2,14,15,16,17,4][i];
    add(role,hall.cx+4*(Math.floor(i/2)-1),side*(solitary?5:6),3,solitary?3:5,hall);
  }
  cell();
  if(!level)add(1,0,-15,style==='court'?15:11,11,intake);
  else add(count<6?3:10,0,-10,9,7,intake);
  const mess=add(8,0,11,11,7,intake);
  const interview=add(3,-10,0,7,5,intake);
  cell();
  add(7,11,14,7,7,mess);
  cell();cell();
  add(6,-12,11,9,7,mess);
  cell();cell();
  add(9,-11,-7,5,5,interview);
  while(rooms.length<count){
    if(slot%6===0){
      const x=hall.cx+(style==='fan'?17:15);
      hall=add(5,x,0,13,5,hall);
      if(rooms.length>=count)break;
    }
    cell();
  }
  return {rooms,edges,dense:true};
}
