import {drawDetails} from './oak-details.js';
import {studies,sizes} from '../content/furniture-library.js';

// Draw at a constant pen width relative to the shorter side of each study.
export function drawOak(c,type,v=0){
  if(!Object.hasOwn(sizes,type))return false;
  const [w,h]=sizes[type],k=50/Math.min(w,h),W=w*k,H=h*k,X=W/2,Y=H/2;
  c.save();c.scale(1/W,1/H);c.translate(-X,-Y);
  c.lineCap=c.lineJoin='round';
  const ink='#271d24',oak='#ad704a',dark='#644039',gold='#d69c4e',iron='#65717b',linen='#f4deb3',red='#96403c',teal='#437172';
  let first=true;
  function finish(fill,weight,color){
    if(fill){
      if(first){
        c.save();c.translate(1.3,2.1);c.fillStyle='#25192369';c.fill();c.restore();first=false;
      }
      c.fillStyle=fill;c.fill();
    }
    if(weight){c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
  }
  function path(a,f=null,b=1.9,s=ink){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(f)c.closePath();finish(f,b,s);
  }
  function line(a,s=ink,b=.85){path(a,null,b,s)}
  function box(x,y,u,t,f,b=1.6){
    path([x+.6,y+.4,x+u*.64,y,x+u,y+.3,x+u-.4,y+t,x+u*.22,y+t-.25,x,y+t],f,b);
  }
  function dot(x,y,r,f,b=1.3,ry=r){
    c.beginPath();c.ellipse(x,y,r,ry,0,0,7);finish(f,b,ink);
  }
  function grain(x,y,u){
    line([x,y,x+u*.23,y-.45,x+u*.46,y+.5,x+u*.72,y,x+u,y+.15],'#44222b88',.72);
    line([x+u*.62,y+1.4,x+u*.9,y+1.1],'#ffdc9377');
  }
  function boards(x,y,u,t,n){
    box(x,y,u,t,oak,2);
    for(let i=0;i<n;i++){
      const a=y+i*t/n;
      if(i)line([x,a,x+u*.7,a+.5,x+u,a]);
      line([x+1,a+1.4,x+u*.71,a+1],'#ffd79b94',1.1);
      grain(x+3+(i*17%7)*u*.06,a+t/n*.51,u*(i%2?.3:.46));
    }
    line([x+u-1,y+2,x+u-1,y+t-1,x+2,y+t-1],'#522d3688',1.7);
  }
  function stud(x,y){dot(x,y,1.65,gold,.95);dot(x-.4,y-.4,.55,linen,0)}
  function fruit(x,y){
    for(let i=0;i<8;i++){
      const a=x+Math.cos(i*2.38)*4*Math.sqrt(i),b=y+Math.sin(i*2.38)*4*Math.sqrt(i);
      dot(a,b,5,i%3?red:'#879349');dot(a-1,b-2,1,linen,0);
      line([a,b-1,a+2,b-4],'#473238',1.3);
    }
  }
  if(!studies[type]){
    c.scale(W/50,H/50);
    drawDetails(c,type,v,{path,line,box,dot,boards,grain,stud,fruit,ink,oak,dark,gold,iron,linen,red,teal});
    c.restore();return true;
  }
  switch(type){
    case 'stool':
      dot(X,Y,23,dark,2);dot(X,Y-1,21,oak);dot(X,Y-1,17,v===1?teal:oak);
      if(v===1){
        dot(X,Y-1,14,null,.85);dot(X,Y-1,2,gold);
        for(const s of [-1,1])for(const t of [-1,1])line([X+3*s,Y-1+3*t,X+8*s,Y-1+8*t]);
      }else{
        for(const y of [18,30])line([9,y,25,y-.6,41,y]);
        grain(13,22,18);grain(17,34,12);grain(17,14,12);
        path([19,26,23,24,29,26,24,27],dark,.6);
      }
      for(let i=0;i<3;i++){const a=i*2*Math.PI/3+.45;stud(X+19*Math.cos(a),Y-1+19*Math.sin(a));}
      break;
    case 'roundtable':
      dot(X,Y,22,dark,2);dot(X,Y-1,20,oak);
      for(let i=-12;i<=12;i+=8){
        const d=Math.sqrt(386-i*i);line([X-d,Y+i-1,X+d,Y+i-1]);grain(X-d+3,Y+i+2,d);
      }
      for(const x of [9,41])stud(x,25);
      break;
    case 'barrel':case 'basket':case 'vat':{
      const wicker=type==='basket',vat=type==='vat';
      dot(X,Y,22,wicker?gold:dark,2.2);
      dot(X,Y-1,20,wicker?'#cf985a':iron);
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10;
        line([X+Math.cos(a)*17,Y-1+Math.sin(a)*17,X+Math.cos(a+.045)*20,Y-1+Math.sin(a+.045)*20]);
      }
      dot(X,Y-1,17.4,dark);
      if(wicker){
        for(let i=-10;i<=10;i+=4)line([13,Y+i,37,Y+i-1],oak);
        if(v===1)fruit(X,Y);
        if(v===2){path([11,17,30,11,41,20,37,34,23,40,12,32],linen);line([12,24,25,31,33,24,30,34],dark)}
      }else if(vat){
        if(v!==2){
          dot(X,Y+1,15,v?teal:'#9b4e26');
          for(let i=0;i<9;i++)dot(13+i*2,24-Math.sin(i*.31)*10,1.1+i%3*.55,linen,.4);
          path([28,25,44,5,46,7,32,29],oak,1.2);
        }
        for(const x of [3,41])box(x,20,6,10,iron);
      }else if(v!==1){
        c.save();c.beginPath();c.arc(X,Y-1,17,0,7);c.clip();
        boards(6,6,38,36,5);c.restore();stud(33,24);
        if(v===2)path([8,21,28,20,24,25,39,28,17,30,20,25],ink);
      }
      break;
    }
    case 'cask':
      path([7,7,X,2,43,6,47,Y,43,H-6,X,H-3,7,H-6,3,Y],oak,2);
      for(let i=11;i<=40;i+=7)line([i,6,i+(i-X)*.21,Y,i,H-6]);
      for(const y of [9,H-14]){box(5,y,40,5,iron);line([6,y+1,35,y+1],linen);stud(11,y+2)}
      dot(X,Y,4,dark);stud(X,Y);break;
    case 'crate':
      boards(3,3,44,43,5);
      if(v===1){box(7,7,36,35,dark);fruit(X,Y)}
      else if(v===2)path([5,14,21,15,16,20,39,19,26,25,39,32,11,32,19,24,5,24],ink);
      else {path([3,40,40,3,47,9,10,46],'#cf915b');stud(9,40);stud(41,9)}
      break;
    case 'bed':case 'cot':case 'canopybed':{
      const grand=type==='canopybed',cot=type==='cot',cloth=cot?'#a79873':v===1?red:teal;
      boards(4,4,W-8,H-8,5);box(7,9,W-14,H-17,linen);
      for(const x of grand?[9,26]:[10]){
        const u=grand?15:30;
        path([x,12,x+u*.65,13,x+u,11,x+u-1,24,x+4,26,x+1,22],'#fff1d2',1.2);
        line([x+1,21,x+5,23,x+u-2,22],'#ad8668',1.4);
      }
      path([6,29,W-6,26,W-5,H-9,7,H-8],cloth);
      path([6,27,W-6,25,W-5,32,15,36,6,34],cot?linen:v===1?'#c0664e':'#77a398',1.2);
      line([9,H-12,13,H-25,12,39,9,35],'#fff4c57a',2);
      line([W-11,34,W-9,46,W-12,H-12],'#38212d77',3);
      if(v===1&&!cot)for(let y=42;y<H-12;y+=11)line([15,y,24,y-5,34,y,24,y+5,15,y],gold);
      if(v===2&&!cot)path([45,39,34,48,39,49,25,54,43,52],linen,1);
      if(!v&&!grand&&!cot)for(let i=0;i<6;i++)line([7+i*6,H-9,5+i*6,H-5],gold,1.7);
      for(const y of [5,H-6]){
        box(3,y-2,44,4,dark);
        if(grand)for(const x of [5,45])dot(x,y,4,gold);
      }
      break;
    }
    case 'chair':case 'armchair':case 'throne':{
      const regal=type==='throne',arms=type!=='chair';
      boards(7,8,36,36,4);
      if(arms||v===1){
        path([9,12,40,11,42,38,26,42,9,39],regal||!arms?red:teal);
        line([12,33,13,16,35,15],'#f2ce9477',2);
        for(const x of [19,31])for(const y of [21,32])stud(x,y);
      }
      if(arms)for(const x of [4,39]){box(x,10,7,30,dark);stud(x+3.5,36)}
      if(regal)path([3,13,6,5,17,7,25,2,33,7,45,4,47,14],gold);
      else if(!arms&&v===2)path([5,14,5,6,20,6,16,9,31,13],dark);
      else path([4,13,5,5,23,3,45,6,46,13,25,10],dark);
      if(regal)dot(25,9,3,teal);
      break;
    }
    case 'forge':
      box(3,4,44,42,'#59484a',2.3);
      for(let i=0;i<4;i++)box(3+i*11,3,11,9,v===0?'#af6041':'#968b80');
      for(const x of [3,38])for(let i=0;i<3;i++)box(x,12+i*10,9,10,i%2?'#8a6760':'#af9075');
      box(12,12,26,26,ink);
      for(let i=0;i<14;i++)dot(17+i%4*5.5,17+Math.floor(i/4)*5.3,3.4,v===2?'#554d50':i%3?'#cb4620':'#ffb538',.7);
      if(v===1)path([8,25,12,9,23,6,35,9,42,24,36,24,31,14,20,14,14,25],'#988c7a');
      if(v!==2)path([17,31,15,24,22,27,26,16,27,26,34,22,30,32],'#ffdf76',0);
      box(8,38,34,7,iron);line([10,39,39,39],linen);break;
    case 'anvil':
      dot(X,Y,22,dark,2);dot(X,Y,18,oak);grain(24,12,22);
      path([4,24,20,18,24,13,53,13,54,17,70,17,70,34,53,34,50,38,23,37,19,32],iron,2.4);
      line([6,24,22,20,26,15,51,15,55,19,68,19],'#c5d1cb',2);
      line([20,31,48,32,55,29,68,30],'#38303b',3);box(58,22,5,5,ink);break;
    case 'candles':case 'brazier':{
      const fire=type==='brazier';
      if(fire){
        dot(X,Y,22,iron,2);dot(X,Y,18,ink);
        for(let i=0;i<8;i++)dot(25+11*Math.sin(i),25+11*Math.cos(i),5,'#ae3d26');
      }
      for(const [x,y] of [[15,29],[24,15],[33,31]]){
        if(!fire){dot(x,y,9,'#c7945f');dot(x-1,y-2,7,linen)}
        path([x-4,y,x+1,y-(fire?14:9),x+4,y-1,x,y+3],'#ffb631',1);
        dot(x,y-2,2,'#ffefbf',0);
      }
      break;
    }
    default:drawLong();
  }
  c.restore();return true;

  function drawLong(){
    const cabinet=['cupboard','wardrobe','sideboard','nightstand'].includes(type);
    if(type==='altar'){
      box(2,3,W-4,43,'#766361',2);box(5,4,W-10,36,'#c5af8c');
      box(X-13,3,26,44,red);line([X-10,6,X-10,44,X+10,44,X+10,6],gold,2);
      for(const x of [16,W-16]){dot(x,Y,7,gold);dot(x,Y,4,linen)}
      return;
    }
    boards(3,4,W-6,42,type==='bench'?2:4);
    if(type==='bookshelf'){
      box(7,15,W-14,25,ink);
      for(let x=9;x<W-15;x+=9){
        if(!v){box(x,17+x%5,8,21-x%5,[red,teal,oak,gold][x%4],1);line([x+1,32,x+7,32],linen)}
        if(v===1)dot(x+3,28,4.5,linen);
      }
      box(4,39,W-8,6,dark);
    }else if(cabinet){
      const n=type==='nightstand'?1:type==='sideboard'?3:2;
      for(let i=0;i<n;i++){
        const x=5+i*(W-10)/n,u=(W-10)/n;
        box(x,28,u,16,dark);box(x+3,30,u-6,11,oak,1);stud(x+u/2,36);
      }
      box(2,23,W-4,6,'#c68b5a');
      if(type==='wardrobe')for(const x of [5,W-6])box(x,4,4,41,gold);
    }else if(type==='chest'){
      if(v===2){box(7,15,W-14,26,ink);for(let i=0;i<18;i++)dot(12+i*13%(W-25),22+i*17%15,3,gold,.7)}
      else for(const x of [12,W-18]){box(x,4,6,41,v?iron:dark);stud(x+3,9);stud(x+3,39)}
      box(X-5,34,10,11,gold);dot(X,39,1.5,ink);
    }else{
      for(const x of [9,W-9])for(const y of [9,41])stud(x,y);
      if(type==='counter'||type==='desk')box(3,3,W-6,6,dark);
      if(type==='desk'){box(7,6,27,9,oak);box(W-34,6,27,9,oak)}
      if(type==='banquet'||type==='table'&&v===1){
        const col=type==='table'?gold:red;
        path([X-17,3,X+17,3,X+17,45,X,49,X-17,45],col);
        line([X-10,Y,X,12,X+10,Y,X,38,X-10,Y],linen,1.6);
      }
      if(type==='workbench'){
        box(11,33,26,14,v===1?iron:dark);
        for(let i=0;i<6;i++)dot(W-16-i*6,39,1.3,ink,.5);
        if(v===1)box(W-32,4,28,22,iron);
      }
      if(v===2&&['table','workbench'].includes(type))path([3,12,34,18,22,19,50,25,4,20],ink,.5);
    }
  }
}
