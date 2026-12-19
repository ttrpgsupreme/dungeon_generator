import {petrified} from '../content/fixtures.js';
import {dragonType} from '../content/dragons.js';
import {approachPlan} from '../core/approach.js';
import {rng} from '../core/random.js';

// Bedrock, reflected rock light, floor, pool of light, edge shadow.
const colours={
  ghoul:['#171615','#71685b','#60594c','#d1c58f','#261d20'],
  fire:['#101124','#575477','#4e4b67','#959ac4','#171128'],
  water:['#051923','#326175','#466879','#9cdacd','#0d2235'],
  frost:['#111c36','#51749b','#83a9bd','#eafaff','#253c68'],
  storm:['#141327','#4c4a79','#514b6e','#bfb8ee','#211a39'],
  earth:['#241918','#86624c','#8b6d52','#e7c185','#291b1a'],
  troll:['#081f23','#456255','#456454','#abc476','#0e2828'],
  spider:['#11141d','#555969','#434e5c','#93b6b5','#161725'],
  wolf:['#261f1d','#836b51','#896c4d','#e9be7d','#39261e'],
  kobold:['#211918','#996046','#855442','#ffbc65','#3a1f1b'],
  basilisk:['#101d20','#506761','#536154','#b7c395','#1a2b2a']
};
export const lairPalette=s=>colours[s.theme==='dragon'?dragonType(s):s.theme];
const tau=Math.PI*2;
function wash(c,x,y,r,col,alpha){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col+'00');
  c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function oval(c,x,y,a,b,col,alpha=1,rotation=0){
  c.beginPath();c.ellipse(x,y,a,b,rotation,0,tau);
  c.fillStyle=col;c.globalAlpha=alpha;c.fill();
}
function stroke(c,path,col,width,alpha=1){
  c.strokeStyle=col;c.lineWidth=width;c.globalAlpha=alpha;c.stroke(path);
}
function fill(c,path,col,alpha=1){
  c.fillStyle=col;c.globalAlpha=alpha;c.fill(path);
}
export function rock(c,x,y,r,rand,tone,light){
  const shape=new Path2D(),n=rand.int(5,8);
  for(let i=0;i<n;i++){
    const a=(i+rand()*.39)*tau/n,k=r*(.7+rand()*.48);
    shape.lineTo(x+k*Math.cos(a),y+k*Math.sin(a));
  }
  shape.closePath();
  const g=c.createLinearGradient(x-r,y-r,x+r,y+r);
  g.addColorStop(0,light);g.addColorStop(.44,tone);g.addColorStop(1,'#110f1b');
  stroke(c,shape,'#0f0d17',r*.23,.76);fill(c,shape,g);
  c.save();c.clip(shape);
  const facet=new Path2D();facet.moveTo(x-r,y-r);facet.lineTo(x+.13*r,y-.17*r);
  facet.lineTo(x+r,y-.53*r);facet.lineTo(x+r,y-r);
  fill(c,facet,light,.36);
  oval(c,x+.38*r,y+.47*r,.68*r,.21*r,'#13121c',.34,-.49);
  c.restore();
}
export function lairBackground(c,d,level,walls,desk){
  const [dark,tone,,light]=lairPalette(d.settings);
  const rand=rng(d.seed+'/crags/'+level.index);
  c.save();
  c.fillStyle=dark;c.fillRect(-2,-2,level.width+4,level.height+4);
  for(let i=0;i<level.width*level.height/23;i++)
    wash(c,rand()*level.width,rand()*level.height,3+rand()*6,tone,.12);
  if(desk){
    // Feather the cutaway into the editor desk without affecting exports.
    c.save();c.globalCompositeOperation='destination-out';
    for(const [x,y,dx,dy] of [[-2,-2,6,0],[-2,-2,0,6],[level.width+2,0,-6,0],[0,level.height+2,0,-6]]){
      const fade=c.createLinearGradient(x,y,x+dx,y+dy);
      fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
      c.fillStyle=fade;c.globalAlpha=1;c.fillRect(-2,-2,level.width+4,level.height+4);
    }
    c.restore();
  }
  if(!level.index)for(const e of d.entrances){
    const {x,y,dx,dy,depth}=approachPlan(d,e);
    for(let i=0;i<depth+3;i+=1.4)wash(c,x+i*dx,y+i*dy,7.6,tone,.41);
  }
  const ledge=new Path2D();
  for(const {a,b,door} of walls)if(!door){ledge.moveTo(...a);ledge.lineTo(...b);}
  for(const [width,col,alpha] of [[3.5,dark,.25],[2.5,tone,.12],[1.65,dark,.75],[1.24,tone,.76]])
    stroke(c,ledge,col,width,alpha);
  for(const {a,b,door} of walls){
    if(door)continue;
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*2);
    for(let i=0;i<n;i++){
      const t=(i+rand())/n,x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);
      for(let j=0;j<5;j++){
        const span=1+j*.68;
        rock(c,x+(rand()-.5)*span,y+(rand()-.5)*span,.12+rand()*(.85-j*.13),rand,tone,light);
      }
    }
  }
  c.restore();
}

