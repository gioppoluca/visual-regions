/** Stable distance-along-channel / signed-cross-channel coordinates, in grid squares. */
export function createMaterialCoordinates(field) {
  const {nodes,owner,costs,mask,gridSize,width,height}=field;
  const longitudinal=new Float64Array(mask.length),transverse=new Float64Array(mask.length);
  let minS=Infinity,maxS=-Infinity,minT=Infinity,maxT=-Infinity;
  for(let i=0;i<mask.length;i++) {
    if(!mask[i]||owner[i]<0)continue;
    const index=owner[i],node=nodes[index],p=field.point(i);
    let best=Infinity,s=costs[index],t=0;
    for(const next of node.edges) {
      const a=costs[index]<=costs[next]?node:nodes[next],b=a===node?nodes[next]:node;
      const start=a===node?index:next,end=a===node?next:index;
      const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
      if(!length)continue;
      let fraction=((p.x-a.x)*dx+(p.y-a.y)*dy)/(length*length);
      if(a.edges.length!==1)fraction=Math.max(0,fraction);
      if(b.edges.length!==1)fraction=Math.min(1,fraction);
      const px=p.x-a.x-dx*fraction,py=p.y-a.y-dy*fraction,d=px*px+py*py;
      if(d<best) {
        best=d;s=costs[start]+(costs[end]-costs[start])*fraction;
        t=(dx*py-dy*px)/length;
      }
    }
    longitudinal[i]=s/gridSize;transverse[i]=t/gridSize;
    minS=Math.min(minS,longitudinal[i]);maxS=Math.max(maxS,longitudinal[i]);
    minT=Math.min(minT,transverse[i]);maxT=Math.max(maxT,transverse[i]);
  }
  if(!Number.isFinite(minS)){minS=minT=0;maxS=maxT=1;}
  const bounds=[minS,minT,Math.max(0.001,maxS-minS),Math.max(0.001,maxT-minT)];
  const data=new Uint8Array(mask.length*4);
  const encode=(i,s,t)=>{
    const a=Math.round(Math.max(0,Math.min(1,(s-minS)/bounds[2]))*65535);
    const b=Math.round(Math.max(0,Math.min(1,(t-minT)/bounds[3]))*65535);
    data[i*4]=a>>8;data[i*4+1]=a&255;data[i*4+2]=b>>8;data[i*4+3]=b&255;
  };
  for(let i=0;i<mask.length;i++)if(mask[i])encode(i,longitudinal[i],transverse[i]);
  // One-texel padding prevents bilinear sampling from pulling UVs toward zero at banks.
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const i=y*width+x;if(mask[i])continue;
    let nearest=-1,best=Infinity;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
      if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue;
      const j=(y+dy)*width+x+dx,d=dx*dx+dy*dy;
      if(mask[j]&&d<best){nearest=j;best=d;}
    }
    if(nearest>=0)encode(i,longitudinal[nearest],transverse[nearest]);
  }
  return {data,bounds,longitudinal,transverse};
}
