// Inward is east until the entire plan rotates to the selected entrance.
// Tuples are [parent index, bearing, width, height, purpose index].
const plans={
  wolf:[[null,'-',7,5,0],[0,'E',13,5,2],[1,'E',9,7,1],[1,'S',5,5,3],[2,'N',5,5,4],[2,'E',7,5,5],[4,'E',5,5,6],[5,'S',9,5,7]],
  kobold:[[null,'-',5,7,0],[0,'E',15,5,2],[1,'E',9,9,1],[1,'N',9,5,3],[2,'S',7,5,4],[1,'S',5,5,5],[2,'N',7,5,6],[2,'E',5,5,7]],
  basilisk:[[null,'-',9,7,0],[0,'E',7,9,2],[1,'N',15,13,1],[2,'E',11,11,3],[2,'N',13,9,4],[1,'S',7,7,5],[5,'E',11,9,6],[3,'N',9,9,7]],
  ghoul:[[null,'-',7,7,0],[0,'E',9,5,2],[1,'N',13,11,1],[2,'E',9,11,3],[1,'S',7,7,4],[3,'S',7,11,5],[5,'S',11,9,6],[2,'W',7,7,7]],
  dragon:[[null,'-',13,9,0],[0,'E',15,11,2],[1,'E',15,13,1],[1,'S',11,9,3],[2,'E',15,13,4],[1,'N',9,9,5],[4,'N',13,11,6],[4,'S',13,9,7]],
  spider:[[null,'-',5,5,0],[0,'E',13,13,1],[1,'E',7,7,2],[1,'S',7,7,3],[1,'N',9,9,4],[3,'E',5,5,5],[4,'W',7,7,6],[3,'W',5,5,7],[4,'E',5,5,8]],
  troll:[[null,'-',7,9,0],[0,'E',13,13,1],[1,'S',11,9,2],[2,'W',9,7,3],[1,'E',13,11,4],[4,'N',9,7,5],[4,'S',11,11,6],[6,'E',7,9,7]]
};
export const isDen=theme=>Object.hasOwn(plans,theme);
export const compactSite=theme=>theme==='cellars'||isDen(theme);
export function denFrame(theme,style,wing,count){
  let plan=plans[theme];
  if(theme==='basilisk'){
    // An ambush around a bend, a central basking gallery, or two routes
    // past a ruined camp that meet again at the mineral spring.
    if(style==='terrace')plan=[[null,'-',9,7,0],[0,'E',15,13,1],[1,'S',9,7,2],[1,'N',11,11,3],[1,'E',13,11,4],[2,'E',7,7,5],[3,'W',11,9,6],[4,'N',9,7,7]];
    if(style==='braid')plan=[[null,'-',7,9,0],[0,'E',9,7,2],[1,'E',15,13,1],[2,'N',11,9,3],[2,'S',13,9,4],[0,'N',7,7,5],[5,'E',11,9,6],[4,'W',9,7,7]];
  }
  if(!plan)return null;
  if(count===1)return [{parent:null,dx:0,dy:0,w:15,h:13,role:0}];
  const compass={E:[1,0],W:[-1,0],N:[0,wing],S:[0,-wing],'-':[0,0]};
  const focus=plan.find(row=>row[4]===1);
  const rows=count===2?[plan[0],[0,'E',...focus.slice(2)]]:plan;
  return rows.map(([parent,bearing,w,h,role],i)=>{
    // Fold the far wing back on braided maps, extend the run on branches.
    if(theme!=='basilisk'&&i===7&&style==='branch'){parent=6;bearing='E';}
    if(theme!=='basilisk'&&i===6&&style==='braid'){parent=0;bearing='N';}
    if(count<5){
      if(role===1){w=15;h=13;}
      else if(role===0){w=9;h=7;}
    }
    const [dx,dy]=compass[bearing];
    return {parent,dx,dy,w,h,role};
  });
}

export function denWidth(theme,roll){
  switch(theme){
    case 'spider':return roll<.37?1:2;
    case 'wolf':return roll<.6?1:2;
    case 'kobold':return roll<.75?1:3;
    case 'ghoul':return roll<.22?1:roll<.77?2:3;
    case 'basilisk':return roll<.5?2:3;
    case 'troll':return roll<.4?3:4;
  }
}

// Carve continuous rows around the centreline so every lobe stays reachable.
export function denBanks(theme,a,b,random,t){
  if(!Object.hasOwn(plans,theme)||theme==='dragon'||theme==='basilisk')return null;
  const flip=random()<.5?1:-1;
  const phases=[random()*6.28,random()*6.28],neck=random()*.9-.45;
  const stone=theme==='ghoul'&&random()<.55;
  return y=>{
    const u=y/b,v=Math.abs(u);
    const span=side=>{
      let fraction;
      switch(theme){
        case 'kobold':fraction=v===1&&a>3?1-1/a:1;break;
        case 'ghoul':fraction=stone?(v===1?.74:1):1-.44*v;break;
        case 'spider':fraction=1-.58*v*v-.23*Math.exp(-((u-neck)**2)*12);break;
        case 'wolf':fraction=1-.58*v+side*flip*.28*u+random()*.13;break;
        case 'troll':fraction=.91-.43*v**3-.32*Math.exp(-((u-neck)**2)*14);break;
      }
      if(!stone&&theme!=='kobold'){
        const phase=phases[side===1?1:0];
        fraction+=.17*Math.sin(4*u+phase)+.09*Math.cos(8*u+phase)+.09*(random()-.5);
        if(v===1)fraction-=.11;
      }
      return Math.max(1,Math.round(a*(1-Math.min(1,t*2)*(1-Math.min(1,fraction)))));
    };
    return [span(-1),span(1)];
  };
}
