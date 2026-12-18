import {tavernStyles,tavernRooms,wreckage,smallGoods} from '../content/inn-goods.js';

const alongWall=new Set(['coatpegs','keyboardrack','barback','herbrack','sausages','settle','hearth']);
const corners=(a,b,s)=>[[-s*a,-b],[s*a,-b],[s*a,b],[-s*a,b]];
export function dressInn({style,purpose,a,b,mirror,turns,place,seatAt,assets,budget,random,rollback,local}){
  const common=purpose==='Common Room',bar=common||purpose==='Taproom';
  const yard=purpose==='Inn Yard'||purpose==='Covered Court';
  const seats=bar||purpose==='Dining Room';
  const scheme=tavernStyles[style];
  const anchors=corners(a,b,mirror);
  const put=(type,u,v,name,options={})=>{
    if(assets.length>=budget||assets.some(o=>o.fixed&&o.type===type))return;
    return place(type,{u,v,name},{range:2.4,wall:alongWall.has(type),...options});
  };
  function cluster(types,[u,v],name){
    let anchor;
    for(const type of types){
      if(smallGoods.includes(type)&&type!=='tiphat')continue;
      const o=anchor?put(type,anchor.u,anchor.v,name,{close:anchor,radius:2.7,range:3}):
        put(type,u,v,name,{range:5})??put(type,u,v,name,{range:Infinity,wall:false});
      if(o&&!anchor)anchor=local(o);
      if(o&&type==='draughts')seated(o,2);
    }
  }
  function seated(table,n){
    let count=0;
    for(let j=0;j<n&&assets.length<budget;j++){
      if(!seatAt(table,j===3?'stool':'chair'))break;
      count++;
    }
    return count;
  }
  if(yard){
    if(style==='caravan'){
      const ring=corners(Math.max(2,a-2),Math.max(2,b-2),mirror);
      cluster(['packcart','hitchrail','haybales','saddletree'],ring[0],'Caravan');
      cluster(['marketawning','harvest','barrel','crate'],ring[1],'Market stall');
      cluster(['ridgepole','packframe','campstove','logbin'],ring[2],'Encampment');
      cluster(['packcart','woodpile','saddletree','barrel'],ring[3],'Teamsters');
      cluster(['marketawning','harvest','crate'],[a-1,0],'Market stall');
      cluster(['ridgepole','fieldkit','campstove'],[1-a,0],'Encampment');
    }else cluster(['hitchrail','woodpile'],anchors[1],'Hitching post');
    return;
  }
  if(!seats){
    const props=tavernRooms[purpose]?.split(' ')??[];
    if(props.length)cluster(props,anchors[1],'House supplies');
    return;
  }
  if(bar&&!assets.some(o=>o.zone==='Back bar')){
    // A working lane between the back shelf and the bar. Mirror the
    // return with the entrance and put stools on the customer side.
    const u=mirror*Math.max(1,a-2);
    const taps=put('tapbar',u,0,'Bar',{turn:(turns+(mirror===1?1:3))%4,range:1.8,free:true})??
      put('tapbar',u,0,'Bar',{range:4});
    if(taps){
      const pos=local(taps);
      const t=(taps.rotation/90-turns+4)%4;
      const x=[0,-1,0,1][t],y=[1,0,-1,0][t];
      const step=(type,f,l,zone,extra={})=>put(type,pos.u+f*x+l*y,pos.v+f*y-l*x,zone,
        {range:.76,turn:taps.rotation/90,...extra});
      step('barback',-2,0,'Back bar',{range:1.7,wall:false});
      step('barreturn',0,1.5,'Bar');step('barreturn',-1,1.5,'Bar');
      for(const k of [-.5,.5,1.5])step('stool',1,k,'Bar seating');
      step('alecradle',-2,-1.5,'Back bar',{range:1.4});
    }
  }
  if(common)cluster(scheme?.feature??['hearth','logbin','fireside'],[-mirror*(a-1),1-b],'House specialty');
  if(style==='dice'&&common)cluster(['draughts','fireside'],anchors[3],'Cards');
  // Sample free locations with a minimum separation instead of a grid
  // of identical groups. Leave an extra gap next to the serving stools.
  const spots=[];
  for(let v=1-b;v<b;v++)for(let u=1-a;u<a;u++){
    if(Math.hypot(u,v)>1.6)spots.push([u,v]);
  }
  let remaining=Math.max(1,Math.round((2*a+1)*(2*b+1)/24));
  for(const [u,v] of random.shuffle(spots)){
    if(assets.length+3>budget||remaining<=0)break;
    if(assets.some(o=>{
      const p=local(o);
      const gap=['roundtable','draughts','banquet','table'].includes(o.type)?3.5:
        ['Bar seating','Bar','Back bar'].includes(o.zone)?2.9:o.span===2?2.2:1.8;
      return Math.hypot(u-p.u,v-p.v)<gap;
    }))continue;
    const n=assets.length;
    const table=put(style==='dice'&&random()<.35?'draughts':'roundtable',u,v,'Supper',{range:0});
    if(!table)continue;
    if(seated(table,random.int(2,4))<2){rollback(n);continue;}
    table.rotation=(table.rotation+random.int(-17,17)+360)%360;
    remaining--;
  }
  if(common&&style!=='hearth')cluster(['fireside','logbin'],anchors[3],'Fireside');
}

