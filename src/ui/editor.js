import {generateDungeon,DEFAULT_SETTINGS,History,regenerateRoom,regenerateContents,advanceTurn,toggleWater} from '../core/generator.js';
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
  const settingsForm=()=>{
    const s=d().settings;
    return `<form class="da-config"><div class="da-eyebrow">Create a place</div><label>Original purpose${select('theme',THEMES,s.theme)}</label><label>Current condition${select('condition',CONDITIONS,s.condition)}</label><label>Builders${select('culture',{'Dwarven':'Dwarven','Human':'Human','Elven':'Elven','Unknown':'Unknown'},s.culture)}</label><div class="da-row"><label>Rooms<input name="rooms" type="number" min="5" max="150" step="5" value="${s.rooms}"></label><label>Floors<input name="levels" type="number" min="1" max="3" value="${s.levels}"></label></div><label>Exploration${select('complexity',{simple:'Gentle branching',branching:'Interconnected',labyrinth:'Labyrinthine'},s.complexity)}</label><div class="da-row"><label>Entrances<input name="entrances" type="number" min="1" max="3" value="${s.entrances}"></label><label>Seed<input name="seed" maxlength="120" value="${h(s.seed)}" spellcheck="false"></label></div><details><summary>Illustration & adventure</summary><label>Palette${select('palette',PALETTES,s.palette)}</label><label>Illustration density<input name="density" type="range" min="10" max="100" step="5" value="${s.density}"></label><label class="da-check"><input name="clues" type="checkbox" ${s.clues?'checked':''}> Three-clue revelation</label><label class="da-check"><input name="factions" type="checkbox" ${s.factions?'checked':''}> Rival factions</label></details><button type="submit" class="da-primary">${icon.generate} Generate dungeon</button><button type="button" data-action="new-seed" class="da-text-button">New seed, same settings</button><p class="da-config-note">Generation replaces the layout. Undo restores your previous dungeon.</p></form>`;
  };

  root.innerHTML=`<header class="da-header"><div class="da-brand"><img src="${new URL('../../assets/icon.svg',import.meta.url).href}" alt=""><div>Dungeon Architect<small>A place worth exploring</small></div></div><div class="da-header-actions"><button data-action="undo" title="Undo (Ctrl+Z)" aria-label="Undo">${icon.undo}</button><button data-action="redo" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">${icon.redo}</button><span class="da-divider"></span><button data-action="import">Open JSON</button><button data-action="save">Save JSON</button>${onCompile?'<button data-action="compile" class="da-primary">Create Foundry scenes</button>':'<button data-action="export-player" class="da-primary">Export player map</button>'}</div></header><div class="da-workspace"><aside class="da-left"><div class="da-config-wrap"></div><div class="da-room-index"><div class="da-eyebrow">Room index <span class="da-room-count"></span></div><div class="da-room-list"></div></div></aside><section class="da-center"><nav class="da-tabs" aria-label="Dungeon views">${['map','routes','chronicle','factions','assets'].map(t=>`<button data-tab="${t}" class="${t==='map'?'active':''}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</nav><div class="da-map-heading"><div><div class="da-eyebrow da-floor-title"></div><h1></h1></div><div class="da-view-tools"><select class="da-floor-select" aria-label="Floor"></select><button data-action="gm" class="active" aria-pressed="true">GM key</button><button data-action="grid" aria-pressed="false">Grid</button><button data-action="fit" title="Fit map" aria-label="Fit map">${icon.fit}</button></div></div><div class="da-map-panel"><div class="da-map-viewport" tabindex="0" aria-label="Dungeon map; drag to pan, wheel to zoom, click a room to edit"><div class="da-map-stage"><canvas class="da-map" aria-label="Generated dungeon"></canvas></div></div><div class="da-map-caption"><span>Drag to explore · Scroll to zoom · Select a room</span><span class="da-scale">1 square = 5 ft</span></div></div><div class="da-extra-panel" hidden></div><footer class="da-footer"><span class="da-validation"></span><div><button data-action="export-gm">GM map</button><button data-action="export-player">Player map</button><button data-action="export-key">Room key</button></div></footer><div class="da-status" role="status" aria-live="polite"></div></section><aside class="da-inspector"></aside></div><input class="da-file-input" type="file" accept=".json,application/json" hidden>`;

  const inspectButton=document.createElement('button');inspectButton.className='da-mobile-inspect';inspectButton.dataset.action='inspect';inspectButton.textContent='Room details';root.querySelector('.da-view-tools').append(inspectButton);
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
    root.querySelector('.da-inspector').innerHTML=`<div class="da-eyebrow">Room ${String(room.number).padStart(2,'0')} <span>Floor ${room.level+1}</span></div><div class="da-inspector-title"><h2>${h(room.name)}</h2><button data-action="lock" class="${room.locked?'active':''}" title="${room.locked?'Unlock room':'Protect room from regeneration'}" aria-label="${room.locked?'Unlock room':'Lock room'}" aria-pressed="${room.locked}">${icon.lock}</button></div><div class="da-tags"><span>${h(room.zone)}</span><span>${h(room.shape)}</span>${faction?`<span>${h(faction.name)}</span>`:''}</div><form class="da-room-form"><label>Room name<input name="name" maxlength="160" value="${h(room.name)}"></label><label>Read aloud<textarea name="description" rows="5" maxlength="6000">${h(room.description)}</textarea></label><label>Discovery<textarea name="discovery" rows="4" maxlength="6000">${h(room.discovery)}</textarea></label><button type="submit">Save room edits</button></form><section class="da-key-section"><div class="da-eyebrow">Something to interact with</div><h3>${h(room.feature.name)}</h3><p><strong>${h(room.feature.action)}.</strong> ${h(room.feature.effect)}</p></section>${clues.length?`<section class="da-key-section da-clue"><div class="da-eyebrow">A piece of the truth</div>${clues.map(c=>`<p><strong>${h(c.medium)}.</strong> ${h(c.text)}</p>`).join('')}<small>Available without a mandatory skill check.</small></section>`:''}<section class="da-key-section"><div class="da-eyebrow">Ways onward</div>${d().connections.filter(c=>c.a===room.id||c.b===room.id).map(c=>{const to=d().rooms.find(r=>r.id===(c.a===room.id?c.b:c.a));return `<button class="da-route-link" data-room="${h(to.id)}"><b>${String(to.number).padStart(2,'0')}</b><span>${h(to.name)}<small>${h(c.kind)}${to.level!==room.level?` · Floor ${to.level+1}`:''}</small></span><span>↗</span></button>`;}).join('')}</section><button data-action="regenerate-room" ${room.locked?'disabled':''}>Regenerate this room’s contents</button><small class="da-help">${room.locked?'This room is protected during content regeneration.':'Geometry and connections stay in place. Edits can be undone.'}</small>`;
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
      panel.innerHTML=`<div class="da-panel-heading"><div class="da-eyebrow">Original ink library</div><h2>Small pieces, a larger world</h2><p>18 original illustrations, each with three contour variations. Transparent PNGs are bundled locally; furnishings preserve the central access routes.</p></div><div class="da-asset-grid">${ASSET_IDS.map(id=>`<figure><img src="${new URL(`../../assets/ink/${id}-0.png`,import.meta.url).href}" alt="Top-down ${id}"><figcaption>${h(id)}</figcaption></figure>`).join('')}</div><button data-action="artwork">Re-ink map details</button><button data-action="contents">Regenerate unlocked room contents</button>`;
    }
  }

  async function refresh({config=false,resetFit=false}={}){
    if(disposed)return;
    if(config)root.querySelector('.da-config-wrap').innerHTML=settingsForm();
    if(!d().levels[level])level=0;
    const report=validateDungeon(d());d().validation=report;
    root.querySelector('h1').textContent=d().name;
    root.querySelector('.da-floor-title').textContent=`${d().levels[level].name} · Seed ${d().seed}`;
    root.querySelector('.da-floor-select').innerHTML=d().levels.map(l=>option(l.index,`Floor ${l.index+1}`,level)).join('');
    root.querySelector('.da-room-count').textContent=d().rooms.length;
    root.querySelector('.da-room-list').innerHTML=d().rooms.map(r=>`<button class="${r.id===selected?'active':''}" data-room="${h(r.id)}"><span>${String(r.number).padStart(2,'0')}</span><span>${h(r.name)}</span>${r.locked?'<small>◆</small>':''}</button>`).join('');
    root.querySelector('.da-validation').textContent=report.valid?`${report.rooms} rooms · ${report.levels} floor${report.levels>1?'s':''} · ${report.cycles} graph circuits · ${report.entrances} entrances`:`Validation failed: ${report.errors[0]}`;
    root.querySelector('[data-action="undo"]').disabled=!history.past.length;
    root.querySelector('[data-action="redo"]').disabled=!history.future.length;
    root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
    inspector();root.querySelector('.da-inspector').insertAdjacentHTML('afterbegin','<button class="da-close-inspector" data-action="close-inspector">Close room details</button>');extras();if(resetFit)hasFit=false;await draw();persist();
  }
  async function chooseRoom(id){if(busy)return;const room=d().rooms.find(r=>r.id===id);if(!room)return;const changed=level!==room.level;selected=id;level=room.level;if(window.innerWidth<=900)root.classList.add('da-inspecting');await refresh({resetFit:changed});}
  async function task(label,fn){if(busy)return;busy=true;root.classList.add('da-busy');root.setAttribute('aria-busy','true');setStatus(label);try{await new Promise(resolve=>requestAnimationFrame(resolve));await fn();}catch(error){setStatus(error.message,true);console.error(error);}finally{busy=false;root.classList.remove('da-busy');root.setAttribute('aria-busy','false');}}
  async function exportMap(player){
    const output=document.createElement('canvas');await renderMap(output,d(),level,{cell:50,gm:!player,grid});download(await canvasBlob(output),`dungeon-${d().seed.replace(/[^a-z0-9_-]/gi,'-')}-floor-${level+1}-${player?'player':'gm'}.png`);output.width=output.height=1;setStatus(`${player?'Player':'GM'} map exported for floor ${level+1}.`);
  }
  const actions={
    inspect:async()=>root.classList.add('da-inspecting'),
    'close-inspector':async()=>root.classList.remove('da-inspecting'),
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
    'new-seed':async()=>{const input=root.querySelector('[name="seed"]');input.value=String(crypto.getRandomValues(new Uint32Array(1))[0]);root.querySelector('.da-config').requestSubmit();}
  };

  const controller=new AbortController(),listen=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal:controller.signal});
  listen(root,'click',event=>{
    const room=event.target.closest('[data-room]'),action=event.target.closest('[data-action]'),tabButton=event.target.closest('[data-tab]');
    if(busy)return;
    if(room){chooseRoom(room.dataset.room).catch(error=>setStatus(error.message,true));return;}
    if(tabButton){tab=tabButton.dataset.tab;root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===tabButton));extras();if(tab==='map')requestAnimationFrame(fit);return;}
    if(action&&!action.disabled){const id=action.dataset.action;if(['new-seed','import'].includes(id))actions[id]();else task('Working…',actions[id]);}
  });
  listen(root,'submit',event=>{
    event.preventDefault();if(busy)return;
    if(event.target.matches('.da-config'))task('Designing the dungeon…',async()=>{
      const form=new FormData(event.target),input=Object.fromEntries(form);input.clues=form.has('clues');input.factions=form.has('factions');
      const next=generateDungeon(input);
      history.commit(()=>{history.model=next;});selected=next.rooms[0].id;level=0;
      await refresh({config:true,resetFit:true});setStatus('Dungeon generated. Select a room to explore its key.');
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
    const previous=zoom,oldWidth=stage.offsetWidth,oldMargin=Math.max(0,(viewport.clientWidth-oldWidth)/2);
    const gx=(viewport.scrollLeft+x-oldMargin)/previous,gy=(viewport.scrollTop+y)/previous;
    updateZoom(zoom*Math.exp(-event.deltaY*.0015));const margin=Math.max(0,(viewport.clientWidth-stage.offsetWidth)/2);
    viewport.scrollLeft=gx*zoom-x+margin;viewport.scrollTop=gy*zoom-y;
  },{passive:false});
  let drag;
  listen(viewport,'pointerdown',event=>{if(event.button!==0)return;drag={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,moved:false};viewport.setPointerCapture(event.pointerId);});
  listen(viewport,'pointermove',event=>{if(!drag)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;if(drag.moved){viewport.scrollLeft=drag.left-dx;viewport.scrollTop=drag.top-dy;viewport.classList.add('dragging');}});
  listen(viewport,'pointerup',event=>{if(!drag)return;if(!drag.moved){const rect=canvas.getBoundingClientRect();const room=roomAt(d(),level,(event.clientX-rect.left)/rect.width*canvas.width/28,(event.clientY-rect.top)/rect.height*canvas.height/28);if(room)chooseRoom(room.id).catch(error=>setStatus(error.message,true));}drag=null;viewport.classList.remove('dragging');});
  listen(viewport,'pointercancel',()=>{drag=null;viewport.classList.remove('dragging');});
  listen(root,'keydown',event=>{
    if(['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();task('Restoring version…',actions[event.shiftKey?'redo':'undo']);}
    if(event.key==='Enter'&&event.target.matches('[data-room]'))chooseRoom(event.target.dataset.room);
  });
  const observer=new ResizeObserver(()=>{if(!hasFit&&tab==='map')fit();});observer.observe(viewport);
  await refresh({config:true,resetFit:true});setStatus('Draft saved automatically in this browser. Export JSON to keep a portable copy.');
  return {get model(){return clone(d());},dispose(){disposed=true;controller.abort();observer.disconnect();},async load(model){history.commit(()=>{history.model=clone(model);});selected=model.rooms[0].id;level=0;await refresh({config:true,resetFit:true});}};
}
