import {itemName} from '../content/item-names.js';
import {forms} from '../content/forms.js';
import {foundryBundle} from '../foundry/bundle.js';
import {lightSummary,keyLighting,roomCoverage} from '../core/lighting.js';
import {mapTools} from './map-tools.js';
import {previewDrop,relocateRoom} from '../core/relocate.js';
import {skyline} from './skyline.js';
import {architecture} from '../content/architecture.js';
import {effects} from '../content/states.js';
import {details} from '../illustration/details-icons.js';
import {SETS,DOORS,setFor,doorFor,symbol,threshold} from '../illustration/symbols.js';
import {fortification,applyCondition,editRoom,generateDungeon,DEFAULT_SETTINGS,History,regenerateRoom,regenerateContents,advanceTurn,toggleWater} from '../core/generator.js';
import {clone,escapeHTML as h} from '../core/random.js';
import {validateDungeon,importDungeon} from '../core/validation.js';
import {THEMES,CONDITIONS,PALETTES,ASSET_IDS} from '../content/themes.js';
import {renderMap,roomAt,canvasBlob} from '../illustration/renderer.js';
import {roomJournalHTML} from '../foundry/compiler.js';

const glyph=path=>`<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const icon={
  design:glyph('M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8zm5 10h4v6h-4z'),
  rooms:glyph('M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1'),
  panel:glyph('M3 4h18v16H3zM9 4v16m5-11-2 3 2 3'),
  open:glyph('M3 19V5h7l2 3h8v3M3 19h16l3-8H6z'),
  save:glyph('M4 3h13l4 4v14H4zM8 3v6h8V3m0 18v-8H8v8'),
  prev:glyph('m15 5-7 7 7 7'),
  next:glyph('m9 5 7 7-7 7'),
  down:glyph('m6 9 6 6 6-6'),
  undo:glyph('M9 4 3 10l6 6M3 10h11a7 7 0 0 1 7 7v2'),
  redo:glyph('m15 4 6 6-6 6m6-6H10a7 7 0 0 0-7 7v2'),
  fit:glyph('M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'),
  lock:glyph('M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3'),
  generate:glyph('m12 2 10 7-4 11H6L2 9zM2 9h20M12 2v7L6 20m6-11 6 11'),
  export:glyph('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'),
  grid:glyph('M3 3h18v18H3zM9 3v18m6 0V3M3 9h18m0 6H3'),
  map:glyph('m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6 2V5'),
  routes:glyph('M3 4h5v5H3zM16 15h5v5h-5zM8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9'),
  chronicle:glyph('M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15'),
  factions:glyph('M12 2 3 5v6q1 7 9 11 8-4 9-11V5zM12 2v20'),
  assets:glyph('M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z')
};
const option=(value,label,current)=>`<option value="${h(value)}" ${value===current?'selected':''}>${h(label)}</option>`;
const select=(name,values,current)=>`<select name="${name}">${Object.entries(values).map(([id,v])=>option(id,v.name??v,current)).join('')}</select>`;
const download=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);};

export async function mountEditor(root,{onCompile,initialModel,storageKey='dungeon-architect:standalone:v1'}={}) {
  root.classList.add('da-app');
  let model=initialModel;
  if(!model)try{const saved=localStorage.getItem(storageKey);if(saved)model=importDungeon(saved);}catch{/* A stale local draft must never prevent opening the editor. */}
  const history=new History(model??generateDungeon(DEFAULT_SETTINGS));
  let lit=false;
  let selected=history.model.rooms[0].id,level=0,tab='map',gm=true,grid=false,zoom=1,busy=false,disposed=false,renderToken=0,hasFit=false,mapReady=false;
  const d=()=>history.model;
  let statusTimer;
  const setStatus=(message,error=false)=>{const el=root.querySelector('.da-status');if(el){clearTimeout(statusTimer);el.textContent=message;if(!error)statusTimer=setTimeout(()=>{el.textContent='';},3600);el.classList.toggle('error',error);}};
  const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(d()));}catch{setStatus('Draft could not be saved locally. Export JSON to keep a copy.',true);}};
  const grouped=(field,items,current)=>{
    const groups=[...new Set(Object.values(items).map(item=>item.group))];
    return `<select name="${field}">${groups.map(group=>{
      const choices=Object.entries(items).filter(([,item])=>item.group===group).sort((a,b)=>a[1].name.localeCompare(b[1].name));
      return `<optgroup label="${h(group)}">${choices.map(([id,item])=>option(id,item.name,current)).join('')}</optgroup>`;
    }).join('')}</select>`;
  };
  const routeHints={
    simple:'Few loops. Easier to follow, with more backtracking.',
    branching:'Several ways around obstacles and patrols.',
    labyrinth:'Frequent loops and alternate approaches.'
  };
  const settingsForm=()=>{
    const s=d().settings;
    const check=(field,label)=>`<label class="da-check"><input name="${field}" type="checkbox" ${s[field]!==false?'checked':''}> ${label}</label>`;
    return `<form class="da-config">
      <div class="da-settings-scroll">
        <label>Site category<select data-site-group>
          <option value="">All sites</option>
          ${[...new Set(Object.values(THEMES).map(t=>t.group))].sort().map(group=>option(group,group,THEMES[s.theme].group)).join('')}
        </select></label>
        <label class="da-site"><span class="da-sky"></span><span class="da-eyebrow">Site type</span>
          <span class="da-site-name"></span>${icon.down}${grouped('theme',THEMES,s.theme)}</label>
        <p class="da-site-hint"></p>
        <label>Site layout<select name="planForm"></select></label>
        <label>Current condition${grouped('condition',CONDITIONS,s.condition)}</label>
        <div class="da-trace"><canvas width="112" height="112" aria-hidden="true"></canvas><p class="da-condition-hint"></p></div>
        <button type="button" data-action="condition" hidden>Apply condition to this map</button>
        <div class="da-eyebrow da-rule">Floor plan</div>
        <div class="da-sizes">${[[6,'Small'],[12,'Medium'],[24,'Large'],[48,'Huge']].map(([n,label])=>`<button type="button" data-count="${n}" aria-pressed="${s.rooms===n}"><b>${n}</b>${label}</button>`).join('')}</div>
        <div class="da-row"><label>Rooms<input name="rooms" type="number" required min="5" max="150" value="${Math.max(s.rooms,5*s.levels)}"></label>
        <label>Floors${select('levels',{'1':'1','2':'2','3':'3'},String(s.levels))}</label></div>
        <p class="da-size-hint"></p>
        <label class="da-defences">Outer wall${select('defences',{auto:'Match site',curtain:'Stone curtain & round towers',palisade:'Palisade & timber platforms'},s.defences??'auto')}</label>
        <label>Route layout${select('complexity',{simple:'Branching paths',branching:'Connected loops',labyrinth:'Labyrinth'},s.complexity)}</label>
        <label class="da-shape">Room shape <output></output><input type="range" name="roundness" min="0" max="100" step="5" value="${s.roundness??50}"><span>Square corners <span>Rounded</span></span></label>
        <details><summary>Rooms & passages</summary>
          <label>Room size${select('space',{tight:'Small chambers',varied:'Mixed sizes',open:'Large chambers'},s.space??'varied')}</label>
          <label>Corridors${select('passages',{direct:'Straight runs and corners',mixed:'Follow the dungeon type',winding:'Winding passages'},s.passages??'mixed')}</label>
          <label>Surface entrances${select('entrances',{'1':'1 entrance','2':'2 entrances','3':'3 entrances'},String(s.entrances))}</label>
          ${check('secrets','Allow secret passages')}${check('locks','Allow locked shortcuts')}
          <label>Furnishings & floor detail<input name="density" type="range" min="10" max="100" step="5" value="${s.density}"></label>
        </details>
        <details><summary>GM notes</summary>
          ${check('clues','Include clues to a mystery')}${check('factions','Include rival factions')}
          <label>Founders in the chronicle${select('culture',{Dwarven:'Dwarven',Human:'Human',Elven:'Elven',Unknown:'Unknown'},s.culture)}</label>
        </details>
        <details><summary>Recreate a seed</summary>
          <label>Seed<input name="seed" maxlength="120" value="${h(s.seed)}" spellcheck="false"></label>
          <button type="submit" class="da-repeat">Build from this seed</button>
          <p>Use the same settings to reproduce a layout.</p>
        </details>
      </div>
      <div class="da-generate"><button type="button" data-action="new-seed" class="da-primary">${icon.generate} Generate dungeon</button></div>
    </form>`;
  };
  function updateSettings(){
    const f=root.querySelector('.da-config');
    const site=THEMES[f.elements.theme.value],state=CONDITIONS[f.elements.condition.value];
    const filter=f.querySelector('[data-site-group]');
    if(filter.value&&filter.value!==site.group)filter.value=site.group;
    for(const group of f.elements.theme.querySelectorAll('optgroup'))group.hidden=!!filter.value&&group.label!==filter.value;
    const name=f.querySelector('.da-site-name');
    if(name.textContent!==site.name){
      name.textContent=site.name;
      const theme=f.elements.theme.value;
      const current=theme===d().settings.theme?d().settings.planForm:'auto';
      f.elements.planForm.innerHTML=option('auto','Vary with seed',current)+
        forms[theme].map(([title])=>option(title,title,current)).join('');
      f.querySelector('.da-sky').innerHTML=skyline(f.elements.theme.value);
    }
    const wall=fortification(f.elements.theme.value,f.elements.defences.value);
    f.querySelector('.da-defences').hidden=!wall;
    const siteHint=architecture(f.elements.theme.value).description;
    f.querySelector('.da-site-hint').textContent=wall
      ?(wall==='curtain'?'Stone curtain':'Timber palisade')+(f.elements.theme.value==='castle'?' around a bailey and keep.':' around detached buildings.')
      :siteHint;
    if(f.elements.planForm.value==='auto'&&f.elements.theme.value===d().settings.theme&&d().levels[level]?.planForm){
      f.querySelector('.da-site-hint').textContent+=' · Current layout: '+d().levels[level].planForm;
    }
    f.querySelector('.da-condition-hint').textContent=site.natural&&['maintained','garrison'].includes(f.elements.condition.value)
      ?'Tracks through the stone and signs of regular traffic.':effects[f.elements.condition.value]??state.detail;
    const token=f.querySelector('.da-trace canvas');
    const motif=({burned:'coals',garrison:'shields',ritual:'sigil',camp:'firepit',overgrown:'fungi',undead:'bones',
      flooded:'basin',evacuated:'sacks',nesting:'nest',ice:'crystal',quartz:'geode',cultists:'shrine',
      restoring:'workbench',abandoned:'rock',haunted:'skull',maintained:'candles'})[f.elements.condition.value]??state.assets[0];
    if(token.dataset.motif!==motif){
      const ctx=token.getContext('2d');ctx.clearRect(0,0,112,112);ctx.save();
      ctx.translate(56,56);ctx.scale(105,105);
      symbol(ctx,motif,'atlas',{floor:'#203834',ink:'#ebd5a6',faint:'#426058'});
      ctx.restore();token.dataset.motif=motif;
    }
    f.querySelector('[data-action="condition"]').hidden=f.elements.theme.value!==d().settings.theme||f.elements.condition.value===d().settings.condition;
    f.elements.culture.closest('label').hidden=!!site.natural;
    const rounded=Number(f.elements.roundness.value);
    f.querySelector('.da-shape output').textContent=rounded===0?'Rectangular':site.natural?'Natural':rounded===100?'Rounded':rounded===50?'By purpose':rounded<50?'Mostly angular':'Mostly rounded';
    f.querySelector('.da-shape>span span').textContent=site.natural?'Irregular':'Rounded';
    const n=f.elements.rooms.valueAsNumber,levels=Number(f.elements.levels.value);
    const small=n<5*levels;
    f.elements.rooms.setCustomValidity(small?'Choose at least '+5*levels+' rooms for '+levels+' floors.':'');
    for(const b of f.querySelectorAll('[data-count]'))b.setAttribute('aria-pressed',Number(b.dataset.count)===n);
    const hint=f.querySelector('.da-size-hint');
    hint.classList.toggle('error',small);
    hint.textContent=small?'Choose at least '+5*levels+' rooms or fewer floors.':Number.isInteger(n)?Array.from({length:levels},(_,i)=>Math.floor(n/levels)+Number(i<n%levels)).join(' + ')+' rooms across '+levels+(levels===1?' floor':' floors'):'Enter a whole number from 5 to 150.';
    f.elements.complexity.title=routeHints[f.elements.complexity.value];
  }

  root.innerHTML=`
    <header class="da-header"><div class="da-brand"><img src="${new URL('../../assets/icon.svg',import.meta.url).href}" alt=""><div>Dungeon Architect</div></div>
    <nav class="da-tabs" aria-label="Dungeon views"><button class="da-toggle-side">Settings</button>${['map','routes','chronicle','factions','assets'].map(t=>`<button data-tab="${t}" class="${t==='map'?'active':''}">${icon[t]}${t==='assets'?'Icons & doors':t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</nav>
    <div class="da-header-actions"><button data-action="undo" title="Undo (Ctrl+Z)" aria-label="Undo">${icon.undo}</button><button data-action="redo" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">${icon.redo}</button><span class="da-divider"></span><button data-action="import">${icon.open} Open</button><button data-action="save">${icon.save} Save</button>${onCompile?'<button data-action="compile" class="da-primary">Create scenes</button>':''}
      <details class="da-export"><summary>${icon.export} Export ▾</summary><div>
        <button data-action="export-foundry">Foundry VTT 14 &middot; ZIP</button>
        <button data-action="export-player">Player map · PNG</button>
        <button data-action="export-gm">GM map · PNG</button>
        <button data-action="export-key">Room key · HTML</button>
      </div></details></div></header><div class="da-workspace">
    <aside class="da-left">
    <div class="da-switch"><button class="da-toggle-side" aria-label="Close sidebar">&times;</button><button data-side="design" class="active" aria-pressed="true">${icon.design} Design</button><button data-side="rooms">${icon.rooms} Rooms</button><button data-side="key">${icon.chronicle} Details</button></div><div class="da-config-wrap"></div>
    <div class="da-room-index" hidden><input type="search" class="da-search" placeholder="Find a room or number" aria-label="Search rooms"><div class="da-eyebrow">Room index <span class="da-room-count"></span></div><div class="da-room-list"></div><p class="da-no-rooms" hidden>No matching rooms.</p></div><div class="da-inspector" hidden></div></aside>
    <section class="da-center">
    <div class="da-map-heading"><button class="da-collapse" aria-label="Toggle sidebar" title="Toggle sidebar">${icon.panel}</button><div><div class="da-eyebrow da-floor-title"></div><h1></h1><span class="da-validation"></span></div>
<div class="da-compass" aria-hidden="true"></div></div>
    <div class="da-map-panel"><div class="da-map-viewport" tabindex="0" aria-label="Dungeon map; drag a room to move or join it, drag empty space to pan, wheel to zoom"><div class="da-map-stage"><canvas class="da-map" aria-label="Generated dungeon"></canvas><svg class="da-edit-layer" aria-hidden="true" hidden></svg><svg class="da-ghost" aria-hidden="true" hidden></svg></div></div>
    <div class="da-room-tip" hidden></div>
    <div class="da-edit-bar" hidden></div><div class="da-map-caption">    <div class="da-view-tools"><select class="da-paper" aria-label="Map style">${Object.entries(PALETTES).map(([id,v])=>option(id,v.name,d().settings.palette)).join('')}</select><select class="da-floor-select" aria-label="Floor"></select><button data-action="gm" class="active" aria-pressed="true">${icon.chronicle} GM key</button><button data-action="grid" aria-pressed="false">${icon.grid} Grid</button><button data-action="lighting" aria-pressed="false" title="Preview lighting on the map and PNGs">Glow</button></div><span class="da-scale">5 ft / square</span><div class="da-tools" role="group" aria-label="Edit map"><button data-action="move" class="active" aria-pressed="true" aria-label="Move rooms" title="Drag a room to move it. Touch another room to join. Hold Shift to pan.">${glyph('M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4')} Rooms</button><button data-action="paths" aria-pressed="false" title="Reroute paths and toggle doors">${glyph('M6 5h9a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h9M4 3h4v4H4zM17 17h4v4h-4z')} Paths</button><button data-action="items" aria-pressed="false" title="Move and rotate furnishings">${glyph('M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10')} Items</button><button data-action="lights" aria-pressed="false" title="Place and customize lights">${glyph('M9 18h6M10 21h4M9 15c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8z')} Lights</button></div><div class="da-zoom"><button data-action="zoom-out"  aria-label="Zoom out">&minus;</button><button data-action="fit" title="Fit map" aria-label="Fit map">${icon.fit}</button><output class="da-percent"></output><button data-action="zoom-in" aria-label="Zoom in">+</button></div></div></div>
    <div class="da-extra-panel" hidden></div><div class="da-status" role="status" aria-live="polite"></div></section></div><input class="da-file-input" type="file" accept=".json,application/json" hidden>`;

  let mapView,routeEnd,shortcuts=false;
  const paper=root.querySelector('.da-paper');
  const controller=new AbortController(),listen=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal:controller.signal});
  const menu=root.querySelector('.da-export');
  listen(root,'click',event=>{if(!event.target.closest('.da-export summary'))menu.open=false;});
  listen(root,'keydown',event=>{if(event.key==='Escape')menu.open=false;});
  const sidebar=root.querySelector('.da-left');
  listen(root.querySelector('.da-collapse'),'click',()=>root.classList.toggle('da-collapsed'));
  const search=root.querySelector('.da-search');
  function footprint(r){
    const rows=new Map();
    for(const [x,y] of r.cells){
      const span=rows.get(y)??[x,x];
      rows.set(y,[Math.min(x,span[0]),Math.max(x,span[1])]);
    }
    const path=[...rows].map(([y,[l,u]])=>`M${l-r.x} ${y-r.y}h${u-l+1}v1H${l-r.x}Z`).join('');
    return `<svg class="da-footprint" viewBox="-1 -1 ${Number(r.w)+2} ${Number(r.h)+2}" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`;
  }
  function filterRooms(){
    let matches=0;
    for(const button of root.querySelectorAll('.da-room-list button')){
      button.hidden=!button.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
      if(!button.hidden)matches++;
    }
    root.querySelector('.da-room-count').textContent=matches;
    root.querySelector('.da-no-rooms').hidden=matches>0;
  }
  function showSide(name){
    for(const [panel,selector] of Object.entries({design:'.da-config-wrap',rooms:'.da-room-index',key:'.da-inspector'})){
      sidebar.querySelector(selector).hidden=panel!==name;
      const b=sidebar.querySelector('[data-side="'+panel+'"]');
      b.classList.toggle('active',name===panel);
      b.setAttribute('aria-pressed',String(name===panel));
    }
    sidebar.scrollTop=0;root.classList.remove('da-collapsed');
    if(name==='rooms')search.focus();
    root.classList.add('da-side-open');
  }
  function scaleMap(factor,x=viewport.clientWidth/2,y=viewport.clientHeight/2){
    const rect=stage.getBoundingClientRect(),box=viewport.getBoundingClientRect();
    const u=(box.left+x-rect.left)/zoom,v=(box.top+y-rect.top)/zoom;
    updateZoom(zoom*factor);
    const moved=stage.getBoundingClientRect();
    viewport.scrollLeft+=moved.left-box.left+u*zoom-x;
    viewport.scrollTop+=moved.top-box.top+v*zoom-y;
  }
  const canvas=root.querySelector('.da-map'),viewport=root.querySelector('.da-map-viewport'),stage=root.querySelector('.da-map-stage');
  let cell=28;
  function updateZoom(value){zoom=Math.max(.015,Math.min(5,value));root.querySelector('.da-percent').textContent=Math.round(zoom*cell/28*100)+'%';stage.style.width=`${canvas.width*zoom}px`;stage.style.height=`${canvas.height*zoom}px`;if(tools.mode)tools.paint();}
  function fit(){if(!mapReady||!viewport.clientWidth||!canvas.width)return;updateZoom(Math.min((viewport.clientWidth-22)/canvas.width,(viewport.clientHeight-10)/canvas.height));viewport.scrollLeft=viewport.scrollTop=0;hasFit=true;}
  async function draw(){
    const token=++renderToken;
    // Draw offscreen so rapid selections cannot interleave canvas contexts.
    const floor=d().levels[level];
    root.querySelector('.da-center').classList.toggle('da-night',d().settings.palette==='midnight');
    const resolution=Math.min(64,Math.floor(3600/Math.max(floor.width+4,floor.height+4)));
    const buffer=document.createElement('canvas');
    const labelSize=7.9/Math.max(1,Math.min(viewport.clientWidth/(floor.width+4),viewport.clientHeight/(floor.height+4)));
    root.querySelector('.da-center').style.setProperty('--paper',PALETTES[d().settings.palette]?.paper??'#faf9f4');
    await renderMap(buffer,d(),level,{cell:resolution,gm,grid,lit,selected,desk:true,labelSize});
    if(disposed||token!==renderToken)return;
    zoom*=cell/resolution;cell=resolution;
    canvas.width=buffer.width;canvas.height=buffer.height;canvas.getContext('2d').drawImage(buffer,0,0);mapReady=true;
    const room=d().rooms.find(r=>r.id===selected);
    const mini=root.querySelector('.da-mini canvas');
    if(room&&mini){
      mini.width=560;mini.height=290;
      const scale=Math.min(560/(room.w+2.8),290/(room.h+2.8))/cell;
      const ctx=mini.getContext('2d');
      ctx.beginPath();
      ctx.rect(280-(room.w+3)*cell*scale/2,145-(room.h+3)*cell*scale/2,(room.w+3)*cell*scale,(room.h+3)*cell*scale);
      ctx.clip();
      ctx.drawImage(canvas,280-(room.x+room.w/2+2)*cell*scale,145-(room.y+room.h/2+2)*cell*scale,canvas.width*scale,canvas.height*scale);
    }
    tools.sync();updateZoom(zoom);if(!hasFit)requestAnimationFrame(fit);
  }
  function inspector(){
    const room=d().rooms.find(r=>r.id===selected)??d().rooms[0];selected=room.id;
    const faction=d().factions.find(f=>f.id===room.factionId),clues=d().clues.filter(c=>c.roomId===room.id);
    const purposes=Object.fromEntries(THEMES[d().settings.theme].rooms.map(([name],i)=>[i,name]));
    const sizes=Object.fromEntries([5,7,9,11,13,15].map(n=>[n,n+' tiles']));
    const editor=room.shape==='joined'?`<p class="da-help">Joined outline · ${room.cells.length} squares. Drag this room to extend it, or undo to separate the rooms.</p>`:`<details class="da-remodel"><summary>Edit this room</summary>
      <form class="da-remodel-form">
      <label>Purpose${select('templateIndex',purposes,String(room.templateIndex))}</label>
      <label>Outline${select('shape',{keep:'Keep current outline',rectangle:'Rectangular',round:'Rounded',cross:'Cruciform',cave:'Natural cave'},'keep')}</label>
      <div class="da-row"><label>Width${select('w',sizes,String(room.w))}</label><label>Height${select('h',sizes,String(room.h))}</label></div>
      <label>Furnishing density<input name="density" type="range" min="10" max="100" step="5" value="${room.density??d().settings.density}"></label>
      <p>Rearranges this room only. ${room.locked?'Your saved text stays in place.':'Changing purpose rewrites the room key.'}</p>
      <button type="submit" class="da-primary">Apply to room ${room.number}</button>
      <div role="alert" class="da-room-error"></div></form></details>`;
    const index=d().rooms.indexOf(room),count=d().rooms.length;
    const data=keyLighting(d(),room.level),coverage=roomCoverage(room,data).reverse();
    root.querySelector('.da-inspector').innerHTML=`<div class="da-room-nav">
      <button data-room="${h(d().rooms[(index+count-1)%count].id)}" aria-label="Previous room">${icon.prev}</button>
      <span class="da-eyebrow">Room ${String(room.number).padStart(2,'0')} · Floor ${room.level+1}</span>
      <button data-room="${h(d().rooms[(index+1)%count].id)}" aria-label="Next room">${icon.next}</button></div><div class="da-inspector-title"><h2>${h(room.name)}</h2><button data-action="lock" class="${room.locked?'active':''}" title="${room.locked?'Unlock room':'Protect room from regeneration'}" aria-label="${room.locked?'Unlock room':'Lock room'}" aria-pressed="${room.locked}">${icon.lock}</button></div><div class="da-tags"><span>${h(room.zone)}</span><span>${h(room.shape)}</span>${faction?`<span>${h(faction.name)}</span>`:''}</div>
      <button class="da-mini" data-action="focus-room" aria-label="Zoom to this room"><canvas></canvas></button>
      <div class="da-room-tools"><button data-action="focus-room">${icon.fit} Focus room</button><span>${room.w*5} × ${room.h*5} ft</span></div>
      <section class="da-key-section"><div class="da-eyebrow">Lighting</div>
      <div class="da-light-meter" aria-hidden="true">${coverage.map(n=>`<i style="flex:${n}"></i>`).join('')}</div>
      <p>${h(lightSummary(d(),room,data))}</p></section>
      ${editor}<details class="da-inventory"><summary>Edit room text</summary><form class="da-room-form"><label>Room name<input name="name" maxlength="160" value="${h(room.name)}"></label><label>Read aloud<textarea name="description" rows="5" maxlength="6000">${h(room.description)}</textarea></label><label>Discovery<textarea name="discovery" rows="4" maxlength="6000">${h(room.discovery)}</textarea></label><button type="submit">Save room edits</button></form></details>
      <article class="da-read"><div class="da-eyebrow">Read aloud</div><p>${h(room.description)}</p></article>
      <section class="da-key-section"><div class="da-eyebrow">Discovery</div><p>${h(room.discovery)}</p></section>
      <details class="da-inventory"><summary>Furnishings (${room.assets.length})</summary><p>${[...new Set(room.assets.map(a=>a.type))].map(type=>h(itemName(type))+' &times; '+room.assets.filter(a=>a.type===type).length).join(' &middot; ')}</p></details><section class="da-key-section"><div class="da-eyebrow">Interaction</div>${[room.feature,...(room.extraFeatures??[])].map(f=>`<h3>${h(f.name)}</h3><p><strong>${h(f.action)}.</strong> ${h(f.effect)}</p>`).join('')}</section>${clues.length?`<section class="da-key-section da-clue"><div class="da-eyebrow">Clue</div>${clues.map(c=>`<p><strong>${h(c.medium)}.</strong> ${h(c.text)}</p>`).join('')}<small>Available without a mandatory skill check.</small></section>`:''}<section class="da-key-section"><div class="da-eyebrow">Connected rooms</div>${d().connections.filter(c=>c.a===room.id||c.b===room.id).map(c=>{const to=d().rooms.find(r=>r.id===(c.a===room.id?c.b:c.a));return `<button class="da-route-link" data-room="${h(to.id)}"><b>${String(to.number).padStart(2,'0')}</b><span>${h(to.name)}<small>${h(c.outdoor&&c.kind==='passage'?'across the yard':c.kind)}${to.level!==room.level?` · Floor ${to.level+1}`:''}</small></span><span>↗</span></button>`;}).join('')}</section><button data-action="regenerate-room" ${room.locked?'disabled':''}>Regenerate this room’s contents</button><small class="da-help">${room.locked?'This room is protected during content regeneration.':'Geometry and connections stay in place. Edits can be undone.'}</small>`;
  }

  function routePlan(panel,model){
    const rooms=new Map(model.rooms.map(r=>[r.id,r]));
    if(!rooms.has(routeEnd)){
      routeEnd=model.rooms.findLast(r=>r.id!==selected)?.id??selected;
    }
    const links=new Map(model.rooms.map(r=>[r.id,[]]));
    for(const c of model.connections){
      if(!shortcuts&&['secret','locked'].includes(c.kind))continue;
      links.get(c.a).push([c.b,c]);
      links.get(c.b).push([c.a,c]);
    }
    const queue=[selected],parent=new Map([[selected,null]]);
    for(const id of queue){
      if(id===routeEnd)break;
      for(const [next,c] of links.get(id))if(!parent.has(next)){
        parent.set(next,[id,c]);queue.push(next);
      }
    }
    const trail=[],edges=new Set();
    for(let at=routeEnd;at&&parent.has(at);){
      trail.unshift(at);
      const step=parent.get(at);
      if(!step)break;
      edges.add(step[1]);at=step[0];
    }
    const positions=new Map();
    let height=0;
    for(const floor of model.levels){
      const scale=684/floor.width;
      const h=Math.max(218,Math.min(650,scale*floor.height));
      for(const room of model.rooms.filter(r=>r.level===floor.index)){
        positions.set(room.id,[23+room.cx*scale,height+20+room.cy*h/floor.height]);
      }
      height+=h+40;
    }
    const choices=id=>model.rooms.map(r=>option(r.id,r.number+' · '+r.name,id)).join('');
    const marks=model.connections.map(c=>{
      const [x,y]=positions.get(c.a),[u,v]=positions.get(c.b);
      const special=['secret','locked','stairs'].includes(c.kind);
      return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" class="${special?'special':''} ${edges.has(c)?'on-route':''}"/>`;
    });
    const nodes=model.rooms.map(r=>{
      const [x,y]=positions.get(r.id);
      const label=h(r.number+' · '+r.name);
      return `<g data-room="${h(r.id)}" tabindex="0" role="button" aria-label="${label}" class="${trail.includes(r.id)?'on-route':''}"><title>${label}</title><circle cx="${x}" cy="${y}" r="14"/><text x="${x}" y="${y+4}">${r.number}</text></g>`;
    });
    panel.innerHTML=`<div class="da-panel-heading"><div class="da-eyebrow">Routes</div><h2>Plan a route</h2><p>Find the fewest room connections. Dashed lines show stairs, locks and secret ways. Open yards and intersecting paths may offer other approaches.</p></div>
      <div class="da-row"><label>From<select data-path="start">${choices(selected)}</select></label>
      <label>To<select data-path="end">${choices(routeEnd)}</select></label></div>
      <label class="da-check"><input type="checkbox" data-path="special" ${shortcuts?'checked':''}> Include secret and locked connections</label>
      <div class="da-trail">${trail.length?trail.map(id=>{
        const r=rooms.get(id);
        return `<button data-room="${h(id)}">${r.number} · ${h(r.name)}</button>`;
      }).join(' → '):'No route available.'}</div>
      <svg class="da-topology" viewBox="0 0 730 ${height}" aria-label="Dungeon connectivity graph">${marks.join('')}${nodes.join('')}</svg>
      <h3>Alternate routes</h3>${model.connections.filter(c=>!c.required).map(c=>`<div class="da-route-card"><span class="da-pill">${h(c.kind)}</span><strong>${h(rooms.get(c.a).name)} ↔ ${h(rooms.get(c.b).name)}</strong><p>${h(c.benefit)}</p></div>`).join('')||'<p>Only primary routes on this plan.</p>'}`;
  }

  function extras(){
    const panel=root.querySelector('.da-extra-panel'),model=d();
    panel.hidden=tab==='map';root.querySelector('.da-map-panel').hidden=tab!=='map';
    root.querySelector('.da-view-tools').hidden=tab!=='map';
    root.querySelector('.da-center').classList.toggle('da-reading',tab!=='map');
    if(tab==='map')return;
    if(tab==='routes'){
      routePlan(panel,model);
    }else if(tab==='chronicle'){
      panel.innerHTML=`<div class="da-panel-heading"><div class="da-eyebrow">Past & present</div><h2>Site history</h2></div><div class="da-timeline">${model.history.map(e=>`<article><div class="da-eyebrow">${h(e.era)}</div><p>${h(e.event)}</p></article>`).join('')}</div><article class="da-system"><div class="da-eyebrow">Connected environment · Editor preview</div><h3>${h(model.environment.name)}</h3><p>Controlled in room ${model.rooms.find(r=>r.id===model.environment.controlRoomId)?.number}. Affects ${model.environment.affectedRoomIds.length} connected rooms. Water is <strong>${h(model.environment.state)}</strong>.</p><button data-action="water">${model.environment.state==='high'?'Open':'Close'} the sluice</button><p class="da-help">Updates this draft and future exports. Existing Foundry scenes are snapshots.</p></article><article class="da-system"><div class="da-eyebrow">Exploration turn ${model.turn}</div><h3>The dungeon stirs</h3><p>Advance time to propose an event for the GM. Events never move tokens or change faction territory automatically.</p><button data-action="turn">Advance dungeon turn</button><ul>${model.events.map(e=>`<li><small>Turn ${e.turn}</small> ${h(e.text)}</li>`).join('')}</ul></article>`;
    }else if(tab==='factions'){
      panel.innerHTML=`<div class="da-panel-heading"><div class="da-eyebrow">Ecology & conflict</div><h2>Factions & territory</h2><p>Motivations and bargaining positions give the party several ways to deal with the inhabitants.</p></div>${model.factions.length?model.factions.map(f=>`<article class="da-faction"><div class="da-eyebrow">${h(f.leader)} · Morale ${f.morale}/5</div><h2>${h(f.name)}</h2><p>${h(f.goal)}</p><h3>At the negotiating table</h3><p>${h(f.bargain)}</p><div class="da-territory">${f.territory.map(id=>{const r=model.rooms.find(r=>r.id===id);return `<button data-room="${h(id)}">Room ${r.number}</button>`;}).join('')}</div></article>`).join(''):'<p>Factions are disabled for this dungeon. Enable rival factions before generating a new layout.</p>'}`;
    }else if(tab==='assets'){
      const settings=model.settings,set=setFor(settings);
      const p=PALETTES[settings.palette]??PALETTES.ink;
      const counts=new Map();
      for(const room of model.rooms)for(const {type} of room.assets)counts.set(type,(counts.get(type)??0)+1);
      const catalogue=[...ASSET_IDS,...Object.keys(details)].sort((a,b)=>itemName(a).localeCompare(itemName(b)));
      const choices=(catalog,field,active)=>Object.entries(catalog).map(([id,label])=>
        `<button data-look="${field}" data-choice="${id}" aria-pressed="${id===active}" class="${id===active?'active':''}"><canvas width="320" height="104"></canvas><span>${label}</span></button>`).join('');
      panel.innerHTML=`<div class="da-panel-heading"><h2>Symbols & doors</h2><p>Choose a set to apply it to every floor. Room positions and contents stay in place.</p></div>
        <div class="da-swatches">${choices(SETS,'iconSet',set)}</div>
        <h3>Doors</h3><div class="da-swatches da-doors">${choices({match:'Match set',...DOORS},'doorStyle',Object.hasOwn(DOORS,settings.doorStyle)?settings.doorStyle:'match')}</div>
        <p>GM key only &nbsp; &middot; &nbsp; S marks a secret door. A padlock marks a locked door.</p>
        <h3>${SETS[set]} &middot; Symbol catalogue</h3>
        <div class="da-catalog-tools">
          <input type="search" data-symbol-search placeholder="Find a symbol…" aria-label="Find a symbol">
          <label><input type="checkbox" data-symbol-used> On this map</label>
          <output aria-live="polite">${catalogue.length} symbols</output>
        </div>
        <div class="da-asset-grid">${catalogue.map(id=>`<figure data-item="${id}" data-count-used="${counts.get(id)??0}">${set==='original'&&ASSET_IDS.includes(id)?`<img src="${new URL(`../../assets/ink/${id}-0.png`,import.meta.url).href}" alt="${h(id)}">`:`<canvas width="160" height="160" data-symbol="${id}"></canvas>`}<figcaption>${h(itemName(id))}${counts.has(id)?' × '+counts.get(id):''}</figcaption></figure>`).join('')}</div>
        <button data-action="artwork">Re-ink map details</button><button data-action="contents">Regenerate unlocked room contents</button>`;
      for(const c of panel.querySelectorAll('canvas')){
        const ctx=c.getContext('2d'),b=c.closest('button');
        ctx.fillStyle=p.floor;ctx.fillRect(0,0,c.width,c.height);
        if(!b){ctx.translate(80,80);ctx.scale(108,108);symbol(ctx,c.dataset.symbol,set,p);continue;}
        const id=b.dataset.choice;
        if(b.dataset.look==='doorStyle'){
          const chosen=id==='match'?doorFor({...settings,doorStyle:'match'}):id;
          ctx.translate(160,chosen==='plan'?76:52);ctx.scale(82,82);
          ctx.fillStyle=p.ink;ctx.fillRect(-1.1,-.065,2.2,.13);threshold(ctx,chosen,p);
        }else{
          ['table','altar','pillar'].forEach((type,i)=>{
            const x=60+i*100;
            if(id==='original'){
              const img=new Image();img.onload=()=>ctx.drawImage(img,x-42,10,84,84);
              img.src=new URL(`../../assets/ink/${type}-0.png`,import.meta.url).href;return;
            }
            ctx.save();ctx.translate(x,52);ctx.scale(80,80);symbol(ctx,type,id,p);ctx.restore();
          });
        }
      }
    }
  }

  async function refresh({config=false,resetFit=false}={}){
    if(disposed)return;
    if(config){
      const wrap=root.querySelector('.da-config-wrap');
      const opened=[...wrap.querySelectorAll('details')].map(el=>el.open);
      wrap.innerHTML=settingsForm();
      wrap.querySelectorAll('details').forEach((el,i)=>el.open=!!opened[i]);
      updateSettings();
    }
    if(!d().levels[level])level=0;
    const report=validateDungeon(d());d().validation=report;
    root.querySelector('h1').textContent=d().name;
    root.querySelector('.da-floor-title').textContent=`${THEMES[d().settings.theme].name} · ${CONDITIONS[d().settings.condition].name} · ${d().levels[level].name}`;
    root.querySelector('.da-floor-select').hidden=d().levels.length===1;
    root.querySelector('.da-floor-select').innerHTML=d().levels.map(l=>option(l.index,`Floor ${l.index+1}`,level)).join('');
    root.querySelector('.da-room-list').innerHTML=d().rooms.map(r=>`<button class="${r.id===selected?'active':''}" data-room="${h(r.id)}"><span>${String(r.number).padStart(2,'0')}</span><span>${h(r.name)}<small>Floor ${r.level+1} · ${r.w*5} × ${r.h*5} ft</small></span>${r.locked?icon.lock:footprint(r)}</button>`).join('');
    root.querySelector('.da-validation').textContent=report.valid?`${report.rooms} rooms · ${report.levels} floor${report.levels>1?'s':''} · ${report.cycles} loops · ${report.entrances} entrances`:`Validation failed: ${report.errors[0]}`;
    root.querySelector('[data-action="undo"]').disabled=!history.past.length;
    root.querySelector('[data-action="redo"]').disabled=!history.future.length;
    root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
    filterRooms();paper.value=d().settings.palette;inspector();extras();if(resetFit)hasFit=false;await draw();persist();
  }
  async function chooseRoom(id,inspect=true){if(busy)return;const room=d().rooms.find(r=>r.id===id);if(!room)return;const changed=level!==room.level;selected=id;level=room.level;if(inspect)showSide('key');await refresh({resetFit:changed});
    if(tab==='map')requestAnimationFrame(()=>{
      const box=viewport.getBoundingClientRect(),map=canvas.getBoundingClientRect();
      viewport.scrollLeft+=map.left-box.left+(room.x+room.w/2+2)*cell*zoom-viewport.clientWidth/2;
      viewport.scrollTop+=map.top-box.top+(room.y+room.h/2+2)*cell*zoom-viewport.clientHeight/2;
    });
  }
  async function task(label,fn){if(busy)return;busy=true;root.classList.add('da-busy');root.setAttribute('aria-busy','true');setStatus(label);try{await new Promise(resolve=>requestAnimationFrame(resolve));await fn();}catch(error){setStatus(error.message,true);console.error(error);}finally{busy=false;root.classList.remove('da-busy');root.setAttribute('aria-busy','false');}}
  async function exportMap(player){
    const output=document.createElement('canvas');await renderMap(output,d(),level,{cell:50,gm:!player,grid,lit});download(await canvasBlob(output),`dungeon-${d().seed.replace(/[^a-z0-9_-]/gi,'-')}-floor-${level+1}-${player?'player':'gm'}.png`);output.width=output.height=1;setStatus(`${player?'Player':'GM'} map exported for floor ${level+1}.`);
  }
  const actions={
    condition:async()=>{
      const value=root.querySelector('.da-config').elements.condition.value;
      history.commit(m=>applyCondition(m,value));
      tab='map';root.classList.remove('da-side-open');
      updateSettings();await refresh();
      setStatus(CONDITIONS[value].name+' applied. Layout and locked contents preserved.');
    },
    'focus-room':async()=>{
      const room=d().rooms.find(r=>r.id===selected);
      sidebar.scrollTop=0;
      tab='map';extras();
      for(const btn of root.querySelectorAll('[data-tab]'))btn.classList.toggle('active',btn.dataset.tab==='map');
      root.classList.remove('da-side-open');
      await draw();
      const box=viewport.getBoundingClientRect();
      updateZoom(Math.min(box.width/(room.w+5),box.height/(room.h+5))/cell);
      hasFit=true;
      const map=canvas.getBoundingClientRect();
      viewport.scrollLeft+=map.left-box.left+(room.x+room.w/2+2)*cell*zoom-viewport.clientWidth/2;
      viewport.scrollTop+=map.top-box.top+(room.y+room.h/2+2)*cell*zoom-viewport.clientHeight/2;
    },
    lighting:async()=>{
      lit=!lit;
      const b=root.querySelector('[data-action="lighting"]');
      b.classList.toggle('active',lit);b.setAttribute('aria-pressed',lit);
      await draw();setStatus(lit?'Lighting preview on. PNGs include the glow.':'Lighting preview off. Foundry still receives native lights.');
    },
    lights:async()=>{
      switchTool('lights');
      if(tools.mode==='lights'&&!lit)await actions.lighting();
    },
    move:async()=>switchTool('move'),
    paths:async()=>switchTool('paths'),
    items:async()=>switchTool('items'),
    'zoom-in':async()=>scaleMap(1.35),
    'zoom-out':async()=>scaleMap(1/1.35),
    undo:async()=>{history.undo();await refresh({config:true,resetFit:true});setStatus('Previous version restored.');},
    redo:async()=>{history.redo();await refresh({config:true,resetFit:true});setStatus('Change reapplied.');},
    fit:async()=>fit(),
    gm:async()=>{gm=!gm;root.querySelector('.da-tools').hidden=!gm;if(!gm&&tools.mode)switchTool(tools.mode);canvas.title='';const b=root.querySelector('[data-action="gm"]');b.classList.toggle('active',gm);b.setAttribute('aria-pressed',gm);await draw();},
    grid:async()=>{grid=!grid;const b=root.querySelector('[data-action="grid"]');b.classList.toggle('active',grid);b.setAttribute('aria-pressed',grid);await draw();},
    lock:async()=>{history.commit(m=>{const r=m.rooms.find(r=>r.id===selected);r.locked=!r.locked;});await refresh();},
    'regenerate-room':async()=>{history.commit(m=>regenerateRoom(m,selected));await refresh();setStatus('Room contents regenerated; geometry preserved.');},
    contents:async()=>{history.commit(regenerateContents);await refresh();setStatus('Unlocked room contents regenerated.');},
    artwork:async()=>{history.commit(m=>{m.illustrationRevision++;});await refresh();setStatus('Map details re-inked; room keys and geometry preserved.');},
    water:async()=>{history.commit(toggleWater);await refresh();},
    turn:async()=>{history.commit(advanceTurn);await refresh();},
    save:async()=>{download(new Blob([JSON.stringify(d(),null,2)],{type:'application/json'}),'dungeon-architect.json');setStatus('Editable dungeon saved.');},
    import:async()=>root.querySelector('.da-file-input').click(),
    'export-foundry':async()=>{
      const bundle=await foundryBundle(d(),setStatus);
      download(bundle.blob,bundle.name);setStatus('Foundry scenes exported with lights, walls and doors. Setup instructions are in the ZIP.');
    },
    'export-player':async()=>exportMap(true),'export-gm':async()=>exportMap(false),
    'export-key':async()=>{const lighting=d().levels.map(l=>keyLighting(d(),l.index));const content=`<!doctype html><html><head><meta charset="utf-8"><title>${h(d().name)}</title><style>body{max-width:760px;margin:48px auto;color:#302e27;font:16px/1.65 Georgia;padding:24px}article{break-inside:avoid-page;border-top:1px solid #c5bda9;margin-top:40px}h1,h2{line-height:1.2}blockquote{border-left:3px solid #a39270;padding-left:20px}@media print{body{margin:0}article{break-before:page}}</style></head><body><h1>${h(d().name)}</h1><p>Seed ${h(d().seed)} · Private GM key</p>${d().rooms.map(r=>`<article>${roomJournalHTML(d(),r,{},lighting[r.level])}</article>`).join('')}</body></html>`;download(new Blob([content],{type:'text/html'}),'dungeon-room-key.html');setStatus('Printable GM room key exported.');},
    compile:async()=>{if(onCompile){await onCompile(clone(d()));setStatus('Foundry scenes and the private GM journal were created.');}},
    'new-seed':async()=>{const f=root.querySelector('.da-config');if(!f.reportValidity())return;f.elements.seed.value=String(crypto.getRandomValues(new Uint32Array(1))[0]);f.requestSubmit();}
  };


  listen(search,'input',filterRooms);
  listen(root,'input',event=>{
    const el=event.target;
    if(el.matches('[data-site-group]')){
      const picker=el.form.elements.theme;
      if(el.value&&THEMES[picker.value].group!==el.value){
        picker.value=[...picker.options].find(o=>THEMES[o.value].group===el.value).value;
      }
    }
    if(el.closest('.da-config'))updateSettings();
    if(el.closest('.da-catalog-tools')){
      const tools=el.closest('.da-catalog-tools');
      const query=tools.querySelector('[data-symbol-search]').value.trim().toLowerCase();
      const used=tools.querySelector('[data-symbol-used]').checked;
      let total=0;
      for(const tile of root.querySelectorAll('[data-item]')){
        tile.hidden=(used&&!Number(tile.dataset.countUsed))||!(itemName(tile.dataset.item)+' '+tile.dataset.item).includes(query);
        if(!tile.hidden)total++;
      }
      tools.querySelector('output').textContent=total?total+' symbol'+(total===1?'':'s'):'No matching symbols';
    }
  });
  listen(paper,'change',()=>task('Changing map style',async()=>{
    const palette=paper.value;
    history.commit(m=>{m.settings.palette=palette;});
    await draw();persist();
    root.querySelector('[data-action="undo"]').disabled=false;
    root.querySelector('[data-action="redo"]').disabled=true;
    setStatus('Map style updated. Layout preserved.');
  }));
  listen(root,'click',event=>{
    const count=event.target.closest('[data-count]');
    if(count){
      const f=count.form;
      f.elements.rooms.value=count.dataset.count;
      f.elements.levels.value=String(Math.min(Number(f.elements.levels.value),Math.floor(Number(count.dataset.count)/5)));
      updateSettings();return;
    }
    const look=event.target.closest('[data-look]');
    if(look&&!busy){
      const {look:field,choice}=look.dataset;
      const panel=root.querySelector('.da-extra-panel'),top=panel.scrollTop;
      task('Applying symbols',async()=>{
        history.commit(m=>{m.settings[field]=choice;});
        await refresh();panel.scrollTop=top;
        setStatus('Symbols applied to all floors. Open Map to see the result.');
      });
      return;
    }
    const side=event.target.closest('[data-side]');
    if(side){showSide(side.dataset.side);return;}
    if(event.target.closest('.da-toggle-side')){
      root.classList.toggle('da-side-open');return;
    }
    const room=event.target.closest('[data-room]'),action=event.target.closest('[data-action]'),tabButton=event.target.closest('[data-tab]');
    if(busy)return;
    if(room){chooseRoom(room.dataset.room).catch(error=>setStatus(error.message,true));return;}
    if(tabButton){
      root.classList.remove('da-side-open');
      if(tab==='map')mapView={left:viewport.scrollLeft,top:viewport.scrollTop,zoom,level};
      tab=tabButton.dataset.tab;
      root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===tabButton));
      extras();
      if(tab==='map'){
        if(mapView?.level===level&&hasFit){
          updateZoom(mapView.zoom);
          viewport.scrollLeft=mapView.left;viewport.scrollTop=mapView.top;
        }else fit();
        setStatus('Select a room to view its key.');
      }
      return;
    }
    if(action&&!action.disabled){const id=action.dataset.action;if(['new-seed','import','focus-room','zoom-in','zoom-out','fit'].includes(id))actions[id]();else task('Working…',actions[id]);}
  });
  listen(root,'change',event=>{
    if(event.target.name==='defences'&&!busy&&event.target.form.elements.theme.value===d().settings.theme){
      const value=event.target.value;
      task('Redrawing walls.',async()=>{
        history.commit(m=>{
          m.settings.defences=value;
          m.levels[0].enclosure=fortification(m.settings.theme,value);
        });
        await refresh();setStatus('Outer wall updated.');
      });
      return;
    }
    const {path}=event.target.dataset;
    if(!path||tab!=='routes'||busy)return;
    if(path==='start'){chooseRoom(event.target.value,false).then(()=>root.querySelector('[data-path=start]')?.focus()).catch(error=>setStatus(error.message,true));return;}
    if(path==='end')routeEnd=event.target.value;
    if(path==='special')shortcuts=event.target.checked;
    routePlan(root.querySelector('.da-extra-panel'),d());
    root.querySelector('[data-path="'+path+'"]').focus();
  });
  listen(root,'submit',event=>{
    event.preventDefault();if(busy)return;
    if(event.target.matches('.da-config'))task('Designing the dungeon…',async()=>{
      const form=new FormData(event.target),input=Object.fromEntries(form);input.palette=d().settings.palette;input.iconSet=setFor(d().settings);input.doorStyle=d().settings.doorStyle??'match';input.secrets=form.has('secrets');input.locks=form.has('locks');input.clues=form.has('clues');input.factions=form.has('factions');
      const next=generateDungeon(input);
      tab='map';search.value='';root.classList.remove('da-side-open');
      history.commit(()=>{history.model=next;});selected=next.rooms[0].id;level=0;
      await refresh({config:true,resetFit:true});setStatus('Dungeon generated. Select a room to explore its key.');
    });
    if(event.target.matches('.da-remodel-form'))task('Checking room clearance',async()=>{
      const form=event.target;
      try{
        const next=editRoom(d(),selected,Object.fromEntries(new FormData(form)));
        const text=root.querySelector('.da-room-form');
        const current=d().rooms.find(r=>r.id===selected);
        const revised=next.rooms.find(r=>r.id===selected);
        for(const field of ['name','description','discovery']){
          if(text.elements[field].value!==current[field]){
            revised[field]=text.elements[field].value;revised.locked=true;
          }
        }
        history.commit(()=>{history.model=next;});
        await refresh();
        root.querySelector('.da-remodel').open=true;
        setStatus('Updated room '+revised.number+'. Undo restores the previous version.');
      }catch(error){
        form.querySelector('.da-room-error').textContent=error.message;
        setStatus(error.message,true);
      }
    });
    if(event.target.matches('.da-room-form'))task('Saving room edits…',async()=>{
      const form=new FormData(event.target);history.commit(m=>{const room=m.rooms.find(r=>r.id===selected);for(const name of ['name','description','discovery'])room[name]=String(form.get(name)).trim();room.locked=true;});await refresh();setStatus('Room saved and protected from content regeneration.');
    });
  });
  listen(root.querySelector('.da-floor-select'),'change',event=>{level=Number(event.target.value);selected=d().rooms.find(r=>r.level===level).id;refresh({resetFit:true}).catch(error=>setStatus(error.message,true));});
  listen(root.querySelector('.da-file-input'),'change',event=>task('Opening dungeon…',async()=>{
    const file=event.target.files[0];if(!file)return;if(file.size>12_000_000)throw new Error('Dungeon file exceeds 12 MB.');
    const model=importDungeon(await file.text());history.commit(()=>{history.model=model;});selected=model.rooms[0].id;level=0;await refresh({config:true,resetFit:true});event.target.value='';setStatus('Dungeon restored from JSON.');
  }));
  listen(viewport,'wheel',event=>{
    event.preventDefault();if(drag?.room||drag?.edit)return;const rect=viewport.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
    scaleMap(Math.exp(-event.deltaY*.0015),x,y);
  },{passive:false});
  function roomUnderPointer(event){
    const rect=canvas.getBoundingClientRect();
    return roomAt(d(),level,(event.clientX-rect.left)/rect.width*canvas.width/cell,
      (event.clientY-rect.top)/rect.height*canvas.height/cell);
  }
  let drag,moving=true;
  const tools=mapTools(root,{read:d,floor:()=>level,status:setStatus,save:(apply,message)=>{
    task('Checking the edit.',async()=>{
      let next;
      try{next=apply();}catch(error){setStatus(error.message,true);return;}
      history.commit(()=>{history.model=next;});
      await refresh();setStatus(message);
    });
  }});
  function switchTool(name){
    const mode=name==='move'?'':name===tools.mode?'':name;
    moving=name==='move'&&!moving;
    const fitted=stage.offsetWidth<=viewport.clientWidth&&stage.offsetHeight<=viewport.clientHeight;
    tools.set(mode);
    if(fitted)fit();
    for(const b of root.querySelectorAll('.da-tools button')){
      const on=b.dataset.action==='move'?moving:b.dataset.action===mode;
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
    }
    setStatus(mode?'':moving?'Drag rooms together to join them.':'Drag anywhere to pan.');
  }
  const ghost=root.querySelector('.da-ghost');
  function clearDrop(){
    ghost.setAttribute('hidden','');ghost.replaceChildren();
    viewport.classList.remove('da-carrying');
  }
  function showDrop(dx,dy){
    const r=drag.room;
    if(drag.plan?.dx===dx&&drag.plan.dy===dy)return;
    const plan=drag.plan=previewDrop(d(),r.id,dx,dy);
    const target=d().rooms.find(t=>t.id===plan.target);
    const floor=d().levels[level];
    ghost.setAttribute('viewBox',`-2 -2 ${floor.width+4} ${floor.height+4}`);
    ghost.removeAttribute('hidden');ghost.replaceChildren();
    viewport.classList.add('da-carrying');
    function outline(cells,color,opacity){
      const shape=document.createElementNS('http://www.w3.org/2000/svg','path');
      // Adjacent edges cancel so the preview outlines the joined shape.
      const set=new Set(cells.map(String));
      let boundary='',fill='';
      for(const [x,y] of cells){
        fill+=`M${x} ${y}h1v1h-1z`;
        if(!set.has([x,y-1].join()))boundary+=`M${x} ${y}h1`;
        if(!set.has([x,y+1].join()))boundary+=`M${x} ${y+1}h1`;
        if(!set.has([x-1,y].join()))boundary+=`M${x} ${y}v1`;
        if(!set.has([x+1,y].join()))boundary+=`M${x+1} ${y}v1`;
      }
      shape.setAttribute('d',fill);shape.setAttribute('fill',color);shape.setAttribute('opacity',opacity);
      const edge=shape.cloneNode();edge.setAttribute('d',boundary);edge.setAttribute('stroke',color);
      edge.setAttribute('opacity',1);edge.setAttribute('stroke-linecap','round');
      edge.setAttribute('vector-effect','non-scaling-stroke');edge.setAttribute('stroke-width',2);
      ghost.append(shape,edge);
    }
    outline(r.cells,'#65594b',.16);
    outline(plan.cells,plan.error?'#b33b31':target?'#ad6210':'#166754',.34);
    const label=plan.error??(target?`Join ${r.name} with ${target.name}`:`Move ${r.name} · ${Math.abs(dx)*5} ft ${dx<0?'west':'east'} · ${Math.abs(dy)*5} ft ${dy<0?'north':'south'}`);
    setStatus(label+'  ·  Esc to cancel',!!plan.error);
  }
  const tip=root.querySelector('.da-room-tip');
  for(const event of ['pointerleave','pointerdown','wheel'])listen(canvas,event,()=>tip.hidden=true);
  listen(canvas,'pointermove',event=>{
    const r=gm&&!drag&&!tools.mode?roomUnderPointer(event):null;
    tip.hidden=!r;
    if(r){
      tip.textContent=String(r.number).padStart(2,'0')+'  ·  '+r.name+(moving?'  ·  Drag to move or join':'');
      const box=viewport.getBoundingClientRect();
      tip.style.left=Math.max(4,Math.min(event.clientX-box.left+14,box.width-tip.offsetWidth-6))+'px';
      tip.style.top=Math.max(4,event.clientY-box.top-42)+'px';
    }
    canvas.style.cursor=r?(moving?'move':'pointer'):'';
  });
  const pointers=new Map();
  function gesture(){
    const [a,b]=pointers.values();
    if(!b)return {x:a.clientX,y:a.clientY,distance:0};
    return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
      distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  listen(viewport,'pointerdown',event=>{
    if(event.button!==0||pointers.size>=2||busy)return;
    pointers.set(event.pointerId,event);
    if(event.isTrusted)viewport.setPointerCapture(event.pointerId);
    if(pointers.size===2){tools.finish();clearDrop();setStatus('');}
    if(pointers.size===1&&gm&&tools.mode&&!event.shiftKey&&tools.start(event)){
      viewport.focus({preventScroll:true});
      drag={...gesture(),edit:true,moved:false,model:d()};return;
    }
    const room=pointers.size===1&&moving&&gm&&!busy&&!event.shiftKey?roomUnderPointer(event):null;
    drag={...gesture(),moved:pointers.size===2,room,model:d()};
  });
  listen(viewport,'pointermove',event=>{
    if(!pointers.has(event.pointerId)||drag.room&&drag.model!==d())return;
    pointers.set(event.pointerId,event);
    const next=gesture(),dx=next.x-drag.x,dy=next.y-drag.y;
    if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<=5)return;
    if(drag.edit){drag.moved=true;tools.preview(event);return;}
    if(drag.room){
      drag.moved=true;
      const tile=canvas.getBoundingClientRect().width/(d().levels[level].width+4);
      showDrop(Math.round(dx/tile),Math.round(dy/tile));return;
    }
    if(next.distance){
      const box=viewport.getBoundingClientRect();
      scaleMap(next.distance/drag.distance,drag.x-box.left,drag.y-box.top);
    }
    viewport.scrollLeft-=dx;
    viewport.scrollTop-=dy;
    viewport.classList.add('dragging');
    drag={...next,moved:true};
  });
  function finishGesture(event){
    if(!pointers.delete(event.pointerId))return;
    if(event.type==='pointerup'&&drag.room&&drag.moved&&drag.model===d()){
      const tile=canvas.getBoundingClientRect().width/(d().levels[level].width+4);
      showDrop(Math.round((event.clientX-drag.x)/tile),Math.round((event.clientY-drag.y)/tile));
    }
    if(drag.edit){tools.finish(event.type==='pointerup'&&drag.moved&&drag.model===d()?event:null,event.type==='pointerup'&&!drag.moved?event:null);}
    else if(drag.plan){
      const {room,plan,model}=drag;
      clearDrop();setStatus('');
      if(event.type==='pointerup'&&model===d()&&!busy&&(plan.dx||plan.dy)){
        if(plan.error)setStatus(plan.error,true);
        else task('Reconnecting rooms.',async()=>{
          if(model!==d())return;
          const next=relocateRoom(model,room.id,plan.dx,plan.dy);
          history.commit(()=>{history.model=next;});
          selected=plan.target??room.id;
          if(plan.target&&viewport.clientWidth>650)showSide('key');
          await refresh();
          setStatus(plan.target?'Rooms joined. Both keys are protected. Undo to separate.':'Room moved. Routes updated.');
        });
      }
    }else if(event.type==='pointerup'&&!drag.moved&&!tools.mode){
      const room=roomUnderPointer(event);
      if(room)chooseRoom(room.id).catch(error=>setStatus(error.message,true));
    }
    drag=pointers.size?{...gesture(),moved:true}:null;
    if(!drag)viewport.classList.remove('dragging');
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(viewport,event,finishGesture);
  listen(root,'keydown',event=>{
    if((drag?.room||drag?.edit)&&event.key!=='Escape')return;
    if(event.key==='Escape'){
      if(drag){tools.finish();pointers.clear();clearDrop();drag=null;viewport.classList.remove('dragging');setStatus('Move cancelled.');return;}
      root.classList.remove('da-side-open');
    }
    if(['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
    if(!busy&&gm&&tab==='map'&&tools.mode==='items'&&event.key==='Delete'&&!event.repeat&&
      (viewport.contains(event.target)||event.target.closest('.da-edit-bar'))){
      event.preventDefault();event.stopPropagation();tools.removeSelected();return;
    }
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();task('Restoring version…',actions[event.shiftKey?'redo':'undo']);}
    if(event.key==='Enter'&&event.target.matches('g[data-room]'))chooseRoom(event.target.dataset.room);
  });
  const observer=new ResizeObserver(()=>{if(tab==='map')fit();});observer.observe(root.querySelector('.da-center'));
  await refresh({config:true,resetFit:true});
  return {get model(){return clone(d());},dispose(){disposed=true;clearTimeout(statusTimer);controller.abort();observer.disconnect();},async load(model){history.commit(()=>{history.model=clone(model);});selected=model.rooms[0].id;level=0;await refresh({config:true,resetFit:true});}};
}