export function damagedGoods(condition,random){
  if(['ruined','collapsed','burned'].includes(condition))return random.shuffle(wreckage.slice(0,4)).slice(0,2);
  return ['abandoned','outlaws'].includes(condition)?[random.pick(['spiltwine','splinters','armourheap'])]:[];
}

/** Search along complete wall runs and test the serving side as a unit.
 * depth zero is the back shelf, depth one is reserved for staff. */
export function fitBar({space,forward,available,place,assets,rollback,aisle,head,random,budget}){
  if(assets.some(o=>['counter','tapbar'].includes(o.type)))return;
  const options=[];
  for(const wall of space.sites)for(const turn of wall.walls){
    const [dx,dy]=forward[turn];
    const at=(i,d)=>space.floor.get((wall.x+i*dy+d*dx)+','+(wall.y-i*dx+d*dy));
    for(const length of [4,2]){
      const lane=[];
      let clear=true;
      for(let i=0;i<length;i++){
        if(!at(i,0)?.walls.includes(turn)){clear=false;break;}
        for(let d=0;d<4;d++){
          const p=at(i,d);
          if(!available(p)||p.threshold){clear=false;break;}
          if(d===1)lane.push(p);
        }
        if(!clear)break;
      }
      if(!clear)continue;
      const ends=[-1,length].filter(i=>available(at(i,1))&&available(at(i,2)));
      if(!ends.length)continue;
      const mid=at(length/2,2);
      const score=length*10+ends.length*2-Math.hypot(mid.u-head.u,mid.v-head.v)+random();
      options.push({score,turn,lane,at,length,ends});
    }
  }
  for(const {turn,lane,at,length,ends} of options.sort((a,b)=>b.score-a.score)){
    const n=assets.length;
    const put=(type,i,d,zone,face=turn)=>{
      const t=at(i,d);
      return t&&place(type,{u:t.u,v:t.v,name:zone},{turn:face,range:0,free:true});
    };
    const full=length===4;
    const counter=put('counter',0,2,'Bar');
    if(!counter||full&&!put('tapbar',2,2,'Bar')||!put(full?'barback':'tapbar',0,0,'Back bar')){
      rollback(n);continue;
    }
    if(full&&assets.length<budget)put('alecradle',3,0,'Back bar');
    // Close one end with a short return only when the other is open.
    if(ends.length===2&&assets.length+2<=budget){
      const i=random.pick(ends),mark=assets.length;
      if(!put('barreturn',i,2,'Bar')||!put('barreturn',i,1,'Bar'))rollback(mark);
    }
    for(const p of lane)aisle.add(p.id);
    const entry=ends.find(i=>available(at(i,1)));
    if(entry!==undefined){
      aisle.add(at(entry,1).id);aisle.add(at(entry,2).id);
    }
    for(const i of full?[0,3,1]:[0,1]){
      if(assets.length>=budget)break;
      put('stool',i,3,'Bar seating',(turn+2)%4);
    }
    for(let i=0;i<length;i++)for(const depth of [0,3]){
      const p=at(i,depth);
      if(available(p))aisle.add(p.id);
    }
    return counter;
  }
}
