import {rng,key} from '../core/random.js';

// Ground, shadow, wall facets, cut edge, open channel, glints.
const colours={
  wolf:['#ded0ab','#795c41','#a28d70','#433b2b','#856846','#fff1c0'],
  kobold:['#e6c299','#844521','#b2784b','#482c1e','#a86130','#ffe3ae'],
  basilisk:['#d4ddd0','#536b60','#899f92','#2d433e','#386764','#f0ffe1'],
  ghoul:['#d6cfbb','#766773','#998489','#403138','#676250','#d8eacb'],
  glacier:['#e2f3f4','#4c8299','#a8d6df','#244b62','#10394f','#faffff'],
  basalt:['#d0b7a1','#463b49','#736373','#2d2530','#ce4321','#ffe093'],
  tide:['#ece0bf','#527776','#8ab8ab','#284c4e','#26797c','#f4fff3'],
  spider:['#cdc7bb','#645b6c','#a7a1aa','#393342','#41354c','#fffbed'],
  dragon:['#e0c6a0','#8b5341','#bc9061','#482f26','#a7631c','#fff3af'],
  troll:['#d8d1af','#635f3c','#998458','#393b28','#685835','#f6dfad'],
  cavern:['#dbe1c6','#3e675e','#88a77b','#293f3a','#35695d','#c7fbc5'],
  caves:['#eee7d9','#827767','#c4b9a3','#483e34','#457b80','#fafaf2']
};
const channelTones={
  mine:['#cbb69a','#665244','#a99578','#312521','#231f20','#f5e7bc'],
  fortress:['#c2bbb2','#635b56','#a89a87','#302d2f','#1f2027','#ede0ca'],
  sewer:['#c0b89b','#69644b','#a5ad85','#3e4534','#50685b','#d9dfbb'],
  hideout:['#cfb791','#63554a','#9ab8b0','#30383c','#345965','#dfe9da']
};
const gray=['#fffefa','#676767','#c9c9c6','#211f1e','#424242','#ffffff'];
export function biome(theme,mono){
  if(Object.hasOwn(colours,theme))return mono?gray:colours[theme];
}

