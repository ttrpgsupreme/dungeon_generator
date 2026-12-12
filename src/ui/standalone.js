import {mountEditor} from './editor.js';
import {generateDungeon} from '../core/generator.js';

// Seed links have independent drafts so opening an example preserves ongoing work.
const query=new URLSearchParams(location.search);
const seed=query.get('seed')?.trim().slice(0,120);
const options={};
if(seed){
  const model=generateDungeon({seed,palette:'parchment',theme:query.get('theme')||'monastery',
    rooms:query.get('rooms')||20,condition:query.get('condition')||'overgrown'});
  const {theme,condition,rooms}=model.settings;
  options.storageKey=JSON.stringify(['dungeon-architect:example',seed,theme,condition,rooms]);
  try{if(!localStorage.getItem(options.storageKey))options.initialModel=model;}
  catch{options.initialModel=model;}
}
mountEditor(document.querySelector('#architect'),options).catch(error=>{
  document.querySelector('#architect').textContent='Could not start Delve Forge: '+error.message;
  console.error(error);
});
