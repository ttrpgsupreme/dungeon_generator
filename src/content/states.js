const states=[
 ['maintained','In regular use','Use & occupation','Fresh oil gleams on the hinges.','Footsteps pass at measured intervals.','stool candles','A caretaker arrives to check the lamps.'],
 ['evacuated','Recently evacuated','Use & occupation','Packed bags stand beside an overturned stool.','The last fire is still warm.','sacks basket','A straggler slips back for a forgotten bag.'],
 ['garrison','Garrisoned','Use & occupation','Chalk arrows mark a patrol circuit.','Boot heels strike in pairs.','rack shields','A patrol changes shifts at the nearest junction.'],
 ['camp','Refugee shelter','Use & occupation','Blankets divide the floor into small family spaces.','A pot rattles over a low fire.','bedroll firepit','A family asks for an escort to the surface.'],
 ['outlaws','Occupied by bandits','Use & occupation','A rough tally lists shares of the latest haul.','A lookout whistles twice.','coins bedroll','A lookout demands a share of whatever the party carries.'],
 ['cultists','Cult occupation','Use & occupation','A fresh spiral of wax encircles a crude idol.','A chant rises and falls beyond the doorway.','shrine candles','A procession crosses the nearest open passage.'],
 ['stripped','Looted','Damage & decay','Pale rectangles show where heavy furniture once stood.','Loose metal rattles underfoot.','rope crate','A scavenger returns to pry up the remaining fittings.'],
 ['burned','Fire damage','Damage & decay','The walls are black above shoulder height.','Cold ash catches in the throat.','coals rock','A charred support shifts and drops a cloud of ash.'],
 ['collapsed','Partial collapse','Damage & decay','A wedge of broken stone fills one corner.','Sand pours through a hairline crack overhead.','rock stalagmite','Loose debris spills across the nearest threshold.'],
 ['restoring','Under reconstruction','Damage & decay','Timber braces support a newly mortared arch.','The tapping of a mallet carries through the walls.','workbench rope','A work crew ropes off a damaged section for inspection.'],
 ['roots','Choked by roots','Nature & weather','Thick roots have lifted whole slabs of stone.','Leaves rustle without a breeze.','root root','A root pulls free and reveals a narrow recess.'],
 ['marsh','Waterlogged','Nature & weather','Boot prints slowly fill with brown water.','The air smells of wet reeds.','reeds basin','A fresh seep washes tracks into view.'],
 ['ice','Frozen over','Nature & weather','Long teeth of ice hang from the ceiling.','The ice beneath your feet gives a sharp report.','crystal stalagmite','A sheet of ice breaks loose and crashes to the floor.'],
 ['nesting','Nesting colony','Nature & weather','Discarded shells litter a mat of woven fibres.','Tiny claws scrape in the dark.','nest bones','A parent returns carrying food for its young.'],
 ['quartz','Crystal growth','Nature & weather','Faceted crystals spread through the stone like veins.','A thin note follows every footfall.','crystal geode','A struck crystal repeats the last sound it heard.'],
 ['undead','Restless dead','Supernatural','Finger marks score the underside of a displaced slab.','Dry joints click in the next chamber.','bones skull','A silent figure walks its old route through the complex.'],
 ['ritual','Arcane corruption','Supernatural','A circle of glyphs drifts slowly across the floor.','Words echo a heartbeat before they are spoken.','crystal scrolls','The closest inscription rewrites itself with a visitor’s name.'],
 ['sealed','Magically sealed','Supernatural','Wax seals bear the same unbroken sigil.','A low hum grows louder near each threshold.','candles lectern','An old ward flares and reveals the outline of a previous visitor.'],
 ['blighted','Blighted','Supernatural','A dull black film creeps over every damp surface.','Sweet decay clings to the back of the tongue.','caps bones','A patch of mould blackens and curls away from the party.']
];
export const effects={
  maintained:'Full furnishings, lit candles and regular visits by caretakers.',
  evacuated:'Packed sacks, baskets and signs of a hurried departure.',
  garrison:'Equipment racks, shields and changing patrols.',
  camp:'Bedrolls and cooking fires mark makeshift living areas.',
  outlaws:'Hidden coin piles, bedrolls and a lookout collecting tolls.',
  cultists:'Improvised shrines, candles and ritual processions.',
  stripped:'Sparse rooms with discarded crates and rope.',
  burned:'Reduced furnishings, coal and fire debris.',
  collapsed:'Fewer furnishings and fallen stone along the walls.',
  restoring:'Workbenches, rope and repair crews.',
  roots:'Exposed roots spread around the edges of chambers.',
  marsh:'Reeds and standing damp, without deep pools.',
  ice:'Ice formations and cracking floors.',
  nesting:'Nests, discarded bones and returning creatures.',
  quartz:'Crystal clusters and exposed geodes.',
  undead:'Scattered bones, skulls and wandering dead.',
  ritual:'Crystals, loose scrolls and unstable inscriptions.',
  sealed:'Candles, lecterns and ward effects in the room notes.',
  blighted:'Diseased fungi and animal remains.',
  abandoned:'Fewer furnishings, loose stones and long stretches of quiet.',
  flooded:'Connected low chambers start underwater. Drain them at the sluice.',
  overgrown:'Mushrooms, roots and bursts of spores.',
  ruined:'Rubble clusters and recurring aftershocks.',
  haunted:'Skulls, candles and voices from empty chambers.'
};
export function installStates(conditions){
  for(const [id,name,group,detail,sensory,decor,event] of states){
    conditions[id]={name,group,detail,sensory,assets:decor.split(' '),event};
  }
  for(const [id,group,assets,event] of [
    ['abandoned','Use & occupation','rock','A loose fitting falls in an empty passage.'],
    ['flooded','Nature & weather','reeds','A surge of water carries debris through the low rooms.'],
    ['overgrown','Nature & weather','fungi root','A cloud of spores reveals a hidden draught.'],
    ['ruined','Damage & decay','rock rock','A tremor shakes grit from the ceiling.'],
    ['haunted','Supernatural','skull candles','An echo calls a visitor by name.']
  ])Object.assign(conditions[id],{group,assets:assets.split(' '),event});
}
