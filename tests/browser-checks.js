import {mountEditor} from '../src/ui/editor.js';
import {generateDungeon} from '../src/core/generator.js';
import {renderMap} from '../src/illustration/renderer.js';
const fixture=document.querySelector('#fixture'),checks=document.querySelector('#checks');checks.replaceChildren();
const delay=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const results=[];
function assert(condition,label){results.push({pass:!!condition,label});const p=document.createElement('p');p.className=condition?'pass':'fail';p.textContent=`${condition?'PASS':'FAIL'}: ${label}`;checks.append(p);if(!condition)throw new Error(label);}
async function settled(){await delay();for(let i=0;i<100 && fixture.classList.contains('da-busy');i++)await delay();await delay();}
const click=async selector=>{fixture.querySelector(selector).click();await settled();};
try{
  const editor=await mountEditor(fixture,{initialModel:generateDungeon(),storageKey:'dungeon-architect:browser-tests'});await settled();
  assert(fixture.querySelectorAll('.da-room-list button').length===20,'Editor creates 20 room entries.');
  const canvas=fixture.querySelector('.da-map'),viewport=fixture.querySelector('.da-map-viewport');
  assert(canvas.width>1000 && canvas.getBoundingClientRect().width<=viewport.clientWidth,'Initial map fits the viewport after illustrations finish loading.');
  const initialWidth=canvas.getBoundingClientRect().width;
  await click('[data-action="zoom-in"]');
  assert(canvas.getBoundingClientRect().width>initialWidth,'Zoom survives scrollbar changes.');
  await click('[data-action="fit"]');
  await click('[data-side="rooms"]');
  const search=fixture.querySelector('.da-search');
  search.value='03';search.dispatchEvent(new Event('input'));
  assert(fixture.querySelectorAll('.da-room-list button:not([hidden])').length===1,'Room search filters by number.');
  await click('.da-room-list button:not([hidden])');
  assert(!fixture.querySelector('.da-inspector').hidden&&fixture.querySelector('[name="name"]').value===editor.model.rooms[2].name,'Selecting a result opens the right key.');
  await click('[data-side="rooms"]');
  search.value='';search.dispatchEvent(new Event('input'));
  await click('.da-room-list button');
  const paper=fixture.querySelector('.da-paper'),originalRooms=JSON.stringify(editor.model.rooms);
  paper.value='parchment';paper.dispatchEvent(new Event('change'));await settled();
  assert(editor.model.settings.palette==='parchment'&&JSON.stringify(editor.model.rooms)===originalRooms,'Changing paper preserves rooms.');
  await click('[data-action="undo"]');
  assert(paper.value==='ink','Undo restores ink and the style control.');
  await click('[data-tab="assets"]');assert(fixture.querySelectorAll('.da-asset-grid figure').length>=65,'The extended symbol catalogue is available.');
  assert(fixture.querySelectorAll('[data-look="iconSet"]').length===8,'Eight furnishing sets available.');
  assert(fixture.querySelectorAll('[data-look="doorStyle"]').length===7,'Six door styles and automatic matching available.');
  for(const choice of fixture.querySelectorAll('[data-look="iconSet"]')){
    await click('[data-choice="'+choice.dataset.choice+'"]');
    assert(editor.model.settings.iconSet===choice.dataset.choice&&JSON.stringify(editor.model.rooms)===originalRooms,'Switching to '+choice.dataset.choice+' preserves all rooms.');
  }
  const pngs=[...fixture.querySelectorAll('.da-asset-grid img')];
  await Promise.all(pngs.map(img=>img.decode()));
  assert(pngs.length===18&&pngs.every(i=>i.naturalWidth>0),'Bundled asset PNGs decode successfully.');
  await click('[data-choice="arcane"]');
  await click('[data-choice="twin"]');
  assert(editor.model.settings.doorStyle==='twin'&&editor.model.settings.iconSet==='arcane','Door style can override set matching.');
  await click('[data-action="undo"]');
  assert(editor.model.settings.doorStyle==='match','Undo restores matching doors.');
  await click('[data-tab="routes"]');assert(fixture.querySelectorAll('.da-topology circle').length===20,'Topology displays every room.');
  await click('[data-tab="map"]');
  fixture.querySelector('.da-room-form [name="name"]').value='Browser edited room';fixture.querySelector('.da-room-form').requestSubmit();await settled();
  assert(editor.model.rooms[0].name==='Browser edited room'&&editor.model.rooms[0].locked,'Saving a room edits its model and locks it.');
  await click('[data-action="undo"]');assert(editor.model.rooms[0].name!=='Browser edited room','Undo restores the original room.');
  await click('[data-action="redo"]');assert(editor.model.rooms[0].name==='Browser edited room','Redo restores the saved edit.');
  fixture.querySelector('.da-config [name="rooms"]').value='15';fixture.querySelector('.da-config [name="levels"]').value='3';fixture.querySelector('.da-config [name="theme"]').value='cavern';fixture.querySelector('.da-config').requestSubmit();await settled();
  assert(editor.model.rooms.length===15&&editor.model.levels.length===3,'Generation creates the requested three-floor cavern.');
  fixture.querySelector('.da-floor-select').value='2';fixture.querySelector('.da-floor-select').dispatchEvent(new Event('change',{bubbles:true}));await settled();
  assert(fixture.querySelector('.da-floor-title').textContent.includes('Deep'),'Floor switching updates the visible floor.');
  await click('[data-tab="chronicle"]');const before=editor.model.environment.state;await click('[data-action="water"]');assert(editor.model.environment.state!==before,'The sluice updates the connected water system.');
  await click('[data-action="turn"]');assert(editor.model.turn===1&&editor.model.events.length===2,'Dungeon turns propose events without moving occupants.');
  // Instrument text drawing to check the player-facing rendering boundary.
  const player=document.createElement('canvas'),ctx=player.getContext('2d',{willReadFrequently:true}),labels=[],original=ctx.fillText.bind(ctx);ctx.fillText=(...args)=>{labels.push(args[0]);return original(...args);};
  await renderMap(player,editor.model,0,{cell:12,gm:false});assert(labels.length===0,'Player rendering contains no room numbers or secret-door letters.');
  let fingerprints=[];for(let i=0;i<2;i++){await renderMap(player,editor.model,0,{cell:12,gm:false});fingerprints.push(player.toDataURL());}
  assert(fingerprints[0]===fingerprints[1],'Player map pixels are deterministic.');
  await renderMap(player,editor.model,0,{cell:12,gm:true});assert(labels.length>0,'GM rendering includes the private room-key layer.');
  const saved=editor.model;editor.dispose();const restored=await mountEditor(fixture,{storageKey:'dungeon-architect:browser-tests'});await settled();assert(JSON.stringify(saved)===JSON.stringify(restored.model),'Draft persists across editor remounts.');
  fixture.querySelector('[data-tab="map"]').click();
  document.title=`PASS: ${results.length} browser checks`;document.querySelector('h1').textContent=`All ${results.length} browser checks passed`;
}catch(error){document.title='FAIL: browser checks';const p=document.createElement('p');p.className='fail';p.textContent=error.stack;checks.append(p);console.error(error);}
