const SCALE=100;

/** Erode the complete filled shape, so concavities, holes and split paths stay valid. */
export function insetRunePaths(tree,inset,{includeHoles=false,corners="round",radius=0}={}) {
  const paths=[];
  for(const node of tree) {
    if(!node.path||node.path.length<3)continue;
    const path=node.path.map(p=>({X:Math.round(p.x*SCALE),Y:Math.round(p.y*SCALE)}));
    if(ClipperLib.Clipper.Orientation(path)===node.isHole)path.reverse();
    paths.push(path);
  }
  const offset=new ClipperLib.ClipperOffset(2,0.25*SCALE),solution=[];
  offset.AddPaths(paths,ClipperLib.JoinType.jtMiter,ClipperLib.EndType.etClosedPolygon);
  offset.Execute(solution,-inset*SCALE);
  return solution.filter(path=>includeHoles||ClipperLib.Clipper.Orientation(path)).map(path=>{
    const points=path.map(p=>({x:p.X/SCALE,y:p.Y/SCALE}));
    return corners==="round"?roundCorners(points,radius):points;
  });
}

/** Quadratic fillets, with trim bounded by both neighboring segment lengths. */
export function roundCorners(path,radius) {
  if(radius<=0)return path;
  const result=[];
  for(let i=0;i<path.length;i++) {
    const a=path[(i+path.length-1)%path.length],b=path[i],c=path[(i+1)%path.length];
    const ab=Math.hypot(a.x-b.x,a.y-b.y),cb=Math.hypot(c.x-b.x,c.y-b.y);
    if(!ab||!cb)continue;
    const trim=Math.min(radius,ab*0.45,cb*0.45);
    const start={x:b.x+(a.x-b.x)*trim/ab,y:b.y+(a.y-b.y)*trim/ab};
    const end={x:b.x+(c.x-b.x)*trim/cb,y:b.y+(c.y-b.y)*trim/cb};
    const steps=Math.max(2,Math.min(16,Math.ceil(trim/3)));
    for(let j=0;j<=steps;j++) {
      const t=j/steps,s=1-t;
      result.push({x:s*s*start.x+2*s*t*b.x+t*t*end.x,y:s*s*start.y+2*s*t*b.y+t*t*end.y});
    }
  }
  return result;
}
export function measureRunePath(path) {
  const segments=[];let length=0;
  for(let i=0;i<path.length;i++) {
    const a=path[i],b=path[(i+1)%path.length],size=Math.hypot(b.x-a.x,b.y-a.y);
    if(!size)continue;
    segments.push({a,b,start:length,length:size,angle:Math.atan2(b.y-a.y,b.x-a.x)});length+=size;
  }
  return {segments,length};
}
export function sampleRunePath(path,distance) {
  distance=((distance%path.length)+path.length)%path.length;
  let lo=0,hi=path.segments.length-1;
  while(lo<hi){const mid=(lo+hi)>>1,s=path.segments[mid];if(distance<s.start+s.length)hi=mid;else lo=mid+1;}
  const s=path.segments[lo],t=(distance-s.start)/s.length;
  return {x:s.a.x+(s.b.x-s.a.x)*t,y:s.a.y+(s.b.y-s.a.y)*t,angle:s.angle};
}

/** Reject overlapping glyph rectangles, especially around bends and narrow channels. */
export function overlaps(a,b) {
  if(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom)return false;
  for(const q of [a.quad,b.quad])for(let i=0;i<4;i++) {
    const p=q[i],next=q[(i+1)%4],nx=next.y-p.y,ny=p.x-next.x;
    const av=a.quad.map(v=>v.x*nx+v.y*ny),bv=b.quad.map(v=>v.x*nx+v.y*ny);
    if(Math.max(...av)<=Math.min(...bv)||Math.max(...bv)<=Math.min(...av))return false;
  }
  return true;
}

/** Stable decorative sequence; no text shaping or language translation is implied. */
export function layoutRunes(tree,paths,font,size,spacing,sharp=false,limit=2048,travel=0) {
  const positions=[],uvs=[],progress=[],indices=[],occupied=new Map();
  const glyphs=font.glyphs,a=font.data.atlas;
  const width=Math.max(...glyphs.map(g=>Math.max(g.advance,g.planeBounds.right-g.planeBounds.left)))*size;
  const pitch=width+spacing;
  const cell=Math.max(width,...glyphs.map(g=>(g.planeBounds.top-g.planeBounds.bottom)*size),1);
  let count=0;
  for(const points of paths) {
    const path=points.segments?points:measureRunePath(points),slots=Math.floor(path.length/pitch);
    if(!slots)continue;
    const step=path.length/slots;
    for(let i=0;i<slots&&count<limit;i++) {
      const glyph=glyphs[i%glyphs.length],b=glyph.planeBounds,at=glyph.atlasBounds;
      const distance=(((i+0.5)*step+travel)%path.length+path.length)%path.length,p=sampleRunePath(path,distance);
      const halfWidth=(b.right-b.left)*size/2,halfHeight=(b.top-b.bottom)*size/2;
      if(sharp) {
        // Leave a gap rather than rotating a wide glyph across a sharp corner.
        const left=sampleRunePath(path,distance-halfWidth),right=sampleRunePath(path,distance+halfWidth);
        if(Math.cos(left.angle-right.angle)<0.85)continue;
      }
      const cs=Math.cos(p.angle),sn=Math.sin(p.angle);
      const quad=[[-halfWidth,-halfHeight],[halfWidth,-halfHeight],[halfWidth,halfHeight],[-halfWidth,halfHeight]]
        .map(([x,y])=>({x:p.x+x*cs-y*sn,y:p.y+x*sn+y*cs}));
      if(!tree.testPoint(p)||quad.some(q=>!tree.testPoint(q)))continue;
      const bounds={quad,left:Math.min(...quad.map(p=>p.x)),right:Math.max(...quad.map(p=>p.x)),
        top:Math.min(...quad.map(p=>p.y)),bottom:Math.max(...quad.map(p=>p.y))};
      const keys=[];
      for(let x=Math.floor(bounds.left/cell);x<=Math.floor(bounds.right/cell);x++)
        for(let y=Math.floor(bounds.top/cell);y<=Math.floor(bounds.bottom/cell);y++)keys.push(`${x},${y}`);
      if(keys.some(key=>occupied.get(key)?.some(other=>overlaps(bounds,other))))continue;
      for(const key of keys){if(!occupied.has(key))occupied.set(key,[]);occupied.get(key).push(bounds);}
      const base=count*4;
      for(const q of quad)positions.push(q.x,q.y);
      const l=at.left/a.width,r=at.right/a.width,t=1-at.top/a.height,bot=1-at.bottom/a.height;
      uvs.push(l,t,r,t,r,bot,l,bot);progress.push(...Array(4).fill(distance/path.length));
      indices.push(base,base+1,base+2,base,base+2,base+3);count++;
    }
  }
  return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),progress:new Float32Array(progress),indices:new Uint16Array(indices),count};
}
