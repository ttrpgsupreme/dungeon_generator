import {effects} from '../content/states.js';
import {details} from '../illustration/details-icons.js';
import {SETS,DOORS,setFor,doorFor,symbol,threshold} from '../illustration/symbols.js';
import {editRoom,generateDungeon,DEFAULT_SETTINGS,History,regenerateRoom,regenerateContents,advanceTurn,toggleWater} from '../core/generator.js';
import {clone,escapeHTML as h} from '../core/random.js';
import {validateDungeon,importDungeon} from '../core/validation.js';
import {THEMES,CONDITIONS,PALETTES,ASSET_IDS} from '../content/themes.js';
import {renderMap,roomAt,canvasBlob} from '../illustration/renderer.js';
import {roomJournalHTML} from '../foundry/compiler.js';

const icon={undo:'↶',redo:'↷',fit:'⛶',lock:'◆',generate:'✦'};
const option=(value,label,current)=>`<option value="${h(value)}" ${value===current?'selected':''}>${h(label)}</option>`;
const select=(name,values,current)=>`<select name="${name}">${Object.entries(values).map(([id,v])=>option(id,v.name??v,current)).join('')}</select>`;
const download=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);};

export async function mountEditor(root,{onCompile,initialModel,storageKey='dungeon-architect:standalone:v1'}={}) {
  root.classList.add('da-app');
  let model=initialModel;
  if(!model)try{const saved=localStorage.getItem(storageKey);if(saved)model=importDungeon(saved);}catch{/* A stale local draft must never prevent opening the editor. */}
  const history=new History(model??generateDungeon(DEFAULT_SETTINGS));
  let selected=history.model.rooms[0].id,level=0,tab='map',gm=true,grid=false,zoom=1,busy=false,disposed=false,renderToken=0,hasFit=false,mapReady=false;
  const d=()=>history.model;
  const setStatus=(message,error=false)=>{const el=root.querySelector('.da-status');if(el){el.textContent=message;el.classList.toggle('error',error);}};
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
        <label>Site type${grouped('theme',THEMES,s.theme)}</label>
        <p class="da-site-hint"></p>
        <label>Current condition${grouped('condition',CONDITIONS,s.condition)}</label>
        <p class="da-condition-hint"></p>
        <div class="da-eyebrow">Dungeon size</div>
        <div class="da-sizes">${[[6,'Small'],[12,'Medium'],[24,'Large'],[48,'Huge']].map(([n,label])=>`<button type="button" data-count="${n}" aria-pressed="${s.rooms===n}">${label}<b>${n}</b></button>`).join('')}</div>
        <div class="da-row"><label>Total rooms<input name="rooms" type="number" required min="5" max="150" value="${s.rooms}"></label>
        <label>Floors${select('levels',{'1':'1','2':'2','3':'3'},String(s.levels))}</label></div>
        <p class="da-size-hint"></p>
        <label>Exploration${select('complexity',{simple:'Branching paths',branching:'Connected loops',labyrinth:'Labyrinth'},s.complexity)}</label>
        <p class="da-route-hint">${routeHints[s.complexity]}</p>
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
    f.querySelector('.da-site-hint').textContent=site.rooms.slice(0,3).map(([name])=>name).join(' \u00b7 ');
    f.querySelector('.da-condition-hint').textContent=effects[f.elements.condition.value]??state.detail;
    f.elements.culture.closest('label').hidden=!!site.natural;
    const rounded=Number(f.elements.roundness.value);
    f.querySelector('.da-shape output').textContent=rounded===0?'Rectangular':rounded===100?'Rounded':rounded===50?'Mixed':rounded<50?'Mostly angular':'Mostly rounded';
    const n=f.elements.rooms.valueAsNumber,levels=Number(f.elements.levels.value);
    const small=n<5*levels;
    f.elements.rooms.setCustomValidity(small?'Choose at least '+5*levels+' rooms for '+levels+' floors.':'');
    for(const b of f.querySelectorAll('[data-count]'))b.setAttribute('aria-pressed',Number(b.dataset.count)===n);
    const hint=f.querySelector('.da-size-hint');
    hint.classList.toggle('error',small);
    hint.textContent=small?'Choose at least '+5*levels+' rooms or fewer floors.':Number.isInteger(n)?Array.from({length:levels},(_,i)=>Math.floor(n/levels)+Number(i<n%levels)).join(' + ')+' rooms across '+levels+(levels===1?' floor':' floors'):'Enter a whole number from 5 to 150.';
    f.querySelector('.da-route-hint').textContent=routeHints[f.elements.complexity.value];
  }

  root.innerHTML=`<header class="da-header"><div class="da-brand"><img src="${new URL('../../assets/icon.svg',import.meta.url).href}" alt=""><div>Dungeon Architect</div></div><div class="da-header-actions"><button data-action="undo" title="Undo (Ctrl+Z)" aria-label="Undo">${icon.undo}</button><button data-action="redo" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">${icon.redo}</button><span class="da-divider"></span><button data-action="import">Open</button><button data-action="save">Save</button>${onCompile?'<button data-action="compile" class="da-primary">Create Foundry scenes</button>':'<button data-action="export-player" class="da-primary">Export player PNG</button>'}</div></header><div class="da-workspace"><aside class="da-left"><div class="da-switch"><button class="da-toggle-side" aria-label="Close sidebar">&times;</button><button data-side="design" class="active" aria-pressed="true">Design</button><button data-side="rooms">Rooms</button><button data-side="key">Details</button></div><div class="da-config-wrap"></div><div class="da-room-index" hidden><input type="search" class="da-search" placeholder="Find a room or number" aria-label="Search rooms"><div class="da-eyebrow">Room index <span class="da-room-count"></span></div><div class="da-room-list"></div></div><div class="da-inspector" hidden></div></aside><section class="da-center"><nav class="da-tabs" aria-label="Dungeon views"><button class="da-toggle-side">Settings</button>${['map','routes','chronicle','factions','assets'].map(t=>`<button data-tab="${t}" class="${t==='map'?'active':''}">${t==='assets'?'Icons & doors':t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</nav><div class="da-map-heading"><div><div class="da-eyebrow da-floor-title"></div><h1></h1></div><div class="da-view-tools"><select class="da-paper" aria-label="Map style">${Object.entries(PALETTES).map(([id,v])=>option(id,v.name,d().settings.palette)).join('')}</select><select class="da-floor-select" aria-label="Floor"></select><button data-action="gm" class="active" aria-pressed="true">GM key</button><button data-action="grid" aria-pressed="false">Grid</button><button data-action="zoom-out" aria-label="Zoom out">&minus;</button><button data-action="fit" title="Fit map" aria-label="Fit map">Fit</button><button data-action="zoom-in" aria-label="Zoom in">+</button></div></div><div class="da-map-panel"><div class="da-map-viewport" tabindex="0" aria-label="Dungeon map; drag to pan, wheel to zoom, click a room to edit"><div class="da-map-stage"><canvas class="da-map" aria-label="Generated dungeon"></canvas></div></div><div class="da-map-caption"><span>Drag to pan · Scroll to zoom · Select a room</span><span class="da-scale">1 square = 5 ft</span></div></div><div class="da-extra-panel" hidden></div><footer class="da-footer"><span class="da-validation"></span><div><button data-action="export-gm">GM PNG</button>${onCompile?'<button data-action="export-player">Player PNG</button>':''}<button data-action="export-key">Export room key</button></div></footer><div class="da-status" role="status" aria-live="polite"></div></section></div><input class="da-file-input" type="file" accept=".json,application/json" hidden>`;

  let mapView;
  const paper=root.querySelector('.da-paper');
  const sidebar=root.querySelector('.da-left');
  const search=root.querySelector('.da-search');
  function filterRooms(){
    for(const button of root.querySelectorAll('.da-room-list button')){
      button.hidden=!button.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
    }
  }
  function showSide(name){
    for(const [panel,selector] of Object.entries({design:'.da-config-wrap',rooms:'.da-room-index',key:'.da-inspector'})){
      sidebar.querySelector(selector).hidden=panel!==name;
      const b=sidebar.querySelector('[data-side="'+panel+'"]');
      b.classList.toggle('active',name===panel);
      b.setAttribute('aria-pressed',String(name===panel));
    }
    sidebar.scrollTop=0;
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
  function updateZoom(value){zoom=Math.max(.06,Math.min(4,value));stage.style.width=`${canvas.width*zoom}px`;stage.style.height=`${canvas.height*zoom}px`;}
  function fit(){if(!mapReady||!viewport.clientWidth||!canvas.width)return;updateZoom(Math.min((viewport.clientWidth-36)/canvas.width,(viewport.clientHeight-30)/canvas.height));viewport.scrollLeft=viewport.scrollTop=0;hasFit=true;}
  async function draw(){
    const token=++renderToken;
    // Draw offscreen so rapid selections cannot interleave canvas contexts.
    const buffer=document.createElement('canvas');await renderMap(buffer,d(),level,{cell:28,gm,grid,selected});
    if(disposed||token!==renderToken)return;
    canvas.width=buffer.width;canvas.height=buffer.height;canvas.getContext('2d').drawImage(buffer,0,0);mapReady=true;
    updateZoom(zoom);if(!hasFit)requestAnimationFrame(fit);
  }
  function inspector(){
    const room=d().rooms.find(r=>r.id===selected)??d().rooms[0];selected=room.id;
    const faction=d().factions.find(f=>f.id===room.factionId),clues=d().clues.filter(c=>c.roomId===room.id);
    const purposes=Object.fromEntries(THEMES[d().settings.theme].rooms.map(([name],i)=>[i,name]));
    const sizes=Object.fromEntries([5,7,9,11,13,15].map(n=>[n,n+' tiles']));
    const editor=`<details class="da-remodel"><summary>Edit this room</summary>
      <form class="da-remodel-form">
      <label>Purpose${select('templateIndex',purposes,String(room.templateIndex))}</label>
      <label>Outline${select('shape',{keep:'Keep current outline',rectangle:'Rectangular',round:'Rounded',cross:'Cruciform',cave:'Natural cave'},'keep')}</label>
      <div class="da-row"><label>Width${select('w',sizes,String(room.w))}</label><label>Height${select('h',sizes,String(room.h))}</label></div>
      <label>Furnishing density<input name="density" type="range" min="10" max="100" step="5" value="${room.density??d().settings.density}"></label>
      <p>Rearranges this room only. ${room.locked?'Your saved text stays in place.':'Changing purpose rewrites the room key.'}</p>
      <button type="submit" class="da-primary">Apply to room ${room.number}</button>
      <div role="alert" class="da-room-error"></div></form></details>`;
    root.querySelector('.da-inspector').innerHTML=`<div class="da-eyebrow">Room ${String(room.number).padStart(2,'0')} <span>Floor ${room.level+1}</span></div><div class="da-inspector-title"><h2>${h(room.name)}</h2><button data-action="lock" class="${room.locked?'active':''}" title="${room.locked?'Unlock room':'Protect room from regeneration'}" aria-label="${room.locked?'Unlock room':'Lock room'}" aria-pressed="${room.locked}">${icon.lock}</button></div><div class="da-tags"><span>${h(room.zone)}</span><span>${h(room.shape)}</span>${faction?`<span>${h(faction.name)}</span>`:''}</div>${editor}<details class="da-inventory"><summary>Furnishings (${room.assets.length})</summary><p>${[...new Set(room.assets.map(a=>a.type))].map(type=>h(type)+' &times; '+room.assets.filter(a=>a.type===type).length).join(' &middot; ')}</p></details><form class="da-room-form"><label>Room name<input name="name" maxlength="160" value="${h(room.name)}"></label><label>Read aloud<textarea name="description" rows="5" maxlength="6000">${h(room.description)}</textarea></label><label>Discovery<textarea name="discovery" rows="4" maxlength="6000">${h(room.discovery)}</textarea></label><button type="submit">Save room edits</button></form><section class="da-key-section"><div class="da-eyebrow">Something to interact with</div><h3>${h(room.feature.name)}</h3><p><strong>${h(room.feature.action)}.</strong> ${h(room.feature.effect)}</p></section>${clues.length?`<section class="da-key-section da-clue"><div class="da-eyebrow">A piece of the truth</div>${clues.map(c=>`<p><strong>${h(c.medium)}.</strong> ${h(c.text)}</p>`).join('')}<small>Available without a mandatory skill check.</small></section>`:''}<section class="da-key-section"><div class="da-eyebrow">Ways onward</div>${d().connections.filter(c=>c.a===room.id||c.b===room.id).map(c=>{const to=d().rooms.find(r=>r.id===(c.a===room.id?c.b:c.a));return `<button class="da-route-link" data-room="${h(to.id)}"><b>${String(to.number).padStart(2,'0')}</b><span>${h(to.name)}<small>${h(c.kind)}${to.level!==room.level?` · Floor ${to.level+1}`:''}</small></span><span>↗</span></button>`;}).join('')}</section><button data-action="regenerate-room" ${room.locked?'disabled':''}>Regenerate this room’s contents</button><small class="da-help">${room.locked?'This room is protected during content regeneration.':'Geometry and connections stay in place. Edits can be undone.'}</small>`;
  }

  function extras(){
    const panel=root.querySelector('.da-extra-panel'),model=d();
    panel.hidden=tab==='map';root.querySelector('.da-map-panel').hidden=tab!=='map';
    root.querySelector('.da-view-tools').hidden=tab!=='map';
    if(tab==='map')return;
    if(tab==='routes'){
      const positions=new Map();
      for(const room of model.rooms){const floor=model.levels[room.level];positions.set(room.id,[40+room.cx/floor.width*640,40+room.level*260+room.cy/floor.height*200]);}
      panel.innerHTML=`<div class="da-panel-heading"><div class="da-eyebrow">Physical graph</div><h2>More than one way through</h2><p>Solid lines are public routes. Dashed lines are secret, locked, or vertical connections. Corridor intersections may create additional physical shortcuts.</p></div><svg class="da-topology" viewBox="0 0 730 ${model.levels.length*260+40}" role="img" aria-label="Dungeon connectivity graph">${model.connections.map(c=>{const a=positions.get(c.a),b=positions.get(c.b);return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${['secret','locked','stairs'].includes(c.kind)?'special':''}"/>`;}).join('')}${model.rooms.map(r=>{const [x,y]=positions.get(r.id);return `<g data-room="${h(r.id)}" tabindex="0" role="button" aria-label="Room ${r.number}: ${h(r.name)}"><circle cx="${x}" cy="${y}" r="14"/><text x="${x}" y="${y+4}">${r.number}</text></g>`;}).join('')}</svg><h3>Routes with a tradeoff</h3>${model.connections.filter(c=>!c.required).map(c=>`<div class="da-route-card"><span class="da-pill">${h(c.kind)}</span><strong>Rooms ${model.rooms.find(r=>r.id===c.a).number} ↔ ${model.rooms.find(r=>r.id===c.b).number}</strong><p>${h(c.benefit)}</p></div>`).join('')}`;
    }else if(tab==='chronicle'){
      panel.innerHTML=`<div class="da-panel-heading"><div class="da-eyebrow">Past & present</div><h2>A place with a history</h2></div><div class="da-timeline">${model.history.map(e=>`<article><div class="da-eyebrow">${h(e.era)}</div><p>${h(e.event)}</p></article>`).join('')}</div><article class="da-system"><div class="da-eyebrow">Connected environment · Editor preview</div><h3>${h(model.environment.name)}</h3><p>Controlled in room ${model.rooms.find(r=>r.id===model.environment.controlRoomId)?.number}. Affects ${model.environment.affectedRoomIds.length} connected rooms. Water is <strong>${h(model.environment.state)}</strong>.</p><button data-action="water">${model.environment.state==='high'?'Open':'Close'} the sluice</button><p class="da-help">Updates this draft and future exports. Existing Foundry scenes are snapshots.</p></article><article class="da-system"><div class="da-eyebrow">Exploration turn ${model.turn}</div><h3>The dungeon stirs</h3><p>Advance time to propose an event for the GM. Events never move tokens or change faction territory automatically.</p><button data-action="turn">Advance dungeon turn</button><ul>${model.events.map(e=>`<li><small>Turn ${e.turn}</small> ${h(e.text)}</li>`).join('')}</ul></article>`;
    }else if(tab==='factions'){
      panel.innerHTML=`<div class="da-panel-heading"><div class="da-eyebrow">Ecology & conflict</div><h2>People with something to lose</h2><p>Motivations and bargaining positions give the party several ways to deal with the inhabitants.</p></div>${model.factions.length?model.factions.map(f=>`<article class="da-faction"><div class="da-eyebrow">${h(f.leader)} · Morale ${f.morale}/5</div><h2>${h(f.name)}</h2><p>${h(f.goal)}</p><h3>At the negotiating table</h3><p>${h(f.bargain)}</p><div class="da-territory">${f.territory.map(id=>{const r=model.rooms.find(r=>r.id===id);return `<button data-room="${h(id)}">Room ${r.number}</button>`;}).join('')}</div></article>`).join(''):'<p>Factions are disabled for this dungeon. Enable rival factions before generating a new layout.</p>'}`;
    }else if(tab==='assets'){
      const settings=model.settings,set=setFor(settings);
      const p=PALETTES[settings.palette]??PALETTES.ink;
      const choices=(catalog,field,active)=>Object.entries(catalog).map(([id,label])=>
        `<button data-look="${field}" data-choice="${id}" aria-pressed="${id===active}" class="${id===active?'active':''}"><canvas width="320" height="104"></canvas><span>${label}</span></button>`).join('');
      panel.innerHTML=`<div class="da-panel-heading"><h2>Map symbols</h2><p>Choose a set to apply it to every floor. Room positions and contents stay in place.</p></div>
        <div class="da-swatches">${choices(SETS,'iconSet',set)}</div>
        <h3>Doors</h3><div class="da-swatches da-doors">${choices({match:'Match set',...DOORS},'doorStyle',Object.hasOwn(DOORS,settings.doorStyle)?settings.doorStyle:'match')}</div>
        <p>GM key only &nbsp; &middot; &nbsp; S marks a secret door. A padlock marks a locked door.</p>
        <h3>${SETS[set]} &middot; All symbols</h3>
        <div class="da-asset-grid">${[...ASSET_IDS,...Object.keys(details)].map(id=>`<figure>${set==='original'&&ASSET_IDS.includes(id)?`<img src="${new URL(`../../assets/ink/${id}-0.png`,import.meta.url).href}" alt="${h(id)}">`:`<canvas width="160" height="160" data-symbol="${id}"></canvas>`}<figcaption>${h(id)}</figcaption></figure>`).join('')}</div>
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
    root.querySelector('.da-floor-title').textContent=`${THEMES[d().settings.theme].name} / ${CONDITIONS[d().settings.condition].name} / ${d().levels[level].name} · Seed ${d().seed}`;
    root.querySelector('.da-floor-select').innerHTML=d().levels.map(l=>option(l.index,`Floor ${l.index+1}`,level)).join('');
    root.querySelector('.da-room-count').textContent=d().rooms.length;
    root.querySelector('.da-room-list').innerHTML=d().rooms.map(r=>`<button class="${r.id===selected?'active':''}" data-room="${h(r.id)}"><span>${String(r.number).padStart(2,'0')}</span><span>${h(r.name)}</span>${r.locked?'<small>◆</small>':''}</button>`).join('');
    root.querySelector('.da-validation').textContent=report.valid?`${report.rooms} rooms · ${report.levels} floor${report.levels>1?'s':''} · ${report.cycles} loops · ${report.entrances} entrances`:`Validation failed: ${report.errors[0]}`;
    root.querySelector('[data-action="undo"]').disabled=!history.past.length;
    root.querySelector('[data-action="redo"]').disabled=!history.future.length;
    root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
    filterRooms();paper.value=d().settings.palette;inspector();extras();if(resetFit)hasFit=false;await draw();persist();
  }
  async function chooseRoom(id){if(busy)return;const room=d().rooms.find(r=>r.id===id);if(!room)return;const changed=level!==room.level;selected=id;level=room.level;showSide('key');await refresh({resetFit:changed});
    if(tab==='map')requestAnimationFrame(()=>{
      const box=viewport.getBoundingClientRect(),map=canvas.getBoundingClientRect();
      viewport.scrollLeft+=map.left-box.left+(room.cx+2.5)*28*zoom-viewport.clientWidth/2;
      viewport.scrollTop+=map.top-box.top+(room.cy+2.5)*28*zoom-viewport.clientHeight/2;
    });
  }
  async function task(label,fn){if(busy)return;busy=true;root.classList.add('da-busy');root.setAttribute('aria-busy','true');setStatus(label);try{await new Promise(resolve=>requestAnimationFrame(resolve));await fn();}catch(error){setStatus(error.message,true);console.error(error);}finally{busy=false;root.classList.remove('da-busy');root.setAttribute('aria-busy','false');}}
  async function exportMap(player){
    const output=document.createElement('canvas');await renderMap(output,d(),level,{cell:50,gm:!player,grid});download(await canvasBlob(output),`dungeon-${d().seed.replace(/[^a-z0-9_-]/gi,'-')}-floor-${level+1}-${player?'player':'gm'}.png`);output.width=output.height=1;setStatus(`${player?'Player':'GM'} map exported for floor ${level+1}.`);
  }
  const actions={
    'zoom-in':async()=>scaleMap(1.35),
    'zoom-out':async()=>scaleMap(1/1.35),
    undo:async()=>{history.undo();await refresh({config:true,resetFit:true});setStatus('Previous version restored.');},
    redo:async()=>{history.redo();await refresh({config:true,resetFit:true});setStatus('Change reapplied.');},
    fit:async()=>fit(),
    gm:async()=>{gm=!gm;const b=root.querySelector('[data-action="gm"]');b.classList.toggle('active',gm);b.setAttribute('aria-pressed',gm);await draw();},
    grid:async()=>{grid=!grid;const b=root.querySelector('[data-action="grid"]');b.classList.toggle('active',grid);b.setAttribute('aria-pressed',grid);await draw();},
    lock:async()=>{history.commit(m=>{const r=m.rooms.find(r=>r.id===selected);r.locked=!r.locked;});await refresh();},
    'regenerate-room':async()=>{history.commit(m=>regenerateRoom(m,selected));await refresh();setStatus('Room contents regenerated; geometry preserved.');},
    contents:async()=>{history.commit(regenerateContents);await refresh();setStatus('Unlocked room contents regenerated.');},
    artwork:async()=>{history.commit(m=>{m.illustrationRevision++;});await refresh();setStatus('Map details re-inked; room keys and geometry preserved.');},
    water:async()=>{history.commit(toggleWater);await refresh();},
    turn:async()=>{history.commit(advanceTurn);await refresh();},
    save:async()=>{download(new Blob([JSON.stringify(d(),null,2)],{type:'application/json'}),'dungeon-architect.json');setStatus('Editable dungeon saved.');},
    import:async()=>root.querySelector('.da-file-input').click(),
    'export-player':async()=>exportMap(true),'export-gm':async()=>exportMap(false),
    'export-key':async()=>{const content=`<!doctype html><html><head><meta charset="utf-8"><title>${h(d().name)}</title><style>body{max-width:760px;margin:48px auto;color:#302e27;font:16px/1.65 Georgia;padding:24px}article{break-inside:avoid-page;border-top:1px solid #c5bda9;margin-top:40px}h1,h2{line-height:1.2}blockquote{border-left:3px solid #a39270;padding-left:20px}@media print{body{margin:0}article{break-before:page}}</style></head><body><h1>${h(d().name)}</h1><p>Seed ${h(d().seed)} · Private GM key</p>${d().rooms.map(r=>`<article>${roomJournalHTML(d(),r)}</article>`).join('')}</body></html>`;download(new Blob([content],{type:'text/html'}),'dungeon-room-key.html');setStatus('Printable GM room key exported.');},
    compile:async()=>{if(onCompile){await onCompile(clone(d()));setStatus('Foundry scenes and the private GM journal were created.');}},
    'new-seed':async()=>{const f=root.querySelector('.da-config');if(!f.reportValidity())return;f.elements.seed.value=String(crypto.getRandomValues(new Uint32Array(1))[0]);f.requestSubmit();}
  };

  const controller=new AbortController(),listen=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal:controller.signal});
  listen(search,'input',filterRooms);
  listen(root,'input',event=>{if(event.target.closest('.da-config'))updateSettings();});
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
    if(action&&!action.disabled){const id=action.dataset.action;if(['new-seed','import','zoom-in','zoom-out','fit'].includes(id))actions[id]();else task('Working…',actions[id]);}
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
    event.preventDefault();const rect=viewport.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
    scaleMap(Math.exp(-event.deltaY*.0015),x,y);
  },{passive:false});
  let drag;
  listen(viewport,'pointerdown',event=>{if(event.button!==0)return;drag={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,moved:false};viewport.setPointerCapture(event.pointerId);});
  listen(viewport,'pointermove',event=>{if(!drag)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;if(drag.moved){viewport.scrollLeft=drag.left-dx;viewport.scrollTop=drag.top-dy;viewport.classList.add('dragging');}});
  listen(viewport,'pointerup',event=>{if(!drag)return;if(!drag.moved){const rect=canvas.getBoundingClientRect();const room=roomAt(d(),level,(event.clientX-rect.left)/rect.width*canvas.width/28,(event.clientY-rect.top)/rect.height*canvas.height/28);if(room)chooseRoom(room.id).catch(error=>setStatus(error.message,true));}drag=null;viewport.classList.remove('dragging');});
  listen(viewport,'pointercancel',()=>{drag=null;viewport.classList.remove('dragging');});
  listen(root,'keydown',event=>{
    if(event.key==='Escape')root.classList.remove('da-side-open');
    if(['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();task('Restoring version…',actions[event.shiftKey?'redo':'undo']);}
    if(event.key==='Enter'&&event.target.matches('g[data-room]'))chooseRoom(event.target.dataset.room);
  });
  const observer=new ResizeObserver(()=>{if(tab==='map')fit();});observer.observe(root.querySelector('.da-center'));
  await refresh({config:true,resetFit:true});setStatus('Draft saved automatically in this browser. Export JSON to keep a portable copy.');
  return {get model(){return clone(d());},dispose(){disposed=true;controller.abort();observer.disconnect();},async load(model){history.commit(()=>{history.model=clone(model);});selected=model.rooms[0].id;level=0;await refresh({config:true,resetFit:true});}};
}
