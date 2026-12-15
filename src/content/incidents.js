import {localEvents,pasts} from './site-pasts.js';
// Incident, surviving evidence, local account, GM truth and a playable response.
// An optional final expression limits incidents to appropriate room functions.
const records=`The red winter|A blizzard stranded three travelling families. They shared the last grain and left a loaf carved in stone as a promise of repayment.|a stone loaf|Break the loaf and you’ll find a fortune.|Half true. Inside are debt tokens redeemable for grain.
The silent census|A census taker counted eighteen more beds than names. The register was closed without an explanation.|a census roll|The missing eighteen were ghosts.|False. A second ink lists refugees under borrowed names.|inn|settlement|castle|monastery|palace|prison
A day without shadows|At noon every lamp went dark. When the flames returned, each wick had split in two.|a forked lamp wick|Twin flames mean someone is listening.|True. A matching lamp carries whispers between the two flames.
The brass survey|Surveyors changed the boundary marks overnight. Their employer claimed the old measurements had been wrong.|a brass plumb bob|The surveyors stole a whole road.|Half true. The road is public, but its entrance was quietly sold.
The empty bier|An elaborate funeral passed through under guard. The bearers were paid in foreign coin and forbidden to speak.|a black mourning pin|They buried a prince alive.|False. The coffin carried a printing press for forged pardons.
A bitter cure|A fever swept through the nearest households. A travelling physician stopped it but vanished before collecting payment.|a green glass vial|The healer poisoned the water first.|False. The sediment is an antidote made from a rare local root.
The copper strike|Workers refused clipped wages and struck their own tokens. A violent eviction ended the strike.|a square copper token|The old tokens still buy a night of shelter.|True. The families who sheltered the strikers still honour them.|mine|foundry|settlement|fortress|castle|cellars|sewer
The broken bell|An alarm was raised six nights running. On the seventh night the watch ignored it and a convoy disappeared.|a cracked handbell|A seventh ring calls the convoy back.|False. Seven rings tell the receivers it is safe to unload.
The salt oath|Two rivals settled a feud by exchanging salt in front of witnesses. One secretly substituted powdered bone.|a horn salt cellar|The oath still binds both bloodlines.|Half true. Only the family that supplied real salt is bound.
The night of ashes|A fire destroyed the local records. A clerk saved a single bundle by soaking it in a barrel.|a charred packet|The clerk saved only the richest families’ deeds.|False. The bundle contains marriage records that overturn a recent inheritance.|settlement|library|tower|inn|castle|temple|monastery|palace|watch
The blind expedition|An expedition returned with its guides blindfolded. Each drew the same unfamiliar constellation from memory.|a star chart|They saw another sky beneath the earth.|True. A reflection shows a constellation invisible from the surface.|caves|cavern|mine|glacier|basalt|crypt|catacomb|tower|spider|dragon|basilisk
The iron tithe|A collector demanded one iron nail from every family. The promised bridge was never built.|a sack of stamped nails|The iron went into chains for prisoners.|True. Each link bears the mark of a contributing family.
The false dawn|A pale glow drew a night patrol away from its post. Only a single boot was ever recovered.|a mud-caked boot|The lights eat anyone who follows them.|False. Luminous resin was painted along a smugglers’ trail.
The drowned cache|Floodwater exposed a sealed chest. The finders fought over it until the current swept it away again.|a corroded clasp|The chest is still full of silver.|Half true. The coins are silvered lead bearing a royal mint mark.|tide|sewer|caves|glacier|troll|hideout|cellars
The borrowed faces|Three messengers arrived wearing identical masks. Each gave a different order in the same voice.|a painted mask|Wear the mask and anyone will obey you.|False. It copies the last voice it heard.
The last wager|A guide wagered a year’s pay on a shortcut and returned before the party had even left.|a pair of bone dice|The guide knew how to stop time.|False. Identical twins worked opposite ends of the route.
The empty traps|Every trap in the district was sprung in one night. The trappers left food instead of bait after that.|a bent spring|Something out there understands bargains.|True. The spring has been twisted into a sign for safe passage.|wolf|troll|spider|kobold|dragon|basilisk|cavern|caves|settlement
The long vigil|A pilgrim kept vigil for forty nights and left a carving for each dawn. The last carving shows a door.|a carved prayer stick|The pilgrim never left.|Half true. The pilgrim escaped but left a sworn companion behind.
The stolen hour|Everyone on duty remembered hearing two midnight calls. Between them a sealed parcel changed hands.|a stopped watch|The watch runs backwards near a liar.|False. Its case holds a tiny portrait of the courier.
A pact in wax|A mediator ended a dispute by sealing two identical agreements. One seal was later found broken.|a wax seal|Only one copy ever existed.|False. The second copy omits a crucial right of passage.`;

