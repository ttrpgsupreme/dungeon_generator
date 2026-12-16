import {landmarkArea} from '../content/landmarks.js';
import {drawBridges} from './bridges.js';
import {drawCuriosity} from './curiosities.js';
import {curiositySite} from './curiosity-site.js';
import {riverCourse} from './river.js';
import {haulageLine,railSamples} from '../core/railway.js';
import {symbol,setFor} from './symbols.js';
import {rng,key} from '../core/random.js';

const pigments={
  garden:'#5f804d',fountain:'#468986',terraces:'#548d88',columns:'#9d815f',roots:'#795335',caps:'#428471',
  vein:'#bc842c',turntable:'#95633b',forgeSeal:'#bf8739',knots:'#588181',casting:'#cc592f',kiln:'#bf562e',
  sluice:'#65836d',settling:'#6e815b',tanks:'#548f9a',coil:'#b96c40',stains:'#697e44',grist:'#ac803d',
  pontoon:'#48828a',heraldry:'#9a443e',sun:'#d49936',rose:'#9a554f',eclipse:'#654268',stars:'#435a7a',
  orbits:'#515979',atlas:'#487f89',tombs:'#77717c',tablets:'#877677',hearth:'#c25e32',dais:'#c08b2d',
  wallow:'#947040',bundles:'#806e87'
};

function stroke(ctx,points,color,width){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const q of points.slice(1))ctx.lineTo(...q);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}