// A smooth irregular perimeter shared by pools, calderas and collapsed pits.
function basin(rand,x,y,w,h){
  const points=[],phase=rand()*tau;
  for(let i=0;i<24;i++){
    const a=i*tau/24,k=.92+.14*Math.sin(a*3+phase)+.09*Math.sin(a*5)+rand()*.11;
    points.push([x+Math.cos(a)*w*k,y+Math.sin(a)*h*k]);
  }
  const path=new Path2D();
  for(let i=0;i<=24;i++){
    const [u,v]=points[i%24],[a,b]=points[(i+1)%24];
    if(!i)path.moveTo((a+u)/2,(b+v)/2);
    else path.quadraticCurveTo(u,v,(a+u)/2,(b+v)/2);
  }
  path.closePath();return path;
}

// Keep baked terrain away from generated furniture without making manual
// item moves reshape the chamber.
function nearProp(r,x,y,margin){
  return r.assets.some(o=>o.generated&&!o.freeform&&
    Math.hypot(o.x-r.cx-.5-x,o.y-r.cy-.5-y)<margin+(o.span===2?.98:.51));
}
function mire(c,r,rand,main){
  const x=r.w*(rand()<.5?-.18:.18),y=r.h*.12,w=r.w*(main?.28:.19),h=r.h*.23;
  const pond=basin(rand,x,y,w,h);
  for(const [size,col] of [[1.65,'#293c30'],[1.48,'#758650'],[1.14,'#445f3c'],[.95,'#92a764'],[.77,'#486c44'],[.47,'#203f32'],[.28,'#95ab73']])
    stroke(c,pond,col,size);
  fill(c,pond,'#143c40');
  c.save();c.clip(pond);
  wash(c,x-w*.42,y-h*.32,w*1.3,'#51a398',.8);
  for(let i=0;i<w*18;i++){
    const a=x+(rand()*2-1)*w,b=y+(rand()*2-1)*h;
    oval(c,a,b,.04+rand()*.22,.025,'#c5ecd0',.3);
    if(i%6===0){
      oval(c,a,b,.19,.13,'#163731');
      oval(c,a,b-.045,.17,.12,'#95b445');
      oval(c,a+.08,b-.09,.07,.033,'#e1e78e');
    }
  }
  c.restore();
  // A pair of fallen logs makes a visible crossing over the shallows.
  if(main){
    c.save();c.translate(x-w*.5,y-h*.12);c.rotate(-.34);
    for(const offset of [-.2,.22]){
      const log=new Path2D();log.moveTo(offset,-h*1.1);log.lineTo(offset+.08,h*1.33);
      stroke(c,log,'#132d21',.42);stroke(c,log,'#715338',.33);stroke(c,log,'#b9a474',.11);
      for(let j=0;j<12;j++)oval(c,offset+rand()*.19-.05,h*(rand()*2.25-1),.044,.13,'#473327',.8);
    }
    c.restore();
  }
  if(main){
    const tiles=new Set(r.cells.map(pt=>pt.join()));
    const spot=r.cells.map(([a,b])=>[a-r.cx,b-r.cy]).filter(([u,v])=>
      Math.hypot((u-x)/(w+1.5),(v-y)/(h+1.5))>1&&!nearProp(r,u,v,1.16)&&
      [[1,1],[-1,1],[1,-1],[-1,-1]].every(([a,b])=>tiles.has([r.cx+u+a,r.cy+v+b].join())))
      .sort(([a,b],[u,v])=>Math.hypot(a+x,b-y)-Math.hypot(u+x,v-y))[0];
    if(spot){
      const [fx,fy]=spot;
      wash(c,fx,fy,3.1,'#ffb748',.7);
      oval(c,fx,fy,1.02,.89,'#282321');
      for(let i=0;i<12;i++){
        const a=i*tau/12;
        rock(c,fx+.97*Math.cos(a),fy+.87*Math.sin(a),.31,rand,'#645647','#ffc473');
      }
      for(let i=0;i<36;i++){
        const a=rand()*tau,k=rand()*.72;
        oval(c,fx+Math.cos(a)*k,fy+Math.sin(a)*k,.06+rand()*.11,.081,rand.pick(['#ffbf47','#fa6021','#9e3421','#ffdf79']));
      }
    }
  }
  for(let i=0;i<28;i++){
    const a=rand()*tau,u=x+Math.cos(a)*(w+.39),v=y+Math.sin(a)*(h+.33);
    for(let j=0;j<7;j++){
      const t=rand()*tau;
      oval(c,u+.18*Math.cos(t),v+.18*Math.sin(t),.11+rand()*.27,.065,rand.pick(['#274632','#a8b85e','#597b38']),.93,t);
    }
  }
}

