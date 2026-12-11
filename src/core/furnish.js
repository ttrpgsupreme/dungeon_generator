import {THEMES,CONDITIONS} from '../content/themes.js';
import {key,neighbors} from './random.js';

// Each recipe has a focal piece, repeated working groups, and wall storage.
// A group is accepted in full or retried elsewhere. Coordinates are local
// to an aisle running from the approach (+y) to the far end (-y).
const recipes={
  'Cell Block':['drain','cells','basin stool'],
  'Solitary Cell':['bedroll','cells','basin'],
  'Exercise Yard':['well','yard','bench drain'],
  'Extraction Face':['crystal','mining','rope basket workbench'],
  'Ore Sorting Floor':['workbench','mining','basket ingots crate'],
  'Reading Hall':['lectern','writing','bookshelf bookshelf scrolls'],
  'Closed Stacks':['bookshelf','library','scrolls lectern'],
  Observatory:['orrery','observation','desk map crystal'],
  'Summoning Circle':['sigil','ritual','candles scrolls'],
  'Ritual Chamber':['sigil','ritual','altar candles'],
  'Main Sluice':['pump','plumbing','drain drain wheel'],
  'Settling Tank':['vat','washing','drain reeds'],
  'Beacon Chamber':['brazier','signals','coals bell map'],
  'Common Room':['counter','dining','cask hearth jars'],
  'Cargo Cavern':['crate','stores','rope cask chest'],
  'Fermentation Hall':['vat','brew','cask barrel sacks'],
  'Furnace Hall':['forge','smith','ingots coals workbench'],
  'Cave Mouth':['rock','stones','reeds rock'],
  Gatehouse:['counter','watch','rack shields locker brazier'],
  'Guard Hall':['counter','watch','shields rack locker brazier'],
  Cloister:['font','colonnade','statue bench bell'],
  Sanctuary:['altar','worship','lectern font candles shrine'],
  Chapel:['altar','worship','candles lectern shrine'],
  Scriptorium:['lectern','writing','bookshelf scrolls bookshelf'],
  Refectory:['hearth','dining','cask jars counter'],
  'Great Hall':['brazier','dining','statue cask shields'],
  Dormitory:['locker','sleep','chest basin locker'],
  Barracks:['rack','sleep','locker shields chest'],
  Reliquary:['shrine','relics','candles chest niches'],
  Cistern:['well','plumbing','drain basin jars'],
  Washhouse:['basin','washing','drain pump bench'],
  "Abbot’s Study":['desk','library','scrolls map chest chair'],
  Ossuary:['niches','remains','urn bones skull niches'],
  Kitchen:['hearth','cooking','sacks jars barrel counter'],
  'Mess Kitchen':['hearth','cooking','sacks jars cask counter'],
  Pantry:['counter','stores','basket jars sacks'],
  'Provision Store':['locker','stores','cask sacks crate'],
  Infirmary:['basin','medical','jars locker desk'],
  'Throne Hall':['throne','colonnade','brazier statue shields'],
  Forge:['forge','smith','coals ingots rack workbench'],
  Workshop:['workbench','craft','rack ingots locker'],
  Armory:['locker','equipment','chest workbench shields'],
  Treasury:['chest','treasure','locker crate coins'],
  'Sealed Treasury':['chest','treasure','statue urn coins'],
  'Ancestral Vault':['statue','burials','shields candles urn'],
  Brewhouse:['vat','brew','sacks pump cask'],
  'Pump Room':['pump','plumbing','drain workbench barrel'],
  'Mourning Hall':['bier','worship','font candles statue'],
  'Family Vault':['shrine','burials','urn statue candles'],
  'Embalming Room':['basin','embalm','drain jars workbench'],
  'Preparation Room':['counter','embalm','jars drain basin'],
  "Gravekeeper’s Room":['bed','writing','locker chest hearth'],
  'Memorial Gallery':['statue','memorial','niches candles urn'],
  'Bone Well':['well','remains','bones skull niches'],
  'Processional Hall':['statue','colonnade','brazier niches'],
  'Urn Chamber':['niches','urns','candles shrine'],
  'Offering Room':['altar','relics','coins candles urn'],
  Undercroft:['crate','stores','rope barrel jars'],
  'Spore Grotto':['caps','growth','root fungi'],
  'Root Cathedral':['root','roots','caps stalagmite'],
  'Crystal Hollow':['crystal','crystals','geode rock'],
  "Hunter’s Den":['firepit','camp','bones basket rope'],
  'Underground Pool':['reeds','shore','stalagmite rock'],
  'Fossil Gallery':['fossil','fossils','bones rock'],
  'Fungal Nursery':['caps','growth','basket fungi'],
  "Smuggler’s Cache":['chest','stores','rope coins sacks'],
  'Stone Garden':['stalagmite','stones','rock geode'],
  'Echo Chamber':['stalagmite','stones','crystal rock'],
  'Dripstone Hollow':['stalagmite','shore','reeds rock'],
  'Bat Roost':['nest','roots','bones skull'],
  'Harvest Camp':['firepit','camp','basket sacks caps'],
  'Glowcap Grove':['caps','growth','fungi root']
};
const groups={
  cells:'bedroll basin',yard:'bench',mining:'orecart rock',observation:'crystal scrolls',ritual:'candles',signals:'coals',
  watch:'desk chair',writing:'desk chair',library:'bookshelf',sleep:'bed chest',
  dining:'banquet bench bench',worship:'pew',colonnade:'pillar',relics:'chest candles',
  plumbing:'pump drain',washing:'vat basin',remains:'niches bones',cooking:'workbench cauldron',
  stores:'crate sacks barrel',medical:'cot stool',smith:'anvil basin',craft:'workbench stool',
  equipment:'rack',treasure:'chest coins',burials:'sarcophagus urn',brew:'vat cask',
  embalm:'slab jars',memorial:'statue candles',urns:'urn urn',
  growth:'fungi caps fungi',roots:'root fungi',crystals:'crystal geode',camp:'bedroll basket',
  shore:'reeds rock',fossils:'fossil bones',stones:'stalagmite rock'
};
const arranged=new Set(['cells','yard','ritual','sleep','medical','burials','colonnade','worship','memorial','writing','dining','equipment','library','urns']);
const wide=new Set(['banquet','bench','pew','bookshelf','workbench','rack','niches','locker','desk','counter','altar']);
const tall=new Set(['bed','cot','sarcophagus','slab','bedroll','bier']);
const loose=new Set(['bones','fungi','root','fossil','crystal','rock','geode','reeds','stalagmite','caps','nest']);
const small=new Set(['stool','candles','coins','jars','skull','bones','urn','basket','scrolls','chair','drain']);

