import {updateProfile} from '../world/profile.js';
import {editMarket} from '../world/market.js';
import {businessPanel} from './businesses.js';
import {streetOptions} from '../core/roads.js';
import {FLOORS,floorFor,floorSample} from '../illustration/finishes.js';
import {fitOak} from '../content/furniture-library.js';
import {templeSettings,templeStones,palaceStyles} from '../content/grand-finishes.js';
import {chroniclePanel} from './chronicle.js';
import {mountResidents} from './residents.js';
import {factionPanel,peopleAt} from './society.js';
import {writeHistory,storyKey} from '../core/chronicle.js';
import {options as storyOptions} from '../world/town-history.js';
import {traces} from './town-records.js';
import {townBuildings,selectedBuildings,propertyRooms} from '../core/town-sites.js';
import {layoutHint} from '../content/forms.js';
import {fortSettings,fortRoadFields,isFort} from '../core/fort.js';
import {innSettings} from '../core/premises.js';
import {innCuriosities} from '../content/landmarks.js';
import {centres,landmarks,livestock,landscapes,trades,peoples,householdSizes,sizes as townSizes,scaleOf} from '../content/settlement.js';
const dungeonSizes=[[6,'Small'],[12,'Medium'],[24,'Large'],[48,'Huge']];
import {channelSite,riverSite,surfaceRiver} from '../core/rift.js';
import {mapCamera} from './camera.js';
import {mark,rail,library,variations} from './forge.js';
import {itemName} from '../content/item-names.js';
import {forms} from '../content/forms.js';
import {foundryBundle} from '../foundry/bundle.js';
import {lightSummary,keyLighting,roomCoverage} from '../core/lighting.js';
import {terrainView} from './terrain-view.js';
import {heightMap,projectedSurface} from '../core/elevation.js';
import {mapTools} from './map-tools.js';
import {previewDrop,relocateRoom,rotateRoom} from '../core/relocate.js';
import {architecture} from '../content/architecture.js';
import {effects} from '../content/states.js';
import {details} from '../illustration/details-icons.js';
import {SETS,DOORS,setFor,doorFor,symbol,threshold} from '../illustration/symbols.js';
import {planDeletion} from '../core/delete.js';
import {housePlans} from '../core/houses.js';
import {attachLocation,passages,locationName,renameLocation} from '../core/locations.js';
import {drawPassage} from '../illustration/passages.js';
import {designPanel,initDesign,readDesign} from './room-design.js';
import {redesign} from '../core/furnish.js';
import {canBuildAbove} from '../core/storeys.js';
import {addStorey,fortification,applyCondition,editRoom,generateDungeon,DEFAULT_SETTINGS,History,regenerateRoom,regenerateContents} from '../core/generator.js';
import {clone,escapeHTML as h} from '../core/random.js';
import {validateDungeon,importDungeon} from '../core/validation.js';
import {THEMES,CONDITIONS,PALETTES,ASSET_IDS} from '../content/themes.js';
import {drawKeyLayer,roomKeys} from '../illustration/room-keys.js';
import {WALLS,finishFor} from '../illustration/walls.js';
import {wallMaterial} from '../core/site-details.js';
import {renderMap,roomAt,canvasBlob,wallSample} from '../illustration/renderer.js';
import {drawPlant} from '../illustration/plants.js';
import {dragonTypes,dragonAges} from '../content/dragons.js';
import {compactSite,isDen} from '../content/dens.js';
import {coastSides,harbourSizes,entryFields} from '../core/coast.js';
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
  chronicle:glyph('M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15'),
  residents:glyph('M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-5 8-5t8 5v2M17 5q5 3 0 6M19 14q4 1 4 6'),
  businesses:glyph('M3 10v11h18V10M2 10l2-7h16l2 7q-2 4-5 0-2 4-5 0-2 4-5 0-3 4-5 0M9 21v-6h6v6M7 10l1-7M17 10l-1-7M12 3v7'),
  factions:glyph('M12 2 3 5v6q1 7 9 11 8-4 9-11V5zM12 2v20'),
  assets:glyph('M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z')
};
const option=(value,label,current)=>`<option value="${h(value)}" ${value===current?'selected':''}>${h(label)}</option>`;
const select=(name,values,current)=>`<select name="${name}">${Object.entries(values).map(([id,v])=>option(id,v.name??v,current)).join('')}</select>`;
const download=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);};

import {loadDraft,saveDraft} from './drafts.js';