function mark(ctx,pts,fill,stroke,width=.035){
  ctx.beginPath();ctx.moveTo(...pts[0]);
  for(const p of pts.slice(1))ctx.lineTo(...p);
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function oval(x,y,w,h,rand,n=15){
  return Array.from({length:n},(_,i)=>{
    const a=i*Math.PI*2/n,k=.8+rand()*.32;
    return [x+Math.cos(a)*w*k,y+Math.sin(a)*h*k];
  });
}

// Draw the actual banks before the floor cutout. The paths that survive
// the cutout are exactly the spans carved by the passage router.
export function drawChannel(ctx,d,level,p){
  if(!level.rift)return;
  const theme=d.settings.theme;
  p??=d.settings.palette==='ink'?gray:channelTones[theme];
  if(!p)return;
  const {at,axis}=level.rift;
  const length=axis?level.width:level.height;
  const rand=rng(d.seed+'/channel/'+level.index),hot=d.settings.theme==='basalt',ice=d.settings.theme==='glacier';
  const point=(x,y)=>axis?[y,at+.5+x]:[at+.5+x,y];
  const banks=[[],[]],mono=p===gray;
  const gorge=['mine','fortress','cavern'].includes(theme);
  if(theme==='sewer'){
    ctx.save();
    const slab=(a,b,c,e,fill)=>mark(ctx,[[a,b],[c,b],[c,e],[a,e]].map(q=>point(...q)),fill,p[3],.062);
    slab(-3,-3,3,length+3,p[4]);
    for(const side of [-1,1]){
      for(let y=-3;y<length+3;y+=1.34){
        slab(side*2.38,y,side*3.12,y+1.34,p[0]);
        slab(side*2.1,y,side*2.38,y+1.34,p[1]);
        const x=side*rand()*2;
        mark(ctx,[[x,y],[x+.13,y+.56],[x,y+.86]].map(q=>point(...q)),null,p[2],.052);
      }
    }
    for(let y=rand()*9;y<length;y+=rand()*10+10){
      for(let j=0;j<4;j++)mark(ctx,[point(-2.45,y+j*.19),point(2.45,y+j*.19)],null,p[3],.105);
    }
    ctx.restore();return;
  }
  ctx.save();
  let drift=0,radius=2.6;
  for(let y=-3;y<length+4;y+=.42+rand()*.66){
    drift=Math.max(-1.9,Math.min(1.9,drift*.84+(rand()-.5)*1.32+Math.sin(y*.28)*.26));
    radius=Math.max(1.18,Math.min(3.75-Math.abs(drift)*.61,radius*.85+.36+rand()-.5));
    for(const i of [0,1])banks[i].push([drift+(i?1:-1)*(radius+rand()*.35),y]);
  }
  const ring=banks[0].concat(banks[1].slice().reverse()).map(q=>point(...q));
  mark(ctx,ring,p[4],p[3],.18);
  ctx.save();ctx.clip();
  if(hot){
    // Glowing seams between floating plates of cooling basalt.
    for(let y=-3;y<length+3;y+=.72){
      for(let x=-5;x<5;x+=.92){
        const u=x+rand()*.66,v=y+rand()*.41;
        const c=mono?p[1]:rand()<.45?'#702f2a':'#a6341c';
        mark(ctx,oval(u,v,.35+rand()*.46,.4+rand()*.52,rand,7).map(q=>point(...q)),c,mono?p[2]:'#ff912c',.09);
        if(rand()<.65)mark(ctx,[point(u-.52,v),point(u-.31,v+.44),point(u+.08,v+.55)],null,p[5],.062);
        if(rand()<.39)mark(ctx,oval(u,v,.37,.4,rand,6).map(q=>point(...q)),p[3],p[1]);
      }
    }
  }else{
    for(let j=0;j<length*6;j++){
      const x=rand()*9-4.5,y=rand()*(length+5)-2.5;
      ctx.globalAlpha=gorge?.055:ice?.17:.46;
      mark(ctx,[point(x,y),point(x+.13,y+.26),point(x+.06,y+.64)],null,p[2],rand()*.08+.02);
    }
    ctx.globalAlpha=1;
  }
  for(const [i,bank] of banks.entries()){
    const sign=i?-1:1;
    const lip=bank.map(([x,y],j)=>[x+sign*Math.min(Math.abs(banks[1-i][j][0]-x)*.4,ice?.4+rand()*1.11:.1+rand()*.28),y+.26]);
    for(let j=1;j<bank.length;j++){
      const a=bank[j-1],b=bank[j],c=lip[j],e=lip[j-1];
      mark(ctx,[a,b,c,e].map(q=>point(...q)),ice?rand.pick([p[1],p[2],p[1]]):p[3],p[3]);
      mark(ctx,[a,b,e].map(q=>point(...q)),ice?p[2]:p[1]);
      if(ice||rand()<.5)mark(ctx,[a,e].map(q=>point(...q)),null,p[5],.04);
    }
    if(!hot&&!ice&&!gorge)mark(ctx,lip.map(q=>point(...q)),null,p[5],.11);
  }
  ctx.restore();
  for(const [i,bank] of banks.entries()){
    const sign=i?1:-1;
    mark(ctx,bank.map(q=>point(...q)),null,ice?p[5]:p[3],.12);
    for(let j=1;j<bank.length;j++){
      if(theme==='cavern'&&rand()<.46){
        const [x,y]=bank[j],u=x-sign*rand()*1.2;
        const root=[bank[j-1],[u,y+.38],[u+sign*.16,y+.86],[x,y+1.52]].map(q=>point(...q));
        mark(ctx,root,null,p[3],.2);mark(ctx,root,null,p[2],.1);
      }
      const [x,y]=bank[j],end=x+sign*(.45+rand()*1.46);
      mark(ctx,[bank[j-1],[x,y],[end,y-.32]].map(q=>point(...q)),rand()<.5?p[2]:p[0],p[1],.04);
      if(rand()<.32)mark(ctx,[[end,y-.32],[end+sign*.26,y-.65],[end+sign*.74,y-.88]].map(q=>point(...q)),null,p[1],.04);
    }
  }
  ctx.restore();
}

// Faceted outer wall faces lie behind the walkable outline, so they cannot
// cover a doorway, an icon or the narrow centre of a passage.
export function drawBanks(ctx,walls,p,rand,theme,level){
  if(!p)return;
  ctx.save();
  for(const {a,b,door} of walls){
    if(door||level.rift&&Math.abs(a[level.rift.axis]-level.rift.at-.5)<(level.rift.river?8:3.8))continue;
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(!len)continue;
    const n=Math.ceil(len/1.15);
    const pt=(t,k)=>[a[0]+dx*t+dy*k/len,a[1]+dy*t-dx*k/len];
    for(let j=0;j<n;j++){
      const t=j/n,u=(j+1)/n;
      const depth=Math.min(.95,len+.24)*(theme==='glacier'?1.45:1)*(.52+rand()*.72);
      const tip=pt((t+u)/2,depth);
      mark(ctx,[pt(t,0),pt(t,.3),tip,pt(u,.42),pt(u,0)],p[2],p[3],.04);
      mark(ctx,[pt(t,0),pt(t,.3),tip],p[1]);
      mark(ctx,[tip,pt(u,.42),pt(u,0)],rand()<.38?p[0]:p[1]);
      if(theme==='glacier')mark(ctx,[pt(t,.26),tip,pt(u,.45)],null,p[5],.06);
    }
  }
  ctx.restore();
}

// Grow the wet or molten patch out from a quiet corner. Stop short of
// route cells so even small chambers retain their marked walking line.
function shoreline(d,r,x,y,w,h,rand){
  const free=new Set(r.cells.map(q=>key(...q)));
  free.delete(key(r.cx,r.cy));
  for(const link of [...d.connections,...d.entrances]){
    if(link.a===r.id||link.b===r.id||link.roomId===r.id)
      for(const q of link.path??[])free.delete(key(...q));
  }
  const clear=(u,v)=>free.has(key(Math.floor(u),Math.floor(v)));
  let origin,score=-Infinity;
  for(const [a,b] of r.cells){
    const u=a+.5,v=b+.5;
    if(!clear(u,v))continue;
    let value=-Math.hypot(x-u,y-v);
    for(const dx of [-1,0,1])for(const dy of [-1,0,1])if(clear(u+dx,v+dy))value+=.65;
    if(value>score){score=value;origin=[u,v];}
  }
  if(!origin)return;
  const [u,v]=origin;
  const edge=oval(u,v,w*.78,h,rand,32).map(([a,b])=>{
    let t=0;
    for(let j=1;j<=32;j++){
      const f=j/32;
      if(!clear(u+(a-u)*f,v+(b-v)*f))break;
      t=f;
    }
    return [u+(a-u)*t*.92,v+(b-v)*t*.92];
  });
  return {edge,u,v};
}

// Layer individual coin banks over the tribute steps, leaving small gaps
// between the heaps. Use the same engraved silhouettes for the ink finish.
export function dragonTreasure(ctx,d,r,mono){
  const rand=rng(d.seed+'/treasure/'+r.id),vault=/Hoard Vault/.test(r.purpose);
  const [ink,shadow,bronze,gold,shine,silver]=mono?
    ['#211f1e','#64615c','#aaa8a3','#e3e2de','#fffefa','#f5f5f3']:
    ['#4a2b13','#86411d','#c68024','#edb637','#fff2a3','#e1dfcf'];
  // The renderer already clips to the rounded floor contour.
  ctx.save();
  const cx=r.cx+.5,cy=r.cy+.5,angle=rand()*Math.PI*2;
  const piles=vault?7:2;
  const ring=(x,y,rx,ry,fill,line=.032)=>{
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=line;ctx.strokeStyle=ink;ctx.stroke();
  };
  const coin=(x,y,k=1)=>{
    const size=k*(.094+.058*rand());
    ring(x,y,size,size*.8,rand.pick([gold,bronze,gold,shine,silver]),.02);
    ctx.fillStyle=shine;ctx.fillRect(x-size*.65,y-size*.49,size*.68,.03);
  };
  const banks=Array.from({length:piles},(_,i)=>{
    const a=angle+i*2*Math.PI/piles,k=.185+rand()*.064;
    return {x:cx+Math.cos(a)*r.w*k,y:cy+Math.sin(a)*r.h*k,
      w:r.w*(vault ? .155+rand()*.094 : .15),h:r.h*(vault ? .15+rand()*.107 : .16)};
  }).sort((a,b)=>a.y-b.y);
  for(const {x,y,w,h} of banks){
    for(let i=0;i<w*h*6;i++){
      const a=rand()*6.283,k=1+rand()*.54;
      coin(x+w*k*Math.cos(a),y+h*k*Math.sin(a),.8);
    }
    const rim=oval(x,y,w,h,rand,24);
    for(const [k,dy,color] of [[1,.12,shadow],[.98,0,bronze],[.85,-.06,gold],[.58,-.15,shine]]){
      mark(ctx,rim.map(([u,v])=>[x+(u-x)*k,y+(v-y)*k+dy]),color,ink,.025);
    }
    for(let i=0;i<w*h*41;i++){
      const a=rand()*6.283,k=Math.sqrt(rand());
      coin(x+w*k*Math.cos(a),y+h*k*Math.sin(a));
    }
    // Stacks, bars and cut stones break the outlines of the coin banks.
    for(let i=0;i<(vault?10:3);i++){
      const x1=x+w*(rand()-.5)*1.55,y1=y+h*(rand()-.5)*1.5;
      ctx.save();ctx.translate(x1,y1);ctx.rotate(rand()*.9-.45);
      if(i%4===0){
        for(let j=0;j<3;j++){
          ctx.translate(.03,.16);
          mark(ctx,[[-.32,.06],[-.26,-.085],[.28,-.085],[.34,.06],[.3,.115],[-.29,.115]],gold,ink,.036);
          mark(ctx,[[-.26,-.05],[.25,-.05],[.29,.04],[-.27,.04]],shine,bronze,.025);
        }
      }else if(i%4===1){
        const n=rand.int(3,8);
        for(let j=0;j<n;j++)ring(0,-j*.069,.21,.126,j===n-1?shine:gold,.032);
      }else{
        const gem=mono?silver:rand.pick(['#277e78','#ab3547','#427aab','#824578']);
        const pts=[[-.24,0],[-.11,-.2],[.16,-.16],[.23,.08],[.02,.25],[-.15,.17]];
        mark(ctx,pts,gem,ink,.044);
        mark(ctx,[pts[0],pts[1],[.04,-.045],pts[2]],'#fffdf0',ink,.024);
        mark(ctx,[pts[4],[.04,-.045],pts[3]],null,ink,.028);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

export function caveFloor(ctx,d,r,p){
  if(!p)return;
  const theme=d.settings.theme,rand=rng(d.seed+'/strata/'+r.id);
  const name=r.purpose,cx=r.cx+.5,cy=r.cy+.5;
  const w=r.w*.43,h=r.h*.43,mono=p===gray;
  if(theme==='dragon'&&/Hoard|Coin|Tribute|Ransom|Trophy/.test(name))return dragonTreasure(ctx,d,r,mono);
  ctx.save();
  const clip=new Path2D();
  for(const [x,y] of r.cells)clip.rect(x,y,1,1);
  ctx.clip(clip);
  const side=rand()<.5?-1:1;
  const x=cx+side*w*.6,y=cy+h*(rand()-.5);
  if(theme==='glacier'||theme==='basalt'||theme==='tide'||theme==='caves'){
    const ice=theme==='glacier',hot=theme==='basalt',sea=theme==='tide';
    const lava=hot&&/Magma|Flow|Spill|Blister|Crater|Vent/.test(name);
    const water=sea&&!/Wreck|Cargo|Hull/.test(name)||ice&&/Melt|Brine|Dome|Mirror|Cascade|Icefall|Black Ice/.test(name);
    const glass=hot&&/Obsidian|Glass|Column/.test(name);
    if(ice){
      for(let i=0;i<r.w;i++){
        const a=cx+(rand()*2-1)*w,b=cy+(rand()*2-1)*h;
        ctx.globalAlpha=.48;
        mark(ctx,[[a,b],[a+.91,b-.35],[a+1.4,b-1.22],[a+2,b-1.46]],null,rand()<.5?p[5]:p[2],.055);
      }
      ctx.globalAlpha=1;
    }
    if(lava||water||glass){
      const pool=shoreline(d,r,x,y,w,h,rand);
      if(!pool){ctx.restore();return;}
      const {edge,u,v}=pool;
      mark(ctx,edge,glass?p[3]:lava?p[4]:ice?p[1]:p[4],p[3],.26);
      mark(ctx,edge,null,glass?p[1]:p[5],.09);
      ctx.save();ctx.clip();
      for(let i=0;i<r.w*r.h*.55;i++){
        const a=u+w*(rand()*1.65-.825),b=v+h*(rand()*2-1);
        if(glass){
          mark(ctx,[[a-.45,b],[a+.24,b-.85],[a+.38,b+.28],[a-.23,b+.68]],p[1],p[3]);
          mark(ctx,[[a-.45,b],[a+.24,b-.85],[a-.16,b+.08]],p[2]);
        }else if(lava){
          mark(ctx,oval(a,b,.18+rand()*.44,.13+rand()*.5,rand,7),mono?p[1]:rand()<.27?p[3]:'#982e1b',mono?p[2]:'#ff9b2e',.075);
          mark(ctx,[[a-.18,b+.24],[a,b+.35],[a+.28,b+.27]],null,p[5],.05);
        }else{
          mark(ctx,[[a-.27,b],[a,b-.07],[a+.34,b]],null,rand()<.3?p[5]:p[2],.046);
          if(ice&&rand()<.22)mark(ctx,oval(a,b,.4,.27,rand,5),p[2],p[5]);
        }
      }
      ctx.restore();
    }
  }else if(theme==='spider'){
    const large=/Mother|Snare|Larder|Brood/.test(name);
    const origin=[x,y],rays=large?11:7;
    const ends=Array.from({length:rays},(_,i)=>{
      const angle=(i+rand()*.3)*2*Math.PI/rays;
      return [Math.cos(angle)*w*(large?1.38:.65),Math.sin(angle)*h];
    });
    const point=([a,b],t)=>[x+a*t,y+b*t];
    for(const [ink,size] of [[p[1],.077],[p[5],.042]]){
      for(const ray of ends)mark(ctx,[origin,point(ray,1.25)],null,ink,size);
      for(let t=.16;t<1;t+=.18){
        const web=[];
        for(const [i,ray] of ends.entries()){
          const next=ends[(i+1)%rays];
          web.push(point(ray,t),point([(ray[0]+next[0])*.43,(ray[1]+next[1])*.43],t));
        }
        mark(ctx,[...web,web[0]],null,ink,size);
      }
    }
  }else if(theme==='troll'||theme==='cavern'||theme==='dragon'){
    ctx.globalAlpha=.29;
    for(let i=0;i<14;i++){
      const a=x+w*(rand()-.5),b=y+h*(rand()-.5);
      mark(ctx,oval(a,b,rand()*1.1,.27+rand()*.65,rand),rand.pick([p[1],p[2],p[4]]));
    }
    ctx.globalAlpha=.7;
    if(theme==='dragon')for(let i=0;i<3;i++)mark(ctx,[[x-1+i*.32,y+1],[x+i*.32,y],[x+.42+i*.32,y-1.23]],null,p[3],.09);
    if(theme==='troll')for(let i=0;i<52;i++){
      const a=x+3*(rand()-.5),b=y+3*(rand()-.5);
      mark(ctx,[[a,b],[a+rand()-.5,b+rand()-.5]],null,p[1],.05);
    }
  }
  ctx.restore();
}