// A cooled basalt shelf splits the flow into a broad vent and narrow inlets.
// The channel runs along the far bank, keeping the vault approach clear.
function lava(c,r,rand){
  const w=r.w,h=r.h;
  const bank=[[.2,-.54],[.28,-.37],[.23,-.24],[.29,-.19],[.24,-.09],
    [.12,-.04],[.06,.05],[-.08,.03],[-.16,.12],[-.04,.09],[.08,.15],
    [.18,.1],[.26,.14],[.28,.25],[.23,.36],[.25,.52],[.32,.39],
    [.37,.28],[.36,.14],[.46,.06],[.55,-.08],[.41,-.04],[.36,-.14],
    [.41,-.25],[.34,-.33],[.33,-.51]];
  const path=new Path2D(),edge=[];
  const points=bank.map(([x,y])=>[w*(x+rand()*.052-.026),h*(y+rand()*.052-.026)]);
  for(const [i,[x,y]] of points.entries()){
    const [u,v]=points[(i+1)%points.length];
    const n=Math.ceil(Math.hypot(x-u,y-v)*4);
    for(let j=0;j<n;j++){
      const a=x+(u-x)*j/n+rand()*.14,b=y+(v-y)*j/n+rand()*.14;
      path.lineTo(a,b);edge.push([a,b]);
    }
  }
  path.closePath();
  for(const [x,y] of edge.filter((_,i)=>i%6===0))wash(c,x,y,2.4,'#ff481b',.31);
  stroke(c,path,'#281621',.36,.86);
  fill(c,path,'#bd3212');
  c.save();c.clip(path);
  for(const [x,y,k] of [[.3,-.28,.18],[.34,-.03,.22],[.19,.055,.16],[.32,.2,.15],[.3,.35,.1]]){
    wash(c,x*w,y*h,w*k,'#ff900b',1);
    wash(c,x*w,y*h,w*k*.66,'#ffe251',.95);
  }
  for(let i=0;i<380;i++){
    const x=(rand()*.67-.14)*w,y=(rand()-.5)*h;
    oval(c,x,y,.04+rand()*.41,.025+rand()*.16,rand()<.55?'#ffdf52':'#e5460b',.23,rand()*3);
  }
  // Cooled crust breaks the brightest surface into small drifting plates.
  for(let i=0;i<74;i++){
    const x=rand()*w*.46,y=(rand()-.5)*h,k=.04+rand()**3*.32;
    const crust=basin(rand,x,y,k,k*.68);
    stroke(c,crust,'#ffeb86',.028,.76);
    fill(c,crust,rand.pick(['#992c13','#672021','#4f1924']),.76);
    for(let j=0;j<4;j++)oval(c,x+rand()*.48,y+rand()*.61,.022,.034,'#fffaad',.83);
  }
  for(const [x,y] of edge){
    const k=.04+rand()**3*.34;
    oval(c,x,y,k,k*.84,'#511b21',.76,rand()*3);
    if(rand()<.38)oval(c,x+rand()*.6-.3,y+rand()*.6-.3,.034,.032,'#fff2a4');
  }
  c.restore();
  for(const [x,y] of edge){
    if(rand()<.31)rock(c,x,y,.07+rand()**2*.34,rand,'#492530','#ea7544');
  }
  for(const [x,y,k] of [[.26,.03,.43],[.31,-.16,.25],[.35,.1,.23],[.15,.06,.16]]){
    rock(c,w*x,h*y,k,rand,'#4c2631','#ff9757');
  }
}

