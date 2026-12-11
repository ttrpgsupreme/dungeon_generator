import {CONDITIONS} from './themes.js';
export const evidence={
  monastery:['The abbot ordered a meal sent below the sanctuary every dawn.','An iron collar lies beside a pipe bearing the seal of the spring.','"When the prisoner held his breath, the fountain stopped."'],
  fortress:['A royal decree orders the gate left open at dusk.','A treaty tube bears the vault seal and both armies’ colours.','"The king traded the hold for safe passage for our children."'],
  crypt:['The burial hymn ends with an order to keep watch below.','Every stone coffin faces inward. Claw marks score the floor between them.','"When we put the dead to rest, something under the floor began to turn."'],
  cavern:['Separate dream journals show the same view through iron bars.','A root torn loose from the rock reveals a manacle cast around it.','"We burned one grove. That night the sleeper lifted a finger."']
};
export function describeRoom(dungeon,room,random){
  const condition=CONDITIONS[dungeon.settings.condition];
  const exit=dungeon.connections.find(c=>c.required&&(c.a===room.id||c.b===room.id));
  const next=dungeon.rooms.find(r=>r.id===(exit.a===room.id?exit.b:exit.a));
  const sign={
    worship:'A line of candle stubs ends at a stone worn smooth by kneeling.',
    domestic:'Someone has folded a red blanket into a neat square and left it on the floor.',
    burial:'Small copper coins lie in pairs among the bones.',
    industry:'Black handprints fan out above a trough of grey ash.',
    knowledge:'Scraps of vellum stir in the draught, each bearing the same signature.',
    defense:'A slit at eye level frames the approach. Fresh boot marks stop beneath it.',
    infrastructure:'A copper pipe ticks twice, shudders, then falls quiet.',
    growth:'A pulse of green light travels from cap to cap.',
    authority:'A single high seat faces a semicircle of scuffed flagstones.',
    resource:'Points of light swim deep inside a seam of crystal.',
    storage:'A few white grains trickle from a split sack.'
  };
  const place={
    'Cell Block':'Iron rings and shallow sleeping ledges repeat along the walls.',
    'Solitary Cell':'A food slot opens inches above the floor.',
    'Exercise Yard':'Parallel tracks mark the circuit of countless footsteps.',
    'Reading Hall':'Rows of sloping desks face a single lectern.',
    'Extraction Face':'Narrow rails end at an exposed vein of ore.',
    'Observatory':'A brass model of the heavens turns beneath a slit in the roof.',
    'Main Sluice':'A great toothed wheel controls the gates below the floor.',
    'Furnace Hall':'A long channel runs from the furnace mouth to the casting pits.',
    'Common Room':'Tables face a counter worn smooth by countless elbows.',
    'Fermentation Hall':'The air around the great vats smells of yeast and fruit.',
    'Ritual Chamber':'The floor bears a circle of interlocking signs.',
    'Cave Mouth':'Daylight catches the mineral bands in the rock.',
    'Great Cavern':'Every sound returns from three directions.',
    'Cistern':'The walls curve around a deep collecting well.',
    'Refectory':'Long benches flank tables scarred by knives.',
    'Kitchen':'An iron pot hangs beside a broad hearth.',
    'Infirmary':'Narrow cots stand within reach of a washbasin.'
  };
  const dry=dungeon.settings.condition==='flooded'&&!dungeon.environment.affectedRoomIds.includes(room.id);
  room.description=`${place[room.purpose]??sign[room.zone]??room.purpose} ${dry?condition.sensory:random.pick([condition.detail,condition.sensory])}`;
  room.discovery=random.pick([
    `A charcoal rubbing shows the outline of room ${next.number}. The passage to it is marked with a thumbprint.`,
    'A worn relief records the original builders’ promise. Its final name has been carefully scraped away.',
    'Fresh tracks cross older dust. Someone returns here often and takes pains to leave no light.',
    'A small offering rests on a clean patch of stone. The inhabitants still observe an older custom.',
    'A map scratched beneath a loose slab hints at a second way through the complex.',
    'A damaged ledger records an exchange of supplies with a rival group. The arrangement may still hold.']);
  const controls=dungeon.environment.controlRoomId===room.id;
  room.feature=controls?{name:'Sluice wheel',action:'Turn the bronze wheel',effect:'Reverse the water level in rooms '+dungeon.environment.affectedRoomIds.map(id=>dungeon.rooms.find(r=>r.id===id).number).join(', ')+'.'}:random.pick([
    {name:'Listening pipe',action:'Lift the leather cap',effect:`Hear every conversation in room ${next.number}. Anyone there can hear you just as clearly.`},
    {name:'Resonant stone',action:'Strike the marked stone',effect:'A signal carries into adjacent chambers. The nearest faction sends a cautious scout.'},
    {name:'Counterweighted niche',action:'Replace the missing weight',effect:'An old cache opens. Removing its contents without a replacement rings a distant bell.'},
    {name:'Old ward',action:'Restore the broken inscription',effect:'The occupants offer safe passage, but insist that a rival’s emblem be removed elsewhere.'},
    {name:'Sealed supply recess',action:'Unbar the recess',effect:'Useful tools are recovered; noise alerts the inhabitants of the closest occupied room.'},
    {name:'Whispering memorial',action:'Speak a name from the wall',effect:'A memory reveals a route to the next level, or a forgotten surface exit on the lowest floor.'}]);
}
