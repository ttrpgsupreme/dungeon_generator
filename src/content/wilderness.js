// Each entry pairs an ecology with chamber functions and local clusters.
// The first five are arrival, landmark, approach, side branch and refuge.
export const wilderness={
  glacier:{
    name:'Glacier caves',titles:'The Blue Cathedral|Winterglass',
    forms:['Meltwater chutes','Icefall terraces','Split crevasse'],
    hint:'A meltwater channel under a vaulted ice dome with frozen side pockets',
    floor:'gravel',spread:10,resource:'the winter spring',teams:'Ice Cutters|White Pilgrims',
    truth:'A buried caravan is moving upstream inside the ice.',
    clues:'A date cut into a runner is next winter’s.|A harness strap trails against the current.|A guide marks the wagons farther uphill every day.',
    rooms:[
      ['Snow Arch','icicles windcrust rock'],['Blue Dome','iceflower icicles frost'],['Melt Channel','icefloes frost rock'],
      ['Icefall','serac icicles windcrust'],['Frozen Caravan','sledge frost crate'],['Mirror Shelf','iceflower frost'],
      ['Hoarfrost Pocket','frost icicles'],['Crevasse Lip','serac windcrust'],['Trapped Herd','ribs frost tusk'],['Brine Sink','icefloes iceflower'],
      ['Ice Lens','iceflower frost'],['Snow Bridge','windcrust icicles'],['Black Ice','icefloes rock'],['Frozen Cascade','icicles serac']
    ]
  },
  basalt:{
    name:'Lava tubes',titles:'The Cinder Vein|The Hollow Mountain',
    forms:['Feeder tube','Stepped vents','Braided flows'],
    hint:'A broad lava conduit with side vents, crusted pools and cooling chambers',
    floor:'gravel',spread:8,resource:'the ember pearls',teams:'Glass Divers|Cinder Choir',
    truth:'The furnace beneath the mountain draws breath through the vents.',
    clues:'A tally marks the pauses between breaths.|Ash settles in concentric bands.|A diver heard the mountain cough.',
    rooms:[
      ['Cinder Mouth','cinders basalt rock'],['Magma Vault','caldera basalt cinders'],['Flow Channel','lavaropes cinders'],
      ['Steam Vent','fumarole sulfur rock'],['Obsidian Shelf','obsidian basalt'],['Cooling Columns','basalt basalt rock'],
      ['Sulphur Bank','sulfur fumarole'],['Lava Blister','caldera lavaropes'],['Glassfall','obsidian cinders'],['Ash Sink','cinders rock'],
      ['Burnt Chimney','fumarole basalt'],['Glass Beach','obsidian sulfur'],['Cooled Spill','lavaropes basalt'],['Crater Lip','caldera cinders']
    ]
  },
  tide:{
    name:'Tidal grottoes',titles:'The Singing Strand|Saltglass',
    forms:['Surge tunnel','Stranded shelves','Sea arches'],
    hint:'A surf passage opens into a tidal basin with stranded wreckage above the wash',
    floor:'gravel',spread:9,resource:'the drowned bell',teams:'Reef Pilots|Wreckers',
    truth:'The bell calls ships onto the rocks when the tide turns.',
    clues:'A chart circles the same reef six times.|The bell rope is still wet.|A pilot heard the toll through the hull.',
    rooms:[
      ['Surf Gate','kelp shells driftwood'],['Tide Basin','tidepool coral kelp'],['Wave Cut','barnacles driftwood'],
      ['Wreck Shelf','anchor planks rope'],['Pearl Hollow','clam shells coral'],['Salt Garden','coral barnacles'],
      ['Wrack Line','driftwood kelp shells'],['Rock Pool','tidepool clam'],['Broken Hull','planks anchor'],['Mussel Bed','barnacles shells'],
      ['Crab Shelf','shells kelp'],['Tangled Mooring','rope anchor'],['Reef Garden','coral tidepool'],['Sunken Cargo','crate planks']
    ]
  },
  dragon:{
    name:'Dragon lair',titles:'The Gilded Maw|Smokepeak',
    forms:['Throat and vault','High roost','Split hoard'],
    hint:'A scorched approach guards a sprawling hoard with a sheltered sleeping ledge',
    floor:'gravel',spread:9,resource:'the first tribute',teams:'Ash Vassals|Scale Thieves',
    truth:'The dragon collects ransom for a captive it released years ago.',
    clues:'A receipt bears the prisoner’s signature.|A broken chain is cold under the gold.|A courier met the captive on the road.',
    rooms:[
      ['Scorched Maw','scorch talons cinders'],['Hoard Vault','hoard crown coins'],['Tribute Gallery','chalice coins chest'],
      ['Feeding Pit','ribs tusk skull'],['Sleeping Ledge','scales talons scorch'],['Smoke Flue','fumarole cinders'],
      ['Moulting Chamber','scales rock'],['Trophy Shelf','hornhelm crown skull'],['Coin Spill','coins chalice'],['Sun Shelf','talons scales'],
      ['Goldsmith’s Ransom','crown ingots'],['Claw Marks','talons scorch'],['Bone Crevice','tusk ribs'],['Tribute Cache','hoard chest']
    ]
  },
  spider:{
    name:'Giant spider nest',titles:'The Silk Descent|The Pale Loom',
    forms:['Silk funnel','Brood clusters','Web labyrinth'],
    hint:'Silken trip lines converge at the mother’s web beside a cocoon larder',
    floor:'earth',spread:7,resource:'the silver silk',teams:'Thread Cutters|Silk Priests',
    truth:'The spiders are weaving a map of tunnels that do not yet exist.',
    clues:'A chart marks a gallery through solid rock.|A strand ends in a fresh crack.|A surveyor saw a mapped passage open overnight.',
    rooms:[
      ['Snare Mouth','web silk rock'],['Mother Web','spinner web silk'],['Tripline Passage','silk web'],
      ['Hanging Larder','cocoon silk skull'],['Brood Cradle','silkbag web'],['Moult Heap','carapace silk'],
      ['Spinner Gallery','spinner silk'],['Bone Drop','ribs bones web'],['Silk Pocket','silkbag silk'],['Prey Cache','cocoon web'],
      ['Silk Bridge','silk rock'],['Discarded Shells','carapace web'],['Wrapping Alcove','cocoon silk'],['Snare Gallery','web bones']
    ]
  },
  troll:{
    name:'Troll den',titles:'The Knuckle Caves|Old Gristle',
    forms:['Butcher’s run','Family dens','Raiding trails'],
    hint:'A butcher’s passage leads to a communal hearth with sleeping hollows and refuse pits',
    floor:'earth',spread:6,resource:'the bridge toll',teams:'Bog Brothers|Ferry Folk',
    truth:'The ferryman pays the trolls to keep the bridge closed.',
    clues:'A ledger lists meat as a crossing fee.|A ferry token lies in a soup bone.|A traveller saw the ferryman deliver an ox.',
    rooms:[
      ['Toll Mouth','effigy skull tusk'],['Feasting Cave','stewpot ribs bones'],['Butchery','block ribs tusk'],
      ['Refuse Pit','offal bones skull'],['Hide Bed','pelt straw bones'],['Trophy Alcove','effigy hornhelm'],
      ['Fish Cache','fishrack basket'],['Bone Heap','ribs skull'],['Sleeping Hollow','straw pelt'],['Raider Cache','pelt chest coins'],
      ['Boiling Nook','stewpot bones'],['Knuckle Shrine','effigy tusk'],['Skinning Shelf','block pelt'],['Scrap Heap','offal skull']
    ]
  }
};
export const wildSites=Object.entries(wilderness).map(([id,s])=>[
  id,s.name,['dragon','spider','troll'].includes(id)?'Monster dens':'Natural formations','wild',
  s.titles,s.resource,s.teams,s.truth,s.clues,s.rooms.map(([label])=>label+':Stone Garden').join('|')
]);
