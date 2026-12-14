// Crop rows share a furrow line, but individual plants vary with the seed.
export function field(ctx,w,h,p,mono,rand){
  const grain=rand()<.48,leaf=rand()<.5;
  const colours=grain?['#997039','#d2a044','#f7d783']:leaf?['#446341','#82984b','#c4cf78']:['#47674a','#6a935e','#a9c580'];
  const [deep,mid,light]=mono?[p.ink,p.faint,p.floor]:colours;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  const edge=new Path2D();
  for(let i=0;i<4;i++){
    const a=i%2?h:w,b=i%2?w:h;
    for(let u=-a;u<a;u+=.52){
      const v=-b+.08+rand()*.18;
      edge.lineTo(...[[u,v],[-v,u],[-u,-v],[v,-u]][i]);
    }
  }
  edge.closePath();ctx.globalAlpha=.68;ctx.fillStyle=mono?p.floor:'#b69661';ctx.fill(edge);
  ctx.strokeStyle=deep;ctx.lineWidth=.045;ctx.stroke(edge);ctx.clip(edge);
  const gap=grain?.55:.79;
  for(let x=-w+.4;x<w;x+=gap){
    const y0=-h+.25+rand()*.26,y1=h-.2-rand()*.28;
    ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);
    ctx.globalAlpha=.31;ctx.strokeStyle=mono?p.ink:'#614429';ctx.lineWidth=gap*.79;ctx.stroke();
    ctx.strokeStyle=light;ctx.lineWidth=.08;ctx.stroke();
    for(let y=y0;y<y1;y+=grain?.32:.6){
      if(rand()<.06)continue;
      ctx.save();ctx.translate(x+(rand()-.5)*.13,y+rand()*.12);ctx.rotate((rand()-.5)*(grain?.48:3));
      ctx.globalAlpha=.92;
      for(let j=0;j<(grain?3:5);j++){
        const angle=grain?(j-1)*.59:j*1.257;
        ctx.save();ctx.rotate(angle);ctx.beginPath();
        ctx.ellipse(0,-.13,grain?.061:.11,.13+rand()*.066,0,0,Math.PI*2);
        ctx.fillStyle=j%2?mid:light;ctx.fill();ctx.strokeStyle=deep;ctx.lineWidth=.032;ctx.stroke();
        ctx.fillStyle=deep;ctx.fillRect(0,-.18,.023,.18);ctx.restore();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
