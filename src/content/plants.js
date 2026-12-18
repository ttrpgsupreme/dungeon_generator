// Library sizes in feet. Outdoor plants have their own layer, independent of rooms.
const species={
  Trees:[
    ['fieldoak','Field oak',17.5],['silverbirch','Silver birch',12.5],['copperbeech','Copper beech',20],
    ['goldenmaple','Autumn maple',16.25],['appletree','Apple tree',10],['pinkcherry','Cherry blossom',12.5],
    ['bluefir','Blue fir',15],['blackpine','Black pine',12.5],['snowpine','Snow-laden pine',15]
  ],
  'Dead wood':[
    ['deadoak','Dead oak',15],['snag','Lightning-struck tree',10],['oldstump','Mossy stump',6.25]
  ],
  Shrubs:[
    ['hazelbush','Hazel bush',7.5],['bramble','Blackberry bramble',6.25],['rosebush','Wild roses',7.5],
    ['gorsebush','Flowering gorse',6.25],['juniper','Juniper bush',7.5],['drythorn','Dead thorn bush',6.25]
  ]
};
export const plants=Object.fromEntries(Object.entries(species).flatMap(([section,rows])=>
  rows.map(([type,label,size])=>[type,[label,size,size,'Outdoor',section]])));
export const isPlant=type=>Object.hasOwn(plants,type);
export const alive=type=>isPlant(type)&&plants[type][4]!=='Dead wood'&&type!=='drythorn';
export const plantRoomId=level=>'@vegetation/'+level;
