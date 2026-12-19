import {areaEntries,elevationTool} from './elevation-tool.js';
import {sizes,variantFor,variants,oakDimensions} from '../content/furniture-library.js';
import {fixtures} from '../content/fixtures.js';
import {drawMapItem} from '../illustration/renderer.js';
import {setFor} from '../illustration/symbols.js';
import {PALETTES} from '../content/themes.js';
import {insertBend} from '../core/waypoints.js';
import {editIndex,editEntries} from './edit-index.js';
import {itemName} from '../content/item-names.js';
import {changeLight,lightsFor,presets,darknessFor} from '../core/lighting.js';
import {floorSet,doorways} from '../core/geometry.js';
import {dimensions} from '../core/footprint.js';
import {editTop,toWorld,toLocal,topSlot,validTop} from '../core/tabletop.js';
import {supports,tabletop} from '../content/composition.js';
import {connectPaths,planConnector,newItem,addItem,resizeItem,layout,editPath,setPathWidth,setDoorCount,planPath,setDoor,doorTypes,removeItem,transformItem} from '../core/map-edit.js';
import {openYard} from '../core/geometry.js';
import {moveItems} from '../core/map-edit.js';
import {furRugs} from '../content/inn-goods.js';
import {isPlant,plantRoomId} from '../content/plants.js';
import {editPlants} from '../core/vegetation.js';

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