// A feature is a floor treatment. Keep the existing furniture, lighting,
// room number and condition layers above it. Clip irregular room outlines.
export function drawLandmark(ctx,d,r,p,mono,lights){
  const k=r.extraFeatures?.find(f=>f.motif)?.motif;
  if(!k||k==='drill'||r.purpose==='Inner Bailey')return;
  const rand=rng(d.seed+'/feature/'+r.id+'/'+k);
  const ink=p.ink,paper=p.floor,tint=p.faint;
  const accent=mono?'#82817d':k==='caps'&&d.settings.theme==='spider'?'#c7becd':pigments[k]??'#986947';
  const gold=mono?paper:'#e3bc6e',light=mono?paper:'#fff5d6';
  const area=landmarkArea(r);
  const radius=area?Math.min(area.width,area.height)*.45:Math.min(r.w,r.h)*.395;
  const long=area?Math.max(area.width,area.height)*.44/radius:Math.max(r.w,r.h)*.4/radius;
  const vertical=r.h>r.w,ox=r.cx+.5,oy=r.cy+.5;
  const point=([a,b])=>vertical?[ox-b*radius,oy+a*radius]:[ox+a*radius,oy+b*radius];
  const polar=(t,s=1,x=0,y=0)=>[x+Math.cos(t)*s,y+Math.sin(t)*s];
  const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*2*Math.PI/n,i));
  const line=(pts,c=ink,w=.035)=>stroke(ctx,pts.map(point),c,w*radius);
  const shape=(pts,fill,c=ink,w=.022)=>{
    const first=point(pts[0]);ctx.beginPath();ctx.moveTo(...first);
    for(const q of pts.slice(1))ctx.lineTo(...point(q));
    ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(c){ctx.strokeStyle=c;ctx.lineWidth=w*radius;ctx.stroke();}
  };
  const box=(x,y,a,b,...args)=>shape([[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b]],...args);
  const oval=(x,y,a,b,fill,c=ink,w=.022,n=32)=>shape(loop(n,t=>[x+a*Math.cos(t),y+b*Math.sin(t)]),fill,c,w);
  const disk=(x,y,s,...args)=>oval(x,y,s,s,...args);
  const dot=(x,y,s,c)=>disk(x,y,s,c,null,0,9);
  const facet=(x,y,s,n,fill)=>shape(loop(n,t=>polar(t,s*(.73+rand()*.47),x,y)),fill);
  const spoke=(t,a,b,c,w)=>line([polar(t,a),polar(t,b)],c,w);
  const border=(s,c=ink,w=.02)=>disk(0,0,s,null,c,w);
  ctx.save();
  const clip=new Path2D();
  for(const [x,y] of r.cells)clip.rect(x,y,1,1);
  ctx.clip(clip);
  ctx.globalAlpha=mono?.64:.74;
  if(k.startsWith("inn-")){
    const spot=curiositySite(d,r,lights);
    if(spot)drawCuriosity(ctx,spot,p,mono);
    ctx.restore();return;
  }
  if(area){
    ctx.beginPath();ctx.rect(area.x,area.y,area.width,area.height);ctx.clip();
  }
  const spin=rand()*Math.PI*2;
  switch(k){
    case 'hours':{
      for(const s of [.84,.96])border(s,ink,.022);
      for(let i=0;i<60;i++)spoke(i*Math.PI/30,i%5?.9:.84,.96,ink,i%5?.012:.025);
      for(const side of [-1,1]){
        box(0,side*.61,.4,.048,gold);
        shape([[-.33,side*.55],[.33,side*.55],[0,0]],accent);
        shape([[-.23,side*.45],[.23,side*.45],[0,side*.16]],gold);
      }
      break;
    }
    case 'moons':{
      border(.76,ink,.02);border(.95,accent,.036);
      for(let i=0;i<8;i++){
        const [x,y]=polar(i*Math.PI/4,.75);
        disk(x,y,.183,ink);
        const points=[];
        for(let j=0;j<=20;j++){
          const t=Math.PI*j/20;
          points.push([x+.15*Math.sin(t)*(i>4?-1:1),y+.15*Math.cos(t)]);
        }
        for(let j=20;j>=0;j--){
          const t=Math.PI*j/20;
          points.push([x+.15*Math.sin(t)*Math.cos(i*Math.PI/4)*(i>4?-1:1),y+.15*Math.cos(t)]);
        }
        shape(points,light,null);
      }
      break;
    }
    case 'storm':{
      border(.94,ink,.02);border(.86,gold,.046);
      for(let i=0;i<7;i++){
        const t=i*2*Math.PI/7;
        const bolt=[polar(t,.17),polar(t+.25,.56),polar(t-.1,.45),polar(t+.18,.9)];
        line(bolt,ink,.092);line(bolt,gold,.045);
        const [x,y]=bolt.at(-1);disk(x,y,.063,light);
      }
      break;
    }
    case 'garden':
      for(const i of [-1,1])for(const j of [-1,1]){
        const x=i*long*.54,y=j*.55,a=long*.34;
        box(x,y,a,.32,tint);box(x,y,a-.045,.27,accent);
        if(d.settings.theme==='palace'){
          const path=loop(48,t=>[x+Math.cos(t)*a*.72,y+.18*Math.sin(t*2)]);
          line([...path,path[0]],ink,.09);line([...path,path[0]],gold,.052);
          dot(x,y,.052,paper);continue;
        }
        for(let u=x-a+.14;u<x+a-.07;u+=.16)for(const v of [-.14,0,.14]){
          const leaf=mono?paper:rand.pick(['#bbc887','#94aa65','#527046']);
          facet(u,y+v,.082,6,leaf);dot(u-.02,y+v-.02,.025,rand()<.3?gold:paper);
        }
      }
      disk(0,0,.19,paper);disk(0,0,.13,accent);break;
    case 'fountain':case 'settling':case 'vats':case 'tanks':{
      const pair=k==='vats'||k==='tanks';
      for(const sign of pair?[-1,1]:[0]){
        const y=sign*.52;
        if(k==='tanks'&&d.settings.theme==='alchemy'){
          for(const x of [-long*.6,0,long*.6]){
            oval(x,y,.255,.4,tint);oval(x,y,.209,.34,accent);
            for(let i=0;i<5;i++)dot(x+rand()*.18-.09,y+rand()*.42-.21,.028,light);
          }
        }else if(k==='tanks'){
          for(let n=0;n<4;n++)box(0,y,long*(.91-n*.055),.39-n*.045,n===3?accent:n%2?tint:paper);
        }else{
          const s=pair?.4:.91;
          for(const x of pair?[-long*.5,long*.5]:[0]){
            disk(x,y,s,tint);disk(x,y,s*.89,paper);disk(x,y,s*.78,accent);
            for(let j=0;j<12;j++){
              const t=j*Math.PI/6;
              line([polar(t,s*.79,x,y),polar(t,s*.99,x,y)],ink,.015);
              const [u,v]=polar(t,s*(.38+rand()*.28),x,y);
              line([[u-.04,v],[u+.04,v]],light,.016);
            }
          }
        }
        if(!pair){
          disk(0,0,.45,k==='settling'?tint:paper);disk(0,0,.33,accent);
          if(k==='settling')for(const t of [spin,spin+Math.PI]){spoke(t,.1,.86,ink,.09);spoke(t,.1,.86,paper,.045);}
          disk(0,0,.14,paper);dot(0,0,.07,accent);
        }
      }
      break;
    }
    case 'terraces':case 'wallow':case 'stains':{
      const edge=loop(36,t=>[long*(.74+.12*Math.sin(3*t)+rand()*.09)*Math.cos(t),(.78+.13*Math.sin(5*t)+rand()*.08)*Math.sin(t)]);
      for(let i=0;i<5;i++){
        const scale=1-i*.17;
        shape(edge.map(([x,y])=>[x*scale+i*.04,y*scale]),i%2?tint:accent,i%2?ink:light);
      }
      for(let i=0;i<37;i++){
        const x=(rand()-.5)*long*1.8,y=(rand()-.5)*1.55;
        if(k==='wallow')line([[x,y],[x+rand()*.17,y-.12]],ink,.016);
        else if(k==='stains')facet(x,y,.027+rand()*.074,5,gold);
        else line([[x-.07,y],[x+.06,y]],paper,.018);
      }
      break;
    }
    case 'columns':case 'caps':case 'bundles':
      for(const side of [-1,1])for(let j=0;j<4;j++){
        const x=(j-1.5)*long*.49+(rand()-.5)*.22,y=side*(.28+rand()*.45),s=.093+rand()*.128;
        if(k==='columns'){
          facet(x,y,s*1.3,9,tint);facet(x,y,s,7,accent);facet(x-.03,y-.03,s*.6,6,paper);
          for(let i=0;i<4;i++)facet(x+rand()*.38-.19,y+rand()*.39-.2,.018+rand()*.043,5,tint);
        }else if(k==='bundles'){
          line([[x-.24,side],[x,y],[x+.22,side]],ink,.022);
          oval(x,y,s*.65,s*1.36,paper);
          for(let m=-2;m<=2;m++)line([[x-s*.54,y+s*(m*.38-.17)],[x+s*.54,y+s*(m*.38+.17)]],accent,.03);
        }else{
          for(const [u,v,a] of [[x-.14,y+.11,s*.52],[x+.13,y+.15,s*.6],[x,y,s]]){
            disk(u,v,a,accent);dot(u-a*.26,v-a*.32,a*.25,light);dot(u+a*.34,v+a*.21,a*.16,light);
          }
        }
      }
      break;
    case 'roots':case 'vein':{
      function branch(x,y,t,len,depth){
        const mid=polar(t,len*.56,x,y),end=polar(t+rand()*.65-.32,len,x,y);
        const path=[[x,y],mid,end],s=.039*depth;
        line(path,ink,s+.028);line(path,accent,s);line(path,light,s*.16);
        if(k==='vein'&&rand()<.53)facet(...mid,.05+rand()*.08,5,gold);
        if(depth>1)for(const side of [-1,1])branch(...end,t+side*(rand()*.58+.14),len*.69,depth-1);
      }
      if(k==='roots'){
        loop(7,t=>branch(0,0,t+spin,.41,4));
        facet(0,0,.3,11,accent);border(.19,light);
      }else branch(-long,.4,-.25,long*.69,5);
      break;
    }
    case 'casting':case 'sluice':case 'coil':{
      const runs=[];
      if(k==='coil'){
        runs.push(loop(145,t=>polar(t*4,.1+t*.13)));
      }else{
        runs.push([[-long,0],[long,0]]);
        for(let x=-long*.75;x<long*.85;x+=.45)for(const sign of [-1,1]){
          runs.push([[x,0],[x+.12,sign*.62]]);
          if(k==='casting'){
            box(x+.12,.73*sign,.115,.18,tint);
            box(x+.12,.73*sign,.076,.145,d.settings.theme==='foundry'?accent:gold);
          }
        }
      }
      for(const [c,s] of [[ink,.147],[accent,.104],[light,.022]])for(const path of runs)line(path,c,s);
      if(k==='sluice')for(let x=-long;x<long;x+=.18)line([[x,-.13],[x,.13]],ink,.033);
      break;
    }
    case 'turntable':case 'forgeSeal':case 'grist':case 'winch':
      disk(0,0,.92,tint);disk(0,0,.8,accent);border(.65,paper);
      loop(k==='grist'?20:12,t=>{
        if(k==='forgeSeal')shape([polar(t-.11,.73),polar(t-.09,.99),polar(t+.09,.99),polar(t+.11,.73)],gold);
        else if(k==='grist')line([polar(t,.23),polar(t+.2,.75)],ink,.028);
        else spoke(t,.18,.79,ink,k==='winch'?.072:.021);
        dot(...polar(t,.86),.028,ink);
      });
      disk(0,0,.23,paper);disk(0,0,.12,ink);
      if(k==='turntable'&&d.settings.theme!=='mine')for(const s of [-.17,.17]){
        line([[-long,s],[long,s]],ink,.09);line([[-long,s],[long,s]],paper,.03);
      }
      break;
    case 'boards':case 'tablets':case 'grilles':case 'sieves':case 'tombs':{
      const tiles=k==='boards',nx=tiles?8:k==='tombs'?2:4,ny=tiles?8:k==='tablets'?5:2;
      const a=(tiles?.84:long*.89)/nx,b=.84/ny;
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
        const x=(2*i+1-nx)*a,y=(2*j+1-ny)*b;
        if(tiles){box(x,y,a,b,(i+j)%2?accent:paper);continue;}
        box(x,y,a*.85,b*.87,tint);box(x,y,a*.7,b*.74,paper);
        if(k==='tombs'){
          shape([[x-a*.48,y],[x,y-b*.5],[x+a*.48,y],[x,y+b*.5]],accent);
          dot(x,y,.062,paper);
        }else if(k==='tablets'){
          for(const dy of [-.3,0,.3])line([[x-a*.48,y+dy*b],[x+a*(rand()*.37+.17),y+dy*b]],ink,.02);
        }else for(let u=-.56;u<.65;u+=.24){
          line([[x+a*u,y-b*.74],[x+a*u,y+b*.74]],ink,.031);
          if(k==='sieves')line([[x-a*.7,y+b*u],[x+a*.7,y+b*u]],accent,.021);
        }
      }
      break;
    }
    case 'pontoon':case 'hatch':{
      const dock=k==='pontoon';
      if(dock){
        box(0,.63,long,.36,accent);
        for(let i=0;i<34;i++){
          const x=long*(rand()*1.8-.9),y=.36+rand()*.57;
          line([[x,y],[x+.14,y]],paper,.02);
        }
      }
      const n=Math.ceil(long*6),a=long*.85/n;
      for(let i=0;i<n;i++)box((2*i+1-n)*a,dock?.24:0,a,dock?.32:.58,dock?gold:accent);
      for(const sign of [-1,1]){
        if(dock)for(const x of [-.7,0,.7])disk(x*long,.24+sign*.32,.079,tint);
        else box(0,.4*sign,long*.9,.049,ink);
      }
      if(!dock)disk(long*.55,0,.1,tint);
      else for(const s of [-1,1]){
        line([[s*long*.53,.56],[s*long*.45,.73],[s*long*.22,.81]],ink,.024);
        disk(s*long*.22,.81,.052,gold);
      }
      break;
    }
    case 'track':{
      const rim=t=>[Math.cos(t)*long*.81,Math.sin(t)*.75];
      ctx.save();
      for(const width of [.42,.29,.17]){
        ctx.globalAlpha=.13;
        line(loop(97,(_,i)=>rim(i*Math.PI/48)),accent,width);
      }
      loop(62,(t,i)=>{
        const [x,y]=rim(t);
        const shift=(i%2?1:-1)*.047;
        ctx.globalAlpha=.17+rand()*.26;
        const u=x+shift*Math.cos(t),v=y+shift*Math.sin(t);
        line([[u,v],[u-.05*Math.sin(t),v+.05*Math.cos(t)]],ink,.025);
      });
      ctx.restore();break;
    }
    case 'ring':case 'dais':
      for(let j=0;j<4;j++)oval(0,0,long*(.98-j*.115),.91-j*.105,j%2?paper:accent);
      if(k==='ring')loop(14,t=>dot(Math.cos(t)*long*.96,Math.sin(t)*.9,.05,ink));
      break;
    case 'kiln':case 'hearth':
      if(k==='kiln'){
        for(const sign of [-1,1])for(let j=0;j<5;j++){
          box(sign*.82,(j-2)*.32,.13,.145,accent);
          box((j-2)*.29,sign*.86,.132,.093,tint);
        }
      }
      disk(0,0,.83,tint);disk(0,0,.59,ink);
      loop(18,t=>line([polar(t,.59),polar(t,.83)],ink,.024));
      for(let i=0;i<46;i++){
        const [x,y]=polar(rand()*6.28,rand()*.47);
        facet(x,y,.055+rand()*.09,6,rand.pick([gold,accent,ink]));
      }
      break;
    case 'atlas':case 'stars':case 'orbits':
      disk(0,0,.96,accent);border(.9,light);
      if(k==='atlas'){
        for(const width of [.3,.65]){oval(0,0,width,.9,null,light,.012);oval(0,0,.9,width,null,light,.012);}
        for(const [x,y,s] of [[-.33,-.32,.37],[.28,.22,.45],[-.52,.42,.16],[.51,-.48,.13]])facet(x,y,s,17,gold);
      }else if(k==='orbits'){
        for(let i=0;i<5;i++){
          const s=.21+i*.15; border(s,light,.015);disk(...polar(rand()*6.28,s),.058,gold);
        }
        dot(0,0,.12,gold);
      }else{
        for(let i=0;i<5;i++){
          const path=Array.from({length:5},(_,j)=>polar(i*1.26+rand()*.9,.2+j*.16));
          line(path,light,.015);for(const q of path)dot(...q,rand()*.035+.024,gold);
        }
      }
      break;
    case 'heraldry':
      shape([[-.78,-.82],[.78,-.82],[.71,.29],[.44,.64],[0,.96],[-.44,.64],[-.71,.29]],accent);
      shape([[0,-.76],[.71,-.76],[.67,0],[0,0]],gold);
      shape([[0,0],[0,.85],[-.4,.58],[-.65,.26],[-.67,0]],gold);
      for(const [x,y] of [[-.36,-.4],[.3,.3]])shape(loop(12,(t,i)=>polar(t,i%2?.09:.21,x,y)),paper);
      break;
    case 'sun':case 'rose':case 'eclipse':case 'bones':case 'knots':
      disk(0,0,.95,tint);disk(0,0,.87,paper);
      const petal=k==='rose'&&d.settings.theme==='crypt'?ink:accent;
      loop(k==='bones'?18:12,(t,i)=>{
        if(k==='bones'){
          spoke(t,.45,.8,ink,.065);spoke(t,.45,.8,paper,.04);
          for(const s of [.44,.8])disk(...polar(t,s),.055,paper);
        }else if(k==='knots'){
          const path=[polar(t,.76),polar(t+.41,.26),polar(t+1.047,.76)];
          line(path,ink,.105);line(path,accent,.067);
        }else shape([polar(t,.14),polar(t-.21,.52),polar(t,i%2&&k==='sun'?.65:.86),polar(t+.21,.52)],i%2?petal:gold);
      });
      disk(0,0,.29,k==='eclipse'?ink:gold);
      if(k==='eclipse')disk(.13,-.04,.24,paper);
      break;
  }
  ctx.restore();
}

