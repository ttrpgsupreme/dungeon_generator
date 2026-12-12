import {crc32} from './importer/crc.js';
import {compileLevelData} from './compiler.js';
import {renderMap,canvasBlob} from '../illustration/renderer.js';
import {validateDungeon} from '../core/validation.js';

// PNGs are already compressed. Store files verbatim in a portable ZIP32.
const encode=text=>new TextEncoder().encode(text);
function header(size,fields){
  const view=new DataView(new ArrayBuffer(size));
  for(const [offset,value,wide] of fields)
    if(wide)view.setUint32(offset,value,true);else view.setUint16(offset,value,true);
  return view.buffer;
}
export function zip(files){
  let offset=0,size=0;
  const local=[],central=[];
  for(const [name,bytes] of files){
    const path=encode(name);
    const common=[[4,20],[6,2048],[12,33],[14,crc32(bytes),true],[18,bytes.length,true],[22,bytes.length,true],[26,path.length]];
    local.push(header(30,[[0,0x04034b50,true],...common]),path,bytes);
    central.push(header(46,[[0,0x02014b50,true],[4,20],...common.map(([k,...v])=>[k+2,...v]),[42,offset,true]]),path);
    size+=46+path.length;offset+=30+path.length+bytes.length;
  }
  return new Blob([...local,...central,header(22,[[0,0x06054b50,true],[8,files.length],[10,files.length],[12,size,true],[16,offset,true]])],{type:'application/zip'});
}

export function sceneDocument(d,index,path){
  const {scene,walls,lights,regions}=compileLevelData(d,index,path);
  const embedded=(list,prefix)=>list.map((data,i)=>({...data,_id:prefix+String(i+1).padStart(15,'0')}));
  return {...scene,walls:embedded(walls,'W'),lights:embedded(lights,'L'),regions:embedded(regions,'R')};
}

export async function foundryBundle(d,progress){
  const report=validateDungeon(d);
  if(!report.valid)throw new Error(report.errors[0]);
  const files=[],slug=d.seed.replace(/[^a-z0-9_-]/gi,'-').slice(0,40);
  const folder='dungeon-'+slug+'-'+crypto.randomUUID().slice(0,8);
  for(const level of d.levels){
    progress('Preparing Foundry floor '+(level.index+1)+' of '+d.levels.length);
    const base='floor-'+(level.index+1),path=folder+'/'+base+'.png';
    const canvas=document.createElement('canvas');
    await renderMap(canvas,d,level.index,{cell:50,gm:false,lit:false});
    const blob=await canvasBlob(canvas);canvas.width=canvas.height=1;
    files.push([path,new Uint8Array(await blob.arrayBuffer())],
      [base+'.json',encode(JSON.stringify(sceneDocument(d,level.index,path)))]);
  }
  files.push(['README.txt',encode([
    'Foundry VTT 14 | Dungeon Architect','',
    'With Dungeon Architect or Dungeon Architect Importer enabled, open Module Settings > Import dungeon ZIP. Choose this original ZIP, review the floors and click Create scenes. No manual image upload is required.','',
    'Manual import without the module','1. Unzip this archive. Upload the PNG files to a folder named '+folder+' in the root of Foundry User Data.',
    '2. Create a blank scene for each floor. In the Scenes directory, right-click the scene and use Import Data with the matching floor JSON.',
    '3. On managed hosts or other upload paths, choose the uploaded PNG as the background of the corresponding scene level. Keep the imported dimensions, padding and grid.',
    '4. Check walls, secret doors and ambient lights as GM before activating the scene. The artwork is intentionally unlit so Foundry can animate lights and update shadows when doors open.',
    'Keep scene JSON private. For linked GM journals, open your saved dungeon draft in the Dungeon Architect module and use Create scenes instead.'
  ].join('\r\n'))]);
  return {blob:zip(files),name:folder+'.zip'};
}
