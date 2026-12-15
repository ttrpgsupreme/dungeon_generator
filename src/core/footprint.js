// Width and depth are local to the artwork. Older items use span and vertical.
export function dimensions(a){
  return [a.width??(a.span===2&&!a.vertical?2:1),a.depth??(a.span===2&&a.vertical?2:1)];
}
export function bounds(a){
  const [w,h]=dimensions(a);
  const angle=a.rotation*Math.PI/180;
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  const [width,height]=a.freeform&&a.rotation%90?[w*c+h*s,w*s+h*c]:a.rotation%180?[h,w]:[w,h];
  return {x:a.x-width/2,y:a.y-height/2,width,height};
}
export function footprint(a){
  const {x,y,width,height}=bounds(a),cells=[];
  if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1000||Math.abs(y)>1000)return [[-1,-1]];
  for(let i=Math.floor(x);i<x+width;i++)for(let j=Math.floor(y);j<y+height;j++)cells.push([i,j]);
  return cells;
}
export function overlaps(a,b){
  const u=bounds(a),v=bounds(b);
  return u.x<v.x+v.width&&v.x<u.x+u.width&&u.y<v.y+v.height&&v.y<u.y+u.height;
}
export const validSize=n=>Number.isInteger(n*4)&&n>=.25&&n<=12;
