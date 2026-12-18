import {goods,curiosityPieces} from './inn-goods.js';
import {plants} from './plants.js';
// Width and depth in feet, also used for free placement and thumbnails.
export const fixtures={
  firebox:['Firebrick smelter',9,4.8,'Craft & industry','Smithy'],
  mouldbench:['Sand mould bed',9,4.4,'Craft & industry','Smithy'],
  crucible:['Pouring crucible',4.6,4.6,'Craft & industry','Smithy'],
  quenchvat:['Iron quench tank',9,4.5,'Craft & industry','Smithy'],
  toolrail:['Tool rail',8,3,'Craft & industry','Equipment'],
  alembic:['Copper alembic',4.6,4.6,'Academic & arcane','Laboratory'],
  memorial:['Carved name shrine',8.5,4,'Religious & ritual','Funerary'],
  votives:['Votive lights',3.6,3,'Religious & ritual','Devotion'],
  reliquary:['Gilded reliquary',4,3.5,'Religious & ritual','Devotion'],
  scrollpress:['Scroll cabinet',8,3.6,'Academic & arcane','Study'],
  linenpress:['Linen shelves',8,3.5,'Furniture','Cabinets'],
  slipperchest:['Blanket chest',4.5,3.25,'Furniture','Sleeping'],
  washbowl:['Ewer and wash bowl',3.6,3.6,'Furniture','Sleeping'],
  pantryrack:['Provision shelf',8.8,3.8,'Kitchen & dining','Cooking'],
  harvest:['Produce crate',4,4,'Storage','Containers'],
  bottlebin:['Bottle rack',8,3.5,'Storage','Containers'],
  fieldkit:['Rolled travelling kit',4.2,3.6,'Outdoor','Travel'],
  arrowstand:['Arrow stand',3.8,3.8,'Military','Equipment'],
  fernbed:['Fern colony',4.5,4.5,'Natural','Growth'],
  spar:['Mineral outcrop',4.6,4.6,'Natural','Stone'],
  boneheap:['Picked bones',4,4,'Dungeon dressing','Remains']
};
export const workshopTypes=Object.keys(fixtures);
Object.assign(fixtures,goods,plants);
export const fixtureTypes=Object.keys(fixtures);
export const fixtureSizes=Object.fromEntries(fixtureTypes.map(k=>[k,fixtures[k].slice(1,3)]));

// Ordered by importance. The solver can omit secondary pieces in tight rooms.
const rooms={
  'Hall of Names':'memorial votives memorial reliquary',
  'Ossuary':'memorial votives boneheap',
  'Casting Floor':'mouldbench crucible mouldbench toolrail',
  'Furnace Hall':'firebox crucible toolrail',
  'Quench Baths':'quenchvat toolrail quenchvat',
  'Distillation Hall':'alembic bottlebin',
  'Wine Vault':'bottlebin bottlebin','Beer Cellar':'bottlebin',
  'Vaulted Undercroft':'pantryrack harvest','Linen Store':'linenpress slipperchest',
  'Tool Store':'toolrail fieldkit','Fuel Store':'toolrail',
  'Specimen Ward':'alembic bottlebin','Infirmary':'washbowl linenpress',
  'Archery Range':'arrowstand arrowstand','Stables':'fieldkit',
  'Pantry':'pantryrack harvest harvest','Scullery':'pantryrack washbowl'
};
const patterns={
  smith:'mouldbench crucible toolrail',craft:'toolrail',mining:'toolrail spar',
  medical:'washbowl linenpress',sleep:'slipperchest washbowl linenpress',camp:'fieldkit',
  writing:'scrollpress',library:'scrollpress',observation:'scrollpress',
  dining:'bottlebin pantryrack',cooking:'pantryrack harvest',washing:'linenpress washbowl',
  vaults:'bottlebin',cooperage:'bottlebin',brew:'bottlebin alembic',
  equipment:'arrowstand fieldkit',watch:'arrowstand',signals:'fieldkit',
  memorial:'memorial votives',worship:'votives reliquary',ritual:'votives',
  relics:'reliquary votives',urns:'votives',burials:'memorial votives',
  embalm:'votives washbowl',remains:'boneheap',growth:'fernbed',roots:'fernbed',
  fossils:'boneheap',stones:'spar',crystals:'spar'
};
// Many lairs share a stone-floor recipe. Dress the inhabited parts by
// purpose instead of repeating a mineral cluster throughout every cave.
const habitats={
  wolf:{'Bone Midden':'boneheap','Kill Cache':'boneheap','Gnawing Pit':'boneheap','Watering Hole':'fernbed','Scent Ridge':'fernbed'},
  basilisk:{'Stone Menagerie':'boneheap','Calcite Spring':'spar'},
  dragon:{'Feeding Pit':'boneheap','Bone Crevice':'boneheap','Trophy Shelf':'reliquary','Tribute Cache':'reliquary','Goldsmith’s Ransom':'crucible'},
  spider:{'Hanging Larder':'boneheap','Bone Drop':'boneheap','Prey Cache':'fieldkit','Discarded Shells':'boneheap'},
  ghoul:{'Carrion Court':'boneheap','Marrow Pit':'boneheap','Lost Names':'memorial','Defiled Shrine':'votives','Grave Goods':'reliquary','Ossuary':'memorial boneheap'},
  troll:{'Feasting Cave':'boneheap','Hide Bed':'fieldkit'},
  kobold:{'Scrap Workshop':'toolrail','Tool Niche':'toolrail','Smelting Pit':'crucible','Bunk Nook':'fieldkit','Fungus Beds':'fernbed'},
  tide:{'Wreck Shelf':'fieldkit','Broken Hull':'bottlebin','Sunken Cargo':'harvest','Reef Garden':'fernbed'},
  glacier:{'Frozen Caravan':'fieldkit','Trapped Herd':'boneheap','Ice Lens':'spar','Icefall':'spar','Blue Dome':'spar'},
  basalt:{'Obsidian Shelf':'spar','Cooling Columns':'spar','Glassfall':'spar','Glass Beach':'spar'}
};
export function roomFixtures(theme,name,pattern){
  if(habitats[theme])return habitats[theme][name]?.split(' ')??[];
  if(theme==='sewer'&&/Tank|Beds|Basin|Drain/.test(name))return [];
  if(theme==='settlement'&&/Green|Yard|Pen|Cropland|Terrace|Orchard/.test(name))return [];
  if(/Granary|Dairy|Trading Post/.test(name))return ['pantryrack','harvest'];
  if(/Armoury|Armory|Bowyer/.test(name))return ['arrowstand','toolrail'];
  if(/Office|Moneychanger|Town Hall|Counting Room/.test(name))return ['scrollpress'];
  if(theme==='prison'&&/Cell/.test(name))return [];
  if(/Potion|Alchemy|Laboratory|Still Room|Mixing Lab/.test(name))return ['alembic','bottlebin'];
  if(/Larder|Root Store|Grain Store|Cold Cellar|Provisions/.test(name)&&!['spider','ghoul'].includes(theme))return ['harvest','pantryrack'];
  const list=rooms[name]??patterns[pattern];
  return list?list.split(' '):[];
}
export function replacesInlay(theme,motif){
  if(theme==='inn'&&Object.hasOwn(curiosityPieces,motif))return true;
  return ['casting','tablets','boards','coil'].includes(motif)||
    theme==='foundry'&&['kiln','tanks'].includes(motif);
}
