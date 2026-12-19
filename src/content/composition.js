import {catalog,roomIndex} from './catalog.js';
import {plants} from './plants.js';
import {ASSET_IDS} from './themes.js';
import {details} from '../illustration/details-icons.js';
import {fixtureSizes,roomFixtures} from './fixtures.js';
import {tavernRooms,smallGoods,supper,wreckage,furRugs,fireplaces} from './inn-goods.js';

const words=s=>s.split(' ').filter(Boolean);
const wide=words('sideboard wardrobe writingtable sofa divan displaycase partition cupboard washstand banquet bench pew bookshelf workbench rack niches locker desk counter altar');
const long=words('canopybed bed cot sarcophagus slab bedroll bier');
const fixed=words('wardrobe cupboard sideboard canopybed bed cot bookshelf rack niches locker hearth');
const edges=words('counter workbench forge trough cask crate barrel chest sacks pump shelfcap');
const scatter=words('bones fungi root fossil crystal rock geode reeds stalagmite caps nest kelp coral frost');
const surfaces={
  vanity:'hairbrush jewelcase perfume candles',
  sideboard:'plate pitcher fruitbowl',writingtable:'inkpot folio letter',nightstand:'taper folio mug',
  roundtable:'pie plate goblet fruitbowl',butcherblock:'bread mallet',washstand:'soap bottle',
  desk:'quill ledger candles scrolls map inkpots folio letter inkpot',workbench:'tongs mallet mortar flasks scalespan ingots jars retort',
  table:'bread tankards pitcher dice mug pie plate',banquet:'bread tankards pitcher goblet fruitbowl plate',counter:'keys ledger tankards scalespan bread bottle',
  altar:'candles chalice censer alms',lectern:'scrolls quill',slab:'bandage jars thread',chest:'coins seal crown',
  vat:'paddle',forge:'coals',anvil:'mallet',bookshelf:'scrolls',locker:'keys',basin:'soap'
};
export const tabletop=new Set([...Object.values(surfaces).flatMap(words),...words('coins skull horn compass globe herbs dice perfume specimen mirror chalice')]);
for(const type of ['coals','paddle'])tabletop.delete(type);
tabletop.add('mould');
for(const type of smallGoods)tabletop.add(type);
export const supports=new Set(words('desk table sideboard writingtable nightstand roundtable butcherblock washstand banquet counter workbench altar slab chest'));
supports.add('vanity');
const relations={
  bed:'chest stool candles',cot:'stool bandage',desk:'chair bookshelf',workbench:'stool rack',
  forge:'coals anvil bellows',anvil:'trough tongs forge',vat:'cask malt bucket',
  altar:'candles pew',throne:'brazier standard',table:'chair stool',banquet:'bench',rack:'shields chest',
  cask:'barrel cask',crate:'sacks barrel',hearth:'cauldron coals',pump:'drain',bookshelf:'desk chair'
};
const heat=[...fireplaces,...words('forge hearth brazier firepit')],fragile=words('straw bed bookshelf scrolls bedroll');
export const objects=new Map([...new Set([...ASSET_IDS,...Object.keys(details)])].map(type=>{
  const nature=scatter.includes(type),wall=fixed.includes(type),edge=edges.includes(type);
  const size=[wide.includes(type)||fixtureSizes[type]?.[0]>5?2:1,long.includes(type)||fixtureSizes[type]?.[1]>5?2:1];
  const category=nature?'terrain':surfaces[type]?'station':wall?'fixture':edge?'storage':'prop';
  return [type,{type,physical:size,visual:size.map(v=>v*.94),front:[0,1],turns:[0,90,180,270],
    anchor:wall?'wall':edge?'edge':'floor',category,clearance:nature?0:1,interaction:wall?'front':'adjacent',
    priority:wall?3:edge?2:1,cluster:nature||edge,compatible:words(relations[type]??''),
    avoid:heat.includes(type)?fragile:fragile.includes(type)?heat:[],surface:words(surfaces[type]??''),
    underlay:words('throne bed canopybed table roundtable sofa banquet altar desk').includes(type)?'rug':null,parents:[],rooms:[]}];
}));
for(const o of objects.values())for(const child of o.surface)objects.get(child)?.parents.push(o.type);

