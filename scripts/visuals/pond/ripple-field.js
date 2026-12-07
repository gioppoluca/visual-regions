import { measurePerimeter } from "../../core/perimeter-scatter.js";

/** Area centroid; if it lies in a hole/exterior, use the largest triangle's interior. */
export function findPondCenter(tree) {
  const {vertices,indices} = tree.triangulation;
  let area = 0, x = 0, y = 0, largest = 0, interior = null;
  for (let i=0;i<indices.length;i+=3) {
    const a=indices[i]*2,b=indices[i+1]*2,c=indices[i+2]*2;
    const weight=Math.abs((vertices[b]-vertices[a])*(vertices[c+1]-vertices[a+1])
      -(vertices[c]-vertices[a])*(vertices[b+1]-vertices[a+1]));
    const point={x:(vertices[a]+vertices[b]+vertices[c])/3,y:(vertices[a+1]+vertices[b+1]+vertices[c+1])/3};
    area+=weight;x+=point.x*weight;y+=point.y*weight;
    if (weight>largest) {largest=weight;interior=point;}
  }
  if (!area) return {x:tree.bounds.x,y:tree.bounds.y};
  const center={x:x/area,y:y/area};
  return tree.testPoint(center,-0.01) ? center : interior;
}

/** Normalized center-to-boundary coordinate: 0 at center, 1 at every contour. */
export function pondProgress(point,center,segments) {
  let edgeSquared=Infinity;
  for (const {a,b} of segments) {
    const dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy)));
    edgeSquared=Math.min(edgeSquared,(point.x-a.x-t*dx)**2+(point.y-a.y-t*dy)**2);
  }
  const radial=Math.hypot(point.x-center.x,point.y-center.y);
  return radial/(radial+Math.sqrt(edgeSquared)) || 0;
}

/** Small linear-sampled data texture; rebuilt with geometry, never per animation frame. */
export function buildRippleField(tree, resolution=128) {
  const bounds=tree.bounds, center=findPondCenter(tree);
  const span=Math.max(bounds.width,bounds.height,1);
  const width=Math.max(1,Math.round(resolution*bounds.width/span));
  const height=Math.max(1,Math.round(resolution*bounds.height/span));
  const data=new Uint8Array(width*height*4);
  const {segments}=measurePerimeter(tree);
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const point={x:bounds.x+(x+0.5)*bounds.width/width,y:bounds.y+(y+0.5)*bounds.height/height};
    const value=Math.round(255*pondProgress(point,center,segments));
    const i=(y*width+x)*4;
    data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
  }
  return {data,width,height,center,bounds:[bounds.x,bounds.y,Math.max(bounds.width,1),Math.max(bounds.height,1)]};
}
