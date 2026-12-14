// Local pen strokes, 100 units across. All drawings share the map ink
// and use solid paper highlights so the monochrome export stays legible.
export function drawCuriosity(ctx,{id,x,y,radius:r,mount,angle},p,mono){
  const ink=p.ink,bone=mono?p.floor:'#fff0c7',brass=mono?'#beb8aa':'#d8a04b',
    jade=mono?'#858582':'#508681',rust=mono?'#969189':'#b45132',dark=mono?ink:'#302c32';
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r/50,r/50);
  ctx.lineJoin='round';ctx.lineCap='round';ctx.globalAlpha=.96;
  function pen(path,fill,stroke=ink,w=2){
    if(typeof path==='string')path=new Path2D(path);
    if(fill){
      ctx.fillStyle=fill;ctx.fill(path);
      if(p.illustrated){
        const wash=ctx.createLinearGradient(-24,-30,20,34);
        wash.addColorStop(0,'#ffffff38');wash.addColorStop(.48,'#ffffff00');wash.addColorStop(1,'#21181158');
        ctx.fillStyle=wash;ctx.fill(path);
      }
    }
    ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke(path);
  }
  function oval(a,b,w,h,...args){
    const path=new Path2D();path.ellipse(a,b,w,h,0,0,Math.PI*2);pen(path,...args);
  }
  function ring(r,...args){oval(0,0,r,r,...args);}
  function box(x,y,w,h,c){const path=new Path2D();path.rect(x-w,y-h,2*w,2*h);pen(path,c);}
  function dot(x,y,r,c){oval(x,y,r,r,c,ink,1);}
  function radial(n,fn){
    ctx.save();
    for(let i=0;i<n;i++){fn(i);ctx.rotate(Math.PI*2/n);}
    ctx.restore();
  }
  function pair(fn){ctx.save();fn();ctx.scale(-1,1);fn();ctx.restore();}
  const oak=mono?'#ccc':p.illustrated?'#aa7145':'#c39d72',iron=mono?'#888':'#77746b';
  // A common light direction for the mount, even on a rotated side wall.
  ctx.save();ctx.rotate(-angle);ctx.translate(2,4);ctx.rotate(angle);
  ctx.globalAlpha=.22;oval(0,0,47,mount==='plaque'?33:44,ink,ink,3);ctx.restore();
  if(mount==='plaque'||mount==='beam'){
    const fish=id==='oracle',height=fish?28:41;
    if(mount==='plaque'){
      pen('M-48 -'+(height-7)+'Q-43 -'+height+' 0 -'+height+'T48 -'+(height-7)+'V'+(height-7)+'Q0 '+(height+5)+' -48 '+(height-7)+'Z',oak,ink,3);
      for(const dy of [-15,0,15])pen('M-45 '+dy+'h90',null,ink,1);
    }else{
      pair(()=>{box(38,0,5,42,oak);box(38,31,7,4,iron);});
      box(0,-36,46,6,oak);
    }
    pair(()=>{box(38,-height+4,4,6,iron);dot(38,-height+4,1.5,bone);});
    ctx.scale(fish?.88:.76,fish?.88:.76);
  }else if(mount==='table'){
    ring(47,oak,ink,3);
    for(let j=-2;j<=2;j++){
      const y=j*16,a=Math.sqrt(43*43-y*y);
      lineAcross(a,y);
    }
    function lineAcross(a,y){pen('M-'+a+' '+y+'H'+a,null,ink,1.2)}
    ring(43,null,ink,1);
    oval(-28,-23,7,7,bone);oval(-28,-23,4,4,dark);
    for(let j=0;j<3;j++)oval(25+j*4,30-j*5,3,3,brass,ink,1);
    ctx.translate(0,3);ctx.scale(.69,.69);
  }else if(mount==='stone'||mount==='coals'){
    ring(47,iron,ink,3);radial(12,()=>pen('M0 -47L0 -36',null,ink,1.6));
    ring(38,dark);ctx.scale(.83,.83);
  }else if(mount==='soil'){
    ring(46,oak,ink,3);ring(40,dark);
    radial(9,()=>pen('M0 -31Q-10 -35 -7 -42Q1 -41 0 -31Z',jade,ink,1.4));
    ctx.scale(.8,.8);
  }else if(mount==='lantern'){
    ring(39,brass);ring(33,bone);radial(8,()=>pen('M0 -40V-27'));
    ctx.scale(.88,.88);
  }else if(mount==='trail'){
    pen('M-45 36Q-31 22 -16 33T19 30',null,jade,4);
  }
  switch(id){
    case 'tidewell':
      ring(43,brass);ring(40,bone);
      radial(16,()=>pen('M0 -42L0 -30M3 -39L4 -35',null,ink,1.4));
      ring(31,dark);ring(28,jade);ring(22,dark);
      pen('M-22 -6Q-17 -20 -3 -21M11 19Q14 18 19 12M-13 3Q-9 8 2 6T15 6',null,bone);
      pen('M-38 -17L-17 -9M-41 -5L-20 2M-32 -14L-36 -3M-25 -11L-29 0',null,brass,3);
      oval(8,-9,3,3,brass);break;
    case 'oracle':
      pen('M-20 -12L-6 -29L12 -25L18 -12M-21 10L-4 27L9 14M26 0L44 -19L40 0L45 20Z',brass);
      pen('M-46 -3Q-17 -29 13 -13L33 0Q-8 30 -45 7L-32 1Z',jade);
      pen('M-18 -16Q-7 -1 -18 16M-10 1L8 13L4 3Z',brass);
      for(let i=0;i<4;i++)pen('M'+(i*7-9)+' -9q8 5 0 10q8 4 0 8',null,bone,1.4);
      oval(-26,-5,5,5,brass);oval(-26,-5,2,2,ink);break;
    case 'tree':
      pen('M0 -9L-20 -15L-41 -4L-19 -9L-5 1L-12 27L-30 41L-4 32L0 45L8 30L28 37L10 18L5 0L28 -15L35 -33L8 -12Z',brass);
      for(const [u,v] of [[-28,-19],[26,-19],[0,-32],[-9,-16],[15,-11]]){
        oval(u,v,15,13,jade);pen('M'+(u-10)+' '+v+'q2 -8 10 -9',null,bone);
      }
      pair(()=>{pen('M23 -5V9');oval(23,10,5,5,brass);pen('M23 15V27H29M23 22H28',null,ink,3);});break;
    case 'lens':
      ring(38,brass);ring(33,jade);
      radial(12,()=>pen('M0 -31V-26',null,bone));
      ctx.rotate(-.68);pen('M-38 -5H-25V5H-38ZM-26 -9L33 -17V17L-26 9Z',brass);
      pen('M-17 -10V10M-12 -10V10M22 -15V15M26 -15V15M-7 -6L18 -9');
      oval(33,0,7,17,jade);oval(34,-6,2,5,bone);break;
    case 'snail':
      pen('M-44 22Q-13 20 20 4Q28 -14 38 -9Q52 2 33 18Q3 39 -44 22Z',jade);
      pen('M30 -7L28 -23M38 -6L45 -18',null,ink,3);
      oval(28,-23,3,3,brass);oval(45,-18,3,3,brass);
      oval(-9,-9,28,28,brass);
      pen('M-35 -1C-43 -40 12 -45 11 -11C9 11 -23 13 -22 -8Q-22 -21 -10 -17T-9 -8',null,rust,4);
      pen('M-12 22V11A8 8 0 0 1 4 11V22Z',dark);oval(0,14,2,2,bone);break;
    case 'hive':
      ring(42,rust);
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        const u=15*i,v=17*j+8.5*(i%2);if(Math.hypot(u,v)>35)continue;
        pen('M'+u+' '+v+'m-10 0l5 -8.5h10l5 8.5l-5 8.5h-10z',(i+j)%3?brass:bone);
      }
      pair(()=>oval(9,-4,9,6,bone));oval(0,0,6,12,brass);pen('M-5 -5H5M-6 1H6M-4 7H4',null,ink,3);break;
    case 'compass':
      ring(39,brass);ring(35,bone);radial(32,()=>pen('M0 -35V-31'));
      radial(8,i=>{const tip=i%2?-23:-44;pen('M-8 -8L0 '+tip+'L8 -8L0 0Z',i%2?brass:jade);pen('M0 0V'+tip);});
      ring(7,rust);break;
    case 'bell':
      oval(0,-34,7,8,brass);oval(0,26,10,10,dark);
      pen('M-35 23C-13 9 -32 -28 0 -29C32 -28 13 9 35 23Q0 32 -35 23Z',brass);
      pen('M-25 13Q0 20 25 13M-28 18Q0 25 28 18M-17 -15Q0 -10 17 -15');
      pen('M-40 32q8 -4 14 0t16 0M8 39q9 -5 17 0t17 0',null,jade,3);break;
    case 'mirror':
      oval(0,0,31,43,brass);oval(0,0,26,38,bone);oval(0,0,23,34,jade);
      pen('M-18 16Q0 -5 18 16Q0 39 -18 16Z',dark);oval(0,-6,9,11,dark);
      pen('M-16 -4L5 -26M-9 0L10 -19M1 17L16 1',null,bone,2.5);
      pair(()=>pen('M23 -22Q42 -25 32 -10T27 19Q39 40 16 31',null,ink,3));break;
    case 'egg':
      radial(10,()=>pen('M-10 -24Q-17 -35 -4 -44Q-6 -31 4 -39L10 -27Z',rust));
      pen('M0 -37C18 -37 41 31 0 31C-41 31 -18 -37 0 -37Z',bone);
      pen('M-20 -4L-6 1L0 -8L5 0L19 -7L7 8L-5 6Z',rust);
      oval(2,2,3,4,ink);pen('M-14 12L-9 19L-5 20');break;
    case 'whale':
      pen('M0 -43Q-34 -25 -16 -13H16Q34 -25 0 -43ZM0 32Q-17 24 -25 38L0 35L25 38Q17 24 0 32Z',bone);
      pair(()=>{oval(12,-22,4,6,dark);
        for(let i=0;i<5;i++)pen('M0 '+(i*8-12)+'q'+(47-5*i)+' -4 '+(31-4*i)+' 13',null,ink,3);
      });
      for(let i=0;i<8;i++)oval(0,i*6-13,4,3,bone);break;
    case 'loom':
      pen('M-36 -37H36V-28H-36ZM-36 28H36V37H-36Z',brass);
      pair(()=>pen('M22 -42H30V42H22Z',rust));
      for(let i=-4;i<=4;i++)pen('M'+(i*5)+' -28v56',null,jade);
      pen('M-22 27V-5L0 8L22 -5V27Z',rust);pen('M-20 7L0 18L20 7M-20 13L0 24L20 13',null,bone);
      pen('M-32 -6L20 -23L35 -20L-19 -3Z',bone);break;
    case 'moth':
      pair(()=>{
        pen('M0 -8Q-51 -47 -44 -8Q-42 4 -21 5Q-37 34 -14 28L0 8Z',jade);
        pen('M-37 -21L-9 0L-36 -2M-23 22L-6 6M0 -7Q-2 -35 -18 -32');
        oval(-26,-9,7,7,brass);oval(-26,-9,3,3,dark);oval(-17,15,4,4,bone);
      });
      oval(0,2,6,20,brass);pen('M-5 1H5M-5 7H5M-4 13H4');break;
    case 'clock':
      ring(43,dark);ring(40,brass);ring(34,bone);radial(13,()=>pen('M0 -32V-25',null,ink,3));
      oval(0,14,10,10,jade);pen('M0 14L4 9',null,bone);
      pen('M-15 -9L0 0L13 -22',null,ink,4);ring(4,rust);break;
    case 'anchor':
      oval(0,-34,8,8,brass);
      pen('M-4 -26H4L5 24Q23 20 26 10L18 7L39 -3L36 22L31 16Q21 32 0 42Q-21 32 -31 16L-36 22L-39 -3L-18 7L-26 10Q-23 20 -5 24Z',jade);
      pen('M-24 -21H24V-14H-24Z',brass);
      pen('M-21 -17C-24 9 20 -12 14 7S-24 7 -21 37',null,brass,3);break;
    case 'cards':
      for(let i=-1;i<=1;i++){
        ctx.save();ctx.translate(i*19,4*Math.abs(i));ctx.rotate(i*.48);
        pen('M-16 -33H16V21H-16Z',bone);pen('M-13 -29H13V17H-13Z',null,brass);
        if(!i)pen('M0 -19L8 -5L0 9L-8 -5Z',rust);
        else oval(0,-6,7,7,dark);
        oval(-9,-24,2,2,i?ink:rust);ctx.restore();
      }break;
    case 'mushrooms':
      for(const [u,v,s] of [[1,-14,24],[-24,12,16],[19,21,16]]){
        oval(u,v,s,s,rust);oval(u,v,s*.8,s*.8,null,brass);
        for(let i=0;i<5;i++)oval(u+s*.6*Math.cos(i*1.26),v+s*.6*Math.sin(i*1.26),2,2,bone);
        pen('M'+(u-8)+' '+v+'q8 -7 16 0q-8 9 -16 0Z',bone);oval(u,v,2,3,ink);
      }break;
    case 'maze':
      pen('M-38 -38H38V38H-38Z',bone);
      radial(4,()=>pen('M-28 -38V-18H-13V-28H16V-18M-4 -18V-8',null,jade,4));
      oval(-7,-4,5,5,brass);oval(7,-4,5,5,brass);oval(0,3,8,9,rust);
      pen('M-8 -5L-11 -14L-4 -11L0 -18L4 -11L11 -14L8 -5Z',brass);
      oval(-3,2,1,1,ink);oval(3,2,1,1,ink);break;
  }
  ctx.restore();
}
