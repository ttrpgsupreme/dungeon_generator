import {catalog} from './catalog.js';

// Long pieces use the same two-cell footprint as a taproom counter.
export const curiosityPieces=Object.fromEntries(catalog.landmarks.inn.map(([,id,name])=>{
  const wide=['inn-oracle','inn-whale','inn-loom','inn-anchor','inn-mushrooms','inn-snail','inn-mirror'].includes(id);
  return [id,[name,wide?10:5,5,'Furniture','Inn curiosities']];
}));

// Individual pieces, with unrotated footprint in feet. Small settings can
// be placed on compatible furniture as well as dropped on a floor.
export const furRugs=['bearskin','wolfskin','staghide','tigerhide'];
export const fireplaces=['stonehearth','castlehearth'];
const sets=[
  ['Furniture','Fur rugs',[
    ['bearskin','Brown bear rug',10,5],['wolfskin','Winter wolf rug',10,5],
    ['staghide','Dappled deer hide',10,5],['tigerhide','Striped tiger rug',10,5]
  ]],
  ['Furniture','Fireplaces',[
    ['stonehearth','Fieldstone fireplace',10,5],['castlehearth','Carved stone fireplace',10,5]
  ]],
  ['Outdoor','Stable',[
    ['stallrail','Timber stall divider',2.5,10],['hayrack','Hay manger',5,3.75],
    ['feedbin','Oat bin',3.75,3.75],['tackhooks','Bridles and halters',5,3.75]
  ]],
  ['Furniture','Dressing room',[
    ['vanity','Mirrored vanity',8.75,5],['jewelcase','Open jewel case',2.5,2.5],
    ['hairbrush','Comb and hairbrush',2.5,2.5],['slippers','House slippers',2.5,2.5],
    ['nightjug','Bedside water jug',2.5,2.5],['foldedrobe','Folded robe',3.75,3.75]
  ]],
  ['Furniture','Taproom',[
    ['tapbar','Brass beer engines',10,4],['barreturn','Corner bar counter',5,5],
    ['barback','Wall of spirits',10,3.75],['alecradle','Tapped cask stand',5,5],
    ['settle','High-backed settle',8.75,3.75],['fireside','Wing chair',4,4.5],
    ['logbin','Split firewood basket',4,3.75],['coatpegs','Cloaks and hats',7.5,3.75],
    ['keyboardrack','Room key board',5,3.75],['boottray','Boot tray',4,3.75]
  ]],
  ['Furniture','Music & games',[
    ['minstrel','Minstrel platform',10,5],['lute','Pearwood lute',4.5,4.5],
    ['fiddle','Fiddle and bow',4,4],['pipes','Reed pipes',2.5,2.5],
    ['songbook','Open songbook',2.5,2.5],['tiphat','Hat with tips',2.5,2.5],
    ['draughts','Draughts table',5,5],['cardfan','Playing cards',2.5,2.5],
    ['dicetray','Dice tray',2.5,2.5],['chipbox','Betting tokens',2.5,2.5]
  ]],
  ['Kitchen & dining','Supper',[
    ['cheeseplate','Cheese and grapes',2.5,2.5],['roast','Roast on a platter',3.75,3.75],
    ['pottage','Soup and spoon',2.5,2.5],['beerflight','Ale sampler',2.5,2.5],
    ['tea','Tea service',2.5,2.5],['pastries','Basket of buns',2.5,2.5],
    ['sausages','Curing rack',7.5,3.75],['herbrack','Drying herbs',7.5,3.75],
    ['dishstack','Stacked crockery',3.75,3.75],['churn','Butter churn',3.75,3.75]
  ]],
  ['Outdoor','Caravan',[
    ['ridgepole','Striped ridge tent',10,5],['packcart','Loaded wagon',10,5],
    ['marketawning','Canvas market stall',10,5],['hitchrail','Hitching rail',10,3.75],
    ['saddletree','Saddle stand',5,5],['haybales','Bound hay bales',8.75,5],
    ['packframe','Expedition pack',3.75,5],['campstove','Camp kettle',5,5],
    ['sawhorse','Sawhorse and timber',8.75,3.75],['woodpile','Stacked logs',8.75,5]
  ]],
  ['Dungeon dressing','Clutter',[
    ['mapcase','Maps and dividers',2.5,2.5],['letters','Scattered letters',2.5,2.5],
    ['purse','Spilled purse',2.5,2.5],['dyebasket','Basket of yarn',3.75,3.75],
    ['amenders','Mending kit',2.5,2.5],['armourheap','Discarded armour',5,5],
    ['splinters','Broken furniture',5,5],['barricade','Nailed barricade',10,5],
    ['rubbleheap','Tumbled masonry',5,5],['spiltwine','Broken wine jug',3.75,3.75]
  ]]
];
export const goods=Object.fromEntries(sets.flatMap(([group,section,items])=>
  items.map(([id,label,w,h])=>[id,[label,w,h,group,section]])));
Object.assign(goods,curiosityPieces);
export const smallGoods=Object.keys(goods).filter(k=>goods[k][1]===2.5||k==='roast');
export const tavernStyles={
  song:{hall:'Taproom',wing:'Parlour',side:'Meeting Room',feature:['minstrel','lute','fiddle','tiphat']},
  caravan:{hall:'Inn Yard',wing:'Stables',side:'Pack Room',feature:['coatpegs','packframe','saddletree']},
  hearth:{hall:'House Passage',wing:'Washhouse',side:'Parlour',feature:['hearth','fireside','logbin','settle']},
  dice:{hall:'Dining Room',wing:'Strongbox',side:'Meeting Room',feature:['draughts','chipbox','settle']}
};
export const tavernRooms={
  'Common Room':'tapbar barreturn barback alecradle settle fireside logbin coatpegs minstrel lute fiddle pipes songbook tiphat draughts chipbox packframe saddletree',
  'Taproom':'tapbar barback alecradle barreturn settle draughts',
  'Parlour':'fireside logbin draughts tea','Meeting Room':'mapcase letters purse',
  'Coach Passage':'keyboardrack coatpegs boottray','Stair Landing':'keyboardrack boottray',
  'Serving Passage':'dishstack coatpegs','Kitchen':'sausages herbrack churn dishstack',
  'Scullery':'dishstack churn','Pantry':'herbrack sausages','Beer Cellar':'alecradle',
  'Private Suite':'fireside tea','Guest Quarters':'boottray packframe','Linen Store':'dyebasket amenders',
  'Chamber':'packframe boottray','Staff Quarters':'coatpegs dyebasket',
  'Coach House':'packcart sawhorse','Stables':'stallrail hayrack feedbin tackhooks hitchrail saddletree haybales','Hayloft':'haybales',
  'Pack Room':'packframe saddletree','Harness Room':'saddletree hitchrail',
  'Inn Yard':'ridgepole packcart marketawning hitchrail campstove woodpile',
  'Covered Court':'packcart marketawning campstove'
};
export const supper=['cheeseplate','roast','pottage','beerflight','tea','pastries','cardfan','dicetray','chipbox'];
export const wreckage=['splinters','barricade','armourheap','rubbleheap','spiltwine'];
