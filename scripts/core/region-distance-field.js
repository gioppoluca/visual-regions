/** Bounded interior distance field; native geometry/masks provide exact clipping. */
export function buildRegionDistanceField(tree,gridSize) {
  const b=tree.bounds,cell=Math.max(gridSize/8,Math.max(b.width,b.height)/254,1);
  const width=Math.max(2,Math.ceil(b.width/cell)+2),height=Math.max(2,Math.ceil(b.height/cell)+2);
  const bounds={x:b.x-cell,y:b.y-cell,width:width*cell,height:height*cell};
  const mask=new Uint8Array(width*height),distance=new Float32Array(mask.length),range=gridSize*6;
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=y*width+x;
    mask[i]=tree.testPoint({x:bounds.x+(x+0.5)*cell,y:bounds.y+(y+0.5)*cell})?1:0;
    distance[i]=mask[i]?Math.max(width,height):0;
  }
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=y*width+x;if(mask[i])distance[i]=Math.min(distance[i],distance[i-1]+1,distance[i-width]+1,distance[i-width-1]+Math.SQRT2,distance[i-width+1]+Math.SQRT2);
  }
  for(let y=height-2;y>0;y--)for(let x=width-2;x>0;x--){
    const i=y*width+x;if(mask[i])distance[i]=Math.min(distance[i],distance[i+1]+1,distance[i+width]+1,distance[i+width+1]+Math.SQRT2,distance[i+width-1]+Math.SQRT2);
  }
  const data=new Uint8Array(mask.length*4);
  for(let i=0;i<mask.length;i++){
    const value=Math.round(Math.min(Math.max(0,distance[i]-1)*cell/range,1)*65535);
    data[i*4]=value>>8;data[i*4+1]=value&255;data[i*4+2]=mask[i]*255;data[i*4+3]=255;
  }
  return {data,width,height,bounds,range,cell};
}
