import {tree,meadow} from './woodland.js';
import {rng} from '../core/random.js';
import {approachPlan} from '../core/approach.js';
import {symbol,setFor} from './symbols.js';

// Keep outdoor detail on the surface side of the threshold. The apron is
// unroofed, so no corridor walls or sight blockers follow the road outside.
export function drawGrounds(ctx,d,level,p){
  if(level!==0)return;
  const set=setFor(d.settings);
  for(const e of d.entrances){
    if(e.level!==level)continue;
    const {kind,x,y,dx,dy,depth,path,main,grassy}=approachPlan(d,e);
    if(depth<2)continue; // Old maps with a mouth on the edge of the sheet.
    const random=rng(d.seed+'/grounds/'+e.id);
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
    ctx.lineJoin='round';ctx.lineCap='round';
    const ink=p.ink,mono=d.settings.palette==='ink';
    if(grassy)meadow(ctx,depth,p,mono,rng(d.seed+'/meadow/'+e.id));
    function draw(shape,width=.05,opacity=.75,fill){
      ctx.globalAlpha=opacity;
      if(fill){ctx.fillStyle=fill;ctx.fill(shape);}
      ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke(shape);
    }
    function line(points,w,a){
      const path=new Path2D();path.moveTo(...points[0]);
      for(const pt of points.slice(1))path.lineTo(...pt);
      draw(path,w,a);
    }
    function box(u,v,w,h,fill=p.floor){
      const shape=new Path2D();shape.rect(u,v,w,h);draw(shape,.064,.87,fill);
    }
    function circle(u,v,r,fill,w=.055,a=.77){
      const path=new Path2D();path.arc(u,v,r,0,Math.PI*2);draw(path,w,a,fill);
    }
    function item(type,u,v,size){
      ctx.save();ctx.translate(u,v);ctx.scale(size,size);ctx.globalAlpha=.92;
      symbol(ctx,type,set,p);ctx.restore();
    }
    function bush(u,v,r){
      const shape=new Path2D();
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12,l=r*(.72+random()*.32);
        shape[i?'lineTo':'moveTo'](u+l*Math.cos(a),v+l*Math.sin(a));
      }
      shape.closePath();draw(shape,.054,.82,p.floor);
      for(let i=0;i<9;i++){
        const t=i*2.4,h=r*(.21+random()*.46);
        const a=u+h*Math.cos(t),b=v+h*Math.sin(t);
        line([[a-.12*r,b+.08*r],[a,b-.09*r],[a+.19*r,b]],.042,.64);
      }
      for(let i=0;i<5;i++)line([[u+r*(i*.19-.32),v+r*.51],[u+r*(i*.19-.51),v+r*.76]],.035,.57);
    }
    // Group vegetation along the margins of the longer approaches. Keep
    // the cartway and the paved forecourt clear even on a short approach.
    if(kind!=='tunnel'&&!grassy&&depth>=8&&kind!=='rail'&&kind!=='water'){
      for(const side of [-1,1]){
        const base=6.7+random()*(depth-7.6);
        const v=side*(3.4+random()*1.7);
        bush(base,v,1.02);
        bush(base-.54,v+side*1.24,.68);
        bush(base+.73,v+side*.92,.57);
      }
    }
    // Loose tufts and stippling taper off away from the road.
    for(let i=0;i<depth*21;i++){
      const u=.36+random()*(depth-.36),v=(random()<.5?-1:1)*(1.4+random()*6);
      if(Math.abs(v)>5&&random()<.52)continue;
      line([[u,v],[u+.04+random()*.13,v-.045]],.033,.43);
      if(random()<.18)line([[u+.06,v-.02],[u+.13,v-.19]],.041,.57);
    }
    const half=Math.max(kind==='water'?1.09:main?.65:.52,Math.hypot(dx*(e.opening[1][1]-e.opening[0][1]),dy*(e.opening[1][0]-e.opening[0][0]))/2);
    if(main&&half>=1.5&& !['tunnel','water','scree'].includes(kind)){
      for(const sign of [-1,1]){
        const v=sign*(half+.36);
        box(.04,v-.33,.66,.66);box(.12,v-.25,.5,.5);
        circle(.37,v,.15,mono?p.floor:'#bd8a46');
      }
    }
    const verge=side=>path.map(([u,v])=>[u,v+side*(half+random()*.14)]);
    const left=verge(-1),right=verge(1);
    const road=new Path2D();road.moveTo(...left[0]);
    for(const pt of [...left,...right.slice().reverse()])road.lineTo(...pt);
    road.closePath();draw(road,.037,.42,kind==='tunnel'?p.floor:kind==='water'?p.water:p.faint);
    for(const edge of [left,right])line(edge,.049,.62);
    for(const [u,v] of path.slice(1)){
      if(d.settings.theme==='cellars'&&main&&u<=4){
        for(const step of [.25,.75]){
          line([[u-step,v-half],[u-step,v+half]],.11,.78);
          line([[u-step+.11,v-half],[u-step+.11,v+half]],.04,.55);
        }
      }else if(kind==='water'){
        line([[u-.79,v-.42],[u-.43,v-.48],[u-.17,v-.4]],.045,.64);
        line([[u-.51,v+.34],[u-.14,v+.33]],.033,.58);
      }else if(kind==='rail'){
        line([[u-.49,v-.72],[u-.49,v+.72]],.146,.8);
      }else if(kind==='road'||kind==='garden'||kind==='terrace'){
        line([[u-.04,v-half],[u-.05,v+half]],.043,.56);
        line([[u-1,v],[u-.06,v]],.029,.52);
      }else for(let j=0;j<6;j++){
        const b=v+(random()-.5)*half*1.69;
        line([[u-.76,b],[u-.63+random()*.4,b+.02]],.032,.41);
      }
    }
    if(kind==='garden'||kind==='terrace'){
      // Short retaining walls with dressed stone caps frame the steps.
      for(const side of [-1,1]){
        const y=side*((kind==='garden'?5.11:2.78)+Math.max(0,half-1));
        const n=kind==='garden'?7:5;
        for(let j=0;j<n;j++){
          const u=.43+j*.72;
          box(u,y-.17,.72,.34);
          line([[u+.08,y+.07],[u+.61,y+.07]],.038,.6);
        }
        for(const u of [.38,.43+n*.72]){
          box(u-.27,y-.27,.54,.54);box(u-.16,y-.16,.32,.32);
        }
      }
    }
    if(kind==='rail')for(const side of [-1,1])line(path.map(([u,v])=>[u,v+side*(d.settings.theme==='mine' ? .26 : .43)]),.09,.92);
    if(kind==='terrace'){
      for(const r of [2.11,1.85,1.61])circle(2.26,0,r,p.floor);
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9;
        line([1.61,2.11].map(r=>[2.26+r*Math.cos(a),r*Math.sin(a)]),.045,.68);
      }
      circle(2.26,0,1.33);
      for(const side of [-1,1])item('pillar',2.26,side*(1.89+Math.max(0,half-1)),.85);
    }
    for(const side of [-1,1]){
      ctx.save();ctx.scale(1,side);ctx.translate(0,Math.max(0,half-1));
      if(grassy){
        const u=depth*(.55+random()*.21);
        tree(ctx,u,4.46,1.24+random()*.36,p,mono,random);
        bush(u-1.62,3.47,.53);
        for(let i=0;i<3;i++)item('rock',.58+random()*.84,2.3+i*1.21,.7+random()*.39);
      }else if(kind==='garden'){
        for(const u of [.55,3.22]){
          box(u,1.5,2.21,3.35);box(u+.13,1.63,1.95,3.09,p.paper);
          for(let i=0;i<2;i++)for(let j=0;j<3;j++)bush(u+.65+i*.93,2.14+j*1.02,.36+random()*.14);
        }
        for(const u of [1.57,4.33])bush(u,6.11,.92);
      }else if(kind==='graves'){
        for(let row=0;row<3;row++)for(let j=0;j<2;j++){
          const u=.89+j*2.47,v=1.84+row*1.65;
          if(random()<.19){bush(u+.56,v+.34,.62);continue;}
          box(u,v,1.78,.82);box(u-.11,v-.09,.29,1);
          line([[u+.48,v+.39],[u+1.42,v+.39]],.044,.72);
          line([[u+.77,v+.19],[u+.77,v+.61]],.044,.72);
        }
      }else if(kind==='goods'||kind==='rail'){
        box(.41,1.56,2.67,1.91);
        for(let i=1;i<7;i++)line([[.41+i*.38,1.56],[.41+i*.38,3.47]],.033,.53);
        item('crate',1.16,2.46,1.26);item(side===1?'cask':'crate',2.44,2.34,1.04);
      }else if(kind==='scree'||kind==='tunnel'||kind==='water'){
        for(let i=0;i<7;i++){
          const u=.84+random()*(depth-1.4),v=2.41+random()*3.5;
          if(kind==='water'){
            for(let j=-2;j<=2;j++){
              const blade=new Path2D();blade.moveTo(u,v);
              blade.quadraticCurveTo(u+j*.13,v+.38,u+j*.33,v+.56+random()*.54);
              draw(blade,.058,.84);
            }
          }else item('rock',u,v,.69+random()*.81);
        }
      }else{
        for(let i=0;i<3;i++)bush(.86+random()*(depth-1.6),3.3+i*1.52,.57+random()*.61);
        if(kind==='road'&&depth>=5)item('pillar',.81,1.49,.91);
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
