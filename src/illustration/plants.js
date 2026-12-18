import {tree} from './woodland.js';
import {rng} from '../core/random.js';
import {PALETTES} from '../content/themes.js';

const canopy={
  fieldoak:['#a0ad70','#48683e','#dbd886'],silverbirch:['#c4cc91','#718c62','#edf0b2'],
  goldenmaple:['#dfae59','#a3633b','#f7da83'],copperbeech:['#b36549','#773f38','#efad66'],
  appletree:['#9ca951','#496e43','#d6d77c'],pinkcherry:['#e7b0a2','#ae756b','#ffebcf']
};
const flowers={rosebush:'#c14d47',bramble:'#55455e',gorsebush:'#ffc443',appletree:'#c3432c',pinkcherry:'#fff0de'};
export function drawPlant(c,type,p,v=0,set,seed=v){
  const rand=rng(type+'/'+seed),mono=set==='plain'||p.ink===PALETTES.ink.ink;
  const ink=p.ink,tau=Math.PI*2;
  c.save();c.scale(.46,.46);c.lineCap=c.lineJoin='round';c.strokeStyle=ink;
  function fill(color,w=.036){
    if(color){c.fillStyle=mono?p.floor:color;c.fill();}
    if(w){c.lineWidth=w;c.stroke();}
  }
  function dot(x,y,r,color,w,h=r){
    c.beginPath();c.ellipse(x,y,r,h,0,0,tau);fill(color,w);
  }
  function branch(x,y,u,t,w,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,t);c.lineWidth=w;c.strokeStyle=mono?ink:color;c.stroke();c.strokeStyle=ink;
  }
  if(canopy[type])tree(c,0,0,1,p,mono,rand,canopy[type]);
  else if(['bluefir','blackpine','snowpine'].includes(type)){
    const colors=type==='bluefir'?['#406465','#52827a','#84a399']:['#405c46','#577954','#91a568'];
    for(let j=0;j<3;j++){
      const n=10-j,r=1-j*.24;
      const tips=[];
      c.rotate(.47);c.beginPath();
      for(let i=0;i<n;i++){
        const a=i*tau/n,b=(i+.5)*tau/n,l=r*(.83+rand()*.22);
        tips.push([b,l]);
        for(const [angle,length] of [[a,r*.5],[b-.2,l*.73],[b-.1,l*.67],[b,l],[b+.1,l*.7],[b+.18,l*.76]]){
          c.lineTo(Math.cos(angle)*length,Math.sin(angle)*length);
        }
      }
      c.closePath();
      if(!j){c.save();c.translate(.09,.12);c.globalAlpha=.17;c.fillStyle=ink;c.fill();c.restore();}
      fill(type==='snowpine'&&j?'#f4edd4':colors[j],.028);
      for(const [a,l] of tips){
        branch(0,0,Math.cos(a)*l*.78,Math.sin(a)*l*.78,.015,ink);
        branch(Math.cos(a)*l*.55,Math.sin(a)*l*.55,Math.cos(a-.13)*l*.67,Math.sin(a-.13)*l*.67,.026,'#e7edb527');
      }
    }
  }else if(['snag','deadoak','drythorn','oldstump'].includes(type)){
    const stump=type==='oldstump',n=type==='snag'?4:type==='drythorn'?10:7;
    const wood=type==='drythorn'?'#aa8158':'#84614b';
    function limb(x,y,a,l,w,depth){
      const u=x+l*Math.cos(a),t=y+l*Math.sin(a);
      branch(x+.05,y+.07,u+.05,t+.07,w+.03,'#45372933');
      branch(x,y,u,t,w+.032,ink);branch(x,y,u,t,w,wood);
      if(w>.07)branch(x,y-.02,u,t-.02,.019,'#dcb981');
      if(depth){
        limb(u,t,a+rand()*.8-.4,l*.72,w*.62,depth-1);
        limb(u,t,a+(rand()<.5?-1:1)*(.68+rand()*.65),l*.51,w*.48,depth-1);
      }
    }
    for(let i=0;i<n;i++)limb(0,0,i*tau/n+rand()*.5,stump?.78:.32+rand()*.11,stump?.26:type==='drythorn'?.065:.135,stump?0:2);
    const r=stump?.62:type==='snag'?.31:.17;
    dot(0,0,r,wood);dot(-.02,-.02,r*.78,'#d4a36d');
    if(stump||type==='snag'){
      for(let j=1;j<4;j++)dot(-.05,0,r*.18*j,null,.025);
      branch(0,.08,r*.52,r*.49,.026,ink);
      if(stump)for(let j=0;j<8;j++)dot(-.49+rand()*.32,.12+rand()*.42,.08+rand()*.09,'#819248',.025);
    }
  }else{
    const tones=type==='juniper'?['#476c5e','#648979','#91ab86']:['#627b45','#85994d','#acb969'];
    for(const [x,y,r] of [[-.31,.22,.56],[.36,-.24,.56],[-.22,-.35,.48],[.22,.28,.43]]){
      c.beginPath();
      for(let i=0;i<9;i++){
        const a=i*tau/9;
        const u=x+r*.6*Math.cos(a),b=y+r*.6*Math.sin(a);
        c.moveTo(u+r*.39,b);c.arc(u,b,r*.39,0,tau);
      }
      c.moveTo(x+r*.68,y);c.arc(x,y,r*.68,0,tau);c.lineWidth=.045;c.stroke();fill(rand.pick(tones),0);
      for(let i=0;i<8;i++){
        const a=x+rand()*.55-.31,b=y+rand()*.45-.29;
        branch(a,b,a+.065,b-.055,.04,'#dee399');
      }
    }
  }
  if(flowers[type])for(let i=0;i<12;i++){
    const a=i*2.4,r=.2+rand()*.56,x=r*Math.cos(a),y=r*Math.sin(a);
    dot(x,y,.066,flowers[type],.021);dot(x-.016,y-.018,.024,'#ffdf9a',0);
  }
  c.restore();
}