export function mapTools(root,{terrainView,read,floor,save,status,focus,goTo,plantItems=()=>[]}){
  const layer=root.querySelector('.da-edit-layer'),bar=root.querySelector('.da-edit-bar');
  const canvas=root.querySelector('.da-map');
  let lights=[],selectedLight,adding=false,lightFloor;
  let mode='',active,item,graph,doors,spans,model,level,drag;
  let group=[];
  const refKey=({id,index})=>id+':'+index;
  function selectMany(refs){
    group=refs.length>1?refs:[];
    item=refs.length===1?refs[0]:null;
  }
  const unit=()=>canvas.getBoundingClientRect().width/(model.levels[level].width+4)||10;
  function position(e){
    const rect=canvas.getBoundingClientRect();
    const x=(e.clientX-rect.left)/unit()-2,y=(e.clientY-rect.top)/unit()-2;
    if(mode==='elevation'&&terrainView){
      const [u,v]=terrainView.hit(x,y);
      return {x:u,y:v};
    }
    return {x,y};
  }
  const current=()=>graph.paths.find(p=>p.c.id===active);
  const room=id=>graph.rooms.find(r=>r.id===id);
  const garden=id=>id===plantRoomId(level);
  function plantChange(a,patch){
    const next=editPlants(model,level,[{...a,...patch}]);
    item={id:plantRoomId(level),plant:a.id};
    return next;
  }
  function node(tag,attrs){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    layer.append(el);return el;
  }
  function line(points,color,w=3,dash=''){
    node('polyline',{points:points.join(' '),fill:'none',stroke:color,'stroke-width':w,
      'stroke-linejoin':'round','stroke-linecap':'round','stroke-dasharray':dash,'vector-effect':'non-scaling-stroke'});
  }
  function dot(p,r,color,fill='#fff9e7',px=unit()){
    return node('circle',{cx:p.x,cy:p.y,r:r/px,fill,stroke:color,'stroke-width':2,'vector-effect':'non-scaling-stroke'});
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
  // Reuse a small high-resolution sprite for pointer motion. The underlying
  // map and the full room index only change once, on release.
  let ghost,ghostKey,stampPoint,stampAngle=0,stampSize;
  let frame=0,pendingMove;
  function stopMove(){
    cancelAnimationFrame(frame);frame=0;pendingMove=null;
  }
  function queueMove(e){
    if(!drag?.a&&!drag?.box&&!drag?.group&&!stamp)return preview(e);
    pendingMove=e;
    if(!frame)frame=requestAnimationFrame(()=>{
      frame=0;
      const point=pendingMove;pendingMove=null;
      if(stamp)drop(point,false);
      else if(drag)preview(point);
    });
  }
  function hideGhost(){
    ghost?.remove();ghost=null;ghostKey=null;
  }
  let ghostPosition;
  function showItem(a,r){
    const [w,h]=dimensions(a),side=Math.hypot(w,h)+.5;
    const px=unit(),density=Math.ceil(px*devicePixelRatio/96)*96;
    const key=[a.type,a.onSurface,a.variant,a.artVariant,r.id,variantFor(a,r,model.settings),w,h,a.scale,model.settings.iconSet,model.settings.palette,density].join('/');
    if(key!==ghostKey){
      hideGhost();ghostKey=key;
      ghost=document.createElement('canvas');
      ghost.className='df-item-preview';
      ghost.setAttribute('aria-hidden','true');
      ghost.style.cssText='position:absolute;pointer-events:none;opacity:.92;z-index:5;max-width:none;transform:translate(-50%,-50%);filter:drop-shadow(1px 2px 2px #17100e88)';
      ghost.width=ghost.height=Math.min(1800,Math.ceil(side*Math.max(96,density)));
      const ctx=ghost.getContext('2d'),scale=ghost.width/side;
      ctx.translate(ghost.width/2,ghost.height/2);ctx.scale(scale,scale);
      const settings=model.settings,set=setFor(settings);
      const p={...(PALETTES[settings.palette]??PALETTES.parchment),illustrated:set==='illustrated'||set==='oak'};
      drawMapItem(ctx,{...a,x:0,y:0,rotation:0,tucked:false},set,p,settings,r,settings.palette==='ink');
      layer.after(ghost);
    }
    ghost.dataset.angle=a.rotation;
    ghost.dataset.type=a.type;
    Object.assign(ghost.style,{left:'0',top:'0',width:side*px+'px',height:side*px+'px',
      transform:'translate3d('+((a.x+2-side/2)*px)+'px,'+((a.y+2-side/2)*px)+'px,0) rotate('+a.rotation+'deg)'});
    ghostPosition={a,r};
  }
  function smallItem(o,point,rotation,onSurface=true){
    return {...point,onSurface,type:o.type,variant:o.variant,rotation,width:o.size,depth:o.size,scale:.56};
  }
  function paint(){
    if(!drag?.a&&!stamp)hideGhost();
    else if(ghost&&ghostPosition)showItem(ghostPosition.a,ghostPosition.r);
    layer.replaceChildren();
    if(!mode)return;
    if(mode==='elevation')return terrain.draw();
    if(mode==='lights'){
      for(const l of lights){
        const on=l.id===selectedLight;
        dot(l,on?9:5.5,on?'#fff':'#382517',l.color);
        dot(l,1.5,'#fff','#fff');
      }
      return;
    }
    if(mode==='items'){
      const selected=new Set((drag?.refs??group).map(refKey));
      const px=unit(),rad=Math.max(2.4,Math.min(8,px*.39));
      for(const r of graph.rooms)r.assets.forEach((a,i)=>{
        if(a.hidden)return;
        const on=selected.has(r.id+':'+i)||(!drag?.box&&item?.id===r.id&&item.index===i);
        if(on){
          const moved=drag?.group?{...a,x:a.x+drag.dx,y:a.y+drag.dy}:a;
          node('rect',{...outline(moved),fill:gold,'fill-opacity':.21,stroke:gold,'stroke-width':2,'vector-effect':'non-scaling-stroke'});
        }
        dot(a,rad,on?gold:green,'none',px).setAttribute('opacity',a.top?.length?.25:on?1:.63);
        if(on&&item&&a.top?.[item.child]){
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
  let stamp=null,shortcut=false,stampVariant,stampTopSize,activeSlot;
  function arm(type,native=false,variant){
    stampVariant=variant;stampTopSize=activeSlot=undefined;
    if(!type&&!stamp)return;
    stopMove();hideGhost();stamp=type;stampPoint=null;stampAngle=0;stampSize=null;
    if(type)selectMany([]);
    if(type&&!native){root.classList.remove('df-browse','da-side-open');root.querySelector('.da-map-viewport').focus({preventScroll:true})}
    for(const b of root.querySelectorAll('[data-prop]'))b.setAttribute('aria-pressed',b.dataset.prop===type);
    toolbar();paint();
    if(type)status('Place '+itemName(type)+(tabletop.has(type)?' on furniture or anywhere on the map.':' anywhere on the map.'));
  }
  const snap=(v,e)=>e.altKey?Math.round(v*4)/4:v;
  function displaySize(a){
    return (model.settings.iconSet==='oak'||Object.hasOwn(fixtures,a.type))&&!a.width&&sizes[a.type]?oakDimensions(a):dimensions(a);
  }
  function editSize(a){
    const result=displaySize(a).map(n=>Math.max(.25,Math.round(n*4)/4));
    for(const child of a.top??[]){
      for(const [i,offset] of [child.u,child.v].entries()){
        result[i]=Math.max(result[i],Math.ceil((Math.abs(offset)+child.size/2)*4/.46)/4);
      }
    }
    return result;
  }
  function stampDimensions(type){
    if((model.settings.iconSet==='oak'||Object.hasOwn(fixtures,type))&&sizes[type])return sizes[type].map(n=>Math.max(.25,Math.round(n*.8)/4));
    const size=tabletop.has(type)?.5:1;
    return [size,size];
  }
  function drop(e,commit){
    if(!stamp||mode!=='items')return;
    stampPoint=e;
    const pos=position(e),type=stamp,rotation=stampAngle,size=stampSize,artVariant=stampVariant;
    const x=snap(pos.x,e),y=snap(pos.y,e);
    try{
      if(isPlant(type)){
        const [width,depth]=size??stampDimensions(type);
        const a={type,x,y,width,depth,rotation,scale:1,variant:0,freeform:true};
        showItem(a,room(plantRoomId(level)));
        if(commit){
          arm(null);indexPanel.remember(type);
          save(()=>model=plantChange({...a,id:'placed/'+crypto.randomUUID()},{}),'Plant placed.');
        }
        return;
      }
      const {id,index,asset,child,slot}=newItem(model,level,type,x,y,true,stampTopSize);
      activeSlot=slot;
      const [width,depth]=size??stampDimensions(type);
      const pending=slot?smallItem(slot,toWorld(asset,slot),rotation):{...asset,rotation,width,depth};
      if(artVariant!=null)pending.artVariant=artVariant;
      if(slot&&artVariant!=null)pending.variant=artVariant;
      showItem(pending,room(id));
      status('Place '+itemName(type)+(slot?' on '+itemName(asset.type):' in '+room(id).name));
      if(commit){
        arm(null);
        save(()=>{
          const next=addItem(model,level,type,x,y,true,slot?.size);
          const placed=next.rooms.find(r=>r.id===id).assets[index];
          if(slot)Object.assign(placed.top[child],{rotation:(rotation-placed.rotation+360)%360,variant:pending.variant});
          else Object.assign(placed,{rotation,width:pending.width,depth:pending.depth});
          if(artVariant!=null&&!slot)placed.artVariant=artVariant;
          indexPanel.remember(type);
          item={id,index,child};return model=next;
        },'Item placed.');
      }
    }catch(err){hideGhost();status(err.message,true);}
  }
  const terrain=elevationTool({node,dot,unit,save,paint,toolbar,root,terrainView});
  const indexPanel=editIndex(root,async entry=>{
    if(drag||model!==read()||root.classList.contains('da-busy'))return;
    adding=false;
    if(mode==='elevation')terrain.select(entry.id);
    if(mode==='paths')active=entry.id;
    if(mode==='items'){
      if(entry.level!==level)await goTo(entry);
      group=[];
      item={id:entry.id,index:entry.index};
    }
    if(mode==='lights')selectedLight=entry.id;
    toolbar();paint();focus(entry.bounds);
  },arm,()=>model.settings);
  function clear(){
    if(drag)return;
    if(stamp)arm(null);
    if(mode==='elevation')terrain.select();
    active=item=selectedLight=null;group=[];adding=false;shortcut=false;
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
    if(stamp){
      if(activeSlot){
        const previous=stampTopSize;
        stampTopSize=Math.min(1,Math.max(.25,activeSlot.size+direction*.25));
        if(stampPoint)drop(stampPoint,false);
        if(!ghost){stampTopSize=previous;drop(stampPoint,false)}
        return;
      }
      const next=(stampSize??stampDimensions(stamp)).map(n=>n+direction*.25);
      if(Math.min(...next)>=.25&&Math.max(...next)<=12)stampSize=next;
      if(pendingMove||stampPoint)drop(pendingMove??stampPoint,false);
      return;
    }
    if(drag?.a){
      const o=drag.a.top?.[drag.child];
      const [w,h]=editSize({...drag.a,...drag.patch});
      const step=direction*.25;
      if(o)drag.size=Math.min(1,Math.max(.25,(drag.size??o.size)+step));
      else if(Math.min(w,h)+step>=.25&&Math.max(w,h)+step<=12)drag.patch={...drag.patch,width:w+step,depth:h+step,span:1};
      preview(pendingMove??drag.point);
      return;
    }
    const target=item;
    if(!target||drag||room(target.id).assets[target.index].editLocked)return;
    turns=turns.then(()=>{
      if(target!==item||model!==read()||drag)return;
      const {id,index}=target,[w,h]=editSize(room(id).assets[index]);
      const step=direction*.25;
      if(target.child!=null)return updateTop({size:room(id).assets[index].top[target.child].size+step});
      const width=w+(axis==='depth'?0:step),depth=h+(axis==='width'?0:step);
      return save(()=>model=garden(id)?transform(id,index,{width,depth}):resizeItem(model,id,index,width,depth,true),'Item resized.');
    });
  }
  function outline(a){
    const [width,height]=displaySize(a);
    return {x:a.x-width/2,y:a.y-height/2,width,height,transform:'rotate('+a.rotation+' '+a.x+' '+a.y+')'};
  }
  function hitItem(a,x,y){
    const {u,v}=toLocal(a,x,y),[w,h]=displaySize(a);
    return Math.abs(u)<=w/2&&Math.abs(v)<=h/2;
  }
  function transform(id,index,patch){
    if(garden(id))return plantChange(room(id).assets[index],patch);
    const next=transformItem(model,id,index,patch);
    Object.assign(item,{id:next.id,index:next.index});
    return next.model;
  }
  function rotateSelected(direction,degrees=90){
    const delta=direction*degrees;
    if(stamp){
      stampAngle=(stampAngle+delta+360)%360;
      if(pendingMove||stampPoint)drop(pendingMove??stampPoint,false);
      return;
    }
    if(drag?.a){
      drag.turn=(drag.turn+delta+360)%360;
      preview(pendingMove??drag.point);
      return;
    }
    const target=item;
    if(!target||drag||room(target.id).assets[target.index].editLocked)return;
    turns=turns.then(()=>{
      if(target!==item||model!==read()||drag)return;
      const {id,index}=target,a=room(id).assets[index];
      if(target.child!=null)return updateTop({rotation:(a.top[target.child].rotation+360+direction*degrees)%360});
      return save(()=>model=transform(id,index,{rotation:a.rotation+direction*degrees}),'Item rotated.');
    });
  }
  function removeSelected(){
    if(mode!=='items'||!item||drag||model!==read())return;
    const {id,index}=item;
    if(room(id).assets[index].editLocked)return;
    if(item.child!=null)return updateTop(null);
    const name=itemName(room(id).assets[index].type);
    save(()=>{
      const next=garden(id)?editPlants(model,level,[{id:room(id).assets[index].id,removed:true}]):removeItem(model,id,index);
      item=null;
      return model=next;
    },name+' removed. Undo to restore.');
  }
  function toolbar(){
    bar.replaceChildren();
    function add(tag,text){
      const el=document.createElement(tag);el.textContent=text;bar.append(el);return el;
    }
    if(mode==='elevation'){
      indexPanel.select(terrain.active);
      return terrain.controls(add);
    }
    const entry=indexPanel.select(mode==='items'?item?.id:mode==='lights'?selectedLight:active,item?.index);
    add('div',{paths:'Path',items:'Item',lights:'Light'}[mode]+' inspector').className='da-eyebrow';
    if(group.length){
      add('h2',group.length+' items selected');
      add('p','Drag any selected item to move the group. Ctrl or Cmd-click to toggle items. Hold Alt to snap the move.');
      add('button','Deselect all').onclick=clear;
      return;
    }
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
        button.setAttribute('aria-pressed',String(!p.c.roadWidth&&p.c.width===n));
        button.onclick=()=>{
          if(p.c.roadWidth||n!==p.c.width)save(()=>model=setPathWidth(model,p.c.id,n),'Path width set to '+n*5+' ft.');
        };
      }
      const yard=model.levels[level].enclosure&&p.c.outdoor!==false;
      add('p',p.c.roadWidth?p.c.roadClass+' / '+(p.c.roadWidth*5).toFixed(1)+' ft of worn ground. Choose a width to override.':(p.c.width?p.c.width*5+' ft':'Original width')+(yard?' across open ground.':' where space allows. Openings follow the available wall.'));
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
      if(!item){add('p',stamp?'Click anywhere on the map to place '+itemName(stamp)+'. Esc cancels.':'Drag on empty floor to select a group. Ctrl or Cmd-click to toggle items. Shift-drag to pan. Open Add items for furniture.');return;}
      const {id,index}=item,a=room(id).assets[index];
      const change=(patch,message)=>save(()=>{
        if(garden(id))return model=plantChange(a,patch);
        const next=structuredClone(model);
        Object.assign(next.rooms.find(r=>r.id===id).assets[index],patch);
        return model=next;
      },message);
      const visibility=add('button',a.hidden?'Show item':'Hide item');
      visibility.onclick=()=>change({hidden:!a.hidden},a.hidden?'Item visible.':'Item hidden.');
      add('button',a.editLocked?'Unlock editing':'Lock editing').onclick=()=>change({editLocked:!a.editLocked},a.editLocked?'Item unlocked.':'Editing locked.');
      if(a.editLocked)return;
      const group=add('input','');group.className='df-edit-group';group.placeholder='Custom group';group.maxLength=56;
      group.setAttribute('aria-label','Custom group');group.value=a.group??'';
      if(model.settings.iconSet==='oak'&&variants[a.type]){
        const variant=add('select','');
        variant.setAttribute('aria-label','Construction');
        variant.add(new Option('Automatic',''));
        variants[a.type].forEach((name,i)=>variant.add(new Option(name,i)));
        variant.value=a.artVariant??'';
        variant.onchange=()=>change({artVariant:variant.value===''?undefined:Number(variant.value)},'Construction changed.');
      }
      group.onchange=()=>change({group:group.value.trim(),fixed:true},'Group saved.');
      add('button','Duplicate').onclick=()=>save(()=>{
        if(garden(id))return model=plantChange({...a,id:'placed/'+crypto.randomUUID()},
          {x:a.x+(a.x+.5<model.levels[level].width?.5:-.5),y:a.y+(a.y+.5<model.levels[level].height?.5:-.5)});
        const next=structuredClone(model),r=next.rooms.find(r=>r.id===id);
        if(r.assets.length>=(r.shape==='joined'?300:50))throw Error('This room is full.');
        const copy={...structuredClone(a),id:crypto.randomUUID(),freeform:true,fixed:true,manual:true,hidden:false};
        copy.x+=copy.x+.5<next.levels[level].width ? .5 : -.5;
        copy.y+=copy.y+.5<next.levels[level].height ? .5 : -.5;
        r.assets.push(copy);item={id,index:r.assets.length-1};
        return model=next;
      },'Copy selected. Drag it to position.');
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
          const angle=add('input','');angle.type='number';angle.step='any';angle.value=child.rotation;
          angle.setAttribute('aria-label','Tabletop angle');
          angle.onchange=()=>{if(angle.value!=='')updateTop({rotation:(angle.valueAsNumber%360+360)%360});};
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
      const [width,depth]=editSize(a);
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
      add('h3','Angle in degrees');
      const angle=add('input','');angle.type='number';angle.step='any';angle.value=a.rotation;
      angle.setAttribute('aria-label','Item angle');
      angle.onchange=()=>{if(angle.value!=='')save(()=>model=transform(id,index,{rotation:angle.valueAsNumber}),'Item rotated.');};
      add('h3','Move one square');
      const pad=add('div','');pad.className='df-step';
      for(const [direction,dx,dy] of [['North',0,-1],['West',-1,0],['East',1,0],['South',0,1]]){
        const step=add('button',direction);pad.append(step);
        step.onclick=()=>save(()=>model=transform(id,index,{x:a.x+dx,y:a.y+dy}),'Item moved.');
      }
      const rotate=add('button','Rotate 90\u00b0');
      rotate.dataset.rotate='true';
      rotate.onclick=()=>rotateSelected(1);
      const locked=a.fixed??a.manual??false;
      const lock=add('button',locked?'Unlock furniture':'Lock during regeneration');
      lock.hidden=garden(id);
      lock.setAttribute('aria-pressed',String(locked));
      lock.onclick=()=>save(()=>{
        const next=structuredClone(model);
        next.rooms.find(r=>r.id===id).assets[index].fixed=!locked;
        return model=next;
      },locked?'Item unlocked.':'Item protected during furnishing changes.');
      const remove=add('button','Remove item');
      remove.dataset.removeItem='true';remove.title='Remove this item (Delete)';
      remove.onclick=removeSelected;
      add('p','Ctrl + wheel or [ ] rotates. R turns 90 degrees. Shift + wheel or +/- resizes. Hold Alt to snap. Esc or right-click cancels.');
    }
  }
  function sync(){
    if(model!==read()||level!==floor()){selectMany([]);active=null;selectedLight=null;adding=false;}
    stopMove();hideGhost();model=read();level=floor();drag=null;
    bar.hidden=!mode;layer.toggleAttribute('hidden',!mode);
    if(!mode){bar.replaceChildren();layer.replaceChildren();return;}
    if(mode==='lights'){
      lights=lightsFor(model,level);lightFloor=floorSet(model,level);
    }
    if(mode==='elevation'){
      const f=model.levels[level];
      terrain.sync(model,level);
      indexPanel.show(mode,areaEntries(f.elevations??[]));
      layer.setAttribute('viewBox','-2 -2 '+(f.width+4)+' '+(f.height+4));
      toolbar();paint();return;
    }
    graph=layout(model,level);
    const beds={id:plantRoomId(level),name:'Trees and shrubs',level,assets:plantItems(),vegetation:true};
    if(mode==='items'){
      graph.rooms.push(beds);
      for(const ref of item?[item]:group)if(garden(ref.id)&&ref.plant)ref.index=beds.assets.findIndex(a=>a.id===ref.plant);
    }
    indexPanel.show(mode,editEntries(mode,mode==='items'?{rooms:[...model.rooms,beds]}:graph,lights));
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
    const f=model.levels[level];
    layer.setAttribute('viewBox','-2 -2 '+(f.width+4)+' '+(f.height+4));
    toolbar();paint();
  }
  function start(e){
    drag=null;
    if(stamp){drop(e,true);return true;}
    const {x,y}=position(e);
    if(mode==='elevation'){drag={terrain:true};terrain.start(x,y);return true;}
    if(mode==='lights'){
      const l=lights.filter(l=>distance(x,y,l)*unit()<10).sort((a,b)=>distance(x,y,a)-distance(x,y,b))[0];
      if(!l&&!adding)return false;
      selectedLight=l?.id;
      drag={light:l,placing:!l,x,y};
    }else if(mode==='items'){
      let best=Infinity;
      for(const r of graph.rooms)r.assets.forEach((a,index)=>{
        if(a.hidden||a.editLocked)return;
        const d=distance(x,y,a);
        const hit=hitItem(a,x,y);
        const rank=(hit?d-20:d)+(furRugs.includes(a.type)?10:0);
        if(rank<best&&(hit||d<Math.max(.4,7/unit()))){
          best=rank;drag={id:r.id,index,a,x,y,point:e,turn:0,patch:{}};
        }
      });
      const toggle=e.ctrlKey||e.metaKey;
      const single=item&&room(item.id).assets[item.index];
      const previous=single&&!single.hidden&&!single.editLocked?[{id:item.id,index:item.index}]:group;
      if(!drag){
        drag={box:true,x,y,base:toggle?previous:[]};
      }else if(toggle){
        const {id,index}=drag;
        const rest=previous.filter(q=>q.id!==id||q.index!==index);
        selectMany(rest.length===previous.length?[...rest,{id,index}]:rest);
        drag={toggle:true};
      }else if(group.some(q=>q.id===drag.id&&q.index===drag.index)){
        drag={group:true,x,y,dx:0,dy:0};
      }else{
        group=[];
        const child=drag.a.top?.findIndex(o=>distance(x,y,toWorld(drag.a,o))<o.size/2);
        if(child>=0)drag.child=child;
        item={id:drag.id,index:drag.index,child:drag.child};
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
    paint();status('');
    if(drag.a)preview(e);
    return true;
  }
  function preview(e){
    if(!drag)return;
    const {x,y}=position(e),{a,p,m}=drag;
    if(drag.terrain)return terrain.append(x,y);
    if(drag.toggle)return;
    if(drag.box){
      const left=Math.min(x,drag.x),top=Math.min(y,drag.y),width=Math.abs(x-drag.x),height=Math.abs(y-drag.y);
      const refs=new Map(drag.base.map(q=>[refKey(q),q]));
      for(const {id,assets} of graph.rooms)assets.forEach((o,index)=>{
        if(!o.hidden&&!o.editLocked&&o.x>=left&&o.x<=left+width&&o.y>=top&&o.y<=top+height)
          refs.set(refKey({id,index}),{id,index});
      });
      drag.refs=[...refs.values()];
      paint();
      node('rect',{x:left,y:top,width,height,fill:green,'fill-opacity':.1,stroke:green,'stroke-width':1.5,'vector-effect':'non-scaling-stroke'});
      status(refs.size+' selected');
      return;
    }
    if(drag.group){
      const dx=drag.dx=snap(x-drag.x,e),dy=drag.dy=snap(y-drag.y,e);
      const refs=group;
      drag.apply=dx||dy?()=>{
        const objects=refs.filter(q=>!garden(q.id));
        const plants=refs.filter(q=>garden(q.id)).map(q=>room(q.id).assets[q.index]);
        const next=objects.length?moveItems(model,objects,dx,dy):{model,selection:[]};
        const result=plants.length?editPlants(next.model,level,plants.map(o=>({...o,x:o.x+dx,y:o.y+dy}))):next.model;
        selectMany([...next.selection,...plants.map(o=>({id:plantRoomId(level),plant:o.id}))]);
        return result;
      }:null;
      paint();status(group.length+' items · Esc to cancel');
      return;
    }
    if(a)drag.point=e;else paint();
    drag.apply=null;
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
        const {id,index}=drag,u=snap(a.x+x-drag.x,e),v=snap(a.y+y-drag.y,e);
        if(drag.child!=null){
          const childIndex=drag.child,source=a.top[childIndex],others=a.top.filter(q=>q!==source);
          const o={...source,rotation:(source.rotation+drag.turn)%360,size:drag.size??source.size};
          if(!hitItem(a,x,y)){
            const drop=newItem(model,level,o.type,x,y,true);
            const dest=drop.slot?toWorld(drop.asset,drop.slot):{x,y};
            showItem(smallItem(drop.slot?{...o,size:drop.slot.size}:o,dest,a.rotation+o.rotation,!!drop.slot),room(drop.id));
            drag.apply=()=>{
              const base=editTop(model,id,index,childIndex,null);
              const next=addItem(base,level,o.type,x,y,true);
              const asset=next.rooms.find(r=>r.id===drop.id).assets[drop.index];
              const rotation=(a.rotation+o.rotation)%360;
              if(drop.slot)Object.assign(asset.top[drop.child],{variant:o.variant,rotation:(rotation-asset.rotation+360)%360});
              else Object.assign(asset,{width:o.size,depth:o.size,rotation,variant:o.variant});
              Object.assign(item,{id:drop.id,index:drop.index,child:drop.child});
              return next;
            };
            return;
          }
          const aim=toLocal(a,x,y);
          const slot=validTop(a,{...o,...aim},others)?aim:topSlot(a,o.type,aim,others,[o.size]);
          if(!slot)throw Error('Keep the object on the surface.');
          showItem(smallItem(o,toWorld(a,slot),a.rotation+o.rotation),room(id));
          if(drag.turn||drag.size||slot.u!==o.u||slot.v!==o.v)drag.apply=()=>editTop(model,id,index,childIndex,{u:slot.u,v:slot.v,rotation:o.rotation,size:o.size});
          return;
        }
        if(tabletop.has(a.type)&&!a.top?.length&&graph.rooms.some(r=>r.assets.some(host=>{
          return supports.has(host.type)&&hitItem(host,x,y);
        }))){
          const drop=newItem(model,level,a.type,x,y,true);
          if(drop.slot&&(drop.id!==id||drop.index!==index)){
            const angle=(a.rotation+drag.turn)%360;
            showItem(smallItem(drop.slot,toWorld(drop.asset,drop.slot),angle),room(drop.id));
            drag.apply=()=>{
              const next=removeItem(addItem(model,level,a.type,x,y,true),id,index);
              item.id=drop.id;item.index=drop.index-Number(drop.id===id&&index<drop.index);item.child=drop.child;
              next.rooms.find(r=>r.id===item.id).assets[item.index].top[item.child].rotation=(angle-drop.asset.rotation+360)%360;
              return next;
            };
            return;
          }
        }
        const patch={...drag.patch,x:u,y:v,rotation:(a.rotation+drag.turn)%360};
        if(model.settings.iconSet==='oak'&&variants[a.type])patch.artVariant=variantFor(a,room(id),model.settings);
        const next={...a,...patch};
        showItem(next,room(id));
        if(drag.turn||next.width!==a.width||next.x!==a.x||next.y!==a.y)drag.apply=()=>transform(id,index,patch);
        status(itemName(a.type)+' · '+next.rotation+'° · '+editSize(next).join(' × ')+' · Esc to cancel');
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
    }catch(err){if(a)hideGhost();dot({x,y},8,red);status(err.message,true);}
  }
  function finish(e,tap){
    stopMove();
    if(!drag)return;
    if(drag.terrain&&!e&&!tap)terrain.select();
    if(tap&&drag.placing)e=tap;
    if(e)preview(e);
    if(drag.box&&(e||tap))selectMany(drag.refs??drag.base);
    const apply=drag.apply,priorModel=model;
    const side=drag.m?.side;
    drag=null;toolbar();paint();
    if(tap&&!e&&root.clientWidth<=950&&(mode!=='items'||item))root.classList.add('da-side-open');
    if(!e&&side)bar.querySelector('[data-end='+side+']')?.focus({preventScroll:true});
    if(e&&apply){
      const keep=active,chosen=item;
      save(()=>{
        if(priorModel!==read())throw new Error('Map changed. Try again.');
        const next=apply();model=next;active=next.connections.length>priorModel.connections.length?next.connections.at(-1).id:keep;if(!item?.plant)item=chosen;return next;
      },mode==='lights'?'Light placed.':mode==='items'?(group.length?group.length+' items moved.':'Item moved.'):'Path updated.');
    }
  }
  return {queueMove,stopMove,get mode(){return mode;},get pathId(){return mode==='paths'?active:null;},get stamping(){return !!stamp;},drop,sizeSelected,get hasItem(){return mode==='items'&&!!(item||group.length||stamp);},rotateSelected,clear,set(value){terrain.select();shortcut=false;stamp=null;indexPanel.reset();mode=value;adding=false;selectedLight=null;selectMany([]);active=null;sync();},sync,paint,start,preview,finish,removeSelected};
}
