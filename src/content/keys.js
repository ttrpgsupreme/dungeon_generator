import {discoveries} from './discoveries.js';
import {itemName} from './item-names.js';
import {CONDITIONS} from './themes.js';
export const evidence={
  monastery:['The abbot ordered a meal sent below the sanctuary every dawn.','An iron collar lies beside a pipe bearing the seal of the spring.','"When the prisoner held his breath, the fountain stopped."'],
  fortress:['A royal decree orders the gate left open at dusk.','A treaty tube bears the vault seal and both armies’ colours.','"The king traded the hold for safe passage for our children."'],
  crypt:['The burial hymn ends with an order to keep watch below.','Every stone coffin faces inward. Claw marks score the floor between them.','"When we put the dead to rest, something under the floor began to turn."'],
  cavern:['Separate dream journals show the same view through iron bars.','A root torn loose from the rock reveals a manacle cast around it.','"We burned one grove. That night the sleeper lifted a finger."']
};
// Visible detail, evidence, action, and consequence. Only select props on the floor.
const scenes={
 ...discoveries,
 rock:['A wedge of dark stone rests on three smaller pebbles.','Dust collects in a narrow gap under the stone.','Lift the wedge','A draft carries the sounds of room @ through the gap.'],
 reeds:['A narrow channel winds through a stand of pale reeds.','Several hollow stems have been cut to the same length.','Blow across a cut stem','The note brings a trail of small silver fish up from the bottom.'],
 nest:['Strands of bright thread run through a tangle of twigs.','A thin chain glitters beneath the lining.','Tease out the chain','A small locket comes free with a sketch of a familiar face inside.'],
 stalagmite:['Each falling drop sounds a different note on the stone spires.','One spire rings hollow when tapped.','Pour water into the hollow','A cork float rises with a tightly wound strip of oilskin. It shows the route to room @.'],
 workbench:['The edge of a scarred workbench is smooth where hands have rested.','A second set of tool marks runs along the underside.','Slide the wooden stop aside','A shallow tray drops into reach. It holds a wax impression of a key.'],
 brazier:['A bronze bowl hangs on three short chains. Fine ash coats its rim.','The bowl hangs crooked. Something weighs down one side.','Sift the ash','A stamped brass token and a handful of black glass beads come to light.'],
 niches:['Small recesses cover the wall in even rows.','One recess is a hand shorter than its neighbours.','Push against the back','A thin panel tips inward, exposing a roll of linen wrapped around a silver pin.'],
 bier:['A folded sheet lies over a long raised bier.','The linen hides a line of carefully placed copper coins.','Lift the last coin','A thin chime sounds beneath the slab and echoes into room @.'],
 basin:['A pale ring marks the waterline of a deep basin.','A loose fitting turns beneath the rim.','Turn the fitting','A trickle of clear water washes grit from a tiny engraved map of room @.'],
 font:['A shallow stone font stands on a foot worn smooth by knees.','A brass plug sits flush with the bottom.','Twist the plug','A thread of water traces a hidden inscription around the base.'],

 altar:['Wax has run down the front of a stone altar in thick white folds.','Five small brass keys are pressed into the wax. Only one has a worn bow.','Warm the wax','The worn key releases a drawer of votive coins. Pulling it cold snaps its fragile stem.'],
 desk:['A rusty pen lies across a page of cramped figures. The ink stops halfway through a sum.','The writer pressed hard enough to leave an impression on the sheet below.','Rub charcoal across the page','A delivery note names the last person to pass through room @ and what they carried.'],
 lectern:['A book rests open on a sloping stand. The edges of one page are dark with fingerprints.','The page bears a diagram of a turning catch hidden in the spine.','Twist the spine','A folded survey drops out. Reveal the exits from room @ to the players.'],
 bookshelf:['One shelf bows under a run of leather volumes, each chained to the next.','A little brass bell hangs behind the last book.','Lift the chain off its hook','The shelf swings out to reveal a box of letters. Pulling a book first alerts anyone in room @.'],
 bed:['A pair of boots stands neatly beneath a narrow bed. One heel has been cut away.','Inside the hollow heel is a strip of paper bearing the word for the night watch.','Call out the watchword','Anyone on watch in room @ answers before they can see the speaker.'],
 cot:['A dark thumbprint stains the linen on a low cot. The air smells of mint and vinegar.','A patient has scratched a tally into the frame, one notch for every passing patrol.','Unlace the sling','The linen makes a stretcher. A waxed packet sewn into one hem holds clean dressings.'],
 banquet:['A long table carries a row of shallow bowls. Every spoon points in the same direction.','A seat at the end has its own little drawer, polished smooth beneath the lip.','Slide the drawer out','An old seating plan identifies the people who ate here and the guest who never returned.'],
 counter:['A broad counter divides the room. A groove cuts across the top at the height of a passing hand.','The groove fits a sliding tray. Its underside is covered in chalk marks.','Push the tray all the way through','A brass tally drops into your hand. It identifies the bearer as an expected delivery.'],
 hearth:['A line of blackened hooks hangs over a hearth. Cold grease glistens on the lowest one.','The hooks conceal a narrow flue that carries voices unusually well.','Listen at the flue','Hear the next loud conversation in room @. A fire here would carry smoke there too.'],
 throne:['The raised seat faces the approach. The stone beneath its right arm is worn to a pale shine.','A brass stud sits just under the armrest, within easy reach of a seated hand.','Press the stud','A summons sounds in room @. Hold the stud down to keep the bell silent while opening the seat compartment.'],
 forge:['A long trough runs from the mouth of a brick furnace to a bed of fine black sand.','Among the casting marks is a fresh impression of a key.','Sift the sand','Recover a wax pattern that a skilled smith could use to make a duplicate.'],
 anvil:['Bright metal flecks collect in the cracks around a squat anvil.','Something taps back when the metal rings.','Tap a short rhythm','A listener in room @ can repeat the pattern. A heavy blow carries much farther.'],
 well:['The lip of a stone well is furrowed by years of rope. A second groove runs sideways.','The second rope disappears into a dry recess just below the rim.','Pull the side line','A sealed bucket rises with a bundle of dry clothes and a purse of small change.'],
 chest:['One corner of a stout chest sits on a folded scrap of cloth.','A fine wire vanishes under the cloth. It goes taut when the lid moves.','Pin the wire before lifting the lid','The chest holds travel money. If the wire moves, a bell rings in room @.'],
 sarcophagus:['A heavy lid has shifted just enough to expose a finger of darkness.','The seal was broken from inside. A strip of embroidered silk remains caught in the gap.','Draw out the silk','The family crest matches a mark in room @. The full cloth bears a name erased from the stone.'],
 urn:['One ceramic urn is bound with a twist of green copper.','The wire holds a lead seal bearing two different names.','Turn the seal over','A third name appears in tiny letters. It belongs to the person who paid to switch the ashes.'],
 statue:['The stone figure has lost its face. Its fingertips are polished from handling.','One finger is made of painted iron.','Turn the iron finger','The base opens on a pilgrim cache. A note inside marks the safest way through room @.'],
 pillar:['The floor around one column is pale where a heavy object once stood.','A vertical seam runs through the base, interrupted by a small wedge.','Withdraw the wedge','A stone panel settles outward. A missing ledger is rolled inside, wrapped in oilcloth.'],
 pump:['Moisture beads on a copper pipe beside a heavy pump.','A brass service tag records a repair made from room @.','Work the handle','A knock travels down the pipe. Anyone listening at the other end can answer.'],
 crystal:['A blade of crystal catches the light and splits it into violet bands.','A hairline fracture hums when someone speaks.','Hold a light behind the crystal','The refracted beam picks out a line of faded survey marks leading toward room @.'],
 root:['A thick root has split the floor and curled back on itself.','The hollow beneath it is lined with scraps of soft cloth.','Lift the loose bark','A small cache of polished stones and a missing signet lies within reach.'],
 caps:['Pale caps tremble in succession, as if following a breath through the room.','The caps closest to the draught have shed their spores.','Fan the caps gently','A silver cloud outlines the air current toward room @. A hard kick fills the chamber with choking dust.'],
 fossil:['A spiral shell as broad as a shield lies half exposed in the rock.','Fresh chisel marks follow the outer curve.','Brush the grooves clean','The spiral hides a scratched map of the passages around room @.'],
 orrery:['A brass sun hangs inside a cage of turning rings. One tiny moon moves against the others.','The moon is a threaded cap, worn smooth on one side.','Unscrew the moon','A tiny rolled chart shows the next alignment and the hour the mechanism stops.'],
 sigil:['A thin line of silver loops across the floor and ends a finger short of closing.','The last section has been scraped away with a copper edge.','Bridge the gap with metal','The circle repeats the last words spoken inside it, loudly enough to hear from room @.'],
 bedroll:['A bedroll lies open with a neat bundle tied into its foot.','The bundle weighs far less than it should.','Unpick the false seam','A thin pocket holds a charcoal rubbing of the entrance to room @.'],
 locker:['The doors of a narrow locker are covered in names scratched over older names.','One name is written in fresh chalk.','Press on the chalked panel','The back swings inward to reveal a uniform and a pass marked for room @.'],
 rack:['A single empty space interrupts the neat line of hooks on a wooden rack.','Fresh wear circles the empty peg.','Pull the peg','A tally stick slides out. Its notches record the last three changes of watch.'],
 vat:['A broad vat gives off a sharp, yeasty smell. A crust rings its inner wall.','The bung bears a seal different from the mark on the staves.','Open the lower tap','A little liquid escapes before a waterproof message jams the spout.'],
 firepit:['A ring of stones encloses a bed of ash. One stone is still warm.','A trail of crumbs ends beneath the warm stone.','Roll the stone aside','A parcel of smoked meat is still wrapped in leaves. Someone expects to return for it.'],
 shrine:['Lengths of knotted thread hang from a small shrine. One thread has been cut.','The cut end disappears into the base.','Pull the thread','A compartment slides open with a list of people who sought sanctuary here.'],
 crate:['The lid of a wooden crate sits slightly crooked. Two nail holes are empty.','Two shipping marks overlap on the end grain.','Pry off the outer board','The original destination was room @. A customs stamp lies wrapped in straw.'],
 drain:['A rusted grate rattles softly underfoot.','Something bright has caught between the bars.','Lift the grate','Recover a silver ring. A shouted warning travels through the culvert to room @.']
};

