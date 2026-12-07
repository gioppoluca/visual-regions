const cross=(a,b)=>a.x*b.y-a.y*b.x;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function projection(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return {x:a.x+t*dx,y:a.y+t*dy};}
/** Exact contour tests complement native containment, including points on a contour. */
export class LightningRouter {
 constructor(tree,gridSize){
  this.tree=tree;this.gridSize=gridSize;this.contours=[...tree].filter(n=>n.path?.length>2);this.edges=this.contours.flatMap(n=>n.path.map((a,i)=>({a,b:n.path[(i+1)%n.path.length]})));
  this.outer=this.contours.filter(n=>!n.isHole).map(n=>{const lengths=n.path.map((a,i)=>distance(a,n.path[(i+1)%n.path.length]));const area=Math.abs(n.path.reduce((sum,p,i)=>{const q=n.path[(i+1)%n.path.length];return sum+p.x*q.y-q.x*p.y;},0));return {path:n.path,lengths,total:lengths.reduce((a,b)=>a+b,0),area};});
  this.nodes=null;this.visibility=new Map();this.routes=new Map();
 }
 nearest(p){let best={distance:Infinity};for(const {a,b}of this.edges){const point=projection(p,a,b),d=distance(p,point);if(d<best.distance)best={point,distance:d};}return best;}
 valid(p){return Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&(this.tree.testPoint(p)||this.nearest(p).distance<.0001);}
 pick(p){if(!this.valid(p))return null;const nearest=this.nearest(p);return nearest.distance<=this.gridSize*.12?nearest.point:{x:p.x,y:p.y};}
 /** Split at EVERY contour crossing; test intervals, not a few samples or endpoints. */
 segmentInside(a,b){
  if(!this.valid(a)||!this.valid(b))return false;
  const delta={x:b.x-a.x,y:b.y-a.y},cuts=[0,1],length2=delta.x*delta.x+delta.y*delta.y;if(length2<1e-12)return true;
  for(const {a:c,b:d}of this.edges){
   if(Math.max(a.x,b.x)<Math.min(c.x,d.x)||Math.max(c.x,d.x)<Math.min(a.x,b.x)||Math.max(a.y,b.y)<Math.min(c.y,d.y)||Math.max(c.y,d.y)<Math.min(a.y,b.y))continue;
   const edge={x:d.x-c.x,y:d.y-c.y},offset={x:c.x-a.x,y:c.y-a.y},den=cross(delta,edge);
   if(Math.abs(den)>1e-10){const t=cross(offset,edge)/den,u=cross(offset,delta)/den;if(t>=0&&t<=1&&u>=0&&u<=1)cuts.push(t);}
   else if(Math.abs(cross(offset,delta))<1e-8)for(const p of [c,d]){const t=((p.x-a.x)*delta.x+(p.y-a.y)*delta.y)/length2;if(t>0&&t<1)cuts.push(t);}
  }
  cuts.sort((x,y)=>x-y);
  for(let i=1;i<cuts.length;i++){if(cuts[i]-cuts[i-1]<1e-9)continue;const t=(cuts[i]+cuts[i-1])*.5;if(!this.valid({x:a.x+delta.x*t,y:a.y+delta.y*t}))return false;}
  return true;
 }
 buildNodes(){
  const corners=[];
  for(const n of this.contours)for(let i=0;i<n.path.length;i++){
   const p=n.path[i],a=n.path[(i+n.path.length-1)%n.path.length],b=n.path[(i+1)%n.path.length],u={x:p.x-a.x,y:p.y-a.y},v={x:b.x-p.x,y:b.y-p.y},lu=Math.hypot(u.x,u.y),lv=Math.hypot(v.x,v.y);
   if(lu<1e-6||lv<1e-6||Math.abs(cross(u,v))<1e-7*lu*lv)continue;
   let candidate=p;const normal={x:-u.y/lu-v.y/lv,y:u.x/lu+v.x/lv},ln=Math.hypot(normal.x,normal.y);
   for(const radius of [this.gridSize*.12,this.gridSize*.02,this.gridSize*.001]){
    let found=false;for(const sign of [1,-1]){const q={x:p.x+sign*radius*normal.x/ln,y:p.y+sign*radius*normal.y/ln};if(this.tree.testPoint(q)&&this.segmentInside(p,q)){candidate=q;found=true;break;}}
    if(found)break;
   }
   corners.push(candidate);
  }
  // Bound graph work on magic-wand contours. Never simplify by crossing an obstacle.
  const stride=Math.max(1,Math.ceil(corners.length/192));this.nodes=corners.filter((_,i)=>i%stride===0);
 }
 component(p){
  let best=null;
  for(const contour of this.outer){
   let inside=false,boundary=false;const path=contour.path;
   for(let i=0,j=path.length-1;i<path.length;j=i++){
    const a=path[i],b=path[j];if(distance(p,projection(p,a,b))<.0001)boundary=true;
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
   }
   if((inside||boundary)&&(!best||contour.area<best.area))best=contour;
  }
  return best;
 }
 path(a,b){
  if(!this.valid(a)||!this.valid(b)||distance(a,b)<.01||this.component(a)!==this.component(b))return null;
  const key=[a.x,a.y,b.x,b.y].join(',');if(this.routes.has(key))return this.routes.get(key);
  let result=null;
  if(this.segmentInside(a,b))result=[{...a},{...b}];
  else{
   if(!this.nodes)this.buildNodes();const nodes=[a,b,...this.nodes],cost=new Float64Array(nodes.length).fill(Infinity),previous=new Int32Array(nodes.length).fill(-1),visited=new Uint8Array(nodes.length);cost[0]=0;
   for(let iteration=0;iteration<nodes.length;iteration++){
    let current=-1;for(let i=0;i<nodes.length;i++)if(!visited[i]&&(current<0||cost[i]<cost[current]))current=i;
    if(current<0||!Number.isFinite(cost[current]))break;if(current===1){const path=[];for(let i=1;i>=0;i=previous[i])path.push({...nodes[i]});result=path.reverse();break;}
    visited[current]=1;
    for(let i=1;i<nodes.length;i++){
     if(visited[i])continue;const next=cost[current]+distance(nodes[current],nodes[i]);if(next>=cost[i])continue;
     const k=current>1&&i>1?[Math.min(current,i),Math.max(current,i)].join(':'):null;
     let visible=k?this.visibility.get(k):undefined;if(visible===undefined){visible=this.segmentInside(nodes[current],nodes[i]);if(k)this.visibility.set(k,visible);}
     if(visible){cost[i]=next;previous[i]=current;}
    }
   }
  }
  // Cache only a bounded number of endpoint pairs, independently of saved anchor count.
  if(this.routes.size>=128)this.routes.delete(this.routes.keys().next().value);this.routes.set(key,result);return result;
 }
 perimeterPoint(contour,t){let offset=t*contour.total;for(let i=0;i<contour.path.length;i++){const length=contour.lengths[i];if(offset<=length){const a=contour.path[i],b=contour.path[(i+1)%contour.path.length],f=length?offset/length:0;return{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};}offset-=length;}return contour.path[0];}
 borderPair(random,d){
  const total=this.outer.reduce((sum,c)=>sum+c.total,0);let pick=random()*total,contour=this.outer[0];for(const c of this.outer){contour=c;if((pick-=c.total)<=0)break;}if(!contour)return null;
  const t=random(),a=this.perimeterPoint(contour,t);let b=null,best=-Infinity;
  for(let i=0;i<8;i++){
   const q=this.perimeterPoint(contour,(t+.25+random()*.5)%1),dx=q.x-a.x,dy=q.y-a.y;
   const alignment=d.randomOrientation?1:.15+.85*Math.pow(Math.abs(Math.cos(Math.atan2(dy,dx)-d.angle*Math.PI/180)),Math.max(1,180/(d.angleSpread+10)));
   const score=distance(a,q)*alignment;if(score>best){best=score;b=q;}
  }
  return [a,b];
 }
}
