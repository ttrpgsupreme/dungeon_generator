import {siteFor} from './catalog.js';
export const livestock={auto:'Local livestock',cattle:'Cattle',sheep:'Sheep',goats:'Goats',horses:'Horses',pigs:'Pigs','giant beetles':'Giant beetles'};
const {rooms,town}=siteFor('settlement');
export const {landscapes,trades,peoples,sizes,specialties,hallmarks}=town;
export const plots=Object.fromEntries(rooms.map(({name,base,plot})=>[name,[base,plot.owner,plot.description]]));
export const outdoors=new Set(rooms.filter(r=>r.plot.outdoors).map(r=>r.name));
export function scaleOf(n){return n<12?'Hamlet':n<24?'Village':n<44?'Town':'Small city';}
export const barriers=n=>n<12?'open':n<32?'palisade':'curtain';
