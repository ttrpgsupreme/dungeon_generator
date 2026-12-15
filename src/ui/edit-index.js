import {ASSET_IDS,PALETTES} from '../content/themes.js';
import {details} from '../illustration/details-icons.js';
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
      return {id:r.id,index,title:name.charAt(0).toUpperCase()+name.slice(1)+(counts.get(a.type)>1?' '+n:''),
        detail:'Room '+r.number+' \u00b7 '+r.name,bounds:{x:a.x-3,y:a.y-3,w:6,h:6}};
    });
  });
  return lights.map(l=>({id:l.id,title:presets[l.type]?.name??'Light',
    detail:'Bright '+l.bright+' ft · Dim '+l.dim+' ft',bounds:{x:l.x-5,y:l.y-5,w:10,h:10}}));
}

export function editIndex(root,choose,arm,settings){
  const panel=root.querySelector('.df-objects'),search=panel.querySelector('input'),
    list=panel.querySelector('.df-object-list'),heading=panel.querySelector('.da-eyebrow');
  let entries=[],name='',library=false,style='';
  const tabs=document.createElement('div'),grid=document.createElement('div');
  tabs.className='df-item-tabs';grid.className='df-item-grid';
  tabs.innerHTML='<button type="button">On map</button><button type="button">Add items</button>';
  panel.prepend(tabs);panel.append(grid);
  const catalogue=[...new Set(['counter','forge','font','table','workbench','bench','bookshelf','bed','brazier','candles',...[...ASSET_IDS,...Object.keys(details)].sort((a,b)=>itemName(a).localeCompare(itemName(b)))])];
  function populate(){
    const s=settings(),set=setFor(s),p=PALETTES[s.palette]??PALETTES.ink;
    const key=[set,s.palette,s.theme,s.condition].join('/');
    if(style===key)return;
    grid.replaceChildren(...catalogue.map(type=>{
      const button=document.createElement('button'),canvas=document.createElement('canvas');
      button.type='button';button.draggable=true;button.dataset.prop=type;
      button.title='Drag '+itemName(type)+' onto the map or click to place';
      button.textContent=itemName(type);button.prepend(canvas);
      canvas.width=canvas.height=100;
      const ctx=canvas.getContext('2d');ctx.translate(50,50);ctx.scale(82,82);
      if(set==='original'&&ASSET_IDS.includes(type)){
        const img=new Image();img.onload=()=>ctx.drawImage(img,-.5,-.5,1,1);
        img.src=new URL('../../assets/ink/'+type+'-0.png',import.meta.url).href;
      }else symbol(ctx,type,set,p,0,s);
      button.onclick=()=>arm(type);
      button.ondragstart=e=>{
        e.dataTransfer.setData('application/x-delve-item',type);
        const blank=document.createElement('canvas');blank.width=blank.height=1;
        e.dataTransfer.setDragImage(blank,0,0);
        e.dataTransfer.effectAllowed='copy';arm(type,true);
      };
      button.ondragend=()=>arm(null,true);
      return button;
    }));
    style=key;
  }
  function switchList(value){
    library=value;
    if(library)populate();
    grid.hidden=!library;list.hidden=library;
    tabs.children[0].setAttribute('aria-pressed',!library);
    tabs.children[1].setAttribute('aria-pressed',library);
    search.placeholder=library?'Search items':('Find '+name.toLowerCase()+(modeName==='lights'?'':' or room'));
    filter();
  }
  let modeName='';
  tabs.onclick=e=>{
    if(!e.target.matches('button'))return;
    search.value='';arm(null);switchList(e.target===tabs.children[1]);
  };
  function filter(){
    const term=search.value.trim().toLowerCase();
    let count=0;
    for(const button of (library?grid:list).children){
      button.hidden=!(button.textContent+' '+(button.dataset.prop??'')).toLowerCase().includes(term);
      if(!button.hidden)count++;
    }
    heading.textContent=count?name+' · '+count:term?'No matches':'No '+name.toLowerCase()+' on this floor';
  }
  search.oninput=filter;
  list.onclick=e=>{
    const button=e.target.closest('button');
    if(button)choose(entries[button.dataset.entry]);
  };
  function show(mode,rows){
    name={paths:'Paths',items:'Items',lights:'Lights'}[mode];
    entries=rows;
    search.placeholder='Find '+name.toLowerCase()+(mode==='lights'?'':' or room');
    list.replaceChildren(...rows.map(({title,detail},i)=>{
      const button=document.createElement('button'),small=document.createElement('small');
      button.dataset.entry=i;button.textContent=title;small.textContent=detail;
      button.append(small);return button;
    }));
    modeName=mode;tabs.hidden=mode!=='items';
    switchList(mode==='items'&&library);
  }
  function select(id,index){
    const i=entries.findIndex(row=>row.id===id&&row.index===index);
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const button=list.children[i];
    if(button&&!library){
      button.setAttribute('aria-current','true');
      if(button.hidden){search.value='';filter();}
      const parent=panel.parentElement;
      const rect=button.getBoundingClientRect(),box=parent.getBoundingClientRect();
      if(rect.top<box.top+80||rect.bottom>box.bottom)parent.scrollTop+=rect.top-box.top-box.height/2;
    }
    return entries[i];
  }
  return {show,select,reset(){library=false;search.value='';}};
}
