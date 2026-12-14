import settings from './data/settings.json' with {type:'json'};
export const {presets}=settings;

import {locations} from './data/locations.js';
import conditions from './data/conditions.json' with {type:'json'};
import furnishings from './data/furnishings.json' with {type:'json'};

const text=value=>typeof value==='string'&&value.trim().length>0;
const list=value=>Array.isArray(value)&&value.length>0&&value.every(text);
function requireField(ok,path){
  if(!ok)throw new Error('Invalid Delve Forge content at '+path);
}

// Build once on module load. Numeric slots are the persisted templateIndex
// in existing maps. JSON order may change without changing a saved room.
export function compileCatalog(records,library=furnishings,states=conditions){
  requireField(library.version===1,'furnishings.version');
  for(const [name,recipe] of Object.entries(library.recipes)){
    requireField(text(recipe.focus)&&list(library.groups[recipe.pattern])&&
      Array.isArray(recipe.extra)&&recipe.extra.every(text),'recipes.'+name);
  }
  for(const [id,c] of Object.entries(states)){
    requireField(list(c.assets)&&['name','detail','sensory','event','group','summary'].every(k=>text(c[k])),'conditions.'+id);
  }
  const sites=new Map(),themes=Object.create(null),forms=Object.create(null),landmarks=Object.create(null);
  for(const site of records){
    const {id,rooms,layouts,architecture,lighting,environment,program,repeat,upper,lodgings,wild,town,storeys,unique,affinities,landmarks:features,...theme}=site;
    requireField(text(id)&&/^[a-z][a-z0-9_-]*$/.test(id)&&!sites.has(id),'location id '+id);
    requireField(['name','group','profile','resource','truth'].every(k=>text(theme[k]))&&
      list(theme.names)&&list(theme.factions)&&list(theme.evidence)&&theme.evidence.length===3,id+'.metadata');
    requireField(environment&&typeof environment.exterior==='boolean'&&['none','surface','underground'].includes(environment.river),id+'.environment');
    for(const field of ['groups','environments']){
      requireField(list(environment[field])&&environment[field].every(tag=>settings[field].includes(tag)),id+'.environment.'+field);
    }
    if(lighting){
      requireField(['native','terrain','water','arcane','work','ambient'].includes(lighting.phase)&&
        Object.hasOwn(presets,lighting.type)&&(!lighting.alternate||Object.hasOwn(presets,lighting.alternate)&&
        Number.isFinite(lighting.chance)&&lighting.chance>=0&&lighting.chance<=1),id+'.lighting');
    }
    requireField(architecture&&['plan','floor','wall','hint'].every(k=>text(architecture[k]))&&
      ['alignment','spread','bends','bias'].every(k=>Number.isFinite(architecture[k])),id+'.architecture');
    for(const k of ['walls','floors'])if(architecture[k])requireField(list(architecture[k]),id+'.architecture.'+k);
    requireField(Array.isArray(rooms)&&rooms.length>=3,id+'.rooms');
    const byName=new Map(),ordered=Array(rooms.length);
    for(const room of rooms){
      const {name,slot,recipe,cluster,station,wonder}=room,path=id+'.rooms.'+name;
      requireField(text(name)&&!byName.has(name)&&text(room.zone)&&(room.assets===undefined||Array.isArray(room.assets)),path);
      requireField(Number.isInteger(slot)&&slot>=0&&slot<rooms.length&&!ordered[slot],path+'.slot');
      requireField(cluster?list(cluster):Object.hasOwn(library.recipes,recipe),path+'.recipe');
      if(station)requireField(list(station),path+'.station');
      if(id==='tower')requireField(wonder&&[wonder.scene,wonder.action,wonder.effect].every(text),path+'.wonder');
      if(town)requireField(room.plot&&text(room.plot.owner)&&text(room.plot.description),path+'.plot');
      const {focus,pattern,extra}=cluster?{focus:cluster[0],pattern:'stones',extra:[]}:library.recipes[recipe];
      const furnishing={focus,pattern,extra,group:cluster?cluster.slice(1):library.groups[pattern],
        tools:station??library.stations[name]};
      const entry={...room,furnishing};
      byName.set(name,entry);ordered[slot]=entry;
    }
    const reference=name=>requireField(byName.has(name),id+' unknown room '+name);
    for(const names of [program,repeat,upper,lodgings])if(names){
      requireField(list(names),id+'.program/repeat');names.forEach(reference);
    }
    if(id==='tower'){
      requireField(storeys?.length===3&&list(unique)&&unique.length<rooms.length,id+'.storeys');
      unique.forEach(reference);
      for(const floor of storeys){
        requireField(text(floor.name),id+'.storeys.name');
        reference(floor.hub);
        if(floor.gate)reference(floor.gate);
        if(floor.sample){
          requireField(list(floor.sample)&&Number.isInteger(floor.count)&&floor.count>0&&floor.count<=floor.sample.length,id+'.sample');
          floor.sample.forEach(reference);
        }else{
          requireField(Array.isArray(floor.priority),id+'.priority');
          for(const choice of floor.priority){
            if(Array.isArray(choice)){
              requireField(list(choice),id+'.priority');
              choice.forEach(reference);
            }else reference(choice);
          }
        }
      }
    }
    for(const [room,near] of Object.entries(affinities??{})){
      requireField([room,near].every(n=>rooms.some(r=>(r.base??r.name)===n)),id+'.affinities.'+room);
    }
    if(town){
      Object.values(town.specialties).flat().forEach(reference);
      Object.values(town.hallmarks).forEach(reference);
    }
    if(features)landmarks[id]=features.map(({room,motif,name,action,effect})=>{
      reference(room);
      requireField([motif,name,action,effect].every(text),id+'.landmarks.'+room);
      return [room,motif,name,action,effect];
    });
    const byLayout=new Map();
    requireField(Array.isArray(layouts)&&layouts.length,id+'.layouts');
    forms[id]=layouts.map(({name,style,changes})=>{
      requireField(text(name)&&text(style)&&!byLayout.has(name),id+'.layouts.'+name);
      const entry=[name,style];
      if(changes)entry.push(changes.map(({role,parent,sides})=>{
        requireField(Number.isInteger(role)&&Number.isInteger(parent)&&ordered[role]&&ordered[parent]&&role!==parent&&/^[NESW]+$/.test(sides),id+'.layouts.'+name+'.changes');
        return [role,parent,sides];
      }));
      byLayout.set(name,entry);
      return entry;
    });
    sites.set(id,{...site,rooms:ordered,byName,byLayout,affinities:{...library.affinities,...affinities}});
    // Keep the original tuple interface for the renderer and editor.
    themes[id]={...theme,rooms:ordered.map(({name,zone,assets,base})=>base?[name,zone,assets,base]:assets?[name,zone,assets]:[name,zone])};
  }
  return {sites,themes,forms,landmarks,conditions:states};
}

export const catalog=compileCatalog(locations);
function filters(field){
  const index=Object.fromEntries(settings[field].map(tag=>[tag,new Set()]));
  for(const [id,site] of catalog.sites)for(const tag of site.environment[field])index[tag].add(id);
  return index;
}
export const groups=filters('groups');
export const environments=filters('environments');
export const siteFor=id=>catalog.sites.get(id);
export const roomIndex=(id,name)=>siteFor(id).byName.get(name)?.slot??-1;
export const privateRooms=new Set(furnishings.privateRooms);
export const publicRooms=new Set(furnishings.publicRooms);
