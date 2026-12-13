import {crc32} from './crc.js';

function check(ok,message='Invalid or incomplete dungeon ZIP. Choose the original Foundry VTT 14 export.'){
  if(!ok)throw new Error(message);
}

// The generator writes single-disk, uncompressed ZIP32. Read in memory and
// cross-check both directories. No archive path is ever extracted or uploaded.
async function entries(file){
  check(file.size>=22&&file.size<=256*1024*1024,'Choose a dungeon ZIP up to 256 MB.');
  const buffer=await file.arrayBuffer(),view=new DataView(buffer),bytes=new Uint8Array(buffer);
  const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
  const end=bytes.length-22,decode=new TextDecoder('utf-8',{fatal:true});
  check(u32(end)===0x06054b50&&u32(end+4)===0&&u16(end+20)===0);
  const count=u16(end+10),start=u32(end+16);
  check(count>=3&&count<=7&&count===u16(end+8)&&start+u32(end+12)===end,
    'Expected a Delve Forge map export. Select the ZIP from Export > Foundry VTT 14.');
  const files=new Map();
  let pos=start,local=0;
  for(let i=0;i<count;i++){
    check(pos+46<=end&&u32(pos)===0x02014b50&&u32(pos+42)===local);
    const len=u16(pos+28),size=u32(pos+20),crc=u32(pos+16);
    check(u16(pos+10)===0&&u16(pos+8)===2048&&u32(pos+24)===size&&pos+46+len<=end);
    const name=decode.decode(bytes.subarray(pos+46,pos+46+len));
    check(/^(README\.txt|floor-[1-3]\.json|dungeon-[a-z0-9_-]+\/floor-[1-3]\.png)$/i.test(name)&&!files.has(name));
    check(local+30+len+size<=start&&u32(local)===0x04034b50&&u16(local+26)===len&&u16(local+28)===0);
    check(u16(local+6)===2048&&u16(local+8)===0&&u32(local+14)===crc&&u32(local+18)===size&&u32(local+22)===size);
    check(name===decode.decode(bytes.subarray(local+30,local+30+len)));
    local+=30+len;
    const data=bytes.subarray(local,local+size);
    check(crc32(data)===crc,'File integrity check failed. Export a fresh dungeon ZIP.');
    files.set(name,data);local+=size;
    pos+=46+len+u16(pos+30)+u16(pos+32);
  }
  check(pos===end&&local===start&&files.has('README.txt')&&count%2===1);
  return files;
}

