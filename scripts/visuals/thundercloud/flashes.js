import { isFlowOriginInside } from "../../core/flow-origin.js";
/** Local flash events; positions come from the actual Region, never its rectangle. */
export class CloudFlashes {
 constructor(tree,random=Math.random){Object.assign(this,{tree,random});this.events=[];this.wait=0;}
 configure(d){
  this.data=d;
  if(!d.flashCount||!d.flashRate||!d.flashIntensity){this.events=[];this.wait=0;return;}
  this.events.length=Math.min(this.events.length,d.flashCount);
  if(this.lastRate!==d.flashRate){this.lastRate=d.flashRate;this.wait=this.nextDelay();}
  if(!this.initialized){this.initialized=true;this.spawn();this.wait=this.nextDelay();}
 }
 nextDelay(){return -Math.log(Math.max(.000001,1-this.random()))/this.data.flashRate;}
 spawn(){
  if(this.events.length>=this.data.flashCount)return;
  let p=null;for(let i=0;i<32;i++){const candidate=this.tree.sampleInterior();if(isFlowOriginInside(this.tree,candidate)){p=candidate;break;}}
  if(p)this.events.push({x:p.x,y:p.y,z:(this.random()-.5)*.6,age:0,duration:this.data.flashDuration});
 }
 animate(seconds){
  const d=this.data;if(!d.flashCount||!d.flashRate||!d.flashIntensity)return;
  this.events=this.events.filter(e=>(e.age+=seconds)<e.duration);
  this.wait-=seconds;
  // Bounded work even with a stale frame or high requested rate.
  for(let i=0;i<8&&this.wait<=0;i++){this.spawn();this.wait+=this.nextDelay();}
 }
 uniforms(center,gridSize,scale,depth){
  const result=new Float32Array(8*4);
  for(const [i,e]of this.events.entries()){
   const t=Math.max(0,Math.min(1,e.age/e.duration)),envelope=Math.sin(Math.PI*t);
   result.set([(e.x-center.x)/(gridSize*scale),(e.y-center.y)/(gridSize*scale),e.z*depth/scale,envelope],i*4);
  }
  return result;
 }
}