// Use actual corridor centre lines for the working routes, never a straight
// line between room centres. Concealed passages keep their ordinary finish.
export function drawWorks(ctx,d,level,p,mono,floor,lights=[]){
  const theme=d.settings.theme;
  const rail=theme==='mine',water=theme==='sewer';
  if(!level.rift&&!rail&&!water)return;
  const rooms=new Map(d.rooms.filter(r=>r.level===level.index).map(r=>[r.id,r]));
  const occupied=new Set([...rooms.values()].flatMap(r=>r.cells.map(q=>key(...q))));
  const seen=new Set();
  const river=level.rift?.river?riverCourse(d,level):null;
  if(river)drawBridges(ctx,d,level,river,p,mono);
  ctx.save();ctx.globalAlpha=.76;
  for(const link of [...d.connections,...d.entrances]){
    if(!link.path||link.level!==level.index||link.kind==='secret')continue;
    const uses=[link.a,link.b,link.roomId].map(id=>rooms.get(id)?.purpose??'');
    const working=water&&uses.every(name=>!name||/Outfall|Sluice|Tank|Basin|Filter|Storm Drain/.test(name));
    for(let j=1;j<link.path.length-1;j++){
      const q=link.path[j],id=key(...q);
      if(occupied.has(id))continue;
      const bridge=river?Math.abs(q[river.axis]+.5-river.center(q[1-river.axis]+.5))<=river.radius(q[1-river.axis]+.5)+1.2:
        level.rift&&Math.abs(q[level.rift.axis]-level.rift.at)<=4;
      if(!bridge&&!working)continue;
      const a=link.path[j-1],b=link.path[j+1];
      const dx=q[0]-a[0],dy=q[1]-a[1],ex=b[0]-q[0],ey=b[1]-q[1];
      const point=(u,v)=>[q[0]+.5+u*dx-v*dy,q[1]+.5+u*dy+v*dx];
      const path=v=>[point(-.5,v),point(0,v),[q[0]+.5+ex*.5-v*ey,q[1]+.5+ey*.5+v*ex]];
      if(bridge&&!seen.has(id)){
        seen.add(id);
        if(river||d.settings.bridgeStyle==='none')continue;
        const wood=rail||theme==='hideout',root=theme==='cavern';
        if(wood||root||water||theme==='fortress'){
          for(const t of [-.32,0,.32]){
            const half=river&&level.enclosure?Math.max(.72,(link.width??1)/2):.41;
            const ends=[point(t,-half),point(t,half)];
            stroke(ctx,ends,p.ink,.31);stroke(ctx,ends,mono?p.faint:wood?'#b98b5c':root?'#79875b':p.faint,.26);
          }
        }
        if(root)for(const s of [-1,1])stroke(ctx,[point(-.5,.15*s),point(0,.29*s),point(.5,.15*s)],p.ink,.061);
      }
      if(working&&!bridge){
        stroke(ctx,path(0),p.ink,.49);stroke(ctx,path(0),mono?p.faint:'#719485',.38);
        stroke(ctx,[point(-.28,-.05),point(.04,.02)],p.floor,.04);
      }
    }
  }
  if(rail){
    const samples=railSamples(haulageLine(d,level.index),d.entrances.find(e=>e.level===level.index),floor);
    if(samples.length>1){
      const offset=({x,y,angle},s)=>[x-Math.sin(angle)*s,y+Math.cos(angle)*s];
      ctx.globalAlpha=.94;
      for(let i=2;i<samples.length;i+=5){
        const s=samples[i];
        stroke(ctx,[offset(s,-.47),offset(s,.47)],mono?p.ink:'#805738',.13);
      }
      for(const side of [-.26,.26]){
        const line=samples.map(s=>offset(s,side));
        stroke(ctx,line,p.ink,.105);stroke(ctx,line,mono?p.floor:'#c3b9a4',.034);
      }
      let last=-100;
      for(let i=20;i<samples.length-15;i+=5){
        const {x,y,angle}=samples[i];
        if(i-last<135||lights.some(l=>l.fixture.symbol&&Math.hypot(l.x-x,l.y-y)<1.28)||occupied.has(key(Math.floor(x),Math.floor(y)))||
          level.rift&&Math.abs([x,y][level.rift.axis]-level.rift.at)<5||
          samples.slice(i-12,i+13).some(s=>s.angle!==angle||occupied.has(key(Math.floor(s.x),Math.floor(s.y)))))continue;
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(1.45,1.12);
        // Keep the sleepers and rails behind the cart even with translucent ink.
        ctx.globalAlpha=1;
        symbol(ctx,'orecart',setFor(d.settings),p);ctx.restore();
        last=i;
      }
    }
  }
  ctx.restore();
}