export function furnishRoom(d,r,random){
  const purpose=THEMES[d.settings.theme].rooms[r.templateIndex][3]??r.purpose;
  const state=CONDITIONS[d.settings.condition];
  const [focus,pattern,extra]=recipes[r.purpose]??recipes[purpose];
  const cells=new Set(r.cells.map(p=>key(...p)));
  const reserved=new Set([key(r.cx,r.cy)]);
  const paths=d.entrances.filter(e=>e.roomId===r.id).map(e=>e.path);
  for(const c of d.connections)if(c.path&&(c.a===r.id||c.b===r.id))paths.push(c.path);
  let approach;
  for(const path of paths)for(const p of path){
    if(!cells.has(key(...p)))continue;
    reserved.add(key(...p));
    if(!approach&&neighbors(...p).some(q=>!cells.has(key(...q))))approach=p;
  }
  const dx=(approach?.[0]??r.cx)-r.cx,dy=(approach?.[1]??r.cy)-r.cy;
  // Choose the primary axis of long rooms. In ceremonial spaces prefer
  // the side opposite the approach so the focal point faces arriving visitors.
  const horizontal=arranged.has(pattern)&&Math.abs(r.w-r.h)>=4?r.w>r.h:Math.abs(dx)>Math.abs(dy);
  const turns=horizontal?(dx>0?3:1):(dy<0?2:0);
  const point=(u,v)=>[r.cx+[u,-v,-u,v][turns],r.cy+[v,u,-v,-u][turns]];
  const a=((horizontal?r.h:r.w)-1)/2,b=((horizontal?r.w:r.h)-1)/2;
  const sites=[];
  for(let v=-b;v<=b;v++)for(let u=-a;u<=a;u++){
    const p=point(u,v),id=key(...p);
    if(!cells.has(id)||reserved.has(id))continue;
    const wall=neighbors(...p).some(q=>!cells.has(key(...q)));
    sites.push({u,v,wall,jitter:random()});
  }
  const occupied=new Set(reserved);
  r.assets=[];
  const amount=({stripped:.32,burned:.62,collapsed:.65,abandoned:.8,maintained:1.15,camp:1.2})[d.settings.condition]??1;
  const max=Math.min(45,Math.max(4,Math.round(r.cells.length*(.085+(r.density??d.settings.density)*.00165)*amount)));
  const pool=purpose==='Underground Pool';
  const group=groups[pattern].split(' ');
  const side=random()<.5?-1:1;
  function place(types,x,y,mode,sign=1){
    if(r.assets.length+types.length>max)return false;
    const ranked=sites.map(site=>{
      const {u,v,wall,jitter}=site;
      let score=Math.abs(u-x)+Math.abs(v-y)+jitter*.45;
      if(mode==='wall'&&!wall)score+=5;
      if(mode==='row')score+=Math.abs(u-x)*1.8;
      if(mode==='row'&&u*sign<=0)score+=8;
      if(mode!=='wall'&&wall)score+=4;
      if(mode==='row'&&u===0)score+=12;
      return {u,v,score};
    }).sort((l,h)=>l.score-h.score);
    for(const {u,v} of ranked){
      const pending=[],taken=new Set();
      let valid=true;
      for(const [i,type] of types.entries()){
        const axis=mode==='wall'&&Math.abs(u)/a>Math.abs(v)/b;
        let x=u,y=v;
        if(i){
          if(['dining','writing','watch','craft'].includes(pattern)){y+=i===1?1:-1;}
          else if(['cooking','inventory'].includes(pattern))y++;
          else if(['relics','memorial'].includes(pattern))y++;
          else if(pattern==='sleep'||pattern==='medical'||pattern==='burials'){x-=sign;}
          else if(pattern==='urns'){if(i===1)x-=sign;else y++;}
          else if(i===1)x-=sign;else y++;
        }
        const length=wide.has(type)||tall.has(type)?2:1;
        const across=axis?tall.has(type):wide.has(type);
        const tiles=[];
        for(let k=0;k<length;k++){
          const tx=x+(across?k:0),ty=y+(across?0:k);
          if(mode==='row'&&a>=3&&tx===0){valid=false;break;}
          const id=key(...point(tx,ty));
          if(!cells.has(id)||occupied.has(id)||taken.has(id)||(pool&&Math.hypot(tx/a,ty/b)<.8)){valid=false;break;}
          taken.add(id);tiles.push(point(tx,ty));
        }
        if(!valid)break;
        const [px,py]=tiles[0],last=tiles.at(-1);
        const facing=axis?(u<0?270:90):mode==='wall'&&v>0?180:0;
        const inside=tiles.every(tile=>neighbors(...tile).every(p=>cells.has(key(...p))));
        pending.push({type,x:(px+last[0]+1)/2,y:(py+last[1]+1)/2,
          rotation:loose.has(type)?random.int(0,359):(turns*90+facing)%360,
          scale:small.has(type)?.56:inside&&length===1?.76:.64,span:length,vertical:tall.has(type),variant:random.int(0,2)});
      }
      if(!valid)continue;
      for(const id of taken)occupied.add(id);
      for(const asset of pending)r.assets.push({...asset,id:r.id+'-asset-'+r.assets.length});
      return true;
    }
    return false;
  }
  // Centre an even-width object on the best available pair of tiles.
  const focalX=wide.has(focus)?-1:0;
  if(d.environment.controlRoomId===r.id)place(['wheel'],a,-b,'wall');
  const inset=loose.has(focus)||['hearth','forge','locker','niches','rack','counter'].includes(focus)?0:Math.max(1,Math.round(b*.3));
  const focusY=['sigil','orrery','brazier'].includes(focus)?-1:-b+inset;
  if(!place([focus],focalX,focusY,inset?'focus':'wall')){
    const fallback={altar:'shrine',desk:'lectern',bed:'bedroll',counter:'chair',rack:'shields',locker:'chest',niches:'urn',bier:'urn'};
    place([fallback[focus]??'crate'],0,focusY,'focus');
  }
  const anchor=r.assets.at(-1);
  if(anchor&&['throne','altar','shrine'].includes(anchor.type)&&a>=3){
    const kind=anchor.type==='throne'?'brazier':'candles';
    for(const sign of [-1,1])place([kind],sign*2,focusY,'focus');
  }
  if(focus==='desk')place(['chair'],0,focusY+1,'focus');
  const offsets=random.shuffle(sites.filter(s=>s.wall));
  const rows=arranged.has(pattern);
  const spacing=pattern==='dining'?4:['worship','writing'].includes(pattern)?2:3;
  const start=-b+(pattern==='worship'?3:pattern==='dining'?2:1);
  const lane=Math.max(1,Math.round(a*.55));
  // Condition traces occupy peripheral cells before general storage.
  const trace=state.assets[r.number%state.assets.length];
  if(r.assets.length<max-1){
    const edge=offsets[0];
    place([trace],edge?.u??a,edge?.v??b,'wall');
  }
  const limit=rows?2*Math.max(1,Math.floor((b-start)/spacing)+1):Math.min(6,Math.ceil(max/4));
  for(let i=0;i<limit&&r.assets.length<max;i++){
    const sign=i%2?-side:side;
    const x=sign*lane-(sign<0&&wide.has(group[0])?1:0);
    const y=start+Math.floor(i/2)*spacing;
    const edge=offsets[i%offsets.length];
    const interior=['smith','embalm','craft','cooking','watch','plumbing','washing','camp'].includes(pattern);
    const targetX=rows?x:interior?sign:edge?.u??a;
    const targetY=rows?y:interior?0:edge?.v??b;
    const mode=rows?'row':'cluster';
    if(!place(group,targetX,targetY,mode,sign)){
      if(['sleep','medical','burials','writing','watch','camp','smith','embalm'].includes(pattern)){
        place([group[0]],targetX,targetY,mode,sign);
      }else if(pattern==='dining'){
        place(['table','stool'],targetX,targetY,mode,sign);
      }else break;
    }
    if(['watch','smith','cooking','embalm','craft','plumbing','washing'].includes(pattern))break;
  }
  if(['sleep','medical'].includes(pattern)&&!r.assets.some(o=>o.type===group[0]))place(['bedroll'],a,0,'wall');
  const props=extra.split(' ');
  if(state.assets.length>1)props.unshift(state.assets[(r.number+1)%state.assets.length]);
  for(let i=0;i<props.length&&r.assets.length<max;i++){
    const edge=offsets[i%offsets.length];
    const type=props[i];
    if(['coals','cauldron','ingots','jars','scrolls'].includes(type)){
      place([type],i%2?2:-2,focusY,'wall');
    }else place([type],edge?.u??a,edge?.v??b,'wall');
  }
}

