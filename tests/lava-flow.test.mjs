import test from 'node:test';
import assert from 'node:assert/strict';
import {buildFlowGeometry,createFlowField,FLOW_QUALITY} from '../scripts/core/flow-geometry.js';
import {createMaterialCoordinates,straightFlowFrame} from '../scripts/core/flow-coordinates.js';
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const polygon=points=>points.map(([x,y])=>({x,y}));
function contains(path,p){
  let inside=false;
  for(let i=0,j=path.length-1;i<path.length;j=i++){
    const a=path[i],b=path[j];
    if(((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x))inside=!inside;
  }
  return inside;
}
function tree(outer,holes=[]){
  const points=outer.flat(),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  return {bounds:{x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)},
    *[Symbol.iterator](){for(const path of [...outer,...holes])yield{path};},
    testPoint:p=>outer.some(path=>contains(path,p))&&!holes.some(path=>contains(path,p))};
}
const live=g=>g.nodes.filter(n=>!n.removed);
const at=(f,x,y)=>{const i=Math.floor((y-f.bounds.y)/f.cell)*f.width+Math.floor((x-f.bounds.x)/f.cell);return {x:f.vx[i],y:f.vy[i],mask:f.mask[i]};};

test('rectangle centerline connects exactly the midpoints of the short sides',()=>{
  const g=buildFlowGeometry(tree([rect(0,0,500,120)]),100);
  assert.equal(g.rectangle,true);assert.ok(live(g).every(n=>n.y===60));
  assert.deepEqual({x:g.nodes[0].x,y:g.nodes[0].y},{x:0,y:60});
  assert.deepEqual({x:g.nodes.at(-1).x,y:g.nodes.at(-1).y},{x:500,y:60});
  const f=createFlowField(g);assert.ok(at(f,250,60).x>0.95);assert.ok(Math.abs(at(f,250,60).y)<0.001);
  const reverse=createFlowField(g,'right');assert.ok(at(reverse,250,60).x<-0.95);
  const cap=Math.floor((60-reverse.bounds.y)/reverse.cell)*reverse.width+Math.floor((499-reverse.bounds.x)/reverse.cell);
  assert.ok(reverse.data[cap*4+2]>25,'the open right cap must not be cooled like a lateral bank');
});

test('rotated rectangles retain their analytical longitudinal axis',()=>{
  const angle=0.63,c=Math.cos(angle),s=Math.sin(angle);
  const path=rect(-250,-60,500,120).map(p=>({x:400+p.x*c-p.y*s,y:400+p.x*s+p.y*c}));
  const g=buildFlowGeometry(tree([path]),100);assert.equal(g.rectangle,true);
  for(const n of g.nodes)assert.ok(Math.abs((n.x-400)*s-(n.y-400)*c)<1e-8);
  assert.ok(createFlowField(g).vectors.every(v=>Math.abs(v.x*c+v.y*s)>0.99));
});

test('L and S channels have connected interior skeletons and turn their flow',()=>{
  const paths=[polygon([[0,0],[500,0],[500,120],[120,120],[120,500],[0,500]]),
    polygon([[0,0],[500,0],[500,300],[120,300],[120,400],[500,400],[500,520],[0,520],[0,180],[380,180],[380,120],[0,120]])];
  for(const path of paths){
    const t=tree([path]),g=buildFlowGeometry(t,100),f=createFlowField(g,'top');
    assert.equal(g.rectangle,false);assert.equal(f.roots.length,1);assert.ok(live(g).length>20);
    assert.ok(live(g).every(n=>t.testPoint(n)));
    assert.ok(f.vectors.some(v=>Math.abs(v.x)>0.8));assert.ok(f.vectors.some(v=>Math.abs(v.y)>0.8));
    assert.ok(f.vx.every(Number.isFinite));assert.ok(f.vy.every(Number.isFinite));
  }
});

test('Y junction preserves its three substantial terminal branches',()=>{
  const t=tree([polygon([[200,500],[300,500],[300,270],[480,90],[410,20],[250,180],[90,20],[20,90],[200,270]])]);
  const g=buildFlowGeometry(t,100),f=createFlowField(g,'bottom');
  assert.equal(f.roots.length,1);assert.equal(live(g).filter(n=>n.edges.length===1).length,3);
  const left=at(f,100,100),right=at(f,400,100);
  assert.ok(left.x<0&&left.y<0);assert.ok(right.x>0&&right.y<0);
});

