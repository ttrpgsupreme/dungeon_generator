import {readBundle,importFloors} from './archive.js';

export function registerImporter(packageId){
  class ImportWindow extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS={
      id:'architect-import-window',window:{title:'Import dungeon ZIP',icon:'fa-solid fa-file-zipper'},
      position:{width:530,height:'auto'}
    };
    async _renderHTML(){return document.createElement('section');}
    _replaceHTML(panel,content){
      content.replaceChildren(panel);
      panel.style.cssText='padding:12px;display:grid;gap:12px;overflow:auto;max-height:76vh';
      panel.innerHTML=`
        <p>Select the original ZIP from Dungeon Architect’s <strong>Export → Foundry VTT 14</strong> menu. Keep it zipped.</p>
        <input type="file" accept=".zip,application/zip" aria-label="Dungeon ZIP">
        <div data-preview></div>
        <p role="status" style="overflow-wrap:anywhere;margin:0">Each floor creates a new inactive scene. Existing scenes stay unchanged.</p>
        <button type="button" disabled>Create scenes</button>`;
      const input=panel.querySelector('input'),button=panel.querySelector('button');
      const preview=panel.querySelector('[data-preview]'),status=panel.querySelector('[role=status]');
      const report=message=>{status.textContent=message;};
      let floors;
      input.onchange=async()=>{
        const file=input.files[0];
        button.disabled=true;preview.replaceChildren();floors=null;
        if(!file)return;
        input.disabled=true;report('Checking scene files and backgrounds…');
        try{
          floors=await readBundle(file);
          for(const {data,embedded:{Wall,Region,AmbientLight}} of floors){
            const row=document.createElement('div');
            row.style.cssText='padding:8px 0;border-bottom:1px solid #91857577;display:flex;flex-direction:column;gap:4px';
            const title=document.createElement('strong'),detail=document.createElement('small');
            title.textContent=data.name;
            const doors=Wall.filter(w=>w.door).length;
            detail.textContent=[Region.length+' rooms',Wall.length-doors+' walls',doors+' doors',AmbientLight.length+' lights'].join(' · ');
            row.append(title,detail);preview.append(row);
          }
          button.textContent='Create '+floors.length+(floors.length===1?' scene':' scenes');
          button.disabled=false;
          report('Ready to upload the backgrounds and create inactive scenes. This export contains no private GM journal.');
        }catch(error){report(error.message);}
        finally{input.disabled=false;input.value='';this.setPosition({height:'auto'});}
      };
      button.onclick=async()=>{
        if(!floors||this.importing)return;
        this.importing=true;input.disabled=button.disabled=true;
        try{
          const picker=foundry.applications.apps.FilePicker.implementation;
          const scenes=await importFloors(floors,{
            isGM:game.user.isGM,randomID:()=>foundry.utils.randomID(),
            upload:async file=>(await picker.uploadPersistent(packageId,'',file,{}, {notify:false}))?.path,
            create:data=>foundry.documents.Scene.create(data,{keepEmbeddedIds:true})
          },report);
          report('Created '+scenes.length+(scenes.length===1?' scene':' scenes')+'. Open the Scenes directory to review them.');
          button.textContent='Done';floors=null;
          ui.notifications.info('Dungeon import complete.');
        }catch(error){report(error.message);button.disabled=false;}
        finally{this.importing=false;input.disabled=false;this.setPosition({height:'auto'});}
      };
    }
    async close(options){
      if(this.importing){ui.notifications.warn('Finish importing the dungeon before closing.');return;}
      return super.close(options);
    }
  }
  let window;
  const open=()=>{
    if(!game.user.isGM)return;
    if(window?.rendered)return window.bringToFront();
    window=new ImportWindow();return window.render({force:true});
  };
  Hooks.once('init',()=>{
    // If both packages are installed, the full module provides the UI.
    if(packageId!=='dungeon-architect'&&game.modules.get('dungeon-architect')?.active)return;
    game.settings.registerMenu(packageId,'importZip',{
      name:'Import dungeon ZIP',label:'Import dungeon ZIP',hint:'Create scenes from a Dungeon Architect Foundry export.',
      icon:'fa-solid fa-file-zipper',type:ImportWindow,restricted:true
    });
    Hooks.on('getSceneControlButtons',controls=>{
      if(!game.user.isGM||!controls.tokens)return;
      controls.tokens.tools.architectZip={name:'architectZip',title:'Import dungeon ZIP',icon:'fa-solid fa-file-zipper',
        order:Object.keys(controls.tokens.tools).length,button:true,visible:true,onChange:open};
    });
  });
  return open;
}
