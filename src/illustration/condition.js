import {approachPlan} from '../core/approach.js';
import {exitTrails,trackKind,nestingRooms} from '../core/traces.js';
import {setFor,symbol} from './symbols.js';
import {openYard} from '../core/geometry.js';
import {rng,key,neighbors} from '../core/random.js';

// Marks are in world units. Keep a separate stream per room so edits on the
// other side of the map cannot move a fracture or change a ritual diagram.
const pigments={
  maintained:'#99662e',evacuated:'#86634a',garrison:'#375673',camp:'#925135',outlaws:'#693520',
  cultists:'#852e29',stripped:'#816849',burned:'#42271d',collapsed:'#584c3f',restoring:'#885329',
  roots:'#585f30',marsh:'#4d6852',ice:'#377698',nesting:'#805b2b',quartz:'#654691',
  undead:'#55604a',ritual:'#624289',sealed:'#9a512a',blighted:'#392936',abandoned:'#625542',
  flooded:'#356567',overgrown:'#486230',ruined:'#604431',haunted:'#396470'
};
const fullFloor=new Set(['ritual','cultists','sealed','maintained','garrison','camp','ruined','haunted','outlaws','evacuated','undead']);
const tau=Math.PI*2;
const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];

// Local toes point up. Each impression has a separate heel or paw pad.
const prints={
  boot:'M-.092 .026C-.15 -.16 -.075 -.225 .017 -.214Q.15 -.2 .096 -.034L.067 .021ZM-.079 .077L.078 .069Q.108 .223 .012 .215Q-.1 .23 -.079 .077Z',
  bare:'M-.065 .18Q-.02 .04 -.105 -.047C-.18 -.2 .127 -.22 .095 -.067Q.033 .036 .068 .153Q.026 .264 -.065 .18Z',
  skeletal:'M-.05 .19L-.036 .09L.037 .08L.062 .17L0 .22Z M-.036 .046L-.12 -.105L-.087 -.14L-.012 .028Z M.008 .035L-.009 -.16L.029 -.156L.038 .031Z M.046 .042L.077 -.119L.118 -.089Z',
  claw:'M-.16 .11Q-.14 .02 -.042 -.046Q0 -.09 .08 -.008Q.238 .133 .101 .143Q.008 .102 -.09 .146Q-.17 .167 -.16 .11Z'
};
function trail(ctx,d,level,kind,palette,clearance){
  const random=rng(d.seed+'/stride/'+level+'/'+(d.illustrationRevision??0));
  const sole=new Path2D(prints[kind]);
  if(kind!=='boot')for(let i=0;i<(kind==='claw'?3:4);i++){
    const x=kind==='claw'?(i-1)*.13:(i-1.5)*.069;
    const y=kind==='claw'?-.17+Math.abs(x)*.44:-.22+i*.014;
    const radius=kind==='claw'?.044:.03;
    sole.moveTo(x+radius*Math.cos(x*2),y+radius*Math.sin(x*2));
    sole.ellipse(x,y,radius,kind==='claw'?.07:.038,x*2,0,tau);
    if(kind==='claw'){sole.moveTo(x-.02,y-.08);sole.lineTo(x+x*.32,y-.17);sole.lineTo(x+.02,y-.08);sole.closePath();}
  }
  ctx.save();ctx.fillStyle=palette.ink;
  const steps=exitTrails(d);
  for(const e of d.entrances){
    if(e.level!==level||!e.path.length)continue;
    const [a,b]=e.path.at(-1);
    if(!steps.some(n=>n.level===level&&!n.distance&&n.x===a&&n.y===b))continue;
    const {x,y,dx,dy,path,kind:ground}=approachPlan(d,e);
    if(ground==='water')continue;
    for(const [i,v] of path.slice(1)){
      steps.push({level,x:x+(i-.5)*dx-dy*v-.5,y:y+(i-.5)*dy+dx*v-.5,dx,dy,distance:-i});
    }
  }
  for(const {level:l,x,y,dx,dy,distance} of steps){
    if(l!==level||(distance>0&&random()<.22))continue;
    const side=distance%2?1:-1,offset=side*(.106+random()*.05);
    const u=x+.5-dy*offset,v=y+.5+dx*offset;
    if(clearance(u,v)<.21)continue;
    ctx.save();ctx.translate(u,v);ctx.rotate(Math.atan2(dy,dx)+Math.PI/2+side*.09);
    const scale=.68+random()*.17;
    ctx.scale(side*scale,scale);ctx.globalAlpha=.125+random()*.115;ctx.fill(sole);ctx.restore();
  }
  ctx.restore();
}

