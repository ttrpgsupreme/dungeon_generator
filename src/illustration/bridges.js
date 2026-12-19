import {rng} from '../core/random.js';
import {lairPalette,rock} from './lair-terrain.js';
import {material,bridgeDecks} from '../core/crossings.js';

// Local x follows the crossing. Sample the full deck width to land both
// rails on dry ground even where the river bends under a wide bridge.
export function drawBridges(ctx,d,level,river,p,mono){
  if(d.settings.bridgeStyle==='none')return;
  const {axis}=river,stone=material(d.settings)==='stone';
  for(const {lo,hi,start,end} of bridgeDecks(d,level,river)){
    const w=hi-lo,len=end-start;
    ctx.save();ctx.globalAlpha=1;ctx.translate(...(axis?[lo,start]:[start,lo]));
    if(axis)ctx.transform(0,1,1,0,0,0);
    if(material(d.settings)==='natural'){
      naturalArch(ctx,d,p,mono,len,w,rng(d.seed+'/arch/'+level.index+'/'+lo));
      ctx.restore();continue;
    }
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

// A straight rift has no river deck metadata. Use its actual single-file
// route and merge shared crossings without widening the movement boundary.
export function drawRiftArches(c,d,level,p,mono){
  const {at,axis}=level.rift,seen=new Set();
  for(const link of [...d.connections,...d.entrances]){
    if(link.level!==level.index||link.kind==='secret'||!link.path)continue;
    const tile=link.path.find(q=>q[axis]===at);
    if(!tile||seen.has(tile[1-axis]))continue;
    const t=tile[1-axis];seen.add(t);
    c.save();c.globalAlpha=1;
    c.translate(...(axis?[t,at-4]:[at-4,t]));
    if(axis)c.transform(0,1,1,0,0,0);
    naturalArch(c,d,p,mono,9,1,rng(d.seed+'/arch/'+level.index+'/'+t));
    c.restore();
  }
}

// The irregular lip sits outside the agreed walkable width. The underside
// projects over the water, so this pass runs after the floor clip is lifted.
function naturalArch(c,d,p,mono,length,width,rand){
  const [dark,stone,base,light]=mono?[p.ink,p.faint,p.floor,p.floor]:
    lairPalette(d.settings)??['#352e32','#71655e','#998b78','#e7d8ad'];
  const open=d.settings.bridgeStyle==='open';
  const n=Math.ceil(length*3);
  const edge=sign=>Array.from({length:n+1},(_,i)=>{
    const t=i/n;
    const flare=.74*Math.pow(Math.abs(2*t-1),2.6);
    return [length*t,(sign>0?width:0)+sign*(.07+rand()*.24+flare+.14*Math.sin(11*t+sign))];
  });
  const top=edge(-1),bottom=edge(1);
  function shape(points,colour,outline=.046){
    c.beginPath();c.moveTo(...points[0]);
    for(const pt of points.slice(1))c.lineTo(...pt);
    c.closePath();c.fillStyle=colour;c.fill();
    if(outline){c.strokeStyle=dark;c.lineWidth=outline;c.stroke();}
  }
  const deck=top.concat([...bottom].reverse());
  c.save();c.translate(.12,.53);c.globalAlpha=.48;shape(bottom.concat([[length*.86,width-.45],[length*.14,width-.45]]),dark,0);c.restore();
  for(let i=1;i<n;i++){
    const [x,y]=bottom[i],span=.12+rand()*.17;
    const depth=.28+rand()**2*1.51;
    const tip=[x+span*.25,y+depth];
    shape([[x-span,y-.25],[x+span,y-.26],[x+span*.67,y+.22],tip,[x-span*.72,y+.14]],stone);
    shape([[x,y-.1],[x+span,y-.1],tip],dark,0);
  }
  const g=c.createLinearGradient(0,0,0,width);
  g.addColorStop(0,stone);g.addColorStop(.18,base);g.addColorStop(.73,base);g.addColorStop(1,stone);
  const blend=c.createLinearGradient(0,0,length,0);
  blend.addColorStop(0,'#0000');blend.addColorStop(.15,base);blend.addColorStop(.85,base);blend.addColorStop(1,'#0000');
  shape(deck,blend,0);
  c.save();c.clip();
  c.fillStyle=g;c.globalAlpha=.28;c.fillRect(.55,-1,length-1.1,width+2);
  for(let i=0;i<length*width*.75;i++){
    const a=rand()*length,b=rand()*width,s=.18+rand()*.58;
    c.globalAlpha=.05+rand()*.12;
    shape([[a-s,b],[a-s*.4,b-s*.72],[a+s,b-s*.53],[a+s*.78,b+s*.24],[a,b+s*.62]],rand()<.5?light:dark,0);
  }
  for(let i=0;i<length*width*6;i++){
    c.globalAlpha=.08+rand()*.22;c.fillStyle=rand()<.5?light:dark;
    c.beginPath();c.ellipse(rand()*length,rand()*width,rand()*.18+.028,.02+rand()*.045,rand()*3,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<length*.74;i++){
    const x=rand()*length,y=i%2?0:width,k=i%2?1:-1;
    c.strokeStyle=dark;c.globalAlpha=.54;c.lineWidth=.037;c.beginPath();c.moveTo(x,y);
    c.lineTo(x+.23,y+k*.37);c.lineTo(x+.07,y+k*.65);c.lineTo(x+.4,y+k*.92);c.stroke();
  }
  c.restore();
  for(const [index,side] of [top,bottom].entries())for(const [x,y] of side){
    if(open&&rand()<.62)continue;
    const size=.1+rand()*(open?.12:.27)+.38*(2*x/length-1)**4;
    rock(c,x,y,size,rand,stone,light);
    if(open||rand()>.29)continue;
    const h=.38+rand()*.66,u=x-.12,v=y-h;
    if(index&&width<2)continue;
    shape([[x-size,y],[u,v],[x+size,y],[x,y+.16]],stone);
    shape([[x-size,y],[u,v],[x,y-.06]],light,0);
    shape([[x,y+.16],[x+size,y],[u,v]],dark,0);
  }
}
