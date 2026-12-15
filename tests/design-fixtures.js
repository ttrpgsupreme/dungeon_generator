import {compose} from '../src/core/furnish.js';

export const cases={
  hall:[11,9,0],small:[5,5,0],long:[7,13,1],round:[9,9,2],wing:[11,9,3],grand:[15,13,0]
};
export function fixture(profile,shape='hall',seed='Brass'){
  const [w,h,turn]=cases[shape],x=4,y=4,cx=x+(w-1)/2,cy=y+(h-1)/2,cells=[];
  for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++){
    if(shape==='round'&&Math.hypot(i-cx,j-cy)>4.55)continue;
    if(shape==='wing'&&i>cx+1&&j<cy)continue;
    cells.push([i,j]);
  }
  const room={id:'study',number:2,level:0,x,y,cx,cy,w,h,cells,assets:[],templateIndex:profile.slot,purpose:profile.name};
  function approach(n){
    const [dx,dy]=[[0,1],[-1,0],[0,-1],[1,0]][n];
    const path=Array.from({length:2+(dx?w-1:h-1)/2},(_,i)=>[cx+i*dx,cy+i*dy]);
    return {roomId:room.id,path,level:0,width:1};
  }
  const entrances=[approach(turn)];
  if(['wing','grand','long'].includes(shape))entrances.push(approach((turn+1)%4));
  const d={seed,settings:{theme:profile.theme,density:65,condition:'maintained'},rooms:[room],levels:[{index:0,width:w+8,height:h+8}],entrances,connections:[]};
  const stairs=shape==='wing'?[{cells:[[x,y+1],[x,y+2]]}]:[];
  const windows=new Set([x+','+(cy-1),x+','+(cy+1)]);
  const solution=compose(d,room,{stairs,architecture:{openings:new Set(),windows},preview:true});
  return {room,solution};
}

