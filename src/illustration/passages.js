// Draw in a 100-unit square so the same landing fits a cramped cellar or a hall.
export function drawPassage(ctx,s,p,mono){
  ctx.save();
  ctx.translate(s.x,s.y);ctx.scale(s.size/100,s.size/100);
  const ink=p.ink,stone=p.floor,shade=p.faint,oak=mono?stone:'#ae7541',
    rope=mono?stone:'#eed09a',deep=mono?ink:'#241d21',tau=Math.PI*2;
  function trace(path,fill,stroke=ink,w=1.7){
    if(fill){ctx.fillStyle=fill;ctx.fill(path);}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(path);}
  }
  const path=(d,...args)=>trace(new Path2D(d),...args);
  function circle(x,y,r,...args){
    const a=new Path2D();a.arc(x,y,r,0,tau);trace(a,...args);
  }
  function repeat(n,fn){
    ctx.save();
    for(let i=0;i<n;i++){fn(i);ctx.rotate(tau/n);}
    ctx.restore();
  }
  function masonry(){
    circle(1,3,44,'rgba(26,17,12,.25)',null);
    circle(0,0,43,shade);
    repeat(16,i=>{
      path('M-8 -42L8 -42L6 -31L-6 -31Z',i%3?stone:shade,ink,1.2);
      path('M-6 -40L5 -40',null,shade,1);
    });
    circle(0,0,31,deep);
  }
  function beam(x,y,w,h){
    ctx.save();ctx.translate(x,y);ctx.scale(w/80,h/9);
    path('M-40 -4L39 -4.5L40 4L-40 4.5Z',oak);
    path('M-36 -2L22 -2.5M26 1L-18 2',null,rope,.8);
    for(const u of [-34,34])circle(u,0,1.6,ink,null);
    ctx.restore();
  }
  if(s.feature==='rift'){
    const crack='M-39 46L-23 14L-31 6L-7 -7L-12 -26L15 -31L38 -48L24 -20L8 -14L19 3L-6 16L-5 27Z';
    path('M-45 3L-30 6L-40 -11M-8 -21L-29 -33L-25 -44M12 2L35 16L44 11M-6 24L17 35L19 43',null,ink,1.6);
    path(crack,deep,shade,7);path(crack,deep);
    path('M-33 39L-15 14L-20 8L1 -5L-4 -21L13 -25L32 -41L11 -20L2 -16L10 1L-11 15L-10 24Z',mono?shade:'#bd77da',null);
    path('M-26 32L-11 12L5 0L0 -18L20 -29',null,mono?stone:'#ffdeff',2);
    for(const [x,y] of [[-34,20],[23,-4],[0,32],[-18,-16],[31,-23]]){
      ctx.save();ctx.translate(x,y);path('M-4 0L-1 -4L5 -2L2 4Z',stone);ctx.restore();
    }
  }else if(s.feature==='portal'){
    masonry();
    const glow=mono?stone:'#a1f9ed';
    circle(0,0,29,mono?shade:'#155065',glow,2);
    repeat(4,()=>{
      path('M0 -27C26 -27 37 13 8 16Q-5 17 -3 4Q2 13 11 6Q20 -7 0 -27Z',mono?ink:'#42a9b6',glow,1);
      path('M0 -47L5 -38L0 -29L-5 -38Z',glow);
      path('M16 -34L18 -30L21 -32',null,ink,1.4);
    });
    circle(0,0,4,glow,null);
  }else if(s.feature==='well'){
    if(!s.up){
      masonry();
      for(const r of [26,21,16])circle(0,2,r,null,'#ffffff32',1.4);
      beam(0,-7,92,9);
      for(let i=-6;i<=6;i+=3)path('M'+i+' -12v10',null,rope,2);
    }else{
      repeat(3,()=>path('M-21 -20Q-3 -36 19 -19M-14 -15Q0 -24 11 -16',null,mono?shade:'#72979a',2));
    }
    circle(0,15,11,oak);circle(0,15,8,deep);
    path('M-10 15Q0 6 10 15M0 11Q7 0 0 -9',null,ink,4);
    path('M-10 15Q0 6 10 15M0 11Q7 0 0 -9',null,rope,2);
    if(s.up)for(const r of [7,10,13])circle(-9,-8,r,null,oak,2);
  }else{
    path('M-39 -39H39V39H-39Z',deep);
    for(let i=0;i<7;i++)beam(6,-24+i*8,49,8);
    repeat(4,()=>beam(0,-39,88,10));
    for(const x of [-25,24]){
      path('M'+x+' -42v84',null,ink,4);
      path('M'+x+' -42v84',null,rope,1.8);
    }
    for(let i=0;i<6;i++)beam(-18,-24+i*9,18,4);
    for(const x of [-26,-10])path('M'+x+' -29v58',null,oak,3);
    if(s.up)beam(7,2,48,10);
    else path('M-6 -25H27V23H-6Z','#0006',ink);
  }
  ctx.restore();
}
