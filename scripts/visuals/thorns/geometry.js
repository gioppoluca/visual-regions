/** Stable random stream, local to one behavior; never changes global Math.random. */
function randomStream(seed) {
  let state=seed>>>0;
  return ()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
export function scatterThorns(tree,gridSize,{density,minSize,maxSize,seed,atlasRows}) {
  // A uniform size range has E[size²]=(min²+min*max+max²)/3.
  // Compensate by footprint area: halving both sizes needs four times as many groups.
  const meanArea=(minSize*minSize+minSize*maxSize+maxSize*maxSize)/3*(gridSize/100)**2;
  const count=density>0&&tree.area>0?Math.min(1024,Math.max(1,Math.round(tree.area*density/meanArea))):0;
  const random=randomStream(seed),offsetX=random(),offsetY=random(),bounds=tree.bounds,patches=[];
  // A shifted R2 sequence spreads candidates evenly, without a visible rectangular grid.
  for(let i=0;i<count*32&&patches.length<count;i++) {
    const x=bounds.x+((offsetX+(i+1)*0.7548776662466927)%1)*bounds.width;
    const y=bounds.y+((offsetY+(i+1)*0.5698402909980532)%1)*bounds.height;
    if(!tree.testPoint({x,y}))continue;
    patches.push({x,y,size:(minSize+random()*(maxSize-minSize))*gridSize/100,
      angle:random()*Math.PI*2,variant:Math.floor(random()*4*atlasRows)});
  }
  // Similar-size triples get one group per color, shuffled independently of placement.
  const paletteRandom=randomStream(seed^0x9e3779b9);
  const sorted=patches.map((p,i)=>i).sort((a,b)=>patches[a].size-patches[b].size);
  for(let i=0;i<sorted.length;i+=3) {
    const colors=[0,1,2];
    for(let j=2;j>0;j--){const k=Math.floor(paletteRandom()*(j+1));[colors[j],colors[k]]=[colors[k],colors[j]];}
    for(let j=0;j<3&&i+j<sorted.length;j++)patches[sorted[i+j]].colorIndex=colors[j];
  }
  return patches;
}
export function buildThornGeometry(patches,rows) {
  const positions=[],uvs=[],axes=[],colorIndices=[],locals=[],phases=[],indices=[];
  for(const [i,p]of patches.entries()) {
    const c=Math.cos(p.angle),s=Math.sin(p.angle),h=p.size/2;
    for(const [x,y]of [[-h,-h],[h,-h],[h,h],[-h,h]]){positions.push(p.x+x*c-y*s,p.y+x*s+y*c);axes.push(c,s);colorIndices.push(p.colorIndex);locals.push(x/h,y/h);phases.push(p.angle+p.variant*2.399963229728653);}
    const x=p.variant%4,y=Math.floor(p.variant/4);
    uvs.push(x/4,y/rows,(x+1)/4,y/rows,(x+1)/4,(y+1)/rows,x/4,(y+1)/rows);
    indices.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  }
  return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),axes:new Float32Array(axes),colorIndices:new Float32Array(colorIndices),locals:new Float32Array(locals),phases:new Float32Array(phases),indices:new Uint16Array(indices)};
}
