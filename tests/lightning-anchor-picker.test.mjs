import test from 'node:test';
import assert from 'node:assert/strict';
import {LightningRouter} from '../scripts/visuals/lightning/routing.js';
import {pickLightningAnchors} from '../scripts/sheets/lightning-anchor-picker.js';
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}removeChildren(){const a=this.children;this.children=[];return a;}destroy(){for(const c of this.children)c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Graphics extends Container{lineStyle(){return this;}beginFill(){return this;}drawCircle(){return this;}endFill(){return this;}}
class Text extends Container{position={set(){}};}
globalThis.PIXI={Container,Graphics,Text};globalThis.window=new EventTarget();const board={style:{cursor:'default'}},hooks=new Map();let warns=0;
globalThis.canvas={grid:{size:10},controls:new Container(),app:{view:board},canvasCoordinatesFromClient:p=>({x:(p.x-10)/2,y:(p.y-20)/2})};
globalThis.Hooks={on:(name,fn)=>hooks.set(fn,name),off:(name,fn)=>hooks.delete(fn)};globalThis.game={i18n:{localize:k=>k}};globalThis.ui={notifications:{warn:()=>warns++}};
const outer=[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}],hole=[{x:40,y:40},{x:60,y:40},{x:60,y:60},{x:40,y:60}];
const router=new LightningRouter({*[Symbol.iterator](){yield{path:outer};yield{path:hole,isHole:true};},testPoint:p=>p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100&&!(p.x>40&&p.x<60&&p.y>40&&p.y<60)},10);
function pointer(type,x,y){const event=new Event(type,{cancelable:true});for(const [key,value]of Object.entries({target:board,button:0,pointerId:1,clientX:x*2+10,clientY:y*2+20}))Object.defineProperty(event,key,{value});window.dispatchEvent(event);return event;}
const click=(x,y)=>{const event=pointer('pointerdown',x,y);pointer('pointerup',x,y);return event;};
function key(value){const event=new Event('keydown',{cancelable:true});Object.defineProperty(event,'key',{value});window.dispatchEvent(event);}
const clean=()=>{assert.equal(board.style.cursor,'default');assert.equal(hooks.size,0);assert.equal(canvas.controls.children.length,0);};
test('multi-picker captures scene points, snaps inside clicks to boundary, rejects holes/outside/duplicates and returns a draft on Enter',async()=>{
 const original=[{x:20,y:20}],start=warns,p=pickLightningAnchors(router,original);assert.equal(board.style.cursor,'crosshair');assert.equal(canvas.controls.children.length,1);
 click(50,50);click(-.5,20);click(20,20);assert.equal(warns,start+3);
 assert.equal(click(.5,20).defaultPrevented,true);click(90,80);key('Enter');assert.deepEqual(await p,[{x:20,y:20},{x:0,y:20},{x:90,y:80}]);assert.deepEqual(original,[{x:20,y:20}]);clean();
});
test('moving one anchor updates only that point and accepts a hole rim',async()=>{
 const original=[{x:20,y:20},{x:90,y:80}],p=pickLightningAnchors(router,original,{index:0});click(40,50);assert.deepEqual(await p,[{x:40,y:50},{x:90,y:80}]);assert.equal(original[0].x,20);clean();
});
test('Esc discards added points; abort, teardown, already-aborted signals and replacement remove listeners and markers',async()=>{
 let p=pickLightningAnchors(router,[]);click(20,20);key('Escape');assert.equal(await p,null);clean();
 const controller=new AbortController();p=pickLightningAnchors(router,[],{signal:controller.signal});controller.abort();assert.equal(await p,null);clean();
 p=pickLightningAnchors(router,[]);for(const [fn,name]of hooks)if(name==='canvasTearDown')fn();assert.equal(await p,null);clean();
 assert.equal(await pickLightningAnchors(router,[],{signal:controller.signal}),null);clean();
 const previous=pickLightningAnchors(router,[]),next=pickLightningAnchors(router,[]);assert.equal(await previous,null);key('Escape');assert.equal(await next,null);clean();
});