// Keep the shore on the vault's far side, leaving a broad landing for treasure.
function lake(c,r,rand,size){
  const x=r.w*.174,y=r.h*.046,w=r.w*.32*size,h=r.h*.438*size;
  const pool=basin(rand,x,y,w,h);
  stroke(c,pool,'#283e47',.73,.66);stroke(c,pool,'#aec2a0',.36,.82);
  stroke(c,pool,'#92ffed',.17,.8);fill(c,pool,'#40b4b3');
  c.save();c.clip(pool);
  const depth=c.createRadialGradient(x,y,.1,x,y,Math.max(w,h));
  depth.addColorStop(0,'#071a39');depth.addColorStop(.49,'#0a4467');depth.addColorStop(.79,'#167e92');depth.addColorStop(1,'#63dbc8');
  fill(c,pool,depth);
  for(const [a,b,k] of [[.12,.04,1],[-.18,-.44,.66],[.32,.42,.7]]){
    wash(c,x+w*a,y+h*b,w*k,'#041633',.83);
  }
  for(let i=0;i<w*h*5;i++){
    const u=x+(rand()*2-1)*w,v=y+(rand()*2-1)*h,s=.05+rand()*.36;
    const ripple=new Path2D();
    ripple.moveTo(u-s,v);ripple.quadraticCurveTo(u,v-.085,u+s,v+.03);
    stroke(c,ripple,'#adfff3',.018+rand()*.034,.09+rand()*.29);
  }
  for(const [a,b,k] of [[.4,-.46,.54],[-.52,.3,.34],[.38,.52,.24]]){
    const u=x+w*a,v=y+h*b;
    for(let j=0;j<3;j++){
      const ring=new Path2D();ring.ellipse(u,v,k*(1.6+j*.41),k*(1.1+j*.24),0,0,tau);
      stroke(c,ring,'#90eddb',.04,.51-j*.12);
    }
    rock(c,u,v,k,rand,'#386069','#afdaca');
    rock(c,u+.7*k,v+.54*k,k*.54,rand,'#516e69','#d4deab');
  }
  stroke(c,pool,'#7bf2db',.64,.26);stroke(c,pool,'#c5fff5',.14,.77);
  c.restore();
  return pool;
}

