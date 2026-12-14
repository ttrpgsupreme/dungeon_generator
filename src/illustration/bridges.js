import {material,deckWidth,crossings} from '../core/crossings.js';

// Local x follows the crossing. Sample the full deck width to land both
// rails on dry ground even where the river bends under a wide bridge.
export function drawBridges(ctx,d,level,river,p,mono){
  if(d.settings.bridgeStyle==='none')return;
  const {axis,center,radius}=river,stone=material(d.settings)==='stone';
  const spans=crossings(d,level);
  if(level.riverBank){
    const e=d.entrances[0],mid=(e.opening[0][1]+e.opening[1][1])/2;
    const half=deckWidth(d.settings,e)/2;
    spans.push({lo:mid-half,hi:mid+half});
  }
  for(const {lo,hi} of spans){
    let start=Infinity,end=-Infinity;
    for(let t=lo;t<=hi;t+=.25){
      start=Math.min(start,center(t)-radius(t)-.88);
      end=Math.max(end,center(t)+radius(t)+.88);
    }
    const w=hi-lo,len=end-start;
    ctx.save();ctx.globalAlpha=1;ctx.translate(...(axis?[lo,start]:[start,lo]));
    if(axis)ctx.transform(0,1,1,0,0,0);
    const square=(x,y,a,b,c,l=.045)=>{
      ctx.fillStyle=c;ctx.fillRect(x,y,a,b);ctx.lineWidth=l;ctx.strokeStyle=p.ink;ctx.strokeRect(x,y,a,b);
    };
    const shade=mono?p.faint:stone?'#827d72':'#785034';
    square(0,0,len,w,shade);
    const rows=stone?Math.ceil(w*1.6):1,h=w/rows;
    for(let j=0;j<rows;j++){
      const step=stone?1.04:.44;
      for(let i=0,x=0;x<len-.001;i++){
        const a=Math.min(len-x,i===0&&j%2?step/2:step);
        const c=mono?p.floor:stone?['#c2b9a6','#b1ab9f','#d1c9b5'][(j+i)%3]:['#c4935f','#d0a26e','#b58154'][i%3];
        square(x,j*h,a,h,c);
        ctx.fillStyle=mono?p.faint:'#fff0c379';ctx.fillRect(x+.025,j*h+.03,Math.max(0,a-.06),.045);
        if(a>.28){
          ctx.fillStyle=mono?p.faint:shade;
          ctx.fillRect(x+a*.28,j*h+h*.32,stone?.16:.026,stone?.026:h*.31);
          if(!stone)for(const y of [.22,w-.22])ctx.fillRect(x+a*.47,y,.06,.06);
        }
        x+=a;
      }
    }
    if(d.settings.bridgeStyle!=='open')for(const y of [0,w-.14]){
      const n=stone?Math.ceil(len/.86):1;
      for(let j=0;j<n;j++)square(j*len/n,y,len/n,.14,stone?p.faint:shade,.055);
      for(const x of [0,len/2,len]){
        square(x-.13,y-.06,.26,.26,shade);
        square(x-.09,y-.03,.18,.16,mono?p.floor:stone?'#eee0c9':'#e0b779',.03);
      }
    }
    ctx.restore();
  }
}
