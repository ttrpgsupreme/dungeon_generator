import {profileRows} from '../world/profile.js';
import {marketJournal} from '../ui/businesses.js';
import {peopleAt,factionNotes} from '../ui/society.js';
import {darknessFor,lightsFor,lightSummary,keyLighting,presets} from '../core/lighting.js';
import {wallSegments} from '../core/geometry.js';
import {escapeHTML as h,clone,key} from '../core/random.js';
import {validateDungeon} from '../core/validation.js';
import {levelDimensions,renderMap,canvasBlob} from '../illustration/renderer.js';

export const MODULE_ID='dungeon-architect';

import {townRecords,traces} from '../ui/town-records.js';
export function roomJournalHTML(dungeon,room,references={},lights) {
  const exits=dungeon.connections.filter(c=>c.a===room.id||c.b===room.id).map(c=>{
    const target=dungeon.rooms.find(r=>r.id===(c.a===room.id?c.b:c.a));
    const ref=references[target.id];
    return `<li>${ref?`@UUID[${ref}]{Room ${target.number}}`:`Room ${target.number}`} — ${h(c.outdoor&&c.kind==='passage'?(c.roadClass?c.roadClass+' route':'across the yard'):c.kind)}. ${h(c.benefit??'')}</li>`;
  }).join('');
  const faction=dungeon.factions.find(f=>f.id===room.factionId);
  const clues=dungeon.clues.filter(c=>c.roomId===room.id).map(c=>`<p><strong>${h(c.medium)}:</strong> ${h(c.text)}</p>`).join('');
  return `<h1>${room.number}. ${h(room.name)}</h1><p><em>${h(room.purpose)} · ${h(room.zone)} · Floor ${room.level+1}</em></p><blockquote>${h(room.description)}</blockquote><h2>Lighting</h2><p>${h(lightSummary(dungeon,room,lights))}</p><h2>Interact</h2>${[room.feature,...(room.extraFeatures??[])].map(f=>`<p><strong>${h(f.name)}:</strong> ${h(f.action)}. ${h(f.effect)}</p>`).join('')}<h2>Discover</h2><p>${h(room.discovery)}</p>${clues}${faction?`<h2>Inhabitants</h2><p><strong>${h(faction.name)}</strong>, led by ${h(faction.leader)}. ${h(faction.goal)} ${h(faction.bargain)}</p>`:''}${peopleAt(dungeon,room,true)}${marketJournal(dungeon,room)}${traces(dungeon,room)}${faction?.seat===room.id?factionNotes(faction):''}<h2>Routes</h2><ul>${exits}</ul>${dungeon.environment.affectedRoomIds.includes(room.id)?`<p><strong>Waterworks:</strong> ${h(dungeon.environment.state)} water. Controlled from room ${dungeon.rooms.find(r=>r.id===dungeon.environment.controlRoomId)?.number}.</p>`:''}`;
}

export function roomOutline(room,cell=50) {
  const floor=new Set(room.cells.map(p=>key(...p))),edges=new Map();
  const add=(a,b)=>edges.set(key(...a),b);
  for(const [x,y]of room.cells){
    if(!floor.has(key(x,y-1)))add([x,y],[x+1,y]);
    if(!floor.has(key(x+1,y)))add([x+1,y],[x+1,y+1]);
    if(!floor.has(key(x,y+1)))add([x+1,y+1],[x,y+1]);
    if(!floor.has(key(x-1,y)))add([x,y+1],[x,y]);
  }
  const first=edges.keys().next().value,points=[];let at=first;
  for(let i=0;i<=edges.size;i++){
    const [x,y]=at.split(',').map(Number);points.push((x+2)*cell,(y+2)*cell);
    const next=edges.get(at);if(!next)throw new Error('Room boundary is not closed.');at=key(...next);if(at===first)return points;
  }
  throw new Error('Invalid room boundary.');
}

