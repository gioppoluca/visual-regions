export const MAX_BLACK_TENTACLES=96;
export const TENTACLE_FRAME_SCALE=1.25;
export const LONG_TENTACLE_FRAME_SCALE=10.4/6.4;
/** Fixed roots and independent phases; never re-scatter on animation or tint changes. */
export function scatterBlackTentacles(tree,grid,{density,minSize,maxSize,seed,edgeInset=10}){
  const count=density>0&&tree.area>0?Math.min(MAX_BLACK_TENTACLES,Math.max(1,Math.round(tree.area/grid**2*density))):0;
  let state=seed>>>0;
  const random=()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  const ox=random(),oy=random(),b=tree.bounds,points=[],edges=[];
  // Stratify the chosen size range, then shuffle it: retain small and large individuals.
  const sizes=Array.from({length:count},(_,i)=>(minSize+(maxSize-minSize)*(i+random())/count)*grid/100);
  for(let i=sizes.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[sizes[i],sizes[j]]=[sizes[j],sizes[i]];}
  for(const node of tree)for(let i=0;i<node.path.length;i++)edges.push([node.path[i],node.path[(i+1)%node.path.length]]);
  let candidate=0;
  for(const size of sizes)for(let attempt=0;attempt<32;attempt++){
    const i=++candidate,x=b.x+((ox+i*0.7548776662466927)%1)*b.width,y=b.y+((oy+i*0.5698402909980532)%1)*b.height;
    if(!tree.testPoint({x,y}))continue;
    const radius=edgeInset*grid/100;
    // Keep only roots inside the requested inset; bodies and smoke may extend beyond it.
    if(edges.some(([a,b])=>{
      if(x<Math.min(a.x,b.x)-radius||x>Math.max(a.x,b.x)+radius||y<Math.min(a.y,b.y)-radius||y>Math.max(a.y,b.y)+radius)return false;
      const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
      return (x-a.x-t*dx)**2+(y-a.y-t*dy)**2<radius*radius;
    }))continue;
    points.push({x,y,size,angle:random()*Math.PI*2,
      variant:Math.floor(random()*8),phase:random()*Math.PI*2,rate:[0.75,1,1.25][Math.floor(random()*3)],
      mirror:((Math.imul(seed^Math.imul(points.length+1,0x9e3779b9),0x85ebca6b)>>>16)&1)?-1:1});
    break;
  }
  return points;
}
/** Fixed quads for sprite-frame playback and ground smoke. */
export function blackTentacleGeometry(points){
  const positions=[],centers=[],locals=[],phases=[],rates=[],variants=[],sizes=[],mirrors=[],indices=[];
  for(const [i,p]of points.entries()){
    const c=Math.cos(p.angle),s=Math.sin(p.angle),frameScale=TENTACLE_FRAME_SCALE*(p.variant===2?LONG_TENTACLE_FRAME_SCALE:1);
    for(const [u,v]of [[0,0],[1,0],[1,1],[0,1]]){
      const x=u-.5,y=v-.5;
      positions.push(p.x+(x*c-y*s)*p.size*frameScale,p.y+(x*s+y*c)*p.size*frameScale);
      centers.push(p.x,p.y);locals.push(u,v);phases.push(p.phase);rates.push(p.rate);variants.push(p.variant);sizes.push(p.size);mirrors.push(p.mirror);
    }
    indices.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  }
  return {positions:new Float32Array(positions),centers:new Float32Array(centers),locals:new Float32Array(locals),
    phases:new Float32Array(phases),rates:new Float32Array(rates),variants:new Float32Array(variants),sizes:new Float32Array(sizes),mirrors:new Float32Array(mirrors),indices:new Uint16Array(indices)};
}
