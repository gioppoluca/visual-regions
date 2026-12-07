/** Bounded raster skeleton and flow field, computed only when geometry/inlet changes. */
class Heap {
  items = [];
  push(id, cost) {
    const entry = {id, cost}, a = this.items;
    let i = a.length;
    a.push(entry);
    while (i && a[(i - 1) >> 1].cost > cost) { a[i] = a[(i - 1) >> 1]; i = (i - 1) >> 1; }
    a[i] = entry;
  }
  pop() {
    const a = this.items, result = a[0], last = a.pop();
    if (a.length) {
      let i = 0;
      while (i * 2 + 1 < a.length) {
        let child = i * 2 + 1;
        if (child + 1 < a.length && a[child + 1].cost < a[child].cost) child++;
        if (a[child].cost >= last.cost) break;
        a[i] = a[child]; i = child;
      }
      a[i] = last;
    }
    return result;
  }
  get length() { return this.items.length; }
}

function neighbors(id, width, height, mask) {
  const result = [], x = id % width, y = Math.floor(id / width);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if ((!dx && !dy) || x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
    const next = id + dx + dy * width;
    if (!mask[next]) continue;
    // Do not connect pixels through the corner of a hole or a separate component.
    if (dx && dy && (!mask[id + dx] || !mask[id + dy * width])) continue;
    result.push({id: next, length: dx && dy ? Math.SQRT2 : 1});
  }
  return result;
}

/** Distance-ordered topology-preserving thinning; preserves channel branches. */
function thin(mask, width, height, distance) {
  const pixels=mask.slice(),heap=new Heap(),queued=new Uint8Array(mask.length);
  const adjacent=i=>[i-width,i-width+1,i+1,i+width+1,i+width,i+width-1,i-1,i-width-1];
  const enqueue=i=>{
    const x=i%width,y=Math.floor(i/width);
    if(x<1||x>=width-1||y<1||y>=height-1||!pixels[i]||queued[i])return;
    const n=adjacent(i).reduce((sum,j)=>sum+pixels[j],0);
    heap.push(i,distance[i]+(8-n)*0.0001);queued[i]=1;
  };
  for(let i=0;i<pixels.length;i++)enqueue(i);
  while(heap.length){
    const {id}=heap.pop();queued[id]=0;
    if(!pixels[id])continue;
    const indices=adjacent(id),p=indices.map(i=>pixels[i]),n=p.reduce((a,b)=>a+b,0);
    if(n<=1||n===8)continue;
    let transitions=0;
    for(let j=0;j<8;j++)if(!p[j]&&p[(j+1)%8])transitions++;
    if(transitions!==1)continue;
    pixels[id]=0;
    for(const next of indices)enqueue(next);
  }
  return pixels;
}

function rectangleAxis(tree) {
  const paths = Array.from(tree).map(n => n.path).filter(p => p?.length);
  if (paths.length !== 1 || paths[0].length !== 4) return null;
  const p = paths[0];
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i+1)%4], c = p[(i+2)%4];
    const ux = b.x-a.x, uy = b.y-a.y, vx = c.x-b.x, vy = c.y-b.y;
    if (Math.abs(ux*vx+uy*vy) > 1e-6 * Math.max(1, Math.hypot(ux,uy)*Math.hypot(vx,vy))) return null;
  }
  const midpoint = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const ab = Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y), bc = Math.hypot(p[2].x-p[1].x,p[2].y-p[1].y);
  return {points:ab >= bc ? [midpoint(p[0],p[3]),midpoint(p[1],p[2])] : [midpoint(p[0],p[1]),midpoint(p[2],p[3])],radius:Math.min(ab,bc)/2};
}

export const FLOW_QUALITY = {
  standard:{resolution:256,samples:16},high:{resolution:512,samples:32},veryHigh:{resolution:768,samples:48}
};

