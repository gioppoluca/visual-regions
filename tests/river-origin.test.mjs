import test from 'node:test';
import assert from 'node:assert/strict';
import {isFlowOriginInside} from '../scripts/core/flow-origin.js';
import {pickFlowOrigin} from '../scripts/sheets/flow-origin-picker.js';
import {buildFlowGeometry,createFlowField} from '../scripts/core/flow-geometry.js';
import {buildRiverObstacles} from '../scripts/visuals/river/obstacle-field.js';
const outer=[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}],hole=[{x:40,y:40},{x:60,y:40},{x:60,y:60},{x:40,y:60}];
const tree={*[Symbol.iterator](){yield{path:outer};yield{path:hole,isHole:true};},testPoint:p=>p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100&&!(p.x>40&&p.x<60&&p.y>40&&p.y<60)};
test('origin validation rejects exterior, hole interiors and every contour, including nonfinite coordinates',()=>{
 assert.equal(isFlowOriginInside(tree,{x:20,y:20}),true);
 for(const [x,y]of [[-1,20],[50,50],[0,20],[40,50],[100,100],[NaN,20],[20,Infinity]])assert.equal(isFlowOriginInside(tree,{x,y}),false);
});
test('hole field provides outward contour normals, is winding independent and absent without holes',()=>{
 const make=path=>({tree:{*[Symbol.iterator](){yield{path,isHole:true};}},width:11,height:11,gridSize:10,point:i=>({x:(i%11)*10,y:Math.floor(i/11)*10})});
 const a=buildRiverObstacles(make(hole)),b=buildRiverObstacles(make([...hole].reverse()));assert.equal(a.data.length,11*11*4);
 const top=(3*11+5)*4,bottom=(7*11+5)*4;assert.ok(a.data[top+2]<10&&a.data[bottom+2]>245);assert.ok(Math.abs(a.data[top]/255*a.range-10)<.2);assert.equal(a.data[top+3],255);
 assert.equal(a.data[top+2],b.data[top+2]);assert.equal(a.data[bottom+2],b.data[bottom+2]);
 assert.equal(buildRiverObstacles({...make(hole),tree:{*[Symbol.iterator](){yield{path:outer};}}}),null);
});
test('a River interior source roots the medial path internally and sends flow in both directions; default endpoint behavior stays unchanged',()=>{
 const path=[{x:0,y:0},{x:800,y:0},{x:800,y:200},{x:0,y:200}],t={bounds:{x:0,y:0,width:800,height:200},*[Symbol.iterator](){yield{path};},testPoint:p=>p.x>=0&&p.x<=800&&p.y>=0&&p.y<=200};
 const geometry=buildFlowGeometry(t,100),source={x:400,y:100},river=createFlowField(geometry,'custom',source,{interiorSource:true}),old=createFlowField(geometry,'custom',source);
 const root=river.nodes[river.roots[0]];assert.ok(Math.abs(root.x-400)<geometry.cell*2);assert.equal(root.edges.length,2);assert.equal(old.nodes[old.roots[0]].edges.length,1);
 const at=x=>Math.floor((100-river.bounds.y)/river.cell)*river.width+Math.floor((x-river.bounds.x)/river.cell);assert.ok(river.vx[at(200)]<-.9);assert.ok(river.vx[at(600)]>.9);
});
globalThis.window=new EventTarget();const board={style:{cursor:'default'}},hooks=new Map();let warns=0;
globalThis.canvas={app:{view:board},canvasCoordinatesFromClient:p=>({x:(p.x-10)/2,y:(p.y-20)/2})};
globalThis.Hooks={on:(name,fn)=>hooks.set(fn,name),off:(name,fn)=>hooks.delete(fn)};globalThis.game={i18n:{localize:k=>k}};globalThis.ui={notifications:{warn:()=>warns++}};
const pointer=(type,x,y)=>{const event=new Event(type,{cancelable:true});for(const [key,value]of Object.entries({target:board,button:0,pointerId:1,clientX:x,clientY:y}))Object.defineProperty(event,key,{value});window.dispatchEvent(event);return event;};
test('picker stays active after invalid clicks, uses scene coordinate conversion and accepts only a valid interior point',async()=>{
 const start=warns,promise=pickFlowOrigin(tree);assert.equal(board.style.cursor,'crosshair');
 pointer('pointerdown',110,120);pointer('pointerup',110,120);pointer('pointerdown',10,60);pointer('pointerup',10,60);assert.equal(warns,start+2);assert.equal(hooks.size,1);
 const down=pointer('pointerdown',50,60);assert.equal(down.defaultPrevented,true);pointer('pointerup',50,60);assert.deepEqual(await promise,{x:20,y:20});assert.equal(board.style.cursor,'default');assert.equal(hooks.size,0);
});
test('Esc, sheet abort, scene teardown and a second picker cleanly cancel without a document write',async()=>{
 let p=pickFlowOrigin(tree);const esc=new Event('keydown',{cancelable:true});Object.defineProperty(esc,'key',{value:'Escape'});window.dispatchEvent(esc);assert.equal(await p,null);
 const abort=new AbortController();p=pickFlowOrigin(tree,abort.signal);abort.abort();assert.equal(await p,null);
 p=pickFlowOrigin(tree);for(const [fn,name]of hooks)if(name==='canvasTearDown')fn();assert.equal(await p,null);
 const old=pickFlowOrigin(tree),nextAbort=new AbortController(),next=pickFlowOrigin(tree,nextAbort.signal);assert.equal(await old,null);nextAbort.abort();assert.equal(await next,null);assert.equal(board.style.cursor,'default');assert.equal(hooks.size,0);
});
