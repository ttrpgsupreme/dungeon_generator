import {sizes,variants} from '../src/content/furniture-library.js';
import {readBundle,importFloors} from '../src/foundry/importer/archive.js';
import {foundryBundle} from '../src/foundry/bundle.js';
import {wearRoom} from '../src/illustration/condition.js';
import {symbol} from '../src/illustration/symbols.js';
import {details} from '../src/illustration/details-icons.js';
import {CONDITIONS,PALETTES,ASSET_IDS} from '../src/content/themes.js';
import {loadDraft,saveDraft} from '../src/ui/drafts.js';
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
  const legacyKey='dungeon-architect:browser-tests:migration';
  const legacy=generateDungeon({seed:'legacy',theme:'tower',rooms:12});
  localStorage.setItem(legacyKey,JSON.stringify(legacy));
  assert((await loadDraft(legacyKey)).seed===legacy.seed,'Existing local drafts still load.');
  await saveDraft(legacyKey,legacy);
  assert(!localStorage.getItem(legacyKey)&&(await loadDraft(legacyKey)).seed===legacy.seed,'IndexedDB commits before retiring the legacy draft.');
  const editor=await mountEditor(fixture,{initialModel:generateDungeon(),storageKey:'dungeon-architect:browser-tests'});await settled();
  assert(fixture.querySelectorAll('.da-room-list button').length===20,'Editor creates 20 room entries.');
  const firstKey=()=>editor.model.rooms.find(r=>r.number===1);
  assert(fixture.querySelector('.da-room-list button').dataset.room===firstKey().id&&firstKey().id===editor.model.entrances[0].roomId,'The key starts at the western entrance.');
  const canvas=fixture.querySelector('.da-map'),viewport=fixture.querySelector('.da-map-viewport');
  assert(canvas.width>1000 && canvas.getBoundingClientRect().width<=viewport.clientWidth,'Initial map fits the viewport after illustrations finish loading.');
  const initialWidth=canvas.getBoundingClientRect().width;
  await click('[data-action="zoom-in"]');
  assert(canvas.getBoundingClientRect().width>initialWidth,'Zoom survives scrollbar changes.');
  for(let i=0;i<14;i++)fixture.querySelector('[data-action="zoom-in"]').click();
  for(let i=0;i<60&&!fixture.querySelector('.da-map-detail');i++)await delay();
  const detail=fixture.querySelector('.da-map-detail');
  assert(detail&&detail.width<=4096&&detail.width/detail.getBoundingClientRect().width>canvas.width/canvas.getBoundingClientRect().width,
    'Deep zoom redraws a bounded region at higher pixel density.');
  viewport.dispatchEvent(new WheelEvent('wheel',{deltaY:45,cancelable:true}));
  assert(detail.isConnected&&detail.style.width,'Zoom keeps the sharp crop visible during replacement.');
  await click('[data-action="fit"]');
  assert(!fixture.querySelector('.da-map-detail')&&!canvas.style.opacity,'Fit restores the full map preview.');
  const beforePan=canvas.getBoundingClientRect();
  const px=beforePan.left+beforePan.width*.4,py=beforePan.top+beforePan.height*.5;
  for(const [type,dx] of [['pointerdown',0],['pointermove',32],['pointerup',32]])
    viewport.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:21,clientX:px+dx,clientY:py}));
  const panned=canvas.getBoundingClientRect();
  assert(Math.abs(panned.left-beforePan.left-32)<1,'Dragging a fitted map pans it.');
  viewport.dispatchEvent(new WheelEvent('wheel',{clientX:px,clientY:py,deltaY:-100,cancelable:true}));
  const zoomed=canvas.getBoundingClientRect();
  assert(zoomed.width>panned.width&&Math.abs((px-panned.left)*zoomed.width/panned.width+zoomed.left-px)<1,'Wheel zoom stays under the pointer.');
  await click('[data-action="fit"]');
  const inspectorTitle=()=>fixture.querySelector('.df-inspector-title').textContent;
  assert(inspectorTitle()==='Refine','Generate shows Refine.');
  await click('button[data-work="edit"]');
  assert(inspectorTitle()==='Room Inspector','Edit shows the room inspector.');
  await click('.df-design summary');
  assert(fixture.querySelectorAll('.df-plan canvas').length===5,'Room design previews all five arrangements.');
  const designRoom=()=>editor.model.rooms.find(r=>r.number===1);
  const shapeBefore=JSON.stringify(designRoom().cells);
  await click('.df-plan');
  await click('.df-compose .da-primary');
  assert(designRoom().composition.index===0&&JSON.stringify(designRoom().cells)===shapeBefore,'Applying a preview keeps room geometry.');
  const coordinates=()=>JSON.stringify(designRoom().assets.map(a=>[a.type,a.x,a.y]));
  const coords=coordinates();
  await click('.df-compose [name=decor]');
  assert(designRoom().decorationRevision===1&&coordinates()===coords,'Decorating preserves the furniture layout.');
  await click('[data-action="undo"]');await click('[data-action="undo"]');
  const search=fixture.querySelector('.da-search');
  search.value='03';search.dispatchEvent(new Event('input'));
  assert(fixture.querySelectorAll('.da-room-list button:not([hidden])').length===1,'Room search filters by number.');
  await click('.da-room-list button:not([hidden])');
  assert(!fixture.querySelector('.da-inspector').hidden&&fixture.querySelector('[name="name"]').value===editor.model.rooms.find(r=>r.number===3).name,'Selecting a result opens the right key.');
  search.value='';search.dispatchEvent(new Event('input'));
  await click('.da-room-list button');
  const paper=fixture.querySelector('.da-paper'),originalRooms=JSON.stringify(editor.model.rooms);
  paper.value='parchment';paper.dispatchEvent(new Event('change'));await settled();
  assert(editor.model.settings.palette==='parchment'&&JSON.stringify(editor.model.rooms)===originalRooms,'Changing paper preserves rooms.');
  await click('[data-action="undo"]');
  assert(paper.value==='ink','Undo restores ink and the style control.');
  await click('[data-tab="assets"]');assert(fixture.querySelectorAll('.da-asset-grid figure').length>=65,'The extended symbol catalogue is available.');
  assert(fixture.querySelectorAll('[data-look="iconSet"]').length===10&&fixture.querySelector('[data-look=iconSet][data-choice=oak]'),'Nine existing sets and Painted oak are available.');
  assert(fixture.querySelectorAll('[data-look="doorStyle"]').length===11,'Ten door styles and automatic matching available.');
  const floors=[...fixture.querySelectorAll('[data-look="floorStyle"] canvas')];
  assert(new Set(floors.map(c=>c.toDataURL())).size===8,'Seven floor samples and automatic matching.');
  await click('[data-look="floorStyle"][data-choice="walnut"]');
  assert(editor.model.settings.floorStyle==='walnut'&&JSON.stringify(editor.model.rooms)===originalRooms,'Floor changes preserve room contents.');
  await click('[data-action="undo"]');
  const finishes=[...fixture.querySelectorAll('[data-look="wallStyle"] canvas')];
  assert(new Set(finishes.map(c=>c.toDataURL())).size===17,'Seventeen distinct wall samples are available.');
  await click('[data-look="wallStyle"][data-choice="knot"]');
  assert(editor.model.settings.wallStyle==='knot'&&JSON.stringify(editor.model.rooms)===originalRooms,'Changing walls preserves rooms.');
  for(const choice of fixture.querySelectorAll('[data-look="iconSet"]')){
    await click('[data-look=iconSet][data-choice="'+choice.dataset.choice+'"]');
    assert(editor.model.settings.iconSet===choice.dataset.choice&&JSON.stringify(editor.model.rooms)===originalRooms,'Switching to '+choice.dataset.choice+' preserves all rooms.');
  }
  const propCanvas=document.createElement('canvas');propCanvas.width=propCanvas.height=64;
  const propBrush=propCanvas.getContext('2d',{willReadFrequently:true});
  propBrush.translate(32,32);propBrush.scale(64,64);
  for(const id of new Set([...ASSET_IDS,...Object.keys(details)])){
    for(let v=0;v<3;v++){
      propBrush.clearRect(-.5,-.5,1,1);
      symbol(propBrush,id,'illustrated',PALETTES.parchment,v,{theme:'inn',condition:'abandoned'});
      if(!propBrush.getImageData(0,0,64,64).data.some(n=>n))throw Error('Empty illustration '+id);
    }
  }
  assert(true,'All illustrated symbols render at all three variant indices.');
  const pngs=[...fixture.querySelectorAll('.da-asset-grid img')];
  await Promise.all(pngs.map(img=>img.decode()));
  assert(pngs.length===18&&pngs.every(i=>i.naturalWidth>0),'Bundled asset PNGs decode successfully.');
  await click('[data-choice="arcane"]');
  await click('[data-choice="twin"]');
  assert(editor.model.settings.doorStyle==='twin'&&editor.model.settings.iconSet==='arcane','Door style can override set matching.');
  await click('[data-action="undo"]');
  assert(editor.model.settings.doorStyle==='match','Undo restores matching doors.');
  await click('[data-work="info"]');
  assert(fixture.querySelector('.da-timeline')&&fixture.querySelector('[data-work="info"].active'),'Info opens History.');
  await click('[data-tab="factions"]');
  assert(fixture.querySelector('.df-person'),'Factions show expandable resident dossiers.');
  await click('[data-tab="routes"]');assert(fixture.querySelectorAll('.da-topology circle').length===20,'Topology displays every room.');
  const destination=fixture.querySelector('[data-path="end"]');
  destination.value=editor.model.rooms[1].id;
  destination.dispatchEvent(new Event('change',{bubbles:true}));await settled();
  const stops=fixture.querySelectorAll('.da-trail button');
  assert(stops.length>=2&&stops.length===fixture.querySelectorAll('.da-topology g.on-route').length&&stops[stops.length-1].dataset.room===destination.value,'Route highlights follow the chosen destination.');
  await click('[data-tab="map"]');
  fixture.querySelector('.da-room-form [name="name"]').value='Browser edited room';fixture.querySelector('.da-room-form').requestSubmit();await settled();
  assert(firstKey().name==='Browser edited room'&&firstKey().locked,'Saving a room edits its model and locks it.');
  await click('[data-action="undo"]');assert(firstKey().name!=='Browser edited room','Undo restores the original room.');
  await click('[data-action="redo"]');assert(firstKey().name==='Browser edited room','Redo restores the saved edit.');
  fixture.querySelector('.da-config [name="rooms"]').value='15';fixture.querySelector('.da-config [name="levels"]').value='3';fixture.querySelector('.da-config [name="theme"]').value='cavern';fixture.querySelector('.da-config').requestSubmit();await settled();
  assert(editor.model.rooms.length===15&&editor.model.levels.length===3,'Generation creates the requested three-floor cavern.');
  fixture.querySelector('.da-floor-select').value='2';fixture.querySelector('.da-floor-select').dispatchEvent(new Event('change',{bubbles:true}));await settled();
  assert(fixture.querySelector('.da-floor-title').textContent.includes('Deep'),'Floor switching updates the visible floor.');
  await click('[data-work="info"]');
  await click('[data-tab="chronicle"]');
  assert(fixture.querySelector('.da-timeline [data-room]')&&!fixture.querySelector('[data-action="water"],[data-action="turn"]'),'History links to rooms without simulation controls.');
  await click('[data-action="refresh-story"]');
  const storyRevision=editor.model.storyRevision;
  await click('[data-action="roll-story"]');
  assert(editor.model.storyRevision===storyRevision+1,'The refreshed rumours can be rerolled.');
  // Instrument text drawing to check the player-facing rendering boundary.
  const player=document.createElement('canvas'),ctx=player.getContext('2d',{willReadFrequently:true}),labels=[],original=ctx.fillText.bind(ctx);ctx.fillText=(...args)=>{labels.push(args[0]);return original(...args);};
  await renderMap(player,editor.model,0,{cell:12,gm:false});assert(labels.length===0,'Player rendering contains no room numbers or secret-door letters.');
  let fingerprints=[];for(let i=0;i<2;i++){await renderMap(player,editor.model,0,{cell:12,gm:false});fingerprints.push(player.toDataURL());}
  assert(fingerprints[0]===fingerprints[1],'Player map pixels are deterministic.');
  const crowded=generateDungeon({seed:'crowd',theme:'monastery',condition:'garrison',rooms:6});
  const crowdedHall=crowded.rooms.filter(r=>r.level===0).sort((a,b)=>b.cells.length-a.cells.length)[0];
  const bench={type:'bench',x:crowdedHall.cx+1,y:crowdedHall.cy+.5,scale:.59,rotation:90,vertical:true,span:2};
  crowdedHall.assets=[bench];
  const underBench=[];
  for(const grid of [false,true]){
    await renderMap(player,crowded,0,{cell:24,gm:false,grid});
    underBench.push(ctx.getImageData((bench.x+2)*24-4,(bench.y+2)*24-8,8,16).data);
  }
  assert(underBench[0].every((n,i)=>n===underBench[1][i]),'Grid lines cannot show through a rotated two-tile item.');
  await renderMap(player,editor.model,0,{cell:12,gm:true});assert(labels.length>0,'GM rendering includes the private room-key layer.');
  // Compare illustration alone on the exact same geometry and furniture.
  const sample=generateDungeon({seed:'Wash',theme:'tower',rooms:5});
  const plate=document.createElement('canvas');
  plate.width=plate.height=208;
  const brush=plate.getContext('2d',{willReadFrequently:true,alpha:false}),hall=sample.rooms.reduce((a,b)=>a.cells.length>b.cells.length?a:b);
  function impression(condition,illustrationRevision){
    brush.resetTransform();brush.fillStyle='#fff';brush.fillRect(0,0,208,208);
    brush.translate(104,104);brush.scale(14,14);brush.translate(-hall.cx-.5,-hall.cy-.5);
    wearRoom(brush,{...sample,illustrationRevision,settings:{...sample.settings,condition}},hall,{ink:'#292929',floor:'#ffffff'},true);
    return plate.toDataURL();
  }
  const varied=Object.keys(CONDITIONS).filter(id=>{
    const prints=[0,1,2].map(i=>impression(id,i));
    return prints[0]===impression(id,0)&&new Set(prints).size===3;
  });
  assert(varied.length===Object.keys(CONDITIONS).length,'Each condition has three reproducible re-inks in one fixed room. Missing '+Object.keys(CONDITIONS).filter(id=>!varied.includes(id)).join(', '));
  const looks=new Set();
  for(const condition of Object.keys(CONDITIONS)){
    sample.settings.condition=condition;
    await renderMap(player,sample,0,{cell:9,gm:false});
    looks.add(player.toDataURL());
  }
  assert(looks.size===Object.keys(CONDITIONS).length,'All conditions produce distinct black-ink player maps even with furniture held fixed.');
  sample.settings.palette='parchment';
  await renderMap(player,sample,0,{cell:12,gm:false});
  assert(player.width>100,'A wizard tower renders on parchment.');
  const previous=editor.model,conditionSelect=fixture.querySelector('.da-config [name="condition"]');
  conditionSelect.value='burned';conditionSelect.dispatchEvent(new Event('input',{bubbles:true}));
  await click('[data-action="condition"]');
  assert(editor.model.settings.condition==='burned'&&JSON.stringify(editor.model.connections)===JSON.stringify(previous.connections),'Applying fire damage preserves all existing routes.');
  await click('[data-action="undo"]');
  assert(editor.model.settings.condition===previous.settings.condition,'Undo restores the previous condition.');
  const saved=editor.model;editor.dispose();const restored=await mountEditor(fixture,{storageKey:'dungeon-architect:browser-tests'});await settled();assert(JSON.stringify(saved)===JSON.stringify(restored.model),'Draft persists across editor remounts.');
  restored.dispose();
  const fort=await mountEditor(fixture,{initialModel:generateDungeon({theme:'castle',rooms:9}),storageKey:'dungeon-architect:fort-tests'});
  await settled();
  const wall=fixture.querySelector('[name="defences"]'),buildings=JSON.stringify(fort.model.rooms);
  wall.value='palisade';wall.dispatchEvent(new Event('change',{bubbles:true}));await settled();
  assert(fort.model.levels[0].enclosure==='palisade'&&JSON.stringify(fort.model.rooms)===buildings,'Changing a curtain to a stockade preserves the buildings.');
  await click('[data-action="undo"]');
  assert(fort.model.levels[0].enclosure==='curtain','Undo restores the curtain wall.');
  await fort.load(generateDungeon({seed:'Griffon',theme:'castle',rooms:12,condition:'maintained'}));
  await settled();
  const map=fixture.querySelector('.da-map'),surface=fixture.querySelector('.da-map-viewport');
  const originalPlan=fort.model;
  const dragMap=async(from,to,during)=>{
    const rect=map.getBoundingClientRect(),unit=rect.width/(originalPlan.levels[0].width+4);
    for(const [type,[x,y]] of [['pointerdown',from],['pointermove',to],['pointerup',to]]){
      if(type==='pointerup'&&during){await delay();during();}
      surface.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:9,clientX:rect.left+(x+2)*unit,clientY:rect.top+(y+2)*unit}));
    }
    await settled();
  };
  await click('button[data-work="edit"]');
  await click('[data-action="rotate-right"]');
  assert(fort.model.rooms.some((r,i)=>r.w!==originalPlan.rooms[i].w||r.assets.some((a,j)=>a.rotation!==originalPlan.rooms[i].assets[j]?.rotation)),'The room rotation control turns the selected room.');
  await click('[data-action="undo"]');
  await click('[data-action="paths"]');
  assert(fixture.querySelector('.da-inspector').hidden&&fixture.querySelector('.df-object-list button'),'Paths replaces room details with a passage index.');
  await click('.df-object-list button');
  assert(fixture.querySelector('[data-end=a]'),'Choosing a path exposes its door controls.');
  await click('[data-action="fit"]');
  const countPicker=()=>fixture.querySelector('[data-door-count=a]');
  assert(countPicker().options.length===4,'The 15 ft road defaults to three doors.');
  countPicker().value='2';countPicker().dispatchEvent(new Event('change',{bubbles:true}));await settled();
  assert(fort.model.connections[0].doorCounts.a===2&&countPicker().value==='2','An end can be limited to two doors.');
  await click('[data-action="undo"]');
  await click('.df-object-list button');
  await click('[data-width="4"]');
  assert(fort.model.connections[0].width===4&&fixture.querySelector('[data-width="4"]').getAttribute('aria-pressed')==='true','Inspector changes road width to 20 feet.');
  await click('[data-action="undo"]');
  await dragMap([17,25.5],[8,22.5]);
  assert(fort.model.connections[0].doors[0].a.join()==='8,22','Dragging an endpoint changes the actual wall cut.');
  const chooseDoor=async value=>{
    const picker=fixture.querySelector('[data-end=a]');picker.value=value;
    picker.dispatchEvent(new Event('change',{bubbles:true}));await settled();
  };
  await chooseDoor('secret');
  assert(fort.model.connections[0].doorEnds.a==='secret'&&fixture.querySelector('[data-end=b]').value==='yard','Only the chosen end becomes a secret door.');
  await chooseDoor('none');
  assert(fixture.querySelector('[data-end=a]').value==='none'&&fort.model.connections[0].doorEnds.a===false,'A door can be removed independently.');
  for(let i=0;i<3;i++)await click('[data-action="undo"]');
  await dragMap([17,25.5],[12.5,19.5]);
  assert(fort.model.connections[3].bends?.some(p=>p.join()==='12,19'),'A dragged endpoint joins a neighbouring path.');
  await click('[data-action="undo"]');
  await click('.df-object-list button');
  await click('[data-action="fit"]');
  await click('[data-shortcut]');
  await dragMap([26,10.5],[46.5,57]);
  assert(fort.model.connections.at(-1).a==='room-1'&&fort.model.connections.at(-1).b==='room-12'&&fixture.querySelector('[data-action="delete-path"]'),'Add path connects two room walls and offers deletion.');
  await click('[data-action="undo"]');
  await click('[data-shortcut]');
  await dragMap([18.5,25.5],[12.5,30.5]);
  assert(fort.model.connections.length===originalPlan.connections.length+1,'Draw shortcut adds a branch while keeping both original paths.');
  await click('[data-action="undo"]');
  await dragMap([18.5,25.5],[18.5,22.5]);
  assert(fort.model.connections[0].path.some(p=>p.join()==='18,22'),'Dragging a path line moves its bend.');
  await dragMap([18.5,24.5],[19.5,21.5]);
  assert(fort.model.connections[0].bends?.length===2,'A second drag preserves the first bend.');
  await click('[data-action="undo"]');
  await click('[data-action="undo"]');
  await click('[data-action="items"]');
  const filter=fixture.querySelector('.df-objects input');
  filter.value='Room 1 ';filter.dispatchEvent(new Event('input'));
  await click('.df-object-list button');
  assert(fixture.querySelectorAll('.df-step button').length===4&&fixture.querySelector('[data-rotate]'),'Items expose precise movement and rotation.');
  await click('[data-action="fit"]');
  const asset=originalPlan.rooms[0].assets.findIndex(a=>a.span!==2);
  const chooseAsset=()=>click('.df-object-list [data-entry="'+asset+'"]');
  await chooseAsset();
  const sizeBefore=map.getBoundingClientRect().width;
  for(const deltaY of [-100,100]){
    surface.dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,deltaY,cancelable:true,bubbles:true}));await settled();
    const start=originalPlan.rooms[0].assets[asset].rotation;
    assert(fort.model.rooms[0].assets[asset].rotation===(start+(deltaY<0?5:0))%360&&sizeBefore===map.getBoundingClientRect().width,'Ctrl-scroll rotates the selected item without zooming.');
  }
  surface.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
  assert(!fixture.querySelector('[data-rotate]'),'Right-click deselects the item.');
  await chooseAsset();
  surface.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert(!fixture.querySelector('[data-rotate]'),'Escape deselects the item.');
  await click('[data-action="undo"]');await click('[data-action="undo"]');
  await click('[data-action="fit"]');
  const locker=originalPlan.rooms[0].assets[0];
  // Appending results above the fixture shifts its client rect. Defer the
  // assertions until the entire pointer gesture has completed.
  const previewChecks=[];
  await dragMap([locker.x,locker.y],[27.37,13.16],()=>{
    const ghost=()=>fixture.querySelector('.df-item-preview');
    previewChecks.push([ghost()&&ghost().getContext('2d').getImageData(0,0,ghost().width,ghost().height).data.some(n=>n),'Drag preview contains actual item pixels.']);
    surface.dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,deltaY:-100,cancelable:true,bubbles:true}));
    previewChecks.push([+ghost().dataset.angle===(locker.rotation+5)%360,'Ctrl-wheel rotates the moving preview.']);
    surface.dispatchEvent(new KeyboardEvent('keydown',{key:'r',bubbles:true}));
    previewChecks.push([+ghost().dataset.angle===(locker.rotation+95)%360,'R rotates the moving preview.']);
    surface.dispatchEvent(new WheelEvent('wheel',{shiftKey:true,deltaY:-100,cancelable:true,bubbles:true}));
  });
  for(const check of previewChecks)assert(...check);
  assert(!fixture.querySelector('.df-item-preview')&&fort.model.rooms[0].assets[0].rotation===(locker.rotation+95)%360&&fort.model.rooms[0].assets[0].width%1===.25,'One drop applies the preview rotation and size.');
  assert(Math.abs(fort.model.rooms[0].assets[0].y-13.16)<.08&&Math.abs(fort.model.rooms[0].assets[0].x-27.37)<.08,'A two-square locker moves without moving its room.');
  const furnished=fort.model;
  await click('.df-item-tabs button:last-child');
  const catalogSearch=fixture.querySelector('.df-objects input');
  catalogSearch.value='counter';catalogSearch.dispatchEvent(new Event('input'));
  assert(fixture.querySelector('.df-prop-card:not([hidden]) [data-prop=counter]')&&fixture.querySelector('.df-prop-card[hidden]'),'Search expands matching categories and hides unrelated items.');
  catalogSearch.value='';catalogSearch.dispatchEvent(new Event('input'));
  const counterButton=fixture.querySelector('[data-prop="counter"]');
  assert(counterButton.draggable&&fixture.querySelectorAll('[data-prop]').length>100,'Searchable item catalogue exposes draggable assets.');
  {
    // The results log above the fixture grows on each assertion.
    const coordinates=()=>{
      const rect=map.getBoundingClientRect(),unit=rect.width/(fort.model.levels[0].width+4);
      return {clientX:rect.left+28.5*unit,clientY:rect.top+15.5*unit};
    };
    const options={bubbles:true,cancelable:true,dataTransfer:new DataTransfer()};
    const star=counterButton.parentNode.querySelector('.df-star');
    const fav=star.getAttribute('aria-pressed');
    star.click();assert(star.getAttribute('aria-pressed')!==fav,'Favourites can be toggled.');star.click();
    Object.assign(options,coordinates());counterButton.click();
    surface.dispatchEvent(new PointerEvent('pointermove',options));await delay();
    const ghost=()=>fixture.querySelector('.df-item-preview');
    const initial=ghost().width;
    surface.dispatchEvent(new KeyboardEvent('keydown',{key:'+',bubbles:true}));
    surface.dispatchEvent(new KeyboardEvent('keydown',{key:']',bubbles:true}));
    assert(ghost().width>initial&&ghost().dataset.angle==='5','Keyboard transforms update the floating catalogue preview.');
    surface.dispatchEvent(new WheelEvent('wheel',{...options,deltaY:-100}));await delay();
    const preview=ghost().getBoundingClientRect();
    assert(Math.abs(preview.left+preview.width/2-options.clientX)<2&&Math.abs(preview.top+preview.height/2-options.clientY)<2,'Preview pivot stays under the pointer when zooming.');
    surface.dispatchEvent(new MouseEvent('contextmenu',options));await delay();
    assert(!ghost()&&JSON.stringify(fort.model.rooms)===JSON.stringify(furnished.rooms),'Cancel drops the preview without touching the map.');
    surface.dispatchEvent(new WheelEvent('wheel',{...options,deltaY:100}));await delay();
    Object.assign(options,coordinates());
    counterButton.dispatchEvent(new DragEvent('dragstart',options));
    for(const name of ['dragover','drop'])surface.dispatchEvent(new DragEvent(name,options));
    counterButton.dispatchEvent(new DragEvent('dragend',options));
    await settled();
    assert(fort.model.rooms[0].assets.at(-1).type==='counter','A dropped counter is added to the room.');
    surface.dispatchEvent(new WheelEvent('wheel',{shiftKey:true,deltaY:100,cancelable:true,bubbles:true}));await settled();
    const resized=fort.model.rooms[0].assets.at(-1);
    assert(resized.width===1.5&&resized.depth===.5,'Shift-scroll resizes by a quarter square.');
    await click('[data-action="undo"]');await click('[data-action="undo"]');
    await click('.df-item-tabs button:first-child');
    await click('.df-object-list [data-entry="0"]');
  }
  const itemCommand=async label=>{
    const b=[...fixture.querySelectorAll('button')].find(el=>el.textContent===label);
    b.click();await settled();
  };
  await itemCommand('Hide item');assert(fort.model.rooms[0].assets[0].hidden,'Hide preserves the item.');
  await itemCommand('Show item');await itemCommand('Lock editing');
  assert(fort.model.rooms[0].assets[0].editLocked&&!fixture.querySelector('[data-remove-item]'),'Edit lock disables removal.');
  await itemCommand('Unlock editing');await itemCommand('Duplicate');
  assert(fort.model.rooms[0].assets.length===furnished.rooms[0].assets.length+1,'Duplicate adds a separate item.');
  for(let i=0;i<5;i++)await click('[data-action="undo"]');
  await click('.df-object-list [data-entry="0"]');
  await click('[data-remove-item]');
  assert(JSON.stringify(fort.model.rooms[0].assets)===JSON.stringify(furnished.rooms[0].assets.slice(1))&&!fixture.querySelector('[data-remove-item]'),'Remove only the selected item and clear selection.');
  await click('[data-action="undo"]');
  assert(JSON.stringify(fort.model)===JSON.stringify(furnished),'Undo restores a removed item in its original position.');
  await click('[data-action="undo"]');
  await click('[data-action="move"]');
  assert(JSON.stringify(fort.model)===JSON.stringify(originalPlan),'Undo restores the complete pre-edit map.');
  await click('.da-room-list [data-room="'+originalPlan.rooms[0].id+'"]');
  const unlit=map.toDataURL();
  await click('[data-action="lights"]');
  assert(unlit!==map.toDataURL()&&fixture.querySelector('.da-edit-layer circle'),'Light preview changes the actual map.');
  const dark=fixture.querySelector('[aria-label="Scene darkness"]'),litPreview=map.toDataURL();
  dark.value='32';dark.dispatchEvent(new Event('input',{bubbles:true}));
  dark.dispatchEvent(new Event('change',{bubbles:true}));await settled();
  assert(fort.model.levels[0].darknessLevel===.32&&map.toDataURL()!==litPreview,'Scene darkness updates the lit floor.');
  await click('[data-add-light]');
  await dragMap([26.5,11.5],[26.5,11.5]);
  assert(fort.model.lightEdits?.length===1,'A torch can be placed from the map.');
  const preset=fixture.querySelector('[aria-label="Light type"]');
  preset.value='arcane';preset.dispatchEvent(new Event('change',{bubbles:true}));await settled();
  assert(fort.model.lightEdits[0].type==='arcane'&&fixture.querySelector('.da-inspector').textContent.includes('Arcane'),'The GM key follows custom lighting.');
  await click('[data-action="undo"]');await click('[data-action="undo"]');
  assert(!fixture.querySelector('[data-action="lighting"]'),'There is no separate Glow toggle.');
  await click('[data-action="lights"]');
  assert(map.toDataURL()===unlit,'Toggling Lights off restores the unlit map.');
  await click('[data-action="lights"]');await click('[data-action="move"]');
  assert(map.toDataURL()===unlit,'Switching from Lights to Rooms ends the lighting preview.');
  const oakExport=generateDungeon({theme:'inn',rooms:8,seed:'Paint',iconSet:'oak',levels:1});
  const exported=await foundryBundle(oakExport,()=>{});
  assert(await readBundle(exported.blob),'The Painted oak Foundry archive round trips.');
  const illustratedMap=structuredClone(fort.model);
  Object.assign(illustratedMap.settings,{iconSet:'illustrated',palette:'parchment'});
  const bundle=await foundryBundle(illustratedMap,()=>{});
  const raw=new Uint8Array(await bundle.blob.arrayBuffer());
  const view=new DataView(raw.buffer),decoder=new TextDecoder(),entries=new Map();
  for(let cursor=0;view.getUint32(cursor,true)===0x04034b50;){
    const size=view.getUint32(cursor+18,true),start=cursor+30+view.getUint16(cursor+26,true);
    entries.set(decoder.decode(raw.slice(cursor+30,start)),raw.slice(start,start+size));
    cursor=start+size;
  }
  const sceneJSON=JSON.parse(decoder.decode(entries.get('floor-1.json')));
  assert(sceneJSON.environment.darknessLevel===.32,'Foundry ZIP preserves the selected scene darkness.');
  assert(sceneJSON.lights.length&&sceneJSON.walls.length&&sceneJSON.regions.length===12&&entries.get(sceneJSON.levels[0].background.src)[0]===137,'Foundry ZIP contains scene geometry, lights and a matching PNG.');
  const parsed=await readBundle(bundle.blob);
  const [created]=await importFloors(parsed,{
    isGM:true,randomID:()=>'browser',
    upload:async file=>'storage/test/'+file.name,
    create:async data=>({data,async createEmbeddedDocuments(type,docs){this[type]=docs;return docs;}})
  });
  assert(created.data.levels[0].background.src==='storage/test/dungeon-browser-floor-1.png'&&
    created.Region.length===12&&created.AmbientLight.length===sceneJSON.lights.length&&
    created.Wall.length===sceneJSON.walls.length,'The importer decodes the exported PNG, remaps its path and recreates every scene layer.');
  const old=fort.model,[apt,vault]=old.rooms,rect=map.getBoundingClientRect(),tile=rect.width/(old.levels[0].width+4);
  const pointer=(type,x)=>surface.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:7,clientX:rect.left+(x+2.5)*tile,clientY:rect.top+(apt.cy+2.5)*tile}));
  pointer('pointerdown',apt.cx);pointer('pointermove',vault.cx-6);
  assert(fixture.querySelectorAll('.da-ghost path').length===4,'Dragging over a room previews the union.');
  pointer('pointerup',vault.cx-6);await settled();
  assert(fixture.querySelector('.df-join').open&&fort.model.rooms.length===12,'Overlapping rooms asks before combining them.');
  await click('[data-join]');
  assert(fort.model.rooms.length===11&&fort.model.rooms[0].shape==='joined','Confirming combines two rooms.');
  await click('[data-action="undo"]');
  assert(JSON.stringify(fort.model)===JSON.stringify(old),'Undo restores both rooms and all connections.');
  await click('[data-action="redo"]');
  assert(fort.model.rooms.length===11,'Redo restores the joined shape.');
  const config=fixture.querySelector('.da-config');
  for(const [field,value] of Object.entries({theme:'castle',planForm:'Great keep',floorPlan:'stacked',levels:'3',rooms:'9',outbuildingFloors:'2'})){
    config.elements[field].value=value;
    config.elements[field].dispatchEvent(new Event('input',{bubbles:true}));
  }
  config.requestSubmit();await settled();
  assert(fort.model.levels.length===3&&fort.model.rooms.some(r=>r.level===1&&r.structure!=='keep')&&
    fort.model.rooms.filter(r=>r.level===2).every(r=>r.structure==='keep'),'A three-storey keep can have two-storey outbuildings.');
  const upstairs=fort.model;
  const renderUpper=async()=>{
    await renderMap(player,upstairs,2,{cell:10,gm:false});
    return player.toDataURL();
  };
  const upperPixels=await renderUpper();
  for(const r of upstairs.rooms)if(r.level<2)r.assets=[];
  assert(upperPixels===await renderUpper(),'Downstairs furnishings are invisible from above.');
  upstairs.levels[2].storey=false;
  assert(upperPixels!==await renderUpper(),'Stacked floors show the exterior below.');
  const wing=fort.model.rooms.find(r=>r.level===1&&r.structure!=='keep');
  await click('.da-room-list [data-room="'+wing.id+'"]');
  await click('[data-action="build-above"]');
  assert(fort.model.rooms.some(r=>r.level===2&&r.above===wing.id),'A single outbuilding can gain another floor from its room key.');
  await click('[data-action="undo"]');
  assert(!fort.model.rooms.some(r=>r.above===wing.id),'Undo removes only the added storey.');
  await click('.da-room-list [data-room="'+fort.model.rooms[0].id+'"]');
  await click('[data-action="paths"]');
  const beforeDelete=fort.model;
  await click('.df-object-list button');
  surface.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',bubbles:true}));
  await settled();
  assert(fixture.querySelector('.df-delete-dialog').open,'Delete opens a confirmation for the selected path.');
  await click('.df-delete-dialog button[autofocus]');
  assert(JSON.stringify(fort.model)===JSON.stringify(beforeDelete),'Cancel preserves the full map.');
  await click('[data-action="delete-path"]');
  await click('[data-confirm-delete]');
  assert(!fort.model.connections.some(c=>c.id===beforeDelete.connections[0].id),'Delete path removes the selected passage.');
  await click('[data-action="undo"]');
  assert(JSON.stringify(fort.model)===JSON.stringify(beforeDelete),'Undo restores the deleted passage.');
  await click('[data-action="move"]');
  const victim=beforeDelete.rooms.find(r=>r.level===2&&r.structure==='keep');
  await click('.da-room-list [data-room="'+victim.id+'"]');
  await click('[data-action="delete-room"]');
  await click('[data-confirm-delete]');
  assert(!fort.model.rooms.some(r=>r.id===victim.id),'Delete room removes the selected chamber.');
  await click('[data-action="undo"]');
  assert(JSON.stringify(fort.model)===JSON.stringify(beforeDelete),'Undo restores the room and its links.');
  await click('[data-library="locations"]');
  const environment=fixture.querySelector('.df-groups select');
  environment.value='Underground';environment.dispatchEvent(new Event('change',{bubbles:true}));
  assert(!fixture.querySelector('[data-pick="settlement"]').hidden&&fixture.querySelector('[data-pick="castle"]').hidden,'The location library filters by environment.');
  await click('[data-pick="settlement"]');
  const townForm=fixture.querySelector('.da-config');
  assert(!townForm.querySelector('.da-town').hidden&&townForm.elements.rooms.value==='32','Town controls include a default scale.');
  await click('[data-count="16"]');
  townForm.elements.planForm.value='High street';
  townForm.elements.planForm.dispatchEvent(new Event('input',{bubbles:true}));
  assert(townForm.querySelector('.df-layout-note').textContent.includes('main road'),'Layout guidance follows the selected town plan.');
  await click('[name=townSites][value=temple]');
  await click('[name=townSites][value=library]');
  townForm.elements.namedItem('rooms-library').value='9';
  townForm.elements.landscape.value='caves';
  townForm.elements.trade.value='mining';
  townForm.elements.livestock.value='horses';
  townForm.elements.people.value='dwarves';
  townForm.requestSubmit();await settled();
  assert(fort.model.rooms.filter(r=>r.siteTheme==='library').length===9,'The town respects a custom building room count.');
  assert(['temple','library'].every(t=>fort.model.rooms.some(r=>r.siteTheme===t)),'Multiple full buildings generate on the town map.');
  assert(fort.model.settings.people==='dwarves'&&fort.model.rooms.some(r=>r.purpose==='Mushroom Beds')&&fort.model.levels[0].enclosure==='palisade','Cavern villages generate with the chosen residents and farms.');
  assert(fort.model.rooms.some(r=>r.herd==='horses'),'Livestock selection overrides local herds.');
  const roofs=fixture.querySelector('[data-action="roofs"]');
  assert(!roofs.hidden&&roofs.getAttribute('aria-pressed')==='true','Settlement overview starts with roofs.');
  await click('[data-action="roofs"]');
  assert(roofs.getAttribute('aria-pressed')==='false','Interiors can be exposed from the toolbar.');
  await renderMap(player,fort.model,1,{cell:12,gm:false});
  assert(fort.model.rooms.some(r=>r.purpose==='Guest Rooms'&&r.above),'The inn has upstairs accommodation.');
  const openTown=generateDungeon({theme:'settlement',rooms:8,seed:'meadow',landscape:'forest',river:'off',palette:'parchment'});
  await renderMap(player,openTown,0,{cell:12,desk:true,gm:false});
  const outside=ctx.getImageData(10*12,10*12,12,12).data;
  assert(outside.every((v,i)=>i%4!==3||v===255),'Terrain continues past the unwalled settlement footprint.');
  await click('[data-library="locations"]');
  await click('[data-pick="tower"]');
  const spireForm=fixture.querySelector('.da-config');
  await click('[data-count="21"]');
  spireForm.elements.planForm.value='Solitary spire';
  spireForm.requestSubmit();await settled();
  assert(fort.model.levels.length===3&&fort.model.rooms.length===21&&fort.model.levels.every(l=>l.drum),'Towers generate three occupied storeys.');
  assert(!fort.model.rooms.some(r=>r.structure==='spire'),'Solitary towers keep all rooms inside.');
  await click('[data-library="locations"]');
  await click('[data-pick="inn"]');
  const innForm=fixture.querySelector('.da-config');
  assert(!innForm.querySelector('.da-inn-setting').hidden&&innForm.elements.innSetting.options.length===4,'Inns offer four settings.');
  innForm.elements.innSetting.value='caves';
  innForm.elements.curiosity.value='inn-snail';
  innForm.elements.levels.value='1';
  innForm.requestSubmit();await settled();
  assert(fort.model.settings.innSetting==='caves'&&fort.model.entrances[0].name.includes('Cavern'),'Underground inns open onto a cavern road.');
  assert(fort.model.rooms.some(r=>r.extraFeatures?.some(f=>f.motif==='inn-snail')),'The selected inn curiosity appears in the map key.');
  await click('[data-library="locations"]');
  assert(!fixture.querySelector('[data-pick="brewery"]'),'The old brewery is absent from locations.');
  await click('[data-pick="cellars"]');
  const stores=fixture.querySelector('.da-config');
  assert(stores.querySelector('.da-river').hidden,'Cellars omit outdoor river controls.');
  stores.requestSubmit();await settled();
  assert(fort.model.rooms.some(r=>!r.level&&r.purpose==='Vaulted Undercroft'),'Cellars have a vaulted hall.');
  await renderMap(player,fort.model,0,{cell:12,desk:true,gm:false});
  assert(ctx.getImageData(3,3,1,1).data[3]===255,'Solid rock fills the area beyond the cellar walls.');
  await click('button[data-work="edit"]');
  const attach=async(theme,access)=>{
    const form=fixture.querySelector('.da-location-form');
    form.elements.generator.value=theme;
    form.elements.access.value=access;
    form.requestSubmit();await settled();
  };
  const initial=fort.model.levels.length;
  await attach('inn','interior');
  assert(fort.model.levels[initial]?.location.theme==='inn','Enter a generated inn from an existing room.');
  await attach('cellars','down');
  assert(fort.model.levels[initial+1]?.location.theme==='cellars','Add a cellar beneath the inn.');
  await click('.da-inspector > .da-route-link');
  assert(+fixture.querySelector('.da-floor-select').value===initial,'Return from cellar stairs to the inn.');
  await click('.da-inspector > .da-route-link');
  assert(+fixture.querySelector('.da-floor-select').value<initial,'Return from an interior to its parent.');
  {
  await click('[data-action=items]');
  const grouping=fixture.querySelector('[aria-label="Group by"]');
  grouping.value='Floor';grouping.dispatchEvent(new Event('change'));
  const upper=[...fixture.querySelectorAll('.df-object-list summary')].find(b=>b.textContent==='Floor '+(initial+1));
  assert(upper,'Floor grouping includes nested interiors.');
  upper.parentNode.open=true;
  upper.parentNode.querySelector('button').click();await settled();
  assert(+fixture.querySelector('.da-floor-select').value===initial&&fixture.querySelector('.df-object-list [aria-current]'),'Selecting another floor locates its item and opens the correct group.');
  grouping.value='Room';grouping.dispatchEvent(new Event('change'));
  const art=document.createElement('canvas');art.width=art.height=128;
  const brush=art.getContext('2d');brush.translate(64,64);brush.scale(128,128);
  for(const type of Object.keys(sizes)){
    const seen=new Set();
    for(let i=0;i<(variants[type]?.length??1);i++){
      brush.clearRect(-.5,-.5,1,1);symbol(brush,type,'oak',PALETTES.parchment,i);
      if(!brush.getImageData(0,0,128,128).data.some(n=>n))throw Error('Empty '+type);
      seen.add(art.toDataURL());
    }
    if(seen.size!==(variants[type]?.length??1))throw Error('Repeated '+type);
  }
  assert(true,'All 196 oak items draw visible art with distinct construction options.');
  const mosaic=generateDungeon({theme:'monastery',condition:'maintained',seed:'mosaic',rooms:7,palette:'parchment',iconSet:'atlas'});
  const hall=mosaic.rooms.find(r=>r.purpose==='Sanctuary');
  hall.extraFeatures=[{motif:'rose'}];hall.assets=[];
  const tile=document.createElement('canvas'),cell=40;
  const sample=async()=>{
    await renderMap(tile,mosaic,0,{cell,gm:false,desk:true});
    const x=(hall.cx+2.5)*cell,y=(hall.cy+2.5)*cell;
    return tile.getContext('2d').getImageData(x-5,y+11,10,6).data.join(',');
  };
  const beforeBench=await sample();
  hall.assets.push({type:'bench',x:hall.cx+.5,y:hall.cy+.5,width:2,depth:1,rotation:0,scale:1,variant:0});
  assert(await sample()===beforeBench,'A narrow bench leaves the mosaic visible right up to its silhouette.');
  }
  document.title=`PASS: ${results.length} browser checks`;document.querySelector('h1').textContent=`All ${results.length} browser checks passed`;
}catch(error){document.title='FAIL: browser checks';const p=document.createElement('p');p.className='fail';p.textContent=error.stack;checks.append(p);console.error(error);}
