import {PALETTES} from '../content/themes.js';
import {drawPetrified} from './petrified.js';
import {fixtures,petrified} from '../content/fixtures.js';
import {drawGoods} from './inn-goods.js';
import {furRugs} from '../content/inn-goods.js';
import {isPlant} from '../content/plants.js';
import {drawPlant} from './plants.js';

// Draw in the item's own frame. Wide objects use a double-width work area
// so rivets, vessels, candles and tools stay round when the piece rotates.
export function drawFixture(c,type,p,v,set){
  if(isPlant(type))return drawPlant(c,type,p,v,set);
  const wide=fixtures[type]?.[1]>5;
  const mono=set==='plain'||p.ink===PALETTES.ink.ink;
  if(Object.hasOwn(petrified,type))return drawPetrified(c,type,p,mono);
  const ink=mono?p.ink:'#302322',wood='#986040',oak='#c08a58',dark='#573832',steel='#657079',
    tin='#b5b5a1',brass='#dbab58',linen='#f1dcaf',coal='#413734',red='#a24735',green='#76894c',
    teal='#477675',clay='#be6941',gold='#ffce59',bone='#f5e6c8';
  const dye=[red,teal,green][v%3],r=wide?46:22;
  c.save();c.scale(wide?1/100:1/50,1/50);c.lineJoin='round';c.lineCap='round';
  function paint(fill,line=1){
    if(fill){
      c.fillStyle=mono?([ink,coal,dark].includes(fill)?p.faint:p.floor):fill;c.fill();
    }
    if(line){c.strokeStyle=ink;c.lineWidth=line;c.stroke();}
  }
  function box(x,y,w,h,fill,b=1,rad=1){
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,rad);paint(fill,b);
    if(!mono&&fill&&w>7&&h>4){
      c.save();c.globalAlpha*=.32;
      c.fillStyle=linen;c.fillRect(x-w/2+1,y-h/2+.65,w-2,.85);
      c.fillStyle=ink;c.fillRect(x-w/2+1,y+h/2-1.9,w-2,1.25);
      c.restore();
    }
  }
  function disc(x,y,a,fill,b=1,h=a){
    c.beginPath();c.ellipse(x,y,a,h,0,0,Math.PI*2);paint(fill,b);
  }
  function path(pts,fill,b=1){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    if(fill)c.closePath();paint(fill,b);
  }
  const line=(x,y,u,t,b=.75)=>path([[x,y],[u,t]],null,b);
  function turn(x,y,a,fn){c.save();c.translate(x,y);c.rotate(a);fn();c.restore();}
  function studs(w,h){
    for(const s of [-1,1])for(const t of [-1,1])disc(s*w,t*h,1.15,brass,.55);
  }
  function frame(color=wood){
    box(0,0,r*2,44,color,2,2);box(0,0,r*2-8,36,dark);
    for(const s of [-1,1]){
      box(0,18*s,r*2,4,color);line(-r+4,18*s,r-6,18*s,.45);
      box(s*(r-4),0,5,43,color);
    }
    studs(r-4,18);
  }
  function flame(x,y){
    if(!mono){
      const glow=c.createRadialGradient(x,y,1,x,y,9);
      glow.addColorStop(0,'#ffe785aa');glow.addColorStop(1,'#ed681300');
      c.fillStyle=glow;c.fillRect(x-9,y-9,18,18);
    }
    disc(x,y,4,clay,.7);disc(x,y,2.7,gold,0);disc(x-.5,y,1.4,bone,0);
  }
  function bottle(x,y,a,color){
    disc(x,y,a,color);disc(x,y,a*.46,brass,.7);disc(x-a*.46,y-a*.38,a*.16,linen,0);
  }
  function fruit(x,y,n){
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const u=x+7*(i-1)+Math.sin(i+j+v),t=y+7*(j-1)+Math.cos(i*j+v);
      disc(u,t,3.85,[red,green,brass][n%3],.7);disc(u-1,t-1,1,linen,0);line(u,t,u+1,t-2);
    }
  }
  if(!['stallrail','broodpearls','wyrmclutch','silkbag'].includes(type)&&!furRugs.includes(type)){c.save();c.globalAlpha=.26;disc(1,3,r+1,ink,0,21);c.restore();}
  switch(type){
    default:
      drawGoods(type,v,{box,disc,path,line,turn,studs,frame,flame,bottle,ink,wood,oak,dark,steel,tin,brass,linen,coal,red,green,teal,clay,gold,bone,dye});
      break;
    case 'breachedtomb':
      box(0,0,96,44,steel,2,5);box(0,0,86,34,tin,1,4);box(0,0,77,26,coal,2,3);
      disc(-28,0,9,bone);for(const s of [-4,4])disc(-30,s,2.3,ink);
      line(-21,0,16,0,3);
      for(let i=0;i<6;i++)box(-16+i*4,0,3,17-i,bone,.8);
      turn(23,0,-.19,()=>{box(0,0,40,37,tin,2);box(0,0,32,29,steel);path([[-19,-14],[-6,-4],[-10,2],[5,9],[6,18]],null,1.6);});
      break;
    case 'marrowpile':
      for(let i=0;i<7;i++)turn(7*Math.sin(i*3),5*Math.cos(i),i*2,()=>{
        box(0,0,25,3,bone);for(const s of [-1,1])for(const y of [-1,1])disc(s*12,y*1.6,2,linen,.6);
      });
      disc(-4,-4,8,bone,1.5);for(const x of [-7,-1])disc(x,-3,2,ink);box(-4,4,8,4,linen);
      break;
    case 'wyrmclutch':case 'broodpearls':case 'silkbag':{
      const dragon=type==='wyrmclutch';
      const cluster=dragon?[[-9,-7,9,-.54],[10,-5,8,.36],[1,10,8,.88]]:
        type==='silkbag'?[[0,1,15,-.17]]:[[-11,5,8,-.4],[10,9,7,.53],[2,-6,11,.23]];
      if(!dragon){
        c.save();c.globalAlpha*=.6;
        for(let i=0;i<22;i++){
          const a=i*2.4+v,b=a+.9+Math.cos(i)*.4;
          c.beginPath();c.moveTo(Math.sin(a)*17,Math.cos(a)*16);
          c.quadraticCurveTo(Math.sin(a+.4)*26,Math.cos(a+.4)*24,Math.sin(b)*16,Math.cos(b)*14);
          c.lineWidth=.34;c.strokeStyle=mono?ink:'#c3d3d6';c.stroke();
        }
        c.restore();
      }
      for(const [i,[x,y,s,angle]] of cluster.entries())turn(x,y,angle,()=>{
        c.scale(s/10,s/10);
        const shell=new Path2D('M0 -14 C6 -12 11 -2 10 5 C9 16 -8 16 -10 5 C-11 -2 -6 -13 0 -14Z');
        const g=c.createRadialGradient(-4,-5,1,0,1,12);
        g.addColorStop(0,dragon?'#ffedaf':'#fffce7');
        g.addColorStop(.52,dragon?['#b7714e','#71a19c','#b48dad'][i]:'#d1d9cb');
        g.addColorStop(1,dragon?'#492631':'#657481');
        c.fillStyle=mono?p.floor:g;c.fill(shell);
        c.lineWidth=1.65;c.strokeStyle=ink;c.stroke(shell);
        c.save();c.clip(shell);
        if(dragon){
          for(let j=0;j<15;j++){
            const a=j*2.4,b=9*Math.sqrt(j/15);
            disc(Math.cos(a)*b,Math.sin(a)*b*1.25,.43+j%3*.27,dark,0);
          }
          disc(-4,-6,1.5,linen,0,2.84);
        }else{
          c.globalAlpha*=.48;
          for(const [u,t,radius] of [[-4,-4,2.3],[1,-6,1.8],[3,-2,2.2],[-1,0,1.9],[-5,2,1.7],[1,5,2.1],[6,3,1.5],[-4,7,1.8]]){
            disc(u,t,radius,tin,.17);
            disc(u-.41,t-.4,radius*.68,linen,0);
          }
          for(let j=0;j<33;j++){
            const u=j*.92-14;
            c.beginPath();c.moveTo(-11,u-4);c.quadraticCurveTo(-2,u+6,11,u+(j%2?4:-7));
            c.lineWidth=j%3?.4:.75;c.strokeStyle=mono?ink:j%4?'#fff9e5':'#93a7af';c.stroke();
          }
        }
        c.restore();
      });
      break;
    }
    case 'tributechest':
      box(-17,-13,54,18,wood,2);box(-17,5,56,27,dark,2);box(-17,2,46,15,coal);
      for(const x of [-37,3])box(x,0,5,39,brass);
      for(let i=0;i<56;i++){
        const x=i<25?-32+i*1.3:6+Math.sin(i*4.3)*29+i*.24,y=i<25?Math.cos(i)*4:Math.cos(i*1.2)*13+5;
        disc(x,y,2.9,i%9?gold:dye,.75,2.3);disc(x-.8,y-.9,.9,linen,0);
      }
      break;
    case 'bograck':
      for(const x of [-36,36])box(x,0,6,44,wood,2);
      box(0,-12,92,6,oak,2);
      for(let i=0;i<5;i++)turn(-26+13*i,i%2?3:0,.14*Math.sin(i),()=>{
        line(0,-14,0,-5);path([[0,6],[-5,14],[5,14]],tin);
        disc(0,0,5,i%2?teal:tin,1.3,10);disc(-1,-6,1,ink);line(-3,-3,3,-2);
      });
      break;
    case 'reedbed':
      for(let i=0;i<26;i++)turn(0,Math.sin(i*3)*14,.16*Math.cos(i),()=>box(Math.sin(i)*6,0,80,3,i%3?green:oak,.7));
      for(const x of [-28,28])box(x,0,4,40,linen);
      box(-27,0,22,30,dark,1.5,7);box(-29,-1,17,27,wood,1,6);
      break;
    case 'silkprey':
      disc(0,1,45,tin,1.5,17);disc(-29,-1,12,bone);disc(7,-2,28,linen,.8,13);
      for(let i=-36;i<=36;i+=5){
        const h=16*Math.sqrt(1-i*i/1764);
        line(i-5,-h,i+5,h,.72);line(i+4,-h,i-5,h,.52);
      }
      break;
    case 'firebox':
      box(0,0,94,43,coal,2,4);
      for(const s of [-1,1]){
        for(let j=0;j<6;j++)box(-37.5+15*j,s*17,14,7,(j+v)%2?clay:red);
        for(let j=-1;j<=1;j++)box(40*s,j*8,11,8,red);
      }
      box(0,0,69,26,steel,1.4,5);box(0,0,61,21,red,1.5,4);
      for(let j=-3;j<=3;j++){flame(j*8,Math.sin(j+v)*4);box(j*8+4,0,2,23,coal,.7);}
      for(const s of [-1,1])box(s*33,0,5,42,steel);
      studs(33,17);break;
    case 'mouldbench':
      frame(steel);box(0,0,77,30,oak);
      for(let j=0;j<45;j++)disc(Math.sin(j*7)*36,Math.cos(j*9)*13,.55,dark,0);
      box(0,0,76,4,clay);for(let j=-2;j<=2;j++)for(const s of [-1,1]){
        box(j*14,s*7,3,12,clay,.6);box(j*14,s*9,10,8,coal);
        box(j*14,s*9,7,5,(j+v+s)%3?gold:steel,.5);
      }break;
    case 'quenchvat':
      frame(steel);box(0,0,76,30,teal,1.4,6);
      for(let j=0;j<12;j++)box(-31+j*5.5,Math.sin(j*5)*10,4+j%4,.8,tin,0);
      for(const x of [-26,26]){box(x,0,5,42,steel);disc(x,-17,1.3,brass);}
      turn(2,0,.28,()=>{box(0,0,28,5,tin);box(-12,0,2,12,brass);box(-17,0,8,3,dark);});break;
    case 'crucible':
      box(0,0,47,8,steel);disc(0,0,19,steel,2);disc(0,0,15,coal);
      disc(0,0,12,clay);disc(0,0,9,gold,0);
      path([[-6,-12],[0,-22],[6,-12]],clay);
      for(let i=0;i<7;i++)disc(Math.sin(i+v)*7,Math.cos(i)*6,1.6,linen,0);break;
    case 'memorial':
      box(0,1,91,41,steel,2,4);box(0,0,84,34,tin,1,3);
      for(const x of [-33,33]){
        box(x,0,10,40,steel);box(x,0,5,33,tin);for(const s of [-1,1])box(x,s*17,14,6,brass);
      }
      box(0,0,49,28,coal,1.4,4);
      for(let j=-2;j<=2;j++)for(const s of [-1,1]){
        box(12*s,j*4,12+Math.sin(j+v+s)*4,1,linen,0);
      }
      for(const y of [-15,15])path([[-6,y],[0,y-5],[6,y],[0,y+5]],brass);
      studs(42,15);break;
    case 'votives':
      disc(0,0,21,brass,1.7,18);disc(0,0,18,dark,1,15);
      for(const [x,y] of [[-10,-4],[0,-8],[10,-3],[-6,6],[6,6]]){disc(x,y,5,linen);flame(x,y);}break;
    case 'reliquary':case 'slipperchest':
      frame(type==='reliquary'?brass:wood);
      for(let j=-1;j<=1;j++)box(0,j*10,30,10,type==='reliquary'?red:oak);
      for(const s of [-1,1])box(s*12,0,4,41,type==='reliquary'?brass:steel);
      path([[0,-12],[9,0],[0,12],[-9,0]],brass);disc(0,0,4,dye);studs(12,16);break;
    case 'alembic':case 'washbowl':
      disc(-3,1,18,type==='alembic'?clay:linen,1.8);disc(-3,1,14,type==='alembic'?brass:teal);
      if(type==='alembic'){
        for(let i=0;i<3;i++)disc(-3,1,4+i*4,null,1.4);
        path([[-3,1],[-3,-12],[12,-18],[17,-8]],null,3);
      }else{disc(-8,-4,3,bone,0);disc(-10,2,1,bone,0);}
      bottle(13,-8,8,clay);break;
    case 'toolrail':
      frame();for(let i=-2;i<=2;i++)turn(i*15,0,i*.055,()=>{
        box(0,1,4,29,oak);box(0,-9,i%2?13:8,i%2?8:13,steel);line(-2,-10,2,-10);
        box(0,11,5,4,brass);
      });break;
    case 'pantryrack':case 'harvest':
      frame();if(wide){fruit(-25,0,v);fruit(0,0,v+1);fruit(25,0,v+2);
        for(const x of [-13,13])box(x,0,3,33,oak);
      }else{fruit(0,0,v);studs(17,17);}break;
    case 'linenpress':case 'scrollpress':case 'bottlebin':
      frame();for(let i=-2;i<=2;i++)for(const s of [-1,1]){
        const x=i*15,y=s*8;
        if(type==='bottlebin')bottle(x,y,6.5,[green,teal,red][(i+v+3)%3]);
        else if(type==='scrollpress')turn(x,y,.12*Math.sin(i+s),()=>{
          box(0,0,13,10,linen);box(0,0,3,11,dye);disc(0,1,2,red,.4);
        });
        else{box(x,y,14,14,(i+s+v)%3?linen:dye,1,3);line(x-5,y+3,x+5,y+3);}
      }box(0,0,77,2,oak);break;
    case 'arrowstand':
      disc(0,0,20,wood,1.7);disc(0,0,16,dark);
      for(let i=0;i<9;i++)turn(Math.cos(i*2.4)*i*1.65,Math.sin(i*2.4)*i*1.65,i,()=>{
        path([[-2,4],[-3,-3],[0,-6],[3,-3],[2,4],[0,2]],i%2?linen:red,.7);line(0,-5,0,5);
      });break;
    case 'fieldkit':
      box(0,4,32,32,wood,1.7,6);box(0,8,27,18,oak,1,4);box(0,-10,43,15,dye,1.6,6);
      for(const s of [-1,1]){box(s*10,0,4,37,dark);box(s*10,4,6,6,brass);}
      bottle(-1,10,6,steel);break;
    case 'boneheap':
      for(let i=0;i<6;i++)turn(Math.sin(i)*6,Math.cos(i)*7,i*1.9,()=>{
        box(0,0,27,4,bone);for(const s of [-1,1])disc(s*13,0,3,bone);
      });disc(3,-4,9,bone);for(const s of [-1,1])disc(3+s*4,-2,2,coal);break;
    case 'fernbed':case 'spar':
      for(let i=0;i<11;i++)turn(0,0,i*2.4+v,()=>{
        const h=22-i*.9;
        if(type==='spar'){
          path([[-5,0],[-5,-h+6],[0,-h],[5,-h+6],[5,0]],i%2?teal:steel);
          path([[0,0],[0,-h],[4,-h+5]],tin,.45);
        }else{
          path([[0,0],[-5,-h*.65],[0,-h],[5,-h*.65]],i%2?green:'#426149');
          line(0,0,0,-h+3);for(let j=1;j<4;j++)for(const s of [-1,1])line(0,-j*3,3*s,-j*3-3,.45);
        }
      });break;
  }
  c.restore();
}
