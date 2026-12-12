// Fine pen work uses a separate stream so vegetation never shifts the masonry.
export function terrain(ctx,ground,walls,palette,settings,rand){
  const green=['overgrown','roots','marsh'].includes(settings.condition)||settings.theme==='cavern';
  const tint=({monastery:'#6e7952',fortress:'#865437',crypt:'#685167',cavern:'#376e67'})[settings.theme]??palette.ink;
  ctx.save();
  ctx.lineJoin='round';
  for(const [width,alpha] of [[3.4,.022],[2.6,.026],[2,.04],[1.5,.06],[1.12,.09],[.78,.17]]){
    ctx.strokeStyle=palette.ink;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke(ground);
  }
  for(const {a,b,door} of walls){
    if(door)continue;
    const len=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(rand()>Math.min(1,len*(green?.31:.16)))continue;
    const t=rand(),x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
    ctx.save();ctx.translate(x,y);
    const r=.8+rand()*2.3;
    const bloom=ctx.createRadialGradient(0,0,.1,0,0,r);
    bloom.addColorStop(0,green?'#4c5931':tint);bloom.addColorStop(1,'transparent');
    ctx.globalAlpha=.39;ctx.fillStyle=bloom;ctx.fillRect(-r,-r,r*2,r*2);
    ctx.strokeStyle=palette.ink;ctx.lineWidth=.033;
    for(let i=0;i<7;i++){
      ctx.rotate(2.4+rand()*.6);
      const d=rand()*r*.88,size=.12+rand()*.28;
      ctx.fillStyle=rand()<.5?palette.paper:palette.faint;ctx.globalAlpha=.85;
      ctx.beginPath();ctx.moveTo(d,-size*.36);ctx.lineTo(d+size*.75,-size*.51);
      ctx.lineTo(d+size,size*.19);ctx.lineTo(d+size*.28,size*.47);ctx.closePath();ctx.fill();ctx.stroke();
    }
    if(green){
      for(let i=0;i<5;i++){
        ctx.rotate(1.28+rand()*.5);
        const l=.72+rand()*1.5;
        ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(.3,l*.6,0,l);ctx.stroke();
        for(let j=1;j<8;j++){
          const u=j/8,v=l*u,m=.6*u*(1-u),size=.13+l*.09*Math.sin(Math.PI*u);
          for(const side of [-1,1]){
            ctx.fillStyle=rand()<.5?'#788352':'#a4a571';
            ctx.beginPath();ctx.moveTo(m,v);
            ctx.quadraticCurveTo(m+side*size*.55,v-.05,m+side*size,v+size*.72);
            ctx.quadraticCurveTo(m+side*size*.28,v+size*.66,m,v);ctx.fill();ctx.stroke();
          }
        }
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

export function inlay(ctx,room,palette,theme,rand,faded=false){
  const ceremonial=['worship','authority','burial'].includes(room.zone);
  if(!ceremonial&&!['domestic','knowledge'].includes(room.zone))return;
  if(!ceremonial&&rand()<.6)return;
  const pigment=({monastery:'#95432e',crypt:'#4d6064',fortress:'#854725'})[theme]??palette.accent;
  ctx.save();ctx.translate(room.cx+.5,room.cy+.5);
  if(room.w>room.h)ctx.rotate(Math.PI/2);
  const r=Math.min(room.w,room.h)*.32;
  ctx.strokeStyle=pigment;ctx.fillStyle=pigment;
  if(room.zone==='burial'||(ceremonial&&rand()<.5)){
    ctx.globalAlpha=faded?.05:.16;
    ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fill();
    ctx.globalAlpha=faded?.29:.78;
    for(const radius of [r,r-.15,r-.46,r*.48]){
      ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.lineWidth=.045;ctx.stroke();
    }
    const count=rand()<.5?8:12;
    for(let i=0;i<count;i++){
      ctx.rotate(Math.PI*2/count);
      ctx.beginPath();ctx.moveTo(0,-r+.46);ctx.quadraticCurveTo(.6,-r*.45,0,0);
      ctx.quadraticCurveTo(-.6,-r*.45,0,-r+.46);ctx.stroke();
      ctx.fillRect(-.08,-r+.23,.16,.16);
    }
  }else{
    const w=r*.55,h=Math.max(room.w,room.h)*.34;
    ctx.globalAlpha=faded?.18:.58;ctx.fillRect(-w,-h,w*2,h*2);
    ctx.strokeStyle=palette.floor;ctx.lineWidth=.055;
    for(const i of [.1,.24])ctx.strokeRect(-w+i,-h+i,2*(w-i),2*(h-i));
    for(let y=0;y<h-.6;y+=.83)for(const v of y?[y,-y]:[0]){
      ctx.beginPath();ctx.moveTo(0,v-.38);ctx.lineTo(.42,v);ctx.lineTo(0,v+.38);ctx.lineTo(-.42,v);ctx.closePath();ctx.stroke();
    }
    ctx.strokeStyle=palette.ink;ctx.lineWidth=.025;
    for(let x=-w;x<=w;x+=.1)for(const y of [-h,h]){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*.05,y+Math.sign(y)*(.1+rand()*.15));ctx.stroke();
    }
  }
  ctx.restore();
}

export function pool(ctx,room,rand,mono,condition){
  ctx.save();ctx.translate(room.cx+.5,room.cy+.5);
  const phase=rand()*Math.PI*2;
  const lobes=3+Math.floor(rand()*4),aspect=.72+rand()*.27;
  const shore=new Path2D();
  for(let i=0;i<96;i++){
    const angle=i*Math.PI/48;
    const radius=.39+.05*Math.sin(angle*lobes+phase)+.035*Math.cos(angle*7+phase)+rand()*.018;
    shore.lineTo(Math.cos(angle)*radius*room.w,Math.sin(angle)*radius*room.h*aspect);
  }
  shore.closePath();
  ctx.strokeStyle=mono?'#333':'#648586';ctx.lineWidth=.17;ctx.globalAlpha=.36;ctx.stroke(shore);
  ctx.clip(shore);
  const wash=ctx.createRadialGradient(0,0,0,0,0,Math.max(room.w,room.h)*.51);
  const colors={
    ice:['#d9eff6','#abcddc','#eff8fc'],marsh:['#53674b','#849469','#c7cb99'],
    blighted:['#3b3043','#77617a','#afa39d']
  }[condition]??['#356567','#77a89e','#bcd4be'];
  colors.forEach((color,i)=>wash.addColorStop([0,.7,1][i],color));
  ctx.fillStyle=mono?'#aaa':wash;ctx.globalAlpha=.76;ctx.fill(shore);
  ctx.strokeStyle='#e4efe2';ctx.lineWidth=.055;ctx.stroke(shore);
  if(condition==='ice'){
    for(let i=0;i<6;i++){
      ctx.rotate(.72+rand()*.56);
      ctx.strokeStyle=i%2?'#ffffff':'#506875';ctx.globalAlpha=.7;
      ctx.beginPath();ctx.moveTo(0,0);
      for(let j=1;j<room.w+room.h;j++)ctx.lineTo(j*.56,rand()*.46);
      ctx.stroke();
    }
    ctx.restore();return;
  }
  for(let i=0;i<lobes-1;i++){
    const x=(rand()-.5)*room.w*.51,y=(rand()-.5)*room.h*.41;
    for(let j=1;j<=3;j++){
      ctx.globalAlpha=.84-j*.17;ctx.lineWidth=.046;
      ctx.beginPath();ctx.ellipse(x,y,.23*j,.083*j,0,phase,phase+5.4);ctx.stroke();
    }
  }
  for(let i=0;i<room.cells.length*.53;i++){
    const x=(rand()-.5)*room.w,y=(rand()-.5)*room.h;
    ctx.lineWidth=.018+rand()*.03;ctx.globalAlpha=.3+rand()*.5;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+.2,y-.07,x+.32+rand()*.42,y);ctx.stroke();
  }
  ctx.restore();
}
