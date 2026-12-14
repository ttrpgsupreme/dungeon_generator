import items from './data/items.json' with {type:'json'};
const {names}=items;
export const itemName=id=>Object.hasOwn(names,id)?names[id]:id;
