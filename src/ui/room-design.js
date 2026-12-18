import {compose} from '../core/furnish.js';
import {profileFor} from '../content/composition.js';
import {drawDesign} from '../illustration/room-design.js';
import {escapeHTML as h} from '../core/random.js';

export function designPanel(d,r){
  const profile=profileFor(d,r),saved=r.design??{},current=r.composition;
  const field=(label,name,options,initial)=>`<label>${label}<select name="${name}">${Object.entries(options).map(([k,v])=>
    `<option value="${h(k)}" ${String(saved[name]??initial)===k?'selected':''}>${h(v)}</option>`).join('')}</select></label>`;
  const layouts=Object.fromEntries(profile.layouts.map((p,i)=>[i,p.name]));
  return `<details class="da-inventory df-design"><summary>Room design</summary>
    <form class="df-compose"><fieldset ${r.locked?'disabled':''}>
    <small>${r.locked?'Unlock the room to redesign it.':current?.warning?h(current.warning):current?
      'Current &middot; '+h(layouts[current.index])+(current.compact?' (compact)':''):'Existing furnishings'}</small>
    ${field('Arrangement','layout',{auto:'Automatic',...layouts},'auto')}
    <div class="df-plans"></div>
    <label>Density <output class="df-density">${Number(r.density??d.settings.density)}%</output><input type="range" name="density" min="10" max="100" step="5" value="${Number(r.density??d.settings.density)}"></label>
    <div class="df-design-grid">
    ${field('Wealth','wealth',{poor:'Poor',ordinary:'Ordinary',wealthy:'Wealthy',extravagant:'Extravagant'},'ordinary')}
    ${field('Condition','condition',{inherit:'Map condition',pristine:'Pristine',maintained:'Well used',overcrowded:'Crowded',abandoned:'Abandoned',ruined:'Ruined',evacuated:'Evacuated'},'inherit')}
    ${field('Symmetry','symmetry',{inherit:'By purpose',organic:'Organic',balanced:'Balanced',formal:'Formal'},'inherit')}
    ${profile.family==='throne'?'<small>Throne faces the principal entrance.</small>':field('Rotate','turn',{0:'Entrance',1:'90°',2:'180°',3:'270°'},0)}
    </div>
    ${profile.family==='throne'?'':field('Focal point','anchor',{auto:'By arrangement',head:'Head wall',left:'Left side',right:'Right side',center:'Centre',point:'Pick on preview'},'auto')}
    <small class="df-plan-hint"></small>
    <button class="da-primary" type="submit">Regenerate furnishings</button>
    <button name="decor" type="submit">Regenerate decorations only</button>
    <small>New items are protected. Select an item in Items to change its lock.</small>
    <div role="alert" class="da-room-error"></div>
    </fieldset></form></details>`;
}
export function readDesign(form){
  const raw=Object.fromEntries(new FormData(form));
  return {...raw,turn:Number(raw.turn??0),density:Number(raw.density),fx:Number(form.dataset.fx),fy:Number(form.dataset.fy)};
}
export function initDesign(panel,d,r){
  const form=panel.querySelector('.df-compose'),plans=form.querySelector('.df-plans');
  form.dataset.fx=r.design?.fx??r.cx-r.x;form.dataset.fy=r.design?.fy??r.cy-r.y;
  const {layout,anchor}=form.elements;
  function render(){
    if(!panel.open||r.locked)return;
    const solution=compose(d,{...r,revision:(r.revision??0)+1},{preview:true,settings:readDesign(form)});
    plans.replaceChildren();
    const point=anchor?.value==='point';
    form.querySelector('.df-plan-hint').textContent=point?'Click a floor square to aim the focus. Blocked positions snap to a free square.':'Select a preview or use Automatic for a scored choice.';
    for(const plan of solution.candidates){
      const card=document.createElement('button'),canvas=document.createElement('canvas');
      card.type='button';card.className='df-plan';card.setAttribute('aria-pressed',String(String(plan.index)===layout.value));
      canvas.width=canvas.height=240;
      const pick=drawDesign(canvas,r,plan,solution.space,{},d.settings.palette,d.settings.iconSet);
      const name=solution.profile.layouts[plan.index].name;
      const items=plan.assets.reduce((total,a)=>total+1+(a.top?.length??0),0);
      card.append(canvas,document.createTextNode(name+(plan.invalid?' · unavailable':' · '+items+' items'+(plan.compact?' · compact':''))));
      card.title=plan.invalid??name;
      card.onclick=e=>{
        layout.value=String(plan.index);
        if(point&&e.target===canvas){
          const rect=canvas.getBoundingClientRect();
          const [x,y]=pick((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
          if(r.cells.some(([u,v])=>u===r.x+x&&v===r.y+y)){form.dataset.fx=x;form.dataset.fy=y;}
        }
        render();
      };
      plans.append(card);
    }
  }
  let pending;
  form.elements.density.oninput=()=>{
    clearTimeout(pending);
    pending=setTimeout(render,120);
  };
  panel.ontoggle=render;form.onchange=()=>{clearTimeout(pending);render();};
}

