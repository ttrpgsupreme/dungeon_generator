import {insertBend} from '../core/waypoints.js';
import {editIndex,editEntries} from './edit-index.js';
import {itemName} from '../content/item-names.js';
import {changeLight,lightsFor,presets,darknessFor} from '../core/lighting.js';
import {floorSet,doorways} from '../core/geometry.js';
import {dimensions,bounds} from '../core/footprint.js';
import {editTop,toWorld,toLocal,topSlot} from '../core/tabletop.js';
import {supports,tabletop} from '../content/composition.js';
import {connectPaths,planConnector,newItem,addItem,resizeItem,layout,editPath,setPathWidth,setDoorCount,planPath,setDoor,doorTypes,removeItem,moveItem,placeItem,footprint,freeTiles} from '../core/map-edit.js';
import {openYard} from '../core/geometry.js';

const green='#08695a',gold='#af5e13',red='#b83830';
const distance=(x,y,p)=>Math.hypot(p.x-x,p.y-y);
function lineDistance(x,y,line){
  let best=Infinity;
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1],dx=line[i][0]-u,dy=line[i][1]-v;
    const t=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1)));
    best=Math.min(best,Math.hypot(x-u-t*dx,y-v-t*dy));
  }
  return best;
}

export function mapTools(root,{read,floor,save,status,focus}){
  const layer=root.querySelector('.da-edit-layer'),bar=root.querySelector('.da-edit-bar');
  const canvas=root.querySelector('.da-map');
  let lights=[],selectedLight,adding=false,lightFloor;
  let mode='',active,item,graph,doors,spans,model,level,drag;
  const unit=()=>canvas.getBoundingClientRect().width/(model.levels[level].width+4)||10;
  function position(e){
    const rect=canvas.getBoundingClientRect();
    return {x:(e.clientX-rect.left)/unit()-2,y:(e.clientY-rect.top)/unit()-2};
  }
  const current=()=>graph.paths.find(p=>p.c.id===active);
  const room=id=>graph.rooms.find(r=>r.id===id);
  function node(tag,attrs){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    layer.append(el);return el;
  }
  function line(points,color,w=3,dash=''){
    node('polyline',{points:points.join(' '),fill:'none',stroke:color,'stroke-width':w,
      'stroke-linejoin':'round','stroke-linecap':'round','stroke-dasharray':dash,'vector-effect':'non-scaling-stroke'});
  }
  function dot(p,r,color,fill='#fff9e7'){
    return node('circle',{cx:p.x,cy:p.y,r:r/unit(),fill,stroke:color,'stroke-width':2,'vector-effect':'non-scaling-stroke'});
  }
  function tile([x,y],color,opacity){
    node('rect',{x:x+.035,y:y+.035,width:.93,height:.93,fill:color,opacity,rx:.1});
  }
  function nearestPath(x,y,paths){
    let best;
    for(const {c} of paths)c.path.forEach(([u,v],index)=>{
      if(graph.owners.has(u+','+v))return;
      const dist=Math.hypot(x-u-.5,y-v-.5);
      if(!best||best.dist>dist)best={id:c.id,index,point:[u,v],dist};
    });
    return best;
  }
  function pathAnchor(x,y,exclude){
    const hit=nearestPath(x,y,graph.paths.filter(p=>p.c.id!==exclude));
    const wall=graph.sides.reduce((best,t)=>!best||distance(x,y,t)<distance(x,y,best)?t:best,null);
    const limit=Math.max(1,10/unit());
    if(hit&&hit.dist<=limit&&(!wall||hit.dist<distance(x,y,wall)))return hit;
    if(wall&&distance(x,y,wall)<=limit)return {edge:wall.edge};
  }
  function bend(p){
    if(!p.line.length)return null;
    const [x,y]=p.line[Math.floor(p.line.length/2)];
    return p.ends.every(m=>distance(x,y,m)*unit()>15)?{x,y}:null;
  }
  function paint(){
    layer.replaceChildren();
    if(!mode)return;
    if(mode==='lights'){
      for(const l of lights){
        const on=l.id===selectedLight;
        dot(l,on?9:5.5,on?'#fff':'#382517',l.color);
        dot(l,1.5,'#fff','#fff');
      }
      return;
    }
    if(mode==='items'){
      if(item)for(const p of item.free)tile(p,green,.21);
      for(const r of graph.rooms)r.assets.forEach((a,i)=>{
        const on=item?.id===r.id&&item.index===i;
        if(on)node('rect',{...bounds(a),fill:gold,'fill-opacity':.16,stroke:gold,'stroke-width':2,'vector-effect':'non-scaling-stroke'});
        const rad=Math.max(2.4,Math.min(8,unit()*.39));
        dot(a,rad,on?gold:green,'none').setAttribute('opacity',a.top?.length?.25:on?1:.63);
        if(on&&a.top?.[item.child]){
          const o=a.top[item.child],p=toWorld(a,o);
          node('rect',{x:p.x-o.size/2,y:p.y-o.size/2,width:o.size,height:o.size,fill:'none',stroke:gold,'stroke-width':.045});
        }
      });
      return;
    }
    const chosen=current();
    for(const p of graph.paths)if(p!==chosen){
      line(p.line,green,2.4,'4 5');
      for(const m of p.ends)dot(m,4.1,doors.get(m.edge)==='secret'?'#744284':green,doors.has(m.edge)?'#fff9e7':'#9ed6c3');
    }
    if(chosen){
      line(chosen.line,'#fff9e7',6);line(chosen.line,green,3.5);
      for(const [x,y] of chosen.c.bends??[])dot({x:x+.5,y:y+.5},6,gold);
      const mid=chosen.c.bends?.length?null:bend(chosen);
      if(mid){
        const r=6/unit(),{x,y}=mid;
        node('polygon',{points:[[x-r,y],[x,y-r],[x+r,y],[x,y+r]].join(' '),fill:gold,
          stroke:'white','stroke-width':1.5,'vector-effect':'non-scaling-stroke'});
      }
      for(const m of chosen.ends){
        const span=spans.get(m.edge);
        if(span?.slots.length>1)line([span.start,span.end],doors.get(m.edge)==='secret'?'#744284':green,4);
        dot(m,9,'#fff8e4',doors.get(m.edge)==='secret'?'#744284':green);
        node('text',{x:m.x,y:m.y,'font-size':11/unit(),'font-weight':700,'text-anchor':'middle',
          fill:'white',dy:3.8/unit()}).textContent=m.side.toUpperCase();
      }
    }
  }
  let stamp=null,shortcut=false;
  function arm(type,native=false){
    if(!type&&!stamp)return;
    stamp=type;
    if(type)item=null;
    if(type&&!native)root.classList.remove('df-browse','da-side-open');
    for(const b of root.querySelectorAll('[data-prop]'))b.setAttribute('aria-pressed',b.dataset.prop===type);
    toolbar();paint();
    if(type)status('Place '+itemName(type)+(tabletop.has(type)?' on furniture or a free square.':' on a free room square.'));
  }
  function drop(e,commit){
    if(!stamp||mode!=='items')return;
    const {x,y}=position(e),type=stamp;
    paint();
    try{
      const {id,index,asset,child,slot}=newItem(model,level,type,x,y);
      if(slot)dot(toWorld(asset,slot),5,green);else tile(footprint(asset)[0],green,.55);
      status('Place '+itemName(type)+(slot?' on '+itemName(asset.type):' in '+room(id).name));
      if(commit){
        arm(null);
        save(()=>{
          const next=addItem(model,level,type,x,y);
          item={id,index,child,free:[]};return model=next;
        },'Item placed.');
      }
    }catch(err){tile([Math.floor(x),Math.floor(y)],red,.54);status(err.message,true);}
  }
  const indexPanel=editIndex(root,entry=>{
    if(drag||model!==read()||root.classList.contains('da-busy'))return;
    adding=false;
    if(mode==='paths')active=entry.id;
    if(mode==='items')item={id:entry.id,index:entry.index,free:freeTiles(model,entry.id,entry.index)};
    if(mode==='lights')selectedLight=entry.id;
    toolbar();paint();focus(entry.bounds);
  },arm,()=>model.settings);
  function clear(){
    if(drag)return;
    if(stamp)arm(null);
    active=item=selectedLight=null;adding=false;shortcut=false;
    toolbar();paint();status('');
  }
  let turns=Promise.resolve();
  function updateTop(patch){
    const {id,index,child}=item;
    return save(()=>{
      const next=editTop(model,id,index,child,patch);
      if(!patch)delete item.child;
      return model=next;
    },patch?'Tabletop updated.':'Tabletop object removed.');
  }
  function sizeSelected(direction,axis='both'){
    const target=item;
    if(!target||drag)return;
    turns=turns.then(()=>{
      if(target!==item||model!==read()||drag)return;
      const {id,index}=target,[w,h]=dimensions(room(id).assets[index]);
      const step=direction*.25;
      if(target.child!=null)return updateTop({size:room(id).assets[index].top[target.child].size+step});
      return save(()=>model=resizeItem(model,id,index,w+(axis==='depth'?0:step),h+(axis==='width'?0:step)),'Item resized.');
    });
  }
  function rotateSelected(direction){
    const target=item;
    if(!target||drag)return;
    turns=turns.then(()=>{
      if(target!==item||model!==read()||drag)return;
      const {id,index}=target,a=room(id).assets[index];
      if(target.child!=null)return updateTop({rotation:(a.top[target.child].rotation+360+direction*90)%360});
      return save(()=>model=moveItem(model,id,index,a.x,a.y,direction),'Item rotated.');
    });
  }
  function removeSelected(){
    if(mode!=='items'||!item||drag||model!==read())return;
    const {id,index}=item;
    if(item.child!=null)return updateTop(null);
    const name=itemName(room(id).assets[index].type);
    save(()=>{
      const next=removeItem(model,id,index);
      item=null;
      return model=next;
    },name+' removed. Undo to restore.');
  }
  function toolbar(){
    bar.replaceChildren();
    function add(tag,text){
      const el=document.createElement(tag);el.textContent=text;bar.append(el);return el;
    }
    const entry=indexPanel.select(mode==='items'?item?.id:mode==='lights'?selectedLight:active,item?.index);
    add('div',{paths:'Path',items:'Item',lights:'Light'}[mode]+' inspector').className='da-eyebrow';
    add('h2',entry?.title??(adding?'Place a light':'Select '+(mode==='items'?'an item':mode==='paths'?'a path':'a light')));
    if(entry){
      add('p',entry.detail);
      const row=add('div','');row.className='df-selection';
      const zoom=add('button','Focus'),reset=add('button','Deselect');
      row.append(zoom,reset);zoom.onclick=()=>focus(entry.bounds);reset.onclick=clear;
    }
    if(mode==='lights'){
      const label=add('label',''),slider=document.createElement('input');
      slider.type='range';slider.min='0';slider.max='100';slider.step='1';
      slider.value=Math.round(darknessFor(model.levels[level])*100);
      slider.setAttribute('aria-label','Scene darkness');
      slider.style.cssText='width:100%;accent-color:#d6ad66;cursor:pointer';
      const title=document.createElement('span');
      label.style.display='block';label.append(title,slider);
      slider.oninput=()=>title.textContent='Scene darkness · '+slider.value+'%';
      slider.oninput();
      slider.onchange=()=>{
        const value=slider.valueAsNumber/100;
        save(()=>{
          const next=structuredClone(model);
          next.levels[level].darknessLevel=value;
          return model=next;
        },'Scene darkness updated for this floor.');
      };
      const light=lights.find(l=>l.id===selectedLight);
      const place=add('button',adding?'Cancel placement':'+ Add light');
      place.dataset.addLight='true';
      place.onclick=()=>{adding=!adding;if(adding)root.classList.remove('da-side-open');selectedLight=null;toolbar();paint();};
      if(!light){
        add('span',adding?'Click a floor square to place a torch.':'Select a light to customize it or drag to move.');
        return;
      }
      const update=(patch,message='Lighting updated.')=>save(()=>{
        const next=changeLight(model,level,light.id,patch?{...light,...patch}:null);
        if(!patch)selectedLight=null;
        return model=next;
      },message);
      const type=add('select','');
      type.setAttribute('aria-label','Light type');
      for(const [id,preset] of Object.entries(presets))type.append(new Option(preset.name,id));
      type.value=light.type;
      type.onchange=()=>update({...presets[type.value],type:type.value});
      const color=add('input','');color.type='color';color.value=light.color;
      color.setAttribute('aria-label','Light color');
      color.onchange=()=>update({color:color.value});
      for(const field of ['bright','dim']){
        const label=add('label',field==='dim'?'Dim ft':'Bright ft');
        const range=document.createElement('input');
        range.type='number';range.min=field==='dim'?1:0;range.max=120;range.value=light[field];
        range.onchange=()=>{
          const n=range.valueAsNumber;
          if(!range.checkValidity()||!Number.isFinite(n)||(field==='dim'?n<=light.bright:n>=light.dim)){
            range.value=light[field];status('Bright range must be smaller than dim range (up to 120 ft).',true);return;
          }
          update({[field]:n});
        };
        label.append(range);
      }
      add('button','Remove').onclick=()=>update(null,'Light removed.');
      return;
    }
    if(mode==='paths'){
      const p=current();
      const branch=add('button',shortcut?'Cancel path':'+ Add path');
      branch.dataset.shortcut='';
      branch.setAttribute('aria-pressed',String(shortcut));
      branch.onclick=()=>{shortcut=!shortcut;if(shortcut)root.classList.remove('da-side-open');toolbar();paint();status(shortcut?'Drag from a room wall or path to another wall or path.':'');};
      if(shortcut){add('p','Drag from a room wall or path to another wall or path. Gold shows the new route.');return;}
      if(!p){add('p','Choose a passage on the map or in the list. Drag its line to bend it, or move an endpoint to another wall.');return;}
      const remove=add('button',p.c.roomId?'Delete entrance':'Delete path');
      remove.className='df-delete';remove.dataset.action='delete-path';
      add('h3','Bends');
      add('p','Drag the line to add a bend. Drag a gold point to move it. Alt-drag between paths to add a shortcut.');
      if(p.c.bends?.length){
        const apply=bends=>save(()=>model=editPath(model,p.c.id,{bends}),'Bends updated.');
        p.c.bends.forEach(([x,y],i)=>{
          const remove=add('button','Remove bend '+(i+1)+' / '+x+', '+y);
          remove.onclick=()=>apply(p.c.bends.filter((_,j)=>j!==i));
        });
        if(p.c.bends.length>1)add('button','Clear all bends').onclick=()=>apply([]);
      }
      add('h3','Path width');
      const widths=add('div','');
      widths.className='df-widths';
      widths.setAttribute('role','group');
      widths.setAttribute('aria-label','Path width in feet');
      for(let n=1;n<=5;n++){
        const button=add('button',String(n*5));
        widths.append(button);
        button.dataset.width=n;
        button.setAttribute('aria-label',n*5+' feet');
        button.setAttribute('aria-pressed',String(p.c.width===n));
        button.onclick=()=>{
          if(n!==p.c.width)save(()=>model=setPathWidth(model,p.c.id,n),'Path width set to '+n*5+' ft.');
        };
      }
      const yard=model.levels[level].enclosure&&p.c.outdoor!==false;
      add('p',(p.c.width?p.c.width*5+' ft':'Original width')+(yard?' across open ground.':' where space allows. Openings follow the available wall.'));
      add('h3','Door settings');
      for(const m of p.ends){
        const yard=model.levels[level].enclosure&&openYard(room(m.id));
        const label=add('label',m.side.toUpperCase()+'  /  Room '+room(m.id).number+' - '+room(m.id).name);
        const picker=document.createElement('select');
        label.append(picker);
        picker.dataset.end=m.side;
        picker.setAttribute('aria-label','Door '+m.side.toUpperCase()+' at room '+room(m.id).number);
        const choices=yard?{yard:'Yard'}:{normal:'Normal',secret:'Secret',none:'No door',locked:'Locked'};
        for(const [value,text] of Object.entries(choices))picker.append(new Option(text,value));
        picker.value=yard?'yard':doors.get(m.edge)??'none';
        picker.disabled=!!yard;
        const span=spans.get(m.edge);
        if(!yard&&span&&picker.value!=='none'){
          const count=document.createElement('select');
          count.dataset.doorCount=m.side;
          count.setAttribute('aria-label','Door count '+m.side.toUpperCase());
          const max=span.slots.length;
          count.append(new Option('Auto ('+max+')',''));
          for(let n=1;n<=max;n++)count.append(new Option(n+' door'+(n===1?'':'s'),n));
          count.value=p.c.doorCounts?.[m.side]?String(span.count):'';
          count.onchange=()=>save(()=>model=setDoorCount(model,p.c.id,m.side,count.value?Number(count.value):null),'Door count updated.');
          const row=add('div','');row.className='df-door-row';
          const field=document.createElement('label');field.textContent='Door count';field.append(count);
          label.before(row);row.append(label,field);
          const size=Math.round(max*50/span.count)/10;
          add('small',(max<span.width?'Wall fits '+max*5+' ft. ':'')+
            (span.count===1?'One '+size+' ft door':span.count+' doors at '+size+' ft each')+
            (count.value===''?' (one per square).':'.'));
        }
        picker.onchange=()=>{
          const choice=picker.value;
          save(()=>model=setDoor(model,p.c.id,m.side,choice),choice==='none'?'Passage left open.':choices[choice]+' door set.');
        };
      }
      add('p','Drag A or B to a wall or another path. Purple marks a secret door.');
      if(['secret','locked'].includes(p.c.kind)&&p.c.required)add('span','Required route');
    }else if(mode==='items'){
      if(!item){add('p',stamp?'Click a free room square to place '+itemName(stamp)+'. Esc cancels.':'Open Add items to drag furniture onto a room floor, or select an existing item on the map.');return;}
      const {id,index}=item,a=room(id).assets[index];
      if(supports.has(a.type)){
        const top=a.top??[],child=top[item.child];
        add('h3','Tabletop');
        add('small','Drag small objects onto this surface. Select one below to adjust it.');
        for(const [i,o] of top.entries()){
          const choose=add('button',itemName(o.type)+' · '+o.size+' sq');
          choose.setAttribute('aria-pressed',String(item.child===i));
          choose.onclick=()=>{item.child=i;toolbar();paint();};
        }
        if(child){
          add('button','Select '+itemName(a.type)).onclick=()=>{delete item.child;toolbar();paint();};
          const pad=add('div','');pad.className='df-step';
          for(const [name,u,v] of [['Left',-.25,0],['Right',.25,0],['Up',0,-.25],['Down',0,.25]]){
            const change=add('button',name);pad.append(change);
            change.onclick=()=>updateTop({u:child.u+u,v:child.v+v});
          }
          add('button','Smaller').onclick=()=>sizeSelected(-1);
          add('button','Larger').onclick=()=>sizeSelected(1);
          add('button','Rotate 90°').onclick=()=>rotateSelected(1);
          add('button','Remove '+itemName(child.type)).onclick=removeSelected;
          return;
        }
      }
      const [width,depth]=dimensions(a);
      add('h3','Size in squares');
      for(const [label,n] of [['Width',width],['Depth',depth]]){
        const row=add('div','');row.className='df-item-size';
        const value=document.createElement('span');value.textContent=label+'  '+n;row.append(value);
        for(const sign of [-1,1]){
          const b=add('button',sign<0?'−':'+');row.append(b);
          b.title=(sign<0?'Decrease ':'Increase ')+label.toLowerCase()+' by ¼ square';
          b.disabled=sign<0?n<=.25:n>=12;
          b.onclick=()=>sizeSelected(sign,label.toLowerCase());
        }
      }
      add('p','Shift + scroll to resize · Ctrl + scroll to rotate');
      add('h3','Move one square');
      const pad=add('div','');pad.className='df-step';
      for(const [direction,dx,dy] of [['North',0,-1],['West',-1,0],['East',1,0],['South',0,1]]){
        const step=add('button',direction);pad.append(step);
        try{placeItem(model,id,index,a.x+dx,a.y+dy);}
        catch(err){step.disabled=true;step.title=err.message;}
        step.onclick=()=>save(()=>model=moveItem(model,id,index,a.x+dx,a.y+dy),'Item moved.');
      }
      const rotate=add('button','Rotate 90\u00b0');
      rotate.dataset.rotate='true';
      rotate.onclick=()=>rotateSelected(1);
      const locked=a.fixed??a.manual??false;
      const lock=add('button',locked?'Unlock furniture':'Lock during regeneration');
      lock.setAttribute('aria-pressed',String(locked));
      lock.onclick=()=>save(()=>{
        const next=structuredClone(model);
        next.rooms.find(r=>r.id===id).assets[index].fixed=!locked;
        return model=next;
      },locked?'Item unlocked.':'Item protected during furnishing changes.');
      const remove=add('button','Remove item');
      remove.dataset.removeItem='true';remove.title='Remove this item (Delete)';
      remove.onclick=removeSelected;
      add('p','Green squares show available space. Keep the entire item inside this room and clear of passages.');
    }
  }
  function sync(){
    if(model!==read()||level!==floor()){item=null;active=null;selectedLight=null;adding=false;}
    model=read();level=floor();drag=null;
    bar.hidden=!mode;layer.toggleAttribute('hidden',!mode);
    if(!mode){bar.replaceChildren();layer.replaceChildren();return;}
    if(mode==='lights'){
      lights=lightsFor(model,level);lightFloor=floorSet(model,level);
    }
    graph=layout(model,level);
    indexPanel.show(mode,editEntries(mode,graph,lights));
    doors=doorTypes(model,level);
    if(mode==='paths'){
      spans=doorways(model,level);
      for(const p of graph.paths)for(const m of p.ends){
        const span=spans.get(m.edge);
        if(!span)continue;
        m.x=span.x;m.y=span.y;
        p.line[m.side==='a'?0:p.line.length-1]=[m.x,m.y];
      }
    }
    if(!current())active=null;
    if(!room(item?.id)?.assets[item?.index])item=null;
    if(item&&!room(item.id).assets[item.index].top?.[item.child])delete item.child;
    if(item)item.free=freeTiles(model,item.id,item.index);
    const f=model.levels[level];
    layer.setAttribute('viewBox','-2 -2 '+(f.width+4)+' '+(f.height+4));
    toolbar();paint();
  }
  function start(e){
    drag=null;
    if(stamp){drop(e,true);return true;}
    const {x,y}=position(e);
    if(mode==='lights'){
      const l=lights.filter(l=>distance(x,y,l)*unit()<10).sort((a,b)=>distance(x,y,a)-distance(x,y,b))[0];
      if(!l&&!adding)return false;
      selectedLight=l?.id;
      drag={light:l,placing:!l,x,y};
    }else if(mode==='items'){
      let best=Infinity;
      for(const r of graph.rooms)r.assets.forEach((a,index)=>{
        const d=distance(x,y,a);
        const box=bounds(a);
        const hit=x>=box.x&&x<box.x+box.width&&y>=box.y&&y<box.y+box.height;
        if((hit?d-20:d)<best&&(hit||d<Math.max(.4,7/unit()))){
          best=hit?d-20:d;drag={id:r.id,index,a,x,y};
        }
      });
      if(drag){
        const child=drag.a.top?.findIndex(o=>distance(x,y,toWorld(drag.a,o))<o.size/2);
        if(child>=0)drag.child=child;
        item={id:drag.id,index:drag.index,child:drag.child,free:freeTiles(model,drag.id,drag.index)};
      }
    }else if(shortcut){
      const start=pathAnchor(x,y);
      if(!start){status('Start on a wall or path.',true);return false;}
      drag={connector:true,start};
    }else{
      let best=Infinity;
      const ordered=graph.paths.slice().sort((a,b)=>Number(b.c.id===active)-Number(a.c.id===active));
      for(const p of ordered)for(const m of p.ends){
        const span=spans.get(m.edge);
        const d=(span?lineDistance(x,y,[span.start,span.end]):distance(x,y,m))*unit();
        if(d<(p.c.id===active?10:8)&&d<best){best=d;drag={p,m};}
      }
      const chosen=current(),mid=chosen&&bend(chosen);
      if(!drag&&mid&&distance(x,y,mid)*unit()<8)drag={p:chosen};
      if(!drag)for(const p of ordered){
        const d=lineDistance(x,y,p.line)*unit();
        if(d<Math.max(7,unit()*.42)&&d<best){best=d;drag={p};}
      }
      if(drag){
        const start=nearestPath(x,y,[drag.p]);
        active=drag.p.c.id;
        drag.start=start;
        drag.connector=(shortcut||e.altKey)&&start;
        if(drag.connector)delete drag.m;
        else if(drag.p===chosen){
          const i=(chosen.c.bends??[]).findIndex(([u,v])=>Math.hypot(x-u-.5,y-v-.5)*unit()<8);
          if(i>=0){delete drag.m;drag.handle=i;}
        }
      }
    }
    if(!drag)return false;
    paint();status('');return true;
  }
  function preview(e){
    if(!drag)return;
    const {x,y}=position(e),{a,p,m}=drag;
    paint();drag.apply=null;
    try{
      if(mode==='lights'){
        const u=Math.floor(x),v=Math.floor(y),l=drag.light;
        if(!lightFloor.has(u+','+v))throw new Error('Choose a floor square.');
        if(lights.some(p=>p!==l&&Math.floor(p.x)===u&&Math.floor(p.y)===v))throw new Error('That square already has a light.');
        const pos={x:u+.5,y:v+.5};
        dot(pos,8,'#fff',l?.color??presets.torch.color);
        drag.apply=()=>{
          const id=l?.id??'custom:'+crypto.randomUUID();
          const next=changeLight(model,level,id,{...(l??{type:'torch',...presets.torch}),...pos});
          selectedLight=id;adding=false;return next;
        };
        status(l?'Move light here':'Place torch here');
      }else if(a){
        const {id,index}=drag,u=a.x+x-drag.x,v=a.y+y-drag.y;
        if(drag.child!=null){
          const o=a.top[drag.child],others=a.top.filter(q=>q!==o);
          const slot=topSlot(a,o.type,toLocal(a,x,y),others,[o.size]);
          if(!slot)throw Error('Keep the object on the surface.');
          dot(toWorld(a,slot),5,green);
          if(slot.u!==o.u||slot.v!==o.v)drag.apply=()=>editTop(model,id,index,drag.child,{u:slot.u,v:slot.v});
          return;
        }
        if(tabletop.has(a.type)&&!a.top?.length&&room(id).assets.some(host=>{
          const box=bounds(host);
          return supports.has(host.type)&&x>=box.x&&x<box.x+box.width&&y>=box.y&&y<box.y+box.height;
        })){
          const drop=newItem(model,level,a.type,x,y);
          if(drop.slot&&drop.id===id&&drop.index!==index){
            dot(toWorld(drop.asset,drop.slot),5,green);
            drag.apply=()=>{
              const next=removeItem(addItem(model,level,a.type,x,y),id,index);
              item.index=drop.index-Number(index<drop.index);item.child=drop.child;
              return next;
            };
            return;
          }
        }
        const next=placeItem(model,id,index,u,v);
        node('rect',{...bounds(next),fill:green,'fill-opacity':.38,stroke:green,'stroke-width':.08});
        dot(next,5,green);
        if(next.x!==a.x||next.y!==a.y)drag.apply=()=>moveItem(model,id,index,u,v);
        status('Place '+a.type+' · Esc to cancel');
      }else{
        let change;
        const hit=shortcut?pathAnchor(x,y,drag.start.id):(m||drag.connector)&&nearestPath(x,y,graph.paths.filter(q=>q!==p));
        const snap=hit&&hit.dist<Math.max(.65,8/unit());
        if(drag.connector){
          if(shortcut?!hit:!snap)throw Error('Drop on another room wall or path.');
          const start=drag.start;
          const {middle}=planConnector(model,graph,start,hit);
          line(middle.map(([u,v])=>[u+.5,v+.5]),gold,4);
          drag.apply=()=>{
            const next=connectPaths(model,level,start,hit);
            shortcut=false;
            return next;
          };
          status('Connect paths here');return;
        }
        if(m){
          const target=graph.sides.reduce((best,t)=>distance(x,y,t)<distance(x,y,best)?t:best);
          if(snap&&hit.dist<distance(x,y,target)){
            change={side:m.side,join:hit.id,point:hit.point};
          }else{
          if(distance(x,y,target)>Math.max(1.25,13/unit()))throw new Error('Move the dot to the edge of a room.');
          if(target.edge===m.edge)return;
          change={side:m.side,target};
          }
        }else{
          const point=[Math.floor(x),Math.floor(y)];
          const bends=drag.handle!=null?p.c.bends.map((q,i)=>i===drag.handle?point:q):
            insertBend(p.c,point,drag.start?.index??0);
          change={bends};
        }
        const plan=planPath(model,graph,active,change);
        if(change.join)dot({x:hit.point[0]+.5,y:hit.point[1]+.5},7,gold);
        if(m&&!change.join){
          const updated={...p.c,path:plan.path,doors:[plan.a.door,plan.b?.door].filter(Boolean)};
          if(p.c.roomId)updated.roomId=plan.a.id;
          else {updated.a=plan.a.id;updated.b=plan.b.id;}
          const list=p.c.roomId?'entrances':'connections';
          const preview={...model,[list]:model[list].map(c=>c===p.c?updated:c)};
          const span=doorways(preview,level).get(change.target.edge);
          if(span){
            line([span.start,span.end],gold,5);
            dot(span,7,gold);
            plan[m.side]={...change.target,x:span.x,y:span.y};
          }
        }
        const points=[[plan.a.x,plan.a.y],...plan.middle.map(([i,j])=>[i+.5,j+.5])];
        if(plan.b)points.push([plan.b.x,plan.b.y]);
        line(points,'#fffaec',6);line(points,gold,3.5);
        if(!m)dot({x:Math.floor(x)+.5,y:Math.floor(y)+.5},6,gold);
        drag.apply=()=>editPath(model,p.c.id,change);
        status((change.join?'Join paths here':m?'Connect to room '+room(change.target.id).number:'Bend path here')+' · Esc to cancel');
      }
    }catch(err){dot({x,y},8,red);status(err.message,true);}
  }
  function finish(e,tap){
    if(!drag)return;
    if(tap&&drag.placing)e=tap;
    if(e)preview(e);
    const apply=drag.apply,priorModel=model;
    const side=drag.m?.side;
    drag=null;toolbar();paint();
    if(tap&&!e&&root.clientWidth<=950)root.classList.add('da-side-open');
    if(!e&&side)bar.querySelector('[data-end='+side+']')?.focus({preventScroll:true});
    if(e&&apply){
      const keep=active,chosen=item;
      save(()=>{
        if(priorModel!==read())throw new Error('Map changed. Try again.');
        const next=apply();model=next;active=next.connections.length>priorModel.connections.length?next.connections.at(-1).id:keep;item=chosen;return next;
      },mode==='lights'?'Light placed.':mode==='items'?'Item moved.':'Path updated.');
    }
  }
  return {get mode(){return mode;},get pathId(){return mode==='paths'?active:null;},get stamping(){return !!stamp;},drop,sizeSelected,get hasItem(){return mode==='items'&&!!item;},rotateSelected,clear,set(value){shortcut=false;stamp=null;indexPanel.reset();mode=value;adding=false;selectedLight=null;item=null;active=null;sync();},sync,paint,start,preview,finish,removeSelected};
}
