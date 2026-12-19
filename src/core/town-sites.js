import {catalog} from '../content/catalog.js';

export const townBuildings=[...catalog.sites].filter(([id,site])=>
  id!=='settlement'&&site.environment.exterior).map(([id])=>id);

export const propertyRooms=theme=>({civic:6,inn:7,monastery:8,tower:12})[theme]??6;

export function selectedBuildings(value){
  const list=Array.isArray(value)?value:value==='both'?['inn','monastery']:[value];
  return [...new Set(list.filter(id=>townBuildings.includes(id)))];
}

// Reserve whole properties before plotting streets. Only the front room
// participates in the street graph. Interior links keep their original routes.
export function properties(s,generate){
  const result=[];
  const buildings=selectedBuildings(s.townSites);
  const shared=s.castleWalls==='shared';
  if(shared)buildings.sort((a,b)=>Number(a==='castle')-Number(b==='castle'));
  for(const theme of buildings){
    const site=generate({...s,theme,seed:theme+'/'+s.seed,levels:1,rooms:s.townRooms?.[theme]??propertyRooms(theme),
      floorPlan:'independent',entrances:1,entranceSide:'auto',river:'off',planForm:theme==='civic'?s.civicLayout??'auto':'auto',innSetting:s.landscape});
    const pad=theme==='castle'&&s.castleWalls!=='town'?6:0;
    const left=Math.min(...site.rooms.map(r=>r.x))-pad,top=Math.min(...site.rooms.map(r=>r.y))-pad;
    const odd=n=>n%2?n:n+1;
    const w=odd(Math.max(...site.rooms.map(r=>r.x+r.w))-left+pad);
    const h=odd(Math.max(...site.rooms.map(r=>r.y+r.h))-top+pad);
    result.push({site,shared:shared&&theme==='castle',left,top,w,h,plannedRole:10+result.length,level:0,locked:false});
  }
  return result;
}

// Pack around existing streets with a four-square lane between properties.
// Score the entrance, so the front of the property favours a nearby road.
export function placeProperties(rooms,lots,edges,rand){
  const addresses=rooms.slice();
  for(const lot of lots){
    const {site,left,top,w,h}=lot;
    const front=site.rooms.find(r=>r.id===site.entrances[0].roomId);
    let best;
    const bounds=['cx','cy'].map((k,i)=>{
      const half=r=>(i?r.h:r.w)/2;
      return [Math.min(...rooms.map(r=>r[k]-half(r))),Math.max(...rooms.map(r=>r[k]+half(r)))];
    });
    const [[west,east],[north,south]]=bounds;
    for(let x=Math.ceil(east-269+w/2);x<=west+269-w/2;x+=3)
    for(let y=Math.ceil(south-269+h/2);y<=north+269-h/2;y+=3){
      if(lot.shared&&x+w/2<east+6&&x-w/2>west-6&&y+h/2<south+6&&y-h/2>north-6)continue;
      if(rooms.some(r=>Math.abs(r.cx-x)<(r.w+w)/2+4&&Math.abs(r.cy-y)<(r.h+h)/2+4))continue;
      const u=x+front.cx-left-(w-1)/2,v=y+front.cy-top-(h-1)/2;
      const distance=r=>Math.hypot(u-r.cx,v-r.cy);
      const score=Math.hypot(x,y)+rand()*8;
      if(score>=best?.score)continue;
      const a=addresses.reduce((p,q)=>distance(p)<distance(q)?p:q);
      const cost=score+distance(a)*.6;
      if(!best||cost<best.score)best={cx:x,cy:y,a,score:cost};
    }
    if(!best)throw Error('No building plot available. Try fewer town buildings.');
    lot.cx=best.cx;lot.cy=best.cy;
    rooms.push(lot);edges.push({a:best.a,b:lot,required:true});
  }
}

export function unpackSites(d,lots){
  for(const lot of lots){
    const {site,left,top,id,number}=lot,theme=site.settings.theme;
    const dx=lot.x-left,dy=lot.y-top,move=([x,y])=>[x+dx,y+dy];
    const front=site.entrances[0].roomId,ids=new Map();
    while(d.levels.length<site.levels.length){
      const index=d.levels.length,{width,height}=d.levels[0];
      d.levels.push({index,id:'level-'+index,width,height,storey:true,compact:true,partitioned:true});
    }
    for(const room of site.rooms){
      const n=room.id===front?number:d.rooms.length+1;
      const mapped={...room,id:room.id===front?id:'room-'+n,number:n,
        siteTheme:theme,district:site.name,x:room.x+dx,y:room.y+dy,
        cx:room.cx+dx,cy:room.cy+dy,cells:room.cells.map(move),assets:[]};
      if(theme==='civic')mapped.district=site.levels[0].planForm;
      delete mapped.plannedRole;
      ids.set(room.id,mapped.id);
      if(room.id===front)d.rooms[d.rooms.indexOf(lot)]=mapped;
      else d.rooms.push(mapped);
    }
    for(const c of site.connections)d.connections.push({...c,id:theme+'-'+c.id,
      a:ids.get(c.a),b:ids.get(c.b),outdoor:!!c.outdoor,siteTheme:theme,
      ...(c.path?{path:c.path.map(move),shoulders:(c.shoulders??[]).map(move),
        doors:c.doors.map(t=>({...t,a:move(t.a),b:move(t.b)}))}:{})});
    d.levels[0].partitioned=true;
  }
}
