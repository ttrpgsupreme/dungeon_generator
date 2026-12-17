// PF2e reference prices in copper per listed unit. See docs/pf2e-market.md.
// No compendium IDs are assumed by this offline catalogue.
const entries=[
  ['dagger','Dagger',20],['sword','Longsword',100],['short','Shortsword',90],
  ['chain','Chain shirt',500],['buckler','Buckler',100],['shield','Steel shield',200],
  ['repair','Repair toolkit',200],['hammer','Hammer',10],['bar','Crowbar',50],
  ['lever','Levered crowbar',2000,3],['kukri','Kukri',60,0,'Uncommon'],
  ['bow','Shortbow',300],['longbow','Longbow',600],['arrows','Arrows (10)',10],
  ['backpack','Backpack',10],['bedroll','Bedroll',2],['rope','Rope (50 feet)',50],
  ['torch','Torch',1],['flint','Flint and steel',5],['oil','Oil (1 pint)',1],
  ['rations','Rations (1 week)',40],['soap','Soap',2],['mug','Mug',1],
  ['sacks','Sacks (5)',1],['water','Waterskin',5],['cook','Cookware',100],
  ['hook','Grappling hook',10],['piton','Piton',1],['climb','Climbing kit',50],
  ['fishing','Fishing tackle',80],['compass','Compass',100],['write','Writing set',100],
  ['candles','Candles (10)',1],['chalk','Chalk (10)',1],['saddle','Saddlebags',20],
  ['healer','Healer’s toolkit',500],['expanded','Expanded healer’s toolkit',5000,3],
  ['minor','Healing potion (minor)',400,1],['lesser','Healing potion (lesser)',1200,3],
  ['elixir','Elixir of life (minor)',300,1],['antidote','Antidote (lesser)',300,1],
  ['wine','Wine of the Blood',3000,5,'Rare']
];
export const catalogue=Object.fromEntries(entries.map(([id,name,base,level=0,rarity='Common'])=>
  [id,{id,name,base,level,rarity}]));

const meals=[['Poor meal',1],['Square meal',3],['Fine dining',100]];
const rooms=[['Floor space · day',3],['Bed · day',10],['Private room for two · day',80]];
const drinks=[['Mug of ale',1],['Keg of ale',20],['Tea or coffee · pot',2],['Bottle of wine',10]];
// First listing is the shop's staple. Unpriced services require a GM quote.
const shop=(items,industry,services=[])=>({items:items.split(' '),industry,services});
export const businesses={
  Smithy:shop('repair sword short dagger buckler shield chain hammer bar lever kukri','mining',[['Weapon and armour repair']]),
  'Trading Post':shop('rations backpack bedroll rope torch flint oil soap water cook sacks hook piton climb fishing compass write candles chalk','market'),
  Apothecary:shop('healer minor elixir antidote lesser soap expanded wine','pilgrim',[['Treatment and consultation']]),
  Bowyer:shop('arrows bow longbow repair','timber',[['Bow restringing']]),
  'Coaching Inn':shop('rations water soap candles','market',[...rooms,...meals,...drinks]),
  'Boarding House':shop('bedroll soap candles','pilgrim',[...rooms,...meals]),
  'Livery Stable':shop('saddle rope sacks','farm',[['Stabling · day',2]]),
  'Caravan Yard':shop('rope saddle water bedroll rations compass oil torch','market',[['Caravan · 5 miles',3],['Carriage · 5 miles',20]]),
  Brewhouse:shop('mug water','farm',drinks),
  Bakehouse:shop('rations sacks','farm',meals.slice(0,2)),
  Dairy:shop('rations','farm',meals.slice(0,2)),
  Mill:shop('sacks rations','farm',[['Grain milling']]),
  Pottery:shop('mug cook','market',[['Custom ceramics']]),
  Weaver:shop('bedroll sacks rope backpack','market',[['Mending']]),
  Smelter:shop('hammer bar repair','mining',[['Metal casting']]),
  Sawmill:shop('hammer rope','timber',[['Cut timber to order']]),
  Moneychanger:shop('write','market',[['Coin exchange'],['Appraisal']])
};