// Plain document data remains testable without a running Foundry installation.
export function compileLevelData(dungeon,index,backgroundPath,{cell=50,levelId='ArchitectLevel01'}={}) {
  const level=dungeon.levels[index],{width,height}=levelDimensions(level,cell);
  const pixel=p=>p.map(v=>Math.round((v+2)*cell));
  const walls=wallSegments(dungeon,index).map(s=>({c:[...pixel(s.a),...pixel(s.b)],move:20,sight:s.window?0:20,light:s.window?0:20,sound:20,door:s.door,ds:s.locked?2:0,dir:0,levels:[levelId]}));
  const lights=lightsFor(dungeon,index).map(l=>{
    const [x,y]=pixel([l.x,l.y]);
    const flicker=['torch','hearth','candle'].includes(l.type);
    return {x,y,name:presets[l.type].name,hidden:false,walls:true,vision:false,levels:[levelId],
      config:{dim:l.dim,bright:l.bright,color:l.color,alpha:.34,angle:360,
        ...(flicker?{animation:{type:'torch',speed:2,intensity:2}}:{})}};
  });
  // Regions intentionally contain no GM text or hidden encounter data.
  const regions=dungeon.rooms.filter(r=>r.level===index).map(r=>({name:`Area ${r.number}`,color:'#887c62',visibility:0,shapes:[{type:'polygon',points:roomOutline(r,cell),hole:false}],flags:{[MODULE_ID]:{roomId:r.id,entityId:r.entityId,buildingId:r.buildingId}}}));
  const scene={name:`${dungeon.name} — ${level.name}`,width,height,padding:0,grid:{type:1,size:cell,distance:5,units:'ft',alpha:0},tokenVision:true,fog:{mode:1},environment:{darknessLevel:darknessFor(level),globalLight:{enabled:false}},navigation:false,ownership:{default:2},levels:[{_id:levelId,name:level.name,elevation:{bottom:0,top:20},background:{src:backgroundPath}}],initialLevel:levelId,initial:{x:width/2,y:height/2,scale:.5},flags:{[MODULE_ID]:{locationId:dungeon.world?.locationId,generatorVersion:dungeon.generatorVersion,levelIndex:index}}};
  return {scene,walls,lights,regions};
}

export function foundryServices() {
  return {isGM:game.user.isGM,Scene:foundry.documents.Scene,JournalEntry:foundry.documents.JournalEntry,
    FilePicker:foundry.applications.apps.FilePicker.implementation,randomID:()=>foundry.utils.randomID(),
    canvas:()=>document.createElement('canvas'),renderMap,canvasBlob,
    notify:message=>ui.notifications.info(message)};
}

