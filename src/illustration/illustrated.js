// Material washes for the existing 32-unit symbols and the larger pen studies.
const materials={
  stone:'rock pillar altar statue sarcophagus slab font shrine basin well grate drain frost windcrust icefloes serac stalagmite stalactites gravel basalt obsidian fossil geode mould block',
  green:'herbs reeds kelp fungi root caps shelfcap spores wreath moss nest',
  iron:'anvil forge wheel bellows hoops winch rack shackles tongs pump orecart cauldron shields anchor hornhelm coals',
  gold:'crown chalice hoard coins keys candle candles lantern brazier bell censer compass spyglass scalespan sundial harp ingots',
  linen:'cot bedroll sacks bandage scrolls map bread bones ribs skull tusk straw silk web cocoon silkbag planks soap parchment quill offal',
  magic:'crystal orrery sigil retort scrying telescope flasks globe mirror specimen geode tidepool iceflower icicles perfume',
  fire:'lava caldera lavaropes cinders hearth firepit sulfur fumarole coral pelt standard scales'
};
const family=Object.fromEntries(Object.entries(materials).flatMap(([k,v])=>v.split(' ').map(id=>[id,k])));
const colours={
  wood:['#c09160','#b47b4d','#c69d69'],stone:['#aca895','#a9a59b','#b6a38b'],
  iron:['#858c86','#838483','#899392'],gold:['#d6a151','#cb9550','#dcaf63'],
  linen:['#e4cca2','#ead8b0','#d5bc98'],green:['#819558','#75906a','#a5a467'],
  magic:['#78a9ab','#8a94ae','#80b5a1'],fire:['#bb6746','#cc794c','#ad5939']
};
export function paints(type,p,v,{theme,condition,rotation=0,purpose=''}={}){
  const mono=p.paper==='#faf9f4';
  const worn=['ruined','abandoned','stripped','burned','collapsed'].includes(condition);
  const noble=theme==='castle'||theme==='palace'||/Suite|Royal/.test(purpose);
  const plain=theme==='monastery'||theme==='prison'||theme==='hideout';
  const pigment=k=>mono?({iron:'#888',stone:'#bbb',wood:'#ccc',linen:'#eee'}[k]??'#aaa'):colours[k][v];
  const a=rotation*Math.PI/180;
  return {mono,worn,noble,plain,theme,condition,base:pigment(family[type]??'wood'),
    dx:Math.cos(a)+Math.sin(a),dy:Math.cos(a)-Math.sin(a),pigment};
}
export function wash(ctx,path,paint,r){
  ctx.save();ctx.clip(path);
  const x=r*paint.dx,y=r*paint.dy;
  const g=ctx.createLinearGradient(-x,-y,x,y);
  const light=paint.mono?'#ffffff':'#fffbe9';
  g.addColorStop(0,light+'a8');g.addColorStop(.47,light+'11');g.addColorStop(1,paint.mono?'#22222288':'#21190e88');
  ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);
  if(paint.worn){
    ctx.strokeStyle=paint.mono?'#22222299':'#33271e99';ctx.lineWidth=r*.039;
    ctx.stroke(new Path2D('M'+(-r)+' '+(-r*.4)+'l'+r*.55+' '+r*.3+'l'+(-r*.12)+' '+r*.1+'l'+r*.21+' '+r*.19));
  }
  ctx.restore();
}
const custom=new Set(['banquet','cot','bedroll','root','stalagmite','caps','rack','locker','rock','candles','chest','bed','table','fungi','barrel','cask','crate','bookshelf','bench','stool','chair','desk','workbench','hoard','coins','crystal','sacks','lantern','brazier','bones','skull']);
export function illustrated(ctx,type,v,p,paint){
  if(!custom.has(type))return false;
  const {mono,worn,noble,plain,pigment,theme}=paint;
  const ink=p.ink,cream=mono?p.floor:'#fff1ce',gold=pigment('gold'),oak=pigment('wood'),iron=pigment('iron');
  const rust=mono?'#999':theme==='cavern'?'#639e97':pigment('fire');
  const teal=mono?'#aaa':worn?'#988568':plain?'#b7a683':noble?'#85454a':['#547b77','#a86745','#698091'][v];
  ctx.save();ctx.scale(.32,.32);
  let first=true;
  function pen(s,fill){
    const a=typeof s==='string'?new Path2D(s):s;
    if(first){
      ctx.save();ctx.translate(3*paint.dx,3*paint.dy);ctx.globalAlpha*=.29;ctx.fillStyle=ink;ctx.fill(a);ctx.restore();
    }
    if(fill){
      ctx.fillStyle=mono&&/^#[0-9a-f]{6}$/i.test(fill)&&fill!==ink&&fill!==cream?'#bbb':fill;
      ctx.fill(a);
      if(first)wash(ctx,a,paint,50);
    }
    ctx.strokeStyle=ink;ctx.lineWidth=first?4:fill?2.3:1.8;ctx.stroke(a);first=false;
  }
  function o(x,y,r,c){const a=new Path2D();a.arc(x,y,r,0,Math.PI*2);pen(a,c)}
  switch(type){
  case 'root':
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      pen('M-3 -41Q9 -29 5 -13L27 -28L36 -40L31 -21L11 -2L23 7L41 3L26 14L12 9L20 28L35 40L12 33L-3 10Z',oak);
      pen('M3 -4L13 23M10 -9L26 -20');
      if(v!==2)pen('M14 13Q37 16 38 31Q23 31 14 13Z',pigment('green'));
      ctx.restore();
    }
    break;
  case 'locker':case 'rack':
    pen('M-40 -25H40V25H-40Z',oak);
    for(let x=-30;x<=30;x+=20){
      if(type==='locker'){
        pen('M'+(x-9)+' -21h18v42h-18Z',pigment('linen'));
        o(x,12,3,gold);
      }else if(!worn||x!==10){
        pen('M'+(x-6)+' -29h12v50l-6 11l-6 -11Z',x===10&&v?rust:iron);
        pen('M'+x+' -19v38');
      }
    }
    if(type==='rack')pen('M-39 4H39V13H-39Z',oak);
    break;
  case 'banquet':
    pen('M-45 -29H45V29H-45Z',oak);
    pen('M-44 -14H44M-44 14H44');
    if(noble||v===1)pen('M-45 -9H45V9H-45Z',teal);
    if(!worn){
      for(const x of [-32,0,32])for(const y of [-17,17]){
        o(x,y,8,cream);o(x,y,4,pigment('linen'));
        o(x+(x>0?-12:12),y,3,rust);
      }
      pen('M-11 0Q0 -13 11 0Q0 13 -11 0Z',gold);
    }else pen('M-32 -17L-16 8M-12 6L-21 13');
    break;
  case 'cot':case 'bedroll':
    pen(type==='cot'?'M-23 -42H23V42H-23Z':'M-20 -38Q-32 0 -22 37L20 40Q28 0 21 -39Z',pigment('linen'));
    pen('M-21 -17Q0 -11 21 -20L20 33L-20 32Z',teal);
    pen('M-19 -34L18 -36L20 -23L-18 -21Z',cream);
    pen('M-16 -12L-10 1M-17 26L17 27M14 9L8 19');
    if(type==='bedroll'||theme==='hideout')pen('M-18 -7L14 14L4 18Z',oak);
    break;
  case 'stalagmite':
    for(const [x,y,r] of [[-17,12,19],[19,13,14],[3,-11,25]]){
      o(x,y,r,pigment('stone'));
      pen('M'+(x-r)+' '+y+'l'+r+' '+(-r*.7)+'l'+r+' '+(r*.7)+'Z',cream);
      pen('M'+x+' '+(y-r*.7)+'v'+(r*1.6));
    }
    break;
  case 'rock': {
    ctx.rotate(v*.8);
    pen('M-39 2L-26 -27L1 -34L24 -20L30 8L13 26L-19 31Z',iron);
    pen('M-39 2L-26 -27L1 -34L24 -20L9 -13L-17 -7L-24 9Z','#d4c39e');
    pen('M-24 9L-17 -7L9 -13L19 8L9 17L-16 22Z','#ada58e');
    pen('M-8 -30L-3 -21L-7 -16L-2 -10M-19 31L-16 22M9 17L13 26M-27 -20L-14 -25');
    pen('M22 27L31 14L43 20L40 32L29 35Z','#b8ae95');pen('M-41 20L-33 16L-30 27L-39 26Z',iron)
    break;
  }
  case 'candles': {
    o(0,0,34,gold);o(0,0,28,'#866041');pen('M-26 -11Q-16 -30 7 -18T26 6Q19 19 8 20L3 37Q-4 42 -6 28Q-34 20 -26 -11Z','#e6c998');
    for(let [x,y,r] of [[-12,-9,12],[12,-4,10],[-3,14,8]].slice(0,3-v)){o(x,y,r,cream);o(x,y,r*.55,gold);o(x,y,1.5,ink)}
    break;
  }
  case 'chest': {
    pen('M-39 -24L38 -25L40 24L-38 26Z',oak);pen('M-37 -17L37 -18M-38 -5L38 -6M-38 7H38M-36 17L37 16M-11 -12L11 -13M-6 2L10 1');
    for(let x of [-26,25]){pen('M'+(x-4)+' -25h8v50h-8Z',iron);for(let y of [-18,17])o(x,y,1.6,cream)}
    pen('M-38 14H39V23H-38Z','#79503a');pen('M-9 10H9V24L0 29L-9 24Z',gold);if(noble||v===1)pen('M-16 -9L0 -19L16 -9L0 3Z',gold);o(0,18,2,ink);pen('M0 18V23')
    break;
  }
  case 'bed': {
    pen('M-29 -42H29V42H-29Z',oak);pen('M-24 -36H24V36H-24Z',cream);
    pen('M-19 -33Q0 -36 20 -30L16 -14Q-5 -10 -20 -17Z','#ebd3a6');
    pen('M-26 -11Q-8 -3 26 -9L25 36Q7 41 -27 34Z',teal);
    if(!plain)pen('M-26 -12Q-9 -4 26 -10L15 1L4 9Q-8 2 -26 2Z','#93aca0');
    if(!plain)pen('M4 9L12 -7L25 -10Z',cream);if(noble)pen('M-25 19L-15 23L0 18L16 23L24 19',gold);
    if(theme==='hideout')pen('M-24 8L-12 11L1 4L23 16L17 26L3 19L-16 25Z',oak);
    if(worn)pen('M-22 12L-9 16L-18 20L-11 29L-26 28Z',cream);
    pen('M-18 4L-12 15M20 7L16 16M-26 26Q0 32 25 27M-16 -30L-12 -26M13 -17L9 -20')
    break;
  }
  case 'table': {
    pen('M-42 -25L40 -26L42 25L-40 26Z',oak);pen('M-40 -13L40 -14M-41 0H41M-40 13L41 12M-6 -20H14M-7 18H10');
    if(v!==2&&!worn){o(-15,1,16,cream);o(-15,1,12,'#dbc697');pen('M-25 3Q-20 -12 -6 -6Q0 -2 -12 7T-25 3Z',gold);pen('M-20 -4L-15 1M-15 -7L-10 -2');}else pen('M-24 -10L-8 6M-26 2L-12 -8');
    for(let [x,y] of [[19,-10],[27,11]].slice(0,v===1?1:2)){o(x+7,y,3,iron);o(x,y,7,cream);o(x,y,4,'#83442d')}
    break;
  }
  case 'caps':case 'fungi': {
    ctx.rotate(v*1.7);
    for(let [x,y,r] of [[15,-15,18],[23,17,14],[-24,22,10],[-13,-5,24]]){
    o(x,y,r,rust);o(x-2,y-3,r*.75,theme==='cavern'?'#98cfc2':'#cf7046');o(x-3,y-4,r*.33,theme==='cavern'?'#376963':'#9a4730');
    for(let a of [0.4,1,3.6,4.4,5])o(x+Math.cos(a)*r*.64,y+Math.sin(a)*r*.64,r*.09,cream)}
    break;
  }
  case 'barrel':case 'cask':
    o(0,0,38,iron);o(0,0,32,oak);
    if(v===2||worn){
      o(0,0,27,ink);o(0,1,23,theme==='cellars'?teal:iron);
      pen('M-17 -8Q-13 -16 -4 -18',cream);
    }else{
      pen('M-29 -13H29M-32 0H32M-29 13H29M-18 -7H-5M1 19H17');
      o(v?16:-16,6,4,gold);
    }
    break;
  case 'crate':
    pen('M-36 -36H36V36H-36Z',oak);
    pen('M-33 -18H34M-33 0H34M-33 18H34M-30 -30H30V30H-30Z');
    if(v!==1)pen('M-34 27L28 -34L34 -28L-28 34Z',pigment('linen'));
    if(v!==2)pen('M-34 -28L-28 -34L34 28L28 34Z',oak);
    for(const x of [-30,30])for(const y of [-30,30])o(x,y,2,ink);
    break;
  case 'bookshelf':
    pen('M-43 -24H43V24H-43Z',oak);
    for(const y of [-20,2])for(let i=0;i<10;i++){
      if((i+v+y)%7===0)continue;
      pen('M'+(-39+i*8)+' '+y+'l1 16h6l-1 -16Z',[rust,teal,cream,iron][(i+v)%4]);
    }
    break;
  case 'stool':
    o(0,1,35,ink);o(0,-1,32,oak);o(0,-1,27,v===1?teal:oak);
    if(v===1){
      o(0,-1,22,null);o(0,-1,4,gold);
      pen('M-12 -13L-5 -6M5 4L12 11M-12 11L-5 4M5 -6L12 -13');
    }else{
      pen('M-24 -12Q-6 -10 24 -12M-25 9Q-5 7 25 9M-14 -18L6 -18M-19 -4Q-8 -6 -2 -3T18 -2M-12 15L12 16');
      pen('M-5 2Q2 -3 8 2Q2 6 -5 2Z',ink);
    }
    for(let i=0;i<3;i++){const a=i*2*Math.PI/3+.45;o(Math.cos(a)*29,Math.sin(a)*29-1,2.4,gold);}
    break;
  case 'bench':case 'chair':
    if(type==='chair'){
      pen('M-26 -30H26V30H-26Z',oak);
      pen('M-22 -15Q0 -19 22 -15L20 25H-20Z',noble||v===2?teal:oak);
    }else pen('M-43 -14H43V14H-43Z',oak);
    pen('M-20 0H20M-12 6H-4');
    for(const x of [-1,1])o(x*(type==='bench'?35:16),v*4-4,2,iron);
    break;
  case 'desk':case 'workbench':
    pen('M-43 -25H43V25H-43Z',oak);pen('M-42 -10H42M-42 10H42');
    if(type==='desk'){
      pen('M-30 -17L6 -14L3 18L-32 15Z',cream);
      pen('M-24 -8L-3 -6M-24 -2L-6 0M-25 4L-14 5');
      o(24,-10,6,ink);pen('M22 -10L12 15L10 3Z',cream);
    }else{
      pen('M-18 18L-8 -12L-4 -11L-13 19Z',cream);
      pen('M-20 -17L4 -10L2 -2L-23 -9Z',iron);
      o(21,9,8,iron);o(21,9,4,oak);
    }
    break;
  case 'hoard':case 'coins':
    for(let i=0;i<(type==='hoard'?39:13);i++){
      const a=i*2.4+v,d=5*Math.sqrt(i);
      o(Math.cos(a)*d,Math.sin(a)*d,6,i%5?gold:cream);
    }
    if(type==='hoard')pen('M-18 -17L-6 -9L2 -21L8 -8L23 -14L14 8L-12 10Z',gold);
    break;
  case 'crystal':
    for(const x of [-22,22,0]){
      const t=x?22+v*5:43;
      pen('M'+x+' '+(-t)+'l13 16l-3 38l-20 2l-3 -40Z',pigment('magic'));
      pen('M'+x+' '+(-t)+'l4 20l-5 30');
    }
    break;
  case 'sacks':
    for(const x of [-18,17]){
      ctx.save();ctx.translate(x,x<0?v*4:-v*4);
      pen('M-9 -33L10 -30L5 -18Q31 30 0 29Q-30 30 -6 -18Z',pigment('linen'));
      pen('M-9 -17H9M-10 -13H8M-11 14L-4 22M7 15L4 23');ctx.restore();
    }
    break;
  case 'lantern':case 'brazier':
    o(0,0,34,iron);o(0,0,27,rust);o(0,0,19,gold);
    if(type==='lantern')pen('M-23 -23L23 23M23 -23L-23 23');
    pen('M-10 12Q-19 1 3 -19Q0 -7 9 -5Q21 14 0 16Z',cream);break;
  case 'bones':case 'skull':
    if(type==='bones')for(const s of [-1,1]){
      ctx.save();ctx.rotate(s*.7);
      pen('M-5 -28Q-16 -46 0 -39Q16 -46 5 -28V28Q16 45 0 39Q-16 45 -5 28Z',cream);ctx.restore();
    }
    pen('M-14 20Q-40 7 -25 -19Q0 -43 25 -19Q40 7 14 20V32H-14Z',cream);
    for(const x of [-12,12])o(x,2,8,ink);
    pen('M-4 17L0 10L4 17ZM-7 24V32M0 24V32M7 24V32',ink);break;
  }
  ctx.restore();return true;
}
