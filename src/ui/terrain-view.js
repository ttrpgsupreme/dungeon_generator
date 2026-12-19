import {unproject} from '../core/elevation.js';

// A viewport-sized surface reuses the ordinary map and its sharp zoom crop.
// The original canvas stays in place for pointer events and flat editing.
export function terrainView(stage,keys,canopy){
  const outline=stage.querySelector('.da-edit-layer');
  const layer=document.createElement('canvas');
  layer.style.cssText='position:absolute;inset:0;pointer-events:none';
  layer.setAttribute('aria-hidden','true');
  layer.hidden=true;keys.before(layer);
  let gl,program,field,offset,detailLayer,count,failed=false;
  function init(){
    gl=layer.getContext('webgl',{alpha:true,antialias:false});
    if(!gl)throw Error('WebGL unavailable');
    program=gl.createProgram();
    function shader(type,source){
      const s=gl.createShader(type);
      gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec3 point;
      uniform vec4 camera;
      uniform vec2 lift;
      varying highp vec2 pos;
      void main(){
        pos=point.xy;
        gl_Position=vec4((pos+point.z*lift)*camera.xy+camera.zw,0.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform sampler2D base,detail;
      uniform vec2 size;
      uniform vec4 crop;
      varying highp vec2 pos;
      void main(){
        vec2 uv=(pos-crop.xy)/crop.zw;
        if(min(uv.x,uv.y)>0. && max(uv.x,uv.y)<1.)gl_FragColor=texture2D(detail,uv);
        else gl_FragColor=texture2D(base,pos/size);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    const p=gl.getAttribLocation(program,'point');
    gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,3,gl.FLOAT,false,0,0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    for(const [i,name] of ['base','detail'].entries()){
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.uniform1i(uniform(name),i);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
  }
  const uniform=name=>gl.getUniformLocation(program,name);
  function texture(i,source){
    gl.activeTexture(gl.TEXTURE0+i);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  }
  function hide(){
    if(canopy.parentElement!==stage){
      stage.append(canopy,outline);canopy.style.cssText='';outline.style.cssText='';
      for(const leaf of canopy.children)leaf.style.margin='';
    }
    layer.hidden=true;stage.style.opacity='';field=offset=detailLayer=null;
  }
  layer.addEventListener('webglcontextlost',()=>{failed=true;hide()});
  function set(map,source){
    hide();
    if(!map||failed)return;
    try{
      if(!gl)init();
      if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<Math.max(4096,source.width,source.height))return;
      const {w,h,z}=map,vertices=new Float32Array((h-1)*(2*w+2)*3);
      let k=0;
      function add(x,y){
        vertices[k++]=x/2;vertices[k++]=y/2;vertices[k++]=z[y*w+x];
      }
      for(let y=0;y<h-1;y++){
        add(0,y);
        for(let x=0;x<w;x++){add(x,y);add(x,y+1)}
        add(w-1,y+1);
      }
      count=k/3;
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
      gl.uniform2f(uniform('size'),(w-1)/2,(h-1)/2);
      texture(0,source);
      field=map;
      layer.after(canopy,outline);
      for(const leaf of canopy.children){
        const a=leaf.plant;
        leaf.heightFt=field.sample(a.x,a.y);
      }
    }catch(error){failed=true;hide();console.warn('Using flat relief',error)}
  }
  function draw(view,inset,detail,labels){
    if(!field)return labels;
    const {width,height,left,top,scale}=view;
    const w=stage.parentElement.clientWidth,h=stage.parentElement.clientHeight;
    if(!w||!h)return labels;
    const ratio=Math.min(window.devicePixelRatio||1,4096/Math.max(w,h));
    if(layer.width!==Math.round(w*ratio)||layer.height!==Math.round(h*ratio)){
      layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio);
    }
    layer.hidden=false;stage.style.opacity='0';
    gl.viewport(0,0,layer.width,layer.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const dx=Math.tanh((left+width/2-w/2)/w),dy=Math.tanh((top+inset+height/2-h/2)/h);
    offset={x:dx*.32*field.lift,y:(-.78+dy*.17)*field.lift};
    Object.assign(canopy.style,{left:left+'px',top:top+inset+'px',width:width+'px',height:height+'px'});
    outline.style.cssText=canopy.style.cssText;
    for(const leaf of canopy.children){
      const crown=Math.min(.23,leaf.plant.width*.085);
      leaf.style.marginLeft=(offset.x*leaf.heightFt+dx*crown)*scale+'px';
      leaf.style.marginTop=(offset.y*leaf.heightFt+dy*crown*.48)*scale+'px';
    }
    gl.uniform2f(uniform('lift'),offset.x,offset.y);
    gl.uniform4f(uniform('camera'),2*scale/w,-2*scale/h,2*left/w-1,1-2*(top+inset)/h);
    if(detail){
      if(detailLayer!==detail.layer)texture(1,detail.layer);
      detailLayer=detail.layer;
      gl.uniform4f(uniform('crop'),detail.x/detail.scale,detail.y/detail.scale,
        (detail.right-detail.x)/detail.scale,(detail.bottom-detail.y)/detail.scale);
    }else gl.uniform4f(uniform('crop'),-2,-2,1,1);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,count);
    return labels.map(key=>{
      const z=field.sample(key.x,key.y);
      return {...key,x:key.x+offset.x*z,y:key.y+offset.y*z};
    });
  }
  function project(x,y){
    if(!offset)return [x,y];
    const z=field.sample(x,y);
    return [x+offset.x*z,y+offset.y*z];
  }
  return {set,draw,project,hit:(x,y)=>offset?unproject(field,offset,x,y):[x,y],
    dispose(){gl?.getExtension('WEBGL_lose_context')?.loseContext();layer.remove()}};
}
