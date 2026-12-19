// The raised bench follows the officers' side of the hall. Only the floor
// finish is painted here. Seats, desks, standards and lectern remain editable.
export function hearingFloor(ctx,room,p,mono){
  const bench=room.assets.find(a=>a.zone==='Council bench'&&!a.hidden);
  if(!bench||room.shape==='joined')return;
  const side=bench.y>room.cy+.5?-1:1;
  const half=room.w/2-1.12;
  ctx.save();
  ctx.translate(room.cx+.5,room.cy+.5);
  ctx.scale(1,side);
  ctx.translate(0,-room.h/2+.2);
  ctx.lineJoin='round';
  const rect=(x,y,w,h,fill,line,weight=.034)=>{
    if(fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}
    if(line){ctx.lineWidth=weight;ctx.strokeStyle=line;ctx.strokeRect(x,y,w,h)}
  };
  const ink=p.ink,bright=mono?p.floor:'#f5d494',wood=mono?p.floor:'#ac7750';
  ctx.globalAlpha=.23;
  rect(-half+.08,.11,2*half,2.52,ink);
  ctx.globalAlpha=.88;
  rect(-half,0,2*half,2.38,wood,ink,.068);
  for(let n=0;n<8;n++){
    ctx.globalAlpha=.25;
    rect(-half,.28*n,2*half,.28,n%3===0?bright:null,ink,.02);
  }
  ctx.globalAlpha=.9;
  rect(-half,2.26,2*half,.12,bright,ink);
  for(let i=0;i<2;i++)rect(-1.18+i*.08,2.38+.17*i,2.36-i*.16,.17,wood,ink);
  const width=.71;
  ctx.globalAlpha=.78;
  rect(-width,2.73,width*2,room.h-3.42,mono?p.floor:'#8e4537',ink,.05);
  for(const dir of [-1,1]){
    rect(dir*.59-.025,2.76,.05,room.h-3.48,bright);
    rect(dir*.48-.012,2.76,.024,room.h-3.48,bright);
  }
  for(let y=3.22;y<room.h-1;y+=.93){
    ctx.save();ctx.translate(0,y);ctx.rotate(Math.PI/4);
    rect(-.205,-.205,.41,.41,null,bright);
    rect(-.085,-.085,.17,.17,bright);ctx.restore();
  }
  ctx.restore();
}
