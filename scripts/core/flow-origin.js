/** Strict interior: native containment plus a small exclusion of every contour. */
export function isFlowOriginInside(tree,p) {
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!tree?.testPoint(p))return false;
  for(const node of tree){const path=node.path;if(!path?.length)continue;for(let i=0;i<path.length;i++){
    const a=path[i],b=path[(i+1)%path.length],dx=b.x-a.x,dy=b.y-a.y,length2=dx*dx+dy*dy;
    const t=length2?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/length2)):0;
    if((p.x-a.x-t*dx)**2+(p.y-a.y-t*dy)**2<=0.0001)return false;
  }}
  return true;
}