const deck=records.split('\n').map(row=>{
  const [title,past,relic,rumour,truth,...sites]=row.split('|');
  return {title,past,relic,rumour,truth,sites};
});
const fieldNotes=`The cold patch|A summer survey marked a patch of ground that stayed cold through a heat wave. Travellers began leaving wrapped food there overnight.|a copper lunch tin|Nothing spoils on that spot.|Half true. A draught chills one narrow seam. The ground a handspan away is warm.
The two trails|A party returning at dusk found their own tracks running ahead of them. The prints stopped at a bare patch of stone.|a plaster footprint|The place shows you where you will die.|False. A second party had been wearing the same pattern of nailed boots. Their heels are set a finger’s width wider.
The late bloom|A winter gale carried yellow seeds into the shelter. They sprouted without sunlight and flowered for a single hour.|a pressed yellow flower|Those petals glow when somebody lies.|False. Warm breath wakes a dusting of luminous spores. Even a whispered greeting works.
The bone cache|A child collecting kindling discovered little bundles of bones tied in grass. Each contained the remains of a different animal.|a grass binding|The bundles keep predators away.|False. An old naturalist sorted the remains by season. The knots count winters.
The long sleep|A traveller slept for what felt like an afternoon and woke to find a full moon where a crescent had been.|a chipped moon dial|Time runs slower near the resting place.|Half true. A sweet vapour brings on deep sleep. The traveller’s companions kept a twelve-day vigil.
The rain of shells|Hundreds of tiny freshwater shells appeared after a thunderstorm. People kept them as charms against drowning.|a shell necklace|There is a lake overhead.|False. The shells arrived in the feathers of migrating birds sheltering from the rain.
The blue tracks|Blue dust clung to the feet of every animal passing through for a fortnight. Hunters followed the tracks and found a forgotten camp.|a blue-stained buckle|The blue trail leads to buried silver.|False. The camp belonged to pigment grinders. Their waste still collects in shallow hollows.
The hollow stone|When a flat stone broke beneath a pack animal, a nest of woven reeds came to light. Each reed contained a different seed.|a reed capsule|Someone meant to plant a garden here.|True. The seeds are old varieties of food crops, packed in ash to keep them dry.
The missing mile|Two guides took the same route and disagreed on its length by a mile. The quarrel ended a partnership of twenty years.|a knotted measuring line|The way back is always shorter.|False. One guide measured every rise and fall. The other recorded only the distance on a flat map.
The red stain|A red streak spread across the ground each time the air grew damp. People began leaving offerings along its edge.|a rust-coloured pebble|Blood seeps up from a buried battlefield.|False. Water carries iron out of the stone. Old layers of the stain preserve tiny leaf impressions.
The birdless week|For seven mornings no birds called within earshot. The silence ended the instant a distant landslide settled.|a split feather|The birds heard the ground breaking long before anyone else.|True. A low vibration shook water in shallow pools throughout the week.`.split('\n').map(line=>{
  const [title,past,relic,rumour,truth]=line.split('|');
  return {title,past,relic,rumour,truth};
});
export function incidents(type,random){
  const natural=['wild','deep','water'].includes(pasts[type].family);
  const local=localEvents(type);
  const pool=deck.filter(c=>c.sites.includes(type)||(!natural&&!c.sites.length));
  return random.shuffle([...random.shuffle(local).slice(0,2),...random.shuffle([...pool,...fieldNotes]).slice(0,2)]);
}
