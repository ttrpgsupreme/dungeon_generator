import {dragonType} from './dragons.js';
import {rng} from '../core/random.js';

// Surface, roadside treatment, paired props. The route itself belongs to approachPlan.
const sets={
  palace:'marble carpet standard statue|rose pools font wreath|marble lamps pillar lantern|sand hedge statue sundial|rose steps brazier pillar',
  temple:'stone steps pillar censer|marble pools font candles|sand lamps brazier statue|stone carpet altar alms|rose hedge shrine wreath',
  monastery:'stone hedge bell herbs|earth orchard bench basket|sand lamps shrine candles|stone steps font wreath|earth garden well bucket',
  library:'stone steps statue scrolls|marble lamps pillar lantern|sand hedge bench sundial|rose garden statue bench|stone carpet globe pillar',
  tower:'slate stars crystal sigil|marble steps pillar globe|stone lamps orrery lantern|slate pools scrying crystal|rose garden sundial herbs',
  alchemy:'stone garden herbs flasks|slate stars retort crystal|timber cargo crate barrel|marble pools basin jars|sand lamps lantern cask',
  civic:'stone steps standard lantern|stone lamps bench lantern|rose hedge statue bench|stone carpet standard pillar|earth garden bench statue',
  inn:'earth ruts trough barrel|stone lamps lantern bench|earth cargo crate cask|timber hitch trough bucket|sand garden bench basket',
  castle:'stone banners standard shields|sand ruts wheel barrel|slate lamps brazier pillar|stone steps statue standard|earth hitch trough sacks',
  fortress:'slate banners standard pillar|stone lamps brazier shields|earth cargo crate barrel|sand ruts wheel sacks|stone steps statue hornhelm',
  watch:'earth hitch trough bucket|stone banners standard shields|sand ruts wheel crate|slate lamps brazier bench|earth cargo barrel sacks',
  prison:'slate chains shackles grate|stone lamps lantern pillar|earth ruts wheel barrel|slate steps shields rack|stone cargo crate shackles',
  settlement:'earth ruts wheel sacks|sand cargo crate barrel|stone banners standard pillar|earth hitch trough bucket|stone lamps lantern bench',
  crypt:'slate graves skull candles|stone steps statue urn|earth bones ribs skull|marble graves sarcophagus wreath|slate lamps lantern urn',
  catacomb:'earth graves skull bones|stone lamps urn candles|slate bones ribs urn|stone steps skull pillar|earth blood bones skull',
  cult:'slate blood skull candles|earth bones ribs offal|stone stars sigil brazier|sand lamps altar censer|slate carpet pillar skull',
  mine:'gravel cargo orecart crate|timber lamps lantern wheel|earth ruts wheel ingots|slate rubble rock orecart|gravel beams barrel winch',
  foundry:'ash embers coals ingots|slate cargo crate anvil|timber beams wheel hoops|stone lamps brazier ingots|ash rubble basalt barrel',
  cellars:'stone steps barrel lantern|timber beams crate cask|earth cargo sacks barrel|slate lamps lantern grate|stone damp cask bucket',
  hideout:'earth beams crate lantern|gravel rubble rock barrel|timber cargo sacks chest|slate blood skull hornhelm|earth tracks bedroll firepit',
  sewer:'water damp grate drain|sludge cargo barrel crate|water beams grate wheel|sludge bones ribs skull|water lamps lantern grate',
  tide:'sea damp kelp coral|water rubble rock anchor|sea bones ribs skull|sea cargo barrel crate|water pools tidepool reeds',
  caves:'gravel rubble stalagmite rock|earth tracks bones root|slate damp basin reeds|earth spores fungi caps|sand beams lantern crate',
  cavern:'earth spores caps fungi|slate stars crystal geode|gravel damp reeds reeds|sand roots root shelfcap|earth bones fossil ribs',
  glacier:'ice cracks icicles serac|snow tracks bones frost|ice rubble icefloes rock|snow bones ribs skull|ice stars crystal iceflower',
  basalt:'ash embers coals basalt|slate cracks obsidian coals|ash bones skull ribs|gravel rubble basalt fumarole|ash scorch cinders rock',
  wolf:'earth tracks pelt bones|sand blood ribs skull|earth carcass bones offal|gravel bones skull tusk|earth roots root pelt',
  dragon:'ash scorch scales skull|slate blood ribs hornhelm|gravel treasure coins chest|ash carcass bones shields|stone embers basalt scales',
  ghoul:'earth graves skull bones|slate blood offal ribs|earth carcass skull bones|gravel bones ribs urn|earth tracks skull offal',
  spider:'slate web cocoon silk|earth carcass cocoon bones|gravel web silkbag skull|earth blood ribs silk|slate roots web root',
  troll:'earth carcass offal bones|gravel tracks tusk ribs|earth blood skull rock|slate bones ribs barrel|earth damp reeds root',
  kobold:'earth cargo crate ingots|gravel beams wheel rock|timber lamps lantern orecart|earth bones skull tusk|slate treasure coins chest',
  storm:'stone rubble crystal rock|gravel bones skull fossil|slate tracks scales shields|earth carcass ribs talons|sand stars hornhelm crystal',
  basilisk:'stone rubble stonestag rock|gravel bones skull fossil|slate tracks stonebow shields|earth carcass ribs stoneboar|sand blood hornhelm stonevow'
};
export const approaches=Object.fromEntries(Object.entries(sets).map(([theme,rows])=>[theme,rows.split('|').map(row=>{
  const [surface,detail,left,right]=row.split(' ');
  return {surface,detail,left,right};
})]));
export function entranceStyle(d,e){
  const theme=d.settings.theme;
  const source=theme==='dragon'?({water:'tide',frost:'glacier',storm:'storm',earth:'caves'}[dragonType(d.settings)]??theme):theme;
  const choices=approaches[source]??approaches.caves;
  const order=rng(d.seed+'/approach-art/'+theme).shuffle(choices.slice());
  return order[Math.max(0,d.entrances.indexOf(e))%order.length];
}
