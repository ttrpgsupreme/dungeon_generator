// Positions are CSS pixels relative to the viewport centre. Scale is pixels
// per map square, independent of the resolution of the backing canvas.
export function mapCamera(){
  let width=0,height=0,cols=0,rows=0,scale=28,x=0,y=0,fitted=true;
  const fitScale=()=>Math.max(.1,Math.min((width-18)/cols,(height-12)/rows));
  const limit=(v,extent,bounds)=>{
    // Always leave a visible piece to grab, including at less than fit zoom.
    const reach=(extent+bounds)/2-Math.min(64,extent*.4,bounds*.4);
    return Math.min(reach,Math.max(-reach,v));
  };
  function view(){
    const w=cols*scale,h=rows*scale;
    x=limit(x,w,width);y=limit(y,h,height);
    return {left:(width-w)/2+x,top:(height-h)/2+y,width:w,height:h,scale,fitted};
  }
  function fit(){
    fitted=true;x=y=0;scale=fitScale();return view();
  }
  function resize(w,h,c,r,reset=false){
    if(!w||!h||!c||!r)return;
    width=w;height=h;cols=c;rows=r;
    return reset||fitted?fit():view();
  }
  function zoomBy(factor,u=width/2,v=height/2){
    const next=Math.max(fitScale()*.32,Math.min(Math.max(224,fitScale()*2),scale*factor));
    const ratio=next/scale;
    x+=(u-width/2-x)*(1-ratio);
    y+=(v-height/2-y)*(1-ratio);
    scale=next;fitted=false;return view();
  }
  function pan(dx,dy){
    x+=dx;y+=dy;fitted=false;return view();
  }
  function focus(room,close=false){
    if(close)scale=Math.min(224,width/(room.w+5),height/(room.h+5));
    x=(cols/2-room.x-room.w/2-2)*scale;
    y=(rows/2-room.y-room.h/2-2)*scale;
    fitted=false;return view();
  }
  return {resize,fit,zoomBy,pan,focus,view};
}