function mineralShelf(c,r,rand,type,major){
  const ice=type==='frost',storm=type==='storm';
  const light=ice?'#e3ffff':storm?'#cec0ff':'#ffda91';
  const tone=ice?'#69a7d4':storm?'#58429e':'#9a5442';
  const x=r.w*.23,y=-r.h*.09;
  if(storm){
    // Branching lightning scars fan out between fulgurite columns.
    const bolt=(a,b,angle,len,depth)=>{
      const path=new Path2D();path.moveTo(a,b);
      for(let j=0;j<7;j++){
        const t=angle+(rand()-.5)*1.56;
        a+=Math.cos(t)*len/7;b+=Math.sin(t)*len/7;
        path.lineTo(a,b);
        if(depth&&j===3)bolt(a,b,angle+(rand()<.5?-.84:.84),len*.46,depth-1);
      }
      stroke(c,path,'#120e28',.24,.8);stroke(c,path,'#9163fa',.15,.8);stroke(c,path,'#e7ddff',.047);
    };
    for(let i=0;i<4;i++)bolt(x,y,1.5+i*.96,r.w*(major?.43:.27),2);
    wash(c,x,y,r.w*.27,'#ab92ff',.54);
    for(let i=0;i<9;i++)rock(c,x+rand()*2-1,y+rand()*2-1,.23+rand()*.51,rand,'#302b54',light);
    return;
  }
  if(ice){
    wash(c,x,y,r.w*.36,ice?'#a6f9ff':'#765bf6',.67);
    for(let i=0;i<(major?7:3);i++){
      const a=tau*i/7+rand()*.44;
      const crack=new Path2D();crack.moveTo(x,y);
      let u=x,v=y;
      for(let j=0;j<9;j++){
        const k=a+rand()*1.14-.57;
        u+=Math.cos(k)*r.w*.043;v+=Math.sin(k)*r.h*.043;
        crack.lineTo(u,v);
        if(rand()<.31){crack.lineTo(u+Math.cos(k+1)*.75,v+Math.sin(k+1)*.75);crack.moveTo(u,v);}
      }
      stroke(c,crack,ice?'#254878':'#221932',.14,.84);
      stroke(c,crack,light,.054,.93);
    }
  }
  for(let i=0;i<(major?4:2);i++){
    const u=x+rand()*r.w*.24-r.w*.105,v=y+r.h*(rand()-.4)*.7;
    const k=.34+rand()*.55;
    wash(c,u,v,2*k,'#120e21',.8);
    if(!ice){
      for(let j=0;j<8;j++){
        const a=rand()*tau;
        rock(c,u+k*Math.cos(a),v+k*Math.sin(a),k*(.38+rand()*.44),rand,'#6d4734','#ca9a63');
      }
      rock(c,u,v,k*1.46,rand,'#6e4734','#e3b575');
    }
    rock(c,u,v,k,rand,tone,light);
    const lean=rand()*tau;
    for(let j=0;j<(ice?5:2);j++){
      const t=lean+(rand()-.5)*1.8;
      c.save();c.translate(u,v);c.rotate(t);c.scale(k*(.45+rand()*.62),k*(ice?.8+rand()*1.7:1.13));
      const p=new Path2D('M-.25 0 L-.2 -.99 L0 -1.46 L.28 -.88 L.24 0 Z');
      stroke(c,p,'#261c3a',.09);fill(c,p,tone);
      fill(c,new Path2D('M-.25 0 L-.2 -.99 L0 -1.46 L.03 -.82 L0 0 Z'),light,.89);
      c.restore();
    }
  }
}

