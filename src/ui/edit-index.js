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

export function editIndex(root,choose){
  const panel=root.querySelector('.df-objects'),search=panel.querySelector('input'),
    list=panel.querySelector('.df-object-list'),heading=panel.querySelector('.da-eyebrow');
  let entries=[],name='';
  function filter(){
    const term=search.value.trim().toLowerCase();
    let count=0;
    for(const button of list.children){
      button.hidden=!button.textContent.toLowerCase().includes(term);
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
    filter();
  }
  function select(id,index){
    const i=entries.findIndex(row=>row.id===id&&row.index===index);
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const button=list.children[i];
    if(button){
      button.setAttribute('aria-current','true');
      if(button.hidden){search.value='';filter();}
      const parent=panel.parentElement;
      const rect=button.getBoundingClientRect(),box=parent.getBoundingClientRect();
      if(rect.top<box.top+80||rect.bottom>box.bottom)parent.scrollTop+=rect.top-box.top-box.height/2;
    }
    return entries[i];
  }
  return {show,select,reset(){search.value='';}};
}
