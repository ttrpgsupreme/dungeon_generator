import {drawPassage} from './passages.js';
import {symbol} from './symbols.js';

// The 11-square green keeps an apron on all four sides of the landmark.
export function drawCentre(c,kind,radius,p,mono,rand,entries=[],tint=p.floor){
  c.save();
  const k=Math.min(1,radius/5.5);
  c.scale(k,k);
  const ink=p.ink,tau=Math.PI*2;
  const stone=mono?p.faint:'#968b78',light=mono?p.floor:'#e5d4ae',wood=mono?p.faint:'#99603a';
  const brass=mono?p.floor:'#daaa55',blue=mono?p.faint:'#304855',red=mono?p.faint:'#a54834';
  function shape(path,fill,width=.045,color=ink){
    if(fill){c.fillStyle=fill;c.fill(path)}
    if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke(path)}
  }
  function path(d,...args){shape(new Path2D(d),...args)}
  function dot(x,y,r,...args){const a=new Path2D();a.arc(x,y,r,0,tau);shape(a,...args)}
  function around(n,r,fn,offset=0){
    for(let i=0;i<n;i++){
      c.save();c.rotate(offset+i*tau/n);c.translate(0,-r);fn(i);c.restore();
    }
  }
  function item(id,x,y,w,h,angle){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);symbol(c,id,'oak',p);c.restore();
  }
  const green=kind==='tree'||kind==='stones';
  const fort=kind==='range'||kind==='gallows';
  if(fort){
    for(const x of [-1.9,0,1.9]){
      c.save();c.translate(x,rand()*.64-.32);c.scale(2,3.6);
      const wear=c.createRadialGradient(0,0,0,0,0,1);
      wear.addColorStop(0,tint);wear.addColorStop(1,tint+'00');
      c.globalAlpha=.52;c.fillStyle=wear;c.fillRect(-1,-1,2,2);c.restore();
    }
  }else for(let i=0;i<5;i++){
    c.globalAlpha=.13;
    const patch=new Path2D();
    for(let j=0;j<64;j++){
      const a=tau*j/64,r=4.33-i*.39+.19*Math.sin(a*5+i)+.12*Math.cos(a*3)+rand()*.16;
      patch.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    shape(patch,mono?p.faint:green?'#89944b':kind==='shaft'?'#776957':'#c4a882',0);
  }
  // An apron worn around the roots or masonry connects the incoming
  // tracks. Leave the spaces between the approaches in the local ground.
  const radiusWalk=green?4.07:kind==='shaft'?3.7:3.22;
  const lead=entries[0]?.angle??Math.PI/2;
  const apron=new Path2D();
  for(let j=0;j<96;j++){
    const a=j*tau/96,r=radiusWalk+.11*Math.sin(5*a+lead)+.08*Math.sin(a*3);
    apron.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
  apron.closePath();
  if(!fort)for(const [width,alpha] of [[1.48,.14],[1.14,.26],[.76,.48]]){
    c.globalAlpha=alpha;c.strokeStyle=tint;c.lineWidth=width;c.stroke(apron);
  }
  // Fort roads already feather into the apron in drawRoads.
  if(kind!=='range'&&kind!=='gallows')for(const {angle,width} of entries){
    c.save();c.rotate(angle);
    const wear=new Path2D();
    wear.moveTo(5.45,0);wear.quadraticCurveTo(radiusWalk,0,radiusWalk-.23,1.12);
    wear.moveTo(5.45,0);wear.quadraticCurveTo(radiusWalk,0,radiusWalk-.23,-1.12);
    c.lineWidth=Math.min(width,1.2);c.globalAlpha=.42;c.stroke(wear);
    c.restore();
  }
  if(!fort){c.globalAlpha=.22;c.strokeStyle=ink;c.lineWidth=.047;c.setLineDash([.13,.4,.06,.64]);c.stroke(apron);c.setLineDash([]);}
  for(let i=0;i<60;i++){
    const a=rand()*tau,r=1+rand()*3.45;
    c.save();c.translate(r*Math.cos(a),r*Math.sin(a));c.rotate(a);
    c.globalAlpha=.46;
    if(green)path('M-.1 -.07L0 .08L.02 -.13M0 .08L.13 -.04',null,.035,mono?ink:'#5f672f');
    else dot(0,0,.03+rand()*.073,rand()<.5?stone:light,.014);
    c.restore();
  }
  c.globalAlpha=1;
  if(kind==='range'||kind==='gallows'){
    const oak=mono?p.floor:'#bc8d5d',shadow=mono?p.faint:'#795535';
    const red=mono?ink:'#9f4535',gold=mono?p.floor:'#dfbb70';
    function plank(x,y,w,h,fill=oak){
      const board=new Path2D();board.rect(x,y,w,h);shape(board,fill,.058);
      c.save();c.globalAlpha=.46;
      for(let i=0;i<3;i++){
        const a=x+w*(.06+rand()*.4),b=y+h*(.12+rand()*.74);
        const grain=new Path2D();grain.moveTo(a,b);grain.lineTo(a+w*(.18+rand()*.34),b+.016);
        shape(grain,null,.022);
      }
      c.restore();
    }
    if(kind==='range'){
      // Keep the line of targets on the far side of the approach.
      if(Math.sin(lead)<0)c.rotate(Math.PI);
      for(const x of [-1.89,0,1.89]){
        c.save();c.translate(x,0);
        for(let i=0;i<25;i++){
          c.globalAlpha=.11+rand()*.2;
          dot((rand()-.5)*1.12,rand()*3.35-1.28,.028+rand()*.052,ink,0);
        }
        c.globalAlpha=1;
        plank(-.57,1.54,1.14,.17);
        c.translate(0,-1.46);c.rotate(rand()*.15-.075);
        dot(.12,.16,.87,'#3021174d',0);
        for(const side of [-1,1]){
          c.save();c.rotate(side*.48);plank(-.1,.46,.2,.65,shadow);c.restore();
        }
        dot(0,0,.82,gold,.072);
        around(26,.714,()=>path('M0 -.079L.033 .066',null,.028));
        dot(0,0,.61,light);dot(0,0,.46,red,.032);
        dot(0,0,.31,light,.03);dot(0,0,.155,red,.036);
        c.restore();
      }
      for(const side of [-1,1]){
        c.save();c.translate(side*2.78,.29);c.scale(side,1);
        path('M0 -.61L.66 -.44L.43 -.22L.65 .02L0 -.07Z',red,.061);
        plank(-.064,-.77,.128,1.57);dot(0,-.76,.11,gold);c.restore();
      }
    }else{
      // Empty gallows on a boarded dais, seen from above.
      path('M-2.05 -1.44H2.61V1.76H1.21V2.68H-.68V1.76H-2.05Z','#30211755',0);
      for(let i=0;i<4;i++)plank(-.93,1.18+i*.275,1.86,.28,i%2?wood:oak);
      for(let i=0;i<8;i++)plank(-2.26,-1.83+i*.39,4.52,.395,i%3?oak:wood);
      for(const x of [-2.04,2.04])for(const y of [-1.58,1.03])dot(x,y,.075,ink);
      plank(-.72,-.55,1.44,1.38,shadow);
      for(let i=0;i<4;i++)plank(-.65,-.48+i*.31,1.3,.306,oak);
      for(const y of [-.37,.46])plank(-.68,y,.42,.12,stone);
      for(const x of [-1.74,1.74]){
        plank(x-.18,-1.59,.36,1.37,shadow);
        plank(x-.25,-1.34,.5,.5,oak);
      }
      plank(-2.08,-1.27,4.16,.33,wood);
      for(const x of [-1.74,1.74])dot(x,-1.1,.09,stone);
      const cord='M0 -1.07V-.34C-.17 -.11 -.54 .4 0 .44C.54 .4 .17 -.11 0 -.34';
      path(cord,null,.14);path(cord,null,.075,gold);
      for(let i=0;i<4;i++)plank(-.12,-.67+i*.09,.24,.087,gold);
    }
  }else if(kind==='fountain'){
    const water=mono?p.floor:'#78aaab',foam=mono?p.ink:'#e8f4d9';
    // Four lobes in a single continuous dressed-stone lip.
    function basin(r,fill,weight){
      const a=new Path2D();
      for(let j=0;j<120;j++){
        const t=j*tau/120,b=r+.24*Math.cos(t*4);
        a.lineTo(Math.cos(t)*b,Math.sin(t)*b);
      }
      a.closePath();shape(a,fill,weight);
    }
    c.save();c.translate(.14,.2);c.globalAlpha=.26;basin(2.55,ink,0);c.restore();
    basin(2.51,stone,.09);basin(2.38,light,.045);
    around(32,0,i=>{
      const b=.24*Math.cos(i*tau/8);
      path('M0 '+(-2.4-b)+'v.4',null,.034);
    });
    basin(2.02,blue,.065);basin(1.92,water,0);
    around(15,0,()=>dot(.3+rand()*.41,-.8-rand()*.54,.069,brass,.024));
    dot(0,0,.94,stone,.07);dot(0,0,.78,light);dot(0,0,.63,water);
    around(4,0,()=>{
      dot(0,-1.62,.4,null,.033,foam);dot(0,-1.62,.22,null,.046,foam);
      path('M-.19 -.63L-.13 -1.02L.13 -1.02L.19 -.63Z',brass);
      path('M0 -.9Q-.09 -1.21 0 -1.63',null,.16,mono?p.faint:'#a8d9cc');
      path('M-.025 -.9Q-.12 -1.21 -.02 -1.63M.28 -1.27L.33 -1.2',null,.046,foam);
      dot(-.31,-1.35,.054,foam,0);
    });
    dot(0,0,.36,brass);dot(0,0,.19,light);
  }else if(kind==='dial'){
    dot(.13,.2,2.68,stone,0);dot(0,0,2.63,stone,.092);dot(0,0,2.5,light);
    around(24,2.33,i=>{
      path('M0 -.26V.21',null,.04);
      if(i%2===0)dot(.29,.035,.075,brass,.025);
    });
    dot(0,0,2.12,brass,.07);dot(0,0,1.98,blue);
    around(48,1.94,i=>path(i%4?'M0 0V.085':'M0 0V.21',null,.035,mono?ink:light));
    for(const r of [.83,1.31,1.63])dot(0,0,r,null,.027,mono?ink:brass);
    around(8,0,i=>{
      const l=i%2?1.02:1.56;
      path('M-.28 -.29L0 -'+l+'L.28 -.29Z',brass,.04);
      path('M0 -.3L0 -'+l+'L.28 -.29Z',light,.026);
    });
    around(4,1.63,i=>{
      dot(0,0,.19,brass);dot(0,0,.135,[red,light,ink,stone][i],.02);
    },.51);
    dot(0,0,.44,ink);dot(0,0,.36,brass);dot(-.06,-.06,.21,light,.025);
    around(4,2.88,()=>path('M-.18 .18L0 -.22L.18 .18Z',brass));
  }else if(kind==='theatre'){
    c.rotate(lead-Math.PI/2);
    // The open aisle faces the widest approach to the green.
    for(let row=0;row<3;row++){
      const r=1.45+row*.49;
      for(let j=0;j<16;j++){
        if(j===3||j===12)continue;
        const t=-3.56+j*.248,a=new Path2D();
        a.arc(0,0,r+.48,t,t+.234);a.arc(0,0,r,t+.234,t,true);a.closePath();
        shape(a,stone,.047);c.save();c.translate(0,-.09);shape(a,light,.048);c.restore();
      }
    }
    path('M-1.61 .42H1.61V1.96H-1.61Z',wood,.09);
    for(let i=0;i<6;i++)path('M-1.56 '+(.53+i*.24)+'h3.12',null,.035);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      path('M1.6 1.94L.03 1.94Q.26 1.23 1.43 1.48L1.13 .46H1.68Z',red,.06);
      path('M1.45 .5L1.54 1.38M1.4 1.57L.61 1.83',null,.045,brass);
      dot(1.55,1.87,.16,brass);
      c.translate(1.13,.14);c.rotate(.25*side);
      path('M-.28 -.23Q0 -.36 .28 -.23Q.26 .31 0 .34Q-.26 .31 -.28 -.23Z',side===1?light:brass,.042);
      for(const x of [-.12,.12])dot(x,-.05,.049,ink,0);
      path(side===1?'M-.1 .1Q0 .26 .1 .1':'M-.1 .17Q0 .01 .1 .17',null,.045);
      c.restore();
    }
    around(2,3.19,()=>item('barrel',0,0,.65,.65,.12),Math.PI/2);
  }else if(kind==='well'){
    for(const r of [2.48,2.98]){
      around(Math.round(r*9),r,()=>{
        if(rand()>.84)return;
        c.globalAlpha=.48;
        path('M-.31 -.21L.32 -.2L.28 .21L-.26 .2Z',rand()<.6?light:stone,.025);
      });
    }
    drawPassage(c,{x:0,y:0,size:5.25,feature:'well'},mono?p:{...p,floor:'#bca989',faint:'#918472'},mono);
    item('bucket',2.36,1.53,.68,.68,.3);
    item('rope',-2.42,-1.08,.89,.89,-.5);
    item('trough',-1.49,2.86,1.9,.73,.54);
  }else if(kind==='shaft'){
    c.rotate(lead-Math.PI/2);
    for(const x of [-1.38,1.38]){
      for(let y=-1.9;y<=1.9;y+=.49)item('planks',x,y,2.5,.7,rand()*.05);
    }
    for(let y=2;y<4.7;y+=.44){
      c.fillStyle=wood;c.fillRect(-.9,y,1.8,.18);c.strokeStyle=ink;c.lineWidth=.055;c.strokeRect(-.9,y,1.8,.18);
    }
    for(const x of [-.55,.55]){
      c.fillStyle=mono?p.faint:'#646265';c.fillRect(x-.07,2,.14,2.9);c.strokeRect(x-.07,2,.14,2.9);
    }
    drawPassage(c,{x:0,y:0,size:5,feature:'shaft'},p,mono);
    item('orecart',0,3.62,1.86,1.44,Math.PI/2);
    item('winch',2.82,-1.1,1.22,1.02,Math.PI/2);
    item('coals',-2.85,1.72,1.25,1.16,0);
  }else if(kind==='stones'){
    around(7,2.95,i=>{
      c.translate(0,rand()*.4-.2);c.rotate(rand()*.46-.23);
      path('M-.59 -.42L.57 -.5L.93 .59L.45 .93L-.35 .72Z','#33241739',0);
      path('M-.68 -.3L-.4 -.57L.41 -.53L.7 -.25L.55 .47L-.34 .57L-.7 .27Z',stone,.068);
      path('M-.68 -.3L-.4 -.57L.41 -.53L.59 -.26L.32 .14L-.42 .22Z',i%2?light:mono?p.floor:'#beb69b');
      path('M-.28 .31L.35 .25M-.17 -.41L-.05 -.17L-.14 .1',null,.034);
      dot(.28,-.2,.08,mono?ink:'#56705d',.03);
      dot(-.76,.21,.107,stone,.03);
    },lead+Math.PI/2+Math.PI/7);
    around(14,1.77,()=>path('M-.17 0L.01 -.09L.19 .01L0 .06Z',light,.026));
    item('alms',-.58,-.39,.74,.74,.2);
    item('wreath',.46,.28,.87,.87,.84);
  }else{
    // Exposed buttress roots, layered leaf masses and votive ribbons.
    around(10,0,()=>{
      c.rotate(rand()*.24);c.scale(1,.78+rand()*.28);
      path('M-.49 0Q-.31 -2 -.52 -3.1L-.25 -2.8L-.08 -4.32L.14 -3.04L.61 -3.53Q.12 -2.8 .58 0Z',wood,.07);
      path('M.03 -1.5L-.08 -3.41',null,.05,light);
    });
    const leaves=(r,col)=>{
      const a=new Path2D();
      for(let j=0;j<44;j++){
        const t=tau*j/44,m=r*(.84+rand()*.23);
        a.lineTo(Math.cos(t)*m,Math.sin(t)*m);
      }
      a.closePath();shape(a,col,.05);
      for(let j=0;j<15;j++){
        c.save();c.rotate(rand()*tau);c.translate(0,-r*(.2+.54*rand()));
        path('M-.11 .04L0 -.07L.09 .03L.18 -.03',null,.042,j%3?'#ffedaa88':'#202c2388');c.restore();
      }
    };
    dot(.2,.36,3.44,'#2f271c42',0);
    around(10,2.25,()=>leaves(1+rand()*.54,mono?p.faint:rand()<.5?'#596e42':'#657b43'));
    around(7,1.48,()=>leaves(1.48,mono?p.paper:rand()<.5?'#829345':'#748545'),.25);
    leaves(1.61,mono?p.floor:'#9aa956');
    around(9,2.85,i=>{
      c.rotate(rand()-.5);path('M-.04 -.12L.11 .03L.02 .49L-.04 .32L-.15 .44Z',mono?p.floor:i%2?'#bc4e37':'#f0cd74',.03);
    });
  }
  c.restore();
}
