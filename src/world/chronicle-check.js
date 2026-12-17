// Saved maps may have pending edits. Validate their internal record graph
// immediately, then check live references when the map is synchronized.
export function checkChronicle(d,live=true){
  const sim=d.world.chronicle;
  if(!sim)return;
  const check=(ok,message)=>{if(!ok)throw Error('Invalid town history · '+message);};
  const {identity,events,facts,arcs,initial,state}=sim;
  check(identity&&initial&&state&&Array.isArray(events)&&events.length>0&&events.length<=200&&
    Array.isArray(facts)&&facts.length<=128&&Array.isArray(arcs)&&arcs.length<=10,'record counts');
  const rooms=new Map(d.rooms.map(r=>[r.id,r]));
  const roster=new Set([...d.households??[],...d.factions].flatMap(g=>(g.members??[]).map(m=>rooms.get(m.room)?.entityId+'/'+m.name)));
  const seen=new Set(),truths=new Map(),balance={...initial};
  let previous=Infinity;
  for(const e of events){
    check(e&&typeof e.id==='string'&&!seen.has(e.id)&&typeof e.text==='string'&&e.text.length,'event');
    check(Number.isInteger(e.months)&&e.months>=0&&e.months<=previous&&
      (seen.size?seen.has(e.parent):e.id==='origin'&&e.months===identity.years*12),'chronology or cause');
    if(live)check(rooms.get(e.room)?.entityId===e.space&&rooms.get(e.room)?.buildingId===e.building,'historical site');
    if(e.axis){
      check(['supply','access','trust'].includes(e.axis)&&Number.isInteger(e.delta),'consequence');
      balance[e.axis]+=e.delta;
    }
    previous=e.months;seen.add(e.id);
  }
  check(previous===0&&['supply','access','trust'].every(k=>Number.isInteger(state[k])&&balance[k]===state[k]),'final conditions');
  for(const f of facts){
    check(f&&typeof f.id==='string'&&!truths.has(f.id)&&seen.has(f.event)&&f.source&&f.rival&&
      [f.title,f.truth,f.trace,f.next].every(s=>typeof s==='string'&&s.length),'local fact');
    if(live){
      check(rooms.get(f.room)?.entityId===f.space,'evidence site');
      for(const p of [f.source,f.rival])check(rooms.has(p.room)&&(roster.has(p.id)||p.id===f.space),'witness');
      if(f.subject)check(roster.has(f.subject)||f.subject===f.space,'subject');
      if(f.faction)check(d.factions.some(g=>g.id===f.faction),'faction');
    }
    truths.set(f.id,f);
  }
  for(const a of arcs)check(a&&truths.has(a.fact)&&a.cast?.[0]===truths.get(a.fact).source.id&&
    a.cast[1]===truths.get(a.fact).rival.id,'storyline');
  const quotes=new Set();
  for(const t of d.history.filter(e=>e.section==='rumours')){
    const f=truths.get(t.fact);
    check(f&&t.cause===f.event&&t.answer===f.truth&&t.evidence&&[f.source.id,f.rival.id].includes(t.person)&&
      t.roomIds[0]===f.room&&t.event&&!quotes.has(t.event),'rumour or duplicate');
    quotes.add(t.event);
  }
}
