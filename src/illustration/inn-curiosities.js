// Top-down fixtures in the taproom's timber, metal and enamel palette.
// Single objects use a 50-unit frame, long cabinets and displays use 100.
export function drawInnCuriosity(type,g){
  const {box,disc,path,line,turn,frame,flame,ink,wood,oak,dark,steel,tin,brass,linen,coal,red,green,teal,clay,gold,bone,dye}=g;
  const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
  const pair=fn=>{fn(-1);fn(1);};
  const radial=(n,fn)=>each(n,i=>turn(0,0,i*Math.PI*2/n,()=>fn(i)));
  function plinth(fill){
    disc(0,0,22,dark,1.7);disc(0,0,20,oak);disc(0,0,17,fill);
    radial(8,()=>disc(0,18.6,.95,brass,.55));
  }
  function glass(x,y,r){
    disc(x,y,r,brass,1.5);disc(x,y,r-2,teal);
    path([[x-r*.62,y],[x-r*.46,y-r*.42],[x,y-r*.63]],null,1);
    disc(x-r*.27,y-r*.32,r*.16,bone,0);
  }
  function leaf(x,y,angle,color){
    turn(x,y,angle,()=>{
      path([[0,0],[-4,-5],[-3,-9],[1,-12],[4,-7],[3,-3]],color,.9);
      line(0,0,1,-8,.55);
    });
  }
  function key(x,y){
    line(x,y,x,y+7,2.9);box(x+1,y+6,3.6,1.7,brass,.6);
    box(x,y+3,1.4,7,gold,0);disc(x,y,2.7,brass,.85);disc(x,y,1,dark,.5);
  }
  switch(type){
    case 'inn-tidewell':
      disc(0,0,23,coal,1.6);
      radial(12,i=>path([[-5.4,-21],[5.4,-21],[4,-15],[-4,-15]],i%3?tin:steel));
      disc(0,0,15,teal);disc(1,1,12,coal,.6);
      pair(s=>box(s*5,12,2.5,17,steel));
      for(const y of [5,10,15])box(0,y,10,2,brass,.75);
      for(const [x,y] of [[-8,-6],[5,-9],[9,-4]]){
        disc(x,y,2,brass,.7);disc(x-.5,y-.6,.65,bone,0);
      }
      disc(-7,1,4,null,.55,1.7);disc(-7,1,1.7,teal,0,.75);
      break;
    case 'inn-oracle':
      frame(oak);
      path([[-26,0],[-42,-12],[-38,0],[-42,12]],brass,1.5);
      pair(s=>path([[-8,s*7],[-19,s*15],[6,s*11],[13,s*6]],clay));
      path([[-34,0],[-15,-8],[4,-12],[23,-9],[39,-3],[26,1],[38,4],[17,10],[-9,9]],brass,1.7);
      each(6,i=>each(3,j=>disc(-16+5*i+j%2*2,(j-1)*4,2.4,(i+j)%3?brass:gold,.65,2.8)));
      path([[21,-9],[15,-4],[15,5],[20,9]],null,1.5);
      disc(25,-4,3.6,teal);disc(26,-5,1.1,bone,0);
      turn(35,2,.25,()=>{box(0,0,12,5,linen);line(-4,0,2,0);});
      break;
    case 'inn-tree':
      plinth(dark);
      radial(7,i=>{box(0,-8,3,16,wood);leaf(0,-10,0,i%2?green:teal);leaf(0,-7,.7,green);});
      disc(0,0,5,oak);disc(0,0,3,wood,.6);
      for(const [x,y] of [[-11,-6],[7,-13],[5,4]])key(x,y);
      for(const [x,y] of [[-4,-14],[14,0],[-8,10]]){
        disc(x,y,3.2,red);disc(x-1,y-1,.95,linen,0);
      }
      break;
    case 'inn-lens':
      plinth(wood);
      radial(3,()=>{box(0,10,4,17,brass);disc(0,16,2.3,steel);});
      turn(0,0,.68,()=>{
        box(-5,0,32,7,dark);box(-2,0,25,11,oak);
        for(const x of [-18,-11,4])box(x,0,3,14,brass);
        glass(10,0,10);
      });
      break;
    case 'inn-snail':
      disc(-6,1,39,green,1.7,11);
      pair(s=>{line(26,s*5,39,s*16,2.8);disc(40,s*16,3,brass);disc(41,s*16,1,ink,0);});
      disc(27,0,10,green);disc(-6,0,22,wood,1.8);disc(-6,0,19,oak);
      const spiral=[];
      each(50,i=>{const a=i*.26,r=18-i*.33;spiral.push([-6+Math.cos(a)*r,Math.sin(a)*r]);});
      path(spiral,null,1.7);
      box(6,5,13,16,dark,1.1,5);box(6,5,9,13,teal,.9,4);
      disc(8,6,1.3,gold);disc(-13,-10,5,tin);disc(-13,-10,2,brass);
      break;
    case 'inn-hive':
      frame(wood);
      for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++){
        const x=i*8.6+(j%2)*4.3,y=j*7.4;
        path([[x,y-5],[x+4.3,y-2.5],[x+4.3,y+2.5],[x,y+5],[x-4.3,y+2.5],[x-4.3,y-2.5]],(j+i)%3?brass:gold,.85);
      }
      box(0,3,5,27,linen);disc(0,0,5,red);disc(0,0,3,null,.7);
      pair(s=>turn(s*11,-6*s,.6,()=>{pair(t=>disc(t*2,0,2,bone,.6,3));disc(0,1,1.9,brass,.9,3);line(-2,1,2,1,1.4);}));
      break;
    case 'inn-compass':
      plinth(teal);
      radial(8,i=>{
        const h=i%2?10:16;
        path([[-4,0],[0,-h],[4,0]],linen);path([[0,0],[0,-h],[4,0]],brass,.55);
      });
      turn(0,0,.58,()=>path([[0,-19],[3,1],[0,16],[-3,1]],red,1.3));
      disc(0,0,3,brass);
      break;
    case 'inn-bell':
      pair(s=>{box(s*18,0,7,42,wood,1.4);box(s*18,13,8,5,steel);});
      box(0,-14,44,8,oak,1.5);disc(0,-10,7,brass);
      path([[-7,-11],[7,-11],[11,6],[16,11],[-16,11],[-11,6]],brass,1.6);
      path([[-6,-6],[-4,-6],[-6,5],[-10,7]],gold,0);
      disc(0,12,17,brass,1.5,6);disc(0,12,13,dark,1,3.8);disc(1,15,4,teal);
      pair(s=>disc(s*18,-14,2,tin));
      break;
    case 'inn-mirror':
      frame(wood);box(0,-5,76,23,brass,1.3,5);box(0,-5,70,19,teal,1,4);
      for(const x of [-29,-22,8])path([[x,2],[x+10,-12],[x+14,-12],[x+4,2]],tin,0);
      box(0,12,83,12,oak);pair(s=>{disc(s*18,11,9,linen);disc(s*18,11,6,null,.6);disc(s*31,10,3.5,brass);flame(s*36,-6);});
      break;
    case 'inn-egg':
      plinth(coal);
      radial(11,i=>{disc(0,14,3.6,i%2?red:clay);disc(0,13,1.7,gold,0);});
      disc(0,0,10,teal,1.5,14);
      path([[-9,-4],[-3,-1],[-2,-6],[4,0],[9,-3]],null,1.6);
      disc(-4,-7,2.1,tin,0,3);disc(3,6,2.4,brass);disc(-3,9,1.3,brass);
      break;
    case 'inn-whale':
      pair(s=>{box(0,14*s,92,7,wood,1.6);pair(t=>disc(t*42,14*s,1.8,brass));});
      each(9,i=>{
        const x=i*9-36,h=21-Math.abs(i-5)*2.2;
        pair(s=>path([[x-2,0],[x-4,h*s*.53],[x+1,h*s],[x+5,h*s],[x,h*s*.5],[x+2,0]],bone,1.15));
        box(x,0,9,8,linen,1,3);disc(x,0,1.6,tin,.7);
      });
      break;
    case 'inn-loom':
      frame(oak);
      each(23,i=>box((i-11)*3,-2,2.1,33,linen,.4));
      box(0,7,69,18,dye);
      for(const y of [1,11,14])box(0,y,68,1.6,brass,.4);
      each(6,i=>turn(i*11-28,6,.78,()=>box(0,0,5,5,linen,.6)));
      turn(6,-6,-.22,()=>{
        path([[-21,0],[-12,-4],[14,-4],[21,0],[14,4],[-12,4]],wood,1.3);
        box(0,0,17,6,red);each(5,i=>line(i*3-6,-3,i*3-6,3,.55));
      });
      break;
    case 'inn-moth':
      plinth(coal);disc(0,0,14,brass);disc(0,0,11,gold);
      pair(s=>{
        path([[0,0],[s*10,-12],[s*21,-14],[s*18,-2],[s*12,2],[s*15,10],[s*8,15],[0,6]],teal,1.5);
        disc(12*s,-6,4,linen);disc(12*s,-6,2,red);
        disc(9*s,8,2.5,brass);line(0,-6,6*s,-16,1.3);
      });
      disc(0,1,3.2,brass,1,10);disc(0,-7,3.5,linen);
      break;
    case 'inn-clock':
      plinth(linen);
      radial(12,()=>box(0,-14,1.6,4,dark,.45));
      line(0,0,-8,-4,2.5);line(0,0,4,-11,1.8);disc(0,0,2.5,brass);
      disc(6,9,7,brass);disc(6,9,5,teal);line(6,9,3,7,1.5);
      break;
    case 'inn-anchor':
      frame(oak);
      each(8,i=>disc(-35+i*7,-10+Math.sin(i*.7)*4,i%2?5:4,i%2?tin:steel,1,i%2?2:4));
      disc(-27,1,8,steel,1.5);disc(-27,1,4,dark);
      box(0,1,49,6,steel,1.5);box(-13,1,6,32,brass);
      pair(s=>path([[19,1],[21,10*s],[15,13*s],[14,9*s],[6,15*s],[16,20*s],[16,17*s],[27,14*s],[34,0]],steel,1.35));
      box(27,0,12,5,tin,.8);
      break;
    case 'inn-cards':
      plinth(green);
      each(4,i=>turn((i-1.5)*5,Math.abs(i-1.5)*2-3,(i-1.5)*.32,()=>{
        box(0,0,11,18,bone);path([[0,-4],[3,0],[0,4],[-3,0]],i%2?red:coal,.5);
        disc(-3,-6,.8,red,0);
      }));
      for(const [x,y] of [[-9,10],[-4,12],[1,10]])disc(x,y,3,brass);
      break;
    case 'inn-mushrooms':
      frame(wood);
      for(const x of [-31,-9,10,32])pair(s=>leaf(x,s*7,s*1.05,green));
      for(const [x,y,r] of [[-28,-5,10],[-18,8,7],[27,0,13],[14,-9,5],[-3,-2,14],[11,9,6]]){
        disc(x,y,r,linen,1.3);disc(x-1,y-1,r*.83,r>8?red:clay);
        turn(x-1,y-1,x,()=>radial(4,()=>disc(0,r*.49,r*.13,bone,0)));
        disc(x-2,y-2,r*.18,bone,0);
      }
      break;
    case 'inn-maze':
      frame(wood);box(0,0,34,33,oak);
      for(const pts of [[[-10,-16],[-10,-5],[4,-5],[4,-10]],[[10,-16],[10,3],[-3,3],[-3,9]],[[-16,3],[-10,3],[-10,16]],[[16,10],[4,10],[4,16]]])path(pts,null,2.6);
      path([[-3,7],[-6,12],[-2,14],[2,12]],null,.8);
      disc(-4,5,3.8,tin,1,5);pair(s=>disc(-4+s*3,2,2,linen));
      path([[-8,1],[-9,-4],[-6,-2],[-4,-5],[-2,-2],[1,-4],[0,1]],gold);
      break;
  }
}
