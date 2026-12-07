/** Stable distance-along-channel / signed-cross-channel coordinates, in grid squares. */
export function straightFlowFrame(field) {
  const root=field.nodes[field.roots[0]],v=field.vectors[field.roots[0]];
  const length=v?Math.hypot(v.x,v.y):0;
  return {origin:root?[root.x/field.gridSize,root.y/field.gridSize]:[0,0],
    axis:length>0.001?[v.x/length,v.y/length]:[1,0]};
}

export function createMaterialCoordinates(field) {
  const {nodes,owner,costs,mask,gridSize,width,height}=field;
  let longitudinal=new Float64Array(mask.length),transverse=new Float64Array(mask.length);
  let minS=Infinity,maxS=-Infinity,minT=Infinity,maxT=-Infinity;
  const frame=straightFlowFrame(field);
  for(let i=0;i<mask.length;i++) {
    if(!mask[i]||owner[i]<0)continue;
    const index=owner[i],p=field.point(i);
    let s=0,t=0,weight=0;
    if(!field.rectangle) {
      // Blend projections onto a short connected neighborhood, rather than switching
      // abruptly to the nearest segment whenever a raster owner changes.
      const nearby=[index],seen=new Set(nearby),edges=[];
      for(let j=0;j<nearby.length;j++) {
        const current=nearby[j];
        for(const next of nodes[current].edges) {
          if(current<next)edges.push([current,next]);
          if(!seen.has(next)&&Math.abs(costs[next]-costs[index])<=field.cell*5) {seen.add(next);nearby.push(next);}
        }
      }
      const projections=[];
      let closest=Infinity;
      for(const [startIndex,endIndex] of edges) {
        const start=costs[startIndex]<=costs[endIndex]?startIndex:endIndex,end=start===startIndex?endIndex:startIndex;
        const a=nodes[start],b=nodes[end];
        const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
        if(!length)continue;
        let fraction=((p.x-a.x)*dx+(p.y-a.y)*dy)/(length*length);
        if(a.edges.length!==1)fraction=Math.max(0,fraction);
        if(b.edges.length!==1)fraction=Math.min(1,fraction);
        const px=p.x-a.x-dx*fraction,py=p.y-a.y-dy*fraction,d=px*px+py*py;
        projections.push({d,s:costs[start]+(costs[end]-costs[start])*fraction,t:(dx*py-dy*px)/length});
        closest=Math.min(closest,d);
      }
      const spread=field.cell*field.cell*2;
      for(const v of projections){const w=Math.exp(-(v.d-closest)/spread);s+=v.s*w;t+=v.t*w;weight+=w;}
      if(weight){s/=weight;t/=weight;}else{s=costs[index];}
    }
    if(field.rectangle) {
      const x=p.x/gridSize-frame.origin[0],y=p.y/gridSize-frame.origin[1];
      s=(x*frame.axis[0]+y*frame.axis[1])*gridSize;
      t=(y*frame.axis[0]-x*frame.axis[1])*gridSize;
    }
    longitudinal[i]=s/gridSize;transverse[i]=t/gridSize;
  }
  if(!field.rectangle) {
    // Screened smoothing removes owner seams within each interior component.
    // Attachment to the original coordinates prevents drift on repeated iterations.
    const targetS=longitudinal.slice(),targetT=transverse.slice();
    let nextS=longitudinal.slice(),nextT=transverse.slice();
    for(let pass=0;pass<24;pass++) {
      for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
        const i=y*width+x;if(!mask[i])continue;
        let s=targetS[i],t=targetT[i],weight=1;
        for(const j of [x?i-1:-1,x+1<width?i+1:-1,y?i-width:-1,y+1<height?i+width:-1]) {
          if(j<0||!mask[j])continue;
          s+=longitudinal[j]*8;t+=transverse[j]*8;weight+=8;
        }
        nextS[i]=s/weight;nextT[i]=t/weight;
      }
      [longitudinal,nextS]=[nextS,longitudinal];[transverse,nextT]=[nextT,transverse];
    }
  }
  for(let i=0;i<mask.length;i++)if(mask[i]) {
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
  // Two-texel padding supports the cubic reconstruction at region boundaries.
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const i=y*width+x;if(mask[i])continue;
    let nearest=-1,best=Infinity;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++) {
      if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue;
      const j=(y+dy)*width+x+dx,d=dx*dx+dy*dy;
      if(mask[j]&&d<best){nearest=j;best=d;}
    }
    if(nearest>=0)encode(i,longitudinal[nearest],transverse[nearest]);
  }
  return {data,bounds,longitudinal,transverse};
}
