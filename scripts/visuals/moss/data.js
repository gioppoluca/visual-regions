const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** Technical data from exact albedo pixels: RGB palette weights and cushion height. */
export function buildMossData(pixels,width,height,rows) {
  const mask=new Uint8Array(width*height*4),heightMap=new Uint8Array(mask.length),distance=new Float32Array(width*height);
  const cell=width/4,radius=Math.max(2,cell*0.08),diagonal=Math.SQRT2;
  for(let i=0;i<distance.length;i++)distance[i]=pixels[i*4+3]>25?Math.min(width,height):0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;if(!distance[i])continue;
    distance[i]=Math.min(distance[i],x?distance[i-1]+1:1,y?distance[i-width]+1:1,
      x&&y?distance[i-width-1]+diagonal:diagonal,y&&x+1<width?distance[i-width+1]+diagonal:diagonal);
  }
  for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){
    const i=y*width+x;if(!distance[i])continue;
    distance[i]=Math.min(distance[i],x+1<width?distance[i+1]+1:1,y+1<height?distance[i+width]+1:1,
      x+1<width&&y+1<height?distance[i+width+1]+diagonal:diagonal,x&&y+1<height?distance[i+width-1]+diagonal:diagonal);
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,j=i*4,r=pixels[j]/255,g=pixels[j+1]/255,b=pixels[j+2]/255,a=pixels[j+3]/255;
    const group=Math.min(2,Math.floor(Math.floor(y/cell)*3/rows));
    const living=smooth(-0.02,0.08,(g-r)/(g+r+0.001))*smooth(0.03,0.18,g-b);
    mask[j+group]=a>0.02?Math.round(living*255):0;mask[j+3]=255;
    const t=Math.min(distance[i]/radius,1),luma=r*0.2126+g*0.7152+b*0.0722;
    const value=Math.round(255*Math.sqrt(t*(2-t))*(0.6+0.4*luma));
    heightMap[j]=heightMap[j+1]=heightMap[j+2]=value;heightMap[j+3]=255;
  }
  return {mask,height:heightMap};
}
