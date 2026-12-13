// Keep the original programme indices stable for saved rooms.
export const wonders={
  'Ward Chamber':['Guard Hall','A brass mouth recites the names of everyone who has yet to arrive.','Give a false name','A silver key drops out with the real name of its next owner.'],
  Observatory:['Root Cathedral','A brass orrery tracks a city moving between the stars.','Stop the smallest planet','Its shadow projects a street plan across the ceiling.','orbits'],
  'Spell Library':['Scriptorium','Books flock to the rafters when a reader speaks.','Whisper an unfinished sentence','A book lands open at the missing words.'],
  Laboratory:['Workshop','An unfinished copy of the room grows inside a glass jar.','Move a tool in the model','Its full-sized twin slides across the workbench.'],
  'Summoning Circle':['Sanctuary','Two eclipses slide past each other under glass. Something knocks from beneath.','Align the black moons','The reflection of the last visitor steps out for one minute.','eclipse'],
  'Crystal Store':['Crystal Hollow','The crystals ring with the voices of sleeping apprentices.','Strike a chord','A shared dream plays across the largest facet.'],
  'Apprentice Quarters':['Dormitory','A pair of slippers waits upside down on the ceiling above each bed.','Put on the slippers','Gravity reverses for the wearer until both shoes come off.'],
  Study:["Abbot\u2019s Study",'An invisible pen is writing tomorrow’s diary.','Cross out a sentence','The pen writes a different outcome in furious capitals.'],
  'Familiar Roost':['Bat Roost','Several cats share a single shadow with enormous wings.','Feed the shadow','It carries a whispered message up the stair.'],
  'Reagent Store':['Pantry','Corks bob above bottles labelled with colours nobody can see.','Unstopper the palest bottle','Hidden writing becomes legible until the colour evaporates.'],
  Vault:['Treasury','The only lock is in the reflection of the door.','Turn a key in the mirror','The reflected vault opens onto a staircase of coins.'],
  Kitchen:['Kitchen','Soup rains upward from six bowls into a hovering cauldron.','Catch a spoonful','You taste the last meal eaten by the person you seek.'],
  Washhouse:['Washhouse','Discarded disguises float like skins on the water.','Wash your face','You wear a previous visitor’s features until you laugh.'],
  'Roof Garden':['Stone Garden','The plants grow roots into passing clouds.','Tug a root','A pocket shower falls in the room directly below.'],
  'Hall of Borrowed Faces':['Great Hall','The masks on the walls blink in time with the visitors.','Trade a reflection with a mask','The mask answers one question in the voice of its former owner.','rose'],
  'Hourglass Nursery':['Workshop','Tiny hourglasses hatch in nests of silver wire.','Turn a hatchling over','A dropped object retraces its fall into your hand.','hours'],
  'Moon Orchard':['Stone Garden','Porcelain trees bear the moon in eight phases.','Pick a crescent','An arc of light cuts a doorway through the nearest shadow.','moons'],
  'Gallery of Lost Doors':['Memorial Gallery','Painted doors rattle in frames too thin for a key.','Knock from inside a frame','One door opens onto the place where its painter disappeared.','knots'],
  'Storm Bottlery':['Workshop','A bank of thunderheads churns inside green glass.','Release a cloud','Lightning picks out a copper circuit hidden in the floor.','storm'],
  'Whale Choir':['Sanctuary','Three translucent whales swim through the stone, singing in harmony.','Hum the missing note','The smallest whale surfaces carrying a sunken bell.'],
  'Map of Unmade Roads':['Scriptorium','Ink roads branch out whenever a traveller changes their mind.','Trace a dead end','The map names the person who blocked the way.','atlas'],
  'Gravity Loom':['Workshop','A loom weaves loose objects into slow orbits.','Cut a silver thread','One orbit unwinds into a floating path across the room.','orbits'],
  'Museum of Tuesdays':['Treasury','A century of Tuesdays stands bottled in chronological order.','Open a dusty vial','You hear one minute of conversation from its date.'],
  'Star Hatchery':['Crystal Hollow','A cracked star leaks points of cold light.','Cup a spark','It points north even through solid stone.','stars'],
  'Rain Archive':['Underground Pool','Each raindrop holds the image of a different roof.','Gather the falling rain','The drops assemble into a model of the lost city.','fountain'],
  'Clockwork Aviary':['Bat Roost','Brass swallows wind one another with their beaks.','Offer a watch','The flock returns it set to the hour of the next alarm.'],
  'Tea Room of Giants':['Refectory','A single teacup holds a staircase of sugar cubes.','Sip from the cup','The drinker shrinks to the height of a teaspoon until the tea cools.'],
  'Greenhouse of Teeth':['Stone Garden','Ivory vines chatter in several dead languages.','Plant a tooth','A new vine repeats the last secret its owner told.','roots'],
  'Shadow Theatre':['Great Hall','Shadows rehearse a play without their owners.','Step into the empty spotlight','The players act out your most recent lie.'],
  'Well of Falling Stars':['Underground Pool','Reflections fall into the well seconds before their owners lean over it.','Drop a coin','A constellation marks the safest path to the observatory.','stars']
};
export const spireProgramme=Object.entries(wonders).map(([name,[base]])=>name+':'+base).join('|');

export function describeWonder(room){
  const [,scene,action,effect,motif]=wonders[room.purpose];
  room.description=scene+' '+room.description;
  const feature={name:room.purpose,action,effect,...(motif?{motif}:{})};
  if(room.feature.name==='Sluice wheel'||motif)room.extraFeatures=[feature];
  else room.feature=feature;
}
