import {registerImporter} from './importer/register.js';
import {mountEditor} from '../ui/editor.js';
import {createFoundryDungeon,MODULE_ID} from './compiler.js';
import {generateDungeon} from '../core/generator.js';
import {importDungeon} from '../core/validation.js';

const openImporter=registerImporter(MODULE_ID);

class DungeonArchitectApplication extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS={id:'dungeon-architect-editor',classes:['dungeon-architect-window'],window:{title:'Dungeon Architect',resizable:true,icon:'fa-solid fa-dungeon'},position:{width:1400,height:900}};
  async _renderHTML(){return document.createElement('div');}
  _replaceHTML(result,content){
    this.editor?.dispose();content.replaceChildren(result);result.style.height='100%';
    const generation=this._editorGeneration=(this._editorGeneration??0)+1;
    mountEditor(result,{onCompile:createFoundryDungeon,initialModel:this.initialModel,storageKey:`dungeon-architect:${game.world.id}:${game.user.id}:v1`}).then(editor=>{
      if(generation!==this._editorGeneration)editor.dispose();else this.editor=editor;
    }).catch(error=>ui.notifications.error(`Dungeon Architect: ${error.message}`));this.initialModel=undefined;
  }
  async close(options){this._editorGeneration=(this._editorGeneration??0)+1;this.editor?.dispose();return super.close(options);}
}

let application;
function open(model){
  if(!game.user.isGM){ui.notifications.warn('Dungeon Architect is a GM tool.');return;}
  if(application?.rendered){if(model)application.editor.load(model);application.bringToFront();return application;}
  application=new DungeonArchitectApplication();application.initialModel=model;application.render({force:true});return application;
}
Hooks.once('init',()=>{
  game.settings.registerMenu(MODULE_ID,'editor',{name:'Dungeon Architect',label:'Open Dungeon Architect',hint:'Generate, edit and export illustrated dungeon scenes.',icon:'fa-solid fa-dungeon',type:DungeonArchitectApplication,restricted:true});
});
Hooks.once('ready',()=>{
  game.modules.get(MODULE_ID).api={open,openImporter,generate:generateDungeon,createScenes:createFoundryDungeon,openJournal:journal=>{
    if(!game.user.isGM)throw new Error('Only the GM can open dungeon models.');
    const model=journal.getFlag(MODULE_ID,'model');if(!model)throw new Error('This journal has no Dungeon Architect model.');
    return open(importDungeon(JSON.stringify(model)));
  }};
});
Hooks.on('getSceneControlButtons',controls=>{
  if(!game.user.isGM||!controls.tokens)return;
  controls.tokens.tools.dungeonArchitect={name:'dungeonArchitect',title:'Dungeon Architect',icon:'fa-solid fa-dungeon',order:Object.keys(controls.tokens.tools).length,button:true,visible:true,onChange:()=>open()};
});
