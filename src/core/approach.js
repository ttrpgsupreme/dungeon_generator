import {dragonType} from '../content/dragons.js';
import {inRock} from './premises.js';
import {rng} from './random.js';

// Each approach starts at a real wall opening. Local +x points away from
// the building and local y runs along the facade.
const grounds={
  monastery:['garden','Cloister garden walk'],temple:['garden','Pilgrim garden'],
  palace:['garden','Formal garden'],library:['garden','Scholars’ walk'],
  tower:['terrace','Circular stair court'],alchemy:['terrace','Stone landing'],
  crypt:['graves','Burial ground'],catacomb:['graves','Graveyard path'],
  mine:['rail','Ore tramway'],foundry:['rail','Freight tramway'],
  inn:['goods','Coach yard'],
  glacier:['scree','Frozen moraine'],basalt:['scree','Cinder slope'],tide:['water','Surf channel'],
  wolf:['scree','Scent trail'],kobold:['rail','Salvage tramway'],basilisk:['scree','Statue-lined ledge'],ghoul:['graves','Disturbed graves'],
  dragon:['scree','Scorched ledge'],spider:['scree','Silk-lined trail'],troll:['scree','Trampled trail'],
  caves:['scree','Limestone trail'],cavern:['scree','Spore-covered trail'],
  cult:['scree','Overgrown trail'],
  sewer:['water','Drainage channel'],castle:['road','Gate road'],
  watch:['road','Patrol road'],prison:['road','Prison approach'],fortress:['road','Stone causeway']
};
export function approachPlan(d,e){
  const [a,b]=e.opening;
  const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
  const level=d.levels[e.level];
  const [u,v]=e.path.at(-1)??[x-.5,y-.5];
  const dx=Math.sign(x-u-.5),dy=Math.sign(y-v-.5);
  const depth=Math.max(0,dx<0?x:dx>0?level.width-x:dy<0?y:dy>0?level.height-y:0);
  const main=e.id==='entrance-0';
  let [kind,name]=grounds[d.settings.theme]??['road','Approach'];
  if(d.settings.theme==='dragon')name={water:'Lake shore',fire:'Scorched ledge',frost:'Ice shelf',earth:'Quartz pass',storm:'Windswept ridge'}[dragonType(d.settings)];
  if(main&&level.coast)name=level.coast==='coast'?'Fishing Wharf':'Beach Road';
  if(inRock(d.settings,e.level)){
    kind='tunnel';
    name=main?({inn:'Cavern road',temple:'Rock-cut sanctuary',cellars:'Cellar descent',hideout:'Concealed tunnel'}[d.settings.theme]):'Rock passage';
  }else if(d.settings.theme==='inn'&&d.settings.innSetting==='mountains'){
    kind='scree';name='Mountain pass';
  }
  if(!main&&['terrace','garden','goods','rail'].includes(kind)){
    [kind,name]=e.id==='entrance-1'?['goods','Service yard']:['road','Side path'];
  }
  const random=rng(d.seed+'/outside/'+e.id);
  const bend=(kind==='scree'||!main?1.25:.32)*(random()-.5)*2;
  const path=Array.from({length:depth+1},(_,i)=>[i,bend*(i/Math.max(1,depth))**2]);
  const grassy=kind==='scree'&&['caves','cavern','wolf','troll','spider'].includes(d.settings.theme)&&
    rng(d.seed+'/clearing/'+e.id)()<(main?.64:.38);
  if(grassy)name='Grassy woodland clearing';
  return {kind,name,x,y,dx,dy,depth,path,main,grassy};
}
