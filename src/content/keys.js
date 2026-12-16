import {musterKind} from './landmarks.js';
import items from './data/items.json' with {type:'json'};
import {itemName} from './item-names.js';
import {CONDITIONS} from './themes.js';
import {describeWonder} from './spire.js';
const {scenes,discoveries}=items;

function position(room,a){
  const dx=a.x-room.cx-.5,dy=a.y-room.cy-.5;
  if(Math.max(Math.abs(dx),Math.abs(dy))<1.5)return 'near the centre';
  return 'on the '+(Math.abs(dx)>Math.abs(dy)?dx>0?'east':'west':dy>0?'south':'north')+' side';
}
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
  const yard=['Inner Bailey','Training Yard','Muster Yard'].includes(room.purpose);
  const lead=room.purpose==='Muster Yard'?(musterKind(d.seed,room.id)==='range'
    ?'Three painted straw targets stand between the fort pennants. '
    :'An empty gallows overlooks the yard from a weathered timber platform. '):room.purpose==='Training Yard'?'Hoofprints run along both sides of a timber rail hung with pennants. ':yard?'Worn tracks cross the open ground between the buildings. ':opening;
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