test('hole skeleton retains a cycle and the field never fills the hole',()=>{
  const t=tree([rect(0,0,500,500)],[rect(150,150,200,200)]);
  const g=buildFlowGeometry(t,100),f=createFlowField(g);
  assert.equal(f.roots.length,1);
  const nodes=live(g);assert.ok(nodes.reduce((n,p)=>n+p.edges.length,0)/2>=nodes.length);
  assert.equal(at(f,250,250).mask,0);
  assert.ok(nodes.every(p=>t.testPoint(p)));
  for(let i=0;i<f.mask.length;i++)if(!f.mask[i])assert.equal(f.data[i*4+3],0);
});

test('disjoint parts get independent inlets and the raster size stays bounded',()=>{
  const t=tree([rect(0,0,300,100),rect(500,400,100,300)]),g=buildFlowGeometry(t,100),f=createFlowField(g);
  assert.equal(f.roots.length,2);assert.equal(at(f,400,300).mask,0);
  const large=buildFlowGeometry(tree([rect(0,0,50000,30000)]),100);
  assert.ok(large.width<=258&&large.height<=258);
});

test('material coordinates give stable distance along and across the rectangular channel',()=>{
  const f=createFlowField(buildFlowGeometry(tree([rect(0,0,500,120)]),100));
  const coordinates=createMaterialCoordinates(f),{bounds,data}=coordinates;
  for(let i=0;i<f.mask.length;i++)if(f.mask[i]){
    const p=f.point(i),s=(data[i*4]*256+data[i*4+1])/65535*bounds[2]+bounds[0];
    const t=(data[i*4+2]*256+data[i*4+3])/65535*bounds[3]+bounds[1];
    assert.ok(Math.abs(s-p.x/100)<0.0001);
    assert.ok(Math.abs(t-(p.y-60)/100)<0.0001);
  }
  const again=createMaterialCoordinates(f);assert.deepEqual(again.data,data);
});

test('material coordinates stay finite on branches, holes and disconnected parts',()=>{
  for(const t of [tree([rect(0,0,500,500)],[rect(150,150,200,200)]),
    tree([polygon([[200,500],[300,500],[300,270],[480,90],[410,20],[250,180],[90,20],[20,90],[200,270]])]),
    tree([rect(0,0,300,100),rect(500,400,100,300)])]){
    const f=createFlowField(buildFlowGeometry(t,100)),uv=createMaterialCoordinates(f);
    assert.ok(uv.bounds.every(Number.isFinite));assert.ok(uv.longitudinal.every(Number.isFinite));
    assert.ok(uv.transverse.every(Number.isFinite));assert.equal(uv.data.length,f.data.length);
  }
});

test('L-channel coordinates suppress abrupt nearest-segment changes',()=>{
  const t=tree([polygon([[0,0],[500,0],[500,120],[120,120],[120,500],[0,500]])]);
  const f=createFlowField(buildFlowGeometry(t,100),'top'),uv=createMaterialCoordinates(f),errors=[];
  for(let i=0;i<f.mask.length;i++)if(f.mask[i])for(const delta of [1,f.width]){
    if(!f.mask[i-delta]||!f.mask[i+delta])continue;
    const s=uv.longitudinal,n=uv.transverse;
    errors.push(Math.hypot(s[i-delta]-2*s[i]+s[i+delta],n[i-delta]-2*n[i]+n[i+delta]));
  }
  // The former nearest-owner mapping measured 0.83 max / 0.037 RMS on this case.
  assert.ok(Math.max(...errors)<0.2);
  assert.ok(Math.sqrt(errors.reduce((a,v)=>a+v*v,0)/errors.length)<0.015);
  const frame=straightFlowFrame(f);
  assert.ok(Math.abs(Math.hypot(...frame.axis)-1)<1e-10);
});

test('mapping quality increases samples on small regions as well as bounding-box resolution',()=>{
  const t=tree([rect(0,0,500,120)]),sizes=[];
  for(const q of Object.values(FLOW_QUALITY)){
    const g=buildFlowGeometry(t,100,q.resolution,q.samples);sizes.push(g.cell);
    assert.ok(g.width<=q.resolution+2&&g.height<=q.resolution+2);
  }
  assert.ok(sizes[1]<sizes[0]);assert.ok(sizes[2]<sizes[1]);
});