// Spread from a handful of sources through actual door connections.
// A room beside the source on paper can still be several passages away.
export function conditionField(d,level){
  const rooms=d.rooms.filter(r=>r.level===level);
  if(d.settings.condition==='nesting'){
    const brood=nestingRooms(d);
    return new Map(rooms.map(r=>[r.id,Number(brood.has(r.id))]));
  }
  const links=new Map(rooms.map(r=>[r.id,[]]));
  for(const c of d.connections)if(c.level===level&&links.has(c.a)&&links.has(c.b)){
    links.get(c.a).push(c.b);links.get(c.b).push(c.a);
  }
  const random=rng(d.seed+'/sources/'+d.settings.condition+'/'+level);
  // Choose plausible centres and spread multiple sources across the map.
  const focus={
    garrison:/guard|gate|barracks|watch|armory/i,maintained:/hall|lobby|reception/i,
    abandoned:/store|vault|cell/i,evacuated:/gate|entry|quarters/i,
    outlaws:/vault|mess|store/i,camp:/hall|bailey|yard|common/i,
    cultists:/shrine|chapel|sanctum/i,ritual:/ritual|summon|altar|sanctum|observatory/i,
    undead:/crypt|tomb|ossuary/i,haunted:/crypt|tomb|cell|throne/i,
    stripped:/treasury|store|vault/i,sealed:/vault|archive|sanctum/i,
    burned:/forge|kitchen|hearth|kiln/i,collapsed:/tunnel|mine|shaft|gallery/i,
    restoring:/gate|hall|entry/i,blighted:/pit|drain|sink/i,
    quartz:/crystal|mineral|vein/i,
    roots:/garden|root|court/i,overgrown:/spore|mushroom|grotto/i,
    marsh:/drain|pool|sink/i,ice:/pool|water|cistern/i,flooded:/pool|cistern|pump|sluice/i
  }[d.settings.condition];
  const candidates=random.shuffle(rooms),sources=[];
  if(d.settings.condition==='flooded'){
    const i=candidates.findIndex(r=>r.id===d.environment?.controlRoomId);
    if(i>=0)sources.push(...candidates.splice(i,1));
  }
  while(sources.length<Math.ceil(rooms.length/7)){
    const score=r=>(openYard(r)&&!focus?.test(r.purpose)?-5:0)+(focus?.test(r.purpose)?4:0)+Math.min(2,r.cells.length/80)+
      Math.min(4,...sources.map(q=>Math.hypot(q.cx-r.cx,q.cy-r.cy)/9));
    candidates.sort((a,b)=>score(b)-score(a));
    sources.push(candidates.shift());
  }
  const queue=sources.map(r=>r.id);
  const field=new Map(queue.map(id=>[id,1]));
  for(const id of queue)for(const next of links.get(id)){
    if(field.has(next))continue;
    field.set(next,Math.max(.24,field.get(id)*.64));queue.push(next);
  }
  return field;
}

// Check the whole cap in map coordinates, including the stroke, wall
// thickness and corner bevel. The room clip alone would slice the circle.
export function fitsCap(cells,room,x,y,radius,placed){
  const margin=radius+.34;
  for(let i=Math.floor(x-margin);i<=Math.floor(x+margin);i++)
    for(let j=Math.floor(y-margin);j<=Math.floor(y+margin);j++)
      if(!cells.has(key(i,j)))return false;
  if(Math.hypot(room.cx+.5-x,room.cy+.5-y)<1.1+radius)return false;
  if(room.assets.some(a=>Math.hypot(a.x-x,a.y-y)<radius+(a.span===2?1.1:.68)))return false;
  return placed.every(p=>Math.hypot(p.x-x,p.y-y)>radius+p.radius+.04);
}

