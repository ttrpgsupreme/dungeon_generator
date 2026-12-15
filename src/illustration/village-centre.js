import {drawPassage} from './passages.js';
import {symbol} from './symbols.js';

// The 11-square green keeps an apron on all four sides of the landmark.
export function drawCentre(c,kind,radius,p,mono,rand){
  c.save();
  const k=Math.min(1,radius/5.5);
  c.scale(k,k);
  const ink=p.ink,tau=Math.PI*2;
  const stone=mono?p.faint:'#968b78',light=mono?p.floor:'#e5d4ae',wood=mono?p.faint:'#99603a';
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
  for(let i=0;i<5;i++){
    c.globalAlpha=.13;
    const patch=new Path2D();
    for(let j=0;j<64;j++){
      const a=tau*j/64,r=4.33-i*.39+.19*Math.sin(a*5+i)+.12*Math.cos(a*3)+rand()*.16;
      patch.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    shape(patch,mono?p.faint:green?'#89944b':kind==='shaft'?'#776957':'#c4a882',0);
  }
  for(let i=0;i<60;i++){
    const a=rand()*tau,r=1+rand()*3.45;
    c.save();c.translate(r*Math.cos(a),r*Math.sin(a));c.rotate(a);
    c.globalAlpha=.46;
    if(green)path('M-.1 -.07L0 .08L.02 -.13M0 .08L.13 -.04',null,.035,mono?ink:'#5f672f');
    else dot(0,0,.03+rand()*.073,rand()<.5?stone:light,.014);
    c.restore();
  }
  c.globalAlpha=1;
  if(kind==='well'){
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
    c.rotate(rand()<.5?0:Math.PI/2);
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
    },rand()*.8);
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
