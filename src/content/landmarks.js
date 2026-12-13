import {rng} from '../core/random.js';

// A short programme for each site. Each design belongs to a particular
// room, and its key follows the artwork through saves and content rerolls.
export const landmarks={
  caves:[
    ['Great Cavern','terraces','Calcite terraces','Tap the rim of each basin','The lowest basin rings hollow above a second watercourse.'],
    ['Great Cavern','columns','Dripstone pillars','Listen between the pillars','A returning echo reveals footsteps in the nearest passage.'],
    ['Stalagmite Forest','columns','Stone organ','Strike the slender spires gently','Each answers at a different pitch. One contains a loose pebble of clear quartz.']],
  cavern:[
    ['Root Cathedral','roots','Exposed heartroot','Press an ear against the trunk','Slow pulses travel up from a buried chamber.'],
    ['Root Cathedral','caps','Foxfire colony','Shade the tallest caps','A wave of light ripples out to the youngest growth.'],
    ['Fungal Nursery','caps','Spore beds','Brush a young cap','Luminous dust clings to the hand and marks everything it touches.']],
  mine:[
    ['Extraction Face','vein','Exposed ore seam','Follow the glittering seam','A prospector’s tally marks the point where the seam branches.'],
    ['Haulage Station','turntable','Ore cart turntable','Pull the locking pin','The stone disk turns freely enough to redirect a loaded cart.'],
    ['Ore Sorting Floor','sieves','Grading screens','Lift the finest mesh','Gold grains have settled under a loose corner.']],
  fortress:[
    ['Throne Hall','forgeSeal','Bronze clan seal','Turn the brass centre plate','The teeth mesh with a mechanism beneath the throne.'],
    ['Throne Hall','knots','Oathstone pavement','Trace the interlocking bands','A single unfinished braid marks an oath left unfulfilled.'],
    ['Forge','casting','Ingot channels','Inspect the worn impressions','An unusual mould matches the profile of a lock plate.']],
  hideout:[
    ['Cargo Cavern','pontoon','Timber landing','Lift the loose end plank','Waxed canvas conceals a manifest with a second set of cargo weights.'],
    ['Cargo Cavern','hatch','False cargo floor','Undo the recessed catches','A shallow crawlspace holds enough dry sacks to hide a person.'],
    ['Hidden Dock','pontoon','Floating quay','Pull the submerged line','A tarred message tube rises against the pilings.']],
  sewer:[
    ['Main Sluice','sluice','Divided spillway','Inspect the flow behind the grates','One branch carries clean water from an unmarked spring.'],
    ['Settling Tank','settling','Circular settling beds','Skim the outer ring','A brass identification tag turns up in the sediment.'],
    ['Filter Beds','sieves','Removable filter screens','Rake the screens','The debris includes fresh wood shavings and fine copper filings.']],
  foundry:[
    ['Casting Floor','casting','Branching mould beds','Compare the moulds','One bay was recut to cast a much larger piece.'],
    ['Furnace Hall','kiln','Firebrick furnace apron','Check the colour of the firebrick','A cold section marks a plugged air duct beneath the floor.'],
    ['Quench Baths','tanks','Quenching trenches','Sweep the trench with a pole','A failed casting rests under a skin of oil.']],
  brewery:[
    ['Mash House','grist','Grist mill','Turn the millstone by hand','A folded grain order slips out of the feed slot.'],
    ['Fermentation Hall','vats','Recessed brewing vats','Compare the tide marks','One vat has been quietly tapped from below.'],
    ['Malt Store','sieves','Malting racks','Examine the sprouting grain','A strip of dry grain marks a hidden source of heat.']],
  alchemy:[
    ['Distillation Hall','coil','Copper condenser','Run a finger along the coils','A cold joint feeds a concealed sample bottle.'],
    ['Mixing Lab','stains','Crystalline spill','Hold glass over the residue','Vapour condenses into a reversed formula on the glass.'],
    ['Specimen Ward','tanks','Preservation baths','Look below the cloudy surface','A numbered chain ends at an open clasp.']],
  monastery:[
    ['Cloister','garden','Four herb beds','Part the medicinal herbs','A small bundle of fresh cuttings is wrapped in a prayer sheet.'],
    ['Cloister','fountain','Cloister spring','Cover the small overflow','Water briefly reveals a carved inscription around the basin.'],
    ['Sanctuary','rose','Rose pavement','Follow the worn petals','Only the petals facing the old processional aisle are worn smooth.']],
  palace:[
    ['Private Garden','garden','Knot garden','Trace the clipped hedges','The beds reproduce the outline of an older wing of the palace.'],
    ['Throne Hall','heraldry','Royal marble inlay','Examine the heraldic field','A previous ruler’s colours survive under loose tesserae.'],
    ['Reception Hall','fountain','Court fountain','Inspect the lowest basin','A signet ring lies among the offerings.']],
  temple:[
    ['Inner Sanctum','sun','Sun disk','Follow the longest ray','Its end marks a narrow socket made for a ceremonial staff.'],
    ['Purification Baths','tanks','Stepped ritual baths','Clear the carved drain','The water reveals a votive tablet on the lowest step.'],
    ['Processional Hall','rose','Pilgrims’ mosaic','Count the petals','One stone bears a mason’s private dedication.']],
  crypt:[
    ['Mourning Hall','tombs','Sunken grave covers','Rub chalk across the stone','Two family names share the same date of death.'],
    ['Chapel','rose','Black marble rosette','Tap the dark marble','The centre answers with a faint metallic chime.'],
    ['Family Vault','tombs','Paired ledger stones','Compare the carved borders','A new stone has been set into a much older frame.']],
  catacomb:[
    ['Hall of Names','tablets','Memorial tablets','Read the oldest line','Several names recur centuries apart in the same hand.'],
    ['Niche Gallery','tombs','Burial slots','Inspect the gaps between stones','A draught carries the scent of fresh incense.'],
    ['Ossuary','bones','Bone circles','Study the innermost circle','The central ring contains carved ivory copies.']],
  cult:[
    ['Ritual Chamber','eclipse','Eclipse circle','Turn the dark inset','A narrow crescent of polished silver catches the light.'],
    ['Ritual Chamber','bones','Offering rings','Look under the inner ring','A thread joins the offerings to a small hidden bell.'],
    ['Initiation Cells','knots','Vow labyrinth','Follow a single path','One strand loops around a concealed name.']],
  tower:[
    ['Observatory','orbits','Planetary floor clock','Rotate the smallest planet','A brass pointer settles on the date of the next conjunction.'],
    ['Observatory','stars','Constellation atlas','Shade the brightest star','Pinpricks of reflected light reveal a second constellation.'],
    ['Summoning Circle','eclipse','Double ward','Inspect the broken arc','A sliver of mirrored glass completes the seal.']],
  library:[
    ['Reading Hall','atlas','Inlaid world map','Compare the coastlines','A drowned peninsula is labelled in the oldest script.'],
    ['Reading Hall','stars','Celestial catalogue','Count the gold studs','The brightest stars match the shelf marks of a restricted collection.'],
    ['Map Archive','atlas','Survey mosaic','Measure the scale bar','One district has been deliberately compressed.']],
  inn:[
    ['Common Room','hearth','Sunken hearth','Rake the edge of the ashes','A brass room key glints beneath the coals.'],
    ['Common Room','boards','Gaming floor','Check the worn corners','An ivory playing piece is wedged in a floorboard.'],
    ['Beer Cellar','hatch','Barrel lift','Release the wooden brake','The platform lowers into a shallow delivery pit.']],
  castle:[
    ['Inner Bailey','ring','Tournament ground','Inspect the tracks at the rail','A distinctive split hoofprint leaves the practice ground.'],
    ['Audience Chamber','heraldry','Quartered arms','Study the replacement tiles','An erased marriage alliance survives in one quarter.'],
    ['Gatehouse','winch','Gate capstan','Test the ratchet','The drum holds its load but one tooth has been filed down.']],
  watch:[
    ['Muster Yard','drill','Drill lanes','Compare the boot tracks','Only half the marked ranks have seen recent use.'],
    ['Beacon Chamber','kiln','Beacon hearth','Probe the cold flue','A cloth plug has been used to suppress the smoke.'],
    ['Map Room','atlas','Frontier survey','Inspect the boundary stones','A second crossing is scratched into the border.']],
  prison:[
    ['Exercise Yard','track','Pacing circuit','Follow the inner track','A loose paving stone conceals a cache of messages.'],
    ['Cell Block','grilles','Inspection grilles','Listen at the narrow slits','A whispered conversation travels between cells.'],
    ['Intake Hall','drill','Intake lanes','Study the numbered bays','One queue was diverted before reaching the register.']],
  dragon:[
    ['Hoard Vault','dais','Tribute dais','Examine the worn steps','Drag marks disappear beneath the oldest layer of tribute.'],
    ['Sleeping Ledge','wallow','Scale-lined hollow','Feel beneath the shed scales','The stone still holds the heat of a vast body.']],
  spider:[
    ['Hanging Larder','bundles','Silk suspension lines','Test the slackest line','A tiny vibration answers from a wrapped bundle.'],
    ['Brood Cradle','caps','Silk cradles','Inspect the fibres','Fine anchor threads carry every movement towards the main web.']],
  wolf:[
    ['Pack Hearth','wallow','Hollow of pressed hides','Lift the hides','A child has drawn a wolf family into the packed clay.'],
    ['Pup Hollow','wallow','Matted sleeping hollow','Part the straw','The bedding hides a little silver collar.']],
  kobold:[
    ['Gear Hall','turntable','Ratchet platform','Turn the crank','A concealed bell rings in the workshop.'],
    ['Scrap Workshop','forgeSeal','Brass stamp','Press the seal','Its teeth match the pattern on the muster slips.']],
  basilisk:[
    ['Stone Menagerie','columns','Petrified procession','Compare the statues','Each stone figure shields its eyes from the same ledge.'],
    ['Calcite Spring','fountain','Calcite basin','Dip a stone finger','A nail turns pink beneath the water.']],
  ghoul:[
    ['Carrion Court','tombs','Opened tombs','Inspect the lids','The inscriptions have been scraped away from inside.'],
    ['Ossuary','tablets','Names on slate','Read the names aloud','A second voice answers beneath the floor.']],
  troll:[
    ['Feasting Cave','hearth','Blackened cook pit','Inspect the drippings','An intact silver buckle lies just beyond the hot coals.'],
    ['Hide Bed','wallow','Reed-lined sleeping pit','Lift the dry reeds','A shallow depression holds a carefully hidden purse.']]
};

export function placeLandmarks(d){
  const choices=landmarks[d.settings.theme];
  if(!choices)return;
  for(const level of d.levels){
    const random=rng(d.seed+'/landmarks/'+d.settings.theme+'/'+level.index);
    const rooms=d.rooms.filter(r=>r.level===level.index);
    const limit=rooms.length>=10&&random()<.58?2:1;
    const placed=new Set();
    for(const [purpose,motif,name,action,effect] of random.shuffle(choices)){
      if(placed.has(motif))continue;
      const room=rooms.find(r=>!r.extraFeatures?.some(f=>f.motif)&&r.purpose===purpose);
      if(!room)continue;
      (room.extraFeatures??=[]).push({motif,name,action,effect});
      placed.add(motif);
      if(placed.size===limit)break;
    }
  }
}