export async function createFoundryDungeon(model,services=foundryServices()) {
  if(!services.isGM)throw new Error('Only the GM can create dungeon scenes.');
  const dungeon=clone(model),validation=validateDungeon(dungeon);
  if(!validation.valid)throw new Error(`Dungeon failed validation: ${validation.errors.join(' ')}`);
  const created=[],uploads=[],scenes=[],runId=services.randomID();
  try{
    const lighting=dungeon.levels.map(l=>keyLighting(dungeon,l.index));
    const pages=dungeon.rooms.slice().sort((a,b)=>a.number-b.number).map(r=>({name:`${String(r.number).padStart(2,'0')}. ${r.name}`,type:'text',text:{format:1,content:roomJournalHTML(dungeon,r,{},lighting[r.level])},flags:{[MODULE_ID]:{roomId:r.id,entityId:r.entityId,buildingId:r.buildingId}}}));
    const profile=dungeon.world?.profile?'<h2>Settlement profile</h2>'+Object.entries(profileRows(dungeon)).map(([label,value])=>
      `<p><strong>${h(label)}</strong> ${h(String(value))}</p>`).join(''):'';
    pages.unshift({name:'00. Dungeon overview',type:'text',text:{format:1,content:`<h1>${h(dungeon.name)}</h1><p>Seed ${h(dungeon.seed)}. ${dungeon.rooms.length} rooms on ${dungeon.levels.length} floors.</p>${profile}${townRecords(dungeon,true)}<h2>History</h2>${dungeon.history.filter(e=>!e.section||["timeline","rumours"].includes(e.section)).map(e=>`<p><strong>${h(e.era)}:</strong> ${e.speaker?h(e.speaker)+" - ":""}${h(e.event)}</p>${e.answer?`<p><em>GM truth</em> ${h(e.answer)} ${h(e.evidence??"")}</p>`:""}`).join('')}<h2>Surface entrances</h2>${dungeon.entrances.map(e=>`<p>${h(e.name)}: room ${dungeon.rooms.find(r=>r.id===e.roomId)?.number}.</p>`).join('')}<p>Stairs use linked room keys. The GM moves tokens between the separate floor scenes.</p>`}});
    const journal=await services.JournalEntry.create({name:dungeon.name,ownership:{default:0},pages,flags:{[MODULE_ID]:{model:dungeon}}});created.push(journal);
    const pageByRoom=new Map([...journal.pages].map(p=>[p.getFlag(MODULE_ID,'roomId'),p]));
    const references=Object.fromEntries([...pageByRoom].filter(([id])=>id).map(([id,page])=>[id,page.uuid]));
    await journal.updateEmbeddedDocuments('JournalEntryPage',dungeon.rooms.map(r=>({_id:pageByRoom.get(r.id).id,'text.content':roomJournalHTML(dungeon,r,references,lighting[r.level])})));
    for(const level of dungeon.levels){
      services.notify(`Drawing and uploading floor ${level.index+1} of ${dungeon.levels.length}…`);
      const canvas=services.canvas();await services.renderMap(canvas,dungeon,level.index,{cell:50,gm:false});
      const blob=await services.canvasBlob(canvas);canvas.width=canvas.height=1;
      const file=new File([blob],`dungeon-${runId}-floor-${level.index+1}.png`,{type:'image/png'});
      // Package storage survives module updates and lets managed hosts provide their uploader.
      const receipt=await services.FilePicker.uploadPersistent(MODULE_ID,'',file,{}, {notify:false});
      if(!receipt?.path)throw new Error('The host did not return a persistent background image path.');
      uploads.push(receipt.path);
      const levelId=services.randomID(),data=compileLevelData(dungeon,level.index,receipt.path,{levelId});
      const scene=await services.Scene.create(data.scene,{keepId:true,keepEmbeddedIds:true});created.push(scene);scenes.push(scene);
      await scene.createEmbeddedDocuments('Wall',data.walls);
      if(data.lights.length)await scene.createEmbeddedDocuments('AmbientLight',data.lights);
      await scene.createEmbeddedDocuments('Region',data.regions);
      const notes=dungeon.rooms.filter(r=>r.level===level.index).map(r=>({entryId:journal.id,pageId:pageByRoom.get(r.id).id,x:(r.cx+2.5)*50,y:(r.cy+2.5)*50,text:`Room ${r.number}`,global:false,iconSize:24,texture:{src:'icons/svg/book.svg'},levels:[levelId]}));
      await scene.createEmbeddedDocuments('Note',notes);
      await scene.update({journal:journal.id});
    }
    await journal.setFlag(MODULE_ID,'sceneIds',scenes.map(s=>s.id));
    const overview=journal.pages.find(p=>p.name==='00. Dungeon overview');
    await overview.update({'text.content':`${overview.text.content}<h2>Floor scenes</h2>${scenes.map((s,i)=>`<p>@UUID[${s.uuid}]{${h(dungeon.levels[i].name)}}</p>`).join('')}`});
    services.notify(`Created ${scenes.length} floor scene${scenes.length===1?'':'s'} and a private GM journal.`);
    return {scenes,journal,uploads};
  }catch(error){
    const failed=[];
    for(const doc of created.reverse())try{await doc.delete();}catch{failed.push(doc.id);}
    const leftovers=uploads.length?` Uploaded backgrounds remain in module storage: ${uploads.join(', ')}.`:'';
    throw new Error(`${error.message}${failed.length?` Could not roll back documents: ${failed.join(', ')}.`:''}${leftovers}`,{cause:error});
  }
}
