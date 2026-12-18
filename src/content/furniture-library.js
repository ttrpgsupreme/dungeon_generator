import {oakSizes} from './oak-sizes.js';
import {fixtures,fixtureSizes} from './fixtures.js';
import {objects,profiles} from './composition.js';

const sections={
  Furniture:{
    Seating:'chair armchair throne bench stool sofa divan pew',
    Sleeping:'bed cot bedroll canopybed nightstand',
    Tables:'table roundtable banquet desk writingtable sideboard counter',
    Cabinets:'bookshelf wardrobe cupboard washstand displaycase partition mirror'
  },
  Storage:{Containers:'crate barrel cask chest locker basket jars sacks',Supplies:'bucket hoops keys scalespan planks'},
  'Craft & industry':{
    Smithy:'forge anvil workbench bellows ingots coals mould mallet tongs',
    Brewing:'vat malt paddle press',Equipment:'wheel winch pump orecart block thread'
  },
  'Kitchen & dining':{
    Cooking:'butcherblock cauldron hearth stewpot basin soap fishrack',
    Food:'pie fruitbowl bread',Tableware:'tankards plate goblet mug pitcher bottle'
  },
  'Religious & ritual':{Devotion:'altar shrine idol effigy censer statue font bell alms wreath lecternstand',Funerary:'bier urn niches slab sarcophagus'},
  Military:{Equipment:'shields rack standard hornhelm horn drum',Captivity:'shackles grate'},
  'Academic & arcane':{
    Study:'folio letter quill bookcart map ledger inkpots inkpot scrolls lectern seal',
    Laboratory:'flasks retort mortar specimen bandage herbs perfume',
    Apparatus:'globe scrying telescope orrery sigil spyglass compass'
  },
  Natural:{
    Growth:'root fungi reeds caps nest shelfcap spores',Stone:'rock crystal fossil geode stalagmite stalactites gravel',
    Volcanic:'cinders basalt caldera lavaropes fumarole sulfur obsidian scorch',
    Ice:'icicles windcrust iceflower frost icefloes serac',
    Coast:'kelp shells driftwood tidepool coral barnacles clam'
  },
  'Dungeon dressing':{Remains:'bones ribs skull offal pelt scales talons tusk carapace bats',Webs:'web silk spinner cocoon silkbag',Fixtures:'drain rope'},
  Treasure:{Valuables:'hoard coins crown chalice mask harp dice'},
  Outdoor:{Travel:'sledge handcart anchor',Courtyard:'well sundial trough straw pillar'},
  Lighting:{Flames:'firepit lantern brazier candles taper'}
};
export const groups=new Map();
for(const [id,[,,,category,section]] of Object.entries(fixtures))groups.set(id,{category,section});
for(const [category,children] of Object.entries(sections))for(const [section,ids] of Object.entries(children))
  for(const id of ids.split(' '))groups.set(id,{category,section});

// Feet along the unrotated artwork axes, before scaling. Logical placement
// remains conservative in generated rooms. All pivots are at the centre.
export const studies={
  table:[8.75,5],roundtable:[6.25,6.25],banquet:[10,5],desk:[7.5,5],workbench:[7.5,3.75],counter:[8.75,3.75],
  chair:[3.75,3.75],armchair:[5,5],throne:[5,5],bench:[8.75,3.75],stool:[3.75,3.75],
  bed:[5,10],canopybed:[5,10],cot:[3.75,8.75],nightstand:[3.75,3.75],
  barrel:[2.5,2.5],cask:[3.5,4],vat:[5,5],chest:[3.5,2],crate:[3,3],
  bookshelf:[6.25,2.5],cupboard:[5,2.5],wardrobe:[6.25,3.75],sideboard:[7.5,2.5],
  forge:[5,5],anvil:[3,2],altar:[6,3],brazier:[2,2],candles:[1.25,1.25],basket:[2,2]
};
export const sizes={...studies,...oakSizes,...fixtureSizes};

// Keep previously generated rooms editable without rewriting their grid occupancy.
export function oakDimensions(asset){
  const [w,h]=sizes[asset.type];
  const u=asset.span===2&&!asset.vertical?2:1,v=asset.vertical&&asset.span===2?2:1;
  const fit=asset.storage?.96/Math.max(w,h):asset.type==='roundtable'&&asset.zone==='Supper'?.22:Math.min(.2,u/w,v/h);
  let width=w*fit,depth=h*fit;
  if(asset.generated&&['chair','stool','nightstand','barrel','crate','saddletree'].includes(asset.type)){
    width=Math.min(1,width*1.1);depth=Math.min(1,depth*1.1);
  }
  if(asset.zone==='Bar'&&asset.type==='counter'){width=u;depth=1;}
  for(const o of asset.top??[]){
    width=Math.max(width,2*Math.abs(o.u)+o.size);
    depth=Math.max(depth,2*Math.abs(o.v)+o.size);
  }
  return [width,depth];
}
export function fitOak(ctx,type,extent){
  const [w,h]=sizes[type]??[1,1],k=extent/Math.max(w,h);
  ctx.scale(w*k,h*k);
}
export const variants={
  table:['Trestle','Marquetry','Split boards'],bed:['Straw','Quilt','Torn cover'],canopybed:['Linen','Brocade','Tattered'],
  forge:['Brick hearth','Stone arch','Cold hearth'],vat:['Ale','Rinsing','Empty'],crate:['Braced','Apples','Broken'],
  barrel:['Lidded','Open','Broken'],basket:['Empty','Produce','Linen'],chest:['Travel','Banded','Open'],
  bookshelf:['Books','Scrolls','Bare'],workbench:['Joiner','Smith','Cracked'],chair:['Slats','Velvet','Broken back']
};
export function variantFor(a,r,settings){
  if(a.artVariant!=null)return a.artVariant;
  if(!variants[a.type])return a.variant??0;
  const state=r.design?.condition==='inherit'?settings.condition:r.design?.condition??settings.condition;
  if(/ruined|burned|abandoned|stripped|collapsed/.test(state))return 2;
  if(/wealthy|rich|extravagant/.test(r.design?.wealth)||/Royal|Throne|Private Suite|Forge|Smith|Brew/.test(r.purpose)||
    ['palace','glacier','foundry'].includes(r.siteTheme??settings.theme)||settings.landscape==='mountains')return 1;
  if(/elven/i.test(settings.culture)&&['bed','table','chair','canopybed'].includes(a.type))return 1;
  return (a.variant??0)%2;
}
export const libraryItems=[...objects.values()].map(o=>{
  const rooms=o.rooms.map(id=>profiles.get(id)).filter(Boolean);
  const feet=sizes[o.type];
  const size=feet.map(n=>n/5);
  return {...o,...groups.get(o.type),rooms:[...new Set(rooms.map(p=>p.name))],themes:[...new Set(rooms.map(p=>p.theme))],
    feet,size,pivot:[.5,.5],scale:1,collision:size.map(n=>n*.94),variants:variants[o.type]};
});
