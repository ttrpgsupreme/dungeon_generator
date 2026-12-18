import {rng} from '../core/random.js';

// Straw lies thickest along the back of each box and thins into the aisle.
export function stableBedding(c,r,p,mono){
  const rand=rng(r.id+'/bedding');
  const across=r.w>=r.h,side=(Math.min(r.w,r.h)-1)/2;
  const depth=Math.max(2,side-1);
  const colors=mono?[p.ink,p.faint,p.ink]:['#77501e','#cd9038','#f6da7a','#f9e5ae','#935d23'];
  c.save();
  const clip=new Path2D();
  for(const [x,y] of r.cells)clip.rect(x,y,1,1);
  c.clip(clip);
  for(const [x,y] of r.cells){
    const a=x-r.cx,b=y-r.cy,u=Math.abs(across?a:b),v=Math.abs(across?b:a);
    const back=side-v,inside=back<depth&&u>0;
    c.save();c.translate(x+.5,y+.5);
    if(inside){
      const wash=c.createRadialGradient(0,0,0,0,0,1.08);
      wash.addColorStop(0,mono?'#695f4a45':'#c7923dda');
      wash.addColorStop(.62,mono?'#695f4a27':'#c7995288');
      wash.addColorStop(1,'#a27c3800');
      c.fillStyle=wash;c.globalAlpha=1-back/depth*.5;
      c.fillRect(-1.1,-1.1,2.2,2.2);
    }
    c.lineCap='round';
    const n=inside?Math.round(56-30*back/depth):rand.int(0,4);
    for(let i=0;i<n;i++){
      const x=rand()-.5,y=rand()-.5,t=rand()*Math.PI,len=.08+rand()*.31;
      c.globalAlpha=(mono?.25:.55)*(.4+rand()*.6);
      c.strokeStyle=rand.pick(colors);c.lineWidth=.018+rand()*.039;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(t)*len,y+Math.sin(t)*len);c.stroke();
    }
    c.restore();
  }
  c.restore();
}
