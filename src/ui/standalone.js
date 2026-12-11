import {mountEditor} from './editor.js';
mountEditor(document.querySelector('#architect')).catch(error=>{document.querySelector('#architect').textContent=`Could not start Dungeon Architect: ${error.message}`;console.error(error);});
