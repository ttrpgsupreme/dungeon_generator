// Civic furniture uses the normal placement checks and item IDs. Keep an
// aisle through both axes for petitions, witnesses and side doors.
export function civicSeating({room,space,place,density,index}){
  const hall=room.purpose==='Hearing Hall';
  const w=(room.w-1)/2,h=(room.h-1)/2;
  function put(type,x,y,turn,name,range=0){
    const tile=space.floor.get((room.cx+x)+','+(room.cy+y));
    if(!tile)return;
    const o=place(type,tile,{turn,range,zone:name,free:true,wide:type==='table'});
    if(o&&type==='chair'){
      o.scale=.77;
      o.variant=index%2;
    }
    return o;
  }
  if(hall){
    const face=index%2?2:0,side=face?-1:1;
    const at=(type,x,y,name,range=0,turn=0)=>put(type,x,side*y,(turn+face)%4,name,range);
    // Paired desks leave a gap for the corridor that may exit behind the bench.
    for(const dir of [-1,1]){
      at('desk',dir*2-(face?0:1),1-h,'Council bench',1);
      at('armchair',dir*2,-h,'Presiding officers',1);
      at('standard',dir*(w-1),-h,'Ward banners',1);
    }
    at('lectern',[-2,-2,2,2,-3][index],Math.min(-1,3-h),'Witness stand',1,2);
    const rows=Math.max(1,Math.min(Math.floor(h/2),Math.ceil(density/30)));
    const seats=Math.max(2,Math.min(w-(index===4?2:1),Math.round((w-1)*(.55+density/150))));
    for(let row=0;row<rows;row++){
      for(let n=1;n<=seats;n++)for(const dir of [-1,1]){
        at('chair',dir*n,1+2*row,'Public gallery',0,2);
      }
    }
    for(const dir of [-1,1]){
      at('candles',dir*w,h,'Gallery lights',1);
      if(density>45)at('bench',dir*w,-2,'Petitioners',1,dir===1?1:3);
    }
  }else{
    // The central square is kept clear by circulation. Seat the delegates
    // along a joined table to one side of the through route.
    const side=index%2?-1:1;
    const length=density<40||index===4||w<5?2:4;
    const row=(index<2?-1:1)*Math.min(2,h-1);
    for(let i=1;i<=length;i+=2){
      const x=side*i;
      if(!put('table',x,row,side===1?0:2,'Council table'))continue;
      for(const dx of [0,side])for(const dy of [-1,1])put('chair',x+dx,row+dy,dy===1?2:0,'Delegates');
    }
    put('armchair',side*(length+1),row,side===1?1:3,'Speaker',1);
    put('desk',-side*(w-1),-h,0,'Minute book',1.5);
    put('chair',-side*(w-1),1-h,2,'Clerk',1);
    put('bookshelf',-1,h,2,'Minutes',2);
    put('standard',side*w,-h,0,'Ward banner',1);
    if(density>=50){
      put('bench',-side*3,h,2,'Observers',1);
      put('bookshelf',2,h,2,'Council records',1);
      put('candles',-side*w,h,0,'Reading lights',1);
    }
  }
}

// Fill the public bays around the routes already reserved by roomSpace.
export function civicOffice(room,space,place,density){
  if(density<32)return;
  const w=(room.w-1)/2,h=(room.h-1)/2;
  function at(type,x,y,turn,zone,range=0){
    const t=space.floor.get((room.cx+x)+','+(room.cy+y));
    if(t)return place(type,t,{turn,range,zone,free:true});
  }
  if(['Petition Lobby','Public Waiting Room','Witness Room'].includes(room.purpose)){
    for(const side of [-1,1]){
      const turn=side===1?2:0;
      for(let i=2;i<h;i+=2){
        at('bench',side===1?0:-1,side*i,turn,'Waiting benches');
        if(density<60)break;
      }
      at('standard',-w,side*h,0,'Ward colours',1);
      at('candles',w,side*h,0,'Reception lights',1);
    }
  }
  if(['Charter Archive','Register Room','Records Office'].includes(room.purpose)){
    for(const side of [-1,1]){
      for(let i=-h+1;i<h-1;i+=density<60?4:2){
        if(Math.abs(i)<2)continue;
        at('bookshelf',side*w,i,side===1?1:3,'Deed shelves');
      }
      const y=side*Math.max(1,h-2);
      const desk=at('desk',-1,y,0,'Copying station');
      if(desk)at('chair',-1,y-side,side===1?0:2,'Copyist');
    }
  }
}
