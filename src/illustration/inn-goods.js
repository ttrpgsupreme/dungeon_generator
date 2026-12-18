import {drawInnCuriosity} from './inn-curiosities.js';
import {furRugs,fireplaces} from '../content/inn-goods.js';
import {drawHide,drawFireplace} from './fireside.js';
// Coordinates are in the same local frame as the other movable fixtures.
export function drawGoods(type,v,g){
  if(furRugs.includes(type))return drawHide(type,g);
  if(fireplaces.includes(type))return drawFireplace(type,g);
  if(type.startsWith('inn-'))return drawInnCuriosity(type,g);
  const {box,disc,path,line,turn,studs,frame,flame,bottle,ink,wood,oak,dark,steel,tin,brass,linen,coal,red,green,teal,clay,gold,bone,dye}=g;
  const colors=[red,teal,green,brass];
  const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
  const pair=fn=>{fn(-1);fn(1);};
  function boards(w=92,h=42,n=6){
    box(0,0,w,h,dark,1.7);
    each(n,i=>{
      const x=(i+.5-n/2)*w/n;
      box(x,0,w/n-1,h-1,i%3?wood:oak,.7);
      line(x-2,-h*.35,x-1,h*.18,.38);line(x+3,0,x+3,h*.4,.38);
      pair(s=>disc(x,s*(h/2-3),.85,ink,0));
    });
  }
  function barrel(x,y,a){
    disc(x,y,a,dark,1.4);disc(x,y,a*.88,oak);
    for(const t of [-.6,-.22,.22,.6]){
      const h=a*Math.sqrt(.76-t*t);line(x+t*a,y-h,x+t*a,y+h,.58);
    }
    pair(s=>box(x,y+s*a*.52,a*1.53,a*.16,steel,.8));
    disc(x+a*.32,y-a*.15,a*.125,brass);
  }
  function cushion(x,w){
    box(x,1,w,32,dye,1.6,6);box(x,1,w-5,27,null,.65,5);
    pair(s=>{disc(x+s*5,0,1.4,brass,.5);line(x+s*5,0,x+s*9,4,.5);});
  }
  function page(x,y,angle,w=21,h=25){
    turn(x,y,angle,()=>{box(0,0,w,h,linen,1);each(5,i=>line(-w*.35,(i-2)*h*.14,w*(i===4?.08:.35),(i-2)*h*.14,.75));});
  }
  function jug(x,y,a){
    disc(x+a*.84,y,a*.46,brass);disc(x,y,a,oak);disc(x,y,a*.82,linen);
    disc(x-1,y+1,a*.61,clay,.45);disc(x+1,y-2,a*.23,bone,0);
  }
  function rim(){
    disc(0,0,21,dark,1.6);disc(0,0,18.5,linen);disc(0,0,16,null,.8);
  }
  function log(x,y,a,w=33){
    turn(x,y,a,()=>{box(0,0,w,8,wood,1.2,2);line(-w*.4,1,w*.34,1,.5);
      disc(w/2-2,0,2.2,oak,.8,3.7);disc(w/2-2,0,.9,dark,0,1.9);});
  }
  function stone(x,y,a,k){
    turn(x,y,a,()=>{path([[-k,-k*.3],[-k*.5,-k*.82],[k*.6,-k*.7],[k,k*.3],[0,k*.78],[-k,k*.4]],steel);
      path([[-k,-k*.3],[-k*.5,-k*.82],[k*.6,-k*.7],[k*.25,-k*.22]],tin,.55);});
  }
  switch(type){
    case 'stallrail':
      box(0,0,14,49,dark,1.5);box(0,0,9,48,oak);
      pair(s=>line(s*2,-20,s*2,20,.6));
      for(const y of [-21,0,21]){
        box(0,y,31,7,wood,1.4);box(0,y,22,5,oak,.65);box(0,y,8,2,steel,.5);
      }
      break;
    case 'hayrack':
      frame();each(36,i=>turn(12*Math.sin(i*4),11*Math.cos(i*3),Math.sin(i*7)*.8,()=>{
        box(0,0,2,13,i%2?gold:linen,.38);
      }));
      each(5,i=>box(i*8-16,6,3,25,wood));box(0,15,44,5,oak);studs(17,15);break;
    case 'feedbin':
      barrel(0,0,21);disc(0,0,16,brass);
      each(37,i=>disc(Math.sqrt(i)*2.25*Math.sin(i*2.4),Math.sqrt(i)*2.25*Math.cos(i*2.4),1.8,i%3?linen:oak,.45,1.25));
      turn(6,1,.5,()=>{box(0,-7,4,18,oak);disc(0,4,6,tin,1,7);});break;
    case 'tackhooks':
      box(0,-16,46,7,oak);pair(s=>{
        disc(10*s,0,9,null,3,17);disc(10*s,0,8, null,1,16);
        box(10*s,6,19,4,wood);disc(10*s,-15,3,brass);disc(10*s,9,3,brass);
      });break;
    case 'vanity':
      boards(92,43,8);box(0,-12,88,17,dark,1.2,4);
      pair(s=>{box(31*s,-12,21,12,teal);line(31*s-5,-8,31*s,-16);});
      disc(0,-11,20,brass,1.4,12);disc(0,-11,17,'#9bbaba',1,10);
      pair(s=>line(5*s-4,-5,5*s+4,-17,.8));pair(s=>disc(s*40,-12,2,brass));break;
    case 'jewelcase':
      frame();box(0,-9,30,12,red);box(0,7,30,14,coal);
      each(4,i=>disc(i*7-10,7,3,colors[i],.6));studs(16,15);break;
    case 'hairbrush':
      turn(-6,0,.38,()=>{box(0,6,5,27,oak);disc(0,-7,10,wood,1.5,13);
        each(4,i=>each(4,j=>disc(i*4-6,j*4-13,.9,brass,0)));});
      turn(11,3,.35,()=>{box(4,0,4,32,bone);each(9,i=>line(-4,i*3-12,3,i*3-12,1.5));});break;
    case 'slippers':
      pair(s=>turn(10*s,0,s*.19,()=>{box(0,0,16,37,wood,1.5,7);box(0,-7,16,20,dye,1,6);disc(0,-6,3,brass);}));break;
    case 'nightjug':
      disc(-3,0,18,teal,1.5);disc(-3,0,11,linen);disc(-3,0,8,steel);
      disc(15,0,7,brass);disc(15,0,4,dark);path([[-10,-6],[-23,0],[-10,6]],linen);break;
    case 'foldedrobe':
      box(0,0,36,41,dye,1.6,4);pair(s=>path([[s*16,-16],[s*11,-19],[-s*5,16],[-s*10,16]],linen));
      box(0,5,38,6,brass);disc(0,5,4,dark);break;
    case 'tapbar':
      boards(94,42,9);box(0,-5,82,16,dark);box(0,-5,78,12,steel);
      each(4,i=>{const x=(i-1.5)*19;disc(x,-6,5,brass);box(x,0,3,16,brass);disc(x,7,3.8,colors[i]);});
      box(0,17,88,3,brass);break;
    case 'barreturn':
      boards(43,43,4);pair(s=>box(s*18,0,3,41,brass));jug(-6,5,7);bottle(6,-6,6,green);break;
    case 'barback':
      frame();pair(s=>each(9,i=>bottle((i-4)*8.3,s*8,3.6,colors[(i+v+(s+1))%4])));box(0,0,78,3,oak);break;
    case 'alecradle':
      pair(s=>box(12*s,0,6,43,dark));barrel(0,-2,18);box(0,13,5,15,brass);box(0,11,14,4,brass);disc(0,20,3,coal);break;
    case 'settle':case 'fireside':{
      const sofa=type==='settle',w=sofa?90:44;
      box(0,1,w,42,dark,1.8,6);
      if(sofa)each(3,i=>cushion((i-1)*25,25));else cushion(0,32);
      box(0,-15,w-3,10,dye,1.3,4);
      pair(s=>{box(s*(w/2-4),2,8,32,oak,1.5,3);disc(s*(w/2-4),14,2,brass);});
      each(sofa?8:4,i=>disc((i+.5)*(w-8)/(sofa?8:4)-w/2+4,-15,1,brass,.5));break;
    }
    case 'logbin':frame();each(4,i=>log(0,i*8-12,Math.sin(i+v)*.12,30));break;
    case 'coatpegs':
      box(0,-14,91,8,wood,1.6);each(4,i=>turn((i-1.5)*22,-11,Math.sin(i)*.1,()=>{
        path([[-2,0],[-9,8],[-11,27],[8,31],[10,9],[3,0]],colors[i],1.4);
        line(-2,8,-5,26);line(3,10,4,29);disc(0,1,3,brass);
      }));disc(10,2,10,oak);disc(10,2,6,dark);break;
    case 'keyboardrack':
      boards(44,42,4);pair(s=>each(4,i=>{const x=(i-1.5)*10,y=s*10;disc(x,y-4,3,brass);disc(x,y-4,1,dark,0);box(x,y+2,2,8,brass,.65);box(x+1.5,y+6,4,2,brass,.5);}));break;
    case 'boottray':
      frame();pair(s=>turn(8*s,0,s*.13,()=>{box(0,0,13,31,wood,1.3,6);disc(0,6,6,oak);disc(0,6,4,coal);each(3,i=>line(-4,i*3-9,4,i*3-9));}));break;
    case 'minstrel':
      boards();box(0,16,90,6,oak);pair(s=>{box(s*41,0,6,42,brass);disc(s*34,-12,6,dark);flame(s*34,-12);});
      turn(-10,-1,-.28,()=>{disc(0,1,12,oak);disc(0,1,4,dark);box(17,1,28,5,wood);box(30,1,6,8,brass);line(-7,1,29,1);});
      page(-28,3,.1,11,14);break;
    case 'lute':case 'fiddle':
      turn(0,0,.69,()=>{
        const violin=type==='fiddle';
        disc(0,10,violin?9:13,wood,1.6);disc(0,violin?0:7,violin?8:11,oak);
        box(0,-10,5,24,dark);box(0,-21,9,6,oak);disc(0,5,4,coal);box(0,14,14,3,brass);
        each(3,i=>line(i*1.4-1.4,-22,i*1.4-1.4,15,.52));
        if(violin){line(12,-14,14,14,2);line(14,-14,16,14);}
      });break;
    case 'pipes':
      each(7,i=>box(i*6-18,-i*2+5,5,39-i*4,oak));pair(s=>box(0,s*4-8,42,3,red));break;
    case 'songbook':
      box(0,0,44,34,red,1.8);pair(s=>{page(10*s,-1,s*.02,19,29);each(4,i=>disc(10*s+Math.sin(i*4)*5,i*3-5,1.4,ink,0));});break;
    case 'tiphat':
      disc(0,1,22,dye,1.6,16);disc(0,0,15,dark,1.2,12);each(7,i=>disc(Math.cos(i*4)*9,Math.sin(i)*6,3,gold,.65));break;
    case 'draughts':
      frame();each(6,i=>each(6,j=>{const x=(i-2.5)*5.2,y=(j-2.5)*5.2;box(x,y,5.2,5.2,(i+j)%2?dark:linen,0,0);
        if((i+j)%2&&(j===0||j===5||(i+j+v)%3===0))disc(x,y,2,j<3?red:bone,.5);}));break;
    case 'cardfan':
      each(4,i=>turn((i-1.5)*8,Math.abs(i-1.5)*3,(i-1.5)*.27,()=>{
        box(0,0,15,27,bone);path([[0,-6],[4,0],[0,6],[-4,0]],i%2?red:coal,.5);disc(-4,-10,1.5,red,0);
      }));break;
    case 'dicetray':
      frame(green);each(3,i=>turn(Math.sin(i*2.1)*10,Math.cos(i*2.1)*9,i+.4,()=>{
        box(0,0,12,12,bone);pair(s=>disc(s*3,s*3,1,ink,0));if(i)disc(0,0,1,ink,0);if(i===2)pair(s=>disc(-s*3,s*3,1,ink,0));
      }));break;
    case 'chipbox':
      frame();each(3,i=>each(5,j=>disc(i*10-10,j*5-10,4.6,colors[i],.75,3)));break;
    case 'cheeseplate':
      rim();path([[-13,-6],[2,-12],[10,6],[-10,8]],gold);
      each(4,i=>disc(i*3-8,Math.sin(i*4)*4,1.45,clay,0));each(8,i=>disc(5+Math.cos(i*2)*6,7+Math.sin(i)*4,3,green,.6));break;
    case 'roast':
      rim();disc(-2,0,12,clay,1.3,9);pair(s=>turn(6,6*s,.4*s,()=>{box(4,0,12,3,bone);disc(0,0,6,wood);}));
      each(3,i=>line(-9+i*4,-4,-6+i*4,3));break;
    case 'pottage':
      rim();disc(0,0,14,clay);each(9,i=>disc(Math.sin(i*4)*9,Math.cos(i)*8,2,i%2?green:gold,.55));
      turn(10,-7,.9,()=>{box(0,0,3,24,tin);disc(0,9,4,tin);});break;
    case 'beerflight':boards(43,27,4);each(3,i=>jug(i*13-14,i===1?-4:3,6));break;
    case 'tea':
      rim();disc(-4,-4,9,teal);disc(-4,-4,4,brass);path([[-10,-4],[-20,2],[-10,1]],teal);jug(9,0,5);jug(-3,10,5);break;
    case 'pastries':
      rim();each(6,i=>turn(Math.sin(i*2.4)*11,Math.cos(i*2.4)*10,i,()=>{disc(0,0,7,oak,1,5);pair(s=>line(s*2,-3,s*2+1,2));}));break;
    case 'sausages':case 'herbrack':
      box(0,-16,90,6,wood);each(7,i=>turn((i-3)*12,-15,Math.sin(i)*.07,()=>{
        line(0,0,0,30);disc(0,0,2,brass);each(3,j=>{
          if(type==='sausages')disc(0,j*10+7,4,i%2?red:clay,.8,5.2);
          else turn(0,10,(j-1)*.25,()=>{path([[0,-3],[4,9],[0,23],[-3,13]],j%2?teal:green,.7);line(0,3,0,16,.45);});
        });
      }));break;
    case 'dishstack':rim();each(4,i=>disc(i-3,2-i,15-i*2,i%2?linen:teal));break;
    case 'churn':barrel(0,0,21);box(0,0,32,6,wood);disc(0,0,6,brass);disc(0,0,3,dark);break;
    case 'ridgepole':case 'marketawning':
      box(0,0,88,40,linen,1.8);
      each(8,i=>{const x=(i-4)*11;
        if(type==='marketawning'){box(x+5.5,-5,11,30,i%2?dye:linen,.7);disc(x+5.5,10,5.5,i%2?dye:linen,.8,4);}
        else{pair(s=>path([[x,19*s],[x+11,19*s],[(x+11)*.78,0],[x*.78,0]],i%3===1?dye:linen,.7));}
      });
      pair(s=>{box(43*s,0,4,43,wood);pair(t=>disc(44*s,t*20,2,brass));});
      if(type==='ridgepole')box(0,0,76,3,oak);else box(0,18,84,5,oak);
      break;
    case 'packcart':
      pair(s=>pair(t=>box(27*s,18*t,22,10,coal,1.2,3)));
      boards(86,33,7);barrel(-26,0,13);box(0,0,21,27,linen);box(0,0,21,3,dark);
      pair(s=>box(24,7*s,22,12,s===1?dye:oak));box(24,0,4,26,dark);break;
    case 'hitchrail':
      box(0,-6,90,9,wood);each(3,i=>{box(i*39-39,-6,13,14,oak,1.3);disc(i*39-39,-6,4,steel);});
      pair(s=>{disc(s*20,5,10,null,2);disc(s*20,5,8,null);line(s*20,13,s*12,20,2);});break;
    case 'saddletree':
      box(0,0,14,44,dark);pair(s=>{box(14*s,0,12,32,wood,1,5);box(18*s,7,8,10,null,2);});
      box(0,0,24,32,clay,1.4,7);pair(s=>box(0,s*12,28,6,dark,1,3));studs(11,12);break;
    case 'haybales':
      each(3,i=>turn(i*29-29,0,.03*Math.sin(i),()=>{
        box(0,0,28,39,brass,1.2,4);each(14,j=>line(Math.sin(j*3)*9,Math.cos(j)*13,Math.sin(j*3)*9+2,Math.cos(j)*13+4,.5));
        pair(s=>box(0,s*10,28,3,dark,.6));}));break;
    case 'packframe':
      box(0,0,35,42,wood,1.5,6);pair(s=>box(s*17,3,10,20,dark,1.1,4));
      box(0,5,25,25,oak,1.3,5);box(0,-13,44,14,dye,1.3,6);pair(s=>box(9*s,0,4,38,dark));studs(9,8);break;
    case 'campstove':
      each(9,i=>stone(Math.cos(i*.698)*17,Math.sin(i*.698)*17,i,5));
      pair(s=>turn(0,0,s*.65,()=>log(0,0,0,33)));flame(0,8);disc(0,-1,11,coal);disc(0,-1,8,steel);box(0,-1,9,3,dark);break;
    case 'sawhorse':
      pair(s=>pair(t=>box(29*s,12*t,10,17,wood)));log(0,-3,.05,89);log(0,6,-.05,85);
      turn(0,0,.33,()=>{box(0,0,44,8,tin);box(-21,0,13,11,oak);each(10,i=>line(i*3-12,1,i*3-11,4));});break;
    case 'woodpile':
      each(5,i=>log(Math.sin(i)*3,i*8-16,.02*Math.cos(i),78+i%2*6));pair(s=>box(24*s,0,4,42,oak));break;
    case 'mapcase':
      turn(0,0,.18,()=>{box(0,0,34,33,linen);pair(s=>box(16*s,0,5,39,oak));path([[-12,0],[-7,-9],[-1,-3],[6,-9],[12,2],[6,10],[-4,6]],green,.65);
        path([[-10,-12],[-3,-4],[-4,3],[8,11]],null,1.1);disc(6,-5,3,red);});
      path([[0,12],[12,-7],[18,16]],null,2);disc(12,-7,3,brass);break;
    case 'letters':
      page(-6,-4,-.26);page(6,4,.33);turn(-4,9,-.13,()=>{box(0,0,25,14,bone);path([[-12,-7],[0,2],[12,-7]],null);disc(0,1,3,red);});break;
    case 'purse':
      disc(-8,-6,12,wood,1.5,14);box(0,3,13,5,dark);each(16,i=>disc(4+Math.sin(i*4)*13,8+Math.cos(i)*9,3.2,gold,.6));break;
    case 'dyebasket':
      disc(0,0,21,oak,1.6);disc(0,0,18,dark);
      each(4,i=>turn(i%2?8:-8,i<2?-8:8,i,()=>{disc(0,0,9,colors[i]);each(4,j=>line(j*3-6,6,j*3-4,-6,.6));}));break;
    case 'amenders':
      box(0,0,40,34,wood);box(-8,0,18,30,dye);each(6,i=>line(-13,i*4-10,-9,i*4-10));
      pair(s=>{disc(9,7*s,7,s===1?linen:red);disc(9,7*s,2,dark);});line(-15,10,1,-14,1.5);break;
    case 'armourheap':
      turn(0,0,.72,()=>{box(0,0,5,46,tin);box(0,13,18,4,brass);});
      disc(-7,-4,14,steel);disc(-7,-4,8,dark);disc(-7,-4,4,brass);
      disc(7,7,13,tin);box(7,9,20,5,coal);box(7,9,3,14,steel);break;
    case 'splinters':case 'barricade':
      each(6,i=>turn(Math.sin(i*4)*7,Math.cos(i)*12,(i-2)*.31*(type==='barricade'?.55:1),()=>{
        const w=type==='barricade'?68:24;
        path([[-w/2,-3],[w/2,-4],[w/2-4,0],[w/2,4],[-w/2,3]],i%2?wood:oak);
        line(-w*.4,1,w*.3,0,.5);disc(-w*.3,0,1,steel,.5);
      }));break;
    case 'rubbleheap':
      each(11,i=>stone(Math.sin(i*4)*i*1.7,Math.cos(i*4)*i*1.6,i,10-i*.58));break;
    case 'spiltwine':
      disc(3,3,16,red,0,10);each(6,i=>disc(Math.sin(i*4)*17,Math.cos(i)*14,2,red,0));
      turn(-5,-4,.7,()=>{box(0,0,15,23,green,1.3,4);box(0,-14,7,10,green);box(0,2,14,10,linen);});break;
  }
}
