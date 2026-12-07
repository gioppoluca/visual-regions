function randomStream(seed) {
  let state=seed>>>0;
  return ()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
function noise(x,y,seed){
  const hash=(x,y)=>{let t=Math.imul(x,73856093)^Math.imul(y,19349663)^seed;t=Math.imul(t^(t>>>16),0x45d9f3b);return ((t^(t>>>16))>>>0)/4294967296;};
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;
}
export function colonyWeight(x,y,scale,seed,continuity){
  const n=noise(x/scale,y/scale,seed)*0.75+noise(x/scale*2+13,y/scale*2-7,seed^0x9e3779b9)*0.25;
  const t=Math.max(0,Math.min(1,(n-0.42)/0.28));
  return continuity+(1-continuity)*t*t*(3-2*t);
}
export function scatterMoss(tree,gridSize,d) {
  const meanArea=(d.minSize*d.minSize+d.minSize*d.maxSize+d.maxSize*d.maxSize)/3*(gridSize/100)**2;
  const count=d.density>0&&tree.area>0?Math.min(1024,Math.max(1,Math.round(tree.area*d.density/meanArea))):0;
  const random=randomStream(d.seed),ox=random(),oy=random(),b=tree.bounds,patches=[];
  for(let i=0;i<count*32&&patches.length<count;i++){
    const x=b.x+((ox+(i+1)*0.7548776662466927)%1)*b.width,y=b.y+((oy+(i+1)*0.5698402909980532)%1)*b.height;
    if(!tree.testPoint({x,y})||random()>colonyWeight(x,y,Math.sqrt(meanArea)*2,d.seed,d.continuity))continue;
    patches.push({x,y,size:(d.minSize+random()*(d.maxSize-d.minSize))*gridSize/100,
      angle:random()*Math.PI*2,variant:Math.floor(random()*4*d.atlasRows)});
  }
  return patches;
}
export function buildMossGeometry(patches,rows) {
  const positions=[],uvs=[],axes=[],locals=[],origins=[],indices=[];
  for(const [i,p]of patches.entries()){
    const c=Math.cos(p.angle),s=Math.sin(p.angle),h=p.size/2,x=p.variant%4/4,y=Math.floor(p.variant/4)/rows;
    for(const [u,v]of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(p.x+((u*2-1)*c-(v*2-1)*s)*h,p.y+((u*2-1)*s+(v*2-1)*c)*h);
      uvs.push(x+u/4,y+v/rows);axes.push(c,s);locals.push(u*2-1,v*2-1);origins.push(x,y);
    }
    indices.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  }
  return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),axes:new Float32Array(axes),
    locals:new Float32Array(locals),origins:new Float32Array(origins),indices:new Uint16Array(indices)};
}
