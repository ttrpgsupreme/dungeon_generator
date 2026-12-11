import {installSites} from './sites.js';
import {installStates} from './states.js';
export const THEMES = {
  monastery: {name: 'Forgotten Monastery', material: 'weathered limestone',
    names: ['The Hollow Bell', 'Saints Beneath the Stone', 'The Last Vigil', 'Abbey of the Drowned Sun'],
    rooms: [
      ['Gatehouse','defense',['crate','barrel']], ['Cloister','worship',['pillar','statue']],
      ['Sanctuary','worship',['altar','pillar']], ['Scriptorium','knowledge',['bookshelf','table']],
      ['Refectory','domestic',['table','barrel']], ['Dormitory','domestic',['bed','bed']],
      ['Reliquary','burial',['sarcophagus','statue']], ['Cistern','infrastructure',['wheel','barrel']],
      ['Abbot’s Study','knowledge',['bookshelf','table']], ['Ossuary','burial',['sarcophagus','skull']]],
    truth: 'The abbot sealed a living prisoner beneath the sanctuary to keep the sacred spring flowing.',
    factions: ['The Lantern Vigil','The Pale Choir'], resource: 'the sacred spring'},
  fortress: {name: 'Dwarven Hold', material: 'dressed granite',
    names: ['Karrak Understone','The Iron Threshold','Hold of the Broken Crown','Emberdeep Bastion'],
    rooms: [
      ['Guard Hall','defense',['table','crate']], ['Barracks','domestic',['bed','bed']],
      ['Throne Hall','authority',['throne','pillar']], ['Forge','industry',['forge','anvil']],
      ['Armory','defense',['crate','bookshelf']], ['Great Hall','domestic',['table','barrel']],
      ['Treasury','storage',['chest','chest']], ['Ancestral Vault','burial',['sarcophagus','statue']],
      ['Brewhouse','infrastructure',['barrel','table']], ['Pump Room','infrastructure',['wheel','anvil']]],
    truth: 'The final king sabotaged his own defenses; the vault holds the treaty that explains why.',
    factions: ['The Iron Remnant','The Ashpick Company'], resource: 'the last working furnace'},
  crypt: {name: 'Gothic Necropolis', material: 'pale mortuary stone',
    names: ['The Quiet Below','Necropolis of Seven Bells','The Widow’s Sepulchre','Graves of the Nameless'],
    rooms: [
      ['Mourning Hall','worship',['statue','pillar']], ['Family Vault','burial',['sarcophagus','sarcophagus']],
      ['Embalming Room','industry',['table','barrel']], ['Ossuary','burial',['skull','sarcophagus']],
      ['Chapel','worship',['altar','statue']], ['Gravekeeper’s Room','domestic',['bed','table']],
      ['Memorial Gallery','knowledge',['statue','bookshelf']], ['Sealed Treasury','storage',['chest','crate']],
      ['Bone Well','infrastructure',['wheel','skull']], ['Processional Hall','authority',['pillar','statue']]],
    truth: 'The interred are not rising from a curse; the tomb’s protective rites are keeping something worse asleep.',
    factions: ['The Last Mourners','The Bonebound Court'], resource: 'the funerary flame'},
  cavern: {name: 'Fungal Depths', material: 'eroded bedrock', natural: true,
    names: ['The Breathing Dark','Roots of the World','The Mycelium Crown','Hollows of the Sleeping Giant'],
    rooms: [
      ['Spore Grotto','growth',['fungi','fungi']], ['Root Cathedral','worship',['root','statue']],
      ['Crystal Hollow','resource',['rock','rock']], ['Hunter’s Den','domestic',['bed','skull']],
      ['Underground Pool','infrastructure',['rock','wheel']], ['Fossil Gallery','knowledge',['skull','rock']],
      ['Fungal Nursery','growth',['fungi','root']], ['Smuggler’s Cache','storage',['chest','crate']],
      ['Stone Garden','growth',['rock','fungi']], ['Echo Chamber','authority',['pillar','rock']]],
    truth: 'The colony’s shared dreams are memories of an ancient captive; destroying it would free the captive.',
    factions: ['The Rootspeakers','The Cinder Delvers'], resource: 'the luminous heartroot'}
};
// Append new purposes to preserve template indices in older saved dungeons.
THEMES.monastery.rooms.push(['Kitchen','domestic'],['Pantry','storage'],['Infirmary','domestic'],['Washhouse','infrastructure']);
THEMES.fortress.rooms.push(['Mess Kitchen','domestic'],['Provision Store','storage'],['Infirmary','domestic'],['Workshop','industry']);
THEMES.crypt.rooms.push(['Urn Chamber','burial'],['Offering Room','worship'],['Preparation Room','industry'],['Undercroft','storage']);
THEMES.cavern.rooms.push(['Dripstone Hollow','growth'],['Bat Roost','growth'],['Harvest Camp','domestic'],['Glowcap Grove','growth']);
export const CONDITIONS = {
  abandoned: {name: 'Abandoned', detail: 'Dust lies undisturbed except for a single recent trail.', sensory: 'Old stone and cold air; a faint tapping comes from the walls.', assets: ['rock']},
  flooded: {name: 'Partially flooded', detail: 'A dark tide-mark stains the walls above shallow, cold water.', sensory: 'Water drips in an uneven rhythm. The air tastes of iron.', assets: ['rock']},
  overgrown: {name: 'Fungal overgrowth', detail: 'Pale mushrooms trace the mortar and lean toward every sound.', sensory: 'Sweet rot hangs in the air; distant spores glimmer like embers.', assets: ['fungi','root']},
  ruined: {name: 'Earthquake ruins', detail: 'A cracked lintel hangs over scattered masonry and fallen plaster.', sensory: 'Grit shifts underfoot. Somewhere below, a beam creaks.', assets: ['rock','rock']},
  haunted: {name: 'Haunted', detail: 'Faded marks become briefly legible in the corner of your eye.', sensory: 'A whispered conversation stops as soon as you enter.', assets: ['skull']}
};
Object.assign(THEMES.monastery,{name:'Monastery',group:'Sacred & funerary',profile:'ordered'});
Object.assign(THEMES.fortress,{name:'Fortified stronghold',group:'Military & civic',profile:'keep'});
Object.assign(THEMES.crypt,{name:'Necropolis',group:'Sacred & funerary',profile:'grand'});
Object.assign(THEMES.cavern,{name:'Fungal caverns',group:'Natural formations',profile:'wild'});
installSites(THEMES);
installStates(CONDITIONS);
export const PALETTES = {
  ink: {name:'Black ink',paper:'#faf9f4',floor:'#fffefa',ink:'#181715',faint:'#c8c6bd',water:'#909699',accent:'#45433e'},
  parchment: {name:'Antique parchment', paper:'#d6c39e', floor:'#fbf1d9', ink:'#30281f', faint:'#b9aa8c', water:'#9daead', accent:'#8e5b37'},
  ivory: {name:'Ivory & charcoal', paper:'#dddcd4', floor:'#f4f2e8', ink:'#383c39', faint:'#b1b1a6', water:'#a8bcc2', accent:'#617565'},
  midnight: {name:'Moonlit vellum', paper:'#7c8586', floor:'#d3d8cf', ink:'#26383d', faint:'#9aa8a4', water:'#7c9da5', accent:'#526a7a'}
};
export const ASSET_IDS = ['table','bed','bookshelf','barrel','crate','chest','altar','sarcophagus','statue','pillar','forge','anvil','fungi','root','rock','skull','throne','wheel'];
