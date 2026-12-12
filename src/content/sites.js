// Each site has its own ordered room programme. A named space can borrow
// the furniture arrangement of an existing room without borrowing its name.
import {wildSites} from './wilderness.js';
export const sites=[
 ...wildSites,
 ['castle','Castle','Military & civic','keep','Castle Blackthorn|The Rose Bastion','the succession charter','Crown Guard|Ashen Heirs',
  'The regent hid the rightful heir in the household guard.','The royal nursery was emptied in secret.|A guard has the royal birthmark.|The payroll lists a child under a false name.',
  'Gatehouse|Audience Chamber:Throne Hall|Great Hall|Barracks|Armory|Royal Apartments:Dormitory|Kitchen|Treasury|Council Chamber:Scriptorium|Chapel|Pantry|Cistern|Infirmary|Forge|Inner Bailey:Cloister|Guard Tower:Guard Hall|Watchtower:Guard Hall'],
 ['prison','Prison','Military & civic','cells','The Ninth Lock|Gallows Deep','the prisoner register','Grey Wardens|Free Hands',
  'The warden sold pardoned prisoners to the mines.','Release orders bear no signatures.|A chain leads to a loading platform.|A freed prisoner remembers the ore carts.',
  'Intake Hall:Guard Hall|Exercise Yard:Cloister|Cell Block:Barracks|Interrogation Room:Workshop|Solitary Cell:Gravekeeper’s Room|Guard Hall|Infirmary|Kitchen|Mess Hall:Refectory|Records Office:Scriptorium|Washhouse|Confiscated Goods:Treasury|Chapel|Cistern'],
 ['watch','Border outpost','Military & civic','keep','Highwatch|The Amber March','the beacon network','March Riders|Torch Keepers',
  'The garrison deliberately sent a false all-clear.','The signal code was altered.|The lookout slit faces a burned village.|A rider saw green fire during the raid.',
  'Guard Hall|Beacon Chamber:Offering Room|Barracks|Map Room:Scriptorium|Supply Depot:Provision Store|Armory|Cistern|Mess Kitchen|Infirmary|Workshop|Courier Quarters:Dormitory|Signal Stores:Pantry|Strongroom:Treasury|Shrine:Chapel|Muster Yard:Cloister'],
 ['palace','Palace','Military & civic','grand','The Glass Court|Ivory House','the imperial seal','Silk Council|Petitioners',
  'Two rival courts have been issuing decrees under identical seals.','A decree orders its own repeal.|Two seal boxes have matching dents.|A scribe was paid twice for one coronation.',
  'Reception Hall:Mourning Hall|Throne Hall|Banquet Hall:Great Hall|Private Garden:Cloister|Royal Suite:Dormitory|Treasury|Music Room:Memorial Gallery|Petition Office:Scriptorium|Kitchen|Servant Quarters:Barracks|Washhouse|Pantry|Guard Hall|Chapel'],
 ['temple','Temple','Sacred & funerary','grand','The Sunken Oracle|House of the Dawn','the oracle spring','Sun Priests|Veiled Petitioners',
  'The priests fed answers to the oracle through a speaking tube.','A prayer names a hidden listener.|A copper tube ends beside the dais.|A novice remembers rehearsing prophecies.',
  'Pilgrim Hall:Mourning Hall|Inner Sanctum:Sanctuary|Processional Hall|Offering Room|Purification Baths:Washhouse|Oracle Chamber:Chapel|Reliquary|Sacristy:Pantry|Cloister|Scriptorium|Ossuary|Dormitory|Refectory|Cistern'],
 ['cult','Secret shrine','Sacred & funerary','cells','The Shut Eye|The Hollow Vow','the book of names','Veiled Circle|Oathbreakers',
  'The initiation rite erases one memory from every witness.','A litany ends with a blank line.|Portraits show strangers in familiar clothes.|A former initiate cannot recall a sibling.',
  'Hidden Vestibule:Guard Hall|Ritual Chamber:Sanctuary|Initiation Cells:Dormitory|Offering Room|Bone Well|Robing Room:Washhouse|Idol Vault:Reliquary|Confession Room:Gravekeeper’s Room|Scriptorium|Ossuary|Refectory|Pantry|Embalming Room|Sealed Treasury'],
 ['catacomb','Catacombs','Sacred & funerary','cells','The Thousand Niches|The Hollow Mile','the burial rolls','Bone Counters|Pale Kin',
  'The oldest gallery conceals an escape road for condemned families.','A burial list includes living children.|Footprints lead into empty niches.|An old fugitive recognizes the mason marks.',
  'Funeral Stair:Mourning Hall|Hall of Names:Memorial Gallery|Niche Gallery:Urn Chamber|Ossuary|Family Vault|Bone Well|Processional Hall|Undercroft|Chapel|Embalming Room|Offering Room|Sealed Treasury|Preparation Room|Keeper Cell:Gravekeeper’s Room'],
 ['library','Library & archives','Knowledge & magic','ordered','The Brass Index|Vault of Margins','the uncensored histories','Archivists|Red Editors',
  'The royal genealogy was rewritten after the old dynasty survived.','A family tree has a grafted branch.|Fresh glue seals an older page.|A copyist remembers a second royal name.',
  'Registry:Guard Hall|Reading Hall:Scriptorium|Closed Stacks:Abbot’s Study|Copy Room:Scriptorium|Map Archive:Memorial Gallery|Bookbindery:Workshop|Restricted Collection:Treasury|Ink Kitchen:Kitchen|Paper Store:Pantry|Study Cells:Dormitory|Conservation Room:Preparation Room|Council Hall:Great Hall|Cistern|Undercroft'],
 ['tower','Wizard tower','Knowledge & magic','tower','The Inverted Spire|The Violet Stair','the planar lens','Lenswrights|Starbound',
  'The tower is a beacon drawing a lost city back into the world.','A star chart plots streets.|The lens points below the horizon.|A visitor heard a city bell through the glass.',
  'Ward Chamber:Guard Hall|Observatory:Root Cathedral|Spell Library:Scriptorium|Laboratory:Workshop|Summoning Circle:Sanctuary|Crystal Store:Crystal Hollow|Apprentice Quarters:Dormitory|Study:Abbot’s Study|Familiar Roost:Bat Roost|Reagent Store:Pantry|Vault:Treasury|Kitchen|Washhouse|Roof Garden:Stone Garden'],
 ['alchemy','Alchemical laboratory','Knowledge & magic','ordered','The Bronze Retort|House of Glass','the distillation formula','Brass Guild|Glass Fellows',
  'The master distilled borrowed years from the patients.','The formula measures time in drops.|Infant teeth lie in an adult jaw.|An assistant aged overnight.',
  'Decontamination Room:Washhouse|Distillation Hall:Brewhouse|Mixing Lab:Workshop|Reagent Store:Pantry|Specimen Ward:Infirmary|Still Room:Kitchen|Glassworks:Forge|Formula Archive:Scriptorium|Quarantine Cell:Gravekeeper’s Room|Drainage Pumps:Pump Room|Fungal Nursery|Sealed Treasury|Dormitory|Waste Pit:Bone Well'],
 ['mine','Mine','Industry & infrastructure','vein','Duskvein|The Salt Descent','the last rich seam','Pit Crews|Assay Office',
  'The foreman buried a working crew to conceal a second vein.','The last shift never signed out.|Fresh mortar plugs a productive tunnel.|A survivor heard picks beyond the seal.',
  'Shift Office:Guard Hall|Extraction Face:Crystal Hollow|Ore Sorting Floor:Workshop|Haulage Station:Provision Store|Pump Room|Tool Store:Armory|Assay Office:Scriptorium|Smelter:Forge|Bunkhouse:Barracks|Mess Hall:Refectory|Dripstone Hollow|Ore Vault:Treasury|Infirmary|Vent Shaft:Echo Chamber'],
 ['foundry','Foundry','Industry & infrastructure','ordered','Emberworks|The Red Crucible','the master mould','Furnace Guild|Free Smiths',
  'The guild cast a counterfeit crown for a pretender.','A casting order omits the buyer.|Gold beads line an iron mould.|An apprentice delivered a crown at midnight.',
  'Receiving Bay:Provision Store|Furnace Hall:Forge|Casting Floor:Workshop|Quench Baths:Washhouse|Fuel Store:Undercroft|Pump Room|Ingot Vault:Treasury|Tool Store:Armory|Design Office:Scriptorium|Infirmary|Barracks|Mess Kitchen|Cistern|Finished Goods:Pantry'],
 ['sewer','Sewers & drains','Industry & infrastructure','vein','The Black Outfall|The Low Arches','the floodgates','Drainkeepers|Mudlarks',
  'The council diverted sewage into the wells of a rebellious district.','A map crosses out a public well.|Residue stains a freshwater conduit.|A worker was paid to reverse the valves.',
  'Outfall:Dripstone Hollow|Main Sluice:Pump Room|Settling Tank:Cistern|Overflow Basin:Underground Pool|Inspection Station:Guard Hall|Filter Beds:Stone Garden|Maintenance Shop:Workshop|Storm Drain:Echo Chamber|Supply Niche:Undercroft|Hidden Cache:Smuggler’s Cache|Worker Quarters:Dormitory|Washhouse|Valve Gallery:Processional Hall|Waste Pit:Bone Well'],
 ['brewery','Brewery & cellars','Industry & infrastructure','ordered','The Black Tun|Cellars of Saint Rye','the mother yeast','Maltsters|Barrel Runners',
  'A rival guild stole the living starter and replaced it with spores.','The last recipe warns against green foam.|Mushrooms grow inside the sealed tun.|A porter saw the starter leave in a milk churn.',
  'Loading Dock:Provision Store|Mash House:Brewhouse|Fermentation Hall:Brewhouse|Cooperage:Workshop|Malt Store:Pantry|Tasting Hall:Refectory|Cold Cellar:Undercroft|Cistern|Pump Room|Drying Kiln:Forge|Bunkhouse:Dormitory|Office:Abbot’s Study|Kitchen|Reserve Vault:Treasury'],
 ['hideout','Smugglers’ hideout','Settlements & hideouts','vein','The Hollow Keel|Lantern Cut','the contraband ledger','Tide Runners|Customs Exiles',
  'The harbour master finances both the smugglers and their pursuit.','Seizures are entered as sales.|Customs wax seals a hidden crate.|A courier collects two wages.',
  'Lookout:Guard Hall|Cargo Cavern:Smuggler’s Cache|Sorting Bay:Provision Store|Bunks:Barracks|Counting Room:Abbot’s Study|Escape Tunnel:Echo Chamber|Mess Hall:Refectory|Workshop|Hidden Dock:Underground Pool|Infirmary|Armory|Pantry|Captains Vault:Treasury|Kitchen'],
 ['inn','Underground inn','Settlements & hideouts','keep','The Last Hearth|The Copper Cup','the guest ledger','Innkeepers|Road Wardens',
  'Guests were secretly ferried across the border through the cellar.','A bill lists passage instead of lodging.|A cart track vanishes beneath the bar.|A traveller remembers waking in another country.',
  'Entry Counter:Gatehouse|Common Room:Great Hall|Kitchen|Guest Quarters:Dormitory|Beer Cellar:Brewhouse|Pantry|Private Suite:Gravekeeper’s Room|Washhouse|Cistern|Stables:Provision Store|Staff Quarters:Barracks|Strongbox:Treasury|Meeting Room:Scriptorium|Undercroft'],
 ['caves','Limestone caves','Natural formations','wild','The Chalk Maw|The White Galleries','the hidden aquifer','Spring Keepers|Stonecutters',
  'The springs run dry whenever the deep chambers are opened.','A carving warns against breaking the calcite seal.|Water marks stop at a fresh cut.|A guide recalls the spring failing at the first blast.',
  'Cave Mouth:Dripstone Hollow|Great Cavern:Echo Chamber|Underground Pool|Stalagmite Forest:Stone Garden|Bat Roost|Fossil Gallery|Crystal Hollow|Scree Slope:Dripstone Hollow|Root Chamber:Root Cathedral|Sinkhole:Underground Pool|Mineral Shelf:Crystal Hollow|Dry Shelf:Stone Garden|Roosting Chamber:Bat Roost|Resonant Passage:Echo Chamber']
];

export function installSites(themes){
  const templates=new Map(Object.values(themes).flatMap(t=>t.rooms.map(([name,zone])=>[name,zone])));
  for(const [id,name,group,profile,titles,resource,teams,truth,clues,program] of sites){
    const rooms=program.split('|').map(entry=>{
      const [label,base=label]=entry.split(':');
      if(!templates.has(base))throw new Error('Unknown furnishing plan '+base);
      return [label,templates.get(base),[],base];
    });
    themes[id]={name,group,profile,natural:profile==='wild',names:titles.split('|'),resource,factions:teams.split('|'),truth,evidence:clues.split('|'),rooms};
  }
}