function dragonGround(c,r,rand,element,side){
  const vault=r.purpose==='Hoard Vault',gallery=r.purpose==='Tribute Gallery';
  if(r.purpose==='Sleeping Ledge'){
    wash(c,0,0,r.w*.42,'#322738',.7);
    for(let i=0;i<32;i++){
      const x=(rand()-.5)*r.w*.65,y=(rand()-.5)*r.h*.5;
      oval(c,x,y,.17,.11,'#261c2e',.85);
      oval(c,x,y-.04,.14,.09,rand.pick(['#6d3850','#bd6346','#683d4a']),.91);
    }
    for(let j=0;j<3;j++){
      const scratch=new Path2D(),x=r.w*.14+j*.29;
      scratch.moveTo(x,-1.6);scratch.quadraticCurveTo(x-.26,.15,x-1.47,1.5-rand()*.5);
      stroke(c,scratch,'#292032',.11,.76);
    }
    return;
  }
  if(!vault&&!gallery){
    if(element==='water'&&r.w>=11&&rand()<.45)lake(c,r,rand,.65);
    else if(['storm','earth','frost'].includes(element))mineralShelf(c,r,rand,element,false);
    return;
  }
  if(side==='east')c.rotate(Math.PI);
  if(side==='north'||side==='south'){
    c.rotate(side==='north'?Math.PI/2:-Math.PI/2);
    r={...r,w:r.h,h:r.w};
  }
  if(element==='fire'&&vault)lava(c,r,rand);
  else if(element==='water'){
    const shore=lake(c,r,rand,vault?1:.84);
    shore.rect(-r.w,-r.h,r.w*2,r.h*2);
    c.clip(shore,'evenodd');
  }
  else if(element!=='fire')mineralShelf(c,r,rand,element,true);
  const piles=vault?[[-.24,-.26,.18],[-.08,-.32,.17],[.085,-.34,.12],[-.28,-.11,.13],[-.12,-.18,.11]]:[[-.21,-.21,.13],[-.02,-.26,.09]];
  for(const [u,v,k] of piles){
    const x=u*r.w,y=v*r.h,s=k*Math.min(r.w,r.h);
    wash(c,x,y,1.7*s,'#a66418',.7);
    for(let i=0;i<s*s*(vault?148:63);i++){
      const a=rand()*tau,t=rand()**.6*(rand()<.14?1.64:1);
      const px=x+Math.cos(a)*s*t,py=y+Math.sin(a)*s*t*.83;
      const radius=.035+rand()*.063;
      oval(c,px,py,radius*1.24,radius,'#432521');
      oval(c,px,py-.019,radius,radius*.77,rand.pick(['#e6a826','#a8661c','#ffda4e','#c88123','#ffeb8a']));
      if(i%37===0)oval(c,px,py,.066,.072,rand.pick(['#da3549','#46dece','#fff8c7']));
    }
  }
}
function silk(c,r,rand,main){
  const w=r.w*(main?.36:.26),h=r.h*.32;
  c.translate(r.w*(rand()-.5)*.27,r.h*(rand()-.5)*.3);
  if(main){
    const pit=basin(rand,0,0,w*.73,h*.76);
    stroke(c,pit,'#28242e',.62);stroke(c,pit,'#626270',.36);fill(c,pit,'#101220');
  }
  const rays=Array.from({length:16},(_,i)=>{
    const a=(i+rand()*.54)*tau/16;return [Math.cos(a)*w,Math.sin(a)*h];
  });
  const web=new Path2D();
  for(const [i,[x,y]] of rays.entries()){
    web.moveTo(0,0);web.lineTo(x*1.6,y*1.6);
    const [a,b]=rays[(i+1)%16];
    for(let j=1;j<=10;j++){
      if(rand()<.1)continue;
      const k=j*.105;
      web.moveTo(x*k,y*k);web.quadraticCurveTo((x+a)*k*.43,(y+b)*k*.43,a*k,b*k);
    }
  }
  stroke(c,web,'#182331',.073,.46);stroke(c,web,'#f3ffff',.025,.84);
  // Anchor silk in wispy fans along the rock and catch scattered droplets.
  for(let j=0;j<4;j++){
    const [a,b]=rays[j*4],fan=new Path2D();
    for(let i=0;i<21;i++){
      fan.moveTo(a*.81+rand()*.42,b*.81+rand()*.38);
      fan.quadraticCurveTo(a*1.06+rand()*.36,b*1.01+rand()*.34,a*1.7+rand()*2-1,b*1.7+rand()*2-1);
    }
    stroke(c,fan,'#deeef8',.035,.36);
  }
  for(let i=0;i<32;i++){
    const [x,y]=rand.pick(rays),t=rand();
    oval(c,x*t,y*t,.031,.04,'#ffffff',.82);
  }
}
function crypt(c,r,rand){
  c.rotate((rand()-.5)*.68);
  const w=Math.floor(r.w*.39),h=Math.floor(r.h*.39);
  for(let y=-h;y<h;y++)for(let x=-w;x<w;x++){
    if(rand()<(Math.abs(x)===w||Math.abs(y)===h?.45:.1))continue;
    const tile=new Path2D();tile.roundRect(x+.025,y+.025,.94,.94,.09);
    fill(c,tile,rand.pick(['#aca489','#7e7864','#89806a','#999579']),.78);
    stroke(c,tile,'#342e29',.045,.87);
    c.fillStyle='#e8d8af';c.globalAlpha=.53;c.fillRect(x+.1,y+.06,.79,.043);
    if(rand()<.27){
      const split=new Path2D();split.moveTo(x+.1,y);split.lineTo(x+.55,y+.4);split.lineTo(x+.44,y+.58);split.lineTo(x+1,y+.8);
      stroke(c,split,'#463b36',.036,.83);
    }
  }
  // Remnants of an older masonry enclosure, breached on two sides.
  for(const sign of [-1,1])for(let i=-w;i<w;i++){
    if(Math.abs(i)<1.5||rand()<.23)continue;
    const stone=new Path2D(),y=sign*h+rand()*.16;
    stone.roundRect(i,y-.23,.94,.52,.09);
    stroke(c,stone,'#30292a',.16);fill(c,stone,'#746959');
    c.globalAlpha=.8;c.fillStyle='#c1b599';c.fillRect(i+.09,y-.18,.78,.084);
  }
  wash(c,0,0,w,'#eee398',.38);
  for(let i=0;i<w*5;i++)oval(c,(rand()-.5)*w,rand()*h,.035+rand()*.13,.03+rand()*.1,'#601d18',.57);
}
function grotto(c,r,rand){
  if(/Spring|Mineral Well/.test(r.purpose)){
    const rim=basin(rand,0,0,r.w*.25,r.h*.22);
    wash(c,0,0,r.w*.49,'#7de5d5',.82);
    for(const [width,col] of [[1.45,'#364940'],[1.26,'#9c967a'],[.94,'#666953'],[.71,'#bfbda2'],[.43,'#557560'],[.21,'#d4dfbb']])
      stroke(c,rim,col,width);
    fill(c,rim,'#58b3a3');
    c.save();c.clip(rim);
    wash(c,.15,.2,r.w*.24,'#0a3e50',.96);
    for(let i=0;i<35;i++)oval(c,(rand()-.5)*r.w*.55,(rand()-.5)*r.h*.45,.16,.027,'#defcdd',.41);
    c.restore();
  }else if(r.purpose==='Basking Slab'){
    const slab=basin(rand,0,0,r.w*.29,r.h*.25);
    stroke(c,slab,'#38362d',.34);fill(c,slab,'#99876b');
    wash(c,-.46,-.3,r.w*.41,'#ffe4a1',.79);
  }
  for(const o of r.assets)if(o.generated&&!o.freeform&&Object.hasOwn(petrified,o.type)){
    const x=o.x-r.cx-.5,y=o.y-r.cy-.5;
    wash(c,x,y,1.34,'#182d26',.56);
    oval(c,x+.14,y+.31,.52,.21,'#1c2022',.54,.32);
    for(let i=0;i<9;i++){
      const a=rand()*tau,k=.38+rand()*.43;
      rock(c,x+k*Math.cos(a),y+.22+.52*k*Math.sin(a),.035+rand()*.087,rand,'#939886','#eee9cd');
    }
  }
}