export async function mountEditor(root,{onCompile,initialModel,defaultModel,storageKey='dungeon-architect:standalone:v1'}={}) {
  root.classList.add('da-app');
  const model=initialModel??await loadDraft(storageKey)??defaultModel;
  const history=new History(model??generateDungeon({...DEFAULT_SETTINGS,palette:'parchment'}));
  const inKeyOrder=model=>model.rooms.slice().sort((a,b)=>a.number-b.number);
  let selected=inKeyOrder(history.model)[0].id,level=0,tab='map',gm=true,grid=false,roofs=true,busy=false,disposed=false,renderToken=0,resetCamera=true,mapReady=false;
  const d=()=>history.model;
  let statusTimer;
  const setStatus=(message,error=false)=>{const el=root.querySelector('.da-status');if(el){clearTimeout(statusTimer);el.textContent=message;if(!error)statusTimer=setTimeout(()=>{el.textContent='';},3600);el.classList.toggle('error',error);}};
  const persist=async()=>{if(disposed)return;try{await saveDraft(storageKey,d());}catch{setStatus('Draft could not be saved locally. Export JSON to keep a copy.',true);}};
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
        <div class="df-section-title">Generation</div>
        <label>Location${grouped('theme',THEMES,s.theme)}</label>
        <label>Layout<select name="planForm" aria-describedby="df-layout-note"></select></label>
        <p class="df-layout-note" id="df-layout-note" aria-live="polite"></p>
        <label class="da-keep-shape">Keep shape${select('keepShape',{auto:'Vary with seed',square:'Rectangular',round:'Round',octagon:'Octagonal'},s.keepShape??'auto')}</label>
        <label class="df-temple">Temple setting${select('templeSetting',templeSettings,s.templeSetting??'auto')}</label>
        <label class="df-temple">Temple stone${select('templeStone',templeStones,s.templeStone??'auto')}</label>
        <label class="df-palace">Palace finish${select('palaceStyle',palaceStyles,s.palaceStyle??'auto')}</label>
        <label class="da-fort-setting">Terrain${select('fortSetting',fortSettings,s.fortSetting??'auto')}</label>
        <div class="da-fort-roads"></div>
        <div class="da-row df-dragon"><label>Dragon type${select('dragonType',dragonTypes,s.dragonType??'auto')}</label>
        <label>Dragon age${select('dragonAge',dragonAges,s.dragonAge??'adult')}</label></div>
        <label class="da-inn-setting">Inn setting${select('innSetting',innSettings,s.innSetting??'fields')}</label>
        <label class="da-inn-setting">Inn curiosity${select('curiosity',{auto:'Vary with seed',...innCuriosities},s.curiosity??'auto')}</label>
        <div class="da-sizes">${dungeonSizes.map(([n,label])=>`<button type="button" data-count="${n}" aria-pressed="${s.rooms===n}"><b>${n}</b>${label}</button>`).join('')}</div>
        <div class="da-row"><label><span class="da-ground-count">Rooms</span><input name="rooms" type="number" required min="5" max="150" value="${s.floorPlan==='stacked'||compactSite(s.theme)?s.rooms:Math.max(s.rooms,5*s.levels)}"></label>
        <label><span class="da-height-label">Floors</span>${select('levels',{'1':'1','2':'2','3':'3'},String(s.levels))}</label></div>
        <p class="da-size-hint"></p>
        <div class="da-town">
        <details><summary>Town life</summary>
        <label>Environment${select('landscape',landscapes,s.landscape??'fields')}</label>
        <label>Livelihood${select('trade',trades,s.trade??'market')}</label>
        <label>Residents${select('people',peoples,s.people??'mixed')}</label>
        <label>Household size${select('familySize',householdSizes,s.familySize??'auto')}</label>
        <label>House rooms (ground floor)${select('housePlan',housePlans,s.housePlan??'mixed')}</label>
        <p>Extra rooms belong to the existing household and add no residents. Extra rooms depend on available space and clear doorways.</p>
        <label>Village centre${select('townCenter',centres,s.townCenter??'auto')}</label>
        <label>Livestock${select('livestock',livestock,s.livestock??'auto')}</label>
        </details>
        <details class="da-street-options"><summary>Streets &amp; plots</summary>
        <p>Street plan overrides the layout preset. Riverside adds water and Fortified adds walls when those settings are automatic.</p>
        ${Object.entries(streetOptions).map(([key,[label,choices]])=>`<label>${label}${select(key,choices,s[key]??Object.keys(choices)[0])}</label>`).join('')}
        </details>
        <details><summary>Town buildings <span class="df-count"></span></summary>
        <p>Civic buildings favour the market square. A full inn replaces the coaching inn.</p>
        ${townBuildings.slice().sort((a,b)=>THEMES[a].name.localeCompare(THEMES[b].name)).map(id=>`
          <div class="df-property">
            <label class="da-check"><input type="checkbox" name="townSites" value="${id}" ${selectedBuildings(s.townSites).includes(id)?'checked':''}>${h(THEMES[id].name)}</label>
            <input type="number" aria-label="${h(THEMES[id].name)} rooms" name="rooms-${id}" required min="${id==='tower'?12:5}" max="150" value="${h(s.townRooms?.[id]??propertyRooms(id))}">
          </div>
          ${id==='civic'?`<label>Civic layout${select('civicLayout',{auto:'Vary with seed',...Object.fromEntries(forms.civic.map(([name])=>[name,name]))},s.civicLayout??'auto')}</label>`:''}
          ${id==='castle'?`<label class="df-castle-walls">Castle walls${select('castleWalls',{nested:'Separate inner wall',shared:'Share the town wall',town:'Town defenses only'},s.castleWalls??'nested')}<small></small></label>`:''}`).join('')}
        <p class="df-property-note" aria-live="polite"></p>
        </details>
        </div>
        <details><summary>Floors & entrances</summary>
        <label class="da-floor-plan">Floor layout${select('floorPlan',{independent:'Separate dungeon levels',stacked:'Stack building floors'},s.floorPlan??'independent')}</label>
        <label class="da-outbuilding-floors">Outbuildings${select('outbuildingFloors',{1:'Ground floor only',2:'Two storeys',3:'Three storeys'},String(s.outbuildingFloors??1))}</label>
        <label class="df-stair">Stair shape${select('stairStyle',{auto:'By location',straight:'Straight',spiral:'Spiral'},s.stairStyle??'auto')}</label>
        <label class="df-stair">Stair size${select('stairSize',{compact:'Compact',standard:'Standard',large:'Large',grand:'Grand'},s.stairSize??'standard')}</label>
        <label>Surface entrances${select('entrances',{'1':'1 entrance','2':'2 entrances','3':'3 entrances'},String(s.entrances))}</label>
        ${entryFields.map((field,i)=>`<label class="df-entry-side">${['Main approach','Second approach','Third approach'][i]}${select(field,{auto:'Automatic',north:'From north',east:'From east',south:'From south',west:'From west'},s[field]??'auto')}</label>`).join('')}
        <small class="df-water-entry">The main entrance follows the coast side under Water & crossings.</small>
        <label>Main entrance width${select('entranceStyle',{auto:'By location',narrow:'Narrow (1 square)',open:'Open (3 squares)',grand:'Grand (5 squares)'},s.entranceStyle??'auto')}</label>
        <label class="da-defences">Outer wall${select('defences',{auto:'Match site',open:'No wall',curtain:'Stone curtain & round towers',palisade:'Palisade & timber platforms'},s.defences??'auto')}</label>
        <p class="da-site-hint"></p>
        </details>
        <details><summary>Rooms & routes</summary>
        <label>Room size${select('space',{tight:'Small chambers',varied:'Mixed sizes',open:'Large chambers'},s.space??'varied')}</label>
        <label class="da-shape">Room shape <output></output><input type="range" name="roundness" min="0" max="100" step="5" value="${s.roundness??50}"><span>Square corners <span>Rounded</span></span></label>
        <label>Route layout${select('complexity',{simple:'Branching paths',branching:'Connected loops',labyrinth:'Labyrinth'},s.complexity)}</label>
        <p class="df-route-note"></p>
        <label>Corridors${select('passages',{direct:'Straight runs and corners',mixed:'Follow the dungeon type',winding:'Winding passages'},s.passages??'mixed')}</label>
        ${check('secrets','Allow secret passages')}${check('locks','Allow locked shortcuts')}
        </details>
        <details><summary>Water & crossings</summary>
        <label class="da-river">Waterfront${select('river',{auto:'Vary with seed',on:'River · vary course',outside:'River along the approach',through:'River through the site',coast:'Coast · fishing harbour',shore:'Coast · open beach',off:'None'},s.river??'auto')}</label>
        <label class="df-coast-side">Coast side${select('coastSide',coastSides,s.coastSide??'auto')}</label>
        <label class="df-harbour-size">Harbour size${select('harbourSize',harbourSizes,s.harbourSize??'small')}</label>
        <label class='df-span'>Crossings${select('bridgeStyle',{walled:'Standard bridge',open:'Open-sided bridge',none:'No bridge — open banks'},s.bridgeStyle??'walled')}</label>
        <label class="df-crossing">Bridge width${select('bridgeWidth',{auto:'By route',1:'1 square',2:'2 squares',3:'3 squares',4:'4 squares',5:'5 squares'},String(s.bridgeWidth??'auto'))}</label>
        <label class="df-crossing">Bridge material${select('bridgeMaterial',{auto:'By location',wood:'Timber',stone:'Stone',natural:'Natural rock'},s.bridgeMaterial??'auto')}</label>
        </details>
        <details><summary>Condition & furnishings</summary>
        <label>Current condition${grouped('condition',CONDITIONS,s.condition)}</label>
        <div class="da-trace"><canvas width="112" height="112" aria-hidden="true"></canvas><p class="da-condition-hint"></p></div>
        <button type="button" data-action="condition" hidden>Apply condition to this map</button>
        <label>Furnishing density <output class="df-density"></output><input name="density" type="range" min="10" max="100" step="5" value="${s.density}"></label>
        </details>
        <details><summary>GM notes</summary>
        ${check('clues','Include clues to a mystery')}${check('factions','Include rival factions')}
        <label>Founders in the chronicle${select('culture',{Dwarven:'Dwarven',Human:'Human',Elven:'Elven',Unknown:'Unknown'},s.culture)}</label>
        </details>
      </div>
      <div class="da-generate">
        <div class="df-seed"><label>Seed<input name="seed" maxlength="120" value="${h(s.seed)}" spellcheck="false" aria-label="Map seed"></label>
          <button type="button" data-seed-lock aria-label="Keep this seed" title="Keep this seed when generating">${icon.lock}</button>
          <button type="button" data-copy-seed aria-label="Copy seed" title="Copy seed">${mark('copy')}</button></div>
        <button type="button" data-action="new-seed" class="da-primary">${icon.generate}<span>Generate</span></button>
        <button type="submit" class="da-repeat" hidden>Build from seed</button>
      </div>
    </form>`;
  };
  function updateSettings(){
    const f=root.querySelector('.da-config');
    const site=THEMES[f.elements.theme.value],state=CONDITIONS[f.elements.condition.value];
    const town=f.elements.theme.value==='settlement',tower=f.elements.theme.value==='tower';
    if(f.dataset.site!==f.elements.theme.value){
      if(f.dataset.site&&(town||f.dataset.site==='settlement')){
        f.elements.rooms.value=town?32:12;
        f.elements.levels.value=town?3:1;
        f.elements.floorPlan.value=town?'stacked':'independent';
        f.elements.defences.value='auto';
        if(town)f.elements.condition.value='maintained';
      }
      if(f.dataset.site&&isDen(f.elements.theme.value)&&!isDen(f.dataset.site)){
        f.elements.rooms.value=7;f.elements.levels.value=1;f.elements.entrances.value=1;
      }
      if(f.dataset.site&&f.elements.theme.value==='civic'){
        f.elements.rooms.value=7;f.elements.levels.value=1;
        f.elements.condition.value='maintained';f.elements.entrances.value=1;
      }
      if(tower){
        f.elements.rooms.value=Math.max(12,Number(f.elements.rooms.value));
      }else if(f.dataset.site==='tower'&&!town)f.elements.levels.value=1;
      f.elements.rooms.min=tower?12:compactSite(f.elements.theme.value)?1:5;
      for(const opt of f.elements.levels.options)opt.disabled=tower&&opt.value!=='3';
      f.querySelector('.da-town').hidden=!town;
      const fort=isFort({theme:f.elements.theme.value});
      f.querySelector('.da-fort-setting').hidden=!fort;
      const options=f.querySelector('.da-fort-roads');
      options.hidden=!fort;
      const destination=fort?options:f.querySelector('.da-street-options');
      for(const key of fortRoadFields){
        const label=f.elements[key].closest('label');
        if(label.parentElement!==destination)destination.append(label);
      }
      const inn=f.elements.theme.value==='inn';
      f.querySelector('.df-dragon').hidden=f.elements.theme.value!=='dragon';
      for(const field of f.querySelectorAll('.da-inn-setting'))field.hidden=!inn;
      for(const theme of ['temple','palace'])for(const field of f.querySelectorAll('.df-'+theme))field.hidden=f.elements.theme.value!==theme;
      if(f.dataset.site&&inn&&d().settings.theme!=='inn')f.elements.levels.value=Number(f.elements.rooms.value)>=10?2:1;
      const open=f.elements.defences.querySelector('[value=open]');
      open.disabled=open.hidden=!town;
      f.querySelectorAll('[data-count]').forEach((button,i)=>{
        const [n,label]=(town?townSizes:isDen(f.elements.theme.value)?[[1,'Lair'],[3,'Small'],[7,'Medium'],[15,'Large']]:tower?[[12,'Small'],[21,'Medium'],[30,'Large'],[48,'Huge']]:dungeonSizes)[i];
        button.dataset.count=n;
        button.innerHTML='<b>'+n+'</b>'+label;
      });
      f.dataset.site=f.elements.theme.value;
      const theme=f.elements.theme.value;
      const current=theme===d().settings.theme?d().settings.planForm:'auto';
      f.elements.planForm.innerHTML=option('auto','Vary with seed',current)+
        forms[theme].map(([title])=>option(title,title,current)).join('');
      browser.refresh();
    }
    const wall=fortification(f.elements.theme.value,f.elements.defences.value,Number(f.elements.rooms.value));
    f.querySelector('.da-defences').hidden=!wall;
    f.querySelector('.da-river').hidden=!riverSite(f.elements.theme.value);
    const siteTheme=f.elements.theme.value;
    const coastal=['coast','shore'];
    for(const op of f.elements.river.options)if(coastal.includes(op.value))op.hidden=siteTheme!=='settlement';
    if(siteTheme!=='settlement'&&coastal.includes(f.elements.river.value))f.elements.river.value='auto';
    const hasRiver=riverSite(siteTheme)&&!['off',...coastal].includes(f.elements.river.value);
    const onCoast=coastal.includes(f.elements.river.value);
    f.querySelector('.df-coast-side').hidden=!onCoast;
    f.querySelector('.df-water-entry').hidden=!onCoast;
    const single=compactSite(f.elements.theme.value)&&f.elements.rooms.valueAsNumber<5;
    if(single){f.elements.entrances.value='1';f.elements.levels.value='1';}
    for(const option of f.elements.entrances.options)option.disabled=single&&option.value!=='1';
    const taken=new Set(onCoast?[f.elements.coastSide.value]:[]);
    for(const [i,key] of entryFields.entries()){
      const field=f.elements[key];
      field.disabled=field.closest('label').hidden=i>=Number(f.elements.entrances.value)||i===0&&onCoast;
      if(field.disabled)continue;
      for(const option of field.options)option.disabled=option.value!=='auto'&&taken.has(option.value);
      if(taken.has(field.value))field.value='auto';
      taken.add(field.value);
    }
    f.querySelector('.df-harbour-size').hidden=f.elements.river.value!=='coast';
    f.querySelector('.df-span').hidden=!hasRiver&&(!channelSite(siteTheme)||siteTheme==='caves');
    for(const el of f.querySelectorAll('.df-crossing'))el.hidden=!hasRiver||f.elements.bridgeStyle.value==='none';
    const river=f.elements.river;
    const surface=surfaceRiver(f.elements.theme.value);
    for(const op of river.options)if(['outside','through'].includes(op.value))op.hidden=!surface;
    if(!surface&&['outside','through'].includes(river.value))river.value='on';
    river.querySelector('[value=on]').textContent=surface?'River · vary course':'Always';
    const siteHint=architecture(f.elements.theme.value).description;
    f.querySelector('.da-site-hint').textContent=wall
      ?(wall==='curtain'?'Stone curtain':'Timber palisade')+(f.elements.theme.value==='castle'?' around a bailey and keep.':' around detached buildings.')
      :siteHint;
    const plan=f.elements.planForm.value==='auto'&&f.elements.theme.value===d().settings.theme?d().levels[0].planForm:f.elements.planForm.value;
    f.querySelector('.da-keep-shape').hidden=f.elements.theme.value!=='castle'||!['auto','Great keep','Concentric castle'].includes(f.elements.planForm.value);
    if(f.elements.theme.value==='castle'){
      if(plan==='Great keep')f.querySelector('.da-site-hint').textContent='A stone keep with individually editable chambers around a shared gallery.';
      if(plan==='Concentric castle')f.querySelector('.da-site-hint').textContent='A second curtain guards the keep. Gates follow the roads through both wards.';
    }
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
      symbol(ctx,motif,'atlas',{floor:'#222325',ink:'#ebd5a6',faint:'#575148'});
      ctx.restore();token.dataset.motif=motif;
    }
    f.querySelector('[data-action="condition"]').hidden=f.elements.theme.value!==d().settings.theme||f.elements.condition.value===d().settings.condition;
    f.elements.culture.closest('label').hidden=town||!!site.natural;
    for(const name of ['locks','secrets'])f.elements[name].closest('label').hidden=town;
    const rounded=Number(f.elements.roundness.value);
    f.querySelector('.da-shape output').textContent=rounded===0?'Rectangular':site.natural?'Natural':rounded===100?'Rounded':rounded===50?'By purpose':rounded<50?'Mostly angular':'Mostly rounded';
    f.querySelector('.da-shape>span span').textContent=site.natural?'Irregular':'Rounded';
    if(tower)f.elements.levels.value='3';
    const n=f.elements.rooms.valueAsNumber,levels=Number(f.elements.levels.value);
    for(const el of f.querySelectorAll('.df-stair'))el.hidden=levels===1&&!town;
    const abbey=f.elements.theme.value==='monastery';
    const stacked=town||(wall||abbey)&&f.elements.floorPlan.value==='stacked';
    f.querySelector('.da-floor-plan').hidden=town||(!wall&&!abbey);
    f.querySelector('.da-outbuilding-floors').hidden=town||abbey||!stacked||levels===1;
    const height=f.elements.outbuildingFloors;
    for(const opt of height.options)opt.disabled=Number(opt.value)>levels;
    if(Number(height.value)>levels)height.value=String(levels);
    f.querySelector('.da-ground-count').textContent=town?'Plots':stacked?'Ground rooms':'Rooms';
    f.querySelector('.da-height-label').textContent=town?'Max floors':'Floors';
    f.elements.rooms.max=town?72:stacked?Math.floor(150/levels):150;
    const little=compactSite(f.elements.theme.value)&&levels===1;
    const small=n<(tower?12:little?1:stacked?5:5*levels);
    f.elements.rooms.setCustomValidity(small?'Choose at least '+5*levels+' rooms for '+levels+' floors.':'');
    for(const b of f.querySelectorAll('[data-count]'))b.setAttribute('aria-pressed',Number(b.dataset.count)===n);
    const hint=f.querySelector('.da-size-hint');
    hint.classList.toggle('error',small);
    hint.textContent=small?'Choose at least '+5*levels+' rooms or fewer floors.':Number.isInteger(n)?Array.from({length:levels},(_,i)=>Math.floor(n/levels)+Number(i<n%levels)).join(' + ')+' rooms across '+levels+(levels===1?' floor':' floors'):'Enter a whole number from 5 to 150.';
    if(little&&n>0&&n<5)hint.textContent=isDen(f.elements.theme.value)?'Compact den · one entrance and '+n+(n===1?' chamber.':' chambers.'):'Compact cellar · one entrance and '+n+(n===1?' storage room.':' rooms.');
    if(stacked){
      hint.classList.toggle('error',small||n>Number(f.elements.rooms.max));
      hint.textContent=small||n>Number(f.elements.rooms.max)?'Choose 5 to '+f.elements.rooms.max+' ground rooms.':
        abbey?'Upper wings follow the covered walks around an open cloister.':'The main building rises '+levels+(levels===1?' storey.':' storeys.')+' Upper rooms follow the footprint below. Add individual floors from the room key.';
      f.elements.rooms.setCustomValidity('');
    }
    if(town){
      const defence={open:'Open boundaries',curtain:'Stone curtain and towers',palisade:'Timber palisade'}[wall];
      f.querySelector('.da-site-hint').textContent=scaleOf(n)+' / '+defence+'. Each plot is a building, working yard or public space.';
    }
    if(f.elements.theme.value==='inn'){
      f.querySelector('.da-site-hint').textContent=levels>1?'Public rooms downstairs. A gallery leads to guest chambers above.':'Add a second floor for a separate lodging gallery.';
    }
    if(tower){
      f.elements.rooms.setCustomValidity(small?'Choose at least 12 rooms for the three storeys.':'');
      hint.textContent=small?'Choose at least 12 rooms.':hint.textContent;
      const layout=f.elements.planForm.value;
      f.querySelector('.da-site-hint').textContent=({
        'Solitary spire':'All chambers share the central tower. Rivers pass outside.',
        'Bridge of wonders':'A projecting east hall can span a river on larger plans.',
        'Twin wings':'North and south bays extend the main building as it grows.'
      }[layout]??'Three storeys with a shared stair. The seed chooses a solitary spire or projecting wings.');
    }
    const layout=f.elements.planForm;
    for(const opt of layout.options)opt.title=layoutHint(siteTheme,opt.value);
    layout.title=layout.selectedOptions[0].title;
    f.querySelector('.df-layout-note').textContent=layout.title;
    f.elements.complexity.title=routeHints[f.elements.complexity.value];
    f.querySelector('.df-route-note').textContent=f.elements.complexity.title;
    const fixed=['inn','cellars','civic'].includes(siteTheme)||tower;
    f.elements.complexity.closest('label').hidden=fixed;
    f.querySelector('.df-route-note').hidden=fixed;
    f.elements.river.closest('details').hidden=f.elements.river.closest('label').hidden&&f.querySelector('.df-span').hidden;
    const picked=Array.from(f.querySelectorAll('[name=townSites]:checked'),el=>el.value);
    f.querySelector('.df-count').textContent=picked.length||'';
    for(const id of townBuildings){
      const count=f.elements.namedItem('rooms-'+id);
      count.disabled=count.hidden=!town||!picked.includes(id);
    }
    f.elements.civicLayout.closest('label').hidden=!picked.includes('civic');
    const castle=f.elements.castleWalls,field=castle.closest('label');
    field.hidden=!picked.includes('castle');
    field.querySelector('small').textContent=castle.value==='shared'?
      (wall==='open'?'No outer wall. The castle gets a separate wall.':'The castle uses the town perimeter on one side.'):
      castle.value==='nested'?'A stone curtain surrounds the castle grounds.':'No separate castle wall.';
    const total=picked.reduce((n,id)=>n+Number(f.elements.namedItem('rooms-'+id).value),0);
    if(town&&n+total>150){
      hint.textContent='Remove '+(n+total-150)+' rooms or plots to fit the 150-room limit.';
      hint.classList.add('error');f.elements.rooms.setCustomValidity(hint.textContent);
    }
    f.querySelector('.df-property-note').textContent=total?'Adds '+total+' rooms across '+picked.length+(picked.length===1?' building.':' buildings.')+(picked.includes('tower')?' The tower always has three floors.':''):'No extra buildings selected.';
    f.elements.floorPlan.title='Stacked floors follow the footprint below. Separate levels get independent room layouts.';

    browser.sync();
  }

  root.innerHTML=`
    <header class="da-header"><div class="da-brand"><img src="${new URL('../../assets/icon.svg',import.meta.url).href}" alt=""><div>Delve Forge</div></div>
    <nav class="da-tabs" aria-label="Workflow">
      <button data-tab="map" data-work="generate">${icon.generate}Generate</button>
      <button data-work="info">${icon.chronicle}Info</button>
      <button data-work="edit">${mark('edit')}Edit</button>
      <button data-work="style">${mark('style')}Styles</button>
    </nav>
    <div class="da-header-actions"><button data-action="undo" title="Undo (Ctrl+Z)" aria-label="Undo">${icon.undo}</button><button data-action="redo" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">${icon.redo}</button><span class="da-divider"></span><button data-action="import">${icon.open} Open</button><button data-action="save">${icon.save} Save</button>${onCompile?'<button data-action="compile" class="da-primary">Create scenes</button>':''}
      <details class="da-export"><summary>${icon.export} Export ${icon.down}</summary><div>
        <button data-action="export-foundry">Foundry VTT 14 &middot; ZIP</button>
        <button data-action="export-player">Player map · PNG</button>
        <button data-action="export-gm">GM map · PNG</button>
        <button data-action="export-player-webp">Player map · WebP</button>
        <button data-action="export-gm-webp">GM map · WebP</button>
        <button data-action="export-key">Room key · HTML</button>
      </div></details></div></header><div class="da-workspace">
    ${rail(icon)}
    <aside class="da-left">
    <div class="da-switch"><h2 class="df-inspector-title">Refine</h2><button class="da-toggle-side" aria-label="Close sidebar">${mark('close')}</button></div><div class="da-config-wrap"></div>
    <div class="da-room-index" hidden><input type="search" class="da-search" placeholder="Find a room or number" aria-label="Search rooms"><div class="da-eyebrow">Room index <span class="da-room-count"></span></div><div class="da-room-list"></div><p class="da-no-rooms" hidden>No matching rooms.</p></div><div class="da-edit-bar" hidden></div><div class="da-inspector" hidden></div>
      <div class="df-style" hidden><h2>Map finish</h2><div class="df-finishes">${Object.entries(PALETTES).map(([id,p])=>`<button data-finish="${id}" style="--sheet:${p.paper};--border:${p.ink};--tile:${p.floor}"><span></span>${p.name}</button>`).join('')}</div>
      <h3>Illustration</h3>
      <label>Symbol set${select('symbols',SETS,setFor(d().settings))}</label>
      <label>Floors${select('floors',FLOORS,floorFor(d().settings))}</label>
      <label>Walls${select('walls',WALLS,finishFor(d().settings))}</label>
      <canvas class="df-wall-sample" aria-label="Wall sample" width="540" height="88" style="display:block;width:100%;border-radius:4px;margin:0 0 12px"></canvas>
      <label>Doors${select('doors',{match:'Match set',...DOORS},d().settings.doorStyle??'match')}</label>
      <button data-tab="assets">${icon.assets} Symbol catalogue</button>
      <button data-action="artwork">Re-ink details</button></div></aside>
    <section class="da-center">
    <div class="df-compact"><button data-drawer="browse">${mark('locations')} Browse</button><button data-drawer="refine">${mark('settings')} Refine</button></div>
    <div class="da-map-heading"><button class="da-collapse" aria-label="Toggle sidebar" title="Toggle sidebar">${icon.panel}</button><div><div class="da-eyebrow da-floor-title"></div><h1><button type="button" class="df-name" data-action="rename-location" title="Rename location"><span></span>${glyph('M4 16v4h4L21 7l-4-4zM14 6l4 4')}</button></h1><span class="da-validation"></span></div>
<div class="da-compass" aria-hidden="true"></div></div>
    <div class="da-map-panel"><div class="da-map-viewport" tabindex="0" aria-label="Dungeon map. Drag to pan. Use the wheel or plus and minus to zoom. Press 0 to fit."><div class="da-map-stage"><canvas class="da-map" aria-label="Generated dungeon"></canvas><svg class="da-edit-layer" aria-hidden="true" hidden></svg><svg class="da-ghost" aria-hidden="true" hidden></svg></div></div>
    <div class="da-map-caption">    <div class="da-view-tools"><select class="da-paper" aria-label="Map style">${Object.entries(PALETTES).map(([id,v])=>option(id,v.name,d().settings.palette)).join('')}</select><select class="da-floor-select" aria-label="Floor"></select><button data-action="gm" class="active" aria-pressed="true">${icon.chronicle} GM key</button><button data-action="roofs" hidden aria-pressed="true" title="Toggle rooftops. Editing tools show interiors.">Roofs</button><button data-action="grid" aria-pressed="false">${icon.grid} Grid</button></div><span class="da-scale">5 ft / square</span><div class="da-tools" role="group" aria-label="Edit map"><button data-action="pan" class="active" aria-pressed="true" title="Pan the map. Hold Shift or use the middle mouse button in any tool.">${glyph('M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7q0 7-7 7-4 0-7-5l-2-4q0-3 4 0z')} Pan</button><button data-action="move" aria-pressed="false" aria-label="Move rooms" title="Drag a room to move it. Touch another room to join. Hold Shift to pan.">${glyph('M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4')} Rooms</button><button data-action="paths" aria-pressed="false" title="Reroute paths and toggle doors">${glyph('M6 5h9a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h9M4 3h4v4H4zM17 17h4v4h-4z')} Paths</button><button data-action="items" aria-pressed="false" title="Move and rotate furnishings">${glyph('M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10')} Items</button><button data-action="lights" aria-pressed="false" title="Place and customize lights">${glyph('M9 18h6M10 21h4M9 15c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8z')} Lights</button><button data-action="elevation" aria-pressed="false" title="Draw raised areas or depressions">${glyph('M2 18l7-13 4 7 3-5 6 11zM6 11l3 2 3-2M3 21h18')} Elevation</button></div><div class="da-zoom"><button data-action="zoom-out"  aria-label="Zoom out">&minus;</button><button data-action="fit" title="Fit map" aria-label="Fit map">${icon.fit}</button><output class="da-percent"></output><button data-action="zoom-in" aria-label="Zoom in">+</button></div></div></div>
    <div class="df-tray"><div class="df-tray-title"><button data-fold aria-expanded="true">${icon.down} Variations <output>0</output></button><button data-add title="Generate a new seed using the selected settings">+ Add variation</button></div><div class="df-strip" aria-label="Recent variations in this session"></div></div>
    <div class="da-extra-panel" hidden></div><div class="da-status" role="status" aria-live="polite"></div></section></div><input class="da-file-input" type="file" accept=".json,application/json" hidden>`;

  const paper=root.querySelector('.da-paper');
  const controller=new AbortController(),listen=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal:controller.signal});
  const menu=root.querySelector('.da-export');
  listen(root,'click',event=>{if(!event.target.closest('.da-export summary'))menu.open=false;});
  listen(root,'keydown',event=>{if(event.key==='Escape')menu.open=false;});
  const sidebar=root.querySelector('.da-left');
  const browser=library(root,listen,updateSettings,setStatus,storageKey);
  const tray=variations(root,listen,next=>task('Restoring variation',async()=>{
    history.commit(()=>{history.model=next;});level=0;selected=inKeyOrder(next)[0].id;
    await refresh({config:true,resetFit:true});
  }));
  root.dataset.work='generate';
  root.querySelector('.da-room-index').hidden=true;
  root.querySelector('.df-library').after(root.querySelector('.da-room-index'));
  const palette=root.querySelector('.da-tools');
  const caption=root.querySelector('.da-map-caption');
  const help=document.createElement('div');
  help.className='df-tool-help';
  const hints={
    pan:'Drag to pan. Select a room to read its key.',
    move:'Select a room to reshape it. Drag to move or overlap to preview a join.',
    paths:'Drag to add bends. Drop ends on walls or paths. Alt-drag between paths for a shortcut.',
    items:'Drag empty floor to select. Ctrl/Cmd-click toggles items. Shift-drag pans. Esc clears.',
    elevation:'Draw an outline, then set its height. Hold Shift to pan.',
    lights:'Select a light to adjust its range or drag to move it.'
  };
  help.textContent=hints.pan;
  root.dataset.tool='pan';
  const overlay=document.createElement('div');
  overlay.className='df-map-overlay';
  overlay.append(root.querySelector('.df-compact'),root.querySelector('.da-map-heading'),palette,help);
  root.querySelector('.da-map-viewport').before(overlay);
  const join=document.createElement('dialog');
  join.className='df-join';
  join.setAttribute('aria-label','Join rooms');
  join.innerHTML='<h2>Join rooms?</h2><p></p><div><button autofocus>Cancel</button><button class="da-primary" data-join>Join rooms</button></div>';
  root.append(join);
  join.querySelector('button').onclick=()=>join.close('cancel');
  join.querySelector('[data-join]').onclick=()=>join.close('join');
  const deletion=document.createElement('dialog');
  deletion.className='df-join df-delete-dialog';
  deletion.setAttribute('aria-label','Confirm deletion');
  deletion.innerHTML='<h2></h2><p></p><div><button autofocus>Cancel</button><button class="df-delete" data-confirm-delete>Delete</button></div>';
  root.append(deletion);
  async function reviewHistory(mode,settings){
    const next=structuredClone(d()),town=next.settings.theme==='settlement';
    if(settings){
      const before=storyOptions(next.settings.chronicle);
      const rebuild=['depth','age','turbulence','magic','politics','continuity','events','regional','stories','region']
        .some(k=>settings[k]!==before[k]);
      next.settings.chronicle=settings;
      mode=rebuild||!next.world.chronicle||next.storyKey!==storyKey(next)?false:true;
    }
    writeHistory(next,mode);
    if(town){
      const modal=document.createElement('dialog');
      modal.className='df-join df-delete-dialog';
      const events=next.world.chronicle.events,leads=next.history.filter(e=>e.section==='rumours');
      const changes=mode===true?'The timeline, people and underlying facts stay fixed.':
        'This replaces the timeline, current affairs and rumours. It refreshes household and faction records from the map.';
      modal.innerHTML=`<h2>${mode===true?'Replace rumours?':'Update settlement history?'}</h2>
        <p>${changes} Room locks, map edits, business ledgers and profile overrides stay intact.</p>
        <p>${events.length} events · ${leads.length} rumours · ${next.world.chronicle.arcs.length} storylines</p>
        <p>${h(mode===true?leads[0]?.event||'':events[0].text)}</p>
        <div><button autofocus>Cancel</button><button class="da-primary">Apply changes</button></div>`;
      root.append(modal);
      const ok=await new Promise(resolve=>{
        modal.onclose=()=>resolve(modal.returnValue==='apply');
        modal.querySelector('button').onclick=()=>modal.close();
        modal.querySelector('.da-primary').onclick=()=>modal.close('apply');
        modal.showModal();
      });
      modal.remove();
      if(!ok)return;
    }
    history.commit(()=>{history.model=next;});
    storySection=mode===true?'rumours':'timeline';
    await refresh();setStatus(mode===true?'Rumours updated.':'History updated from the current map.');
  }
  deletion.querySelector('button').onclick=()=>deletion.close();
  function requestDeletion(type,id){
    if(!id||deletion.open||join.open||drag)return;
    const original=d();
    const {next,label,notes}=planDeletion(original,type,id);
    deletion.querySelector('h2').textContent='Delete '+label+'?';
    deletion.querySelector('p').textContent=[...notes,'Undo restores this change.'].join(' ');
    const confirm=deletion.querySelector('[data-confirm-delete]');
    confirm.textContent='Delete '+label;
    confirm.onclick=()=>{
      deletion.close();
      if(original!==d()||busy)return;
      task('Removing '+label,async()=>{
        history.commit(()=>{history.model=next;});
        level=Math.min(level,next.levels.length-1);
        if(!next.rooms.some(r=>r.id===selected&&r.level===level))
          selected=inKeyOrder(next).find(r=>r.level===level).id;
        await refresh({config:true});
        setStatus('Deleted '+label+'. Undo to restore.');
      });
    };
    deletion.showModal();
  }
  const roomIndex=root.querySelector('.da-room-index');
  const objectIndex=document.createElement('section');
  objectIndex.className='df-objects';
  objectIndex.hidden=true;
  objectIndex.innerHTML='<input type="search" aria-label="Filter map objects"><div class="da-eyebrow"></div><div class="df-object-list"></div>';
  roomIndex.prepend(objectIndex);
  const refine=root.querySelector('[data-drawer=refine]');
  const preview=root.querySelector('.df-style');
  let infoSection='chronicle',storySection='timeline';
  const businessState={};
  function syncWork(){
    if(['chronicle','residents','businesses','factions'].includes(tab)){
      infoSection=tab;
      root.dataset.work='info';
    }else if(root.dataset.work==='info')root.dataset.work='generate';
    for(const b of root.querySelectorAll('.df-rail [data-tab]')){
      b.classList.toggle('active',b.dataset.tab===tab);
      b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
    }
    for(const b of root.querySelectorAll('[data-work]')){
      const active=b.dataset.work===root.dataset.work;
      b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
    }
    for(const b of preview.querySelectorAll('[data-finish]'))b.setAttribute('aria-pressed',String(b.dataset.finish===d().settings.palette));
    preview.querySelector('[name=symbols]').value=setFor(d().settings);
    const wall=finishFor(d().settings);
    preview.querySelector('[name=floors]').value=floorFor(d().settings);
    preview.querySelector('[name=walls]').value=wall;
    const matched=wallMaterial(d(),level,architecture(d().settings.theme).wall);
    wallSample(preview.querySelector('.df-wall-sample').getContext('2d'),wall==='match'?matched:wall,PALETTES[d().settings.palette]);
    preview.querySelector('[name=doors]').value=d().settings.doorStyle??'match';
    root.dataset.tab=tab;
    refine.lastChild.textContent=root.dataset.work==='edit'?' Inspector':root.dataset.work==='style'?' Finish':' Refine';
  }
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
  function updateInspectorTitle(){
    const tool={items:'Item',paths:'Path',lights:'Light',elevation:'Elevation'}[root.dataset.tool]??'Room';
    sidebar.querySelector('.df-inspector-title').textContent=
      root.dataset.work==='edit'?tool+' Inspector':root.dataset.work==='style'?'Finish':'Refine';
  }
  function showSide(name,drawer=true){
    const editing=name==='rooms'||name==='key';
    root.dataset.work=editing?'edit':name==='style'?'style':'generate';
    root.querySelector('.da-room-index').hidden=!editing;
    sidebar.querySelector('.da-config-wrap').hidden=name!=='design';
    sidebar.querySelector('.da-inspector').hidden=!editing||!!tools.mode;
    preview.hidden=name!=='style';
    updateInspectorTitle();
    if(!editing&&(moving||tools.mode))switchTool('pan');
    sidebar.scrollTop=0;
    root.classList.remove('da-collapsed','df-browse','da-side-open');
    if(drawer)root.classList.add(name==='rooms'?'df-browse':'da-side-open');
    if(name==='rooms'&&drawer)(tools.mode?objectIndex.querySelector('input'):search).focus();
    syncWork();
  }
  function mapMode(name,drawer=false){
    tab='map';extras();showSide(name,drawer);
    for(const b of root.querySelectorAll('[data-tab]'))b.classList.toggle('active',b.dataset.tab==='map');
    syncWork();requestAnimationFrame(resizeMap);
  }
  const canvas=root.querySelector('.da-map'),viewport=root.querySelector('.da-map-viewport'),stage=root.querySelector('.da-map-stage');
  let plantItems=[];
  const canopy=document.createElement('div');
  canopy.className='df-canopy';canopy.setAttribute('aria-hidden','true');
  canvas.after(canopy);
  function windLayer(items,floor){
    canopy.replaceChildren();
    const palette=PALETTES[d().settings.palette]??PALETTES.parchment;
    for(const a of items){
      const leaf=document.createElement('canvas');
      leaf.width=leaf.height=Math.min(384,Math.ceil(Math.max(a.width,a.depth)*86));
      const ctx=leaf.getContext('2d');
      ctx.translate(leaf.width/2,leaf.height/2);ctx.scale(leaf.width/1.25,leaf.height/1.25);
      drawPlant(ctx,a.type,palette,a.variant,setFor(d().settings),a.id);
      const x=100/(floor.width+4),y=100/(floor.height+4);
      Object.assign(leaf.style,{left:(a.x+2)*x+'%',top:(a.y+2)*y+'%',width:a.width*1.25*x+'%',height:a.depth*1.25*y+'%',
        rotate:a.rotation+'deg',animationDelay:-(a.x*.16+a.y*.04)+'s',animationDuration:5+a.variant*.7+'s'});
      leaf.plant=a;
      canopy.append(leaf);
    }
  }
  const keyLayer=document.createElement('canvas');
  keyLayer.className='df-room-keys';keyLayer.setAttribute('aria-hidden','true');
  keyLayer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  viewport.append(keyLayer);
  const terrain=terrainView(stage,keyLayer,canopy);
  let keys=[];
  const camera=mapCamera(),percent=root.querySelector('.da-percent');
  let cell=28,stageWidth,stageHeight,topInset=0;
  // Keep the fit image for navigation and hit testing. Only rasterize a
  // viewport-sized region at high magnification, with some slack for panning.
  let detail,detailTimer,detailRevision=0,detailSource;
  function clearDetail(){
    clearTimeout(detailTimer);
    detailRevision++;
    if(detail){
      detail.layer.remove();
      detail.layer.width=0;
      detail=null;
      canvas.style.opacity='';canvas.style.clipPath='';
    }
  }
  function sharpen({left,top,scale,width,height}){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    // Keep one wheel step of detail in reserve without enlarging the crop limit.
    const ratio=Math.min((window.devicePixelRatio||1)*1.25,4095/(w+320),4095/(h+320),
      Math.sqrt(10000000/((w+320)*(h+320))));
    const density=scale*ratio;
    const x=Math.max(0,-left),y=Math.max(0,-top-topInset);
    const right=Math.min(width,w-left),bottom=Math.min(height,h-top-topInset);
    clearTimeout(detailTimer);
    const revision=++detailRevision;
    if(!detailSource||scale*(window.devicePixelRatio||1)<=cell||right<=x||bottom<=y){clearDetail();return;}
    // Hold the previous crop in map coordinates until a fresh one is ready.
    // Only show the low-resolution backing in newly exposed margins.
    if(detail){
      const factor=scale/detail.scale;
      const l=detail.x*factor,t=detail.y*factor,r=detail.right*factor,b=detail.bottom*factor;
      Object.assign(detail.layer.style,{left:l+'px',top:t+'px',width:(r-l)+'px',height:(b-t)+'px'});
      const covered=x>=l&&y>=t&&right<=r&&bottom<=b;
      canvas.style.opacity=covered?'0':'';
      canvas.style.clipPath=covered?'':'polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,'+
        [ [l,t],[r,t],[r,b],[l,b],[l,t] ].map(([a,b])=>a+'px '+b+'px').join(',')+')';
      if(covered&&detail.source===detailSource&&detail.density>=density/1.25&&detail.density<=density*1.35&&
        (l===0||x-l>48)&&(t===0||y-t>48)&&(r>=width||r-right>48)&&(b>=height||b-bottom>48))return;
    }
    detailTimer=setTimeout(async()=>{
      const layer=document.createElement('canvas');
      const crop={x:Math.max(0,Math.floor((x-160)*ratio)),y:Math.max(0,Math.floor((y-160)*ratio))};
      crop.width=Math.ceil(Math.min(width,right+160)*ratio)-crop.x;
      crop.height=Math.ceil(Math.min(height,bottom+160)*ratio)-crop.y;
      try{
        await renderMap(layer,detailSource.model,detailSource.level,{...detailSource.options,cell:density,crop});
        if(disposed||revision!==detailRevision)return;
        layer.className='da-map-detail';
        layer.setAttribute('aria-hidden','true');
        layer.style.cssText='position:absolute;pointer-events:none;max-width:none';
        Object.assign(layer.style,{left:crop.x/ratio+'px',top:crop.y/ratio+'px',
          width:crop.width/ratio+'px',height:crop.height/ratio+'px'});
        clearDetail();
        canvas.after(layer);
        canvas.style.opacity='0';
        detail={layer,density,scale,source:detailSource,x:crop.x/ratio,y:crop.y/ratio,
          right:(crop.x+crop.width)/ratio,bottom:(crop.y+crop.height)/ratio};
        terrain.draw(camera.view(),topInset,detail,keys);
      }catch(error){console.warn('Could not sharpen map preview',error);}
    },detail&&detail.source!==detailSource?0:36);
  }
  // Fit and focus clear the title, but dragging can reveal the map underneath it.
  const mapInset=()=>Math.min(overlay.offsetHeight,Math.floor(viewport.clientHeight*.45));
  function display(view){
    if(!view)return;
    const {width,height,left,top,scale}=view;
    stage.style.transform='translate3d('+left+'px,'+(top+topInset)+'px,0)';
    sharpen(view);
    const projected=terrain.draw(view,topInset,detail,keys);
    if(tools.mode==='elevation')tools.paint();
    if(!keyLayer.hidden)drawKeyLayer(keyLayer,projected,view,topInset,PALETTES[d().settings.palette]??PALETTES.parchment,selected);
    if(stageWidth!==width||stageHeight!==height){
      stageWidth=width;stageHeight=height;
      stage.style.width=width+'px';stage.style.height=height+'px';
      percent.textContent=Math.max(1,Math.round(scale/28*100))+'%';
      if(tools.mode&&tools.mode!=='elevation')tools.paint();
    }
  }
  function resizeMap(){
    if(disposed||!mapReady||tab!=='map'||!viewport.clientWidth||!viewport.clientHeight)return;
    topInset=mapInset();
    const bottomInset=Math.min(caption.offsetHeight,Math.floor(viewport.clientHeight*.35));
    display(camera.resize(viewport.clientWidth,viewport.clientHeight-topInset-bottomInset,canvas.width/cell,canvas.height/cell,resetCamera));
    resetCamera=false;
  }
  function fit(){resetCamera=true;resizeMap();}
  function scaleMap(factor,x,y){
    if(!mapReady||tab!=='map')return;
    display(camera.zoomBy(factor,x,y===undefined?undefined:y-topInset));
  }
  function townGround(){
    const floor=d().levels[level];
    return (floor.location??d().settings).theme==='settlement'&&level===(floor.origin??0);
  }
  function showRoofs(){
    return roofs&&townGround()&&!moving&&(!tools.mode||tools.mode==='elevation');
  }
  async function draw(){
    const toggle=root.querySelector('[data-action="roofs"]');
    toggle.hidden=!townGround();
    toggle.classList.toggle('active',showRoofs());toggle.setAttribute('aria-pressed',String(showRoofs()));
    const token=++renderToken;
    clearTimeout(detailTimer);detailRevision++;
    if(resetCamera||detailSource?.level!==level)clearDetail();
    // Draw offscreen so rapid selections cannot interleave canvas contexts.
    const floor=d().levels[level];
    root.querySelector('.da-center').classList.toggle('da-night',d().settings.palette==='midnight');
    const resolution=Math.min(64,Math.floor(3600/Math.max(floor.width+4,floor.height+4)));
    const buffer=document.createElement('canvas');
    root.querySelector('.da-center').style.setProperty('--paper',PALETTES[d().settings.palette]?.paper??'#faf9f4');
    const options={cell:resolution,gm,grid,roofs:showRoofs(),reveal:gm&&root.dataset.work==='edit'?selected:null,lit:tools.mode==='lights',selected,desk:true,separateKeys:true};
    const motionAllowed=!grid&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    options.terrain=heightMap(d(),level);
    const projection=motionAllowed&&!moving&&(!tools.mode||tools.mode==='elevation')&&options.terrain;
    options.raisedPlants=!!projection;
    options.sway=motionAllowed&&!options.lit&&!projection;
    const motion=[];
    let planting=[];
    await renderMap(buffer,d(),level,{...options,motion,onPlants:items=>planting=items});
    if(disposed||token!==renderToken)return;
    plantItems=planting;windLayer(motion,floor);
    if(options.terrain||detailSource?.options.terrain)clearDetail();
    terrain.set(projection&&projectedSurface(projection),buffer);
    detailSource={model:d(),level,options};
    keyLayer.hidden=!gm;keys=gm?roomKeys(d(),level):[];
    cell=resolution;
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
    if(tab==='map')tray.capture(d(),canvas);
    tools.sync();resizeMap();
  }
  function inspector(){
    const room=d().rooms.find(r=>r.id===selected)??d().rooms[0];selected=room.id;
    const faction=d().factions.find(f=>f.id===room.factionId),clues=d().clues.filter(c=>c.roomId===room.id);
    const purposes=Object.fromEntries(THEMES[room.siteTheme??d().settings.theme].rooms.map(([name],i)=>[i,name]));
    const sizes=Object.fromEntries([5,7,9,11,13,15].map(n=>[n,n+' tiles']));
    const editor=room.shape==='joined'?`<p class="da-help">Joined outline · ${room.cells.length} squares. Drag this room to extend it, or undo to separate the rooms.</p>`:`<details class="da-remodel"><summary>Edit this room</summary>
      <form class="da-remodel-form">
      <label>Purpose${select('templateIndex',purposes,String(room.templateIndex))}</label>
      <label>Outline${select('shape',{keep:'Keep current outline',rectangle:'Rectangular',round:'Rounded',cross:'Cruciform',cave:'Natural cave'},'keep')}</label>
      <div class="da-row"><label>Width${select('w',sizes,String(room.w))}</label><label>Height${select('h',sizes,String(room.h))}</label></div>
      <label>Furnishing density <output class="df-density">${room.density??d().settings.density}%</output><input name="density" type="range" min="10" max="100" step="5" value="${room.density??d().settings.density}"></label>
      <p>Rearranges this room only. ${room.locked?'Your saved text stays in place.':'Changing purpose rewrites the room key.'}</p>
      <button type="submit" class="da-primary">Apply to room ${room.number}</button>
      <div role="alert" class="da-room-error"></div></form></details>`;
    const ordered=inKeyOrder(d()),index=ordered.indexOf(room),count=ordered.length;
    const above=d().rooms.find(q=>q.above===room.id),below=d().rooms.find(q=>q.id===room.above);
    const build=canBuildAbove(d(),room);
    const data=keyLighting(d(),room.level),coverage=roomCoverage(room,data).reverse();
    root.querySelector('.da-inspector').innerHTML=`<div class="da-room-nav">
      <button data-room="${h(ordered[(index+count-1)%count].id)}" aria-label="Previous room">${icon.prev}</button>
      <span class="da-eyebrow">Room ${String(room.number).padStart(2,'0')} · Floor ${room.level+1}</span>
      <button data-room="${h(ordered[(index+1)%count].id)}" aria-label="Next room">${icon.next}</button></div><div class="da-inspector-title"><h2>${h(room.name)}</h2><button data-action="rename-room" title="Rename room" aria-label="Rename room">${glyph('M4 16v4h4L21 7l-4-4zM14 6l4 4')}</button><button data-action="lock" class="${room.locked?'active':''}" title="${room.locked?'Unlock room':'Protect room from regeneration'}" aria-label="${room.locked?'Unlock room':'Lock room'}" aria-pressed="${room.locked}">${icon.lock}</button></div><div class="da-tags"><span>${h(room.zone)}</span><span>${h(room.shape)}</span>${faction?`<span>${h(faction.name)}</span>`:''}</div>
      <button class="da-mini" data-action="focus-room" aria-label="Zoom to this room"><canvas></canvas></button>
      <div class="da-room-tools"><button data-action="focus-room">${icon.fit} Focus room</button><span>${room.w*5} × ${room.h*5} ft</span></div>
      ${above||below||build?`<div class="da-room-tools">
        ${below?`<button data-room="${h(below.id)}">Below / Floor ${below.level+1}</button>`:''}
        ${above?`<button data-room="${h(above.id)}">Above / Floor ${above.level+1}</button>`:''}
        ${build?`<button data-action="build-above">+ Add ${d().settings.theme==='monastery'?'abbey ':room.structure==='keep'?'keep ':''}floor above</button>`:''}
      </div>`:''}
      ${d().connections.filter(c=>c.link&&(c.a===room.id||c.b===room.id)).map(c=>{
        const dest=d().rooms.find(q=>q.id===(room.id===c.a?c.b:c.a));
        const direction=c.link==='interior'?(room.id===c.a?'Enter':'Return'):room.id===c.a?'Up':'Down';
        const label=Object.hasOwn(passages,c.passage)?direction+' via '+passages[c.passage].replace(/ (up|down)$/,'').toLowerCase():direction;
        return `<button class="da-route-link" data-room="${h(dest.id)}">${label} · ${h(d().levels[dest.level].location?d().levels[dest.level].name:dest.name)}</button>`;
      }).join('')}
      ${designPanel(d(),room)}
      <details class="da-inventory" ${landmarks[room.purpose]?'open':''}><summary>Connect a location</summary>
        <form class="da-location-form">
          <label>Generator${grouped('generator',THEMES,landmarks[room.purpose]?.theme??(room.purpose==='Coaching Inn'?'inn':'cellars'))}</label>
          <label>Connection${select('access',passages,landmarks[room.purpose]?.access??(room.purpose==='Coaching Inn'?'interior':'down'))}</label>
          <div class="da-passage-preview" hidden><canvas width="144" height="144" aria-hidden="true"></canvas><small></small></div>
          <label>Requested rooms<input type="number" name="count" min="5" max="150" value="8" required></label>
          <small>Creates a linked map from this room. Each generator keeps its minimum size and floors.</small>
          <button type="submit">Generate and connect</button>
        </form>
      </details>
      <section class="da-key-section"><div class="da-eyebrow">Lighting</div>
      <div class="da-light-meter" aria-hidden="true">${coverage.map(n=>`<i style="flex:${n}"></i>`).join('')}</div>
      <p>${h(lightSummary(d(),room,data))}</p></section>
      <div class="da-room-tools"><button data-action="rotate-left">Rotate left 90&deg;</button><button data-action="rotate-right">Rotate right 90&deg;</button></div>
      <button class="df-delete" data-action="delete-room">Delete room ${room.number}</button>
      ${editor}<details class="da-inventory"><summary>Edit room text</summary><form class="da-room-form"><label>Room name<input name="name" maxlength="160" value="${h(room.name)}"></label><label>Read aloud<textarea name="description" rows="5" maxlength="6000">${h(room.description)}</textarea></label><label>Discovery<textarea name="discovery" rows="4" maxlength="6000">${h(room.discovery)}</textarea></label><button type="submit">Save room edits</button></form></details>
      <article class="da-read"><div class="da-eyebrow">Read aloud</div><p>${h(room.description)}</p></article>
      ${peopleAt(d(),room)}
      ${traces(d(),room)}
      <section class="da-key-section"><div class="da-eyebrow">Discovery</div><p>${h(room.discovery)}</p></section>
      <details class="da-inventory"><summary>Furnishings (${room.assets.length})</summary><p>${[...new Set(room.assets.map(a=>a.type))].map(type=>h(itemName(type))+' &times; '+room.assets.filter(a=>a.type===type).length).join(' &middot; ')}</p></details><section class="da-key-section"><div class="da-eyebrow">Interaction</div>${[room.feature,...(room.extraFeatures??[])].map(f=>`<h3>${h(f.name)}</h3><p><strong>${h(f.action)}.</strong> ${h(f.effect)}</p>`).join('')}</section>${clues.length?`<section class="da-key-section da-clue"><div class="da-eyebrow">Clue</div>${clues.map(c=>`<p><strong>${h(c.medium)}.</strong> ${h(c.text)}</p>`).join('')}<small>Available without a mandatory skill check.</small></section>`:''}<section class="da-key-section"><div class="da-eyebrow">Connected rooms</div>${d().connections.filter(c=>c.a===room.id||c.b===room.id).map(c=>{const to=d().rooms.find(r=>r.id===(c.a===room.id?c.b:c.a));return `<button class="da-route-link" data-room="${h(to.id)}"><b>${String(to.number).padStart(2,'0')}</b><span>${h(to.name)}<small>${h(Object.hasOwn(passages,c.passage)?passages[c.passage].replace(/ (up|down)$/,''):c.link==='interior'?'interior':c.outdoor&&c.kind==='passage'?(d().settings.theme==='settlement'?c.roadClass??(c.avenue?'main street':'local lane'):'across the yard'):c.kind)}${to.level!==room.level?` · Floor ${to.level+1}`:''}</small></span><span>↗</span></button>`;}).join('')}</section><button data-action="regenerate-room" ${room.locked?'disabled':''}>Regenerate this room’s contents</button><small class="da-help">${room.locked?'This room is protected during content regeneration.':'Geometry and connections stay in place. Edits can be undone.'}</small>`;
  }

  async function turnRoom(turn){
    const next=rotateRoom(d(),selected,turn);
    history.commit(()=>{history.model=next;});
    await refresh();setStatus('Room rotated 90°.');
  }
  function roomControls(){
    const connection=sidebar.querySelector('.da-location-form [name=access]');
    if(connection)connection.form.elements.count.min=compactSite(connection.form.elements.generator.value)?1:5;
    if(connection?.closest('details')?.open)connection.dispatchEvent(new Event('change',{bubbles:true}));
    const design=sidebar.querySelector('.df-design');
    if(design)initDesign(design,d(),d().rooms.find(r=>r.id===selected));
    const form=sidebar.querySelector('.da-remodel');
    if(!form)return;
    form.open=moving;
    if(moving)sidebar.querySelector('.da-room-tools').after(form);
    else sidebar.querySelector('.da-inventory').before(form);
  }

  let directory;
  function extras(personId){
    syncWork();
    const panel=root.querySelector('.da-extra-panel'),model=d();
    panel.hidden=tab==='map';root.querySelector('.da-map-panel').hidden=tab!=='map';
    root.querySelector('.da-view-tools').hidden=tab!=='map';
    root.querySelector('.da-center').classList.toggle('da-reading',tab!=='map');
    if(tab==='map')return;
    if(tab==='chronicle'){
      panel.innerHTML=chroniclePanel(model,storySection);
    }else if(tab==='residents'){
      // Keep the current search, selection and camera while reading another tab.
      if(directory?.model===model&&personId===undefined){
        if(directory.view.parentNode!==panel)panel.replaceChildren(directory.view);
      }else{
        directory?.dispose();
        const mounted=mountResidents(panel,model,personId);
        directory=mounted&&{...mounted,model};
      }
    }else if(tab==='businesses'){
      panel.innerHTML=businessPanel(model,businessState);
    }else if(tab==='factions'){
      panel.innerHTML=factionPanel(model);
    }else if(tab==='assets'){
      const settings=model.settings,set=setFor(settings);
      const p=PALETTES[settings.palette]??PALETTES.ink;
      const counts=new Map();
      for(const room of model.rooms)for(const {type} of room.assets)counts.set(type,(counts.get(type)??0)+1);
      const catalogue=[...ASSET_IDS,...Object.keys(details)].sort((a,b)=>itemName(a).localeCompare(itemName(b)));
      const choices=(catalog,field,active)=>Object.entries(catalog).map(([id,label])=>
        `<button data-look="${field}" data-choice="${id}" aria-pressed="${id===active}" class="${id===active?'active':''}"><canvas width="320" height="104"></canvas><span>${label}</span></button>`).join('');
      panel.innerHTML=`<div class="da-panel-heading"><h2>Furniture, floors, walls & doors</h2><p>Match lets village buildings use their own materials. Choose a finish to use it across all levels.</p></div>
        <div class="da-swatches">${choices(SETS,'iconSet',set)}</div>
        <h3>Floors</h3><div class="da-swatches">${choices(FLOORS,'floorStyle',floorFor(settings))}</div>
        <h3>Walls</h3><div class="da-swatches">${choices(WALLS,'wallStyle',finishFor(settings))}</div>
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
        if(!b){ctx.translate(80,80);if(set==='oak')fitOak(ctx,c.dataset.symbol,128);else ctx.scale(108,108);symbol(ctx,c.dataset.symbol,set,p);continue;}
        const id=b.dataset.choice;
        if(b.dataset.look==='floorStyle'){
          floorSample(ctx,id,p);
        }else if(b.dataset.look==='wallStyle'){
          wallSample(ctx,id==='match'?wallMaterial(model,level,architecture(settings.theme).wall):id,p);
        }else if(b.dataset.look==='doorStyle'){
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
            ctx.save();ctx.translate(x,52);if(id==='oak')fitOak(ctx,type,82);else ctx.scale(80,80);symbol(ctx,type,id,p);ctx.restore();
          });
        }
      }
    }
  }

  async function refresh({config=false,resetFit=false}={}){
    if(disposed)return;
    directory?.dispose();directory=null;
    if(config){
      const wrap=root.querySelector('.da-config-wrap');
      const opened=[...wrap.querySelectorAll('details')].map(el=>el.open);
      wrap.innerHTML=settingsForm();
      wrap.querySelectorAll('details').forEach((el,i)=>el.open=!!opened[i]);
      updateSettings();
    }
    if(!d().levels[level])level=0;
    if(!d().rooms.some(r=>r.id===selected&&r.level===level))selected=inKeyOrder(d()).find(r=>r.level===level).id;
    const report=validateDungeon(d());d().validation=report;
    root.querySelector('h1 .df-name span').textContent=locationName(d(),level);
    root.querySelector('.da-floor-title').textContent=`${THEMES[d().levels[level].location?.theme??d().settings.theme].name} · ${CONDITIONS[d().settings.condition].name} · ${d().levels[level].name}`;
    root.querySelector('.da-floor-select').hidden=d().levels.length===1;
    root.querySelector('.da-floor-select').innerHTML=d().levels.map(l=>option(l.index,l.location?`${l.index+1} · ${l.name}`:`Floor ${l.index+1}`,level)).join('');
    root.querySelector('.da-room-list').innerHTML=inKeyOrder(d()).map(r=>`<button class="${r.id===selected?'active':''}" data-room="${h(r.id)}"><span>${String(r.number).padStart(2,'0')}</span><span>${h(r.name)}<small>${r.district?h(r.district)+' / ':''}Floor ${r.level+1} · ${r.w*5} × ${r.h*5} ft</small></span>${r.locked?icon.lock:footprint(r)}</button>`).join('');
    const countLabel=(n,label)=>n+' '+label+(n===1?'':'s');
    root.querySelector('.da-validation').textContent=report.valid?[
      countLabel(report.rooms,'room'),countLabel(report.levels,'floor'),
      countLabel(report.cycles,'loop'),countLabel(report.entrances,'entrance')
    ].join(' · '):`Validation failed: ${report.errors[0]}`;
    root.querySelector('[data-action="undo"]').disabled=!history.past.length;
    root.querySelector('[data-action="redo"]').disabled=!history.future.length;
    root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
    filterRooms();paper.value=d().settings.palette;inspector();roomControls();extras();if(resetFit)resetCamera=true;await draw();await persist();
  }
  async function chooseRoom(id,inspect=true){if(busy)return;const room=d().rooms.find(r=>r.id===id);if(!room)return;const changed=level!==room.level;selected=id;level=room.level;if(inspect){if(tools.mode)switchTool('pan');showSide('key',!moving);}await refresh({resetFit:changed&&!d().levels.some(l=>l.storey)});
    if(tab==='map'&&inspect&&!moving&&!camera.view().fitted)display(camera.focus(room));
  }
  async function task(label,fn){if(busy)return;busy=true;root.classList.add('da-busy');root.setAttribute('aria-busy','true');setStatus(label);try{await new Promise(resolve=>requestAnimationFrame(resolve));await fn();}catch(error){setStatus(error.message,true);console.error(error);}finally{busy=false;root.classList.remove('da-busy');root.setAttribute('aria-busy','false');}}
  function trade(command){
    return task('Updating PF2e market',async()=>{
      const panel=root.querySelector('.da-extra-panel'),top=panel.scrollTop;
      const scroll=panel.querySelector('.df-market-grid nav')?.scrollTop??0;
      history.commit(m=>editMarket(m,{...command,key:businessState.key}));
      extras();
      panel.scrollTop=top;
      const list=panel.querySelector('.df-market-grid nav');
      if(list)list.scrollTop=scroll;
      root.querySelector('[data-action="undo"]').disabled=false;
      root.querySelector('[data-action="redo"]').disabled=true;
      await persist();
      setStatus(command.action==='sell'?'Sale recorded.':'PF2e market updated.');
    });
  }
  async function exportMap(player,format='png'){
    const output=document.createElement('canvas'),model=d(),floor=level;
    const seed=model.seed.replace(/[^a-z0-9_-]/gi,'-');
    try{
      await renderMap(output,model,floor,{cell:50,gm:!player,grid,roofs:showRoofs(),lit:tools.mode==='lights'});
      const blob=await canvasBlob(output,'image/'+format);
      download(blob,`delve-forge-${seed}-floor-${floor+1}-${player?'player':'gm'}.${format}`);
      setStatus(`${player?'Player':'GM'} map exported for floor ${floor+1}.`);
    }finally{
      output.width=output.height=1;
    }
  }
  function openRename(roomId){
    const dialog=document.createElement('dialog');
    dialog.className='df-join df-rename';
    const title=roomId?'Rename room':'Rename location';
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML=`<h2>${title}</h2><form><label>Name<input required maxlength="160" autocomplete="off"></label>
      ${roomId?'<p>Renaming protects this room from content regeneration.</p>':''}
      <div><button type="button">Cancel</button><button type="submit" class="da-primary">Save name</button></div></form>`;
    const input=dialog.querySelector('input');
    input.value=roomId?d().rooms.find(r=>r.id===roomId).name:locationName(d(),level);
    input.oninput=()=>input.setCustomValidity(input.value.trim()?'':'Enter a name.');
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onkeydown=e=>e.stopPropagation();
    dialog.onclose=()=>dialog.remove();
    dialog.querySelector('form').onsubmit=e=>{
      e.stopPropagation();e.preventDefault();
      dialog.close();
      task('Saving name…',async()=>{
        if(history.commit(m=>renameLocation(m,level,input.value,roomId)))await refresh();
      });
    };
    root.append(dialog);dialog.showModal();input.select();
  }
  const actions={
    'rename-location':()=>openRename(),
    'rename-room':()=>openRename(selected),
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
      display(camera.focus(room,true));
    },
    elevation:async()=>switchTool(tools.mode==='elevation'?'pan':'elevation'),
    lights:async()=>switchTool(tools.mode==='lights'?'pan':'lights'),
    'rotate-left':()=>turnRoom(-1),
    'rotate-right':()=>turnRoom(1),
    'delete-room':()=>requestDeletion('room',selected),
    'delete-path':()=>requestDeletion('path',tools.pathId),
    pan:async()=>switchTool('pan'),
    move:async()=>switchTool('move'),
    paths:async()=>switchTool('paths'),
    items:async()=>switchTool('items'),
    'zoom-in':async()=>scaleMap(1.35),
    'zoom-out':async()=>scaleMap(1/1.35),
    undo:async()=>{history.undo();await refresh({config:true,resetFit:root.dataset.work!=='edit'});setStatus('Previous version restored.');},
    redo:async()=>{history.redo();await refresh({config:true,resetFit:root.dataset.work!=='edit'});setStatus('Change reapplied.');},
    fit:async()=>fit(),
    gm:async()=>{gm=!gm;root.querySelector('.da-tools').hidden=!gm;help.textContent=hints.pan;if(!gm&&(moving||tools.mode))switchTool('pan');if(!gm)help.textContent='Turn on GM key to edit this map.';canvas.title='';const b=root.querySelector('[data-action="gm"]');b.classList.toggle('active',gm);b.setAttribute('aria-pressed',gm);await draw();},
    roofs:async()=>{const next=!showRoofs();if(moving||tools.mode&&tools.mode!=='elevation')switchTool('pan');roofs=next;await draw();},
    grid:async()=>{grid=!grid;const b=root.querySelector('[data-action="grid"]');b.classList.toggle('active',grid);b.setAttribute('aria-pressed',grid);await draw();},
    lock:async()=>{history.commit(m=>{const r=m.rooms.find(r=>r.id===selected);r.locked=!r.locked;});await refresh();},
    'build-above':async()=>{
      const next=addStorey(d(),selected);
      const upper=next.rooms.find(r=>r.above===selected);
      history.commit(()=>{history.model=next;});
      level=upper.level;selected=upper.id;
      await refresh({resetFit:true});
      display(camera.focus(upper,true));
      setStatus('Added floor '+(level+1)+' with aligned stairs. Edit each floor independently.');
    },
    'regenerate-room':async()=>{history.commit(m=>regenerateRoom(m,selected));await refresh();setStatus('Room contents regenerated; geometry preserved.');},
    contents:async()=>{history.commit(regenerateContents);await refresh();setStatus('Unlocked room contents regenerated.');},
    artwork:async()=>{history.commit(m=>{m.illustrationRevision++;});await refresh();setStatus('Map details re-inked; room keys and geometry preserved.');},
    'add-profile':async()=>{
      history.commit(m=>updateProfile(m));storySection='profile';
      await refresh({config:true});setStatus('Settlement profile added. Existing buildings and room keys preserved.');
    },
    'refresh-story':()=>reviewHistory(false),
    'roll-past':()=>reviewHistory('history'),
    'roll-story':()=>reviewHistory(true),
    save:async()=>{download(new Blob([JSON.stringify(d(),null,2)],{type:'application/json'}),'delve-forge.json');setStatus('Editable dungeon saved.');},
    import:async()=>root.querySelector('.da-file-input').click(),
    'export-foundry':async()=>{
      const bundle=await foundryBundle(d(),setStatus);
      download(bundle.blob,bundle.name);setStatus('Foundry scenes exported with lights, walls and doors. Setup instructions are in the ZIP.');
    },
    'export-player':()=>exportMap(true),'export-gm':()=>exportMap(false),
    'export-player-webp':()=>exportMap(true,'webp'),'export-gm-webp':()=>exportMap(false,'webp'),
    'export-key':async()=>{const lighting=d().levels.map(l=>keyLighting(d(),l.index));const content=`<!doctype html><html><head><meta charset="utf-8"><title>${h(d().name)}</title><style>body{max-width:760px;margin:48px auto;color:#302e27;font:16px/1.65 Georgia;padding:24px}article{break-inside:avoid-page;border-top:1px solid #c5bda9;margin-top:40px}h1,h2{line-height:1.2}blockquote{border-left:3px solid #a39270;padding-left:20px}@media print{body{margin:0}article{break-before:page}}</style></head><body><h1>${h(d().name)}</h1><p>Seed ${h(d().seed)} · Private GM key</p>${inKeyOrder(d()).map(r=>`<article>${roomJournalHTML(d(),r,{},lighting[r.level])}</article>`).join('')}</body></html>`;download(new Blob([content],{type:'text/html'}),'delve-forge-room-key.html');setStatus('Printable GM room key exported.');},
    compile:async()=>{if(onCompile){await onCompile(clone(d()));setStatus('Foundry scenes and the private GM journal were created.');}},
    'new-seed':async(force=false)=>{const f=root.querySelector('.da-config');if(!f.reportValidity())return;if(force||root.dataset.seedLocked!=='true')f.elements.seed.value=String(crypto.getRandomValues(new Uint32Array(1))[0]);f.requestSubmit();}
  };


  listen(search,'input',filterRooms);
  listen(root,'input',event=>{
    const el=event.target;
    if(el.name==='seed')root.dataset.seedLocked='true';
    if(el.name==='density')el.closest('label').querySelector('.df-density').textContent=el.value+'%';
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
    await draw();await persist();
    root.querySelector('[data-action="undo"]').disabled=false;
    root.querySelector('[data-action="redo"]').disabled=true;
    syncWork();setStatus('Map style updated. Layout preserved.');
  }));
  listen(root,'click',event=>{
    const count=event.target.closest('[data-count]');
    if(count){
      const f=count.form;
      f.elements.rooms.value=count.dataset.count;
      if(f.elements.theme.value!=='settlement'&&(f.elements.floorPlan.value!=='stacked'||f.querySelector('.da-floor-plan').hidden))f.elements.levels.value=String(Math.min(Number(f.elements.levels.value),Math.max(1,Math.floor(Number(count.dataset.count)/5))));
      updateSettings();return;
    }
    const look=event.target.closest('[data-look]');
    if(look&&!busy){
      const {look:field,choice}=look.dataset;
      const panel=root.querySelector('.da-extra-panel'),top=panel.scrollTop;
      task('Updating illustration',async()=>{
        history.commit(m=>{m.settings[field]=choice;});
        await refresh();panel.scrollTop=top;
        setStatus('Symbols applied to all floors. Open Map to see the result.');
      });
      return;
    }
    if(busy)return;
    const button=event.target.closest('button');
    if(button?.dataset.story){storySection=button.dataset.story;extras();root.querySelector('.da-extra-panel').scrollTop=0;return;}
    if(button?.dataset.tales){
      const filter=button.dataset.tales;
      root.querySelectorAll('[data-tales]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      root.querySelectorAll('.df-story-list article').forEach(a=>a.hidden=filter!=='all'&&filter!==a.dataset.tale);
      return;
    }
    if(button?.dataset.planSite){
      const {planSite,startSite}=button.dataset;
      tab='map';extras();
      chooseRoom(startSite).then(()=>{
        const form=root.querySelector('.da-location-form');
        if(!form)return;
        form.closest('details').open=true;
        form.elements.generator.value=planSite;
        form.elements.count.min=compactSite(planSite)?1:5;
        form.elements.generator.focus();
        form.scrollIntoView({block:'nearest'});
        setStatus('Choose a connection and room count to add this location.');
      }).catch(error=>setStatus(error.message,true));
      return;
    }
    if(button?.dataset.shop){
      businessState.key=button.dataset.shop;
      const list=button.closest('nav'),scroll=list.scrollTop;
      extras();
      root.querySelector('.df-market-grid nav').scrollTop=scroll;
      root.querySelector('.da-extra-panel').scrollTop=0;
      return;
    }
    if(button?.dataset.deal)return trade({action:button.dataset.deal,id:button.dataset.itemId});
    if(button?.hasAttribute('data-contact')){
      showSide('design',false);
      tab='residents';
      extras(Number(button.dataset.contact));
      return;
    }
    if(button?.hasAttribute('data-library')){
      mapMode('design');browser.open(button.dataset.library);root.classList.add('df-browse');return;
    }
    if(button?.dataset.work){
      const work=button.dataset.work;
      if(work==='info'){
        showSide('design',false);
        tab=infoSection;
        extras();
        root.querySelector('.da-extra-panel').scrollTop=0;
        return;
      }
      mapMode(work==='generate'?'design':work==='edit'?'rooms':'style',work==='style');
      if(work==='edit'&&!gm)task('Showing GM key',actions.gm);
      return;
    }
    if(button?.hasAttribute('data-close-drawer')){root.classList.remove('df-browse');return;}
    if(button?.dataset.drawer){
      const browse=button.dataset.drawer==='browse';
      root.classList.remove('df-browse','da-side-open');
      root.classList.add(browse?'df-browse':'da-side-open');return;
    }
    if(button?.hasAttribute('data-fold')){
      const strip=root.querySelector('.df-strip');
      strip.hidden=!strip.hidden;button.setAttribute('aria-expanded',String(!strip.hidden));requestAnimationFrame(resizeMap);return;
    }
    if(button?.hasAttribute('data-add')){actions['new-seed'](true);return;}
    if(button?.hasAttribute('data-seed-lock')){
      root.dataset.seedLocked=String(root.dataset.seedLocked!=='true');browser.sync();return;
    }
    if(button?.hasAttribute('data-copy-seed')){
      const input=button.form.elements.seed;
      if(navigator.clipboard)navigator.clipboard.writeText(input.value).then(()=>setStatus('Seed copied.'),()=>input.select());
      else input.select();return;
    }
    if(button?.hasAttribute('data-finish')){
      paper.value=button.dataset.finish;paper.dispatchEvent(new Event('change'));return;
    }
    if(event.target.closest('.da-toggle-side')){
      root.classList.toggle('da-side-open');return;
    }
    const room=event.target.closest('[data-room]'),action=event.target.closest('[data-action]'),tabButton=event.target.closest('button[data-tab]');
    if(busy)return;
    if(room){if(tab!=='map'){tab='map';extras();}chooseRoom(room.dataset.room).catch(error=>setStatus(error.message,true));return;}
    if(tabButton){
      root.classList.remove('da-side-open','df-browse');
      tab=tabButton.dataset.tab;
      root.querySelector('.da-extra-panel').scrollTop=0;
      root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===tabButton));
      extras();
      if(tab==='map')resizeMap();
      return;
    }
    if(action&&!action.disabled){const id=action.dataset.action;if(['new-seed','import','focus-room','zoom-in','zoom-out','fit'].includes(id))actions[id]();else task('Working…',actions[id]);}
  });
  listen(root,'change',event=>{
    if(event.target.matches('.da-location-form [name="generator"]')){
      event.target.form.elements.count.min=compactSite(event.target.value)?1:5;
    }
    if(event.target.matches('.da-location-form [name="access"]')){
      const choice=event.target.value,feature=choice.replace(/Up$/,'');
      const hints={well:'Descend by rope to the bucket below.',shaft:'A timber lift and ladder connect the two floors.',
        rift:'Cross a glowing fissure in either direction.',portal:'Step through a matching pair of rune circles.'};
      const box=event.target.form.querySelector('.da-passage-preview');
      box.hidden=!Object.hasOwn(hints,feature);
      if(!box.hidden){
        const ctx=box.querySelector('canvas').getContext('2d');
        ctx.fillStyle=PALETTES.parchment.paper;ctx.fillRect(0,0,144,144);
        drawPassage(ctx,{x:72,y:72,size:132,feature,up:choice.endsWith('Up')},PALETTES.parchment,false);
        box.querySelector('small').textContent=hints[feature];
      }
    }
    if(['innSetting','river','bridgeStyle','coastSide','entrances',...entryFields].includes(event.target.name)){
      updateSettings();return;
    }
    if(event.target.closest('.df-style')&&!busy){
      const field=event.target.name==='symbols'?'iconSet':event.target.name==='floors'?'floorStyle':event.target.name==='walls'?'wallStyle':'doorStyle';
      const value=event.target.value;
      task('Updating illustration',async()=>{history.commit(m=>{m.settings[field]=value;});await refresh();});return;
    }
    if(event.target.name==='defences'&&!busy&&event.target.form.elements.theme.value===d().settings.theme){
      const value=event.target.value;
      task('Redrawing walls.',async()=>{
        history.commit(m=>{
          m.settings.defences=value;
          m.levels[0].enclosure=fortification(m.settings.theme,value,m.settings.rooms);
        });
        await refresh();setStatus('Outer wall updated.');
      });
      return;
    }
  });
  listen(root,'submit',event=>{
    event.preventDefault();if(busy)return;
    if(event.target.dataset.market)return trade({...Object.fromEntries(new FormData(event.target)),action:event.target.dataset.market});
    if(event.target.matches('.df-annal-settings')){
      const settings=storyOptions(Object.fromEntries(new FormData(event.target)));
      return task('Reviewing history',()=>reviewHistory(false,settings));
    }
    if(event.target.matches('.df-profile'))return task('Updating settlement profile',async()=>{
      const form=event.target,edits=Object.fromEntries(new FormData(form));
      history.commit(m=>updateProfile(m,edits,event.submitter?.value==='reroll'));
      await refresh();setStatus('Profile saved. Edited fields will survive rerolls.');
    });
    if(event.target.matches('.da-config'))task('Designing the dungeon…',async()=>{
      const form=new FormData(event.target),input=Object.fromEntries(form);input.townSites=form.getAll('townSites');
      input.townRooms={};
      for(const id of townBuildings){
        if(input.townSites.includes(id))input.townRooms[id]=Number(input['rooms-'+id]);
        delete input['rooms-'+id];
      }
      input.palette=d().settings.palette;input.iconSet=setFor(d().settings);input.wallStyle=finishFor(d().settings);input.floorStyle=floorFor(d().settings);input.doorStyle=d().settings.doorStyle??'match';input.secrets=form.has('secrets');input.locks=form.has('locks');input.clues=form.has('clues');input.factions=form.has('factions');
      const locationId=crypto.randomUUID?.()??'loc-'+crypto.getRandomValues(new Uint32Array(4)).join('-');
      if(input.theme==='settlement'&&d().settings.chronicle)input.chronicle=storyOptions(d().settings.chronicle);
      const next=generateDungeon(input,locationId);tray.fresh();
      storySection=next.world.profile?'profile':'timeline';infoSection='chronicle';
      tab='map';search.value='';root.classList.remove('da-side-open');
      history.commit(()=>{history.model=next;});selected=inKeyOrder(next)[0].id;level=0;
      await refresh({config:true,resetFit:true});setStatus('Dungeon generated.');
    });
    if(event.target.matches('.df-compose'))return task('Planning furnishings',async()=>{
      const form=event.target,decor=event.submitter?.name==='decor';
      try{
        const next=clone(d()),room=next.rooms.find(r=>r.id===selected);
        redesign(next,room,readDesign(form),decor);
        next.validation=validateDungeon(next);
        if(!next.validation.valid)throw Error(next.validation.errors[0]);
        history.commit(()=>{history.model=next;});
        await refresh();
        root.querySelector('.df-design').open=true;
        setStatus(decor?'Decorations refreshed.':'Furnishings updated.');
      }catch(error){form.querySelector('.da-room-error').textContent=error.message;}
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
    if(event.target.matches('.da-location-form'))return task('Generating location.',async()=>{
      const form=new FormData(event.target);
      const {model,entry}=attachLocation(d(),selected,form.get('generator'),form.get('access'),Number(form.get('count')));
      history.commit(()=>{history.model=model;});
      selected=entry;level=model.rooms.find(r=>r.id===entry).level;
      await refresh({resetFit:true});
      setStatus('Connected '+model.levels[level].name+'. Use the room link to return.');
    });
    if(event.target.matches('.da-room-form'))task('Saving room edits…',async()=>{
      const form=new FormData(event.target);history.commit(m=>{const room=m.rooms.find(r=>r.id===selected);for(const name of ['name','description','discovery'])room[name]=String(form.get(name)).trim();room.locked=true;});await refresh();setStatus('Room saved and protected from content regeneration.');
    });
  });
  listen(root.querySelector('.da-floor-select'),'change',event=>{
    const previous=d().rooms.find(r=>r.id===selected);
    level=Number(event.target.value);
    const aligned=inKeyOrder(d()).find(r=>r.level===level&&(r.above===previous?.id||r.id===previous?.above));
    selected=(aligned??inKeyOrder(d()).find(r=>r.level===level)).id;
    refresh({resetFit:!aligned}).catch(error=>setStatus(error.message,true));});
  listen(root.querySelector('.da-file-input'),'change',event=>task('Opening dungeon…',async()=>{
    const file=event.target.files[0];if(!file)return;if(file.size>12_000_000)throw new Error('Dungeon file exceeds 12 MB.');
    const model=importDungeon(await file.text());history.commit(()=>{history.model=model;});selected=inKeyOrder(model)[0].id;level=0;await refresh({config:true,resetFit:true});event.target.value='';setStatus('Dungeon restored from JSON.');
  }));
  listen(viewport,'contextmenu',event=>{
    if(!tools.hasItem&&!tools.stamping)return;
    event.preventDefault();
    if(drag?.edit){
      tools.finish();pointers.clear();drag=null;viewport.classList.remove('dragging');
    }
    if(!drag)tools.clear();
  });
  for(const name of ['dragover','drop'])listen(viewport,name,event=>{
    if(!tools.stamping||!event.dataTransfer.types.includes('application/x-delve-item'))return;
    event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='copy';
    if(name==='drop')tools.drop(event,true);else tools.queueMove(event);
  });
  let wheelDelta=0,lastWheel=0;
  listen(viewport,'wheel',event=>{
    event.preventDefault();if(drag?.room||drag?.edit&&tools.mode!=='items')return;const rect=viewport.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
    const unit=event.deltaMode===1?16:event.deltaMode===2?rect.height:1;
    if((event.ctrlKey||event.shiftKey)&&tools.hasItem){
      if(event.timeStamp-lastWheel>180||Math.sign(wheelDelta)!==Math.sign(event.deltaY||event.deltaX))wheelDelta=0;
      lastWheel=event.timeStamp;
      wheelDelta+=(event.deltaY||event.deltaX)*unit;
      if((event.deltaMode!==0&&wheelDelta)||Math.abs(wheelDelta)>=10){
        if(drag?.edit)drag.moved=true;
        if(event.ctrlKey)tools.rotateSelected(wheelDelta<0?1:-1,5);
        else tools.sizeSelected(wheelDelta<0?1:-1);
        wheelDelta=0;
      }
      return;
    }
    if(drag?.edit)return;
    const delta=Math.max(-300,Math.min(300,event.deltaY*unit));
    scaleMap(Math.exp(-delta*(event.ctrlKey ? .009 : .002)),x,y);
    if(tools.stamping)tools.queueMove(event);
  },{passive:false});
  function roomUnderPointer(event){
    const rect=canvas.getBoundingClientRect();
    const [x,y]=terrain.hit((event.clientX-rect.left)/rect.width*canvas.width/cell-2,
      (event.clientY-rect.top)/rect.height*canvas.height/cell-2);
    return roomAt(d(),level,x+2,y+2,!moving);
  }
  let drag,moving=false;
  const tools=mapTools(root,{terrainView:terrain,read:d,floor:()=>level,status:setStatus,plantItems:()=>plantItems,
    goTo:async entry=>{level=entry.level;selected=entry.id;await refresh({resetFit:true});},
    focus:bounds=>{root.classList.remove('df-browse','da-side-open');display(camera.focus(bounds,true));viewport.focus({preventScroll:true});},
    save:(apply,message)=>{
    return task('Checking the edit.',async()=>{
      let next;
      try{next=apply();}catch(error){tools.sync();setStatus(error.message,true);return;}
      history.commit(()=>{history.model=next;});
      await refresh();setStatus(message);
    });
  }});
  function switchTool(name){
    const mode=['pan','move'].includes(name)?'':name;
    if(drag)return;
    if(mode===tools.mode&&moving===(name==='move'))return;
    root.dataset.tool=name;
    updateInspectorTitle();
    help.textContent=hints[name];
    root.classList.remove('da-collapsed','df-browse','da-side-open');
    sidebar.scrollTop=0;
    sidebar.querySelector('.da-inspector').hidden=!!mode||root.dataset.work!=='edit';
    objectIndex.hidden=!mode;
    roomIndex.scrollTop=0;
    moving=name==='move';
    const previewChanged=!!d().levels[level].elevations?.length||d().settings.theme==='settlement'||(tools.mode==='lights')!==(mode==='lights');
    tools.set(mode);roomControls();
    canvas.style.cursor='';
    for(const b of root.querySelectorAll('.da-tools button')){
      const on=b.dataset.action===(moving?'move':mode||'pan');
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
    }
    setStatus('');
    if(previewChanged)return draw().catch(error=>setStatus(error.message,true));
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
  listen(canvas,'pointermove',event=>{
    const r=gm&&!drag&&!tools.mode?roomUnderPointer(event):null;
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
    if(![0,1].includes(event.button)||pointers.size>=2||busy)return;
    const panOnly=event.button===1||event.shiftKey;
    if(event.button===1)event.preventDefault();
    viewport.focus({preventScroll:true});
    pointers.set(event.pointerId,event);
    if(event.isTrusted)viewport.setPointerCapture(event.pointerId);
    if(pointers.size===2){tools.finish();clearDrop();setStatus('');}
    if(pointers.size===1&&gm&&tools.mode&&!panOnly&&tools.start(event)){
      viewport.focus({preventScroll:true});
      drag={...gesture(),edit:true,moved:false,model:d()};return;
    }
    const room=pointers.size===1&&moving&&gm&&!busy&&!panOnly?roomUnderPointer(event):null;
    drag={...gesture(),moved:pointers.size===2,panOnly,room,model:d()};
  });
  listen(viewport,'pointermove',event=>{
    if(tools.stamping&&!drag){tools.queueMove(event);return;}
    if(!pointers.has(event.pointerId)||drag.room&&drag.model!==d())return;
    pointers.set(event.pointerId,event);
    const next=gesture(),dx=next.x-drag.x,dy=next.y-drag.y;
    if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<=5)return;
    if(drag.edit){drag.moved=true;tools.queueMove(event);return;}
    if(drag.room){
      drag.moved=true;
      const tile=canvas.getBoundingClientRect().width/(d().levels[level].width+4);
      showDrop(Math.round(dx/tile),Math.round(dy/tile));return;
    }
    if(next.distance){
      const box=viewport.getBoundingClientRect();
      scaleMap(next.distance/drag.distance,drag.x-box.left,drag.y-box.top);
    }
    display(camera.pan(dx,dy));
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
        else {
          const commit=()=>task('Reconnecting rooms.',async()=>{
          if(model!==d())return;
          const next=relocateRoom(model,room.id,plan.dx,plan.dy);
          history.commit(()=>{history.model=next;});
          selected=plan.target??room.id;
          if(plan.target&&viewport.clientWidth>650)showSide('key');
          await refresh();
          setStatus(plan.target?'Rooms joined. Both keys are protected. Undo to separate.':'Room moved. Routes updated.');
          });
          if(plan.target){
            const target=model.rooms.find(r=>r.id===plan.target);
            join.querySelector('p').textContent=room.name+' and '+target.name+' will become one room. Their routes will be reconnected. Undo restores both rooms.';
            join.returnValue='';
            join.addEventListener('close',()=>{if(join.returnValue==='join')commit();},{once:true});
            join.showModal();
          }else commit();
        }
      }
    }else if(event.type==='pointerup'&&!drag.moved&&!drag.panOnly&&!tools.mode){
      const room=roomUnderPointer(event);
      if(room)chooseRoom(room.id).catch(error=>setStatus(error.message,true));
    }
    drag=pointers.size?{...gesture(),moved:true}:null;
    if(!drag)viewport.classList.remove('dragging');
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(viewport,event,finishGesture);
  listen(root,'keydown',event=>{
    if(deletion.open||join.open)return;
    if(tools.hasItem&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.target.matches('input,textarea,select,[contenteditable]')){
      const key=event.key.toLowerCase();
      if(['+','=','-','_'].includes(key)){
        event.preventDefault();event.stopPropagation();
        if(drag?.edit)drag.moved=true;
        tools.sizeSelected(key==='-'||key==='_'?-1:1);return;
      }
      if(['r','[',']'].includes(key)){
        event.preventDefault();event.stopPropagation();
        if(drag?.edit)drag.moved=true;
        tools.rotateSelected(key==='['||key==='r'&&event.shiftKey?-1:1,key==='r'?90:5);
        return;
      }
    }
    if((drag?.room||drag?.edit)&&event.key!=='Escape')return;
    if(event.key==='Escape'){
      if(drag){tools.finish();pointers.clear();clearDrop();drag=null;viewport.classList.remove('dragging');setStatus('Move cancelled.');return;}
      if(join.open)return;
      if(tools.mode==='lights'&&!root.classList.contains('da-side-open')&&!root.classList.contains('df-browse')){
        switchTool('pan');
      }else if(tools.hasItem||tools.stamping){
        event.preventDefault();event.stopPropagation();tools.clear();
      }else if(tools.mode&&!root.classList.contains('da-side-open')&&!root.classList.contains('df-browse'))tools.clear();
      root.classList.remove('da-side-open','df-browse');
    }
    if(['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
    if(!busy&&gm&&tab==='map'&&root.dataset.work==='edit'&&event.key==='Delete'&&!event.repeat){
      if(tools.mode==='items')tools.removeSelected();
      else if(tools.mode==='paths'&&tools.pathId)task('Checking path',actions['delete-path']);
      else if(!tools.mode)task('Checking room',actions['delete-room']);
      else return;
      event.preventDefault();event.stopPropagation();return;
    }
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();task('Restoring version…',actions[event.shiftKey?'redo':'undo']);}
    if(event.key==='Enter'&&event.target.matches('g[data-room]'))chooseRoom(event.target.dataset.room);
  });
  listen(viewport,'keydown',event=>{
    if(event.target!==viewport||event.ctrlKey||event.metaKey||event.altKey||busy||drag)return;
    const step=event.shiftKey?128:48;
    const keys={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,step],ArrowDown:[0,-step]};
    if(Object.hasOwn(keys,event.key))display(camera.pan(...keys[event.key]));
    else if(event.key==='+'||event.key==='=')scaleMap(1.25);
    else if(event.key==='-')scaleMap(.8);
    else if(event.key==='0')fit();
    else return;
    event.preventDefault();
  });
  const observer=new ResizeObserver(resizeMap);observer.observe(viewport);observer.observe(overlay);observer.observe(caption);
  showSide('design',false);
  await refresh({config:true,resetFit:true});browser.open('locations');
  return {get model(){return clone(d());},dispose(){disposed=true;terrain.dispose();directory?.dispose();tools.stopMove();clearDetail();clearTimeout(statusTimer);controller.abort();observer.disconnect();},async load(model){history.commit(()=>{history.model=clone(model);});selected=inKeyOrder(model)[0].id;level=0;await refresh({config:true,resetFit:true});}};
}
