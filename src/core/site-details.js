import {key,neighbors,rng} from './random.js';
import {nearRift} from './rift.js';

export const exterior=new Set(['settlement','monastery','temple','palace','tower','library','alchemy','brewery','foundry','prison','castle','watch']);
const underground=new Set(['fortress','crypt','catacomb','cult','sewer','mine','hideout','inn','cavern','caves','basalt','tide','glacier','dragon','spider','troll','wolf','kobold','basilisk','ghoul']);
const denWalls={
  wolf:['rock','rubble'],
  kobold:['timber','brick','rock'],
  basilisk:['cyclopean','rubble','rock'],
  ghoul:['brick','rubble','ashlar'],
  dragon:['rock','cyclopean','ashlar'],
  spider:['rock','brick','ashlar'],
  troll:['rock','timber','cyclopean']
};

const denFloors={
  dragon:['gravel','granite','mosaic'],troll:['earth','boards','gravel'],spider:['earth','slate','flags'],
  wolf:['earth','gravel'],kobold:['boards','earth','tiles'],basilisk:['slate','granite','gravel'],ghoul:['flags','earth','tiles']
};
export function floorMaterial(d,index,fallback){
  const choices=denFloors[d.settings.theme];
  return choices?rng(d.seed+'/den-floor/'+index).pick(choices):fallback;
}

export function wallMaterial(d,index,fallback){
  const choices=denWalls[d.settings.theme];
  return choices?rng(d.seed+'/den-walls/'+index).pick(choices):fallback;
}

// A buried continuation of a tunnel. Only excavate previously solid rock.
// A branch must touch the live network at just one square, away from doors.
export function collapsedTunnels(d,index,floor){
  const level=d.levels[index],falls=[];
  if(level.drum||level.enclosure||(!index&&!underground.has(d.settings.theme)))return falls;
  const rand=rng(d.seed+'/rockfall/'+index);
  if(rand()>.54)return falls;
  const rooms=new Set(d.rooms.filter(r=>r.level===index).flatMap(r=>r.cells.map(p=>key(...p))));
  const exits=d.entrances.filter(e=>e.level===index).map(e=>e.path.at(-1));
  const paths=d.connections.filter(c=>c.level===index&&c.path&&c.kind!=='secret');
  const count=rand()<.35?2:1;
  for(const c of rand.shuffle(paths)){
    const before=falls.length;
    for(const [x,y] of rand.shuffle([...c.path,...(c.shoulders??[])])){
      if(rooms.has(key(x,y))||neighbors(x,y).some(p=>rooms.has(key(...p))))continue;
      for(const [dx,dy] of rand.shuffle(neighbors(0,0))){
        const cells=[],length=rand.int(4,8);
        for(let i=1;i<=length;i++){
          const u=x+dx*i,v=y+dy*i;
          if(u<3||v<3||u>=level.width-3||v>=level.height-3||nearRift(level,[u,v])||
            exits.some(([a,b])=>Math.hypot(a-u,b-v)<5)||floor.has(key(u,v))||
            neighbors(u,v).some(([a,b])=>(a!==x||b!==y)&&floor.has(key(a,b))))break;
          cells.push([u,v]);
        }
        if(cells.length<4)continue;
        for(const p of cells)floor.add(key(...p));
        falls.push({cells,dx,dy});
        break;
      }
      if(falls.length===count)return falls;
      if(falls.length>before)break;
    }
  }
  return falls;
}

// Split both the wall and its contour at the jambs. The glass still
// blocks movement. Internal partitions, ramparts and passages stay solid.
export function placeWindows(d,index,geometry){
  const theme=d.settings.theme;
  if((index&&!d.levels[index].storey&&!d.levels[index].drum)||!exterior.has(theme))return;
  const random=rng(d.seed+'/fenestration');
  if(random()>.82)return;
  const rooms=new Map();
  for(const r of d.rooms)if(r.level===index&&!['Inner Bailey','Muster Yard'].includes(r.purpose))
    for(const p of r.cells)rooms.set(key(...p),r);
  const occupied=new Set(rooms.keys());
  for(const c of [...d.connections,...d.entrances]){
    if(c.level!==index||!c.path||d.levels[index].enclosure&&c.outdoor!==false)continue;
    for(const p of [...c.path,...(c.shoulders??[])])occupied.add(key(...p));
  }
  for(const p of geometry.gallery??[])occupied.add(key(...p));
  const edge=(a,b)=>[a.join(','),b.join(',')].sort().join('|');
  const inserts=new Map(),style=random.pick(['lead','clear','lattice']);
  geometry.walls=geometry.walls.flatMap(w=>{
    const {a,b}=w,dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(w.perimeter||w.ward||w.door||dx*dy!==0||len<3)return w;
    const point=t=>[a[0]+dx*t/len,a[1]+dy*t/len].map(n=>Math.round(n*100)/100);
    const sample=(t,k)=>{const [u,v]=point(t);return key(Math.floor(u-dy*k/len),Math.floor(v+dx*k/len));};
    const sign=rooms.has(sample(len/2,.5))?1:-1;
    const room=rooms.get(sample(len/2,sign*.5));
    if(!room||/vault|cell block|solitary|dungeon|crypt|treasury/i.test(room.purpose))return w;
    const slit=['prison','castle','watch'].includes(theme);
    const chapel=/chapel|sanctuary|shrine|nave/i.test(room.purpose);
    if(random()>(chapel ? .96 : slit ? .47 : .66))return w;
    const n=Math.max(1,Math.floor(len/(slit?3:3.6))),size=slit ? .65 : chapel ? 1.65 : 1.25;
    const parts=[],cuts=[];
    let last=a;
    for(let i=0;i<n;i++){
      const mid=len*(i+.5)/n;
      if(![-size/2,0,size/2].every(t=>rooms.get(sample(mid+t,sign*.5))===room&&
        !occupied.has(sample(mid+t,-sign*.5))&&!occupied.has(sample(mid+t,-sign*1.5))))continue;
      const left=point(mid-size/2),right=point(mid+size/2);
      parts.push({...w,a:last,b:left},{...w,a:left,b:right,window:slit?'slit':chapel?'lead':style});
      cuts.push(left,right);last=right;
    }
    if(!cuts.length)return w;
    inserts.set(edge(a,b),{a,cuts});
    return [...parts,{...w,a:last}];
  });
  for(const ring of geometry.buildings??geometry.rings){
    const expanded=ring.flatMap((p,i)=>{
      const item=inserts.get(edge(p,ring[(i+1)%ring.length]));
      return item?[p,...(item.a.join()===p.join()?item.cuts:item.cuts.slice().reverse())]:[p];
    });
    ring.splice(0,ring.length,...expanded);
  }
}
