/** Signed chamfer field, padded for exterior flame tips; holes suppress overflow. */
function contains(path,p){let hit=false;for(let i=0,j=path.length-1;i<path.length;j=i++){const a=path[i],b=path[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;}
function distanceTo(mask,width,height,target){
  const d=Float32Array.from(mask,v=>v===target?0:width+height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    if(x)d[i]=Math.min(d[i],d[i-1]+1);if(y){d[i]=Math.min(d[i],d[i-width]+1);if(x)d[i]=Math.min(d[i],d[i-width-1]+Math.SQRT2);if(x<width-1)d[i]=Math.min(d[i],d[i-width+1]+Math.SQRT2);}
  }
  for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){
    const i=y*width+x;
    if(x<width-1)d[i]=Math.min(d[i],d[i+1]+1);if(y<height-1){d[i]=Math.min(d[i],d[i+width]+1);if(x)d[i]=Math.min(d[i],d[i+width-1]+Math.SQRT2);if(x<width-1)d[i]=Math.min(d[i],d[i+width+1]+Math.SQRT2);}
  }
  return d;
}
export function buildFireBoundary(tree,gridSize){
  const b=tree.bounds,cell=Math.max(gridSize/8,Math.max(b.width,b.height)/254,1),pad=gridSize+cell*2;
  const width=Math.max(2,Math.ceil((b.width+pad*2)/cell)),height=Math.max(2,Math.ceil((b.height+pad*2)/cell));
  const bounds={x:b.x-pad,y:b.y-pad,width:width*cell,height:height*cell},range=Math.max(gridSize*6,cell*4);
  const mask=new Uint8Array(width*height),holeMask=new Uint8Array(mask.length),holes=[...tree].filter(n=>n.isHole&&n.path?.length).map(n=>n.path);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,p={x:bounds.x+(x+.5)*cell,y:bounds.y+(y+.5)*cell};
    mask[i]=tree.testPoint(p)?1:0;holeMask[i]=holes.some(path=>contains(path,p))?1:0;
  }
  const inside=distanceTo(mask,width,height,0),outside=distanceTo(mask,width,height,1),holeDistance=holes.length?distanceTo(holeMask,width,height,1):null;
  const distances=new Float32Array(mask.length),data=new Uint8Array(mask.length*4);
  for(let i=0;i<mask.length;i++){
    const distance=(mask[i]?Math.max(0,inside[i]-.5):-Math.max(0,outside[i]-.5))*cell;distances[i]=distance;
    const value=Math.round((Math.max(-1,Math.min(1,distance/range))*.5+.5)*65535);
    data[i*4]=value>>8;data[i*4+1]=value&255;
    const t=holeDistance?Math.max(0,Math.min(1,(holeDistance[i]-2)/3)):1;
    data[i*4+2]=Math.round((1-t*t*(3-2*t))*255);data[i*4+3]=255;
  }
  return {data,distances,width,height,bounds,range,cell};
}
export function fireDistance(field,p){
  const x=(p.x-field.bounds.x)/field.cell-.5,y=(p.y-field.bounds.y)/field.cell-.5,ix=Math.floor(x),iy=Math.floor(y);let value=0;
  for(let j=0;j<=1;j++)for(let i=0;i<=1;i++){
    const xx=Math.max(0,Math.min(field.width-1,ix+i)),yy=Math.max(0,Math.min(field.height-1,iy+j));
    value+=field.distances[yy*field.width+xx]*(i?x-ix:1-x+ix)*(j?y-iy:1-y+iy);
  }
  return value;
}
