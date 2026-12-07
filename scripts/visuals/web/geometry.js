function randomStream(seed) {
  let state=seed>>>0;
  return ()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
/** Footprint-compensated coverage; both layers reject holes by center only. */
export function scatterWebs(tree,gridSize,d,layer) {
  const meanArea=(d.minSize*d.minSize+d.minSize*d.maxSize+d.maxSize*d.maxSize)/3*(gridSize/100)**2;
  const opacity=layer?d.upperOpacity:d.lowerOpacity;
  const count=d.density>0&&opacity>0&&tree.area>0?Math.min(512,Math.max(1,Math.round(tree.area*d.density*0.5/meanArea))):0;
  const random=randomStream(d.seed^(layer?0x9e3779b9:0)),ox=random(),oy=random(),b=tree.bounds,patches=[];
  for(let i=0;i<count*32&&patches.length<count;i++) {
    const x=b.x+((ox+(i+1)*0.7548776662466927)%1)*b.width,y=b.y+((oy+(i+1)*0.5698402909980532)%1)*b.height;
    if(!tree.testPoint({x,y}))continue;
    patches.push({x,y,size:(d.minSize+random()*(d.maxSize-d.minSize))*gridSize/100,
      angle:random()*Math.PI*2,variant:Math.floor(random()*4*d.atlasRows),phase:random()*Math.PI*2});
  }
  return patches;
}
export function buildWebGeometry(patches) {
  const positions=[],locals=[],variants=[],phases=[],indices=[];
  for(const [i,p]of patches.entries()) {
    const c=Math.cos(p.angle),s=Math.sin(p.angle),h=p.size/2;
    for(const [x,y]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      positions.push(p.x+(x*c-y*s)*h,p.y+(x*s+y*c)*h);locals.push(x,y);variants.push(p.variant);phases.push(p.phase);
    }
    indices.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  }
  return {positions:new Float32Array(positions),locals:new Float32Array(locals),
    variants:new Float32Array(variants),phases:new Float32Array(phases),indices:new Uint16Array(indices)};
}
