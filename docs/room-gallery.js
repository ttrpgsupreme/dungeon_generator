import {profiles} from '../src/content/composition.js';
import {THEMES} from '../src/content/themes.js';
import {drawDesign} from '../src/illustration/room-design.js';
import {fixture,cases} from '../tests/design-fixtures.js';

const $=id=>document.getElementById(id),main=document.querySelector('main');
for(const [id,t] of Object.entries(THEMES))$('site').add(new Option(t.name,id));
for(const [id,[w,h]] of Object.entries(cases))$('shape').add(new Option(id+' '+w+' × '+h,id));
$('shape').value='hall';
for(const [key,name] of Object.entries({zones:'Functional zones',routes:'Circulation',anchors:'Wall anchors',fronts:'Interaction areas',footprints:'Footprints',scores:'Scores'})){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.name=key;input.checked=key==='scores';
  label.append(input,name);$('layers').append(label);
}
let page=0;
const filtered=()=>[...profiles.values()].filter(p=>(!$('site').value||p.theme===$('site').value)&&
  [p.name,p.pattern,p.focus].join(' ').toLowerCase().includes($('find').value.toLowerCase()));
const seeds=()=>$('seeds').value.split(',').map(s=>s.trim()).slice(0,5);
const shapes=()=>$('shape').value?[$('shape').value]:Object.keys(cases);
function element(parent,tag,value){
  const el=document.createElement(tag);if(value)el.textContent=value;parent.append(el);return el;
}
function update(){
  const debug=Object.fromEntries([...document.querySelectorAll('input:checked')].map(i=>[i.name,true]));
  const matches=filtered(),count=shapes().length>1?1:4;
  page=Math.max(0,Math.min(page,Math.ceil(matches.length/count)-1));
  $('page').textContent=matches.length+' templates · page '+(page+1)+' / '+Math.ceil(matches.length/count);
  main.replaceChildren();
  for(const p of matches.slice(page*count,page*count+count)){
    const group=element(main,'section');
    element(group,'h2',THEMES[p.theme].name+' / '+p.name);
    element(group,'small','Required · '+p.required.join(', '));
    for(const shape of shapes())for(const seed of seeds()){
      const {room,solution}=fixture(p,shape,seed);
      element(group,'p',seed+' · '+shape+' · '+room.w+' × '+room.h);
      const row=element(group,'article');
      for(const plan of solution.candidates){
        const card=element(row,'figure');element(card,'strong',p.layouts[plan.index].name);
        const c=element(card,'canvas');c.width=c.height=440;
        drawDesign(c,room,plan,solution.space,debug);
        const status=plan.invalid??((plan.compact?'Compact · ':'')+plan.assets.length+' items'+(debug.scores?' · '+plan.score.toFixed(1)+'/100':''));
        const caption=element(card,'figcaption',status);if(plan.invalid)caption.className='bad';
        if(debug.zones)element(card,'small',p.layouts[plan.index].zones.map(z=>z.name).join(' · '));
        card.title=plan.assets.map(o=>o.type+' / '+o.zone).join('\n');
      }
    }
  }
}
$('prev').onclick=()=>{page--;update();scrollTo(0,0);};
$('next').onclick=()=>{page++;update();scrollTo(0,0);};
document.querySelector('header').onchange=()=>{page=0;update();};
$('find').oninput=()=>{page=0;update();};
update();

// Pixel baselines stay local to this browser to avoid cross-platform
// antialiasing differences. A review run never overwrites the reference.
async function regression(record){
  const key='delve-design-v1',baseline=JSON.parse(localStorage.getItem(key)??'{}');
  const c=document.createElement('canvas');c.width=c.height=144;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  const errors=[];let count=0;
  $('record').disabled=$('compare').disabled=true;
  try{
    for(const p of profiles.values()){
      const {room,solution}=fixture(p);
      for(const plan of solution.candidates){
        drawDesign(c,room,plan,solution.space);
        const pixels=new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer);
        let hash=2166136261;
        for(const pixel of pixels)hash=Math.imul(hash^pixel,16777619);
        const id=p.id+'/'+plan.index;
        if(record)baseline[id]=hash;
        else if(baseline[id]!==hash)errors.push(p.theme+' / '+p.name+' / '+p.layouts[plan.index].name);
        count++;
      }
      if(count%50===0){$('progress').textContent=count+' checked';await new Promise(requestAnimationFrame);}
    }
    if(record)localStorage.setItem(key,JSON.stringify(baseline));
    $('progress').textContent=count+(record?' captured':' checked · '+errors.length+' changed or missing');
    if(errors.length){const report=document.createElement('details');element(report,'summary','Review differences');for(const msg of errors)element(report,'p',msg);main.prepend(report);}
  }finally{$('record').disabled=$('compare').disabled=false;}
}
$('record').onclick=()=>regression(true);$('compare').onclick=()=>regression(false);

