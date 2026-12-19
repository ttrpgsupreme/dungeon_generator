// Small relief silhouettes. The same artwork is used for the tray, map and export.
export function drawPetrified(c,id,p,mono){
  const ink=mono?p.ink:'#242b30',edge=mono?p.faint:'#666b67',pale=mono?p.floor:'#f1ecd5';
  c.save();c.scale(.01,.01);c.lineCap='round';c.lineJoin='round';
  const stone=c.createLinearGradient(-27,-32,21,40);
  for(const [at,col] of [[0,'#fff5d7'],[.38,'#cbc8b6'],[.42,'#b8b9af'],[.74,'#929897'],[1,'#686e73']])stone.addColorStop(at,col);
  const body=mono?p.floor:stone;
  function draw(d,fill=body,w=3.1,color=ink){
    const path=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke(path);}
  }
  const cut=(d,w=1.8,col=ink)=>draw(d,null,w,col);
  const gleam=d=>cut(d,2.4,pale);
  function shaft(d){
    cut(d,4.4);
    if(!mono)cut(d,1.85,'#cdcbbb');
  }
  function disk(x,y,r,fill=body,w=2.8){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);
    c.fillStyle=fill;c.fill();c.lineWidth=w;c.strokeStyle=ink;c.stroke();
  }
  const opacity=c.globalAlpha;c.globalAlpha*=.37;c.fillStyle=ink;c.beginPath();c.ellipse(0,38,39,7,0,0,Math.PI*2);c.fill();c.globalAlpha=opacity;
  if(id==='stonestag'){
    draw('M-19 5L-12 6L-10 31L-15 36L-18 31ZM5 3H14L14 31L8 34Z',edge);
    draw('M-32 -2L-41 -13L-32 -11Q-18 -16 -2 -9L11 -8L18 -26L29 -27L40 -21L37 -15L27 -16L23 5L19 14L23 35L16 35L10 11L-12 9L-21 17L-28 36L-35 35L-28 12Z');
    shaft('M22 -24L11 -32L10 -45M11 -34L1 -37L-3 -44M11 -39L4 -44M25 -26L31 -35L29 -46M31 -36L40 -44M31 -39L35 -46');
    cut('M20 -24L10 -30L18 -19M-25 8L-17 2L-22 -4M8 10L16 0L11 -3M30 -22h1',2.8);
    gleam('M-29 -8L-19 -10L1 -6M14 -6L20 -20');
  }else if(id==='stonewolf'){
    draw('M-18 3H8L1 31L8 37H-20Z',edge);
    draw('M-24 11Q-23 -1 -11 -9L0 -20L-3 -34L9 -29L24 -43L31 -39L24 -21L26 -10L31 -5L24 -5L29 6L20 1L16 13L15 31L25 36L22 40H-22L-37 37Q-48 28 -35 20L-34 28L-24 28Z');
    cut('M12 -22L15 -23M26 -34L18 -23L24 -22M0 -13L-5 1L3 -3L-3 10M-19 28Q-4 18 3 31L-2 36M14 11L9 32',2.5);
    gleam('M-19 6L-16 -1L3 -17M9 -25L23 -38');
  }else if(id==='stoneboar'){
    draw('M-31 0L-6 1L-19 28L-26 26L-20 14ZM5 2L21 8L7 30L0 28L7 14Z',edge);
    draw('M-36 -5L-29 -17L-14 -19L-10 -26L-4 -22L4 -29L6 -24L16 -28L20 -19L30 -22L27 -12L39 2L46 6L43 16L29 15L19 11L29 25L22 29L7 13L-13 11L-31 23L-40 21L-27 9L-36 3Z');
    cut('M-35 -5Q-51 -12 -41 -18Q-32 -19 -38 -13M23 -1h2M9 -12L16 -3L20 -14M-19 9L-11 -1L-17 -8',3);
    draw('M29 12Q40 8 37 -5Q48 15 31 18Z',pale,2);
    gleam('M-29 -12L-6 -15L4 -21');
  }else if(id==='stoneowl'){
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      draw('M0 0Q19 -28 44 -37L38 -17L46 -22L38 -7L45 -8L34 5L39 7L24 18L7 11Z');
      cut('M9 2L35 -23M16 7L38 -9M17 12L33 2M7 -2L15 -1L19 -10L23 -9L28 -17');
      c.restore();
    }
    draw('M-9 13L-16 37L0 42L16 37L9 13Z',edge);
    draw('M-15 -19L0 -14L15 -19L12 -5Q19 22 0 28Q-19 22 -12 -5Z');
    for(const x of [-6,6]){disk(x,-5,5,pale,1.7);disk(x,-5,1.8,ink,1);}
    cut('M-3 1L0 6L3 1M-6 11L0 15L6 11M-4 20L0 22L4 20');
  }else{
    if(id==='stonevow'){
      draw('M-9 0L11 0L29 9L24 30L33 35H13L14 17L-3 24L-12 37H-41L-40 29L-23 26Z');
      draw('M-11 -20L6 -12L4 13L-21 18L-27 -3Z');
      draw('M-6 -12L4 0L23 -11L26 -4L6 11L-12 2Z');
      shaft('M23 -21V38M15 -19H31');disk(23,-25,3);
      draw('M-13 -34L1 -33L12 -23L5 -12L-9 -14L-17 -22Z');
      cut('M-14 -27L7 -19M-24 12L-14 2L-20 -5');
      gleam('M-13 -29L-7 -32L0 -30M-23 29L-35 32');
    }else{
      draw('M-16 -12L-31 28L-13 24L-3 35L13 25L26 30L14 -9Z',edge);
      draw('M-12 6L-14 24L-24 39H-8L1 16L13 38H29L21 29L13 4Z');
      draw('M-12 -17L12 -17L19 -8L10 9L16 18L-15 16L-10 8L-17 -10Z');
      cut('M-9 7H11M-6 10L-9 15M5 10L9 16');
      disk(0,-25,11);
      if(id==='stoneguard'){
        draw('M-14 -11L-30 -7L-35 -19L-42 -15L-37 5L-14 2Z');
        draw('M-38 -46L-33 -39L-34 -18H-42L-43 -39Z',pale,2);
        cut('M-46 -18H-29M-38 -37V-21',2.7);
        draw('M-11 -24H11V-16L0 -12L-11 -16Z');
        cut('M-8 -21H8M0 -20V-15',2.6);
        draw('M6 -11L24 -16L43 -10L39 12L25 25L10 13Z');
        draw('M12 -7L24 -11L37 -7L34 9L25 18L16 10Z',edge,1.6);
        disk(25,1,5,pale,2);gleam('M9 -9L24 -13L39 -8');
      }else if(id==='stonebow'){
        draw('M-11 -12L-33 -2L-34 -10L-11 -23L2 -12L29 -10L30 -2L3 -1Z');
        shaft('M19 -41Q45 -9 20 23');
        cut('M19 -41L-16 -13L20 23M-21 -13L43 -9M38 -14L45 -9L38 -6',2.2);
        gleam('M-27 -11L-13 -19');
      }else{
        draw('M-17 -12L-25 -23L-33 -19L-26 6L-10 -2M10 -9L23 -15L28 -29L35 -27L35 -7L12 3Z');
        draw('M-16 -22L-9 -36L1 -43L14 -31L14 -21L4 -31L-9 -22Z');
        shaft('M-31 -34V38');disk(-31,-36,6);
        draw('M23 -21L-4 -27L-8 -21L16 -12Z');
        gleam('M-6 -36L1 -40L10 -31M-13 10L-17 21');
      }
      cut('M-8 -9L-2 -4L-6 0L0 5M16 32L21 32');
    }
  }
  c.restore();
}
