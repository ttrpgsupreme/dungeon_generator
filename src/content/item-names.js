import items from './data/items.json' with {type:'json'};
import {fixtures} from './fixtures.js';
const names={...items.names,...Object.fromEntries(Object.entries(fixtures).map(([id,[name]])=>[id,name]))};
export const itemName=id=>Object.hasOwn(names,id)?names[id]:id;
