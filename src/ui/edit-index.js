import {ASSET_IDS,PALETTES,THEMES} from '../content/themes.js';
import {groups,libraryItems,sizes,variantFor} from '../content/furniture-library.js';
import {fixtures} from '../content/fixtures.js';
import {symbol,setFor} from '../illustration/symbols.js';
import {itemName} from '../content/item-names.js';
import {presets} from '../core/lighting.js';

export function pathName({c},rooms){
  const a=rooms.find(r=>r.id===(c.roomId??c.a)),b=rooms.find(r=>r.id===c.b);
  return b?'Rooms '+a.number+' and '+b.number:c.name+' · Room '+a.number;
}

export function editEntries(mode,graph,lights){
  if(mode==='paths')return graph.paths.map(p=>{
    const xs=p.line.map(t=>t[0]),ys=p.line.map(t=>t[1]);
    const x=Math.min(...xs),y=Math.min(...ys);
    return {id:p.c.id,title:pathName(p,graph.rooms),
      detail:(p.c.width?p.c.width*5+' ft / ':'')+p.ends.map(m=>graph.rooms.find(r=>r.id===m.id).name).join(' · '),
      bounds:{x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}};
  });
  if(mode==='items')return graph.rooms.flatMap(r=>{
    const counts=new Map(),seen=new Map();
    for(const a of r.assets)counts.set(a.type,(counts.get(a.type)??0)+1);
    return r.assets.map((a,index)=>{
      const n=(seen.get(a.type)??0)+1;
      seen.set(a.type,n);
      const name=itemName(a.type);
      return {id:r.id,index,level:r.level,room:r,asset:a,title:(a.hidden?'Hidden · ':'')+(a.editLocked?'Locked · ':'')+name.charAt(0).toUpperCase()+name.slice(1)+(counts.get(a.type)>1?' '+n:''),
        detail:r.vegetation?r.name:'Room '+r.number+' \u00b7 '+r.name,bounds:{x:a.x-3,y:a.y-3,w:6,h:6}};
    });
  });
  return lights.map(l=>({id:l.id,title:presets[l.type]?.name??'Light',
    detail:'Bright '+l.bright+' ft · Dim '+l.dim+' ft',bounds:{x:l.x-5,y:l.y-5,w:10,h:10}}));
}

