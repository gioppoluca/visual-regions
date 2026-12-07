import { CRUST_SHAPES } from "./crust-shapes.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function pointSegment(p,a,b){const x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);return (p.x-a.x-t*x)**2+(p.y-a.y-t*y)**2;}
export function segmentDistance(a,b,c,d){
  const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
  if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
  return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
}
function bounds(poly){return poly.bounds??=(poly.reduce((b,p)=>({left:Math.min(b.left,p.x),right:Math.max(b.right,p.x),top:Math.min(b.top,p.y),bottom:Math.max(b.bottom,p.y)}),{left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity}));}
function apart(a,b,gap){return a.right+gap<b.left||b.right+gap<a.left||a.bottom+gap<b.top||b.bottom+gap<a.top;}
export function contains(poly,p){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
function edges(poly){return poly.edges??=poly.map((a,i)=>{const b=poly[(i+1)%poly.length];return {a,b,left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),top:Math.min(a.y,b.y),bottom:Math.max(a.y,b.y)};});}
export function overlaps(a,b,gap=0){
  if(apart(bounds(a),bounds(b),gap))return false;
  if(contains(a,b[0])||contains(b,a[0]))return true;
  const limit=gap*gap+1e-10,ae=edges(a),be=edges(b);
  for(const p of ae)for(const q of be){
    if(p.right+gap<q.left||q.right+gap<p.left||p.bottom+gap<q.top||q.bottom+gap<p.top)continue;
    if(segmentDistance(p.a,p.b,q.a,q.b)<=limit)return true;
  }
  return false;
}
export function shapeAt(p){
  const c=Math.cos(p.angle),s=Math.sin(p.angle),size=p.radius*2;
  return CRUST_SHAPES[p.variant].map(([x,y])=>({x:p.x+(x*c-y*s)*size,y:p.y+(x*s+y*c)*size}));
}
function convexHull(points){
  const list=[...points].sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lower=[],upper=[];
  for(const p of list){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
  for(const p of list.toReversed()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
  return lower.slice(0,-1).concat(upper.slice(0,-1));
}
/** Edge sweeps cover translation and rotation; the tiny arc guard covers curvature. */
export function sweeps(from,to){return from.map((p,i)=>convexHull([p,from[(i+1)%from.length],to[i],to[(i+1)%to.length]]));}
export function boundaryFits(poly,edges,tree,gap=0){
  if(!poly.every(p=>tree.testPoint(p)))return false;
  for(const edge of edges)if(overlaps(poly,edge,gap))return false;
  return true;
}
