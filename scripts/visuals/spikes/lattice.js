export const MAX_SPIKES=4096;
const mix=value=>{value=Math.imul(value^(value>>>16),0x45d9f3b);value=Math.imul(value^(value>>>16),0x45d9f3b);return (value^(value>>>16))>>>0;};
/** A scene-anchored triangular lattice; only centers are tested against the Region. */
export function placeSpikes(tree,gridSize,{spacing,size,seed,atlasRows}) {
  const b=tree.bounds,points=[];let step=spacing*gridSize;
  if(!(b.width>0&&b.height>0&&step>0))return {points,spacing:step};
  const range=()=>{
    const dy=step*Math.sqrt(3)/2;
    return {dy,left:Math.floor(b.x/step)-1,right:Math.ceil((b.x+b.width)/step),
      top:Math.floor(b.y/dy)-1,bottom:Math.ceil((b.y+b.height)/dy)};
  };
  // Increase spacing uniformly rather than truncate the pattern at a corner.
  let r=range(),count=()=>((r.right-r.left+1)*(r.bottom-r.top+1));
  while(count()>MAX_SPIKES){step*=Math.max(1.05,Math.sqrt(count()/MAX_SPIKES));r=range();}
  for(let row=r.top;row<=r.bottom;row++)for(let col=r.left;col<=r.right;col++) {
    const x=(col+0.5+(Math.abs(row%2)?0.5:0))*step,y=(row+0.5)*r.dy;
    if(x<b.x||x>b.x+b.width||y<b.y||y>b.y+b.height||!tree.testPoint({x,y}))continue;
    const hash=mix(Math.imul(row,73856093)^Math.imul(col,19349663)^seed);
    points.push({x,y,size:size*gridSize/100,variant:hash%(2*atlasRows),phase:mix(hash^0x9e3779b9)/4294967296});
  }
  return {points,spacing:step};
}

export function buildSpikeGeometry(points) {
  const positions=new Float32Array(points.length*8),locals=new Float32Array(points.length*8),
    variants=new Float32Array(points.length*4),phases=new Float32Array(points.length*4),
    indices=new Uint16Array(points.length*6);
  points.forEach((p,i)=>{
    const h=p.size/2;
    positions.set([p.x-h,p.y-h,p.x+h,p.y-h,p.x+h,p.y+h,p.x-h,p.y+h],i*8);
    locals.set([0,0,1,0,1,1,0,1],i*8);variants.fill(p.variant,i*4,i*4+4);phases.fill(p.phase,i*4,i*4+4);
    indices.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);
  });
  return {positions,locals,variants,phases,indices};
}
