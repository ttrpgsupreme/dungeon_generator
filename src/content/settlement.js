export const landscapes={fields:'Open fields',forest:'Forest',mountains:'Mountains',caves:'Underground cavern'};
export const trades={farm:'Farming & herding',market:'Caravan trade',mining:'Mining & smithing',timber:'Forestry & carpentry',pilgrim:'Pilgrimage'};
export const peoples={mixed:'Mixed households',dwarves:'Dwarven clans',elves:'Elven families',halflings:'Halfling farmers',goblins:'Goblin crews'};
export const sizes=[[8,'Hamlet'],[16,'Village'],[32,'Town'],[56,'City']];
export function scaleOf(n){return n<12?'Hamlet':n<24?'Village':n<44?'Town':'Small city';}
export const barriers=n=>n<12?'open':n<32?'palisade':'curtain';
export const plots={
  'Road Lodge':['Guard Hall','Road warden','Travellers leave their names on a slate beside the door.'],
  'Market Green':['Cloister','Market caller','Stalls line the square. A brass bell opens the morning market.'],
  'Coaching Inn':['Refectory','Innkeeper','A bed costs five coppers. Mule drivers trade news by the hearth.'],
  'Cropland':['Provision Store','Grower','Seed sacks mark the ends of long furrows.'],
  'Stock Pen':['Provision Store','Herder','A latch of braided hide holds the gate.'],
  'Farmhouse':['Kitchen','Smallholder','A chalk tally lists the yield from each strip of land.'],
  'Bakehouse':['Kitchen','Baker','Households bring marked loaves to the common oven.'],
  'Smithy':['Forge','Smith','A row of worn shoes hangs beside a bin of scrap iron.'],
  'Trading Post':['Provision Store','Factor','The scales bear the seals of three distant ports.'],
  'Wayside Shrine':['Chapel','Keeper','Pilgrims pin scraps of embroidered cloth to the door.'],
  'Cottage':['Dormitory','Householder','A pot of broth simmers beside a cradle.'],
  'Brewhouse':['Brewhouse','Brewer','Casks are branded with the week of the brewing.'],
  'Meeting Hall':['Great Hall','Reeve','A long table doubles as a bench for the local court.'],
  'Granary':['Pantry','Storekeeper','A sealed grain bin is reserved for the hungry season.'],
  'Mill':['Pump Room','Miller','Sacks wait for the grinding stones. Each bears a family mark.'],
  'Dairy':['Pantry','Cheesemaker','Fresh curds drain through linen over a shallow trough.'],
  'Livery Stable':['Provision Store','Ostler','Spare harnesses and a board of hire rates flank the stalls.'],
  'Caravan Yard':['Provision Store','Caravan master','Faded route maps hang over bundles of trade goods.'],
  'Assay Office':['Treasury','Assayer','Fine balances divide silver from a tray of dark ore.'],
  'Smelter':['Forge','Founder','Clay moulds stand cooling beside the furnace.'],
  'Sawmill':['Workshop','Sawyer','Resin seeps from the freshly cut planks.'],
  'Bowyer':['Workshop','Bowyer','Yew staves season under the rafters.'],
  'Pilgrim Hostel':['Dormitory','Hospitaller','Simple pallets and clean blankets are free to pilgrims.'],
  'Temple':['Sanctuary','Priest','Votive lamps burn near a marble basin.'],
  'Apothecary':['Infirmary','Herbalist','A rack of drying herbs perfumes the shop.'],
  'Guildhall':['Scriptorium','Guild clerk','Apprentice contracts fill a locked desk.'],
  'Watch House':['Barracks','Watch captain','Patrol rosters cover a board by the bunks.'],
  'Moneychanger':['Treasury','Banker','A board lists the weight of foreign coins.'],
  'Town Hall':['Throne Hall','Mayor','Petitions wait under a heavy stone seal.'],
  'Guest Rooms':['Dormitory','Host','Clean beds overlook the street. Breakfast is served downstairs.'],
  'Family Lodging':['Dormitory','Tenant','A family shares the space above the business.'],
  'Counting Room':['Scriptorium','Bookkeeper','The weekly accounts lie open beside a candle.'],
  'Guild Archive':['Scriptorium','Archivist','Notarised deeds are stored by street.'],
  'Mushroom Beds':['Root Cathedral','Mushroom tender','Pale caps sprout from damp beds of straw.'],
  'Goat Terrace':['Provision Store','Goatherd','A low fence encloses a patch of mountain pasture.'],
  'Orchard':['Cloister','Orchard keeper','Ladders lean against the fruit trees.'],
  'Pottery':['Workshop','Potter','Clay jugs dry on a shelf beside the kiln.'],
  'Weaver':['Workshop','Weaver','Lengths of dyed wool hang from the beams.'],
  'Boarding House':['Dormitory','Landlady','Seasonal labourers pay for their bunks by the week.']
};
export const outdoors=new Set(['Market Green','Stock Pen','Cropland','Mushroom Beds','Goat Terrace','Orchard']);
export const specialties={farm:['Mill','Dairy','Granary'],market:['Trading Post','Caravan Yard','Livery Stable'],mining:['Smithy','Assay Office','Smelter'],timber:['Sawmill','Bowyer','Weaver'],pilgrim:['Temple','Pilgrim Hostel','Wayside Shrine']};
export const hallmarks={mixed:'Bakehouse',dwarves:'Smithy',elves:'Bowyer',halflings:'Brewhouse',goblins:'Pottery'};
export const settlement=['settlement','Towns & cities','Settlements & hideouts','ordered','Briarford|Dunwick','the market charter','Council of Elders|Free Traders',
  'A forged charter lets one family collect the market tolls twice.','Two toll books list the same caravan.|The older seal has a chipped rim.|A courier saw the charter copied by candlelight.',
  Object.entries(plots).map(([name,[base]])=>name+':'+base).join('|')];