function position(room,a){
  const dx=a.x-room.cx-.5,dy=a.y-room.cy-.5;
  if(Math.max(Math.abs(dx),Math.abs(dy))<1.5)return 'near the centre';
  return 'on the '+(Math.abs(dx)>Math.abs(dy)?dx>0?'east':'west':dy>0?'south':'north')+' side';
}
import {describeWonder} from './spire.js';
export function describeRoom(d,room,random){
  const condition=CONDITIONS[d.settings.condition];
  const routes=d.connections.filter(c=>c.required&&c.kind!=='stairs'&&(c.a===room.id||c.b===room.id));
  const exit=random.pick(routes);
  const other=exit?d.rooms.find(r=>r.id===(exit.a===room.id?exit.b:exit.a)):room;
  const linked=text=>text.replaceAll('@',String(other.number));
  const counts={};
  for(const a of room.assets)counts[a.type]=(counts[a.type]??0)+1;
  const options=room.assets.filter(a=>Object.hasOwn(scenes,a.type));
  const primary=options.find(a=>Object.hasOwn(discoveries,a.type))??options.find(a=>['bed','cot','banquet'].includes(a.type));
  if(primary)options.unshift(...options.splice(options.indexOf(primary),1));
  const target=options[room.revision%options.length];
  const fallback=['The floor dips into a shallow hollow where generations of feet have turned.','A loose stone rocks beneath the weight of a heel.','Turn the stone over','A scratched diagram shows every exit from room @.'];
  const [sight,discovery,action,effect]=target?scenes[target.type]:fallback;
  const group=[['pew','pews face the front'],['banquet','tables stand between paired benches'],['bed','beds flank the walking space'],['sarcophagus','stone coffins line the chamber'],['cot','cots stand ready'],['desk','writing desks occupy the room'],['pillar','columns break up the space'],['vat','vats fill the room']].find(([type])=>counts[type]>1);
  const numbers=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'];
  const opening=group?(numbers[counts[group[0]]]??counts[group[0]])+' '+group[1]+'. ':'';
  const wet=d.environment.affectedRoomIds.includes(room.id);
  const atmosphere=wet?'A dark tide mark runs along the stone.':d.settings.condition==='flooded'?condition.sensory:random.pick([condition.detail,condition.sensory]);
  const yard=['Inner Bailey','Muster Yard'].includes(room.purpose);
  const lead=yard?'Worn tracks cross the open ground between the buildings. ':opening;
  room.description=lead+sight+(yard||group||room.number%3?'':' '+atmosphere);
  room.discovery=linked(discovery);
  room.feature={name:target?itemName(target.type)[0].toUpperCase()+itemName(target.type).slice(1)+' '+position(room,target):'Loose flagstone',action,effect:linked(effect)};
  if(d.settings.condition==='nesting'){
    room.description=lead+sight+(counts.nest?' Speckled eggs lie in a deep cup of woven twigs.':room.number%4===0?' A few downy feathers cling to the stone.':'');
  }
  if(d.environment.controlRoomId===room.id){
    room.feature={name:'Sluice wheel',action:'Turn the bronze wheel',effect:'Reverse the water level in rooms '+d.environment.affectedRoomIds.map(id=>d.rooms.find(r=>r.id===id).number).join(', ')+'.'};
  }
  if(d.settings.theme==='tower')describeWonder(room);
}
