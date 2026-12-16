import {THEMES} from '../content/themes.js';
import {siteFor,roomIndex,privateRooms,publicRooms} from '../content/catalog.js';

export function plannedName(theme,room){
  const site=siteFor(theme);
  return site.program?.[room.plannedRole]??site.rooms[room.plannedRole]?.name??'';
}

export function assignPurposes(d){
  const theme=d.settings.theme,templates=THEMES[theme].rooms;
  const site=siteFor(theme),base=name=>site.byName.get(name)?.base??name;
  const assigned=new Map();
  const links=new Map(d.rooms.map(r=>[r.id,[]]));
  for(const c of d.connections)if(c.kind!=='secret'&&c.kind!=='locked'){
    links.get(c.a).push(c.b);links.get(c.b).push(c.a);
  }
  const starts=new Set(d.entrances.map(e=>e.roomId));
  const queue=[...starts],depth=new Map(queue.map(id=>[id,0]));
  for(const id of queue)for(const n of links.get(id))if(!depth.has(n)){
    depth.set(n,depth.get(id)+1);queue.push(n);
  }
  for(const floor of d.levels){
    const spaces=d.rooms.filter(r=>r.level===floor.index);
    if(theme==='prison'){
      for(const r of spaces)r.templateIndex=roomIndex(theme,plannedName(theme,r));
      continue;
    }
    const free=[...spaces];
    const roles=floor.index&&['castle','watch'].includes(theme)
      ?templates.filter(t=>!['Muster Yard','Inner Bailey','Training Yard','Guard Tower','Watchtower'].includes(t[0])).map(t=>t[0])
      :site.program??templates.map(t=>t[0]);
    const total=free.length;
    const first=floor.index?spaces.find(r=>r.plannedRole===0)?.id??d.connections.find(c=>c.kind==='stairs'&&free.some(r=>r.id===c.b)).b:d.entrances[0].roomId;
    const repeats=site.repeat??roles.filter(n=>!['Muster Yard','Inner Bailey','Training Yard','Guard Tower','Watchtower'].includes(n)&&!privateRooms.has(n)&&n!==roles[1]&&n!==roles[0]);
    for(let i=0;i<total;i++){
      const role=roles[i]??repeats[(i-roles.length)%repeats.length];
      const index=roomIndex(theme,role);
      if(index<0)throw new Error('Unknown room purpose '+role);
      const near=site.affinities[base(role)];
      function score(r){
        if(!i)return Number(r.id===first);
        if(r.plannedRole!==undefined)return r.plannedRole===i?10000:-10000;
        const adj=links.get(r.id),traffic=adj.length,dist=depth.get(r.id);
        const adjacent=adj.some(id=>assigned.get(id)===near);
        let value=adjacent&&near?75:0;
        if(starts.has(r.id))value-=privateRooms.has(role)||i===1?160:15;
        if(i===1)value+=r.w*r.h*1.2+Math.min(dist,5)*9;
        else if(role==='Dormitory')value+=r.w*r.h*.46-traffic*12;
        else if(privateRooms.has(role))value+=Math.min(dist,8)*4-traffic*28-r.w*r.h*.13;
        else if(publicRooms.has(role))value+=traffic*17+r.w*r.h*.55;
        else if(['Barracks','Forge','Scriptorium','Kitchen'].includes(role))value+=r.w*r.h*.42-traffic*3;
        else value-=r.w*r.h*.15;
        return value;
      }
      free.sort((a,b)=>score(b)-score(a));
      const room=free.shift();room.templateIndex=index;assigned.set(room.id,base(role));
    }
    // Reconsider earlier assignments once the complete neighbourhood exists.
    // Keep the arrival room fixed and accept only improvements across both rooms.
    const local=new Map(spaces.map(r=>[r.id,r]));
    const role=r=>templates[r.templateIndex][3]??templates[r.templateIndex][0];
    function utility(r){
      const name=role(r),adj=links.get(r.id);
      let score=0;
      if(privateRooms.has(name))score+=depth.get(r.id)*3-adj.length*18-(starts.has(r.id)?180:0);
      if(publicRooms.has(name))score+=adj.length*11+r.w*r.h*.4;
      if(name===base(roles[1]))score+=r.w*r.h*1.5+depth.get(r.id)*5-(starts.has(r.id)?160:0);
      if(['Barracks','Dormitory','Scriptorium','Kitchen','Infirmary'].includes(name))score+=r.w*r.h*.46;
      const near=site.affinities[name];
      if(near&&adj.some(id=>local.has(id)&&role(local.get(id))===near))score+=80;
      return score;
    }
    for(let pass=0;pass<2;pass++)for(const a of spaces){
      if(a.id===first||a.plannedRole!==undefined)continue;
      for(const b of spaces){
        if(b.id===first||b.plannedRole!==undefined||a.number>=b.number||a.templateIndex===b.templateIndex)continue;
        const affected=[...new Set([a.id,b.id,...links.get(a.id),...links.get(b.id)])].map(id=>local.get(id)).filter(Boolean);
        const total=()=>affected.reduce((sum,r)=>sum+utility(r),0);
        const before=total(),swap=()=>{[a.templateIndex,b.templateIndex]=[b.templateIndex,a.templateIndex];};
        swap();if(total()<=before)swap();
      }
    }
  }
}
