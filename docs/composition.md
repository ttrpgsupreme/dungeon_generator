# Room composition audit

The starting catalogue contains 32 sites, 519 template slots, 415 room names and 170 item symbols. Use the tables below to distinguish the same name in different sites. Each row lists the base recipe before the composition overrides.

## Existing flow and migration

The catalogue merges location overrides with furnishings.json. Slots are persistent. assignPurposes chooses a slot, populateRoom calls furnishRoom and then writes the room key. The previous solver reserved centre paths and stairs, tested adjacent access, and tried greedy rows or corner groups. A failed anchor could silently disappear. Width rules were local, renovation omitted stairs, and conditions could consume a station's budget. Window positions come from the geometry pass. Inn landmarks, roofs, hoards, light fixtures, terrain and condition traces are separate rendering or generation passes. They must remain independent of ordinary furniture.

Keep templateIndex and asset coordinates, rotation, span and vertical fields. Loading a saved map never recomposes it. Explicit redesign is opt-in for old rooms. Preserve hand-placed items and locks on refresh. Surface and underlay art travels with its parent so existing physical collision, deletion, resize, rotation and export use one footprint. Paths and remodels still use the editor's refit rules. The model stores choices and the winning layout. Candidate workspaces are transient.

## Functional references

- [National Park Service blacksmith shop](https://www.nps.gov/places/blacksmith-shop-interior.htm) informed placement of the anvil near the heat source.
- [Historic England mash tuns](https://historicengland.org.uk/education/schools-resources/educational-images/mash-tuns-springfield-brewery-wolverhampton-west-midlands-bb91-17886) and [Hulkes Lane Brewery](https://historicengland.org.uk/listing/the-list/list-entry/1481112) informed the malt, tun, fermentation and cask stations.

## Architectural inventory

Room cells and joined wings, centre and routing anchors, walls and windows, columns, door spans and entrances, gallery walks, stairs, ladders and linked passages constrain the floor plan. Keep walls, gates, towers, bridges, rivers, fissures, exterior plots and roof silhouettes belong to the scene.

## Symbol inventory

alms, altar, anchor, anvil, bandage, banquet, barnacles, barrel, basalt, basin, basket, bats, bed, bedroll, bell, bellows, bench, bier, block, bones, bookshelf, brazier, bread, bucket, caldera, candles, caps, carapace, cask, cauldron, censer, chair, chalice, chest, cinders, clam, coals, cocoon, coins, compass, coral, cot, counter, crate, crown, crystal, desk, dice, drain, driftwood, drum, effigy, firepit, fishrack, flasks, font, forge, fossil, frost, fumarole, fungi, geode, globe, grate, gravel, handcart, harp, hearth, herbs, hoard, hoops, horn, hornhelm, icefloes, iceflower, icicles, idol, ingots, inkpots, jars, kelp, keys, lantern, lavaropes, lectern, ledger, locker, mallet, malt, map, mask, mirror, mortar, mould, nest, niches, obsidian, offal, orecart, orrery, paddle, pelt, perfume, pew, pillar, pitcher, planks, press, pump, quill, rack, reeds, retort, ribs, rock, root, rope, sacks, sarcophagus, scales, scalespan, scorch, scrolls, scrying, seal, serac, shackles, shelfcap, shells, shields, shrine, sigil, silk, silkbag, skull, slab, sledge, soap, specimen, spinner, spores, spyglass, stalactites, stalagmite, standard, statue, stewpot, stool, straw, sulfur, sundial, table, talons, tankards, telescope, thread, throne, tidepool, tongs, trough, tusk, urn, vat, web, well, wheel, winch, windcrust, workbench, wreath

## Templates

Site | Slot | Room | Base | Pattern | Focus | Group | Tools and extras
---|---|---|---|---|---|---|---
monastery | 0 | Gatehouse |  | watch | counter | desk, chair | alms, keys, rack, shields, locker, brazier
monastery | 1 | Cloister |  | colonnade | font | pillar | sundial, herbs, statue, bench, bell
monastery | 2 | Sanctuary |  | worship | altar | pew | censer, chalice, lectern, font, candles, shrine
monastery | 3 | Scriptorium |  | writing | lectern | desk, chair | quill, seal, bookshelf, scrolls, bookshelf
monastery | 4 | Refectory |  | dining | hearth | banquet, bench, bench | bread, pitcher, cask, jars, counter
monastery | 5 | Dormitory |  | sleep | locker | bed, chest | chest, basin, locker
monastery | 6 | Reliquary |  | relics | shrine | chest, candles | candles, chest, niches
monastery | 7 | Cistern |  | plumbing | well | pump, drain | drain, basin, jars
monastery | 8 | Abbot’s Study |  | library | desk | bookshelf | scrolls, map, chest, chair
monastery | 9 | Ossuary |  | remains | niches | niches, bones | urn, bones, skull, niches
monastery | 10 | Kitchen |  | cooking | hearth | workbench, cauldron | bread, herbs, sacks, jars, barrel, counter
monastery | 11 | Pantry |  | stores | counter | crate, sacks, barrel | malt, bread, basket, jars, sacks
monastery | 12 | Infirmary |  | medical | basin | cot, stool | bandage, mortar, jars, locker, desk
monastery | 13 | Washhouse |  | washing | basin | vat, basin | soap, bucket, drain, pump, bench
fortress | 0 | Guard Hall |  | watch | counter | desk, chair | standard, hornhelm, shields, rack, locker, brazier
fortress | 1 | Barracks |  | sleep | rack | bed, chest | hornhelm, dice, locker, shields, chest
fortress | 2 | Throne Hall |  | colonnade | throne | pillar | crown, standard, brazier, statue, shields
fortress | 3 | Forge |  | smith | forge | anvil, basin | bellows, mould, coals, ingots, rack, workbench
fortress | 4 | Armory |  | equipment | locker | rack | chest, workbench, shields
fortress | 5 | Great Hall |  | dining | brazier | banquet, bench, bench | standard, harp, statue, cask, shields
fortress | 6 | Treasury |  | treasure | chest | chest, coins | crown, scalespan, locker, crate, coins
fortress | 7 | Ancestral Vault |  | burials | statue | sarcophagus, urn | shields, candles, urn
fortress | 8 | Brewhouse |  | brew | vat | vat, cask | tankards, malt, sacks, pump, cask
fortress | 9 | Pump Room |  | plumbing | pump | pump, drain | drain, workbench, barrel
fortress | 10 | Mess Kitchen |  | cooking | hearth | workbench, cauldron | bread, pitcher, sacks, jars, cask, counter
fortress | 11 | Provision Store |  | stores | locker | crate, sacks, barrel | handcart, cask, sacks, crate
fortress | 12 | Infirmary |  | medical | basin | cot, stool | bandage, mortar, jars, locker, desk
fortress | 13 | Workshop |  | craft | workbench | workbench, stool | mallet, tongs, rack, ingots, locker
crypt | 0 | Mourning Hall |  | worship | bier | pew | wreath, censer, font, candles, statue
crypt | 1 | Family Vault |  | burials | shrine | sarcophagus, urn | wreath, seal, urn, statue, candles
crypt | 2 | Embalming Room |  | embalm | basin | slab, jars | perfume, thread, drain, jars, workbench
crypt | 3 | Ossuary |  | remains | niches | niches, bones | wreath, urn, bones, skull, niches
crypt | 4 | Chapel |  | worship | altar | pew | censer, chalice, candles, lectern, shrine
crypt | 5 | Gravekeeper’s Room |  | writing | bed | desk, chair | locker, chest, hearth
crypt | 6 | Memorial Gallery |  | memorial | statue | statue, candles | niches, candles, urn
crypt | 7 | Sealed Treasury |  | treasure | chest | chest, coins | chalice, seal, statue, urn, coins
crypt | 8 | Bone Well |  | remains | well | niches, bones | bones, skull, niches
crypt | 9 | Processional Hall |  | colonnade | statue | pillar | censer, standard, brazier, niches
crypt | 10 | Urn Chamber |  | urns | niches | urn, urn | candles, shrine
crypt | 11 | Offering Room |  | relics | altar | chest, candles | alms, chalice, coins, candles, urn
crypt | 12 | Preparation Room |  | embalm | counter | slab, jars | jars, drain, basin
crypt | 13 | Undercroft |  | stores | crate | crate, sacks, barrel | rope, barrel, jars
cavern | 0 | Spore Grotto |  | growth | caps | fungi, caps, fungi | shelfcap, spores, root, fungi
cavern | 1 | Root Cathedral |  | roots | root | root, fungi | spores, shelfcap, caps, stalagmite
cavern | 2 | Crystal Hollow |  | crystals | crystal | crystal, geode | geode, rock
cavern | 3 | Hunter’s Den |  | camp | firepit | bedroll, basket | bones, basket, rope
cavern | 4 | Underground Pool |  | shore | reeds | reeds, rock | tidepool, stalagmite, rock
cavern | 5 | Fossil Gallery |  | fossils | fossil | fossil, bones | ribs, bones, rock
cavern | 6 | Fungal Nursery |  | growth | caps | fungi, caps, fungi | shelfcap, spores, basket, fungi
cavern | 7 | Smuggler’s Cache |  | stores | chest | crate, sacks, barrel | rope, coins, sacks
cavern | 8 | Stone Garden |  | stones | stalagmite | stalagmite, rock | rock, geode
cavern | 9 | Echo Chamber |  | stones | stalagmite | stalagmite, rock | crystal, rock
cavern | 10 | Dripstone Hollow |  | shore | stalagmite | reeds, rock | reeds, rock
cavern | 11 | Bat Roost |  | roots | nest | root, fungi | bats, bones, skull
cavern | 12 | Harvest Camp |  | camp | firepit | bedroll, basket | basket, lantern, basket, sacks, caps
cavern | 13 | Glowcap Grove |  | growth | caps | fungi, caps, fungi | spores, fungi, root
settlement | 0 | Road Lodge | Guard Hall | watch | counter | desk, chair | shields, rack, locker, brazier
settlement | 1 | Market Green | Cloister | colonnade | font | pillar | statue, bench, bell
settlement | 2 | Coaching Inn | Refectory | dining | hearth | banquet, bench, bench | cask, jars, counter
settlement | 3 | Cropland | Provision Store | stores | locker | crate, sacks, barrel | cask, sacks, crate
settlement | 4 | Stock Pen | Provision Store | stores | locker | crate, sacks, barrel | cask, sacks, crate
settlement | 5 | Farmhouse | Kitchen | cooking | hearth | workbench, cauldron | sacks, jars, barrel, counter
settlement | 6 | Bakehouse | Kitchen | cooking | hearth | workbench, cauldron | sacks, jars, barrel, counter
settlement | 7 | Smithy | Forge | smith | forge | anvil, basin | coals, ingots, rack, workbench
settlement | 8 | Trading Post | Provision Store | stores | locker | crate, sacks, barrel | cask, sacks, crate
settlement | 9 | Wayside Shrine | Chapel | worship | altar | pew | candles, lectern, shrine
settlement | 10 | Cottage | Dormitory | sleep | locker | bed, chest | chest, basin, locker
settlement | 11 | Brewhouse | Brewhouse | brew | vat | vat, cask | sacks, pump, cask
settlement | 12 | Meeting Hall | Great Hall | dining | brazier | banquet, bench, bench | statue, cask, shields
settlement | 13 | Granary | Pantry | stores | counter | crate, sacks, barrel | basket, jars, sacks
settlement | 14 | Mill | Pump Room | plumbing | pump | pump, drain | drain, workbench, barrel
settlement | 15 | Dairy | Pantry | stores | counter | crate, sacks, barrel | basket, jars, sacks
settlement | 16 | Livery Stable | Provision Store | stores | locker | crate, sacks, barrel | cask, sacks, crate
settlement | 17 | Caravan Yard | Provision Store | stores | locker | crate, sacks, barrel | cask, sacks, crate
settlement | 18 | Assay Office | Treasury | treasure | chest | chest, coins | locker, crate, coins
settlement | 19 | Smelter | Forge | smith | forge | anvil, basin | coals, ingots, rack, workbench
settlement | 20 | Sawmill | Workshop | craft | workbench | workbench, stool | rack, ingots, locker
settlement | 21 | Bowyer | Workshop | craft | workbench | workbench, stool | rack, ingots, locker
settlement | 22 | Pilgrim Hostel | Dormitory | sleep | locker | bed, chest | chest, basin, locker
settlement | 23 | Temple | Sanctuary | worship | altar | pew | lectern, font, candles, shrine
settlement | 24 | Apothecary | Infirmary | medical | basin | cot, stool | jars, locker, desk
settlement | 25 | Guildhall | Scriptorium | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
settlement | 26 | Watch House | Barracks | sleep | rack | bed, chest | locker, shields, chest
settlement | 27 | Moneychanger | Treasury | treasure | chest | chest, coins | locker, crate, coins
settlement | 28 | Town Hall | Throne Hall | colonnade | throne | pillar | brazier, statue, shields
settlement | 29 | Guest Rooms | Dormitory | sleep | locker | bed, chest | chest, basin, locker
settlement | 30 | Family Lodging | Dormitory | sleep | locker | bed, chest | chest, basin, locker
settlement | 31 | Counting Room | Scriptorium | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
settlement | 32 | Guild Archive | Scriptorium | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
settlement | 33 | Mushroom Beds | Root Cathedral | roots | root | root, fungi | caps, stalagmite
settlement | 34 | Goat Terrace | Provision Store | stores | locker | crate, sacks, barrel | cask, sacks, crate
settlement | 35 | Orchard | Cloister | colonnade | font | pillar | statue, bench, bell
settlement | 36 | Pottery | Workshop | craft | workbench | workbench, stool | rack, ingots, locker
settlement | 37 | Weaver | Workshop | craft | workbench | workbench, stool | rack, ingots, locker
settlement | 38 | Boarding House | Dormitory | sleep | locker | bed, chest | chest, basin, locker
glacier | 0 | Snow Arch | Stone Garden | stones | icicles | windcrust, rock | 
glacier | 1 | Blue Dome | Stone Garden | stones | iceflower | icicles, frost | 
glacier | 2 | Melt Channel | Stone Garden | stones | icefloes | frost, rock | 
glacier | 3 | Icefall | Stone Garden | stones | serac | icicles, windcrust | 
glacier | 4 | Frozen Caravan | Stone Garden | stones | sledge | frost, crate | 
glacier | 5 | Mirror Shelf | Stone Garden | stones | iceflower | frost | 
glacier | 6 | Hoarfrost Pocket | Stone Garden | stones | frost | icicles | 
glacier | 7 | Crevasse Lip | Stone Garden | stones | serac | windcrust | 
glacier | 8 | Trapped Herd | Stone Garden | stones | ribs | frost, tusk | 
glacier | 9 | Brine Sink | Stone Garden | stones | icefloes | iceflower | 
glacier | 10 | Ice Lens | Stone Garden | stones | iceflower | frost | 
glacier | 11 | Snow Bridge | Stone Garden | stones | windcrust | icicles | 
glacier | 12 | Black Ice | Stone Garden | stones | icefloes | rock | 
glacier | 13 | Frozen Cascade | Stone Garden | stones | icicles | serac | 
basalt | 0 | Cinder Mouth | Stone Garden | stones | cinders | basalt, rock | 
basalt | 1 | Magma Vault | Stone Garden | stones | caldera | basalt, cinders | 
basalt | 2 | Flow Channel | Stone Garden | stones | lavaropes | cinders | 
basalt | 3 | Steam Vent | Stone Garden | stones | fumarole | sulfur, rock | 
basalt | 4 | Obsidian Shelf | Stone Garden | stones | obsidian | basalt | 
basalt | 5 | Cooling Columns | Stone Garden | stones | basalt | basalt, rock | 
basalt | 6 | Sulphur Bank | Stone Garden | stones | sulfur | fumarole | 
basalt | 7 | Lava Blister | Stone Garden | stones | caldera | lavaropes | 
basalt | 8 | Glassfall | Stone Garden | stones | obsidian | cinders | 
basalt | 9 | Ash Sink | Stone Garden | stones | cinders | rock | 
basalt | 10 | Burnt Chimney | Stone Garden | stones | fumarole | basalt | 
basalt | 11 | Glass Beach | Stone Garden | stones | obsidian | sulfur | 
basalt | 12 | Cooled Spill | Stone Garden | stones | lavaropes | basalt | 
basalt | 13 | Crater Lip | Stone Garden | stones | caldera | cinders | 
tide | 0 | Surf Gate | Stone Garden | stones | kelp | shells, driftwood | 
tide | 1 | Tide Basin | Stone Garden | stones | tidepool | coral, kelp | 
tide | 2 | Wave Cut | Stone Garden | stones | barnacles | driftwood | 
tide | 3 | Wreck Shelf | Stone Garden | stones | anchor | planks, rope | 
tide | 4 | Pearl Hollow | Stone Garden | stones | clam | shells, coral | 
tide | 5 | Salt Garden | Stone Garden | stones | coral | barnacles | 
tide | 6 | Wrack Line | Stone Garden | stones | driftwood | kelp, shells | 
tide | 7 | Rock Pool | Stone Garden | stones | tidepool | clam | 
tide | 8 | Broken Hull | Stone Garden | stones | planks | anchor | 
tide | 9 | Mussel Bed | Stone Garden | stones | barnacles | shells | 
tide | 10 | Crab Shelf | Stone Garden | stones | shells | kelp | 
tide | 11 | Tangled Mooring | Stone Garden | stones | rope | anchor | 
tide | 12 | Reef Garden | Stone Garden | stones | coral | tidepool | 
tide | 13 | Sunken Cargo | Stone Garden | stones | crate | planks | 
wolf | 0 | Scent Ridge | Stone Garden | stones | talons | rock | 
wolf | 1 | Pack Hearth | Stone Garden | stones | pelt | straw, ribs | 
wolf | 2 | Rutted Run | Stone Garden | stones | bones | talons | 
wolf | 3 | Bone Midden | Stone Garden | stones | ribs | tusk, skull | 
wolf | 4 | Pup Hollow | Stone Garden | stones | straw | pelt | 
wolf | 5 | Watering Hole | Stone Garden | stones | reeds | rock | 
wolf | 6 | Winter Bed | Stone Garden | stones | pelt | straw | 
wolf | 7 | Split Ledge | Stone Garden | stones | root | rock | 
wolf | 8 | Kill Cache | Stone Garden | stones | offal | ribs | 
wolf | 9 | Lookout Rock | Stone Garden | stones | talons | rock | 
wolf | 10 | Old Earth | Stone Garden | stones | root | bones | 
wolf | 11 | Sunning Shelf | Stone Garden | stones | pelt | rock | 
wolf | 12 | Gnawing Pit | Stone Garden | stones | tusk | bones | 
wolf | 13 | Matted Hollow | Stone Garden | stones | straw | root | 
kobold | 0 | Bell Gate | Stone Garden | stones | bell | shields | 
kobold | 1 | Gear Hall | Stone Garden | stones | winch | ingots | 
kobold | 2 | Cart Run | Stone Garden | stones | orecart | rock | 
kobold | 3 | Scrap Workshop | Stone Garden | stones | workbench | mallet | 
kobold | 4 | Hatchery | Stone Garden | stones | straw | basket | 
kobold | 5 | Lamp Store | Stone Garden | stones | lantern | crate | 
kobold | 6 | Bracing Station | Stone Garden | stones | planks | rope | 
kobold | 7 | Tool Niche | Stone Garden | stones | mallet | crate | 
kobold | 8 | Smelting Pit | Stone Garden | stones | forge | coals | 
kobold | 9 | Ore Lockup | Stone Garden | stones | ingots | chest | 
kobold | 10 | Coin Counter | Stone Garden | stones | ledger | coins | 
kobold | 11 | Bunk Nook | Stone Garden | stones | bedroll | straw | 
kobold | 12 | Fungus Beds | Stone Garden | stones | caps | basket | 
kobold | 13 | Escape Shaft | Stone Garden | stones | rope | winch | 
basilisk | 0 | Shattered Portal | Stone Garden | stones | rock | shields | 
basilisk | 1 | Stone Menagerie | Stone Garden | stones | statue | skull | 
basilisk | 2 | Scale Trail | Stone Garden | stones | scales | rock | 
basilisk | 3 | Calcite Spring | Stone Garden | stones | crystal | reeds | 
basilisk | 4 | Basking Slab | Stone Garden | stones | scales | talons | 
basilisk | 5 | Blind Corner | Stone Garden | stones | statue | rock | 
basilisk | 6 | Petrified Camp | Stone Garden | stones | statue | bedroll | 
basilisk | 7 | Slough Pit | Stone Garden | stones | scales | bones | 
basilisk | 8 | Cracked Plinth | Stone Garden | stones | statue | geode | 
basilisk | 9 | Mirror Cache | Stone Garden | stones | shields | chest | 
basilisk | 10 | Chalk Gallery | Stone Garden | stones | stalagmite | rock | 
basilisk | 11 | Feeding Shelf | Stone Garden | stones | bones | tusk | 
basilisk | 12 | Stone Nursery | Stone Garden | stones | scales | straw | 
basilisk | 13 | Mineral Well | Stone Garden | stones | geode | crystal | 
ghoul | 0 | Grave Breach | Stone Garden | stones | skull | root | 
ghoul | 1 | Carrion Court | Stone Garden | stones | effigy | ribs, skull | 
ghoul | 2 | Processional Crawl | Stone Garden | stones | bones | candles | 
ghoul | 3 | Ossuary | Stone Garden | stones | skull | bones | 
ghoul | 4 | Burial Niche | Stone Garden | stones | urn | wreath | 
ghoul | 5 | Feeding Trench | Stone Garden | stones | offal | ribs | 
ghoul | 6 | Defiled Shrine | Stone Garden | stones | shrine | skull | 
ghoul | 7 | Shroud Store | Stone Garden | stones | pelt | basket | 
ghoul | 8 | Marrow Pit | Stone Garden | stones | ribs | bones | 
ghoul | 9 | Grave Goods | Stone Garden | stones | urn | coins | 
ghoul | 10 | Lost Names | Stone Garden | stones | ledger | candles | 
ghoul | 11 | Mourning Bench | Stone Garden | stones | bench | wreath | 
ghoul | 12 | Bone Choir | Stone Garden | stones | skull | urn | 
ghoul | 13 | Root Cellar | Stone Garden | stones | root | bones | 
dragon | 0 | Scorched Maw | Stone Garden | stones | scorch | talons, cinders | 
dragon | 1 | Hoard Vault | Stone Garden | stones | hoard | crown, coins | 
dragon | 2 | Tribute Gallery | Stone Garden | stones | chalice | coins, chest | 
dragon | 3 | Feeding Pit | Stone Garden | stones | ribs | tusk, skull | 
dragon | 4 | Sleeping Ledge | Stone Garden | stones | scales | talons, scorch | 
dragon | 5 | Smoke Flue | Stone Garden | stones | fumarole | cinders | 
dragon | 6 | Moulting Chamber | Stone Garden | stones | scales | rock | 
dragon | 7 | Trophy Shelf | Stone Garden | stones | hornhelm | crown, skull | 
dragon | 8 | Coin Spill | Stone Garden | stones | coins | chalice | 
dragon | 9 | Sun Shelf | Stone Garden | stones | talons | scales | 
dragon | 10 | Goldsmith’s Ransom | Stone Garden | stones | crown | ingots | 
dragon | 11 | Claw Marks | Stone Garden | stones | talons | scorch | 
dragon | 12 | Bone Crevice | Stone Garden | stones | tusk | ribs | 
dragon | 13 | Tribute Cache | Stone Garden | stones | hoard | chest | 
spider | 0 | Snare Mouth | Stone Garden | stones | web | silk, rock | 
spider | 1 | Mother Web | Stone Garden | stones | spinner | web, silk | 
spider | 2 | Tripline Passage | Stone Garden | stones | silk | web | 
spider | 3 | Hanging Larder | Stone Garden | stones | cocoon | silk, skull | 
spider | 4 | Brood Cradle | Stone Garden | stones | silkbag | web | 
spider | 5 | Moult Heap | Stone Garden | stones | carapace | silk | 
spider | 6 | Spinner Gallery | Stone Garden | stones | spinner | silk | 
spider | 7 | Bone Drop | Stone Garden | stones | ribs | bones, web | 
spider | 8 | Silk Pocket | Stone Garden | stones | silkbag | silk | 
spider | 9 | Prey Cache | Stone Garden | stones | cocoon | web | 
spider | 10 | Silk Bridge | Stone Garden | stones | silk | rock | 
spider | 11 | Discarded Shells | Stone Garden | stones | carapace | web | 
spider | 12 | Wrapping Alcove | Stone Garden | stones | cocoon | silk | 
spider | 13 | Snare Gallery | Stone Garden | stones | web | bones | 
troll | 0 | Toll Mouth | Stone Garden | stones | effigy | skull, tusk | 
troll | 1 | Feasting Cave | Stone Garden | stones | stewpot | ribs, bones | 
troll | 2 | Butchery | Stone Garden | stones | block | ribs, tusk | 
troll | 3 | Refuse Pit | Stone Garden | stones | offal | bones, skull | 
troll | 4 | Hide Bed | Stone Garden | stones | pelt | straw, bones | 
troll | 5 | Trophy Alcove | Stone Garden | stones | effigy | hornhelm | 
troll | 6 | Fish Cache | Stone Garden | stones | fishrack | basket | 
troll | 7 | Bone Heap | Stone Garden | stones | ribs | skull | 
troll | 8 | Sleeping Hollow | Stone Garden | stones | straw | pelt | 
troll | 9 | Raider Cache | Stone Garden | stones | pelt | chest, coins | 
troll | 10 | Boiling Nook | Stone Garden | stones | stewpot | bones | 
troll | 11 | Knuckle Shrine | Stone Garden | stones | effigy | tusk | 
troll | 12 | Skinning Shelf | Stone Garden | stones | block | pelt | 
troll | 13 | Scrap Heap | Stone Garden | stones | offal | skull | 
castle | 0 | Gatehouse | Gatehouse | watch | counter | desk, chair | winch, keys, rack, shields, locker, brazier
castle | 1 | Audience Chamber | Throne Hall | colonnade | throne | pillar | standard, crown, brazier, statue, shields
castle | 2 | Great Hall | Great Hall | dining | brazier | banquet, bench, bench | standard, harp, statue, cask, shields
castle | 3 | Barracks | Barracks | sleep | rack | bed, chest | hornhelm, dice, locker, shields, chest
castle | 4 | Armory | Armory | equipment | locker | rack | chest, workbench, shields
castle | 5 | Royal Apartments | Dormitory | sleep | locker | bed, chest | chest, basin, locker
castle | 6 | Kitchen | Kitchen | cooking | hearth | workbench, cauldron | bread, herbs, sacks, jars, barrel, counter
castle | 7 | Treasury | Treasury | treasure | chest | chest, coins | crown, scalespan, locker, crate, coins
castle | 8 | Council Chamber | Scriptorium | writing | lectern | desk, chair | seal, ledger, bookshelf, scrolls, bookshelf
castle | 9 | Chapel | Chapel | worship | altar | pew | censer, wreath, candles, lectern, shrine
castle | 10 | Pantry | Pantry | stores | counter | crate, sacks, barrel | malt, bread, basket, jars, sacks
castle | 11 | Cistern | Cistern | plumbing | well | pump, drain | drain, basin, jars
castle | 12 | Infirmary | Infirmary | medical | basin | cot, stool | bandage, mortar, jars, locker, desk
castle | 13 | Forge | Forge | smith | forge | anvil, basin | bellows, tongs, coals, ingots, rack, workbench
castle | 14 | Inner Bailey | Cloister | stores | well | crate, sacks, barrel | trough, bucket, barrel, crate, rope
castle | 15 | Guard Tower | Guard Hall | watch | counter | desk, chair | horn, shields, rack, locker, brazier
castle | 16 | Watchtower | Guard Hall | watch | counter | desk, chair | spyglass, shields, rack, locker, brazier
prison | 0 | Intake Hall | Guard Hall | watch | counter | desk, chair | keys, ledger, shields, rack, locker, brazier
prison | 1 | Exercise Yard | Cloister | yard | well | bench | trough, bench, drain
prison | 2 | Cell Block | Barracks | cells | drain | bedroll, basin | shackles, bucket, basin, stool
prison | 3 | Interrogation Room | Workshop | craft | workbench | workbench, stool | ledger, shackles, rack, ingots, locker
prison | 4 | Solitary Cell | Gravekeeper’s Room | cells | bedroll | bedroll, basin | shackles, basin
prison | 5 | Guard Hall | Guard Hall | watch | counter | desk, chair | shields, rack, locker, brazier
prison | 6 | Infirmary | Infirmary | medical | basin | cot, stool | bandage, mortar, jars, locker, desk
prison | 7 | Kitchen | Kitchen | cooking | hearth | workbench, cauldron | bread, herbs, sacks, jars, barrel, counter
prison | 8 | Mess Hall | Refectory | dining | hearth | banquet, bench, bench | cask, jars, counter
prison | 9 | Records Office | Scriptorium | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
prison | 10 | Washhouse | Washhouse | washing | basin | vat, basin | soap, bucket, drain, pump, bench
prison | 11 | Confiscated Goods | Treasury | treasure | chest | chest, coins | locker, crate, coins
prison | 12 | Chapel | Chapel | worship | altar | pew | censer, wreath, candles, lectern, shrine
prison | 13 | Cistern | Cistern | plumbing | well | pump, drain | drain, basin, jars
watch | 0 | Guard Hall | Guard Hall | watch | counter | desk, chair | horn, keys, shields, rack, locker, brazier
watch | 1 | Beacon Chamber | Offering Room | signals | brazier | coals | horn, spyglass, coals, bell, map
watch | 2 | Barracks | Barracks | sleep | rack | bed, chest | hornhelm, dice, locker, shields, chest
watch | 3 | Map Room | Scriptorium | writing | lectern | desk, chair | compass, spyglass, bookshelf, scrolls, bookshelf
watch | 4 | Supply Depot | Provision Store | stores | locker | crate, sacks, barrel | cask, sacks, crate
watch | 5 | Armory | Armory | equipment | locker | rack | chest, workbench, shields
watch | 6 | Cistern | Cistern | plumbing | well | pump, drain | drain, basin, jars
watch | 7 | Mess Kitchen | Mess Kitchen | cooking | hearth | workbench, cauldron | bread, pitcher, sacks, jars, cask, counter
watch | 8 | Infirmary | Infirmary | medical | basin | cot, stool | bandage, mortar, jars, locker, desk
watch | 9 | Workshop | Workshop | craft | workbench | workbench, stool | mallet, tongs, rack, ingots, locker
watch | 10 | Courier Quarters | Dormitory | sleep | locker | bed, chest | chest, basin, locker
watch | 11 | Signal Stores | Pantry | stores | counter | crate, sacks, barrel | basket, jars, sacks
watch | 12 | Strongroom | Treasury | treasure | chest | chest, coins | locker, crate, coins
watch | 13 | Shrine | Chapel | worship | altar | pew | candles, lectern, shrine
watch | 14 | Muster Yard | Cloister | camp | firepit | bedroll, basket | standard, drum, crate, barrel, rope
palace | 0 | Reception Hall | Mourning Hall | worship | bier | pew | standard, harp, font, candles, statue
palace | 1 | Throne Hall | Throne Hall | colonnade | throne | pillar | crown, seal, brazier, statue, shields
palace | 2 | Banquet Hall | Great Hall | dining | brazier | banquet, bench, bench | pitcher, chalice, statue, cask, shields
palace | 3 | Private Garden | Cloister | colonnade | font | pillar | sundial, herbs, statue, bench, bell
palace | 4 | Royal Suite | Dormitory | sleep | locker | bed, chest | mirror, perfume, chest, basin, locker
palace | 5 | Treasury | Treasury | treasure | chest | chest, coins | crown, scalespan, locker, crate, coins
palace | 6 | Music Room | Memorial Gallery | memorial | statue | statue, candles | harp, drum, niches, candles, urn
palace | 7 | Petition Office | Scriptorium | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
palace | 8 | Kitchen | Kitchen | cooking | hearth | workbench, cauldron | bread, herbs, sacks, jars, barrel, counter
palace | 9 | Servant Quarters | Barracks | sleep | rack | bed, chest | locker, shields, chest
palace | 10 | Washhouse | Washhouse | washing | basin | vat, basin | soap, bucket, drain, pump, bench
palace | 11 | Pantry | Pantry | stores | counter | crate, sacks, barrel | malt, bread, basket, jars, sacks
palace | 12 | Guard Hall | Guard Hall | watch | counter | desk, chair | shields, rack, locker, brazier
palace | 13 | Chapel | Chapel | worship | altar | pew | censer, wreath, candles, lectern, shrine
temple | 0 | Pilgrim Hall | Mourning Hall | worship | bier | pew | alms, pitcher, font, candles, statue
temple | 1 | Inner Sanctum | Sanctuary | worship | altar | pew | censer, chalice, lectern, font, candles, shrine
temple | 2 | Processional Hall | Processional Hall | colonnade | statue | pillar | censer, standard, brazier, niches
temple | 3 | Offering Room | Offering Room | relics | altar | chest, candles | alms, chalice, coins, candles, urn
temple | 4 | Purification Baths | Washhouse | washing | basin | vat, basin | soap, perfume, drain, pump, bench
temple | 5 | Oracle Chamber | Chapel | worship | altar | pew | scrying, mirror, candles, lectern, shrine
temple | 6 | Reliquary | Reliquary | relics | shrine | chest, candles | candles, chest, niches
temple | 7 | Sacristy | Pantry | stores | counter | crate, sacks, barrel | censer, basket, jars, sacks
temple | 8 | Cloister | Cloister | colonnade | font | pillar | statue, bench, bell
temple | 9 | Scriptorium | Scriptorium | writing | lectern | desk, chair | quill, inkpots, bookshelf, scrolls, bookshelf
temple | 10 | Ossuary | Ossuary | remains | niches | niches, bones | urn, bones, skull, niches
temple | 11 | Dormitory | Dormitory | sleep | locker | bed, chest | chest, basin, locker
temple | 12 | Refectory | Refectory | dining | hearth | banquet, bench, bench | cask, jars, counter
temple | 13 | Cistern | Cistern | plumbing | well | pump, drain | drain, basin, jars
cult | 0 | Hidden Vestibule | Guard Hall | watch | counter | desk, chair | mask, keys, shields, rack, locker, brazier
cult | 1 | Ritual Chamber | Sanctuary | ritual | sigil | candles | mask, censer, altar, candles
cult | 2 | Initiation Cells | Dormitory | sleep | locker | bed, chest | mask, candles, chest, basin, locker
cult | 3 | Offering Room | Offering Room | relics | altar | chest, candles | alms, chalice, coins, candles, urn
cult | 4 | Bone Well | Bone Well | remains | well | niches, bones | bones, skull, niches
cult | 5 | Robing Room | Washhouse | washing | basin | vat, basin | mirror, mask, drain, pump, bench
cult | 6 | Idol Vault | Reliquary | relics | shrine | chest, candles | idol, chalice, candles, chest, niches
cult | 7 | Confession Room | Gravekeeper’s Room | writing | bed | desk, chair | locker, chest, hearth
cult | 8 | Scriptorium | Scriptorium | writing | lectern | desk, chair | quill, inkpots, bookshelf, scrolls, bookshelf
cult | 9 | Ossuary | Ossuary | remains | niches | niches, bones | urn, bones, skull, niches
cult | 10 | Refectory | Refectory | dining | hearth | banquet, bench, bench | cask, jars, counter
cult | 11 | Pantry | Pantry | stores | counter | crate, sacks, barrel | malt, bread, basket, jars, sacks
cult | 12 | Embalming Room | Embalming Room | embalm | basin | slab, jars | drain, jars, workbench
cult | 13 | Sealed Treasury | Sealed Treasury | treasure | chest | chest, coins | chalice, seal, statue, urn, coins
catacomb | 0 | Funeral Stair | Mourning Hall | worship | bier | pew | lantern, wreath, font, candles, statue
catacomb | 1 | Hall of Names | Memorial Gallery | memorial | statue | statue, candles | wreath, quill, niches, candles, urn
catacomb | 2 | Niche Gallery | Urn Chamber | urns | niches | urn, urn | wreath, lantern, candles, shrine
catacomb | 3 | Ossuary | Ossuary | remains | niches | niches, bones | urn, bones, skull, niches
catacomb | 4 | Family Vault | Family Vault | burials | shrine | sarcophagus, urn | wreath, perfume, urn, statue, candles
catacomb | 5 | Bone Well | Bone Well | remains | well | niches, bones | bucket, skull, bones, skull, niches
catacomb | 6 | Processional Hall | Processional Hall | colonnade | statue | pillar | censer, standard, brazier, niches
catacomb | 7 | Undercroft | Undercroft | stores | crate | crate, sacks, barrel | rope, barrel, jars
catacomb | 8 | Chapel | Chapel | worship | altar | pew | censer, wreath, candles, lectern, shrine
catacomb | 9 | Embalming Room | Embalming Room | embalm | basin | slab, jars | drain, jars, workbench
catacomb | 10 | Offering Room | Offering Room | relics | altar | chest, candles | alms, chalice, coins, candles, urn
catacomb | 11 | Sealed Treasury | Sealed Treasury | treasure | chest | chest, coins | chalice, seal, statue, urn, coins
catacomb | 12 | Preparation Room | Preparation Room | embalm | counter | slab, jars | jars, drain, basin
catacomb | 13 | Keeper Cell | Gravekeeper’s Room | writing | bed | desk, chair | locker, chest, hearth
library | 0 | Registry | Guard Hall | watch | counter | desk, chair | ledger, seal, shields, rack, locker, brazier
library | 1 | Reading Hall | Scriptorium | writing | lectern | desk, chair | globe, quill, bookshelf, bookshelf, scrolls
library | 2 | Closed Stacks | Abbot’s Study | library | bookshelf | bookshelf | scrolls, lectern
library | 3 | Copy Room | Scriptorium | writing | lectern | desk, chair | quill, inkpots, bookshelf, scrolls, bookshelf
library | 4 | Map Archive | Memorial Gallery | memorial | statue | statue, candles | compass, globe, niches, candles, urn
library | 5 | Bookbindery | Workshop | craft | workbench | workbench, stool | press, thread, rack, ingots, locker
library | 6 | Restricted Collection | Treasury | treasure | chest | chest, coins | locker, crate, coins
library | 7 | Ink Kitchen | Kitchen | cooking | hearth | workbench, cauldron | sacks, jars, barrel, counter
library | 8 | Paper Store | Pantry | stores | counter | crate, sacks, barrel | press, basket, jars, sacks
library | 9 | Study Cells | Dormitory | sleep | locker | bed, chest | chest, basin, locker
library | 10 | Conservation Room | Preparation Room | embalm | counter | slab, jars | jars, drain, basin
library | 11 | Council Hall | Great Hall | dining | brazier | banquet, bench, bench | statue, cask, shields
library | 12 | Cistern | Cistern | plumbing | well | pump, drain | drain, basin, jars
library | 13 | Undercroft | Undercroft | stores | crate | crate, sacks, barrel | rope, barrel, jars
tower | 0 | Ward Chamber | Guard Hall | watch | counter | desk, chair | scrying, keys, shields, rack, locker, brazier
tower | 1 | Observatory | Root Cathedral | observation | orrery | crystal, scrolls | telescope, globe, desk, map, crystal
tower | 2 | Spell Library | Scriptorium | writing | lectern | desk, chair | quill, scrying, bookshelf, scrolls, bookshelf
tower | 3 | Laboratory | Workshop | craft | workbench | workbench, stool | retort, mortar, rack, ingots, locker
tower | 4 | Summoning Circle | Sanctuary | ritual | sigil | candles | censer, scrying, candles, scrolls
tower | 5 | Crystal Store | Crystal Hollow | crystals | crystal | crystal, geode | geode, rock
tower | 6 | Apprentice Quarters | Dormitory | sleep | locker | bed, chest | chest, basin, locker
tower | 7 | Study | Abbot’s Study | library | desk | bookshelf | globe, quill, scrolls, map, chest, chair
tower | 8 | Familiar Roost | Bat Roost | roots | nest | root, fungi | bones, skull
tower | 9 | Reagent Store | Pantry | stores | counter | crate, sacks, barrel | flasks, herbs, basket, jars, sacks
tower | 10 | Vault | Treasury | treasure | chest | chest, coins | locker, crate, coins
tower | 11 | Kitchen | Kitchen | cooking | hearth | workbench, cauldron | bread, herbs, sacks, jars, barrel, counter
tower | 12 | Washhouse | Washhouse | washing | basin | vat, basin | soap, bucket, drain, pump, bench
tower | 13 | Roof Garden | Stone Garden | stones | stalagmite | stalagmite, rock | rock, geode
tower | 14 | Hall of Borrowed Faces | Great Hall | dining | brazier | banquet, bench, bench | statue, cask, shields
tower | 15 | Hourglass Nursery | Workshop | craft | workbench | workbench, stool | rack, ingots, locker
tower | 16 | Moon Orchard | Stone Garden | stones | stalagmite | stalagmite, rock | rock, geode
tower | 17 | Gallery of Lost Doors | Memorial Gallery | memorial | statue | statue, candles | niches, candles, urn
tower | 18 | Storm Bottlery | Workshop | craft | workbench | workbench, stool | rack, ingots, locker
tower | 19 | Whale Choir | Sanctuary | worship | altar | pew | lectern, font, candles, shrine
tower | 20 | Map of Unmade Roads | Scriptorium | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
tower | 21 | Gravity Loom | Workshop | craft | workbench | workbench, stool | rack, ingots, locker
tower | 22 | Museum of Tuesdays | Treasury | treasure | chest | chest, coins | locker, crate, coins
tower | 23 | Star Hatchery | Crystal Hollow | crystals | crystal | crystal, geode | geode, rock
tower | 24 | Rain Archive | Underground Pool | shore | reeds | reeds, rock | stalagmite, rock
tower | 25 | Clockwork Aviary | Bat Roost | roots | nest | root, fungi | bones, skull
tower | 26 | Tea Room of Giants | Refectory | dining | hearth | banquet, bench, bench | cask, jars, counter
tower | 27 | Greenhouse of Teeth | Stone Garden | stones | stalagmite | stalagmite, rock | rock, geode
tower | 28 | Shadow Theatre | Great Hall | dining | brazier | banquet, bench, bench | statue, cask, shields
tower | 29 | Well of Falling Stars | Underground Pool | shore | reeds | reeds, rock | stalagmite, rock
alchemy | 0 | Decontamination Room | Washhouse | washing | basin | vat, basin | soap, bucket, drain, pump, bench
alchemy | 1 | Distillation Hall | Brewhouse | brew | vat | vat, cask | retort, flasks, sacks, pump, cask
alchemy | 2 | Mixing Lab | Workshop | craft | workbench | workbench, stool | mortar, scalespan, rack, ingots, locker
alchemy | 3 | Reagent Store | Pantry | stores | counter | crate, sacks, barrel | flasks, herbs, basket, jars, sacks
alchemy | 4 | Specimen Ward | Infirmary | medical | basin | cot, stool | specimen, flasks, jars, locker, desk
alchemy | 5 | Still Room | Kitchen | cooking | hearth | workbench, cauldron | retort, flasks, sacks, jars, barrel, counter
alchemy | 6 | Glassworks | Forge | smith | forge | anvil, basin | coals, ingots, rack, workbench
alchemy | 7 | Formula Archive | Scriptorium | writing | lectern | desk, chair | quill, ledger, bookshelf, scrolls, bookshelf
alchemy | 8 | Quarantine Cell | Gravekeeper’s Room | writing | bed | desk, chair | locker, chest, hearth
alchemy | 9 | Drainage Pumps | Pump Room | plumbing | pump | pump, drain | drain, workbench, barrel
alchemy | 10 | Fungal Nursery | Fungal Nursery | growth | caps | fungi, caps, fungi | basket, fungi
alchemy | 11 | Sealed Treasury | Sealed Treasury | treasure | chest | chest, coins | chalice, seal, statue, urn, coins
alchemy | 12 | Dormitory | Dormitory | sleep | locker | bed, chest | chest, basin, locker
alchemy | 13 | Waste Pit | Bone Well | remains | well | niches, bones | bones, skull, niches
mine | 0 | Shift Office | Guard Hall | watch | counter | desk, chair | lantern, ledger, shields, rack, locker, brazier
mine | 1 | Extraction Face | Crystal Hollow | mining | crystal | orecart, rock | lantern, winch, rope, basket, workbench
mine | 2 | Ore Sorting Floor | Workshop | mining | workbench | orecart, rock | scalespan, mallet, basket, ingots, crate
mine | 3 | Haulage Station | Provision Store | stores | locker | crate, sacks, barrel | winch, handcart, cask, sacks, crate
mine | 4 | Pump Room | Pump Room | plumbing | pump | pump, drain | drain, workbench, barrel
mine | 5 | Tool Store | Armory | equipment | locker | rack | chest, workbench, shields
mine | 6 | Assay Office | Scriptorium | writing | lectern | desk, chair | scalespan, lantern, bookshelf, scrolls, bookshelf
mine | 7 | Smelter | Forge | smith | forge | anvil, basin | coals, ingots, rack, workbench
mine | 8 | Bunkhouse | Barracks | sleep | rack | bed, chest | locker, shields, chest
mine | 9 | Mess Hall | Refectory | dining | hearth | banquet, bench, bench | cask, jars, counter
mine | 10 | Dripstone Hollow | Dripstone Hollow | shore | stalagmite | reeds, rock | reeds, rock
mine | 11 | Ore Vault | Treasury | treasure | chest | chest, coins | locker, crate, coins
mine | 12 | Infirmary | Infirmary | medical | basin | cot, stool | bandage, mortar, jars, locker, desk
mine | 13 | Vent Shaft | Echo Chamber | stones | stalagmite | stalagmite, rock | grate, crystal, rock
foundry | 0 | Receiving Bay | Provision Store | stores | locker | crate, sacks, barrel | handcart, scalespan, cask, sacks, crate
foundry | 1 | Furnace Hall | Forge | smith | forge | anvil, basin | bellows, mould, ingots, coals, workbench
foundry | 2 | Casting Floor | Workshop | craft | workbench | workbench, stool | mould, mallet, rack, ingots, locker
foundry | 3 | Quench Baths | Washhouse | washing | basin | vat, basin | bucket, tongs, drain, pump, bench
foundry | 4 | Fuel Store | Undercroft | stores | crate | crate, sacks, barrel | handcart, rope, barrel, jars
foundry | 5 | Pump Room | Pump Room | plumbing | pump | pump, drain | drain, workbench, barrel
foundry | 6 | Ingot Vault | Treasury | treasure | chest | chest, coins | locker, crate, coins
foundry | 7 | Tool Store | Armory | equipment | locker | rack | chest, workbench, shields
foundry | 8 | Design Office | Scriptorium | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
foundry | 9 | Infirmary | Infirmary | medical | basin | cot, stool | bandage, mortar, jars, locker, desk
foundry | 10 | Barracks | Barracks | sleep | rack | bed, chest | hornhelm, dice, locker, shields, chest
foundry | 11 | Mess Kitchen | Mess Kitchen | cooking | hearth | workbench, cauldron | bread, pitcher, sacks, jars, cask, counter
foundry | 12 | Cistern | Cistern | plumbing | well | pump, drain | drain, basin, jars
foundry | 13 | Finished Goods | Pantry | stores | counter | crate, sacks, barrel | basket, jars, sacks
sewer | 0 | Outfall | Dripstone Hollow | shore | stalagmite | reeds, rock | grate, kelp, reeds, rock
sewer | 1 | Main Sluice | Pump Room | plumbing | pump | pump, drain | grate, winch, drain, drain, wheel
sewer | 2 | Settling Tank | Cistern | washing | vat | vat, basin | grate, bucket, drain, reeds
sewer | 3 | Overflow Basin | Underground Pool | shore | reeds | reeds, rock | stalagmite, rock
sewer | 4 | Inspection Station | Guard Hall | watch | counter | desk, chair | shields, rack, locker, brazier
sewer | 5 | Filter Beds | Stone Garden | stones | stalagmite | stalagmite, rock | grate, reeds, rock, geode
sewer | 6 | Maintenance Shop | Workshop | craft | workbench | workbench, stool | rack, ingots, locker
sewer | 7 | Storm Drain | Echo Chamber | stones | stalagmite | stalagmite, rock | crystal, rock
sewer | 8 | Supply Niche | Undercroft | stores | crate | crate, sacks, barrel | rope, barrel, jars
sewer | 9 | Hidden Cache | Smuggler’s Cache | stores | chest | crate, sacks, barrel | rope, coins, sacks
sewer | 10 | Worker Quarters | Dormitory | sleep | locker | bed, chest | chest, basin, locker
sewer | 11 | Washhouse | Washhouse | washing | basin | vat, basin | soap, bucket, drain, pump, bench
sewer | 12 | Valve Gallery | Processional Hall | colonnade | statue | pillar | winch, brazier, niches
sewer | 13 | Waste Pit | Bone Well | remains | well | niches, bones | bones, skull, niches
cellars | 0 | Cellar Steps |  | transit | lantern | lantern | handcart, rope, handcart, rope
cellars | 1 | Vaulted Undercroft |  | vaults | pillar | pillar, cask | cask, barrel, crate
cellars | 2 | Wine Vault |  | cooperage | cask | cask, barrel | pitcher, barrel, rope
cellars | 3 | Cooper Store |  | craft | workbench | workbench, stool | hoops, mallet, rack, ingots, locker
cellars | 4 | Grain Store |  | stores | sacks | crate, sacks, barrel | malt, paddle, crate, basket
cellars | 5 | Bottle Store |  | stores | counter | crate, sacks, barrel | tankards, basket, jars, sacks
cellars | 6 | Cold Cellar |  | cooperage | cask | cask, barrel | barrel, rope
cellars | 7 | Cistern |  | plumbing | well | pump, drain | drain, basin, jars
cellars | 8 | Pump Room |  | plumbing | pump | pump, drain | drain, workbench, barrel
cellars | 9 | Salt Store |  | stores | sacks | crate, sacks, barrel | crate, basket
cellars | 10 | Porter Room |  | dining | hearth | banquet, bench, bench | candles, chair
cellars | 11 | Tally Room |  | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
cellars | 12 | Root Store |  | stores | counter | crate, sacks, barrel | basket, jars, sacks
cellars | 13 | Reserve Vault |  | treasure | chest | chest, coins | locker, crate, coins
cellars | 14 | Barrel Store |  | cooperage | cask | cask, barrel | barrel, rope
cellars | 15 | Cask Gallery |  | cooperage | cask | cask, barrel | barrel, rope
cellars | 16 | Packing Room |  | craft | workbench | workbench, stool | rack, ingots, locker
cellars | 17 | Dry Store |  | stores | sacks | crate, sacks, barrel | crate, basket
cellars | 18 | Aging Hall |  | cooperage | cask | cask, barrel | barrel, rope
cellars | 19 | Storage Aisle |  | transit | lantern | lantern | 
hideout | 0 | Lookout | Guard Hall | watch | counter | desk, chair | spyglass, lantern, shields, rack, locker, brazier
hideout | 1 | Cargo Cavern | Smuggler’s Cache | stores | crate | crate, sacks, barrel | handcart, anchor, rope, cask, chest
hideout | 2 | Sorting Bay | Provision Store | stores | locker | crate, sacks, barrel | scalespan, rope, cask, sacks, crate
hideout | 3 | Bunks | Barracks | sleep | rack | bed, chest | locker, shields, chest
hideout | 4 | Counting Room | Abbot’s Study | library | desk | bookshelf | scalespan, ledger, scrolls, map, chest, chair
hideout | 5 | Escape Tunnel | Echo Chamber | stones | stalagmite | stalagmite, rock | crystal, rock
hideout | 6 | Mess Hall | Refectory | dining | hearth | banquet, bench, bench | cask, jars, counter
hideout | 7 | Workshop | Workshop | craft | workbench | workbench, stool | mallet, tongs, rack, ingots, locker
hideout | 8 | Hidden Dock | Underground Pool | shore | reeds | reeds, rock | anchor, planks, stalagmite, rock
hideout | 9 | Infirmary | Infirmary | medical | basin | cot, stool | bandage, mortar, jars, locker, desk
hideout | 10 | Armory | Armory | equipment | locker | rack | chest, workbench, shields
hideout | 11 | Pantry | Pantry | stores | counter | crate, sacks, barrel | malt, bread, basket, jars, sacks
hideout | 12 | Captains Vault | Treasury | treasure | chest | chest, coins | locker, crate, coins
hideout | 13 | Kitchen | Kitchen | cooking | hearth | workbench, cauldron | bread, herbs, sacks, jars, barrel, counter
inn | 0 | Coach Passage |  | transit | lantern | lantern | keys, ledger, bucket
inn | 1 | Common Room | Great Hall | dining | counter | banquet, bench, bench | tankards, dice, cask, hearth, jars
inn | 2 | Kitchen | Kitchen | cooking | hearth | workbench, cauldron | bread, herbs, sacks, jars, barrel, counter
inn | 3 | Guest Quarters | Dormitory | sleep | locker | bed, chest | pitcher, soap, chest, basin, locker
inn | 4 | Beer Cellar | Brewhouse | cooperage | cask | cask, barrel | barrel, rope
inn | 5 | Pantry | Pantry | stores | counter | crate, sacks, barrel | malt, bread, basket, jars, sacks
inn | 6 | Private Suite | Gravekeeper’s Room | sleep | locker | bed, chest | mirror, chest, basin, locker
inn | 7 | Washhouse | Washhouse | washing | basin | vat, basin | soap, bucket, drain, pump, bench
inn | 8 | Cistern | Cistern | plumbing | well | pump, drain | drain, basin, jars
inn | 9 | Stables |  | stalls | trough | trough, straw | trough, straw, straw, bucket
inn | 10 | Staff Quarters | Barracks | sleep | rack | bed, chest | locker, shields, chest
inn | 11 | Strongbox | Treasury | treasure | chest | chest, coins | locker, crate, coins
inn | 12 | Meeting Room | Scriptorium | writing | lectern | desk, chair | bookshelf, scrolls, bookshelf
inn | 13 | Undercroft | Undercroft | stores | crate | crate, sacks, barrel | rope, barrel, jars
inn | 14 | Taproom | Great Hall | dining | counter | banquet, bench, bench | tankards, cask, hearth, jars
inn | 15 | Linen Store | Pantry | stores | counter | crate, sacks, barrel | basket, jars, sacks
inn | 16 | Cask Gallery | Brewhouse | cooperage | cask | cask, barrel | barrel, rope
inn | 17 | Root Store | Pantry | stores | counter | crate, sacks, barrel | basket, jars, sacks
inn | 18 | Pack Room | Provision Store | stores | locker | crate, sacks, barrel | cask, sacks, crate
inn | 19 | Inn Yard |  | transit | well | lantern | handcart, trough, bucket
inn | 20 | Parlour |  | dining | hearth | banquet, bench, bench | candles, chair
inn | 21 | Coach House |  | stores | locker | crate, sacks, barrel | cask, sacks, crate
inn | 22 | Scullery |  | washing | basin | vat, basin | drain, pump, bench
inn | 23 | Gallery |  | transit | lantern | lantern | 
inn | 24 | Stair Landing |  | transit | lantern | lantern | 
inn | 25 | Chamber |  | sleep | locker | bed, chest | chest, basin, locker
inn | 26 | Hayloft |  | stores | sacks | crate, sacks, barrel | crate, basket
inn | 27 | Harness Room |  | craft | workbench | workbench, stool | rack, ingots, locker
inn | 28 | House Passage |  | transit | lantern | lantern | 
inn | 29 | Serving Passage |  | transit | lantern | lantern | 
inn | 30 | Dining Room |  | dining | hearth | banquet, bench, bench | candles, chair
inn | 31 | Covered Court |  | transit | well | lantern | handcart, trough, bucket
inn | 32 | Service Landing |  | transit | lantern | lantern | 
inn | 33 | Upper Passage |  | transit | lantern | lantern | 
caves | 0 | Cave Mouth | Dripstone Hollow | stones | rock | stalagmite, rock | stalactites, gravel, reeds, rock
caves | 1 | Great Cavern | Echo Chamber | stones | stalagmite | stalagmite, rock | stalactites, gravel, crystal, rock
caves | 2 | Underground Pool | Underground Pool | shore | reeds | reeds, rock | tidepool, stalagmite, rock
caves | 3 | Stalagmite Forest | Stone Garden | stones | stalagmite | stalagmite, rock | stalactites, rock, geode
caves | 4 | Bat Roost | Bat Roost | roots | nest | root, fungi | bats, bones, skull
caves | 5 | Fossil Gallery | Fossil Gallery | fossils | fossil | fossil, bones | ribs, tusk, bones, rock
caves | 6 | Crystal Hollow | Crystal Hollow | crystals | crystal | crystal, geode | geode, rock
caves | 7 | Scree Slope | Dripstone Hollow | shore | stalagmite | reeds, rock | gravel, reeds, rock
caves | 8 | Root Chamber | Root Cathedral | roots | root | root, fungi | caps, stalagmite
caves | 9 | Sinkhole | Underground Pool | shore | reeds | reeds, rock | stalagmite, rock
caves | 10 | Mineral Shelf | Crystal Hollow | crystals | crystal | crystal, geode | geode, rock
caves | 11 | Dry Shelf | Stone Garden | stones | stalagmite | stalagmite, rock | rock, geode
caves | 12 | Roosting Chamber | Bat Roost | roots | nest | root, fungi | bones, skull
caves | 13 | Resonant Passage | Echo Chamber | stones | stalagmite | stalagmite, rock | crystal, rock
