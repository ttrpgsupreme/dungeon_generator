import {rng} from '../core/random.js';
import {trades,peoples,landscapes,householdSizes,centres,scaleOf} from '../content/settlement.js';
import {residentRoster,lineageSummary} from './residents.js';

export const fields={
  population:'Estimated population',prosperity:'Prosperity',government:'Government',
  secondary:'Secondary industry',faith:'Local faith',security:'Security',
  corruption:'Corruption',problem:'Current problem'
};
const issues={
  farm:['A blight has reached the winter grain stores.','Two families claim the same grazing rights.'],
  mining:['Miners are disappearing from the night shift.','The last three ore shipments arrived underweight.'],
  market:['A caravan has arrived with two sets of customs seals.','Merchants are refusing the local coinage.'],
  timber:['The sawyers have lost access to the oldest groves.','A logjam has cut off timber deliveries.'],
  pilgrim:['Pilgrims report a second shrine collecting the same offerings.','A missing relic threatens the annual procession.']
};

export function namedResidents(d){
  return residentRoster(d).length;
}
export function profileFor(d,revision=0){
  const s=d.settings;
  const roll=field=>rng(d.seed+'/world/'+field+'/'+revision);
  const pick=(field,values)=>roll(field).pick(values);
  const secondary=Object.keys(trades).filter(t=>t!==s.trade);
  const local={forest:'timber',mountains:'mining',fields:'farm',caves:'mining'}[s.landscape];
  if(local&&local!==s.trade)secondary.push(local,local);
  const prosperity=pick('prosperity',['Struggling','Modest','Comfortable','Prosperous']);
  const density=s.familySize==='large'?6:s.familySize==='small'?3:4;
  return {
    population:Math.max(namedResidents(d),Math.round(s.rooms*density*roll('population').int(2,4))),
    prosperity,government:pick('government',['Council of elders','Elected reeve','Hereditary steward',s.trade==='pilgrim'?'Temple council':'Guild council']),
    secondary:trades[pick('secondary',secondary)],
    faith:pick('faith',['Ancestor worship','The river saints','The hearth keepers','The sun temple','Local spirits']),
    security:pick('security',d.levels[0].enclosure==='curtain'?['Town guard','Standing garrison']:['Volunteer watch','Town guard','Household levies']),
    corruption:pick('corruption',['Low','Occasional bribery','Entrenched patronage']),
    problem:pick('problem',issues[s.trade]??issues.market)
  };
}

export function updateProfile(d,edits={},reroll=false){
  if(d.settings.theme!=='settlement')throw Error('Profiles require a settlement.');
  const old=d.world.profile;
  const revision=(old?.revision??0)+(reroll?1:0);
  const generated=old&&!reroll?old.generated:profileFor(d,revision);
  const overrides={...old?.overrides};
  for(const key of Object.keys(fields)){
    if(!Object.hasOwn(edits,key))continue;
    const value=String(edits[key]).trim();
    if(!value){delete overrides[key];continue;}
    const next=key==='population'?Number(value):value;
    if(!validField(key,next)||key==='population'&&next<namedResidents(d))
      throw Error('Check '+fields[key]+'. Population must cover the named residents.');
    // Form submissions include every visible value, even during a reroll.
    if(next===(old?.generated??generated)[key]&&!Object.hasOwn(overrides,key))continue;
    overrides[key]=next;
  }
  d.world.profile={revision,generated,overrides};
  d.settings.generationMode='profile';
}
export function validField(k,v){
  return k==='population'?Number.isSafeInteger(v)&&v>0&&v<=10000000:
    typeof v==='string'&&v.trim().length>0&&v.length<=300;
}
export function profileRows(d){
  const {generated,overrides}=d.world.profile;
  const s=d.settings;
  const roster=residentRoster(d);
  const plots=d.rooms.filter(r=>!r.level&&!r.siteTheme);
  const centre=plots.find(r=>Object.values(centres).includes(r.purpose));
  const herd=plots.find(r=>r.herd);
  const result={'Settlement':scaleOf(s.rooms),'Environment':landscapes[s.landscape],'Primary industry':trades[s.trade],
    'Residents':peoples[s.people],'Named residents':roster.length,'Recorded ancestry':lineageSummary(roster)||'No named residents',
    'Households':d.households?.length??0,'Household size':householdSizes[s.familySize]??householdSizes.auto};
  if(centre)result['Village centre']=centre.purpose;
  if(herd)result.Livestock=herd.herd;
  const age=/^(\d+) years ago/.exec(d.history[0]?.era);
  if(age)result['Age']=age[1]+' years';
  for(const [key,label] of Object.entries(fields))result[label]=overrides[key]??generated[key];
  return result;
}