// Coordinates are fractions of the available half-extents. Positive depth
// points toward the public threshold. Each plan defines a focus and four bays.
const plans={
  aisle:[[0,-1],[-.62,-.48],[.62,-.48],[-.62,.55],[.62,.55]],
  corner:[[-1,-1],[-1,-.34],[-.35,-1],[-1,.54],[.55,-1]],
  island:[[0,-.27],[-.52,0],[.52,0],[0,.6],[0,-1]],
  wings:[[0,-1],[-1,-.7],[1,-.7],[-1,.68],[1,.68]],
  bank:[[-.7,-1],[-.26,-1],[.33,-1],[.94,-1],[1,-.35]],
  arc:[[0,-1],[-.82,-.2],[-.44,.47],[.44,.47],[.82,-.2]],
  cross:[[-1,0],[-.42,0],[.42,0],[1,0],[0,-1]],
  split:[[-.76,-.77],[.7,.68],[.4,.92],[-.55,-.32],[-.97,-.22]],
  ring:[[0,-1],[-1,0],[1,0],[0,1],[0,-.45]],
  rows:[[-.8,-.75],[-.3,-.75],[.3,-.75],[.8,-.75],[-.8,.25]],
  scatter:[[-.62,.53],[.74,-.69],[.46,.6],[-.4,-.15],[.15,-.35]]
};
const families={
  throne:['aisle wings ring arc corner','Royal Processional|Pillared Hall|Warlord’s Court|Council Chamber|Grand Audience Hall'],
  smith:['aisle corner wings island bank','Traditional Smithy|Corner Forge|Industrial Smithy|Central Hearth|Artisan Workshop'],
  brew:['corner rows island bank split','Traditional Brewhouse|Monastic Brewery|Commercial Brewery|Tavern Microbrewery|Rustic Brewery'],
  dorm:['wings bank corner split ring','Facing beds|Long dormitory|Corner bunks|Paired suites|Perimeter beds'],
  hall:['aisle wings arc ring cross','Procession|Twin galleries|Audience arc|Perimeter court|Transverse hall'],
  meal:['aisle cross wings corner island','High table|Cross tables|Twin messes|Corner booths|Common table'],
  study:['bank wings corner cross split','Window desks|Facing rows|Private study|Reading bench|Paired alcoves'],
  store:['bank rows corner split ring','Wall stores|Parallel stacks|Receiving corner|Two depots|Clear loading court'],
  workshop:['bank corner island wings split','Production line|Return bench|Work island|Twin stations|Clean and dirty bays'],
  wild:['bank split scatter ring island','Ledge colony|Two outcrops|Broken trail|Hollow ring|Central mass'],
  passage:['wings corner bank split ring','Flanking posts|Corner shelter|Service wall|Offset posts|Open crossing']
};
const kinds={
  dorm:'sleep medical cells',hall:'colonnade worship memorial ritual relics burials urns vaults',
  meal:'dining camp',study:'writing library observation',store:'cooperage stores equipment remains treasure',
  workshop:'craft embalm washing plumbing cooking mining stalls',wild:'growth roots crystals shore fossils stones',
  passage:'yard watch transit signals'
};
const needs={
  smith:'anvil trough workbench coals ingots tongs',brew:'vat malt cask workbench',sleep:'bed chest',
  medical:'cot bandage',cells:'bedroll basin',library:'bookshelf desk chair',writing:'desk chair',
  craft:'stool',cooking:'cauldron workbench',watch:'rack bench',equipment:'rack',dining:'banquet bench bench',
  worship:'candles',burials:'sarcophagus',stalls:'straw',camp:'bedroll',cooperage:'barrel',
  embalm:'slab jars',plumbing:'drain',washing:'bucket',mining:'orecart',stores:'crate',ritual:'candles',
  signals:'coals',vaults:'cask',observation:'desk chair',treasure:'coins',remains:'bones',urns:'urn'
};
const special={
  'Reception Hall':['hall','standard sofa sofa'],
  'Music Room':['hall','sofa armchair drum'],
  'Royal Suite':['dorm','nightstand wardrobe divan'],
  'Pilgrim Hall':['hall','bench bench'],
  'Purification Baths':['hall','basin drain bench'],
  'Storage Aisle':['passage','crate'],Gallery:['passage','statue'],
  'Stair Landing':['passage','bench'],'House Passage':['passage','chest'],
  'Serving Passage':['passage','counter'],'Service Landing':['passage','basket'],
  'Upper Passage':['passage','standard'],
  'Distillation Hall':['workshop','retort flasks workbench'],Glassworks:['workshop','workbench tongs coals'],
  'Mixing Lab':['workshop','mortar flasks stool'],Laboratory:['workshop','retort flasks stool'],
  'Still Room':['workshop','retort flasks'],Smelter:['workshop','coals ingots bellows'],
  'Furnace Hall':['workshop','coals ingots bellows'],'Smelting Pit':['workshop','coals ingots'],
  'Scrap Workshop':['workshop','mallet ingots'],'Bunk Nook':['dorm','chest'],
  'Feasting Cave':['meal','table stool'],'Counting Room':['study','desk chair ledger'],
  'Council Chamber':['hall','table chair chair'], 'Guard Hall':['passage','rack bench shields'],
  'Cell Block':['dorm','basin'], 'Solitary Cell':['dorm',''],
  'Intake Hall':['study','desk chair'], 'Interrogation Room':['study','chair chair'],
  'Holding Cell':['dorm','bench'], 'Remand Cell':['dorm','stool'],
  'Recovery Cell':['dorm','bandage'], 'Debtors’ Cell':['dorm','ledger'],
  'Exercise Yard':['passage','bench'],
  'Training Yard':['passage',''],Cropland:['wild',''], 'Stock Pen':['passage','trough'],
  'Goat Terrace':['passage','trough'],'Market Green':['store','counter basket'],
  'Great Well':['passage','well'],'Old Mineshaft':['passage','winch'],
  'Standing Stones':['wild','rock'],'Elder Tree':['wild','root'],
  'Coin Fountain':['passage','well'],'Star Dial':['passage',''],'Sunken Theatre':['passage','']
};
const programmes={
  smith:'heating|hammering|quenching|finishing|stock',brew:'mashing|fermenting|preparation|cellaring|packing',
  throne:'dais|honour guard|audience|witnesses|retinue',dorm:'belongings|rest|bedside|care|linen',
  hall:'ceremony|attendance|offerings|procession|witnesses',meal:'service|dining|seating|provisions|clearing',
  study:'study|writing|reading|records|supplies',store:'receiving|sorting|storage|overflow|dispatch',
  workshop:'production|preparation|tools|finishing|supplies',wild:'habitat|shelter|feeding|fringe|traces',
  passage:'landmark|watch|equipment|supplies|approach'
};
const additions={
  dorm:['nightstand','wardrobe','partition','washstand','canopybed'],study:['bookcart','writingtable','armchair','lecternstand','displaycase'],
  meal:['sideboard','roundtable','cupboard','sofa','divan'],hall:['displaycase','lecternstand','sideboard'],
  workshop:['butcherblock','cupboard','washstand'],store:['cupboard','displaycase','sideboard']
};
export const profiles=new Map();
for(const [theme,site] of catalog.sites){
  for(const {name,slot,furnishing:f} of site.rooms){
    const id=theme+'/'+slot,pattern=f.pattern,override=special[name];
    const family=override?.[0]??(f.focus==='throne'?'throne':families[pattern]?pattern:
      Object.keys(kinds).find(k=>words(kinds[k]).includes(pattern)));
    const [forms,names]=families[family],zones=programmes[family].split('|');
    const focus=f.focus;
    const essentials=words(override?.[1]??needs[pattern]??'');
    if(essentials.includes(focus)&&pattern!=='brew')essentials.splice(essentials.indexOf(focus),1);
    const furnishings=site.natural||pattern==='camp'||family==='wild'?[]:additions[family]??[];
    const required=[focus,...essentials],optional=[...f.group,...f.extra,...furnishings],story=f.tools??[];
    const formal=['hall','throne','dorm'].includes(family);
    const layouts=words(forms).map((form,i)=>({form,name:names.split('|')[i],
      zones:plans[form].map(([x,y],j)=>({name:zones[j],x,y,min:1}))}));
    const fittings=roomFixtures(theme,name,pattern);
    const profile={id,theme,slot,name,pattern,family,focus,required,optional,story,layouts,fittings,
      assembly:f.group,furnishings,density:family==='passage'?.55:family==='wild'?.72:1,
      symmetry:formal?'formal':family==='wild'?'organic':'balanced',axis:family==='throne'||pattern==='worship',
      minimum:Math.max(2,Math.ceil(Math.sqrt(required.length+1))),circulation:'connected'};
    profiles.set(id,profile);
    const innGoods=theme==='inn'?words(tavernRooms[name]??''):[];
    if(['settlement','castle','watch','inn','monastery','temple','palace'].includes(theme)&&
      /Yard|Garden|Orchard|Green|Cloister|Court|Cottage|Farmhouse|Grove|Bailey|Gatehouse/.test(name))innGoods.push(...Object.keys(plants));
    if(/^(Cottage|Farmhouse|Coaching Inn|Common Room|Taproom|Parlour|Private Suite|Guest Quarters|Great Hall|Throne Room|Dining Room|Road Lodge|Boarding House)$/.test(name))innGoods.push(...fireplaces,...furRugs);
    if(theme==='civic')innGoods.push('desk','chair','table','bench','armchair','standard','bookshelf','candles','lectern');
    if(theme==='inn'&&name==='Common Room')innGoods.push(...catalog.landmarks.inn.map(([,id])=>id));
    if(pattern==='sleep'||family==='dorm'&&pattern!=='cells')innGoods.push('nightstand','vanity','hairbrush','jewelcase','slippers','nightjug','foldedrobe');
    if(pattern==='dining')innGoods.push(...supper);
    if(!site.natural&&family!=='wild')innGoods.push(...wreckage);
    for(const t of new Set([...required,...optional,...story,...fittings,...innGoods])){
      if(!objects.has(t))throw Error('Unknown furnishing '+t+' in '+id);
      objects.get(t).rooms.push(id);
    }
  }
}
export function profileFor(d,r){
  const theme=r.siteTheme??d.settings.theme;
  // Once the beds have a room of their own, the front room can hold the hearth.
  const kitchen=theme==='settlement'&&r.purpose==='Cottage'&&d.rooms.some(q=>q.homeId===r.id&&q.purpose==='Family Lodging');
  return profiles.get(theme+'/'+(kitchen?roomIndex(theme,'Farmhouse'):r.templateIndex));
}

