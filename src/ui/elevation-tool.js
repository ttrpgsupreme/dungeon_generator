import {changeArea,heightMap} from '../core/elevation.js';

const label=feet=>(feet>0?'+':'')+feet+' ft';

export function areaEntries(areas){
  return areas.map(({points,feet},id)=>{
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const x=Math.min(...xs),y=Math.min(...ys);
    return {id,title:'Area '+(id+1)+' · '+label(feet),detail:feet>0?'Raised ground':feet<0?'Depression':'Base level',
      bounds:{x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}};
  });
}

function downloadHeight(model,index){
  const {w,h,z}=heightMap(model,index);
  const canvas=document.createElement('canvas');
  canvas.width=w-1;canvas.height=h-1;
  const ctx=canvas.getContext('2d'),data=ctx.createImageData(w-1,h-1);
  for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
    const i=y*w+x,value=Math.round(255*(.5+(z[i]+z[i+1]+z[i+w]+z[i+w+1])/320));
    data.data.set([value,value,value,255],4*(y*(w-1)+x));
  }
  ctx.putImageData(data,0,0);
  const link=document.createElement('a');
  link.download='height-floor-'+(index+1)+'.png';link.href=canvas.toDataURL();link.click();
}

export function elevationTool({node,dot,unit,save,paint,toolbar,root,terrainView}){
  let model,index,areas=[],active=null,points=[],feet=10;
  function select(id=null){
    active=id;points=[];
    if(areas[id])feet=areas[id].feet;
  }
  function sync(d,level){
    if(d!==model||index!==level)select();
    model=d;index=level;areas=d.levels[level].elevations??[];
  }
  function append(x,y){
    const l=model.levels[index];
    const point=[Math.max(0,Math.min(l.width,x)),Math.max(0,Math.min(l.height,y))];
    const last=points.at(-1);
    if(last&&Math.hypot(last[0]-point[0],last[1]-point[1])<Math.max(.3,5/unit()))return;
    if(points.length===256)points=points.filter((_,i)=>i%2===0);
    points.push(point);paint();
  }
  function draw(){
    function outline(vertices,height,on){
      if(terrainView)vertices=vertices.map(p=>terrainView.project(...p));
      const color=height<0?'#186582':height>0?'#ac5618':'#52604b';
      node('polygon',{points:vertices.join(' '),fill:color,'fill-opacity':on?.19:.045,
        stroke:color,'stroke-width':on?2.5:1.2,'stroke-dasharray':on?'':'5 4','vector-effect':'non-scaling-stroke'});
      const [x,y]=vertices[0];
      if(on)dot({x,y},4,color);
      const text=node('text',{x,y:y-8/unit(),fill:color,stroke:'#fff6dd','paint-order':'stroke',
        'stroke-width':3/unit(),'font-size':14/unit(),'font-weight':700});
      text.textContent=label(height);
    }
    if(active!==null)outline(areas[active].points,feet,true);
    if(points.length)outline(points,feet,true);
  }
  function controls(add){
    add('div','Terrain · Floor '+(index+1)).className='da-eyebrow';
    add('h2',active===null?'Shape the terrain':'Area '+(active+1));
    add('p','Drag an outline or click corners. Set an absolute height. New areas override earlier ones where they overlap.');
    const field=add('label',''),caption=document.createElement('strong'),slider=document.createElement('input');
    slider.type='range';slider.min=-40;slider.max=40;slider.step=5;slider.value=feet;
    slider.setAttribute('aria-label','Height in feet');
    field.append(caption,slider);
    function update(){caption.textContent='Height   '+label(feet);slider.setAttribute('aria-valuetext',label(feet))}
    update();slider.oninput=()=>{feet=Number(slider.value);update();paint()};
    const vertices=active===null?points:areas[active].points;
    const apply=add('button',active===null?'Apply elevation':'Update height');
    apply.className='df-apply-height';
    apply.disabled=vertices.length<3||!vertices.some(([x,y])=>{
      const [[a,b],[c,d]]=vertices;
      return Math.abs((x-a)*(d-b)-(y-b)*(c-a))>.05;
    });
    apply.onclick=()=>save(()=>{
      const area={feet,points:vertices};
      return changeArea(model,index,active,area);
    },'Elevation saved.');
    if(points.length)add('button','Undo last point').onclick=()=>{points.pop();toolbar();paint()};
    if(active!==null){
      add('button','Remove area').onclick=()=>save(()=>changeArea(model,index,active,null),'Elevation removed.');
    }
    if(active!==null||points.length)add('button','New outline').onclick=()=>{select();toolbar();paint()};
    if(areas.length){
      add('h3','Terrain preview');
      add('p','Shift-drag to see depth with the grid off. Select a saved area to adjust it.');
      add('button','View in Pan').onclick=()=>root.querySelector('.da-tools [data-action=pan]').click();
      add('button','Save height map · PNG').onclick=()=>downloadHeight(model,index);
      add('p','Black is −40 ft, mid-gray is level and white is +40 ft. Two pixels per square.');
    }
  }
  return {select,sync,draw,controls,append,get active(){return active},
    start(x,y){if(active!==null)select();append(x,y)}};
}