export function buildFlowGeometry(tree, gridSize, resolution = 256, samples = 16) {
  const b = tree.bounds, cell = Math.max(gridSize / samples, Math.max(b.width,b.height) / resolution, 0.01);
  const width = Math.max(3,Math.ceil(b.width/cell)+2), height = Math.max(3,Math.ceil(b.height/cell)+2);
  const bounds = {x:b.x-cell,y:b.y-cell,width:width*cell,height:height*cell};
  const point = i => ({x:bounds.x+(i%width+0.5)*cell,y:bounds.y+(Math.floor(i/width)+0.5)*cell});
  const mask = new Uint8Array(width*height), distance = new Float64Array(mask.length).fill(Infinity), heap = new Heap();
  for (let i = 0; i < mask.length; i++) {
    mask[i] = tree.testPoint(point(i)) ? 1 : 0;
    if (!mask[i]) { distance[i] = 0; heap.push(i,0); }
  }
  // Distance to the raster boundary (8-neighbor chamfer metric, scene pixels).
  const all = new Uint8Array(mask.length).fill(1);
  while (heap.length) {
    const {id,cost} = heap.pop();
    if (cost !== distance[id]) continue;
    for (const n of neighbors(id,width,height,all)) {
      const next = cost+n.length*cell;
      if (next < distance[n.id]) { distance[n.id] = next; heap.push(n.id,next); }
    }
  }
  const nodes = [], axis = rectangleAxis(tree);
  if (axis) {
    const [a,b] = axis.points, count = Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/cell));
    for (let i = 0; i <= count; i++) nodes.push({x:a.x+(b.x-a.x)*i/count,y:a.y+(b.y-a.y)*i/count,radius:axis.radius,edges:[]});
    for (let i = 1; i < nodes.length; i++) { nodes[i-1].edges.push(i); nodes[i].edges.push(i-1); }
  } else {
    const skeleton = thin(mask,width,height,distance), indices = new Int32Array(mask.length).fill(-1);
    for (let i = 0; i < skeleton.length; i++) if (skeleton[i]) {
      indices[i] = nodes.length; nodes.push({...point(i),pixel:i,radius:distance[i],edges:[]});
    }
    for (const node of nodes) {
      const i = node.pixel, x = i % width, y = Math.floor(i/width);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x+dx<0 || x+dx>=width || y+dy<0 || y+dy>=height) continue;
        const next = i+dx+dy*width;
        if (indices[next]<0) continue;
        // Prefer cardinal connections over diagonal shortcuts on the skeleton.
        if (dx && dy && (skeleton[i+dx] || skeleton[i+dy*width])) continue;
        if (dx && dy && (!mask[i+dx] || !mask[i+dy*width])) continue;
        node.edges.push(indices[next]);
      }
    }
    // Remove short corner spurs, keeping real terminal channels and cycles.
    for (let pass = 0; pass < 3; pass++) for (let start = 0; start < nodes.length; start++) {
      if (nodes[start].removed || nodes[start].edges.length !== 1) continue;
      const path = [start]; let previous = start, current = nodes[start].edges[0], length = 0;
      while (true) {
        length += Math.hypot(nodes[current].x-nodes[previous].x,nodes[current].y-nodes[previous].y);
        if (nodes[current].edges.length !== 2) break;
        path.push(current);
        const next = nodes[current].edges.find(i => i !== previous);
        previous = current; current = next;
      }
      if (nodes[current].edges.length < 3 || length > Math.max(cell*3,distance[nodes[current].pixel]*1.5)) continue;
      for (const i of path) { nodes[i].removed = true; nodes[i].edges = []; }
      nodes[current].edges = nodes[current].edges.filter(i => !nodes[i].removed);
    }
    // Smooth geometry conservatively; do not cut outside narrow or concave channels.
    for (let pass = 0; pass < 4; pass++) {
      const positions = nodes.map(n => {
        if (n.removed || n.edges.length !== 2) return n;
        const a = nodes[n.edges[0]], b = nodes[n.edges[1]];
        const p = {x:n.x*0.5+(a.x+b.x)*0.25,y:n.y*0.5+(a.y+b.y)*0.25};
        return tree.testPoint(p) ? p : n;
      });
      nodes.forEach((n,i) => {n.x=positions[i].x;n.y=positions[i].y;});
    }
  }
  return {nodes,mask,distance,width,height,bounds,cell,gridSize,tree,point,rectangle:!!axis};
}

