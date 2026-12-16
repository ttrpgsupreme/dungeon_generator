// Local x follows the opening. Negative y faces the approach.
// All the ornament sits on the flanks or on the existing door line.
export function gatehouse(c,length,stone,p,ward){
  const ink=p.ink,mono=p.paper==='#faf9f4',wide=length>2;
  // A narrow passage still sits between full-size outer towers.
  const r=ward?(wide?1.16:.99):Math.min(1.86,Math.max(1.55,1.28+length*.12));
  const oak=mono?p.floor:'#b47d4c',light=mono?p.paper:'#d8a66c';
  const iron=mono?p.faint:'#555657',gold=mono?p.floor:'#e4b453';
  const slate=mono?[p.floor,p.paper,p.faint]:stone?['#72818a','#8998a0','#56616c']:['#a25e37','#c27e48','#85492f'];
  const red=mono?p.faint:'#973f34';
  c.save();c.lineJoin='round';c.lineCap='round';
  function finish(fill,w=.07,color=ink){
    if(fill){c.fillStyle=fill;c.fill();}
    if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke();}
  }
  function poly(pts,fill,w,color){
    c.beginPath();for(const pt of pts)c.lineTo(...pt);
    if(fill)c.closePath();finish(fill,w,color);
  }
  const line=(a,b,w,color)=>poly([a,b],null,w,color);
  function box(x,y,w,h,fill,weight){
    c.beginPath();c.rect(x,y,w,h);finish(fill,weight);
  }
  function disc(x,y,r,fill,w){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);finish(fill,w);
  }
  // A short drawbridge with paired iron runners and staggered grain.
  if(!ward){
    const depth=wide?3.7:3.25,n=Math.ceil(depth/.42),step=depth/n;
    // Extend the landing under the towers, keeping the sill at its true width.
    const span=Math.max(2.55,length),left=(length-span)/2,right=left+span;
    box(left-.1,-depth,span+.2,depth,oak,.13);
    for(let j=0;j<n;j++){
      const y=-depth+j*step;
      box(left,y,span,step,j%3===1?oak:light,.045);
      for(let k=0;k<3;k++){
        const x=left+span*(.1+((j*17+k*13)%57)/100),v=y+step*(.21+k*.25);
        line([x,v],[x+span*.21,v+.018],.023,mono?p.faint:'#885734');
      }
    }
    for(const x of [left,right]){
      box(x-.095,-depth,.19,depth,iron,.055);
      for(let i=0;i<n;i+=2)disc(x,-depth+(i+.5)*step,.048,gold,.018);
    }
    if(stone){
      for(const x of [left+.44,right-.44])line([x,-depth+.07],[x,-.18],.069,iron);
    }
  }
  // Continuous sill and a pair of studded oak leaves.
  const half=length/2;
  box(0,-.34,length,.68,iron,.095);
  if(!wide&&!ward){
    const count=Math.ceil(length/.28);
    for(let i=0;i<count;i++)box(i*length/count,-.26,length/count,.52,i%2?light:oak,.035);
    disc(half,0,.155,iron,.033);disc(half,0,.085,gold,.022);
  }else for(const side of [-1,1]){
    c.save();c.translate(half,0);c.scale(side,1);
    const count=Math.max(2,Math.ceil(half/.32));
    for(let i=0;i<count;i++)box(i*half/count,-.25,half/count,.5,i%2?light:oak,.035);
    for(const x of [.09,half-.09]){
      box(x-.07,-.29,.14,.58,iron,.034);
      for(const y of [-.17,.17])disc(x,y,.042,gold,.014);
    }
    c.restore();
  }
  if(wide)poly([[half,-.31],[half+.23,0],[half,.31],[half-.23,0]],gold,.066);

  for(const x of [-r+.05,length+r-.05]){
    c.save();c.translate(x,0);c.scale(r,r);
    const base=(color,w)=>stone?disc(0,0,1,color,w):box(-1,-1,2,2,color,w);
    c.save();c.translate(.11,.14);c.globalAlpha=.24;base(ink,0);c.restore();
    base(stone?p.faint:oak,.086);
    if(stone){
      disc(0,0,.89,p.floor,.045);
      for(let i=0;i<12;i++){
        c.save();c.rotate(i*Math.PI/6);
        box(-.156,-1.03,.312,.255,p.floor,.047);
        line([-.114,-.835],[.114,-.835],.024,p.faint);c.restore();
      }
    }else{
      for(const u of [-.86,.86])for(const v of [-.86,.86]){
        box(u-.125,v-.125,.25,.25,light,.048);disc(u,v,.059,iron,.022);
      }
    }
    // A faceted roof with coursed shingles and a brass finial.
    const n=stone?8:4,size=stone?.723:1.14;
    for(let i=0;i<n;i++){
      const t=(i+.5)*2*Math.PI/n;
      c.save();c.rotate(t+Math.PI/n);
      const w=size*Math.sin(Math.PI/n),h=size*Math.cos(Math.PI/n);
      poly([[0,0],[-w,-h],[w,-h]],slate[i<n/2?i%2:2],.043);
      for(let j=1;j<=4;j++){
        const f=j/4;
        line([-w*f,-h*f],[w*f,-h*f],.022);
        for(let k=1;k<j;k++){
          const u=w*(2*k/j-1);
          line([u*f,-h*f],[u*(f-.25),-h*(f-.25)],.016);
        }
      }
      c.restore();
    }
    disc(0,0,.144,iron,.044);disc(0,0,.084,gold,.021);
    if(!ward){
      // Split-tail house colours hang over the outer parapet.
      poly([[-.214,-.72],[.214,-.72],[.214,-1.47],[0,-1.31],[-.214,-1.47]],red,.04);
      poly([[0,-.88],[.105,-1.058],[0,-1.22],[-.105,-1.058]],gold,.022);
      box(-.265,-.81,.53,.091,gold,.033);
    }
    c.restore();
  }
  c.restore();
}
