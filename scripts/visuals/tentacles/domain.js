export const TENTACLE_QUALITY={low:{size:256,particles:2048},balanced:{size:384,particles:8192},high:{size:512,particles:16384}};
export function randomStream(seed){let state=seed>>>0;return()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
/** Conservative cells: every cell touched by a contour is excluded, even for sub-cell holes. */
export function buildTentacleDomain(tree,gridSize,quality){
 const b=tree.bounds,cell=Math.max(1,Math.max(b.width,b.height)/(TENTACLE_QUALITY[quality].size-2)),width=Math.max(3,Math.ceil(b.width/cell)+2),height=Math.max(3,Math.ceil(b.height/cell)+2);
 const bounds={x:b.x-cell,y:b.y-cell,width:width*cell,height:height*cell},mask=new Uint8Array(width*height),distance=new Float32Array(mask.length),data=new Uint8Array(mask.length*4);
 const point=(x,y)=>({x:bounds.x+(x+.5)*cell,y:bounds.y+(y+.5)*cell});
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)mask[y*width+x]=tree.testPoint(point(x,y))?1:0;
 const block=(x,y)=>{if(x>=0&&y>=0&&x<width&&y<height)mask[y*width+x]=0;};
 for(const node of tree)for(let i=0;i<node.path.length;i++){
  const a=node.path[i],b=node.path[(i+1)%node.path.length],x0=(a.x-bounds.x)/cell,y0=(a.y-bounds.y)/cell,dx=(b.x-a.x)/cell,dy=(b.y-a.y)/cell;
  // Crossings partition the segment into cell-contained intervals. Mark both sides of grid lines.
  const cuts=[0,1];for(let x=Math.ceil(Math.min(x0,x0+dx));x<=Math.floor(Math.max(x0,x0+dx));x++)if(dx){const t=(x-x0)/dx;if(t>0&&t<1)cuts.push(t);}
  for(let y=Math.ceil(Math.min(y0,y0+dy));y<=Math.floor(Math.max(y0,y0+dy));y++)if(dy){const t=(y-y0)/dy;if(t>0&&t<1)cuts.push(t);}cuts.sort((a,b)=>a-b);
  for(let j=0;j<cuts.length;j++)for(const t of j?[cuts[j],(cuts[j-1]+cuts[j])*.5]:[cuts[j]]){
   const x=x0+t*dx,y=y0+t*dy;for(const ox of [-1e-7,1e-7])for(const oy of [-1e-7,1e-7])block(Math.floor(x+ox),Math.floor(y+oy));
  }
 }
 for(let i=0;i<mask.length;i++)distance[i]=mask[i]?Math.max(width,height):0;
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const i=y*width+x;if(mask[i])distance[i]=Math.min(distance[i],distance[i-1]+1,distance[i-width]+1,distance[i-width-1]+Math.SQRT2,distance[i-width+1]+Math.SQRT2);}
 for(let y=height-2;y>0;y--)for(let x=width-2;x>0;x--){const i=y*width+x;if(mask[i])distance[i]=Math.min(distance[i],distance[i+1]+1,distance[i+width]+1,distance[i+width+1]+Math.SQRT2,distance[i+width-1]+Math.SQRT2,distance[i+width+1]+Math.SQRT2);}
 const cells=[];
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x;if(!mask[i])continue;cells.push(i);const nx=distance[i+1]-distance[i-1],ny=distance[i+width]-distance[i-width],length=Math.hypot(nx,ny)||1;
  data.set([255,Math.round((nx/length*.5+.5)*255),Math.round((ny/length*.5+.5)*255),Math.round(Math.min(Math.max(0,distance[i]-1),64)/64*255)],i*4);
 }
 return {bounds,width,height,cell,mask,distance,data,cells,gridSize};
}
export function seedTentacleAgents(domain,tree,d){
 const count=d.density>0&&domain.cells.length?Math.min(TENTACLE_QUALITY[d.quality].particles,Math.max(1,Math.round(tree.area/domain.gridSize**2*d.density))):0,side=Math.max(1,Math.ceil(Math.sqrt(count))),data=new Float32Array(side*side*4),random=randomStream(d.seed),offset=random();
 for(let id=0;id<count;id++){
  const index=domain.cells[Math.floor(((offset+(id+1)*.618033988749895)%1)*domain.cells.length)],x=index%domain.width,y=Math.floor(index/domain.width),angle=random()*Math.PI*2;
  data.set([(x+.25+random()*.5)/domain.width,(y+.25+random()*.5)/domain.height,Math.cos(angle),Math.sin(angle)],id*4);
 }
 return {count,side,data};
}