export function createFlowField(geometry, inlet = "auto", source = {x:0,y:0}, {interiorSource=false} = {}) {
  const {nodes,mask,distance,width,height,bounds,cell,gridSize} = geometry;
  const target = inlet === "custom" ? source : {
    x:inlet === "right" ? bounds.x+bounds.width : inlet === "top" || inlet === "bottom" ? bounds.x+bounds.width/2 : bounds.x,
    y:inlet === "bottom" ? bounds.y+bounds.height : inlet === "left" || inlet === "right" || inlet === "auto" ? bounds.y+bounds.height/2 : bounds.y
  };
  const costs = new Float64Array(nodes.length).fill(Infinity), roots = [], seen = new Set();
  for (let start = 0; start < nodes.length; start++) {
    if (nodes[start].removed || seen.has(start)) continue;
    const component = [start]; seen.add(start);
    for (let j = 0; j < component.length; j++) for (const next of nodes[component[j]].edges) if (!seen.has(next)) {seen.add(next);component.push(next);}
    const ends = component.filter(i => nodes[i].edges.length <= 1), candidates = interiorSource && inlet === "custom" ? component : ends.length ? ends : component;
    const score = i => (nodes[i].x-target.x)**2+(nodes[i].y-target.y)**2;
    const root = candidates.reduce((a,b) => score(a)<=score(b)?a:b);
    roots.push(root);
    const heap = new Heap(); costs[root] = 0; heap.push(root,0);
    while (heap.length) {
      const {id,cost} = heap.pop(); if (cost !== costs[id]) continue;
      for (const next of nodes[id].edges) {
        const n = cost+Math.hypot(nodes[next].x-nodes[id].x,nodes[next].y-nodes[id].y);
        if (n < costs[next]) {costs[next]=n;heap.push(next,n);}
      }
    }
  }
  const vectors = nodes.map((n,i) => {
    let x = 0, y = 0;
    const outgoing = n.edges.filter(j => costs[j]>costs[i]+1e-6), edges = outgoing.length ? outgoing : n.edges;
    for (const j of edges) {
      const sign = outgoing.length ? 1 : -1, dx = nodes[j].x-n.x, dy = nodes[j].y-n.y, length = Math.hypot(dx,dy)||1;
      x += sign*dx/length; y += sign*dy/length;
    }
    const length = Math.hypot(x,y);
    return length>0.001 ? {x:x/length,y:y/length} : {x:0,y:0};
  });
  // Geodesic nearest-skeleton propagation stays inside each connected region part.
  const owner = new Int32Array(mask.length).fill(-1), reach = new Float64Array(mask.length).fill(Infinity), heap = new Heap();
  nodes.forEach((n,i) => {
    if (n.removed) return;
    const x = Math.max(0,Math.min(width-1,Math.floor((n.x-bounds.x)/cell))), y = Math.max(0,Math.min(height-1,Math.floor((n.y-bounds.y)/cell)));
    let pixel=y*width+x;
    if(!mask[pixel]) {
      let closest=Infinity;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
        if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue;
        const candidate=(y+dy)*width+x+dx,p=geometry.point(candidate),d=(p.x-n.x)**2+(p.y-n.y)**2;
        if(mask[candidate]&&d<closest){pixel=candidate;closest=d;}
      }
    }
    if (mask[pixel]) {owner[pixel]=i;reach[pixel]=0;heap.push(pixel,0);}
  });
  while (heap.length) {
    const {id,cost} = heap.pop(); if (cost !== reach[id]) continue;
    for (const n of neighbors(id,width,height,mask)) {
      const value = cost+n.length;
      if (value < reach[n.id]) {reach[n.id]=value;owner[n.id]=owner[id];heap.push(n.id,value);}
    }
  }
  let vx = new Float32Array(mask.length), vy = new Float32Array(mask.length);
  for (let i = 0; i < owner.length; i++) if (owner[i]>=0) {vx[i]=vectors[owner[i]].x;vy[i]=vectors[owner[i]].y;}
  // Local diffusion softens Voronoi seams without mixing across holes or banks.
  for (let pass = 0; pass < 5; pass++) {
    const nx = vx.slice(), ny = vy.slice();
    for (let i = 0; i < mask.length; i++) if (mask[i]) {
      let x=vx[i]*4,y=vy[i]*4,weight=4;
      for (const n of neighbors(i,width,height,mask)) {x+=vx[n.id];y+=vy[n.id];weight++;}
      nx[i]=x/weight;ny[i]=y/weight;
    }
    vx=nx;vy=ny;
  }
  const data = new Uint8Array(mask.length*4), distanceRange = gridSize*4;
  for (let i = 0; i < mask.length; i++) {
    let bankDistance=distance[i];
    const terminal=nodes[owner[i]];
    if(terminal?.edges.length===1) {
      const adjacent=nodes[terminal.edges[0]],p=geometry.point(i);
      const length=Math.hypot(terminal.x-adjacent.x,terminal.y-adjacent.y)||1;
      const dx=(terminal.x-adjacent.x)/length,dy=(terminal.y-adjacent.y)/length;
      const px=p.x-terminal.x,py=p.y-terminal.y;
      // Treat terminal caps as open ends, retaining cooling only at lateral banks.
      bankDistance=Math.max(0,terminal.radius-Math.abs(px*dy-py*dx));
    }
    data[i*4]=Math.round((vx[i]*0.5+0.5)*255);
    data[i*4+1]=Math.round((vy[i]*0.5+0.5)*255);
    data[i*4+2]=Math.round(Math.min(1,bankDistance/distanceRange)*255);
    data[i*4+3]=mask[i]*255;
  }
  return {data,vx,vy,roots,vectors,costs,owner,distanceRange,interiorSource,...geometry};
}