const label=value=>String(value??'').replace(/[<>\u0000-\u001f]/g,'').slice(0,200);
function documents(scene,index){
  const {width,height,grid,levels,walls,lights,regions}=scene;
  const validSize=n=>Number.isInteger(n)&&n>=50&&n<=15200;
  check(validSize(width)&&validSize(height)&&width*height<=100000000&&grid?.size===50&&scene.padding===0);
  check(levels?.length===1&&scene.flags?.['dungeon-architect']?.levelIndex===index);
  check(Array.isArray(walls)&&walls.length<=50000&&Array.isArray(lights)&&lights.length<=4000&&
    Array.isArray(regions)&&regions.length>0&&regions.length<=150);
  const valid=(v,i)=>Number.isFinite(v)&&v>=0&&v<=(i%2?height:width);
  const levelId='ArchitectLevel01';
  const layer={levels:[levelId]};
  // Only rebuild data the exporter actually emits. Exclude arbitrary flags,
  // external media, scripts, tokens, ownership and region behaviors.
  const darknessLevel=scene.environment?.darknessLevel??.78;
  check(Number.isFinite(darknessLevel)&&darknessLevel>=0&&darknessLevel<=1);
  const data={
    name:label(scene.name),width,height,padding:0,active:false,navigation:false,
    grid:{type:1,size:50,distance:5,units:'ft',alpha:0},tokenVision:true,fog:{mode:1},
    environment:{darknessLevel,globalLight:{enabled:false}},
    levels:[{_id:levelId,name:label(levels[0].name),elevation:{bottom:0,top:20}}],
    initialLevel:levelId,initial:{x:width/2,y:height/2,scale:.5}
  };
  const Wall=walls.map(w=>{
    check(Array.isArray(w.c)&&w.c.length===4&&w.c.every(valid)&&[0,1,2].includes(w.door)&&[0,2].includes(w.ds));
    return {c:w.c,move:20,sight:w.sight===0?0:20,light:w.light===0?0:20,sound:20,door:w.door,ds:w.ds,dir:0,...layer};
  });
  const AmbientLight=lights.map(({x,y,config:c,name})=>{
    check(valid(x,0)&&valid(y,1)&&Number.isFinite(c?.bright)&&Number.isFinite(c.dim)&&
      c.bright>=0&&c.dim>c.bright&&c.dim<=120&&/^#[0-9a-f]{6}$/i.test(c.color));
    const config={dim:c.dim,bright:c.bright,color:c.color,alpha:.34,angle:360};
    if(c.animation?.type==='torch')config.animation={type:'torch',speed:2,intensity:2};
    return {x,y,config,name:label(name),hidden:false,walls:true,vision:false,...layer};
  });
  const Region=regions.map(r=>{
    const pts=r.shapes?.[0]?.points;
    check(r.shapes?.length===1&&Array.isArray(pts)&&pts.length>=6&&pts.length<=5000&&pts.length%2===0&&pts.every(valid));
    return {name:label(r.name),color:'#887c62',visibility:0,shapes:[{type:'polygon',points:pts,hole:false}]};
  });
  return {data,embedded:{Wall,AmbientLight,Region}};
}

export async function readBundle(file,decode=blob=>createImageBitmap(blob)){
  const files=await entries(file),floors=[];
  for(let i=1;i<=(files.size-1)/2;i++){
    const raw=files.get('floor-'+i+'.json');
    check(raw&&raw.length<=16*1024*1024);
    const scene=JSON.parse(new TextDecoder().decode(raw));
    const {data,embedded}=documents(scene,i-1);
    const path=scene.levels[0].background?.src;
    check(typeof path==='string'&&path.endsWith('/floor-'+i+'.png')&&files.has(path),'Missing floor '+i+' background.');
    const bytes=files.get(path);
    check(bytes.length>=24&&[137,80,78,71,13,10,26,10].every((v,k)=>bytes[k]===v));
    const png=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
    check(png.getUint32(16)===data.width&&png.getUint32(20)===data.height,'Background dimensions do not match floor '+i+'.');
    const image=new Blob([bytes],{type:'image/png'});
    const bitmap=await decode(image);
    try{check(bitmap.width===data.width&&bitmap.height===data.height);}finally{bitmap.close();}
    floors.push({data,embedded,image});
  }
  return floors;
}

export async function importFloors(floors,services,progress=()=>{}){
  if(!services.isGM)throw new Error('Only the GM can import dungeon scenes.');
  const run=services.randomID(),created=[],uploads=[];
  try{
    for(const [index,{data,embedded,image}] of floors.entries()){
      progress('Uploading floor '+(index+1)+' of '+floors.length);
      const file=new File([image],'dungeon-'+run+'-floor-'+(index+1)+'.png',{type:'image/png'});
      const path=await services.upload(file);
      check(typeof path==='string'&&path.length,'The host did not return an uploaded image path.');
      uploads.push(path);
      const config=structuredClone(data);
      config.levels[0].background={src:path};
      progress('Creating '+data.name);
      const scene=await services.create(config);
      created.push(scene);
      for(const [type,records] of Object.entries(embedded))if(records.length){
        const docs=await scene.createEmbeddedDocuments(type,structuredClone(records));
        check(docs.length===records.length,'Foundry did not create every '+type+' document.');
      }
    }
    return created;
  }catch(error){
    const failed=[];
    for(const scene of created.reverse())try{await scene.delete();}catch{failed.push(scene.id);}
    throw new Error(error.message+(failed.length?' Check scenes '+failed.join(', ')+'.':'')+
      (uploads.length?' Uploaded images remain at '+uploads.join(', '):''),{cause:error});
  }
}
