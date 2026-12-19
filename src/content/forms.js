import {rng} from '../core/random.js';
import {catalog,siteFor} from './catalog.js';
export const forms=catalog.forms;

export function formFor(settings,level){
  const explicitKeep=settings.theme==='castle'&&!level&&(settings.floorPlan==='stacked'||settings.keepShape&&settings.keepShape!=='auto')&&(!settings.planForm||settings.planForm==='auto');
  const choices=explicitKeep?forms.castle.filter(([,style])=>style==='keep'||style==='concentric'):forms[settings.theme];
  const [name,style,changes=[]]=siteFor(settings.theme).byLayout.get(settings.planForm)??rng(settings.seed+'/form/'+settings.theme+'/'+level).pick(choices);
  return {name,style,changes};
}

const layoutNotes={
  assembly:'Rows of public seats face a speaking desk. Council members meet in a side chamber beside the mayor’s office.',
  assize:'A deep hearing hall separates the public lobby from the magistrate’s office, jury and witness rooms.',
  mayoral:'A smaller public hall and council room share the house with the mayor’s private quarters.',
  song:'A broad music hall opens onto a second taproom, with space for musicians and supper tables.',
  caravan:'A trading yard with wagons, canvas stalls and an independent stable range.',
  hearth:'A narrow lodge with a long fireside hall, washroom and sheltered guest wing.',
  dice:'A public dining hall leads to gaming tables, private meetings and a strongbox.',
  estate:'Long projecting wings enclose a formal entrance court as the estate grows.',
  ballroom:'A broad central ballroom leads from reception to the banquet rooms.',
  sun:'A circular hall forms the centre of a cluster of chapels with a rounded sanctuary.',
  cliff:'A sanctuary cut along one side of a ridge, with a long service wing.',
  pools:'Baths and courtyard wings flank a ceremonial water axis.',
  axis:'A main route leads from the entrance to the principal rooms, with side rooms along the way.',
  fan:'Several wings branch from a common hall, giving visitors an early choice of routes.',
  comb:'Repeated side chambers open off a long central passage.',
  split:'Two wings separate related groups of rooms on opposite sides of the main route.',
  court:'Rooms gather around a central space with short routes between wings.',
  terrace:'Offsets groups of rooms in steps along a slope.',
  branch:'Longer branches lead away from the entrance into smaller side chambers.',
  cluster:'Tight groups of rooms are separated by longer connecting runs.',
  fracture:'Chambers follow a long, narrow break in the rock with little sideways drift.',
  braid:'Neighbouring runs weave back together into a compact network.',
  ridge:'A long, narrow compound with buildings spread along the ridge.',
  bailey:'Buildings face a shared open yard between the gate and the main block.',
  wards:'Groups buildings into separate courts with a deeper route through the compound.',
  keep:'A large stone keep groups several rooms around a shared gallery.',
  concentric:'An inner defensive wall separates the keep from the outer yard.',
  market:'Streets converge on the village landmark surrounded by irregular blocks.',
  street:'Shops and homes follow a long main road through the village centre.',
  drum:'All three floors share one round tower and a central stair.',
  bridge:'Larger towers extend an eastern hall that can bridge a river.',
  twin:'Larger towers grow wings to the north and south of the main stair.',
  merchant:'Long storage bays extend back from the receiving rooms.',
  parallel:'Two rows of vaults share a service passage.',
  household:'A compact cellar groups domestic stores around a short passage.',
  hall:'A long roadside building links the common room to service rooms without a coach yard.',
  post:'A compact posting yard with short connections to the surrounding rooms.'
};

export function layoutHint(theme,title){
  if(title==='auto')return 'The seed chooses a layout. Keep the seed to repeat that choice.';
  const style=forms[theme].find(([name])=>name===title)?.[1];
  if(theme==='settlement'&&style==='terrace')return 'Long rows of plots step across the hillside, following the contour of the slope.';
  if(theme==='inn'&&style==='court')return 'A coach passage opens into a broad yard surrounded by guest and service rooms.';
  if(theme==='monastery'&&style==='court')return 'Covered walks connect the gatehouse, sanctuary and living quarters around a cloister.';
  return layoutNotes[style];
}
