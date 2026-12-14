import {rng} from '../core/random.js';
import {catalog,siteFor} from './catalog.js';
export const forms=catalog.forms;

export function formFor(settings,level){
  const explicitKeep=settings.theme==='castle'&&!level&&(settings.floorPlan==='stacked'||settings.keepShape&&settings.keepShape!=='auto')&&(!settings.planForm||settings.planForm==='auto');
  const choices=explicitKeep?forms.castle.filter(([,style])=>style==='keep'||style==='concentric'):forms[settings.theme];
  const [name,style,changes=[]]=siteFor(settings.theme).byLayout.get(settings.planForm)??rng(settings.seed+'/form/'+settings.theme+'/'+level).pick(choices);
  return {name,style,changes};
}
