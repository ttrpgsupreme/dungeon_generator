import {fields,validField} from './profile.js';

// The editor supplies a fresh location UUID. Pure seed generation and legacy
// imports use a reproducible namespace until saved as a separate location.
function namespace(d){
  const input=JSON.stringify([d.seed,d.settings.theme,d.rooms.map(r=>[r.id,r.level,r.cx,r.cy])]);
  return 'loc-'+[2166136261,5381,7919,104729].map(start=>{
    let n=start;
    for(let i=0;i<input.length;i++)n=Math.imul(n^input.charCodeAt(i),16777619);
    return (n>>>0).toString(16).padStart(8,'0');
  }).join('');
}
export function initializeWorld(d,locationId=namespace(d)){
  d.world={version:1,locationId,nextId:1};
  indexRooms(d,d.rooms);
}
export function indexRooms(d,added){
  const sites=new Map(),byId=new Map(d.rooms.map(r=>[r.id,r]));
  for(const r of added){
    r.entityId='space-'+d.world.nextId++;
    const origin=d.levels[r.level]?.origin??0;
    const site=r.siteTheme?origin+'/'+r.siteTheme:null;
    const building=site??(d.settings.theme==='settlement'||d.levels[0].enclosure?r.entityId:'main');
    if(!sites.has(building))sites.set(building,'building-'+d.world.nextId++);
    r.buildingId=sites.get(building);
  }
  for(const r of added){
    let base=r;
    for(let i=0;i<d.rooms.length&&byId.has(base.above);i++)base=byId.get(base.above);
    r.buildingId=base.buildingId;
  }
}
export function restoreWorld(d,fail){
  if(d.world===undefined){initializeWorld(d);return;}
  const w=d.world;
  if(!w||w.version!==1||typeof w.locationId!=='string'||!/^[a-zA-Z0-9_-]{1,96}$/.test(w.locationId)||
    !Number.isSafeInteger(w.nextId)||w.nextId<1||w.nextId>1e9)fail();
  const seen=new Set();
  for(const r of d.rooms){
    if(!/^space-[1-9]\d*$/.test(r.entityId)||!/^building-[1-9]\d*$/.test(r.buildingId)||
       typeof r.entityId!=='string'||typeof r.buildingId!=='string'||seen.has(r.entityId)||
       Number(r.entityId.slice(6))>=w.nextId||Number(r.buildingId.slice(9))>=w.nextId)fail();
    seen.add(r.entityId);
  }
  if(w.profile===undefined){if(d.settings.generationMode==='profile')fail();return;}
  const profile=w.profile;
  if(d.settings.theme!=='settlement'||!profile||!Number.isSafeInteger(profile.revision)||profile.revision<0)fail();
  for(const values of [profile.generated,profile.overrides]){
    if(!values||typeof values!=='object'||Array.isArray(values))fail();
    for(const [k,v] of Object.entries(values))if(!Object.hasOwn(fields,k)||!validField(k,v))fail();
  }
  if(Object.keys(fields).some(k=>!Object.hasOwn(profile.generated,k)))fail();
}
