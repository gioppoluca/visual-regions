/** Boundary arclength includes outer contours and hole contours, in scene pixels. */
export function measurePerimeter(tree) {
  const segments = [];
  let length = 0;
  for (const node of tree) {
    const path = node.path;
    if (!path || path.length < 2) continue;
    for (let i = 0; i < path.length; i++) {
      const a = path[i], b = path[(i + 1) % path.length];
      const size = Math.hypot(b.x - a.x, b.y - a.y);
      if (!size) continue;
      segments.push({a, b, start: length, length: size});
      length += size;
    }
  }
  return {segments, length};
}

/** Even arclength slots with bounded jitter avoid clumps and large random gaps. */
export function scatterPerimeter(boundary, count, random = Math.random) {
  if (!boundary.length || !count) return [];
  return Array.from({length: count}, (_, i) => {
    const distance = (i + 0.2 + random() * 0.6) * boundary.length / count;
    const segment = boundary.segments.find(s => distance < s.start + s.length) ?? boundary.segments.at(-1);
    const t = (distance - segment.start) / segment.length;
    return {x: segment.a.x + (segment.b.x - segment.a.x) * t,
      y: segment.a.y + (segment.b.y - segment.a.y) * t,
      angle: Math.atan2(segment.b.y - segment.a.y, segment.b.x - segment.a.x)};
  });
}

/** Choose the water side without relying on polygon winding, including hole edges. */
export function insetPerimeterPoint(tree,point,inset) {
  const nx=-Math.sin(point.angle),ny=Math.cos(point.angle);
  for (const distance of [inset,inset*0.5,1]) for (const side of [1,-1]) {
    const candidate={x:point.x+nx*distance*side,y:point.y+ny*distance*side};
    if (tree.testPoint(candidate)) return {...candidate,angle:point.angle+(side<0?Math.PI:0)};
  }
  return null;
}
