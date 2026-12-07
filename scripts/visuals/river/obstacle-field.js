/** Nearest hole-edge distance and outward normal, aligned with the flow raster. */
export function buildRiverObstacles(geometry) {
  const holes=Array.from(geometry.tree).filter(node=>node.isHole&&node.path?.length>=3).map(node=>{
    const path=node.path,xs=path.map(p=>p.x),ys=path.map(p=>p.y);
    const area=path.reduce((sum,a,i)=>{const b=path[(i+1)%path.length];return sum+a.x*b.y-b.x*a.y;},0);
    return {path,sign:area>=0?1:-1,minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)};
  });
  if(!holes.length)return null;
  const range=geometry.gridSize*2,data=new Uint8Array(geometry.width*geometry.height*4);
  for(let i=0;i<geometry.width*geometry.height;i++){
    const p=geometry.point(i);let best=range*range,nx=1,ny=0,found=false;
    for(const hole of holes){
      if(p.x<hole.minX-range||p.x>hole.maxX+range||p.y<hole.minY-range||p.y>hole.maxY+range)continue;
      for(let j=0;j<hole.path.length;j++){
        const a=hole.path[j],b=hole.path[(j+1)%hole.path.length],dx=b.x-a.x,dy=b.y-a.y,length2=dx*dx+dy*dy;
        if(!length2)continue;
        const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/length2));
        const vx=p.x-a.x-t*dx,vy=p.y-a.y-t*dy,d2=vx*vx+vy*vy;
        if(d2>=best)continue;best=d2;found=true;
        const length=Math.sqrt(d2);
        if(length>0.0001){
          const sign=(vx*dy-vy*dx)*hole.sign>=0?1:-1;nx=vx/length*sign;ny=vy/length*sign;
        }else{const edgeLength=Math.sqrt(length2);nx=dy/edgeLength*hole.sign;ny=-dx/edgeLength*hole.sign;}
      }
    }
    data[i*4]=Math.round(Math.sqrt(best)/range*255);
    data[i*4+1]=Math.round((nx*0.5+0.5)*255);data[i*4+2]=Math.round((ny*0.5+0.5)*255);data[i*4+3]=found?255:0;
  }
  return {data,width:geometry.width,height:geometry.height,range};
}
