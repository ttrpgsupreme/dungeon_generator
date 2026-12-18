// Local frame is 100 by 50, shared with the other wide furnishings.
export function drawHide(type,g){
  const {disc,path,line,turn,ink,linen,bone,tin,coal,dark,wood,oak,clay}=g;
  const wolf=type==='wolfskin',bear=type==='bearskin',tiger=type==='tigerhide';
  const coat=wolf?bone:bear?wood:tiger?clay:oak;
  const back=wolf?tin:bear?dark:tiger?oak:wood;
  const pair=fn=>{fn(-1);fn(1);};
  const side=[[-37,0],[-37,-7],[-42,-15],[-41,-20],[-34,-21],[-19,-13],[-9,-14],[3,-13],[14,-15],[24,-21],[31,-21],[32,-16],[25,-9],[32,-6],[34,0]];
  const outline=side.concat(side.slice(1,-1).reverse().map(([x,y])=>[x,-y]));
  // Break up the edges with small tufts, including around the paws.
  const fur=[];
  outline.forEach(([x,y],i)=>{
    const [u,v]=outline[(i+1)%outline.length],n=Math.ceil(Math.hypot(u-x,v-y)/3);
    for(let j=0;j<n;j++){
      const t=j/n;
      fur.push([x+(u-x)*t,y+(v-y)*t],[x+(u-x)*(t+.66/n)+(v-y)*.36/n,y+(v-y)*(t+.66/n)-(u-x)*.36/n]);
    }
  });
  path(fur,coat,1.3);
  if(!bear){
    path([[-32,-3],[-42,-3],[-47,-9],[-46,-3],[-40,3],[-32,3]],back);
    if(tiger)for(const x of [-41,-38])line(x,-3,x,2,1.6);
  }
  for(const s of [-1,1]){
    path([[-32,0],[-36,s*13],[-21,s*7],[-12,s*10],[-3,s*8],[12,s*10],[25,s*14],[19,s*6],[29,0]],back,0);
    for(let j=0;j<8;j++){
      const x=j*6.8-28,y=s*(12+Math.sin(j*3)*2);
      if(tiger)path([[x,y],[x+3,s*(j%2?1:5)],[x+4,y]],coal,.3);
      else if(!wolf&&!bear)disc(x,y*.72,1.6,linen,0,1.15);
      else path([[x,y],[x+4,y-s*2],[x+2,y-s*3],[x+6,y-s*4]],coat,0);
    }
    for(const x of [-36,26])turn(x,s*17,s*(x<0?-1:1),()=>{
      disc(0,0,3.1,back,0,2.4);
      for(const j of [-2,0,2])line(j,1,j,3,.6);
    });
  }
  for(let i=0;i<10;i++){
    const x=i*5-26,y=Math.cos(i*5)*3;
    path([[x,y],[x+6,y+1.7],[x+4,y-.5]],coat,0);
  }
  if(!bear&&!wolf&&!tiger)return;
  pair(s=>path([[27,s*6],[29,s*(wolf?15:11)],[35,s*8],[33,s*4]],back,1.3));
  path([[23,-6],[31,-9],[37,-6],[44,-4],[45,0],[44,4],[37,6],[31,9],[23,6],[27,0]],coat,1.2);
  pair(s=>{
    path([[27,s*7],[36,s*5],[33,s*3]],back,0);
    line(33,s*5,36,s*3,1.3);disc(39,s*1.6,4,wolf?bone:linen,.55,2.9);
  });
  disc(43,0,2.4,ink,.6,3.2);
}

export function drawFireplace(type,g){
  const {box,disc,line,turn,flame,ink,coal,tin,steel,wood,oak,brass,red,clay,linen,dark}=g;
  const carved=type==='castlehearth';
  const block=(x,y,w,h,i)=>{
    box(x,y,w,h,carved?tin:[tin,steel,'#978875','#b7a18a'][i%4],1,carved?.8:2.1);
    line(x-w*.32,y-h*.26,x+w*.26,y-h*.26,.48);
    if(!carved&&i%2)line(x+1,y+h*.47,x-1,y+h*.15,.55);
  };
  box(0,0,96,46,coal,1.9,3);
  for(let i=0;i<6;i++){
    block(i*15.6-39,-17,15,9,i);
    block(i*15.6-39,18,15,7,i+2);
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)block(s*39,j*8.8-8,14,8.5,j+(s+1));
    if(carved){
      box(s*39,0,10,26,steel);box(s*39,0,6,22,tin);
      for(const y of [-11,11])box(s*39,y,14,5,linen);
      disc(s*39,0,4,brass);disc(s*39,0,2,coal);
    }
    box(29*s,0,3,28,ink,.8);
    for(const y of [-9,9])disc(s*29,y,1.5,brass);
  }
  box(0,0,54,24,dark,1.1);
  for(let i=0;i<13;i++)disc(i*4-24,Math.sin(i*7)*7,3.1,i%2?clay:red,.7);
  for(const s of [-1,1])turn(0,2*s,s*.29,()=>{
    box(0,0,44,6,wood,1.1,2);line(-19,1,16,1,.65);
    disc(-20,0,2.6,oak);disc(-20,0,1.1,dark,0);
  });
  for(const x of [-16,-9,-4,3,11,18])flame(x,Math.sin(x)*4);
  box(0,11,56,2,steel,.9);
  for(const x of [-22,-11,0,11,22])box(x,10,2,7,steel,.75);
}
