// Rebase floor numbers for generators that paint their own ground level,
// upper-storey scenery and seed-dependent terrain.
export function locationView(d,index){
  const l=d.levels[index],start=l.origin??0;
  const levels=d.levels.filter(q=>(q.origin??0)===start);
  if(levels.length===d.levels.length)return d;
  const local=o=>o.level>=start&&o.level<start+levels.length;
  const shift=o=>({...o,level:o.level-start});
  const rooms=d.rooms.filter(local).map(shift),ids=new Set(rooms.map(r=>r.id));
  const settings=l.location?{...d.settings,...l.location,condition:d.settings.condition,
    palette:d.settings.palette,iconSet:d.settings.iconSet,wallStyle:d.settings.wallStyle,doorStyle:d.settings.doorStyle,floorStyle:d.settings.floorStyle}:d.settings;
  return {...d,settings,seed:settings.seed,rooms,levels:levels.map((q,index)=>({...q,index,origin:undefined})),
    connections:d.connections.filter(c=>ids.has(c.a)&&ids.has(c.b)).map(c=>c.level==null?c:shift(c)),
    entrances:d.entrances.filter(local).map(shift),lightEdits:d.lightEdits?.filter(local).map(shift)};
}