export function editIndex(root,choose,arm,settings){
  const panel=root.querySelector('.df-objects'),search=panel.querySelector('input'),
    list=panel.querySelector('.df-object-list'),heading=panel.querySelector('.da-eyebrow');
  let entries=[],mode='',library=false,style='',buttons=[];
  const storage='delve-forge:furniture-v1';
  let prefs={open:{},stars:[],recent:[],group:'Room'};
  try{Object.assign(prefs,JSON.parse(localStorage.getItem(storage)))}catch{}
  function persist(){try{localStorage.setItem(storage,JSON.stringify(prefs))}catch{}}
  const make=(tag,cls='',text='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
  const tabs=make('div','df-item-tabs'),grid=make('div','df-item-grid'),controls=make('div','df-item-filters');
  tabs.innerHTML='<button type="button">On map</button><button type="button">Add items</button>';
  panel.prepend(tabs);search.after(controls);panel.append(grid);
  function picker(label,values){
    const select=make('select');select.setAttribute('aria-label',label);
    for(const [key,name] of values)select.add(new Option(name,key));
    return select;
  }
  const group=picker('Group by',['Room','Floor','Category','Type','Custom'].map(k=>[k,'By '+k]));
  group.value=prefs.group;
  const theme=picker('Theme',[['','All themes'],...Object.entries(THEMES).map(([k,v])=>[k,v.name])]);
  const purpose=picker('Room',[['','All rooms'],...[...new Set(libraryItems.flatMap(o=>o.rooms))].sort().map(k=>[k,k])]);
  const subset=picker('Collection',[['','All items'],['stars','Favourites'],['recent','Recent']]);
  controls.append(group,subset,theme,purpose);
  const branches=new Map();
  function branch(parent,label,key,open=false){
    if(branches.has(key))return branches.get(key);
    const box=make('details','df-branch'),summary=make('summary','',label),content=make('div','df-children');
    box.open=prefs.open[key]??=open;
    box.append(summary,content);parent.append(box);branches.set(key,content);
    box.ontoggle=()=>{if(!search.value&&(!library||!(theme.value||purpose.value||subset.value))&&!box.hidden&&box.isConnected){prefs.open[key]=box.open;persist()}};
    return content;
  }
  const thumbs=new Map();
  function thumb(type,variant=0){
    const s=settings(),set=setFor(s),key=[set,s.palette,s.theme,s.condition,type,variant].join('/');
    const canvas=make('canvas');canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d');
    if(thumbs.has(key)){ctx.drawImage(thumbs.get(key),0,0);return canvas}
    ctx.translate(48,48);
    const [w,h]=(set==='oak'||Object.hasOwn(fixtures,type))&&Object.hasOwn(sizes,type)?sizes[type]:[1,1];
    const k=80/Math.max(w,h);ctx.scale(w*k,h*k);
    if(set==='original'&&ASSET_IDS.includes(type)){
      const img=new Image();img.onload=()=>ctx.drawImage(img,-.5,-.5,1,1);
      img.src=new URL('../../assets/ink/'+type+'-'+variant+'.png',import.meta.url).href;
    }else{
      symbol(ctx,type,set,PALETTES[s.palette]??PALETTES.ink,variant,s);
      if(thumbs.size>=600)thumbs.clear();
      thumbs.set(key,canvas);
    }
    return canvas;
  }
  let cards=[];
  function populate(){
    const s=settings(),key=[s.iconSet,s.palette,s.theme,s.condition].join('/');
    if(style===key)return;
    style=key;grid.replaceChildren();cards=[];
    for(const k of branches.keys())if(k.startsWith('add/'))branches.delete(k);
    for(const o of libraryItems){
      const {type,category,section}=o;
      const parent=branch(grid,category,'add/'+category,category==='Furniture');
      const row=branch(parent,section,'add/'+category+'/'+section,section==='Tables');
      row.classList.add('df-cards');
      const card=make('div','df-prop-card'),button=make('button','',itemName(type)),star=make('button','df-star');
      button.type=star.type='button';button.draggable=true;button.dataset.prop=type;
      button.title='Drag '+itemName(type)+' or click to place';
      button.prepend(thumb(type));
      function update(){const on=prefs.stars.includes(type);star.textContent=on?'\u2605':'\u2606';star.setAttribute('aria-pressed',on);star.setAttribute('aria-label','Favourite '+itemName(type))}
      star.onclick=()=>{prefs.stars=prefs.stars.includes(type)?prefs.stars.filter(t=>t!==type):[type,...prefs.stars];persist();update();filter()};
      update();card.append(button,star);
      let variant;
      if(o.variants&&setFor(s)==='oak'){
        const select=picker(itemName(type)+' construction',[['','Automatic'],...o.variants.map((v,i)=>[String(i),v])]);
        select.onchange=()=>{variant=select.value===''?undefined:Number(select.value);button.firstChild.replaceWith(thumb(type,variant));arm(type,false,variant)};
        card.append(select);
      }
      button.onclick=()=>arm(type,false,variant);
      button.ondragstart=e=>{
        e.dataTransfer.setData('application/x-delve-item',type);
        const blank=document.createElement('canvas');blank.width=blank.height=1;
        e.dataTransfer.setDragImage(blank,0,0);e.dataTransfer.effectAllowed='copy';arm(type,true,variant);
      };
      button.ondragend=()=>arm(null,true);
      row.append(card);cards.push({card,o,keywords:[type,itemName(type),category,section,...(o.variants??[])].join(' ').toLowerCase()});
    }
  }
  function rebuild(){
    for(const k of branches.keys())if(k.startsWith('map/'))branches.delete(k);
    list.replaceChildren();
    buttons=entries.map((entry,i)=>{
      const {title,detail,asset,level}=entry;
      const button=make('button','',title);button.type='button';button.dataset.entry=i;
      let parent=list;
      if(mode==='items'){
        const label={Room:detail,Floor:'Floor '+(level+1),Category:groups.get(asset.type)?.category??'Other',Type:itemName(asset.type),Custom:asset.group||'Ungrouped'}[group.value];
        parent=branch(list,label,'map/'+group.value+'/'+label,i===0);
        button.prepend(thumb(asset.type,setFor(settings())==='oak'?variantFor(asset,entry.room,settings()):asset.variant));
      }
      button.append(make('small','',detail));parent.append(button);return button;
    });
  }
  function filter(){
    const term=search.value.trim().toLowerCase();
    let count=0;
    if(library){
      for(const {card,o,keywords} of cards){
        card.hidden=!keywords.includes(term)||!!(theme.value&&!o.themes.includes(theme.value)||purpose.value&&!o.rooms.includes(purpose.value)||subset.value&&!prefs[subset.value].includes(o.type));
        if(!card.hidden)count++;
      }
    }else buttons.forEach((b,i)=>{
      const a=entries[i].asset;
      b.hidden=![b.textContent,a?.group,groups.get(a?.type)?.category].join(' ').toLowerCase().includes(term);
      if(!b.hidden)count++;
    });
    const filtered=term||library&&(theme.value||purpose.value||subset.value);
    for(const [k,content] of [...branches].reverse()){
      if(library!==k.startsWith('add/'))continue;
      const box=content.parentNode;
      box.hidden=![...content.children].some(el=>!el.hidden);
      if(!box.hidden)box.open=filtered?true:prefs.open[k]??box.open;
    }
    heading.textContent=count?(library?'Library':{items:'Items',lights:'Lights',paths:'Paths',elevation:'Elevation areas'}[mode])+' · '+count:mode==='elevation'&&!entries.length?'No areas on this floor':'No matches';
  }
  function switchList(on){
    library=on;
    if(on)populate();
    grid.hidden=!on;list.hidden=on;
    tabs.hidden=controls.hidden=mode!=='items';group.hidden=on;
    subset.hidden=theme.hidden=purpose.hidden=!on;
    for(const [i,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',!!i===on);
    search.placeholder=on?'Search items':mode==='items'?'Find item, group or room':'Find '+mode;
    filter();
  }
  group.onchange=()=>{prefs.group=group.value;persist();const i=buttons.findIndex(b=>b.hasAttribute('aria-current'));rebuild();filter();if(i>=0)select(entries[i].id,entries[i].index)};
  subset.onchange=theme.onchange=purpose.onchange=search.oninput=filter;
  tabs.onclick=e=>{if(e.target.matches('button')){search.value='';arm(null);switchList(e.target===tabs.children[1])}};
  list.onclick=e=>{const b=e.target.closest('button');if(b)choose(entries[b.dataset.entry])};
  function show(next,rows){mode=next;entries=rows;rebuild();switchList(mode==='items'&&library)}
  function select(id,index){
    const i=entries.findIndex(row=>row.id===id&&row.index===index),button=buttons[i];
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    if(button){
      button.setAttribute('aria-current','true');
      if(!library){
        if(button.hidden){search.value='';filter()}
        const section=button.closest('details.df-branch');if(section)section.open=true;
        const parent=panel.parentElement,rect=button.getBoundingClientRect(),box=parent.getBoundingClientRect();
        if(rect.top<box.top+80||rect.bottom>box.bottom)parent.scrollTop+=rect.top-box.top-box.height/2;
      }
    }
    return entries[i];
  }
  return {show,select,remember(type){prefs.recent=[type,...prefs.recent.filter(t=>t!==type)].slice(0,16);persist()},reset(){library=false;search.value=''}};
}
