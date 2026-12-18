import {rng} from '../core/random.js';
import {symbol,setFor} from './symbols.js';
import {pierPlan} from '../core/coast.js';

// Work in shoreline coordinates with the tide line near x=15.
export function drawCoast(c,d,level,p,mono){
  const e=d.entrances.find(e=>e.level===level.index);
  if(!e?.opening)return;
  const {depth,mid:y,length,transform,low,high,arms,reach}=pierPlan(level,e.opening);
  const extra=depth-20,end=23;
  const random=rng(d.seed+'/coast'),phase=random()*6.28;
  const shore=t=>14.7+(Math.sin(t*.19+phase)*1.48+Math.sin(t*.48)*.67+Math.sin(t*1.18+phase)*.23)*
    Math.min(1,.18+Math.max(0,y+low-t,t-y-high)*.13);
  const ink=p.ink,light=mono?p.floor:'#fff8d9',wood=mono?p.floor:'#b57b4d',dark=mono?p.faint:'#805438';
  const color=x=>mono?p.floor:x;
  c.save();c.lineJoin='round';c.lineCap='round';c.globalAlpha=1;
  c.transform(...transform);c.translate(extra,0);
  function line(points,col=ink,w=.05,fill){
    c.beginPath();for(const pt of points)c.lineTo(...pt);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke();}
  }
  function rect(x,y,w,h,fill,b=.05){
    c.fillStyle=fill;c.fillRect(x,y,w,h);c.lineWidth=b;c.strokeStyle=ink;c.strokeRect(x,y,w,h);
  }
  function dot(x,y,r,fill,b=.04,h=r){
    c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
    if(b){c.lineWidth=b;c.strokeStyle=ink;c.stroke();}
  }
  const edge=[];
  for(let t=-3;t<=length+3;t+=.19)edge.push([shore(t)+random()*.13,t]);
  for(const [w,alpha] of [[5.8,.18],[4.4,.28],[3.1,.6],[1.6,.78]]){
    c.globalAlpha=alpha;line(edge,color('#eac98d'),w);
  }
  c.globalAlpha=1;
  const sea=c.createLinearGradient(-2-extra,0,16,0);
  sea.addColorStop(0,color('#467e89'));sea.addColorStop(.54,color('#639fa4'));sea.addColorStop(1,color('#a2c9b5'));
  line([[-4-extra,-3],...edge,[-4-extra,length+3]],ink,.085,sea);
  c.save();c.clip();
  for(let i=1;i<=6;i++){
    c.globalAlpha=.6/i;
    line(edge.map(([x,t])=>[x-i*.76+Math.sin(t*.65)*i*.12,t]),mono?ink:'#c3edcf',.28);
  }
  for(let i=0;i<length*(7+extra*.3);i++){
    const x=random()*(19+extra)-3-extra,t=random()*(length+5)-2.5,r=.28+random()*.86;
    c.globalAlpha=.23+random()*.46;
    line([[x-r,t],[x-.22,t-.08],[x,t+.02],[x+r*.7,t-.08]],i%4&&!mono?light:ink,.026+random()*.045);
  }
  c.restore();
  for(let t=-2;t<length+2;t+=.36){
    const x=shore(t);
    c.globalAlpha=.82;
    if(random()<.8)line([[x-.18,t],[shore(t+.23)-.24,t+.23],[shore(t+.46)-.18,t+.46]],light,.12);
    if(Math.abs(t-y)<3)continue;
    c.globalAlpha=.62;
    const r=.045+random()**3*.29;
    dot(x+.35+random()*1.36,t,r,color(random()<.6?'#ac9671':'#f0dfb5'),.032,r*.68);
  }
  c.globalAlpha=1;
  const dock=level.coast==='coast',landing=shore(y)+.8;
  for(const [w,col] of [[2.65,'#ac9062'],[2.41,'#edd6a2']]){
    line([[landing,y],[end-2,y+.06],[end+.65,y]],color(col),w);
  }
  for(let i=0;i<48;i++){
    const x=landing+random()*(end-landing),v=y+random()*2.2-1.1;
    c.globalAlpha=.3;line([[x,v],[x+random()*.38,v-.06]],ink,.033);
  }
  c.globalAlpha=1;
  if(!dock){c.restore();return;}
  c.translate(0,y);
  function boat(x,t,angle,k,paint,rig='rowing'){
    c.save();c.translate(x,t);c.rotate(angle);c.scale(k,k);
    const hull=new Path2D('M-2.55 -.49 Q-1.6 -1.19 .73 -.92 Q2.1 -.67 2.91 0 Q2.1 .67 .73 .92 Q-1.6 1.19 -2.55 .49 Q-2.73 0 -2.55 -.49Z');
    c.save();c.globalAlpha=.38;c.strokeStyle=light;c.lineWidth=.52;c.stroke(hull);c.restore();
    c.save();c.translate(.18,.22);c.fillStyle=ink;c.globalAlpha=.28;c.fill(hull);c.restore();
    for(const [width,col] of [[.38,ink],[.27,color(paint)],[.09,light],[.045,ink]]){
      c.strokeStyle=col;c.lineWidth=width;c.stroke(hull);
    }
    c.fillStyle=dark;c.fill(hull);
    c.save();c.clip(hull);
    for(let i=-4;i<=4;i++){
      const v=i*.206;
      rect(-2.65,v-.1,5.6,.2,color(i%2?'#986041':'#b87d4b'),.024);
      for(let j=0;j<4;j++){
        const u=-2.5+j*1.35+random()*.46;
        line([[u,v-.1],[u,v+.1]],ink,.018);
        line([[u+.1,v+.025],[u+.32,v],[u+.68,v-.018]],dark,.022);
      }
    }
    c.save();c.strokeStyle=ink;c.globalAlpha=.36;c.lineWidth=.44;c.stroke(hull);c.restore();
    for(const u of [-1.92,-.74,.45,1.63]){
      rect(u,-1.2,.25,2.4,color('#deb273'),.058);
      line([[u+.06,-.95],[u+.06,.95]],light,.023);
      for(const s of [-1,1])dot(u+.12,s*(Math.abs(u)>1?.52:.76),.048,dark,.02);
    }
    line([[1.98,-.75],[2.9,0],[1.98,.75]],ink,.04,color(paint));
    dot(2.22,0,.095,light,.03);
    c.restore();
    if(rig==='rowing'){
      for(const s of [-1,1]){
        line([[-1.66,s*.26],[1.78,s*.43]],ink,.135);
        line([[-1.66,s*.26],[1.78,s*.43]],light,.065);
        line([[1.1,s*.4],[1.25,s*.26],[1.81,s*.31],[1.83,s*.55],[1.25,s*.54]],ink,.04,wood);
      }
    }else{
      for(const s of [-1,1]){
        line([[-2.34,s*.42],[.14,0],[2.46,s*.18]],ink,.034);
        line([[.14,0],[-.87,s*.92]],ink,.035);
      }
      for(let i=0;i<2;i++)for(let j=0;j<2;j++){
        const u=-2.07+i*.57,v=-.53+j*.57;
        rect(u,v,.49,.5,color('#a56844'));
        line([[u,v],[u+.49,v+.5]],ink,.06);
        line([[u,v+.5],[u+.49,v]],ink,.04);
      }
      if(rig==='sail'){
        c.save();c.rotate(-.28);
        rect(-.12,-1.42,.13,2.84,dark);
        for(const s of [-1,1]){
          line([[0,0],[0,s*1.26],[.46,s*1.08],[1.05,s*.58],[1.27,0]],ink,.04,light);
          line([[0,s*.74],[.74,s*.58],[1.1,s*.32],[0,s*.49]],ink,.026,color(paint));
          line([[0,s*1.28],[2.32,0]],ink,.03);
        }
        c.restore();
      }else{
        rect(-.32,-.64,1.58,1.28,color(paint));
        for(let i=0;i<4;i++)rect(-.31+i*.39,-.64,.19,1.28,light,.023);
        line([[-.31,0],[1.25,0]],ink,.05);
      }
      dot(0,0,.16,dark);dot(0,0,.09,wood,.025);
    }
    for(const r of [.24,.18,.12,.06])dot(rig==='rowing'?-1.18:1.58,0,r,light,.028);
    c.restore();
  }
  const pier=5.2;
  c.save();c.globalAlpha=.26;c.fillStyle=ink;
  c.fillRect(pier+.18,-.88,landing-pier+.74,2.4);c.fillRect(pier-.84,-5.15,2.45,11);c.restore();
  const n=Math.ceil((landing-pier+1)/.42),step=(landing-pier+1)/n;
  for(let i=0;i<n;i++){
    const x=pier+i*step;
    rect(x,-1.1,step,2.2,color(random()<.5?'#b98659':'#c69765'));
    line([[x+.12,-.8],[x+.16,-.27],[x+.1,.54]],dark,.025);
    for(const s of [-1,1])dot(x+step/2,.9*s,.04,ink,0);
  }
  for(let i=0;i<25;i++){
    const v=-5.5+.44*i;
    rect(4.05,v,2.34,.44,i%3?wood:color('#c79561'));
    line([[4.2,v+.18],[5,v+.14],[5.84,v+.21]],dark,.025);
  }
  function post(x,v){dot(x,v,.22,dark,.066);dot(x-.035,v-.045,.15,wood);dot(x-.04,v-.04,.068,dark,.024);}
  for(const s of [-1,1]){
    for(let x=7.8;x<landing+1;x+=2.2)post(x,s*1.06);
    for(const v of [1.3,3.28,5.38])for(const x of [4.17,6.28])post(x,v*s);
    line([[7.8,s*1.06],[8.1,s*2.4],[9.1,s*2.54]],ink,.062);
    line([[12.2,s*1.06],[12.6,s*1.65],[12.2,s*2.5]],ink,.062);
    boat(9.65,s*2.48,s*.08,s<0?.88:.96,s<0?'#94483b':'#46746a');
  }
  line([[4.17,-3.28],[2.39,-2.47]],ink,.058);line([[4.17,1.3],[2.4,1.96]],ink,.058);
  boat(2.31,-.4,Math.PI/2+.05,1.18,'#a04e3e','sail');
  const item=(name,x,v,size)=>{
    c.save();c.translate(x,v);c.scale(size,size);symbol(c,name,setFor(d.settings),p,0);c.restore();
  };
  if(reach){
    // Stone waterfront backed by the same straight curtain that holds the
    // entrance. Leave a clear road between the main pier and the gate.
    for(const [from,to] of [[low,-1.18],[1.18,high]]){
      rect(14.35,from,8.8,to-from,color('#cbb997'),.095);
      c.save();c.beginPath();c.rect(14.35,from,8.8,to-from);c.clip();
      for(let j=0;j<(to-from)*2;j++){
        const v=from+j*.5;
        c.globalAlpha=.22;
        for(let i=-1;i<10;i++)rect(14.35+i+(j%2)*.5,v,1,.5,color(random()<.5?'#e5d9b8':'#ad9d84'),.025);
        c.globalAlpha=1;
        rect(14.3,v,.62,.5,color(j%3?'#b9ac92':'#a59987'));
        if(!(j%5))post(14.59,v+.23);
      }
      c.restore();
      for(let v=from+2;v<to-1.7;v+=4.3+random()*.65){
        if(Math.abs(v)<4.8)continue;
        if(random()<.29){
          for(const u of [17.4,18.5,19.6])for(const t of [-.6,.6])
            item(random()<.55?'barrel':'crate',u+random()*.15,v+t,1.14);
          item('handcart',16.08,v,1.55);
          continue;
        }
        c.save();c.translate(18.8,v);c.rotate(Math.PI/2);
        rect(-1.57,-1.24,3.14,2.48,dark,.09);
        const dye=color(random()<.5?'#a74c39':'#4f817b');
        for(let j=0;j<8;j++){
          const col=j%2?light:dye;
          rect(-1.52+j*.38,-1.16,.38,2.32,col,.035);
          dot(-1.33+j*.38,1.18,.19,col,.028,.14);
        }
        line([[-1.52,0],[1.52,0]],ink,.07);
        c.restore();
        item('barrel',16.8,v-.46,1.08);item('crate',16.8,v+.51,1);
      }
    }
    const grand=level.harbourSize==='grand';
    for(const [i,v] of arms.entries()){
      const start=grand?(i%2?-4.4:-7.5):-.8;
      const count=Math.ceil((15.2-start)/.49),step=(15.2-start)/count;
      c.save();c.globalAlpha=.26;c.fillStyle=ink;c.fillRect(start+.21,v-.89,15.2-start,2.45);c.restore();
      for(let j=0;j<count;j++){
        const x=start+j*step;
        rect(x,v-1.13,step,2.26,color(j%3?'#c79561':'#ae774e'));
        line([[x+.17,v-.91],[x+.14,v-.17],[x+.22,v+.65]],dark,.025);
        if(j%5===0)for(const s of [-1,1])post(x+.23,v+s*1.07);
      }
      for(const s of [-1,1]){
        const cols=['#974f3b','#3d7777','#d59c50','#42566b'];
        const t=v+2.88*s;
        for(const x of [6,11.6])line([[x,v+s],[x+.29,t]],ink,.06);
        const rig=random.pick(['sail','cargo','rowing']);
        boat(8.63,t,s*.045+(random()<.5?Math.PI:0),1.28+random()*.18,random.pick(cols),rig);
        if(grand){
          const x=start+4.36;
          for(const u of [x-2.55,x+2.58])line([[u,v+s],[u-.19,t]],ink,.058);
          boat(x,t,-s*.035+(random()<.5?Math.PI:0),1.17+random()*.17,random.pick(cols),rig==='sail'?'cargo':'sail');
        }
      }
      for(const u of [start+.61,start+1.64,13.65])item('crate',u,v-.46,1.06);
      item('barrel',start+.68,v+.47,.98);
    }
    if(grand){
      for(const s of [-1,1])line([[4.1,s*3.35],[-4,s*4.35]],ink,.06);
      boat(-4.7,0,Math.PI/2,2.14,'#245b67','sail');
    }
  }
  for(const [x,v,type] of [[4.8,4.68,'barrel'],[5.7,4.54,'crate'],[5.64,-4.76,'barrel'],[landing+1,1.81,'crate'],[landing+2,1.88,'barrel']])item(type,x,v,1.03);
  // Twine mesh, cork floats and an open fish box.
  rect(4.5,-4,1.42,1.8,color('#839379'));
  for(let j=0;j<6;j++)for(let i=0;i<4;i++){
    const x=4.5+i*.35,v=-4+j*.3;
    line([[x,v+.15],[x+.175,v],[x+.35,v+.15],[x+.175,v+.3],[x,v+.15]],ink,.026);
  }
  for(let i=0;i<6;i++)dot(4.5,-3.9+i*.31,.097,light,.03);
  rect(4.48,2.3,1.45,1.44,dark);rect(4.6,2.4,1.21,1.23,wood);
  for(let j=0;j<3;j++){
    const v=2.61+j*.4;
    line([[4.73,v-.13],[4.73,v+.13],[4.98,v]],ink,.03,color('#708d8c'));
    dot(5.26,v,.39,color('#c2cfba'),.036,.14);dot(5.5,v-.025,.046,ink,0);
  }
  c.restore();
}
