// One edge per recorded pair and relationship type. A relative's label
// describes the target, so "Parent" reverses to a parent → child arrow.
export function relationships(people){
  const result=[],seen=new Set(),leaders=new Map();
  for(const p of people)for(const f of p.factions)
    if(f.leader===p.m.name&&f.seat===p.m.room)leaders.set(f,p);
  function add(a,b,type,label,both=false){
    if(!a||!b||a===b)return;
    const key=[Math.min(a.id,b.id),Math.max(a.id,b.id),type].join('/');
    if(seen.has(key))return;
    seen.add(key);
    result.push({a,b,type,label,both});
  }
  for(const p of people){
    for(const [other,relation] of p.ties){
      if(relation==='Faction leader')continue;
      if(relation==='Partner')add(p,other,'partner','Partners',true);
      else if(relation==='Sibling'||relation==='Cousin')add(p,other,'kin',relation+'s',true);
      else if(relation==='Parent')add(other,p,'kin','Parent of');
      else if(relation==='Grandparent')add(other,p,'kin','Grandparent of');
      else if(relation==='Aunt or uncle')add(other,p,'kin','Aunt / uncle of');
      else if(['Child','Adult child','Grandchild','Niece or nephew'].includes(relation))
        add(p,other,'kin',relation==='Grandchild'?'Grandparent of':relation==='Niece or nephew'?'Aunt / uncle of':'Parent of');
      else add(p,other,'kin',String(relation),true);
    }
    for(const f of p.factions)add(p,leaders.get(f),'faction','Led by');
    if(p.job)add(p.work.principal,p,'work',p.work.public?'Supervises':'Employs');
    if(p.tenancy)add(p.tenancy.principal,p,'rent','Rents to');
  }
  return result;
}

// For a single person's network, keep all their contacts on the perimeter.
export function localLayout(person,contacts,aspect){
  const others=contacts.filter(p=>p!==person),n=others.length;
  const ry=Math.max(161,n*21),rx=ry*Math.min(1.55,Math.max(.92,aspect));
  const cx=rx+87,cy=ry+80,points=new Map([[person,{x:cx,y:cy}]]);
  others.forEach((p,i)=>{
    const a=i*2*Math.PI/n;
    points.set(p,{x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)});
  });
  return {points,width:2*cx,height:2*cy,blocks:[]};
}

// Small households have a ring of portraits. Pack larger rosters in staggered rows.
// Stable coordinates keep the graph still during searches and edge filtering.
export function networkLayout(groups,aspect=1.5,byFamily=false){
  const placed=new Set(),blocks=[];
  for(const group of groups){
    const members=group.members.filter(p=>!placed.has(p.id));
    if(!members.length)continue;
    members.forEach(p=>placed.add(p.id));
    const leader=group.faction&&members.find(p=>p.m.name===group.faction.leader&&p.m.room===group.faction.seat);
    const n=members.length,ring=n>=3&&n<=8;
    if(byFamily&&n>=3&&members[0].family&&members.every(p=>p.family===members[0].family)){
      const tree=familyLayout(members);
      const points=[...tree.points].map(([p,pt])=>({p,x:pt.x*.8+9,y:pt.y*.8+42}));
      blocks.push({label:group.label,w:tree.width*.8+18,height:tree.height*.8+45,points});
      continue;
    }
    if(leader&&n>2){
      // Each successive ring holds six more people. Leave a gap for nameplates.
      const points=[{p:leader,x:0,y:0}];
      const followers=members.filter(p=>p!==leader);
      let radius=0;
      for(let layer=1;followers.length;layer++){
        const band=followers.splice(0,layer*6);
        radius=layer*120;
        band.forEach((p,i)=>{
          const a=(i+.22*layer)*2*Math.PI/band.length;
          points.push({p,x:Math.cos(a)*radius*1.22,y:Math.sin(a)*radius});
        });
      }
      const w=radius*2.44+152,height=radius*2+175;
      for(const pt of points){pt.x+=w/2;pt.y+=height/2+8;}
      blocks.push({label:group.label,points,w,height});
      continue;
    }
    const cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols);
    const radius=Math.max(76,21*n);
    const w=ring?radius*2+152:Math.max(180,cols*128+28),height=ring?radius*2+162:rows*116+65;
    const points=members.map((p,i)=>{
      if(ring){
        const a=i*2*Math.PI/n+(n===4?Math.PI/4:-Math.PI/2);
        return {p,x:w/2+Math.cos(a)*radius,y:height/2+8+Math.sin(a)*radius};
      }
      const row=Math.floor(i/cols),count=Math.min(cols,n-row*cols);
      return {p,x:w/2+(i%cols-(count-1)/2)*124+(rows>1?(row%2?13:-13):0),
        y:82+row*116+Math.sin((p.id+1)*14)*6};
    });
    blocks.push({label:group.label,points,w,height});
  }
  const area=blocks.reduce((s,b)=>s+b.w*b.height,0);
  const target=Math.sqrt(area*Math.max(.45,Math.min(3,aspect)));
  let lines=[],best=Infinity;
  for(let step=8;step<=18;step++){
    const candidate=[];
    let line;
    for(const b of blocks){
      if(!line||line.w+b.w>target*step/10){
        line={w:0,height:0,items:[]};candidate.push(line);
      }
      line.items.push(b);line.w+=b.w;line.height=Math.max(line.height,b.height);
    }
    const score=Math.max(...candidate.map(l=>l.w/aspect),candidate.reduce((s,l)=>s+l.height,0));
    if(score<best){best=score;lines=candidate;}
  }
  const width=Math.max(1,...lines.map(l=>l.w)),points=new Map();
  let height=0;
  for(const l of lines){
    let x=(width-l.w)/2;
    for(const b of l.items){
      b.x=x;b.y=height+(l.height-b.height)/2;
      for(const pt of b.points)points.set(pt.p,{x:x+pt.x,y:b.y+pt.y});
      x+=b.w;
    }
    height+=l.height;
  }
  return {blocks,points,width,height:height||1};
}

// Roles are relative to the household head, including for legacy rosters.
export function familyLayout(members){
  const tiers=[['Grandparent'],['Parent','Aunt or uncle'],
    ['Household head','Partner','Sibling','Cousin'],['Adult child','Child','Niece or nephew']];
  const levels=tiers.map(()=>[]);
  for(const p of members){
    const i=tiers.findIndex(roles=>roles.includes(p.m.relation));
    levels[i<0?2:i].push(p);
  }
  const rows=levels.filter(row=>row.length);
  const width=Math.max(2,...rows.map(row=>row.length))*175,points=new Map();
  rows.forEach((row,j)=>{
    row.sort((a,b)=>a.family.members.indexOf(a.m)-b.family.members.indexOf(b.m));
    row.forEach((p,i)=>points.set(p,{x:width/2+(i-(row.length-1)/2)*175,y:60+j*180}));
  });
  return {points,width,height:Math.max(1,rows.length)*180,blocks:[]};
}