export function lairFloor(c,d,level,rooms,floor,walls){
  const theme=d.settings.theme,[dark,tone,base,light,shade]=lairPalette(d.settings);
  const rand=rng(d.seed+'/lair/'+level);
  c.save();
  c.globalAlpha=.93;c.fillStyle=base;
  c.fillRect(0,0,d.levels[level].width,d.levels[level].height);
  for(const r of rooms){
    const k=Math.max(r.w,r.h);
    wash(c,r.cx+.5,r.cy+.5,k*.58,light,.61);
    wash(c,r.cx+.5-k*.21,r.cy+.5-k*.2,k*.31,light,.58);
  }
  for(const id of floor){
    const [x,y]=id.split(',').map(Number);
    for(let i=0;i<4;i++){
      const k=rand()*.44+.04;
      oval(c,x+rand(),y+rand(),k,k*.74,i%2?light:dark,.025+rand()*.063,rand()*3);
    }
    for(let i=0;i<8;i++)oval(c,x+rand(),y+rand(),rand()*.064,.02+rand()*.035,i%3?dark:light,.27,rand()*3);
  }
  const element=theme==='dragon'?dragonType(d.settings):null;
  for(const r of rooms){
    const roll=rng(d.seed+'/habitat/'+r.id);
    c.save();c.translate(r.cx+.5,r.cy+.5);
    const main=r.plannedRole===1||rooms.length===1;
    if(theme==='ghoul'&&(main||/Burial|Ossuary|Shrine|Grave|Court/.test(r.purpose)))crypt(c,r,roll);
    if(theme==='troll'&&(main||roll()<.56))mire(c,r,roll,main);
    if(theme==='basilisk')grotto(c,r,roll);
    if(element)dragonGround(c,r,roll,element,rooms.length===1?d.settings.entranceSide:null);
    if(theme==='spider'&&(main||roll()<.85))silk(c,r,roll,main);
    c.restore();
  }
  const rim=new Path2D();
  for(const {a,b,door} of walls)if(!door){rim.moveTo(...a);rim.lineTo(...b);}
  for(const [size,opacity] of [[3.6,.08],[2.8,.1],[2,.15],[1.3,.22],[.76,.33],[.42,.52]])
    stroke(c,rim,shade,size,opacity);
  for(const {a,b,door} of walls)if(!door){
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*2);
    for(let i=0;i<n;i++){
      const t=rand(),x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
      rock(c,x+rand()*.6-.3,y+rand()*.6-.3,.12+rand()*.34,rand,tone,light);
      for(let j=0;j<4;j++)oval(c,x+rand()*1.8-.9,y+rand()*1.8-.9,.045+rand()*.088,.067,rand()<.5?light:dark,.58);
    }
  }
  c.restore();
}
