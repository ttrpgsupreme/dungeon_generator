import {rng} from '../core/random.js';

// A form changes the routes between particular uses as well as the building
// envelope. Each change is [role, parent role, preferred sides] in the
// programme order from purpose.js. Do not depend on a future room.
import {wilderness} from './wilderness.js';
export const forms={
  settlement:[['Market borough','market'],['High street','street'],['Hillside terraces','terrace']],
  ...Object.fromEntries(Object.entries(wilderness).map(([id,site])=>[id,
    site.forms.map((title,i)=>[title,[id==='basalt'?'fracture':'branch',site.floor==='earth'?'cluster':'terrace','braid'][i]])])),
  monastery:[
    ['Cloister garth','court',[[5,3,'W'],[6,4,'W'],[7,1,'N'],[8,7,'W'],[12,4,'E']]],
    ['Infirmary court','split',[[5,3,'E'],[6,4,'E'],[9,5,'S'],[12,4,'N'],[13,12,'E'],[10,6,'N']]],
    ['Hillside abbey','terrace',[[5,3,'E'],[6,4,'E'],[7,1,'E'],[8,7,'E'],[9,5,'E'],[12,6,'E'],[13,12,'N']]]
  ],
  palace:[
    ['Garden court','court',[[4,3,'E'],[5,4,'S'],[6,3,'W'],[7,0,'S']]],
    ['State apartments','axis',[[2,1,'E'],[4,2,'E'],[5,4,'N'],[6,2,'N'],[8,2,'S'],[9,8,'W']]],
    ['Twin pavilions','split',[[2,1,'N'],[3,1,'E'],[4,3,'S'],[6,2,'N'],[8,2,'W'],[10,4,'S'],[13,3,'E']]]
  ],
  inn:[
    ['Coaching yard','court',[[3,1,'E'],[6,3,'N'],[9,0,'S'],[4,2,'E'],[7,6,'W']]],
    ['Roadside longhouse','terrace',[[2,1,'E'],[3,1,'N'],[6,3,'E'],[7,6,'E'],[9,0,'S'],[12,3,'W']]],
    ['Cellar inn','cluster',[[2,1,'N'],[3,1,'S'],[4,2,'N'],[6,3,'S'],[9,0,'N'],[11,4,'W'],[12,6,'E']]]
  ],
  fortress:[
    ['Axial citadel','axis',[[2,5,'N'],[3,5,'S'],[6,1,'E'],[9,3,'E']]],
    ['Shaft halls','fan',[[1,5,'N'],[2,5,'E'],[3,5,'S'],[4,2,'N'],[6,1,'N'],[9,3,'W']]],
    ['Deep vaults','branch',[[1,5,'S'],[2,0,'N'],[3,5,'E'],[6,1,'E'],[8,6,'E'],[9,2,'E']]]
  ],
  temple:[
    ['Processional axis','axis',[[3,0,'N'],[6,1,'E'],[5,1,'N'],[8,2,'S']]],
    ['Transept chapels','fan',[[3,2,'N'],[4,2,'S'],[5,3,'N'],[6,1,'E'],[8,4,'S']]],
    ['Pilgrim court','court',[[3,2,'S'],[4,0,'N'],[5,1,'S'],[6,1,'E'],[8,2,'N'],[11,8,'W']]]
  ],
  crypt:[
    ['Tomb street','axis',[[3,1,'E'],[5,2,'N'],[6,2,'S'],[9,3,'E'],[10,6,'E']]],
    ['Burial mounds','cluster',[[3,2,'N'],[5,2,'S'],[6,1,'E'],[7,5,'S'],[9,3,'N'],[10,6,'E']]],
    ['Chapel precinct','court',[[1,2,'N'],[3,1,'E'],[5,2,'E'],[6,1,'W'],[8,0,'S']]]
  ],
  cult:[
    ['Hidden aisle','axis',[[1,2,'E'],[3,1,'E'],[4,3,'E'],[6,4,'N']]],
    ['Initiation circuit','court',[[1,2,'N'],[3,1,'W'],[4,1,'E'],[6,4,'S'],[7,2,'S']]],
    ['Buried sanctuary','branch',[[1,2,'S'],[3,1,'S'],[4,1,'E'],[5,2,'N'],[6,3,'W'],[7,5,'E']]]
  ],
  catacomb:[
    ['Niche galleries','comb',[[6,2,'E'],[8,6,'E'],[11,8,'N'],[13,1,'N']]],
    ['Family chambers','cluster',[[3,1,'S'],[4,2,'N'],[5,3,'S'],[6,2,'N'],[8,4,'N'],[11,4,'E']]],
    ['Lower labyrinth','branch',[[2,1,'S'],[3,2,'E'],[4,2,'W'],[6,3,'S'],[8,6,'E'],[9,1,'N']]]
  ],
  prison:[
    ['Inspection wings','fan',[[1,5,'S'],[3,5,'N'],[4,2,'E'],[6,3,'N'],[7,1,'S'],[9,3,'E']]],
    ['Parallel cell blocks','comb',[[1,5,'N'],[3,0,'S'],[4,2,'N'],[6,2,'S'],[7,5,'S'],[8,7,'S']]],
    ['Exercise court','court',[[1,2,'S'],[3,5,'S'],[4,2,'N'],[6,1,'E'],[7,3,'W'],[8,3,'S']]]
  ],
  library:[
    ['Reading rotunda','fan',[[4,1,'S'],[5,3,'N'],[9,4,'S'],[10,2,'S']]],
    ['Stack galleries','comb',[[4,2,'S'],[5,3,'E'],[7,0,'N'],[8,7,'N'],[10,6,'S']]],
    ['Scholars’ court','court',[[2,1,'N'],[3,1,'E'],[4,3,'N'],[6,2,'W'],[9,1,'S'],[10,4,'E']]]
  ],
  foundry:[
    ['Casting line','axis',[[5,3,'N'],[6,3,'E'],[12,5,'E']]],
    ['Millrace','terrace',[[2,1,'S'],[3,2,'E'],[4,1,'E'],[5,3,'E'],[6,2,'W'],[12,5,'E']]],
    ['Furnace yard','cluster',[[2,1,'N'],[3,2,'N'],[4,1,'S'],[5,3,'W'],[7,2,'E'],[8,0,'S']]]
  ],
  brewery:[
    ['Maltings range','terrace',[[3,0,'N'],[4,1,'N'],[5,2,'N'],[9,4,'E']]],
    ['Brewhouse court','court',[[2,1,'N'],[6,2,'W'],[4,1,'E'],[5,2,'E'],[9,4,'S']]],
    ['Cellar branches','branch',[[2,1,'S'],[4,1,'N'],[6,2,'E'],[7,1,'E'],[8,7,'E'],[13,6,'S']]]
  ],
  alchemy:[
    ['Furnace hall','fan',[[3,1,'N'],[4,1,'S'],[6,5,'E'],[7,2,'N'],[9,4,'S']]],
    ['Isolation wings','split',[[3,2,'N'],[4,2,'S'],[5,1,'N'],[8,4,'S'],[9,4,'E'],[13,9,'S']]],
    ['Apothecary court','court',[[1,2,'N'],[3,2,'E'],[4,2,'S'],[5,1,'W'],[6,1,'E'],[7,5,'N']]]
  ],
  mine:[
    ['Haulage drift','axis',[[4,1,'E'],[10,4,'E'],[13,1,'N']]],
    ['Crosscut workings','comb',[[4,2,'S'],[7,3,'S'],[10,1,'S'],[13,1,'N']]],
    ['Vein following','branch',[[2,3,'N'],[1,2,'E'],[4,1,'N'],[5,3,'S'],[10,1,'E'],[13,10,'S']]]
  ],
  sewer:[
    ['Interceptor','comb',[[3,1,'S'],[4,2,'S'],[6,4,'S'],[7,3,'S'],[12,5,'S']]],
    ['Drain confluence','fan',[[3,1,'N'],[4,1,'S'],[5,1,'E'],[6,4,'S'],[7,3,'N'],[12,5,'E']]],
    ['Overflow bypass','branch',[[1,2,'S'],[3,2,'E'],[4,0,'N'],[5,1,'E'],[7,3,'EN'],[12,5,'E']]]
  ],
  hideout:[
    ['Dockside caches','terrace',[[1,2,'E'],[4,1,'E'],[5,4,'E'],[8,1,'N']]],
    ['Split refuge','split',[[1,2,'N'],[3,2,'S'],[5,4,'N'],[8,1,'W'],[9,3,'S']]],
    ['Hollow complex','branch',[[1,2,'S'],[3,2,'N'],[4,1,'S'],[5,4,'W'],[8,1,'E'],[12,4,'E']]]
  ],
  tower:[['Solitary spire','drum'],['Bridge of wonders','bridge'],['Twin wings','twin']],
  caves:[['Stream branches','branch'],['Fracture network','fracture'],['Braided passages','braid']],
  cavern:[['Flooded shelves','terrace'],['Root colonies','cluster'],['Old quarry beds','fracture']],
  castle:[['Ridge keep','ridge'],['Gate bailey','bailey'],['Twin wards','wards'],['Great keep','keep'],['Concentric castle','concentric']],
  watch:[['Road station','ridge'],['Muster green','bailey'],['Patrol compounds','wards']]
};

export function formFor(settings,level){
  const explicitKeep=settings.theme==='castle'&&!level&&(settings.floorPlan==='stacked'||settings.keepShape&&settings.keepShape!=='auto')&&(!settings.planForm||settings.planForm==='auto');
  const choices=explicitKeep?forms.castle.filter(([,style])=>style==='keep'||style==='concentric'):forms[settings.theme];
  const [name,style,changes=[]]=choices.find(([name])=>name===settings.planForm)??rng(settings.seed+'/form/'+settings.theme+'/'+level).pick(choices);
  return {name,style,changes};
}
