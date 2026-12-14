import {siteFor} from './catalog.js';
const paving={granite:'granite slabs',flags:'flagstones',boards:'timber boards',marble:'marble diamonds',tiles:'clay tiles',slate:'slate pavers',mosaic:'star mosaics',gravel:'loose stone',earth:'packed earth'};
const walls={cyclopean:'massive granite blocks',ashlar:'cut stone',brick:'brickwork',timber:'post and beam',rubble:'rubble masonry',rock:'raw rock'};
export function architecture(theme){
  const {plan,floor,wall,alignment,spread,bends,bias,hint}=siteFor(theme).architecture;
  const finish={wolf:'raw rock or rubble',kobold:'timber, brick or rock',basilisk:'granite, rubble or rock',ghoul:'brick, rubble or cut stone',dragon:'rock, granite blocks or cut stone',troll:'rock, timber or granite blocks',spider:'rock, brickwork or cut stone'}[theme]??walls[wall];
  return {plan,floor,wall,alignment,spread,bends,bias,description:hint+' · '+paving[floor]+' · '+finish};
}

// Reserve an approach and major axes. Later rooms still compete for free
// walls, so the shape and extent of each wing can change with the seed.
export function framework(plan,theme,count,random,style){
  const anchors=[];
  function add(parent,dx,dy,w,h,role,kind){
    anchors.push({parent,dx,dy,w,h,role,kind});
  }
  const wing=random.pick([-1,1]);
  const wide=random.pick([11,13,15]),deep=random.pick([9,11]);
  if(plan==='stockade'){
    add(null,0,0,7,7,0);
    add(0,1,0,deep,9,2,'court');
    add(1,1,0,7,7,1);
    // A patrol camp can hug the gate, straddle the green, or keep
    // supplies under the beacon. Reserve the central lane in each case.
    const camp=style==='ridge'?2:style==='wards'?0:random.int(0,2);
    add(camp===0?0:1,0,wing,camp===0?9:wide,7,3);
    add(camp===1?1:2,0,-wing,9,7,4);
    if(camp!==1){
      add(2,1,0,9,random.pick([7,9]));
      add(1,0,-wing,7,7);
    }
  }else if(plan==='bailey'){
    add(null,0,0,7,random.pick([7,9]),0);
    add(0,1,0,wide,13,2,'court');
    const block=style==='keep'||style==='concentric';
    add(1,1,0,deep,11,1,block?'keep':undefined);
    const tower=random.pick([7,9]);
    anchors[0].w=tower;
    if(block){
      // Two ranges with a three-square cross gallery. Small sites spend
      // their last rooms on the keep before adding flanking towers.
      const wingHeight=random.pick([7,9]);
      if(count>=7)for(const side of [wing,-wing])add(0,0,side,tower,tower,side===wing?3:4,'tower');
      const second=anchors.length;
      add(2,1,0,style==='keep'?wide:9,11,count>=7?5:3,'keep');
      add(2,0,wing,deep,wingHeight,count>=7?6:4,'keep');
      add(second,0,wing,anchors[second].w,wingHeight,undefined,'keep');
      if(style==='concentric'||random()<.55){
        add(2,0,-wing,deep,wingHeight,undefined,'keep');
        add(second,0,-wing,anchors[second].w,wingHeight,undefined,'keep');
      }
      return anchors;
    }
    for(const side of [wing,-wing])add(0,0,side,tower,tower,side===wing?3:4,'tower');
    // A rear residential range, a transverse hall, or a compact keep.
    // Leave an open side to the bailey on the longer plans.
    const keep=style==='ridge'?0:style==='wards'?2:random.int(0,2);
    if(keep===0){
      add(2,1,0,deep,9);
      add(2,0,wing,deep,9);
      add(1,0,-wing,Math.min(deep,wide),7);
      add(5,0,wing,deep,9);
    }else if(keep===1){
      add(2,0,wing,deep,11);
      add(2,0,-wing,deep,9);
      add(5,0,wing,tower,tower);
      add(1,0,wing,9,7);
    }else{
      for(const side of [wing,-wing])add(1,0,side,Math.min(deep,wide),7);
      for(const side of [wing,-wing])add(2,0,side,tower,tower);
    }
  }else if(siteFor(theme).wild){
    const den=['troll','dragon','spider','wolf','kobold','basilisk','ghoul'].includes(theme);
    const linear=['branch','fracture'].includes(style);
    const split=style==='braid';
    const size=theme==='dragon'?15:theme==='spider'?13:wide;
    const mouth={wolf:[7,5],kobold:[5,7],basilisk:[11,7],ghoul:[7,7],glacier:[5,11],basalt:[13,7],tide:[11,9],dragon:[9,9],troll:[7,7],spider:[7,5]};
    add(null,0,0,...mouth[theme],0);
    // Small maps still have a landmark. On larger maps approach it through
    // a worked passage, and shelter the resting chamber behind it.
    if(count<3)add(0,1,0,size,deep,1);
    else{
      add(0,1,0,theme==='basalt'?15:linear?13:7,theme==='troll'?9:5,2);
      add(1,linear||split?1:0,linear||split?0:wing,size,den?13:deep,1);
      add(split?0:1,0,-wing,9,7,3);
      add(2,1,0,9,9,4);
      add(split?3:2,split?1:0,split?0:wing,7,9,5);
      add(linear?4:3,split?0:1,split?-wing:0,11,7,6);
      add(split?5:4,0,-wing,7,7,7);
    }
  }else if(plan==='wild'){
    // Two drainage systems: dry roosts split from the upper limestone
    // chamber, while fungal nurseries grow on the water branch.
    const fungal=theme==='cavern';
    add(null,0,0,9,7,0);
    add(0,1,0,wide,deep,1);
    add(1,0,wing,11,9,2);
    add(fungal?2:1,1,0,9,7,3);
    add(1,0,-wing,7,9,4);
    if(style==='branch'||style==='cluster')add(3,1,0,9,7,5);
    else add(4,random.pick([-1,1]),0,9,7,5);
    add(fungal?3:2,0,wing,7,9,6);
    if(style==='fracture'||style==='terrace'){
      add(3,1,0,11,7,7);add(7,1,0,9,7,8);
    }else if(style==='braid'){
      add(5,0,-wing,7,9,7);add(6,1,0,11,7,8);
    }
  }else{
    // Below a fortified yard, descend through the guard rooms into storage.
    add(null,0,0,7,7,0);
    add(0,1,0,wide,deep,1);
    add(1,0,wing,7,7,2);
  }
  return anchors;
}
