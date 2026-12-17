import {escapeHTML as h} from '../core/random.js';
import {networkLayout,localLayout,familyLayout} from '../world/network.js';
import {portrait} from './portraits.js';

const colors={kin:'#ebbc75',partner:'#ed8fa4',faction:'#69bdcc',work:'#90cea1',rent:'#bfa2f3'};
let instance=0;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

export function residentMap(svg,onSelect){
  const prefix='resident-'+(++instance)+'-';
  const id=k=>'url(#'+prefix+k+')';
  let layout,scene,x=0,y=0,k=1,fitScale=1,selected,enabled,links=[],nodes=[],blocks=[];
  const stage=svg.parentElement,readout=stage.closest('.df-residents').querySelector('output');
  const peek=stage.querySelector('.df-map-peek');
  const size=()=>({w:svg.clientWidth||800,h:svg.clientHeight||500});
  // At town scale the medallions can be less than ten pixels across.
  // Add the detailed faces only inside the viewport as we approach a group.
  let pending=0;
  function revealFaces(){
    pending=0;
    if(k<.38||!svg.isConnected)return;
    const {w,h}=size();
    for(const node of nodes){
      if(node.drawn)continue;
      const {person,el}=node,pt=layout.points.get(person);
      const u=x+k*pt.x,v=y+k*pt.y,margin=80*k+60;
      if(u< -margin||u>w+margin||v< -margin||v>h+margin)continue;
      el.querySelector('.df-likeness').innerHTML=portrait({...person.m,role:person.job??person.m.role})
        .replace('<svg ','<svg x="-31" y="-31" width="62" height="62" ');
      node.drawn=true;
    }
  }
  function paint(){
    if(k>=.38&&!pending)pending=requestAnimationFrame(revealFaces);
    scene.setAttribute('transform',`translate(${x} ${y}) scale(${k})`);
    svg.dataset.detail=k<.38?'far':k<.83?'mid':'near';
    svg.style.setProperty('--label-size',clamp(12/k,13,27)+'px');
    svg.style.setProperty('--group-size',clamp(12/k,15,34)+'px');
    stage.style.backgroundPosition=`${x}px ${y}px,center`;
    readout.textContent=Math.round(k*100)+'%';
  }
  function center(pt,zoom){
    const {w,h}=size();
    k=clamp(zoom,fitScale*.55,3.5);x=w/2-pt.x*k;y=h/2-pt.y*k;paint();
  }
  function fit(){
    const {w,h}=size();
    fitScale=Math.min(1.35,(w-16)/layout.width,(h-16)/layout.height);
    fitScale=Math.max(.01,fitScale);
    center({x:layout.width/2,y:layout.height/2},fitScale);
  }
  function zoom(factor,cx=size().w/2,cy=size().h/2){
    const next=clamp(k*factor,fitScale*.55,3.5);
    x=cx-(cx-x)*next/k;y=cy-(cy-y)*next/k;k=next;paint();
  }
  function show(p){
    const pt=layout.points.get(p);
    if(pt)center(pt,Math.max(k,1.05));
  }
  function group(i){
    const b=blocks[i],{w,h}=size();
    if(b)center({x:b.x+b.w/2,y:b.y+b.height/2},Math.min(w/b.w,h/b.height,1.55));
  }
  const incident=new Map(),vertices=new Map(),lit=new Set(),near=new Set();
  function highlight(p){
    for(const el of lit)el.classList.remove('is-lit');
    for(const el of near)el.classList.remove('is-near','is-current');
    lit.clear();near.clear();
    svg.classList.toggle('has-focus',!!p);
    const current=vertices.get(p);
    if(!current)return;
    current.classList.add('is-current');
    near.add(current);
    for(const {edge:{a,b,type},el} of incident.get(p)){
      if(!enabled.has(type))continue;
      lit.add(el);el.classList.add('is-lit');
      near.add(vertices.get(a===p?b:a));
    }
    for(const el of near)el.classList.add('is-near');
  }
  function select(p,types){
    for(const {edge,el} of links){
      if((enabled?.has(edge.type)??true)!==types.has(edge.type))el.style.display=types.has(edge.type)?'':'none';
    }
    enabled=new Set(types);selected=p;highlight(p);
  }
  function draw(groups,edges,hub,mode,familyOrder){
    const {w,h:height}=size();
    const tree=mode==='tree';
    const families=!hub&&mode==='family'&&familyOrder;
    svg.classList.toggle('is-households',families);
    layout=tree?familyLayout(groups.flatMap(g=>g.members)):
      hub?localLayout(hub,[...new Set(groups.flatMap(g=>g.members))],w/height):networkLayout(groups,w/height,families);
    svg.classList.toggle('is-local',!!hub);
    svg.dataset.group=mode;
    svg.classList.toggle('is-busy',!!hub&&layout.points.size>16);
    blocks=layout.blocks;
    const defs=Object.entries(colors).map(([type,color])=>`<marker id="${prefix+type}" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10L2 5Z" fill="${color}"/></marker>`).join('');
    const clusters=blocks.map((b,i)=>`<g class="df-cluster" transform="translate(${b.x} ${b.y})">
      <rect x="6" y="5" width="${b.w-12}" height="${b.height-10}" rx="28"/>
      <text data-cluster="${i}" x="${b.w/2}" y="30">${h(b.label.replace(/ household$/,'').slice(0,Math.floor(b.w/14)))}<title>${h(b.label)} · ${b.points.length}</title></text></g>`).join('');
    const shown=edges.filter(e=>(!tree||e.type==='partner'||e.label==='Parent of'||e.label==='Cousins'||e.label==='Siblings'&&
      !e.a.m.relatives?.some(t=>t.relation==='Parent'))&&
      (!hub||hub===e.a||hub===e.b)&&layout.points.has(e.a)&&layout.points.has(e.b));
    const parents=new Map();
    if(tree||families)for(const {a,b,label} of shown){
      if(label!=='Parent of')continue;
      const list=parents.get(b)??[];
      list.push(layout.points.get(a));
      parents.set(b,list);
    }
    const paths=shown.map(({a,b,type,label,both})=>{
      const s=layout.points.get(a),t=layout.points.get(b);
      const dx=t.x-s.x,dy=t.y-s.y,len=Math.hypot(dx,dy),u=dx/len,v=dy/len;
      const bend=tree||families&&type==='partner'?0:type==='faction'?Math.min(len*.24,100):type==='work'||type==='rent'?
        (a.id<b.id?1:-1)*(type==='rent'?70:-50):hub?0:type==='partner'?-14:len>175?22:0;
      const mx=(s.x+t.x)/2-v*bend,my=(s.y+t.y)/2+u*bend;
      function trim(pt){
        const f=36/Math.hypot(mx-pt.x,my-pt.y);
        return {x:pt.x+(mx-pt.x)*f,y:pt.y+(my-pt.y)*f};
      }
      const l=trim(s),r=trim(t);
      let path=`M${l.x} ${l.y} Q${mx} ${my} ${r.x} ${r.y}`;
      if((tree||families)&&label==='Parent of'&&dy>=140){
        const pair=parents.get(b);
        const joint=pair.reduce((sum,pt)=>sum+pt.x,0)/pair.length;
        const top=pair.length===2?s.y:s.y+81;
        path=`M${joint} ${top} V${t.y-(tree?76:54)} H${t.x} V${t.y-36}`;
      }
      const indirect=families&&type==='kin'&&label!=='Parent of'&&(parents.has(a)||parents.has(b));
      return `<g class="df-edge df-${type}${indirect?' df-indirect':''}" style="--edge:${colors[type]}"><title>${h(a.m.name+' · '+label+' · '+b.m.name)}</title>
        <path d="${path}" marker-end="${id(type)}" ${both?'marker-start="'+id(type)+'"':''}/>
        <text x="${(l.x+r.x+2*mx)/4}" y="${(l.y+r.y+2*my)/4-6}">${h(label)}</text></g>`;
    }).join('');
    const entries=[...layout.points];
    const faces=entries.map(([p,pt])=>{
      const name=h(p.m.name),first=h(p.m.name.split(' ')[0]);
      return `<g class="df-vertex" data-person="${p.id}" role="button" tabindex="0" aria-label="${name}" transform="translate(${pt.x} ${pt.y})">
        <title>${name} · ${h(p.job??p.m.role)} · ${h(p.m.dossier?.age??'')}</title>
        <circle r="33"/><g class="df-likeness" clip-path="${id('clip')}"><path fill="${['#c7a378','#a0b8a7','#bd8e7e','#c4b79c'][p.id%4]}" d="M-26 26Q-24 5 0 5T26 26ZM-12-10a12 12 0 1 0 24 0a12 12 0 1 0-24 0"/></g>
        <text y="52">${first}</text>${tree?`<text class="df-surname" y="70">${h(p.m.relation)} · ${h(p.m.dossier?.age??'')}</text>`:hub||mode!=='family'?`<text class="df-surname" y="70">${h(p.m.name.split(' ').slice(1).join(' '))}</text>`:''}</g>`;
    }).join('');
    svg.innerHTML=`<defs>${defs}<clipPath id="${prefix}clip"><circle r="30"/></clipPath></defs><g class="df-scene">${clusters}${paths}${faces}</g>`;
    scene=svg.querySelector('.df-scene');
    links=Array.from(scene.querySelectorAll('.df-edge'),(el,i)=>({el,edge:shown[i]}));
    nodes=Array.from(scene.querySelectorAll('.df-vertex'),(el,i)=>({el,person:entries[i][0]}));
    enabled=null;vertices.clear();incident.clear();near.clear();lit.clear();
    for(const {person,el} of nodes){
      vertices.set(person,el);incident.set(person,[]);
    }
    for(const link of links){
      incident.get(link.edge.a).push(link);
      incident.get(link.edge.b).push(link);
    }
    fit();
  }
  const pointers=new Map();
  let moved=false,target;
  function gesture(){
    const [a,b]=pointers.values();
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:a;
  }
  svg.addEventListener('wheel',e=>{
    e.preventDefault();
    const bounds=svg.getBoundingClientRect();
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.002),e.clientX-bounds.left,e.clientY-bounds.top);
  },{passive:false});
  svg.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    peek.hidden=true;
    if(!pointers.size){moved=false;target=e.target.closest('[data-person],[data-cluster]');}
    else moved=true;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('dragging');
  });
  svg.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const prev=gesture();
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const next=gesture();
    if(!moved&&Math.hypot(next.x-prev.x,next.y-prev.y)<3){
      pointers.set(e.pointerId,prev);return;
    }
    moved=true;
    x+=next.x-prev.x;y+=next.y-prev.y;
    if(prev.d&&next.d){
      const r=svg.getBoundingClientRect();zoom(next.d/prev.d,next.x-r.left,next.y-r.top);
    }else paint();
  });
  function end(e){
    if(!pointers.delete(e.pointerId)||pointers.size)return;
    svg.classList.remove('dragging');
    if(!moved&&e.type==='pointerup'){
      if(target?.hasAttribute('data-cluster'))group(Number(target.dataset.cluster));
      else onSelect(target?Number(target.dataset.person):null);
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(name,end);
  svg.addEventListener('pointerover',e=>{
    const el=e.target.closest('[data-person]');
    if(el&&!pointers.size&&!el.contains(e.relatedTarget)&&e.pointerType!=='touch'){
      const p=nodes.find(n=>n.el===el)?.person;
      if(!p)return;
      if(!svg.classList.contains('is-local'))highlight(p);
      const box=svg.getBoundingClientRect();
      peek.style.left=e.clientX-box.left>box.width/2?'14px':'auto';
      peek.style.right=peek.style.left==='auto'?'14px':'auto';
      peek.textContent=[p.m.name,p.job??p.m.role,p.m.dossier?.age,p.room?.name].filter(Boolean).join(' · ');
      peek.hidden=false;
    }
  });
  svg.addEventListener('pointerout',e=>{
    const el=e.target.closest('[data-person]');
    if(el&&!el.contains(e.relatedTarget)){peek.hidden=true;highlight(selected);}
  });
  svg.addEventListener('keydown',e=>{
    const target=e.target.closest('[data-person]');
    if(target&&['Enter',' '].includes(e.key))onSelect(Number(target.dataset.person));
    else if(e.key==='0')fit();
    else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?.8:1.25);
    else if(e.key.startsWith('Arrow')){
      x+=e.key==='ArrowLeft'?65:e.key==='ArrowRight'?-65:0;
      y+=e.key==='ArrowUp'?65:e.key==='ArrowDown'?-65:0;paint();
    }else return;
    e.stopPropagation();e.preventDefault();
  });
  return {draw,select,zoom,fit,show,group};
}
