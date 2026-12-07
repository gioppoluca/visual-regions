import test from 'node:test';
import assert from 'node:assert/strict';
import ClipperLib from 'clipper-lib';
import {buildFlowGeometry,createFlowField} from '../scripts/core/flow-geometry.js';
import {straightFlowFrame} from '../scripts/core/flow-coordinates.js';
import {overlaps,shapeAt} from '../scripts/visuals/lava/collision.js';
import {CrustTransport} from '../scripts/visuals/lava/transport.js';
globalThis.ClipperLib=ClipperLib;
function random(){let s=7271;return ()=>{s=(Math.imul(s,1664525)+1013904223)|0;return (s>>>0)/4294967296;};}
function make(paths){
 const rng=random(),points=paths.flat(),x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y)),width=Math.max(...points.map(p=>p.x))-x,height=Math.max(...points.map(p=>p.y))-y;
 const tree={bounds:{x,y,width,height},area:width*height,*[Symbol.iterator](){for(const [i,path]of paths.entries())yield{path,isHole:i>0};},testPoint:p=>paths.every((path,i)=>(ClipperLib.Clipper.PointInPolygon({X:p.x,Y:p.y},path.map(p=>({X:p.x,Y:p.y})))!==0)===(i===0)),sampleInterior(){for(let i=0;i<10000;i++){const p={x:x+rng()*width,y:y+rng()*height};if(this.testPoint(p))return p;}throw Error('empty');}};
 const g=buildFlowGeometry(tree,100,24,16),f=createFlowField(g,'left');return{tree,f,t:new CrustTransport(tree,100,rng)};
}
const rect=[{x:0,y:0},{x:800,y:0},{x:800,y:180},{x:0,y:180}];
const defaults={platesEnabled:true,crustDensity:2,crustMinSize:.3,crustMaxSize:.65,crustGap:.04,flowSpeed:.6,reverseFlow:false,channelInfluence:1,bankWidth:.2,bankSlowdown:.8};
function invariants(t){for(const [i,p]of t.plates.entries()){assert.ok(t.fits(p,p,p.radius-1e-5),'bank/hole collision');for(const q of t.plates.slice(i+1))assert.ok(!overlaps(p.polygon,q.polygon,Math.max(0,t.gap-1e-4)),'opaque hull overlap');}}
test('dense crusts remain separated and contained over repeated circulation, including swept movements and outlet recycling',()=>{
 const {t,f}=make([rect]);t.configure(defaults,f,straightFlowFrame(f));assert.ok(t.plates.length>5);const first=new Set(t.plates.map(p=>p.id));
 for(let i=0;i<300;i++){t.animate(.1);if(i%10===0)invariants(t);}assert.ok(t.serial>first.size,'no replenishment');assert.ok(t.plates.some(p=>!first.has(p.id)),'all crusts stalled');assert.ok(t.plates.length<=180);
});
test('hole and elbow constraints never cut or overlap crust images; congestion melts without opacity fading',()=>{
 const path=[{x:0,y:0},{x:750,y:0},{x:750,y:500},{x:550,y:500},{x:550,y:150},{x:0,y:150}],hole=[{x:280,y:40},{x:350,y:40},{x:350,y:110},{x:280,y:110}];
 const {t,f}=make([path,hole]);t.configure({...defaults,crustDensity:5},f,straightFlowFrame(f));
 for(let i=0;i<250;i++){t.animate(.1);if(i%10===0)invariants(t);}
 assert.ok(t.serial>t.plates.length);
});
test('pause preserves every plate, reverse moves upstream, and material changes retain plate identities',()=>{
 const {t,f}=make([rect]);const d={...defaults};t.configure(d,f,straightFlowFrame(f));const p=t.plates.find(p=>p.x>200&&p.x<600),x=p.x;d.flowSpeed=0;t.animate(10);assert.equal(p.x,x);assert.equal(p.melt,0);
 const ids=t.plates.map(p=>p.id);d.crustColor='#abcdef';t.configure(d,f,straightFlowFrame(f));assert.deepEqual(t.plates.map(p=>p.id),ids);
 d.flowSpeed=.2;d.reverseFlow=true;t.configure(d,f,straightFlowFrame(f));t.animate(.1);assert.ok(p.x<=x);
});

test('a motionless jam melts by shrinking and recycles instead of persisting indefinitely',()=>{
 const {t,f}=make([rect]);t.configure(defaults,f,straightFlowFrame(f));const originals=new Set(t.plates.map(p=>p.id));const p=t.plates[0],radius=p.radius;
 t.velocity=()=>({x:0,y:0});for(let i=0;i<31;i++)t.animate(.1);assert.equal(p.melt,1);assert.ok(p.radius<radius);assert.ok(!('alpha'in p));
 for(let i=0;i<25;i++)t.animate(.1);assert.ok(t.plates.every(p=>!originals.has(p.id)));invariants(t);
});

test('alpha silhouettes can share transparent margins, but opaque parts still collide',()=>{
 const {t,f}=make([rect]);t.configure({...defaults,crustGap:0},f,straightFlowFrame(f));
 const a={x:300,y:90,radius:50,angle:0,variant:0};a.polygon=shapeAt(a);
 const b={x:300,y:140,radius:50,angle:0,variant:0};b.polygon=shapeAt(b);
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<a.radius+b.radius);assert.equal(overlaps(a.polygon,b.polygon),false);
 b.y=95;b.polygon=shapeAt(b);assert.equal(overlaps(a.polygon,b.polygon),true);
});
test('swept silhouette collision blocks fast crossing and includes proposed rotation',()=>{
 const {t,f}=make([rect]);t.configure({...defaults,crustGap:0},f,straightFlowFrame(f));t.plates=[];t.space.bins.clear();
 const a={x:300,y:90,radius:20,angle:0,variant:3},b={x:340,y:90,radius:20,angle:0,variant:3};a.polygon=shapeAt(a);b.polygon=shapeAt(b);t.space.add(b);
 const end={x:370,y:a.y,radius:a.radius,angle:.1,variant:a.variant};assert.equal(t.clear(a,end,a.radius,a),false);
});

test('a transparent concave notch remains usable rather than becoming a convex collision hull',()=>{
 const l=[{x:0,y:0},{x:4,y:0},{x:4,y:1},{x:1,y:1},{x:1,y:4},{x:0,y:4}],insideNotch=[{x:2,y:2},{x:3,y:2},{x:3,y:3},{x:2,y:3}];
 assert.equal(overlaps(l,insideNotch),false);assert.equal(overlaps(l,insideNotch.map(p=>({x:p.x-1.5,y:p.y}))),true);
});