export function wearRoom(ctx,d,room,palette,mono,intensity=1){
  const state=d.settings.condition;
  if(state==='nesting'&&!intensity)return;
  const rand=rng([d.seed,'wear',state,room.id,d.illustrationRevision].join('/'));
  const ink=palette.ink,paper=palette.floor;
  const dye=mono?ink:pigments[state];
  const cx=room.cx+.5,cy=room.cy+.5;
  const cells=new Set(room.cells.map(p=>key(...p)));
  const edge=[],corners=[];
  const clip=new Path2D();
  for(const [x,y] of room.cells){
    clip.rect(x,y,1,1);
    const exposed=neighbors(x,y).filter(p=>!cells.has(key(...p)));
    if(!exposed.length)continue;
    const dx=exposed.reduce((n,p)=>n+p[0]-x,0),dy=exposed.reduce((n,p)=>n+p[1]-y,0);
    const site=[x+.5+dx*.46,y+.5+dy*.46,Math.atan2(dx,-dy)];
    edge.push(site);
    if(dx&&dy)corners.push(site);
  }
  ctx.save();
  const yard=d.levels[room.level].enclosure&&openYard(room);
  if(!yard&&room.shape!=='cave')ctx.clip(clip);
  ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineJoin='round';ctx.lineCap='round';
  // Match the furniture's paper silhouettes, recessed edges and fine cuts.
  // Keep colour in the wash so linework belongs to the map's ink palette.
  function finish(path,width,opacity,fill){
    ctx.save();
    if(fill===paper){
      if(d.settings.iconSet!=='plain'){
        ctx.save();ctx.translate(.035,.06);ctx.globalAlpha=.22;
        ctx.fillStyle=ink;ctx.fill(path);ctx.restore();
      }
      ctx.globalAlpha=.96;ctx.fillStyle=paper;ctx.fill(path);
      ctx.save();ctx.clip(path);ctx.translate(-.045,-.06);
      ctx.strokeStyle=dye;ctx.globalAlpha=.26;ctx.lineWidth=.13;ctx.stroke(path);
      ctx.restore();
      width=Math.max(.055,width*1.14);
    }else if(fill){
      ctx.fillStyle=dye;ctx.globalAlpha=opacity*.4;ctx.fill(path);
    }
    ctx.globalAlpha=opacity;ctx.lineWidth=width;ctx.stroke(path);ctx.restore();
  }
  function stroke(points,width=.046,opacity=.68,fill=null){
    const line=new Path2D();
    line.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)line.lineTo(...points[i]);
    if(fill)line.closePath();
    finish(line,width,opacity,fill);
  }
  function ring(x,y,r,width=.04,alpha=.6,fill=null,ry=r){
    const loop=new Path2D();loop.ellipse(x,y,r,ry,0,0,tau);
    finish(loop,width,alpha,fill);
  }
  function stain(x,y,r,alpha){
    const wash=ctx.createRadialGradient(x,y,0,x,y,r);
    wash.addColorStop(0,dye);wash.addColorStop(1,dye+'00');
    ctx.globalAlpha=alpha*.78;ctx.fillStyle=wash;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function flecks(n,r,scale=.038){
    for(let i=0;i<n;i++){
      const [x,y]=polar(rand()*tau,rand()*r);
      ring(x,y,scale*(.4+rand()),.018,.24+rand()*.48,ink);
    }
  }
  function fracture(x,y,angle,len,width,depth){
    const steps=Math.ceil(len*3);
    for(let i=0;i<steps;i++){
      const a=angle+(rand()-.5)*1.5;
      const u=x+Math.cos(a)*len/steps,v=y+Math.sin(a)*len/steps;
      const w=width*(1-i/steps);
      stroke([[x,y],[u,v]],w+.023,.8);
      if(depth&&i%4===1)fracture(u,v,a+(rand()<.5?-1:1),len*.4,w*.55,depth-1);
      x=u;y=v;
    }
  }
  function sigil(r,points){
    stain(0,0,r*1.35,.19);
    if(points===7){
      for(let j=0;j<=variant;j++){
        ctx.rotate(tau/(variant+1));ring(0,0,r*.89,.036,.57,null,r*.39);
      }
    }else{
      for(let j=0;j<5;j++){
        ctx.rotate(tau/5);
        for(let i=0;i<=variant;i++)ring(r*.61,i*.17,.074,.04,.89,ink);
      }
    }
    for(const size of [1,.92,.7,.29])ring(0,0,r*size,size===1?.083:.042,.63);
    stroke(Array.from({length:points+1},(_,i)=>polar(i*tau*2/points,r*.7)),.046,.58);
    for(let i=0;i<points*2;i++){
      ctx.rotate(tau/(points*2));
      const y=r*.82;
      if(i%2)ring(0,y,.105,.043,.78,paper);
      else{
        ctx.save();ctx.translate(0,y);
        finish(new Path2D('M-.08 -.13C.17 -.11 .17 .11 -.08 .13Q.05 0 -.08 -.13Z'),.037,.89,ink);
        ctx.restore();
      }
    }
  }
  // Cycle through different silhouettes on re-ink, independently of the layout.
  const variant=(rng(d.seed+'/motif/'+state).int(0,2)+(room.number||0)+(d.illustrationRevision||0))%3;
  const drained=state==='flooded'&&d.environment?.state==='low';
  const caps=[];
  function edgeMark(originX,originY,angle,scale,style){
    switch(state){
      case 'blighted':
        stain(0,.42,2.1,.64);
        for(let i=0;i<5+style*2;i++){
          const a=.42+rand()*2.3,len=.8+rand()*1.65;
          const [x,y]=polar(a,len);
          ctx.beginPath();ctx.moveTo(0,0);
          ctx.quadraticCurveTo(x*.38+.4,y*.68,x,y);
          ctx.globalAlpha=.65;ctx.lineWidth=.055;ctx.stroke();
          stain(x,y,.21+rand()*.53,.69);
          ring(x,y,.04+rand()*.12,.03,.83,style===1?paper:ink);
        }
        flecks(39,2.35,.062);break;
      case 'roots':
        stain(0,0,1.95,.36);
        for(let j=0;j<3+style;j++){
          const end=(j-1-style*.5)*.76,depth=1.3+rand()*1.7;
          const lean=rand()-.5;
          const path=Array.from({length:15},(_,i)=>{
            const t=i/14;
            return [end*t+lean*Math.sin(t*6),depth*t];
          });
          for(const highlight of [false,true]){
            ctx.strokeStyle=highlight?paper:ink;
            for(let i=0;i<14;i++)stroke(path.slice(i,i+2),(.026+.21*(1-i/14))*(highlight?.31:1),highlight?.52:.85);
          }
          ctx.strokeStyle=ink;
          const [x,y]=path[8];
          fracture(x,y,1.56+rand()*2-1,.99,.04,1);
          if(style!==1){
            ctx.save();ctx.translate(x,y);ctx.rotate(j%2?1.6:0);
            finish(new Path2D('M0 0Q-.06 -.44 .52 -.43Q.47 .08 0 0Z'),.047,.87,paper);
            stroke([[0,0],[.19,-.19],[.39,-.32]],.032,.76);
            ctx.restore();
          }
        }
        flecks(17,2);break;
      case 'overgrown':
        if(palette.lair&&d.settings.theme==='dragon'&&room.purpose==='Hoard Vault')break;
        stain(0,0,2.5,.38);
        for(let j=0,count=0;j<22&&count<(palette.lair?1:4+style);j++){
          const x=rand()*2.8-1.4,y=.42+rand()*1.42,r=.13+rand()*(style===2?.19:.31);
          const u=originX+scale*(x*Math.cos(angle)-y*Math.sin(angle));
          const v=originY+scale*(x*Math.sin(angle)+y*Math.cos(angle));
          const radius=(r+.04)*scale;
          if(!fitsCap(cells,room,u,v,radius,caps))continue;
          caps.push({x:u,y:v,radius});count++;
          if(palette.lair){
            // Dark caps with a broken rim and a few pale spores.
            ring(x,y,r*.78,.028,.69,ink,r*.62);
            ring(x-.035,y-.055,r*.61,.019,.8,paper,r*.49);
            for(const [u,v] of [[-.31,-.15],[.11,-.37],[.29,.08]])ring(x+r*u,y+r*v,r*.094,.01,.65,ink);
            continue;
          }
          ring(x,y,r,.056,.94,paper);
          if(style===1){
            for(let k=0;k<10;k++){
              const [dx,dy]=polar(k*tau/10,r*.82);
              stroke([[x+dx*.35,y+dy*.35],[x+dx,y+dy]],.024,.7);
            }
          }else{
            ring(x,y,r*.73,.027,.57,ink);
            for(let k=0;k<(style?1:3);k++){
              const [dx,dy]=polar(k*tau/3,r*.37);
              ring(x+dx,y+dy,r*.12,.012,.93,paper);
            }
          }
        }
        flecks(27,2.1);break;
      case 'burned':
        stain(0,.2,2.54,.48);stain(-.7,.45,1.3,.31);
        for(let i=0;i<4;i++){
          const x=rand()*2.2-1.1,y=rand()*.9;
          stroke([[x,y],[x+.22,y+.25],[x+.11,y+.38],[x-.26,y+.1]],.051,.76,ink);
        }
        if(style===1){
          for(const x of [-.68,.06]){
            stroke([[x,.06],[x+.72,1.88],[x+.76,1.59],[x+.96,1.78],[x+.35,0]],.072,.92,ink);
            stroke([[x+.22,.33],[x+.68,1.48]],.043,.8);
          }
        }
        for(let j=0;j<[17,6,3][style];j++){
          const x=rand()*3-1.5;
          stroke([[x,0],[x+.12,rand()**2*1.9]],rand()*.13+.02,.52);
        }
        flecks(style===2?68:34,2.45,style===2?.083:.05);break;
      case 'collapsed':
        stain(0,0,2.6,.45);
        if(style===2)fracture(0,.25,1.6,2.86,.13,1);
        for(let j=0;j<[14,8,11][style];j++){
          const x=rand()*3-1.5,y=rand()*1.8,r=(2-y)*(.09+rand()*(style===1?.34:.21));
          const rock=Array.from({length:5},(_,k)=>{
            const [u,v]=polar(k*tau/5+rand()*.5,r*(.68+rand()*.48));return [x+u,y+v];
          });
          stroke(rock,.062,.86,paper);stroke([rock[0],[x,y],rock[2]],.032,.59);
        }
        flecks(28,2.24);break;
      case 'abandoned':{
        const rays=4+style,span=1.38+rand()*.58;
        const thread=(j,r)=>polar(Math.PI/2+(j/rays-.5)*span,r);
        for(let j=0;j<=rays;j++)stroke([[0,0],thread(j,1.65+rand()*.62)],.032,.52);
        for(let k=1;k<=4;k++){
          const r=k*.43;
          for(let j=0;j<rays;j++){
            if(style===1&&j===k)continue;
            ctx.beginPath();ctx.moveTo(...thread(j,r));
            ctx.quadraticCurveTo(...thread(j+.5,r*.76),...thread(j+1,r));
            ctx.lineWidth=.038;ctx.globalAlpha=.66;ctx.stroke();
          }
        }
        flecks(26,2.1);break;
      }
      case 'restoring':
        if(style===1){
          for(let j=0;j<4;j++){
            const x=-1.32+rand()*.42,y=.31+j*.27;
            stroke([[x,y],[x+2.2,y],[x+2.2,y+.22],[x,y+.22]],.046,.82,paper);
            stroke([[x+.21,y+.09],[x+1.25,y+.13]],.032,.52);
          }
          for(const x of [-.67,.65])stroke([[x,.29],[x,1.42]],.084,.85);
          break;
        }
        if(style===2){ctx.translate(0,1.62);ctx.scale(1,-1);}
        for(const x of [-1.4,0,1.4]){
          stroke([[x-.11,0],[x-.1,1.52],[x+.12,1.52],[x+.12,0]],.06,.88,paper);
        }
        for(const y of [.32,1.25])stroke([[-1.62,y],[1.62,y],[1.62,y+.14],[-1.62,y+.14]],.052,.84,paper);
        stroke([[-1.4,.37],[0,1.34],[1.4,.37]],.093,.8);break;
      case 'stripped':
        ctx.scale([1,.72,1.16][style],[1,1.26,.77][style]);
        // A dust shadow, with broken edges and exposed bolt holes.
        ctx.save();ctx.fillStyle=paper;ctx.globalAlpha=.73;ctx.fillRect(-1,.26,2,1.09);ctx.restore();
        for(const side of [-1,1]){
          const x=side*.99;
          stroke([[x,.83],[x,.26],[x*.53,.27]],.035,.47);
          stroke([[x,1.07],[x,1.35],[x*.26,1.34]],.043,.39);
          for(let j=0;j<13;j++)ring(x+side*rand()*.17,.26+rand()*1.09,.019,.011,.37,ink);
        }
        for(const x of [-.85,.85]){
          for(const y of [.41,1.19])ring(x,y,.067,.042,.72,ink);
          stroke([[x,1.34],[x+.14,1.8],[x+.55,2.35]],.055,.52);
        }
        break;
      case 'quartz':
        stain(0,.3,2.34,.3);
        for(let j=-1-style;j<=1+style;j++){
          const x=j*.39,h=(1.18+rand()*1.34)/(1+Math.abs(j)*.31),t=x*1.36;
          stroke([[x-.24,.16],[t-.2,h*.76],[t,h],[t+.23,h*.72],[x+.22,.12]],.054,.88,paper);
          stroke([[t,h],[t+.02,h*.67],[x+.09,.15],[t+.23,h*.72]],.032,.72,ink);
          stroke([[t-.2,h*.76],[t+.02,h*.67],[t+.23,h*.72]],.034,.71);
        }
        flecks(12,1.9);break;
      case 'ice':
        stain(0,.32,2.6,.28);
        // Overlapping shelves of thin ice with broken, reflective rims.
        for(let i=-2;i<=2;i++){
          const x=i*.53,h=(1.25+rand()*.98)/(1+Math.abs(i)*.28);
          const tip=x+(rand()-.5)*.42;
          stroke([[x-.39,.04],[x-.28,h*.64],[tip-.18,h],[tip+.13,h-.08],
            [x+.36,h*.45],[x+.32,.02]],.044,.74,paper);
          stroke([[x-.28,h*.64],[tip-.18,h],[tip+.13,h-.08],[x+.19,h*.52]],.03,.48,ink);
          for(let j=0;j<2;j++)stroke([[x-.19+j*.14,h*.36],[x-.07+j*.14,h*.19]],.033,.54);
        }
        if(style!==1)fracture(0,.9,1.5,2.28,.052,1);
        break;
      case 'marsh':
      case 'flooded':{
        const marsh=state==='marsh',phase=rand()*tau;
        const shore=Array.from({length:45},(_,i)=>{
          const a=i*tau/44,r=1+.14*Math.sin(a*(3+style)+phase)+.07*Math.cos(7*a);
          return [Math.cos(a)*r*(marsh?1.19:1.52),.54+Math.sin(a)*r*(.65+style*.24)];
        });
        stroke(shore,.047,drained?.32:.57,drained?null:ink);
        if(drained){flecks(19,1.53);break;}
        ctx.save();ctx.translate(-.24,.74);ctx.rotate(-angle);
        for(let j=1;j<=2+style;j++)ring(0,0,j*.16,.035,.68,null,j*.058);
        ctx.restore();
        if(marsh){
          for(const x of [-.59,.61]){
            ctx.save();ctx.translate(x,.58+rand()*.22);
            for(let j=-2;j<=2;j++){
              ctx.save();ctx.rotate(j*.47+rand()*.21);ctx.scale(1,.5+rand()*.51);
              finish(new Path2D('M0 0Q-.16 .42 .13 .93Q.03 .56 .05 .24Z'),.028,.84,ink);
              ctx.restore();
            }
            ctx.restore();
          }
        }else{
          for(let j=0;j<3;j++)ring(.66+rand()*.42,.45+rand()*.55,.04+rand()*.07,.026,.71,paper);
        }
        break;
      }
      case 'nesting':
        stain(0,.7,1.72,.48);
        for(let j=0;j<42;j++){
          const a=j*2.4,[x,y]=polar(a,.64+rand()*.49);
          stroke([[x+.46*Math.sin(a),y+.94-.46*Math.cos(a)],[x,y+.94],[x-.41*Math.sin(a),y+.94+.41*Math.cos(a)]],.047,.73);
        }
        for(let i=0;i<=style;i++){
          const x=(i-style/2)*.49,y=.79+rand()*.36;
          ring(x,y,.19,.058,.96,paper,.27);
          if(style===0)stroke([[x-.18,y],[x-.04,y-.07],[x+.06,y+.08],[x+.18,y]],.043,.86);
          else ring(x-.05,y-.1,.034,.018,.68,ink);
        }
        break;
    }
  }
  const size=Math.min(room.w,room.h);
  // Find space for discrete objects. Floor washes and engravings can run
  // underneath furniture, but a sheet of paper or a blanket should stay whole.
  function detailSpot(radius,draw){
    const sites=rand.shuffle(room.cells);
    for(const scale of [1,.76,.55]){
      for(const [x,y] of sites){
        const u=x+.5,v=y+.5;
        if(!fitsCap(cells,room,u,v,radius*scale,caps))continue;
        if(passages.some(([i,j])=>Math.hypot(i-x,j-y)<radius*scale+.42))continue;
        caps.push({x:u,y:v,radius:radius*scale});
        ctx.save();ctx.translate(u-cx,v-cy);ctx.scale(scale,scale);draw();ctx.restore();
        return true;
      }
    }
    return false;
  }
  const links=[...d.connections,...d.entrances].filter(c=>c.kind!=='secret'&&(c.a===room.id||c.b===room.id||c.roomId===room.id));
  const passages=links.flatMap(c=>c.path??[]).filter(p=>cells.has(key(...p)));
  const route=links.find(c=>c.required&&c.path)??links.find(c=>c.path);
  const path=route?.b===room.id?route.path.slice().reverse():route?.path;
  const exit=path?.find((p,i)=>i>0&&cells.has(key(...path[i-1]))&&!cells.has(key(...p)));
  const direction=exit?Math.atan2(exit[1]-room.cy,exit[0]-room.cx):0;
  // A concave room's nominal centre may be beside a notch. Fit a complete
  // inscription into its widest usable pocket before drawing the geometry.
  function inscription(radius){
    let best=-Infinity,spot;
    for(const [i,j] of room.cells){
      const x=i+.5,y=j+.5,offset=Math.hypot(x-cx,y-cy);
      if(radius-.24*offset<=best)continue;
      let reach=radius;
      for(const [u,v] of edge)reach=Math.min(reach,Math.hypot(x-u,y-v)-.5);
      // Prefer an empty ring, allowing the central shrine or altar to stay.
      for(const asset of room.assets){
        const dist=Math.hypot(asset.x-x,asset.y-y);
        if(dist>.88)reach=Math.min(reach,Math.max(radius*.46,dist-(asset.span===2?1.18:.73)));
      }
      if(reach-.24*offset>best){
        best=reach-.24*offset;spot={x,y,reach};
      }
    }
    if(!spot||spot.reach<.8)return;
    ctx.translate(spot.x-cx,spot.y-cy);
    const fit=Math.min(1,spot.reach/radius);
    ctx.scale(fit,fit);
  }
  const strength=.69+intensity*.51+rand()*.14;
  if(fullFloor.has(state)){
    ctx.translate(cx,cy);
    const r=Math.min(size*.42,4.5)*(.65+.35*intensity);
    if(intensity===1&&['ritual','cultists','sealed'].includes(state))inscription(r+.18);
    if(state==='ritual'||state==='cultists'){
      ctx.rotate(rand()*tau);
      if(state==='cultists'&&intensity<1){
        // Uneven coils of wax leading into the shrine.
        ctx.translate(r*.64,0);
        const spiral=Array.from({length:77},(_,i)=>polar(i*.16,.08+i*.012));
        stroke(spiral,.084,.79);
        for(let i=variant+4;i<77;i+=11){
          const [x,y]=spiral[i];
          stain(x,y,.27,.48);ring(x,y,.094,.039,.92,paper);
        }
      }else if(intensity<.55){
        ctx.translate(size*.26,0);
        stain(0,0,1.6,.29);
        ring(0,0,.81,.079,.77);
        stroke(Array.from({length:4+variant},(_,i)=>polar(i*tau/(3+variant),.57)),.065,.83);
        fracture(0,.78,Math.PI/2,1.75,.073,1);
      }else if(intensity<1){
        // Only a segment of the source inscription survives in adjacent rooms.
        const sweep=1.45+rand()*2.1;
        stain(r*.71,0,r*.67,.23);
        for(const radius of [r,r*.74]){
          ctx.beginPath();ctx.arc(0,0,radius,-sweep/2,sweep/2);
          ctx.globalAlpha=.79;ctx.lineWidth=.074;ctx.stroke();
        }
        const count=Math.ceil(r*sweep/1.1);
        for(let i=0;i<=count;i++){
          ctx.save();ctx.rotate(sweep*(i/count-.5));ctx.translate(r*.87,0);
          if(i%2)finish(new Path2D('M-.12 -.16C.18 -.19 .18 .19 -.12 .16Q.08 0 -.12 -.16Z'),.046,.92,ink);
          else ring(0,0,.13,.064,.86,paper);
          ctx.restore();
        }
        fracture(r*.74,0,Math.PI,r*.6,.068,1);
      }else sigil(r,state==='ritual'?7:5);
      if(state==='cultists'&&intensity===1)for(let i=0;i<5;i++){
        ctx.rotate(tau/5);stain(r,0,.47,.65);ring(r,0,.14,.05,.97,paper);
      }
    }else if(state==='ruined'){
      ctx.rotate(rand()*tau);
      ctx.translate(size*(rand()-.5)*.56,size*(rand()-.5)*.58);
      const count=2+variant;
      for(let i=0;i<count;i++)fracture(0,0,i*tau/count,size*(.34+rand()*.37),.04+.109*intensity,2);
      for(let i=0;i<=variant;i++){
        const [x,y]=polar(i*2.4,.44);
        stroke([[x-.28,y],[x-.09,y-.25],[x+.23,y-.13],[x+.16,y+.17]],.042,.65,ink);
      }
      flecks(23,r);
    }else if(state==='haunted'){
      ctx.rotate(rand()*tau);
      for(let i=0;i<2+variant;i++){
        const [x,y]=polar(i*tau/(2+variant),r*.64);
        ctx.save();ctx.translate(x,y);ctx.rotate(i*2.4);
        stain(0,0,1.34,.36);
        // Torn wisps, with a pale core and fine trailing ink filaments.
        const drift=.82+rand()*.46;
        ctx.scale(drift,drift);
        finish(new Path2D('M-.74 .34C-.14 .47 .56 -.6 .06 -.99C.96 -.58 .02 .11 .94 -.17C.3 .38 -.04 .05 -.74 .34Z'),.027,.36,paper);
        finish(new Path2D('M-1 .21C-.28 .32 .24 -.41 .08 -.69M-.56 .53C.12 .17 .57 .57 1.13 -.18M.43 -.33Q.61 -.84 .28 -1.03'),.036,.56);
        for(const [u,v] of [[-.67,.05],[.61,.41],[.79,.36]])ring(u,v,.037,.017,.58,ink);
        ctx.restore();
      }
    }else if(state==='undead'||state==='evacuated'||state==='outlaws'){
      if(state==='evacuated'){
        for(let j=0;j<=variant;j++)detailSpot(.76,()=>{
          ctx.rotate(rand()*tau);
          stroke([[-.48,-.37],[.26,-.37],[.49,-.16],[.49,.37],[-.48,.37]],.061,.86,paper);
          stroke([[.26,-.37],[.26,-.16],[.49,-.16]],.046,.84);
          for(const y of [-.15,.02,.19])stroke([[-.32,y],[rand()*.31,y]],.048,.71);
        });
      }else if(state==='outlaws'){
        detailSpot(.98,()=>{
          ctx.rotate(rand()-.5);stain(0,0,.97,.33);
          for(let j=0;j<4;j++)stroke([[j*.19-.26,-.18],[j*.19-.33,-.62]],.071,.86);
          stroke([[-.46,-.22],[.45,-.56]],.071,.86);
          if(variant===0){
            // Overlapping coins with a clipped rim.
            for(const [x,y] of [[-.28,.28],[.24,.19],[.07,.42]]){
              ring(x,y,.19,.045,.94,paper);
              ring(x,y,.105,.03,.66);
            }
          }else for(let j=0;j<=variant;j++){
            const x=(j-variant/2)*.41;
            if(variant===1){
              stroke([[x-.17,.11],[x+.17,.11],[x+.17,.45],[x-.17,.45]],.05,.93,paper);
              for(let k=-j;k<=j;k++)ring(x+k*.09,.28+k*.09,.028,.013,.99,ink);
            }else ring(x,.26+rand()*.24,.15,.05,.9,paper);
          }
        });
      }else{
        for(let j=0;j<(intensity>.6?2:1);j++)detailSpot(.87,()=>{
          ctx.rotate(rand()*tau);stain(0,0,.86,.5);
          if(variant===1){
            for(let i=-1;i<=2;i++)stroke([[i*.15,-.48],[i*.15+.08,.06],[i*.15-.05,.58-rand()*.32]],.071,.81);
          }else{
            ctx.globalAlpha=.89;
            ctx.scale(1.03,1.03);
            symbol(ctx,variant===0?'bones':'skull',setFor(d.settings),palette,variant);
          }
        });
      }
    }else if(state==='sealed'){
      ctx.rotate(direction);
      if(intensity<1)ctx.translate(r*.63,0);
      const radius=intensity===1?r*.89:Math.min(1,r*.45);
      const n=4+variant*2;
      for(const scale of [1,.8]){
        stroke(Array.from({length:n+1},(_,i)=>polar(i*tau/n,radius*scale)),.061,.76);
      }
      for(let i=0;i<n;i++){
        ctx.rotate(tau/n);
        ring(radius*.91,0,.16,.05,.91,paper);
        ring(radius*.91,0,.071,.04,.91,ink);
      }
      ring(0,0,radius*.48,.055,.71);
    }else if(state==='camp'){
      const fire=room.assets.find(a=>a.type==='firepit');
      if(fire){
        const radius=Math.min(1.04,fire.scale*.98+.23);
        ctx.save();ctx.translate(fire.x-cx,fire.y-cy);
        stain(0,0,1.55,.54);flecks(21,1.3);
        for(let i=0;i<10;i++){ctx.rotate(tau/10);ring(radius,0,.112,.044,.87,paper,.16);}
        ctx.restore();
      }
      for(let j=0;j<(intensity===1?2:1);j++)detailSpot(1.13,()=>{
        ctx.rotate((room.w>room.h?Math.PI/2:0)+rand()*.26-.13);
        // Folded quilt, rolled head and two loose corners.
        finish(new Path2D('M-.51 -.62L.49 -.61Q.43 -.18 .53 .06L.46 .78L.15 .71L-.49 .77Q-.39 .2 -.51 -.62Z'),.06,.88,paper);
        finish(new Path2D('M-.46 -.4Q-.65 -.65 -.48 -.81Q-.06 -.74 .47 -.82Q.63 -.63 .47 -.43Q.08 -.49 -.46 -.4Z'),.058,.9,paper);
        finish(new Path2D('M-.33 -.75L-.32 -.44M.29 -.75L.32 -.46M-.46 .56Q-.17 .47 .45 .57M-.43 .65L-.21 .61M.17 .7L.41 .56'),.039,.79);
        for(let i=0;i<=variant;i++){
          const y=-.21+i*.26;
          finish(new Path2D('M-.42 '+y+'q.2 .11 .55 .02'),.033,.55);
        }
      });
    }else{
      // Civic halls have their own dais and aisle. Leave the office floors clear.
      if((room.siteTheme??d.settings.theme)==='civic'){ctx.restore();return;}
      const formal=!yard&&['authority','worship','defense','knowledge'].includes(room.zone);
      if(room.shape==='cave'||!formal||size<7){
        // Tracks are drawn once for the whole route, including thresholds.
        detailSpot(.67,()=>{
          ctx.rotate(rand()*.5-.25);
          ctx.globalAlpha=.72;
          symbol(ctx,state==='garrison'?'shields':'candles',setFor(d.settings),palette,variant);
        });
        ctx.restore();return;
      }
      if(room.w>room.h)ctx.rotate(Math.PI/2);
      const end=Math.min(Math.max(room.w,room.h)/2-.62,size*.64)*(1-variant*.09);
      const width=state==='garrison'?.93:1.21;
      stroke([[-width,-end],[width,-end],[width,end],[-width,end]],.04,.32,ink);
      for(const sign of [-1,1])for(const x of [width,width-.14])stroke([[x*sign,-end],[x*sign,end]],.049,.68);
      for(const sign of [-1,1]){
        const y=sign*(end-.38);
        if(state==='garrison'){
          // Bound ends with brass studs and a short, worn fringe.
          for(const offset of [-.13,.13])stroke([[-.78,y+offset],[.78,y+offset]],.048,.78);
          for(const x of [-.54,0,.54])ring(x,y,.075,.035,.86,paper);
          for(let j=-5;j<=5;j++){
            const x=j*.145;
            stroke([[x,end*sign],[x+rand()*.05,sign*(end+.09+rand()*.12)]],.043,.62);
          }
        }else{
          for(let i=-6;i<=6;i++)stroke([[i*.18,end*sign],[i*.18,sign*(end+.16)]],.043,.71);
        }
      }
      if(state==='maintained')for(let v=0;v<end-.41;v+=1.32){
        for(const sign of v?[1,-1]:[1]){
          ctx.save();ctx.translate(0,v*sign);
          const sides=[4,6,8][variant];
          stroke(Array.from({length:sides+1},(_,i)=>polar(i*tau/sides,.55)),.053,.69);
          ring(0,0,.17,.045,.65,ink);ctx.restore();
        }
      }
    }
  }else{
    const sites=rand.shuffle(state==='abandoned'&&corners.length?corners:edge);
    const used=[];
    // Prefer free stretches of wall. Densely furnished rooms still get marks.
    const crowded=([x,y,angle])=>{
      const u=x-Math.sin(angle)*.85,v=y+Math.cos(angle)*.85;
      return room.assets.some(a=>Math.hypot(a.x-u,a.y-v)<1.34)||
        passages.some(([i,j])=>Math.hypot(i+.5-u,j+.5-v)<1.28);
    };
    sites.sort((a,b)=>Number(crowded(a))-Number(crowded(b)));
    for(const [x,y,a] of sites){
      if(yard&&['abandoned','collapsed','quartz','restoring','stripped'].includes(state))break;
      const busy=crowded([x,y,a]);
      if(busy&&used.length)break;
      if(busy&&['restoring','stripped','nesting'].includes(state))continue;
      if(used.some(p=>Math.hypot(p[0]-x,p[1]-y)<3.2))continue;
      const scale=Math.min(1.19,strength*Math.min(1,size/6)*(.8+rand()*.28))*(busy?.66:1);
      if(['nesting','restoring','stripped'].includes(state)){
        const depth=state==='nesting'?1.28:1.02;
        const u=x-Math.sin(a)*depth*scale,v=y+Math.cos(a)*depth*scale;
        const radius=(state==='restoring'?1.72:1.23)*scale;
        if(room.assets.some(p=>Math.hypot(p.x-u,p.y-v)<radius+(p.span===2?1.22:.72)))continue;
        if(passages.some(([i,j])=>Math.hypot(i+.5-u,j+.5-v)<radius+.38))continue;
        if(state==='nesting'&&edge.some(([i,j])=>Math.hypot(i-u,j-v)<1.06*scale))continue;
      }
      ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(scale,scale);
      if(state==='nesting')ctx.translate(0,.34);
      edgeMark(x,y,a,scale,(variant+used.length)%3);ctx.restore();used.push([x,y]);
      if(used.length>=Math.min(6,Math.ceil((room.w+room.h)*(.055+.126*intensity))))break;
    }
    if(!used.length){
      ctx.translate(cx,cy);
      stain(0,0,size*.39,.17);
      flecks(18,size*.4,.05);
      if(state==='restoring'||state==='stripped'){
        // A narrow gap can still hold a bundle of lumber or a pry scar.
        detailSpot(1.12,()=>{
          ctx.rotate((room.h>room.w?Math.PI/2:0)+rand()*.26-.13);
          ctx.scale(.62,.62);ctx.translate(0,-.85);
          edgeMark(0,0,0,1,1);
        });
      }
      if(!yard&&state==='nesting')detailSpot(1.43,()=>{
        ctx.translate(0,-.94);edgeMark(0,0,0,1,variant);
      });
    }
  }
  ctx.restore();
}


