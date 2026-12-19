import {templeGround} from '../content/grand-finishes.js';
import {rng} from './random.js';
import {formFor} from '../content/forms.js';
import {tavernStyles} from '../content/inn-goods.js';
import {roomIndex,siteFor} from '../content/catalog.js';

export const innSettings={fields:'Roadside fields',forest:'Woodland clearing',mountains:'Mountain pass',caves:'Underground cavern'};
export const isCellar=s=>s.theme==='cellars';
export const inRock=s=>s.theme==='temple'&&templeGround(s)==='caves'||isCellar(s)||s.theme==='hideout'||s.theme==='inn'&&s.innSetting==='caves';
export const isPremises=s=>s.theme==='civic'||s.theme==='inn'||isCellar(s);

export function floorName(s,index){
  if(s.theme==='civic')return index?['','Council offices','Upper registers'][index]:formFor(s,0).name;
  if(isCellar(s))return ['Street undercroft','Lower vaults','Deep stores'][index];
  if(s.theme==='inn')return index?['','Guest chambers','Upper lodgings'][index]:
    {fields:'Coaching inn',forest:'Woodland inn',mountains:'Mountain lodge',caves:'Cavern inn'}[s.innSetting];
  if(s.theme==='hideout')return ['Hidden landing','Smuggling tunnels','Deep refuge'][index];
}