// Keep the centre of the route legible. Traces follow the local direction of
// travel and fade with distance from the source. Never reveal secret paths.
export function wearRoutes(ctx,d,level,field,palette,mono,clearance){
  const state=d.settings.condition,random=rng(d.seed+'/traces/'+level+'/'+state+'/'+(d.illustrationRevision||0));
  const ink=palette.ink;
  const kind=trackKind(d.settings);
  if(kind){
    trail(ctx,d,level,kind,palette,clearance);
    return;
  }
  const occupied=new Set(d.rooms.filter(r=>r.level===level).flatMap(r=>r.cells.map(p=>key(...p))));
  const drawn=new Set();
  for(const c of [...d.connections,...d.entrances]){
    if(c.level!==level||!c.path||c.kind==='secret')continue;
    const strength=Math.max(field.get(c.a??c.roomId)??0,field.get(c.b)??0);
    const outdoor=c.outdoor||d.levels[level].enclosure&&c.roomId;
    for(let i=1;i<c.path.length-1;i++){
      const [x,y]=c.path[i],id=key(x,y);
      if(occupied.has(id)||drawn.has(id)||random()>.15+.32*strength)continue;
      drawn.add(id);
      if(random()<.74)drawn.add(key(...c.path[i+1]));
      const [a,b]=c.path[i-1],[u,v]=c.path[i+1];
      ctx.save();ctx.translate(x+.5,y+.5);
      ctx.rotate(Math.atan2(v-b,u-a));
      const side=random()<.5?-1:1;
      const scale=.72+random()*.33;
      ctx.scale(scale,scale);
      if(!['flooded','marsh'].includes(state))ctx.rotate((random()-.5)*.46);
      const specks=['burned','collapsed','overgrown'].includes(state);
      const narrow=specks&&!outdoor&&clearance(x+.5,y+.5)<.93;
      if(narrow)ctx.scale(.61,.61);
      else ctx.translate(0,side*(outdoor?.58:.19));
      ctx.fillStyle=ctx.strokeStyle=ink;ctx.lineWidth=.057;
      ctx.globalAlpha=.38+strength*.37;
      const mark=(path,fill=false)=>{
        const shape=new Path2D(path);
        if(fill)ctx.fill(shape);else ctx.stroke(shape);
      };
      switch(state){
        case 'ritual':case 'cultists':case 'sealed':
          // Fallen wax and an occasional impression left by a signet.
          if(!mono)ctx.fillStyle=pigments[state];
          mark('M-.18 .02C-.21 -.16 -.04 -.22 .06 -.12S.26 -.04 .15 .1Q.08 .2 -.01 .14Q-.16 .19 -.18 .02M.21 -.13a.05 .05 0 1 0 .1 0a.05 .05 0 1 0 -.1 0',true);
          if(state==='sealed')mark('M-.1 0a.09 .09 0 1 0 .18 0a.09 .09 0 1 0 -.18 0');
          break;
        case 'haunted':mark('M-.48 0Q-.27 -.2 0 0T.46 0M-.32 .08Q-.18 -.01 .04 .11T.38 .06');break;
        case 'ruined':case 'ice':case 'blighted':
          mark('M-.5 .06L-.13 -.12L.02 .12L.14 .02L.5 .07M.02 .12L-.1 .23');break;
        case 'abandoned':case 'stripped':case 'restoring':
          mark(state==='restoring'?'M-.29 -.07H.31V.07H-.29ZM-.21 -.07V.07':'M-.25 -.11L.09 -.02M.05 .14L.29 .08');break;
        case 'flooded':case 'marsh':
          if(state==='flooded'&&d.environment?.state==='low'){mark('M-.21 0h.04M.12 .1h.1');break;}
          ctx.rotate(-Math.atan2(v-b,u-a));mark('M-.33 0Q-.18 -.09 0 0T.33 0M-.15 .14H.19');break;
        case 'roots':mark('M-.48 .02Q-.28 -.19 0 0T.5 .06M0 0L.09 -.11L.26 -.16');break;
        case 'quartz':mark('M-.24 .02L-.12 -.15L.13 -.1L.21 .06L.04 .16L-.19 .13ZM-.12 -.15L-.03 .04L.21 .06M-.03 .04L-.19 .13');break;
        case 'burned':case 'collapsed':case 'overgrown':
          ctx.rotate(random()*tau);
          for(let j=0,n=2+Math.floor(random()*2);j<n;j++){
            const radius=random()*(state==='overgrown'?.077:.055)+.038;
            const [x,y]=polar(j*tau/n,.115+random()*.078);
            ctx.beginPath();ctx.arc(x,y,radius,0,tau);
            if(state==='burned'||j%3===0)ctx.fill();else ctx.stroke();
          }
          break;
      }
      ctx.restore();
    }
  }
}