// Each range is a passage flanked by two ranks of rooms. The inn's first
// nine bays run from street to yard, with the hall and kitchen on one
// side and the stable range on the other. Only neighbours can share doors.
export function premisesPlan(s,level,count){
  const site=siteFor(s.theme),inn=s.theme==='inn',civic=s.theme==='civic',upper=(inn||civic)&&level>0;
  const style=formFor(s,0).style;
  const rand=rng(s.seed+'/ranges/'+s.theme+'/'+style+'/'+(inn?s.innSetting:'stone'));
  const local=rng(s.seed+'/occupants/'+level);
  const sign=rand.pick([-1,1]),capacity=Math.ceil(s.rooms/s.levels);
  const house=inn&&tavernStyles[style];
  const court=inn&&['court','post','caravan'].includes(style),long=['hall','merchant','hearth'].includes(style);
  const cols=Math.min(15,Math.max(3,Math.ceil(Math.sqrt(capacity)*(long?1.85:style==='post'||style==='parallel'?1.05:1.35))));
  const adjust=s.space==='tight'?-2:s.space==='open'?2:0;
  const small=!inn&&count<5;
  const widths=Array.from({length:cols},(_,i)=>{
    if(civic){
      if(!i)return style==='mayoral'?5:7;
      if(i===1)return ({assembly:13,assize:15,mayoral:11})[style]+adjust;
      return rand.pick([5,7,7,9]);
    }
    if(!i)return inn?5:count===1?11+adjust:small?5:rand.pick([5,7]);
    if(house&&i===1)return Math.min(15,({song:15,caravan:15,hearth:9,dice:13})[style]+adjust);
    if(i===1)return (style==='household'?9:long?13:11)+adjust;
    return Math.max(5,rand.pick(inn?[5,5,7]:long?[7,9,11]:[5,7,9])+adjust);
  });
  const heights=new Map(),positions=new Map(),rooms=[],edges=[],extras=[];
  function height(y){
    if(!heights.has(y)){
      if(civic){
        const size=y===0?({assembly:13,assize:11,mayoral:9})[style]:y%3===0?5:rand.pick([5,7]);
        heights.set(y,Math.max(5,Math.min(15,size+adjust)));
        return heights.get(y);
      }
      const h=y===0?(count===1?9:court?(style==='post'?9:11):inn?5:style==='household'?5:9):
        y%3===0?5:style==='parallel'?11:inn||long?5:rand.pick([5,7,7,9]);
      const special=house&&(y===-1?{song:11,caravan:7,hearth:11,dice:9}[style]:
        y===0?{song:7,caravan:13,hearth:5,dice:9}[style]:0);
      heights.set(y,Math.max(5,Math.min(13,(special||h)+adjust)));
    }
    return heights.get(y);
  }
  const order=[[0,0],[1,0],[1,-1],[2,-1],[2,0],[1,1],[0,-1],[0,1],[2,1]];
  if(civic)order.splice(0,9,[0,0],[1,0],[1,-1],[0,-1],[2,0],[2,-1],[1,1],[0,1],[2,1]);
  if(small)order[3]=[1,1];
  for(let x=3;x<cols;x++)for(const y of [0,-1,1])order.push([x,y]);
  for(let row=1;order.length<capacity;row++){
    const y=(row%2?1:-1)*Math.ceil(row/2)*3;
    for(let x=0;x<cols;x++)for(const v of [y-Math.sign(y),y,y+Math.sign(y)])order.push([x,v]);
  }
  const primary=(upper?site.upper:site.program).slice();
  if(civic&&!upper){
    if(style==='mayoral')primary.splice(4,5,'Mayor’s Bedchamber','House Kitchen','Private Study','Guest Chamber','Register Room');
    if(style==='assize')primary.splice(2,6,'Jury Room','Magistrate’s Office','Witness Room','Clerk’s Office','Council Chamber','Watch Room');
  }
  if(house){
    if(!upper){
      primary[1]=house.hall;primary[6]=house.side;
      if(s.levels===1)primary[5]=house.wing;
      primary[7]=style==='dice'?'Parlour':style==='song'?'Linen Store':'Taproom';
      primary[8]=style==='caravan'?'Harness Room':house.wing;
    }
  }
  if(inn&&!upper){
    if(!court&&!house)primary[1]='House Passage';
    else if(court&&s.innSetting==='caves')primary[1]='Covered Court';
    if(s.innSetting==='caves'){primary[5]='Pack Room';primary[8]='Strongbox';}
    if(style==='post')primary[8]='Harness Room';
    if(s.levels===1){primary[count<8?count-1:7]='Guest Quarters';primary[8]='Private Suite';}
  }
  // Vary the street chambers without moving either stair core.
  if(inn&&upper&&count>=7){
    const bedrooms=local.shuffle(['Guest Quarters','Private Suite',local.pick(['Chamber','Linen Store'])].slice(0,count-5));
    for(const i of [2,6,7].slice(0,count-5))primary[i]=bedrooms.pop();
  }
  if(upper&&s.innSetting==='caves')primary[5]='Linen Store';
  if(!inn&&!civic){
    if(style==='household'){primary[2]='Root Store';primary[3]='Bottle Store';primary[6]='Wine Vault';}
    if(style==='parallel')primary[8]='Cask Gallery';
  }
  if(civic){
    const pool=local.shuffle([...new Set([...site.repeat,'Watch Room','Treasury','Clerk’s Office','Upper Landing','Charter Archive'])].filter(name=>!primary.includes(name)));
    primary.push(...pool);
  }
  const more=civic?local.shuffle(site.repeat):local.shuffle(upper&&inn?site.lodgings:site.repeat.filter(name=>!primary.includes(name)));
  const aisles=civic?['Upper Landing','Public Waiting Room']:inn?[upper?'Gallery':'Serving Passage']:['Storage Aisle','Porter Room'];
  let nextRoom=0,nextAisle=0;
  const profile=rand.pick(['bow','gable','cross','turret']);
  const occupied=new Set(order.slice(0,capacity).map(p=>p.join(',')));
  const at=(x,y)=>positions.get(x+','+y);
  for(const [i,[x,y]] of order.slice(0,count).entries()){
    const w=widths[x];let h=height(y),projection;
    const cx=widths.slice(0,x).reduce((sum,n)=>sum+n,0)+(w-1)/2;
    let cy=0;
    for(let j=0;j<Math.abs(y);j++)cy+=(height(j*Math.sign(y))+height((j+1)*Math.sign(y)))/2;
    cy*=sign*Math.sign(y);
    const aisle=y%3===0;
    // Project the hall, stable block and selected end bays beyond the
    // building line. Leave the shared edge fixed and stack floors alike.
    if(!aisle&&!occupied.has([x,y+Math.sign(y)].join(','))){
      const wing=inn&&s.roundness>0&&(i===2||i===5&&style==='post'||rand()<s.roundness/120);
      const depth=civic?0:wing?rand.pick([2,4,6]):inn?(i===2?2:i===5&&style==='post'?4:rand.pick([0,0,2])):
        style==='parallel'?0:style==='household'?rand.pick([0,2,4]):x===1?4:0;
      const extra=Math.min(depth,2*Math.floor((13-h)/2));
      if(wing&&extra)projection={depth:extra,side:sign*Math.sign(y),profile:i===2?profile:rand.pick(['bow','gable','turret'])};
      h+=extra;cy+=sign*Math.sign(y)*extra/2;
    }
    const name=primary[i]??(aisle?aisles[nextAisle++%aisles.length]:more[nextRoom++%more.length]);
    const templateIndex=roomIndex(s.theme,name);
    if(templateIndex<0)throw Error('Unknown bay '+name);
    const room={cx,cy,w,h,level,plannedRole:i,templateIndex,locked:false};
    if(projection)room.projection=projection;
    if(court&&i===1)room.structure=upper?(s.roundness?'openGallery':'gallery'):'coachYard';
    if(aisle&&i!==1&&count>1&&(!civic||i>8))room.structure='passage';
    rooms.push(room);positions.set(x+','+y,room);
  }
  // The stable and its loft share an independent footprint beyond the yard.
  const stable=inn&&s.innSetting!=='caves'&&['Stables','Hayloft'].includes(primary[5])?rooms[5]:null;
  if(stable){
    const lane=rng(s.seed+'/stable-lane');
    // Some coach houses and harness rooms have direct stable access.
    if(capacity>=9&&lane()>=.5)stable.cx=widths[0]+widths[1]+(widths[2]-1)/2;
    const gap=lane.pick([5,6,7,8]);
    const row=Math.max(...order.slice(0,capacity).map(([,y])=>y));
    let extent=height(0)/2;
    for(let j=1;j<=row;j++)extent+=height(j);
    stable.cy=sign*(extent+gap+stable.h/2+(row>1||stable.cx!==rooms[1].cx?6:0));
    stable.structure=upper?'hayloft':'stable';
    delete stable.projection;
    if(!upper){
      const host=rooms.filter(r=>r!==stable&&r.cx===stable.cx).sort((a,b)=>sign*(b.cy-a.cy))[0];
      edges.push({a:host,b:stable,required:true,stableLane:true});
    }
  }
  // Use through routes for service traffic. Upstairs the chambers have
  // individual gallery doors, so no guest needs to cross another bedchamber.
  const linked=new Set();
  function link(a,b,required=true){
    if(!a||!b||a===stable||b===stable)return;
    const id=[a.plannedRole,b.plannedRole].sort().join('/');
    if(linked.has(id))return;
    linked.add(id);
    (required?edges:extras).push({a,b,required});
  }
  for(const [i,[x,y]] of order.slice(0,count).entries()){
    const r=rooms[i],axis=Math.round(y/3)*3;
    if(y===axis){
      if(x)link(at(x-1,y),r);
      else if(y)link(at(0,y-Math.sign(y)),r);
    }else{
      const aisle=at(x,axis);
      link(aisle??at(x,y-Math.sign(y)),r);
      if(civic&&[3,5,7,8].includes(i))link(at(1,y),r);
      if(inn&&!upper&&i===3)link(rooms[2],r);
      if(!inn&&style==='parallel'&&x>0&&x<3)link(at(x-1,y),r);
    }
    if(stable&&x===1&&y===2)link(at(0,y),r);
    if(!upper||y%3===0)link(at(x-1,y),r,false);
    if(y&&Math.abs(y)%3===2)link(at(x,y-Math.sign(y)),r,x===0);
  }
  const target=Math.round(count*({simple:.1,branching:.22,labyrinth:.4}[s.complexity]));
  edges.push(...local.shuffle(extras).slice(0,Math.min(target,Math.ceil(extras.length*(.35+.65*local())))));
  return {rooms,edges,dense:true};
}
